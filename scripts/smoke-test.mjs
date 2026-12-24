/* 核心逻辑冒烟测试: 用内存存档直接驱动状态、公式与搜-打-撤引擎,不依赖浏览器 */
import assert from 'node:assert/strict';
import { DESIGN } from '../src/config/design.js';
import { DEFAULT_FACTION } from '../src/config/factions.js';
import { SCENES, SCENE_MAP } from '../src/config/scenes.js';
import { ROLES, ROLE_MAP } from '../src/config/roles.js';
import { UPGRADES, UPGRADE_MAP } from '../src/config/upgrades.js';
import { ATTRIBUTE_INFO, TRAIT_MAP } from '../src/config/loot.js';
import {
  calcGain,
  calcOfflineCoins,
  describeUpgrade,
  getAutoHitRateForLevel,
  getFoodAttrGain,
  getFoodNutrition,
  getInspectionChance,
  getModifiers,
  getSaleDetectChance,
  getSaleValue,
  getUpgradeCost,
  isAutoUnlocked,
  isItemEdible,
  isSceneUnlocked
} from '../src/core/formulas.js';
import { createDefaultState, GameState } from '../src/core/state.js';
import { GameEngine, PHASES } from '../src/core/engine.js';
import {
  formatDuration,
  formatMultiplier,
  formatNumber,
  formatPercent
} from '../src/core/format.js';

class MemoryStorage {
  constructor() {
    this.map = new Map();
  }

  getItem(key) {
    return this.map.has(key) ? this.map.get(key) : null;
  }

  setItem(key, value) {
    this.map.set(key, String(value));
  }

  removeItem(key) {
    this.map.delete(key);
  }

  clear() {
    this.map.clear();
  }
}

const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

function newState(storage = new MemoryStorage(), options = {}) {
  return new GameState(storage, { faction: 'thief', ...options });
}

function newFactionState(faction, storage = new MemoryStorage(), options = {}) {
  return new GameState(storage, { ...options, faction });
}

function makeRng(sequence = [], fallback = 0.5) {
  let index = 0;
  return () => {
    if (index < sequence.length) {
      const value = sequence[index];
      index += 1;
      return value;
    }
    return fallback;
  };
}

function startAndBegin(engine, fromAuto = false) {
  assert.equal(engine.startShift({ fromAuto }), true);
  for (let i = 0; i < 20 && engine.phase === PHASES.STARTING; i += 1) {
    engine.update(80);
  }
  assert.equal(engine.phase, PHASES.READY);
  assert.ok(engine.round);
}

function advance(engine, ms, step = 40) {
  let left = ms;
  while (left > 0) {
    const dt = Math.min(step, left);
    engine.update(dt);
    left -= dt;
    if (engine.phase === PHASES.SUMMARY) break;
  }
}

function stepUntilNotReady(engine, maxMs = 20000, step = 30) {
  let elapsed = 0;
  while (engine.phase === PHASES.READY && elapsed < maxMs) {
    engine.update(step);
    elapsed += step;
  }
  assert.notEqual(engine.phase, PHASES.READY, '单次操作未在限定时间内得出结论');
  return elapsed;
}

function grab(engine, { part = 'bag', bagId = 2 } = {}) {
  assert.ok(engine.round);
  engine.setControl({ holding: true, bagId, part });
  stepUntilNotReady(engine);
  engine.setControl({ holding: false, bagId: null, part: 'bag' });
  return engine.lastResult;
}

function waitForLook(engine, maxMs = 8000, step = 20) {
  let waited = 0;
  while (engine.round && engine.round.watcher.state !== 'look' && waited < maxMs) {
    engine.update(step);
    waited += step;
  }
  assert.equal(engine.round.watcher.state, 'look', '未等到值守的人看过来');
  return waited;
}

function finishRound(engine, delay = DESIGN.ROUND_RESOLVE_MS) {
  advance(engine, delay + 120, 20);
}

function rawSave(overrides = {}, faction = 'thief') {
  const base = createDefaultState(Date.now(), faction);
  return {
    ...base,
    ...overrides,
    upgrades: { ...base.upgrades, ...(overrides.upgrades || {}) },
    stats: { ...base.stats, ...(overrides.stats || {}) },
    attributes: { ...base.attributes, ...(overrides.attributes || {}) }
  };
}

test('默认存档: 初始金币、身份、点位、饱食度、背包与解锁状态正确', () => {
  const state = newState();
  const data = state.data;
  assert.equal(data.schema, DESIGN.SAVE_SCHEMA);
  assert.equal(data.faction, 'thief');
  assert.equal(data.wallet, 0);
  assert.equal(data.totalEarned, 0);
  assert.equal(data.roleId, DESIGN.DEFAULT_ROLE_ID);
  assert.equal(data.sceneId, DESIGN.DEFAULT_SCENE_ID);
  assert.equal(data.autoEnabled, false);
  assert.equal(data.soundOn, true);
  assert.equal(data.themeMode, 'light');
  assert.equal(data.satiation, 65);
  assert.equal(data.backpack.length, 0);
  assert.deepEqual(data.traits, []);
  assert.equal(data.stats.resales, 0);
  assert.equal(data.stats.inspections, 0);
  for (const upgrade of UPGRADES) {
    assert.equal(data.upgrades[upgrade.id], 0);
  }
  assert.equal(ROLES.length, 4);
  assert.equal(SCENES.length, 4);
});

test('点位解锁: 累计收益达标后自动可用,未达标不可选', () => {
  const state = newState();
  const office = SCENE_MAP.office;
  assert.equal(isSceneUnlocked(SCENE_MAP.university, state.data), true);
  assert.equal(isSceneUnlocked(office, state.data), false);
  assert.equal(state.selectScene('office'), false);
  state.creditCoins(office.unlockAt);
  assert.equal(state.selectScene('office'), true);
  state.creditCoins(SCENE_MAP.market.unlockAt);
  assert.equal(state.selectScene('market'), true);
  state.creditCoins(SCENE_MAP.luxury.unlockAt);
  assert.equal(state.selectScene('luxury'), true);
  assert.equal(state.getUnlockedSceneCount(), 4);
});

test('身份加成: 四种身份的主加成与主场加成分别生效', () => {
  const state = newState();
  let mods = getModifiers(state.data);
  assert.equal(mods.role.id, 'student');
  assert.equal(mods.scene.id, 'university');
  assert.ok(Math.abs(mods.affinity - 0.25) < 1e-9);
  assert.ok(Math.abs(mods.comboStep - 0.028) < 1e-9);

  state.selectRole('worker');
  mods = getModifiers(state.data);
  assert.ok(Math.abs(mods.critMult - 2.0 * 1.25) < 1e-9);
  state.data.totalEarned = 600;
  state.selectScene('office');
  assert.ok(Math.abs(getModifiers(state.data).affinity - 0.35) < 1e-9);
  state.selectRole('nightcat');
  assert.ok(Math.abs(getModifiers(state.data).critChance - 0.20) < 1e-9);
  state.selectRole('scout');
  assert.equal(getModifiers(state.data).maxAlert, 4);
  assert.ok(Math.abs(getModifiers(state.data).windowMult - 1.18) < 1e-9);
  assert.equal(ROLE_MAP.student.affinityScene, 'university');
});

test('强化购买: 余额不足被拒,费用递增,满级与自动代班解锁正确', () => {
  const state = newState();
  state.creditCoins(10);
  assert.equal(state.buyUpgrade('speed').reason, 'poor');
  state.creditCoins(5000);
  assert.equal(state.buyUpgrade('speed').level, 1);
  for (const upgrade of UPGRADES) {
    let prev = 0;
    for (let level = 0; level < upgrade.maxLevel; level += 1) {
      const cost = getUpgradeCost(upgrade, level);
      assert.ok(cost > prev, `${upgrade.name} 费用应递增`);
      prev = cost;
    }
    assert.equal(getUpgradeCost(upgrade, upgrade.maxLevel), null);
  }
  assert.equal(state.setAutoEnabled(true), false);
  state.creditCoins(100000);
  assert.equal(state.buyUpgrade('auto').unlockedAuto, true);
  assert.equal(state.setAutoEnabled(true), true);
  assert.equal(getAutoHitRateForLevel(1), 0.8);
  assert.equal(getAutoHitRateForLevel(10), 0.98);
});

test('搜-打-撤: 三份外卖随机生成且任选其一带走,打满安全撤离存入背包', () => {
  const storage = new MemoryStorage();
  const state = newState(storage);
  const engine = new GameEngine(state, { rng: () => 0.5 });
  const events = [];
  engine.addEventListener('attempt', (event) => events.push(event.detail));
  engine.activate();
  const mods = getModifiers(state.data);
  const scene = mods.scene;
  startAndBegin(engine);
  const round = engine.round;
  assert.equal(round.bags.length, 3);
  assert.equal(round.bags[1].kind.name, '奶茶');
  assert.ok(round.bags.every((bag) => bag.kind && bag.platform && bag.baseValue > 0));
  assert.equal(round.holdMs, DESIGN.GRAB_HOLD_MS);
  assert.equal(round.timeLimit, Math.round(scene.roundTime * DESIGN.ORDER_TIME_FACTOR));

  let expectedGross = 0;
  for (let i = 0; i < scene.attempts; i += 1) {
    assert.equal(engine.phase, PHASES.READY);
    const current = engine.round;
    const bagId = (i % 3) + 1;
    const nextCombo = Math.min(mods.comboCap, engine.shift.combo + 1);
    const expectedGain = calcGain(current.bags[bagId - 1].baseValue, nextCombo, false, mods);
    const result = grab(engine, { bagId });
    assert.equal(result.type, 'hit');
    assert.equal(result.source, 'manual');
    assert.equal(result.gain, expectedGain);
    assert.equal(result.bagId, bagId);
    assert.equal(result.loot.value, expectedGain);
    assert.equal(result.loot.freshness, 1);
    assert.ok(result.satiationCost > 0);
    expectedGross += expectedGain;
    finishRound(engine);
  }

  assert.equal(engine.phase, PHASES.SUMMARY);
  const summary = engine.lastSummary;
  assert.equal(summary.outcome, 'clean');
  assert.equal(summary.stamp, '美美撤离');
  assert.equal(summary.hits, scene.attempts);
  assert.equal(summary.gross, expectedGross);
  assert.equal(summary.cleanBonus, Math.round(expectedGross * scene.cleanBonus));
  assert.equal(summary.penalty, 0);
  assert.equal(summary.stored, scene.attempts);
  assert.equal(state.data.backpack.length, scene.attempts);
  assert.equal(state.data.wallet, summary.cleanBonus);
  assert.equal(state.data.satiation, 65 - scene.attempts * DESIGN.ACTION_SATIATION_COST);
  assert.equal(state.data.stats.shifts, 1);
  assert.equal(events.length, scene.attempts);
});

test('金色封签: 按住带封签袋子的封签位置触发暴击并获得更高估值', () => {
  const state = newState();
  const engine = new GameEngine(state, { rng: makeRng([0.5, 0.5, 0.5, 0.05]) });
  engine.activate();
  const mods = getModifiers(state.data);
  startAndBegin(engine);
  assert.equal(engine.round.bags[0].seal, true);
  const result = grab(engine, { bagId: 1, part: 'seal' });
  assert.equal(result.type, 'crit');
  assert.equal(result.crit, true);
  assert.equal(result.loot.seal, true);
  assert.equal(result.gain, calcGain(engine.round.bags[0].baseValue, 1, true, mods));
  assert.equal(engine.shift.crits, 1);
});

test('松手与移开: 抓取进度回落,重新按住仍可完成', () => {
  const state = newState();
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  startAndBegin(engine);
  engine.setControl({ holding: true, bagId: 2, part: 'bag' });
  for (let i = 0; i < 20; i += 1) engine.update(20);
  const progress1 = engine.round.holdProgress;
  assert.ok(progress1 > 0.42 && progress1 < 0.55);
  engine.setControl({ holding: false, bagId: null, part: 'bag' });
  for (let i = 0; i < 5; i += 1) engine.update(30);
  const progress2 = engine.round.holdProgress;
  assert.ok(progress2 > 0.04 && progress2 < progress1);
  const result = grab(engine, { bagId: 2 });
  assert.equal(result.type, 'hit');
});

test('超时与视线被抓: 超时警戒 +1,盯视时动手被看见', () => {
  const state = newState();
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  startAndBegin(engine);
  stepUntilNotReady(engine, 15000, 80);
  assert.equal(engine.lastResult.reason, 'timeout');
  assert.equal(engine.lastResult.alert, 1);
  finishRound(engine, DESIGN.MISS_RESOLVE_MS);
  assert.equal(engine.phase, PHASES.READY);

  waitForLook(engine);
  engine.setControl({ holding: true, bagId: 2, part: 'bag' });
  stepUntilNotReady(engine, 2000, 20);
  assert.equal(engine.lastResult.reason, 'seen');
  assert.equal(engine.lastResult.alert, 2);
  assert.equal(engine.lastResult.combo, 0);
});

test('视线三态: 没往这边看到要回头到正盯着,循环推进时间符合配置', () => {
  const state = newState();
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  const scene = getModifiers(state.data).scene;
  startAndBegin(engine);
  const watcher = engine.round.watcher;
  assert.equal(watcher.state, 'safe');
  assert.equal(watcher.base, scene.roundTime * 1000);
  assert.equal(watcher.warn, DESIGN.WATCHER_WARN_MS);
  assert.ok(Math.abs(watcher.duration - 3200 * 1.03) < 0.01);
  let toWarn = 0;
  while (engine.round.watcher.state === 'safe' && toWarn < 6000) {
    engine.update(20);
    toWarn += 20;
  }
  assert.equal(engine.round.watcher.state, 'warn');
  let toLook = 0;
  while (engine.round.watcher.state === 'warn' && toLook < 2000) {
    engine.update(20);
    toLook += 20;
  }
  assert.equal(engine.round.watcher.state, 'look');
  assert.ok(Math.abs(toLook - DESIGN.WATCHER_WARN_MS) <= 40);
});

test('连续被看见: 警戒拉满被逮,没收本轮外卖并扣封口费', () => {
  const state = newState();
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  const scene = getModifiers(state.data).scene;
  state.creditCoins(100);
  startAndBegin(engine);
  grab(engine, { bagId: 1 });
  finishRound(engine);
  assert.equal(engine.shift.loot.length, 1);
  for (let i = 0; i < scene.alertLimit; i += 1) {
    waitForLook(engine);
    engine.setControl({ holding: true, bagId: 2, part: 'bag' });
    stepUntilNotReady(engine, 2000, 20);
    engine.setControl({ holding: false, bagId: null, part: 'bag' });
    finishRound(engine, DESIGN.MISS_RESOLVE_MS);
  }
  assert.equal(engine.phase, PHASES.SUMMARY);
  const summary = engine.lastSummary;
  assert.equal(summary.outcome, 'caught');
  assert.equal(summary.confiscated, 1);
  assert.equal(summary.stored, 0);
  assert.equal(state.data.backpack.length, 0);
  assert.equal(summary.penalty, Math.round(summary.gross * scene.catchPenalty));
  assert.equal(state.data.wallet, 100 - summary.penalty);
});

test('突发回马枪: 派发折叠通知事件,盯视时动手警戒 +2', () => {
  const state = newState();
  const engine = new GameEngine(state, {
    rng: makeRng([
      0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5,
      0.5, 0.5, 0.5, 0.5, 0.1, 0.05
    ])
  });
  const events = [];
  engine.addEventListener('shift-event', (event) => events.push(event.detail));
  engine.activate();
  startAndBegin(engine);
  assert.ok(engine.round.sudden);
  assert.equal(engine.round.sudden.at, 1490);
  let guard = 0;
  while (
    engine.phase === PHASES.READY
    && !(engine.round.sudden.triggered && engine.round.watcher.state === 'look')
    && guard < 400
  ) {
    engine.update(20);
    guard += 1;
  }
  engine.setControl({ holding: true, bagId: 2, part: 'bag' });
  stepUntilNotReady(engine, 2000, 20);
  assert.equal(engine.lastResult.reason, 'spotcheck');
  assert.equal(engine.lastResult.alertDelta, 2);
  const spot = events.find((item) => item.kind === 'spotcheck');
  assert.equal(spot.channel, '现场动静');
  assert.ok(spot.summary && spot.detail);
});

test('群聊消息事件: 严查风声与夜猫望风派发摘要与详情', () => {
  const crackState = newState();
  const crackEngine = new GameEngine(crackState, { rng: makeRng([0.05]) });
  const crackEvents = [];
  crackEngine.addEventListener('shift-event', (event) => crackEvents.push(event.detail));
  crackEngine.activate();
  startAndBegin(crackEngine);
  assert.equal(crackEvents[0].kind, 'crackdown');
  assert.equal(crackEvents[0].channel, '群聊消息');
  assert.ok(crackEvents[0].summary && crackEvents[0].detail);
  assert.equal(crackEngine.shift.riskOrders, 3);

  const luckState = newState();
  const luckEngine = new GameEngine(luckState, { rng: makeRng([0.28]) });
  const luckEvents = [];
  luckEngine.addEventListener('shift-event', (event) => luckEvents.push(event.detail));
  luckEngine.activate();
  startAndBegin(luckEngine);
  assert.equal(luckEvents[0].kind, 'luck');
  assert.equal(luckEvents[0].tone, 'good');
  assert.equal(luckEngine.round.watcher.lucky, true);
});

test('提前撤离: 本轮外卖照常入背包,不扣封口费也不拿奖励', () => {
  const state = newState();
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  startAndBegin(engine);
  const hit = grab(engine, { bagId: 3 });
  finishRound(engine);
  assert.equal(engine.finishEarly(), true);
  const early = engine.lastSummary;
  assert.equal(early.outcome, 'early');
  assert.equal(early.stamp, '提前撤离');
  assert.equal(early.cleanBonus, 0);
  assert.equal(early.penalty, 0);
  assert.equal(early.stored, 1);
  assert.equal(state.data.backpack.length, 1);
  assert.equal(state.data.wallet, 0);
  assert.equal(hit.loot.name, state.data.backpack[0].name);
});

test('外卖生命周期: 每轮撤离后旧外卖新鲜度与售价、食用增益同步下降', () => {
  const state = newState();
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  const mods = getModifiers(state.data);
  startAndBegin(engine);
  grab(engine, { bagId: 1 });
  engine.finishEarly();
  const item = state.data.backpack[0];
  assert.equal(item.freshness, 1);
  const freshPrice = getSaleValue(item, mods);
  const freshNutrition = getFoodNutrition(item, mods);
  const freshGain = getFoodAttrGain(item);

  engine.leaveShift();
  startAndBegin(engine);
  grab(engine, { bagId: 2 });
  engine.finishEarly();
  const old = state.data.backpack.find((entry) => entry.id === item.id);
  const fresh = state.data.backpack.find((entry) => entry.id !== item.id);
  assert.ok(Math.abs(old.freshness - (1 - DESIGN.FRESHNESS_DECAY_PER_ROUND)) < 1e-9);
  assert.equal(fresh.freshness, 1);
  assert.ok(getSaleValue(old, mods) < freshPrice);
  assert.ok(getFoodNutrition(old, mods) < freshNutrition);
  assert.ok(getFoodAttrGain(old) <= freshGain);
});

test('饱食度约束: 每次出手扣饱食度,过低无法出发', () => {
  const state = newState();
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  state.data.satiation = DESIGN.START_MIN_SATIATION - 1;
  assert.equal(state.canStartAction(), false);
  assert.equal(engine.startShift(), false);
  state.data.satiation = 30;
  startAndBegin(engine);
  grab(engine, { bagId: 1 });
  assert.equal(state.data.satiation, 30 - DESIGN.ACTION_SATIATION_COST);
});

test('背包食用: 增加饱食度与基础属性,饱食度满或被放坏时拒绝', () => {
  const state = newState(undefined, { rng: () => 0.9 });
  state.data.satiation = 20;
  state.addLoot([{ kindId: 'huangmenji', name: '黄焖鸡米饭', value: 15, nutrition: 22, attr: 'stamina', freshness: 1 }]);
  const item = state.data.backpack[0];
  const result = state.eatItem(item.id);
  assert.equal(result.ok, true);
  assert.equal(result.nutrition, 22);
  assert.equal(result.attr, 'stamina');
  assert.equal(state.data.satiation, 42);
  assert.equal(state.data.attributes.stamina, getFoodAttrGain(item));
  assert.equal(state.data.stats.eaten, 1);
  assert.equal(result.trait, null);

  state.data.satiation = getModifiers(state.data).maxSatiation;
  state.addLoot([{ kindId: 'milktea', name: '奶茶', value: 9, nutrition: 10, attr: 'luck', freshness: 1 }]);
  assert.equal(state.eatItem(state.data.backpack[0].id).reason, 'full');
  state.data.satiation = 20;
  state.data.backpack[0].freshness = DESIGN.MIN_EDIBLE_FRESHNESS - 0.01;
  assert.equal(isItemEdible(state.data.backpack[0]), false);
  assert.equal(state.eatItem(state.data.backpack[0].id).reason, 'stale');
});

test('背包食用特殊属性: 概率获得特殊属性并影响修饰值', () => {
  const state = newState(undefined, { rng: () => 0.01 });
  state.addLoot([{ kindId: 'mala', name: '麻辣烫', value: 12, nutrition: 18, attr: 'agility', freshness: 1 }]);
  const result = state.eatItem(state.data.backpack[0].id);
  assert.ok(result.trait);
  assert.ok(TRAIT_MAP[result.trait.id]);
  assert.equal(state.data.traits.length, 1);
  assert.equal(state.data.attributes.agility, 2);
  assert.ok(getModifiers(state.data).holdMs < DESIGN.GRAB_HOLD_MS);
  assert.ok(ATTRIBUTE_INFO.agility);
});

test('转售风险与彻查: 累计转售抬高被发现与彻查概率,触发时扣金币并没收外卖', () => {
  const safeState = newState(undefined, { rng: () => 0.9 });
  safeState.creditCoins(100);
  safeState.data.stats.resales = 20;
  safeState.addLoot([{ kindId: 'mala', name: '麻辣烫', value: 12, nutrition: 18, attr: 'agility', freshness: 1 }]);
  const sold = safeState.sellItem(safeState.data.backpack[0].id);
  assert.equal(sold.detected, false);
  assert.equal(sold.gain, getSaleValue(sold.item, getModifiers(safeState.data)));
  assert.equal(safeState.data.stats.resales, 21);
  assert.equal(safeState.data.wallet, 100 + sold.gain);
  assert.ok(getSaleDetectChance(21, getModifiers(safeState.data)) > getSaleDetectChance(0, getModifiers(safeState.data)));
  assert.ok(getInspectionChance(21) > getInspectionChance(0));

  const caughtState = newState(undefined, { rng: () => 0.01 });
  caughtState.creditCoins(100);
  caughtState.addLoot([
    { kindId: 'mala', name: '麻辣烫', value: 12, nutrition: 18, attr: 'agility', freshness: 1 },
    { kindId: 'milktea', name: '奶茶', value: 9, nutrition: 10, attr: 'luck', freshness: 1 },
    { kindId: 'baozi', name: '包子豆浆', value: 8, nutrition: 12, attr: 'nerve', freshness: 1 }
  ]);
  const ids = caughtState.data.backpack.map((entry) => entry.id);
  const raided = caughtState.sellItem(ids[0]);
  assert.equal(raided.detected, true);
  assert.equal(raided.inspection, true);
  assert.equal(raided.confiscated, 3);
  assert.equal(caughtState.data.backpack.length, 0);
  assert.equal(caughtState.data.stats.inspections, 1);
  assert.ok(caughtState.data.wallet < 100);
});

test('存档写入与调试: 行动中不高频写入,外部修改本地存档后自动载入', () => {
  const storage = new MemoryStorage();
  const thiefKey = DESIGN.FACTION_STORAGE_KEYS.thief;
  const state = newState(storage);
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  const initialText = storage.getItem(thiefKey);
  startAndBegin(engine);
  grab(engine, { bagId: 1 });
  assert.equal(storage.getItem(thiefKey), initialText, '行动中不应覆盖本地存档');
  assert.equal(state.data.satiation, 65 - DESIGN.ACTION_SATIATION_COST);

  const edited = JSON.parse(initialText);
  edited.wallet = 12345;
  edited.satiation = 88;
  storage.setItem(thiefKey, JSON.stringify(edited));
  assert.equal(state.syncExternal(), true);
  assert.equal(state.data.wallet, 12345);
  assert.equal(state.data.satiation, 88);
  engine.finishEarly();
  assert.equal(state.data.wallet, 12345);
  assert.notEqual(storage.getItem(thiefKey), JSON.stringify(edited));
});

test('自动代班: 自动取餐带回背包,未命中记为代班失手', () => {
  const state = newState();
  state.creditCoins(1000);
  assert.equal(state.buyUpgrade('auto').ok, true);
  assert.equal(state.setAutoEnabled(true), true);
  const engine = new GameEngine(state, { rng: () => 0.5 });
  const events = [];
  engine.addEventListener('attempt', (event) => events.push(event.detail));
  engine.activate();
  startAndBegin(engine, true);
  assert.equal(engine.isAutoControlling(), true);
  assert.ok(engine.round.auto);
  stepUntilNotReady(engine, 6000, 30);
  assert.equal(events.length, 1);
  assert.equal(events[0].source, 'auto');
  assert.equal(events[0].type, 'hit');
  assert.equal(engine.takeOverActiveShift(), true);
  assert.equal(state.data.autoEnabled, false);

  const slipState = newState();
  slipState.creditCoins(1000);
  slipState.buyUpgrade('auto');
  slipState.setAutoEnabled(true);
  const slipEngine = new GameEngine(slipState, { rng: () => 0.9 });
  slipEngine.activate();
  startAndBegin(slipEngine, true);
  stepUntilNotReady(slipEngine, 6000, 30);
  assert.equal(slipEngine.lastResult.reason, 'slipped');
  assert.equal(slipEngine.lastResult.alert, 1);
});

test('离线代班: 按时长折算、4 小时封顶、低于 1 分钟与未开启不结算', () => {
  const thiefKey = DESIGN.FACTION_STORAGE_KEYS.thief;
  const storage = new MemoryStorage();
  const now = Date.now();
  storage.setItem(thiefKey, JSON.stringify(rawSave({
    wallet: 100,
    totalEarned: 5000,
    upgrades: { auto: 1 },
    autoEnabled: true,
    lastSeenAt: now - 3600 * 1000 - 200
  })));
  const state = new GameState(storage, { faction: 'thief' });
  const report = state.consumeOfflineReport();
  assert.ok(report);
  assert.equal(report.coveredSeconds, 3600);
  assert.equal(report.coins, calcOfflineCoins(getModifiers(state.data), 3600));
  assert.equal(state.data.wallet, 100 + report.coins);

  const cappedStorage = new MemoryStorage();
  cappedStorage.setItem(thiefKey, JSON.stringify(rawSave({
    upgrades: { auto: 3 },
    autoEnabled: true,
    lastSeenAt: now - 8 * 3600 * 1000 - 200
  })));
  const capped = new GameState(cappedStorage, { faction: 'thief' }).consumeOfflineReport();
  assert.equal(capped.coveredSeconds, DESIGN.OFFLINE_CAP_SECONDS);

  const offStorage = new MemoryStorage();
  offStorage.setItem(thiefKey, JSON.stringify(rawSave({
    wallet: 50,
    upgrades: { auto: 1 },
    autoEnabled: false,
    lastSeenAt: now - 3600 * 1000
  })));
  assert.equal(new GameState(offStorage, { faction: 'thief' }).consumeOfflineReport(), null);

  const shortStorage = new MemoryStorage();
  shortStorage.setItem(thiefKey, JSON.stringify(rawSave({
    wallet: 50,
    upgrades: { auto: 1 },
    autoEnabled: true,
    lastSeenAt: now - 20 * 1000
  })));
  assert.equal(new GameState(shortStorage, { faction: 'thief' }).consumeOfflineReport(), null);
});

test('主题配色: 默认亮色,可切换暗色并持久化偏好,非法值回落亮色', () => {
  const storage = new MemoryStorage();
  const state = newState(storage);
  assert.equal(state.data.themeMode, 'light');
  assert.equal(state.setThemeMode('dark'), true);
  assert.equal(state.data.themeMode, 'dark');
  assert.equal(JSON.parse(storage.getItem(DESIGN.FACTION_STORAGE_KEYS.thief)).themeMode, 'dark');
  assert.equal(JSON.parse(storage.getItem(DESIGN.META_STORAGE_KEY)).themeMode, 'dark');
  assert.equal(state.setThemeMode('dark'), false);
  assert.equal(state.setThemeMode('light'), true);
  assert.equal(state.data.themeMode, 'light');

  const raw = JSON.parse(storage.getItem(DESIGN.FACTION_STORAGE_KEYS.thief));
  raw.themeMode = 'neon';
  storage.setItem(DESIGN.FACTION_STORAGE_KEYS.thief, JSON.stringify(raw));
  assert.equal(state.syncExternal(), true);
  assert.equal(state.data.themeMode, 'light');
});

test('重置存档: 清空成长、背包与属性但保留声音与主题偏好', () => {
  const state = newState();
  state.creditCoins(3000);
  state.buyUpgrade('speed');
  state.addLoot([{ kindId: 'mala', name: '麻辣烫', value: 12, nutrition: 18, attr: 'agility', freshness: 1 }]);
  state.data.attributes.agility = 5;
  state.data.traits = ['steady'];
  state.setSoundOn(false);
  state.setThemeMode('dark');
  state.reset();
  assert.equal(state.data.wallet, 0);
  assert.equal(state.data.backpack.length, 0);
  assert.equal(state.data.attributes.agility, 0);
  assert.equal(state.data.traits.length, 0);
  assert.equal(state.data.soundOn, false);
  assert.equal(state.data.themeMode, 'dark');
});

test('展示格式: 数字、百分比、倍率与时长按约定输出', () => {
  assert.equal(formatNumber(12345), '1.23万');
  assert.equal(formatPercent(0.25), '25%');
  assert.equal(formatMultiplier(2.25), '×2.25');
  assert.equal(formatDuration(45), '45 秒');
  assert.equal(formatDuration(3660), '1 小时 1 分钟');
});

test('双阵营存档: 默认抓手,两阵营交换时各自独立保存并持久化切换状态', () => {
  const storage = new MemoryStorage();
  const state = new GameState(storage);
  assert.equal(state.data.faction, DEFAULT_FACTION);
  assert.equal(state.data.faction, 'catcher');
  assert.ok(storage.getItem(DESIGN.FACTION_STORAGE_KEYS.catcher));
  assert.equal(storage.getItem(DESIGN.FACTION_STORAGE_KEYS.thief), null);

  state.creditCoins(100);
  assert.equal(state.buyUpgrade('speed').ok, true);
  assert.equal(state.data.wallet, 70);
  assert.equal(state.switchFaction('thief'), true);
  assert.equal(state.data.faction, 'thief');
  assert.equal(state.data.wallet, 0);
  assert.equal(getModifiers(state.data).role.name, '饿急眼的大学生');
  state.creditCoins(300);
  assert.equal(state.selectRole('worker'), true);
  assert.equal(state.save(), undefined);

  assert.equal(state.switchFaction('catcher'), true);
  assert.equal(state.data.wallet, 70);
  assert.equal(state.data.upgrades.speed, 1);
  assert.equal(getModifiers(state.data).role.name, '宿管阿姨');

  const reloaded = new GameState(storage);
  assert.equal(reloaded.data.faction, 'catcher');
  assert.equal(reloaded.data.wallet, 70);
  assert.equal(reloaded.data.upgrades.speed, 1);
  reloaded.switchFaction('thief');
  assert.equal(reloaded.data.wallet, 300);
  assert.equal(reloaded.data.roleId, 'worker');
  const meta = JSON.parse(storage.getItem(DESIGN.META_STORAGE_KEY));
  assert.equal(meta.faction, 'thief');
});

test('旧版存档迁移: 旧单存档迁移到偷手独立存档,默认阵营仍为抓手', () => {
  const storage = new MemoryStorage();
  storage.setItem(DESIGN.STORAGE_KEY, JSON.stringify(rawSave({
    wallet: 999,
    totalEarned: 1200,
    themeMode: 'dark'
  }, 'thief')));
  const state = new GameState(storage);
  assert.equal(state.data.faction, 'catcher');
  assert.equal(state.data.wallet, 0);
  assert.equal(state.data.themeMode, 'dark');
  assert.ok(storage.getItem(DESIGN.FACTION_STORAGE_KEYS.thief));
  assert.equal(state.switchFaction('thief'), true);
  assert.equal(state.data.wallet, 999);
  assert.equal(state.data.totalEarned, 1200);
});

test('抓手配置: 独立身份、点位与强化文案随阵营切换', () => {
  const state = newFactionState('catcher');
  let mods = getModifiers(state.data);
  assert.equal(mods.faction, 'catcher');
  assert.equal(mods.role.name, '宿管阿姨');
  assert.equal(mods.scene.name, '大学宿舍楼下值守点');
  assert.equal(state.selectRole('worker'), true);
  mods = getModifiers(state.data);
  assert.equal(mods.role.name, '前台小姐姐');
  assert.ok(Math.abs(mods.critMult - 2.0 * 1.25) < 1e-9);
  state.creditCoins(600);
  assert.equal(state.selectScene('office'), true);
  mods = getModifiers(state.data);
  assert.equal(mods.scene.name, '写字楼外卖架值守点');
  assert.equal(describeUpgrade('speed', 0, mods).current, '基础绩效 +0%');
  assert.equal(describeUpgrade('auto', 0, mods).current, '未解锁自动搭档');
});

test('抓手抓现行: 贼影靠近后按住目标袋推进进度,抓获结算绩效', () => {
  const state = newFactionState('catcher', new MemoryStorage(), { rng: () => 0.5 });
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  startAndBegin(engine);
  const round = engine.round;
  assert.equal(round.faction, 'catcher');
  assert.ok(round.targetBagId >= 1 && round.targetBagId <= 3);
  assert.equal(round.watcher.state, 'hide');
  let guard = 0;
  while (engine.phase === PHASES.READY && round.watcher.state === 'hide' && guard < 400) {
    engine.update(20);
    guard += 1;
  }
  assert.equal(round.watcher.state, 'warn');
  engine.setControl({ holding: true, bagId: round.targetBagId, part: 'bag' });
  let elapsed = 0;
  while (engine.phase === PHASES.READY && elapsed < 4000) {
    engine.update(20);
    elapsed += 20;
  }
  engine.setControl({ holding: false, bagId: null, part: 'bag' });
  assert.equal(engine.phase, PHASES.RESOLUTION);
  const result = engine.lastResult;
  assert.equal(result.type, 'hit');
  assert.equal(result.faction, 'catcher');
  assert.equal(result.loot, null);
  assert.ok(result.gain > 0);
  assert.equal(engine.shift.hits, 1);
  assert.equal(engine.finishEarly(), true);
  const summary = engine.lastSummary;
  assert.equal(summary.faction, 'catcher');
  assert.equal(summary.outcome, 'early');
  assert.equal(summary.stamp, '提前交班');
  assert.equal(summary.credited, result.gain);
  assert.equal(summary.net, result.gain);
  assert.equal(state.data.wallet, result.gain);
  assert.equal(state.data.stats.hits, 1);
});

test('抓手放走与失职: 不按住目标袋则贼影带走外卖,失职拉满被投诉交班', () => {
  const state = newFactionState('catcher', new MemoryStorage(), { rng: () => 0.5 });
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  const scene = getModifiers(state.data).scene;
  startAndBegin(engine);
  for (let i = 0; i < scene.alertLimit; i += 1) {
    let elapsed = 0;
    while (engine.phase === PHASES.READY && elapsed < 12000) {
      engine.update(20);
      elapsed += 20;
    }
    assert.equal(engine.phase, PHASES.RESOLUTION);
    const miss = engine.lastResult;
    assert.equal(miss.reason, 'escaped');
    assert.equal(miss.faction, 'catcher');
    assert.equal(miss.alertDelta, 1);
    assert.equal(miss.alert, i + 1);
    finishRound(engine, DESIGN.MISS_RESOLVE_MS);
  }
  assert.equal(engine.phase, PHASES.SUMMARY);
  const summary = engine.lastSummary;
  assert.equal(summary.outcome, 'caught');
  assert.equal(summary.stamp, '失职被投诉');
  assert.equal(summary.credited, 0);
  assert.equal(summary.penalty, 0);
  assert.equal(summary.misses, scene.alertLimit);
  assert.equal(state.data.stats.caught, 1);
});

test('抓手自动搭档: 自动按目标袋抓现行,失手记为搭档走神', () => {
  const state = newFactionState('catcher', new MemoryStorage(), { rng: () => 0.5 });
  state.creditCoins(1000);
  assert.equal(state.buyUpgrade('auto').ok, true);
  assert.equal(state.setAutoEnabled(true), true);
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  startAndBegin(engine, true);
  assert.equal(engine.isAutoControlling(), true);
  assert.ok(engine.round.auto);
  assert.equal(engine.round.auto.bagId, engine.round.targetBagId);
  stepUntilNotReady(engine, 6000, 30);
  assert.equal(engine.lastResult.source, 'auto');
  assert.equal(engine.lastResult.type, 'hit');
  assert.equal(engine.lastResult.faction, 'catcher');

  const slipState = newFactionState('catcher', new MemoryStorage(), { rng: () => 0.9 });
  slipState.creditCoins(1000);
  slipState.buyUpgrade('auto');
  slipState.setAutoEnabled(true);
  const slipEngine = new GameEngine(slipState, { rng: () => 0.9 });
  slipEngine.activate();
  startAndBegin(slipEngine, true);
  stepUntilNotReady(slipEngine, 6000, 30);
  assert.equal(slipEngine.lastResult.reason, 'slipped');
  assert.equal(slipEngine.lastResult.alert, 1);
});

test('抓手盒饭补给: 花金币恢复精力,满精力与偷手阵营被拒', () => {
  const state = newFactionState('catcher');
  state.creditCoins(DESIGN.CATCHER_MEAL_COST);
  state.data.satiation = 20;
  const result = state.buyMeal();
  assert.equal(result.ok, true);
  assert.equal(result.cost, DESIGN.CATCHER_MEAL_COST);
  assert.equal(result.restored, DESIGN.CATCHER_MEAL_RESTORE);
  assert.equal(state.data.satiation, 20 + DESIGN.CATCHER_MEAL_RESTORE);
  assert.equal(state.data.wallet, 0);
  assert.equal(state.buyMeal().reason, 'poor');

  state.creditCoins(DESIGN.CATCHER_MEAL_COST);
  state.data.satiation = getModifiers(state.data).maxSatiation;
  assert.equal(state.buyMeal().reason, 'full');

  const thiefState = newState();
  assert.equal(thiefState.buyMeal().reason, 'faction');
  assert.equal(thiefState.sellItem('none').reason, 'missing');
  const otherCatcher = newFactionState('catcher');
  assert.equal(otherCatcher.sellItem('none').reason, 'faction');
});

let passed = 0;
const failures = [];
for (const { name, fn } of tests) {
  try {
    await fn();
    passed += 1;
    console.log(`通过  ${name}`);
  } catch (error) {
    failures.push({ name, error });
    console.error(`失败  ${name}`);
    console.error(error);
  }
}

console.log(`\n共 ${tests.length} 项,通过 ${passed} 项,失败 ${failures.length} 项`);
if (failures.length > 0) {
  process.exitCode = 1;
}
