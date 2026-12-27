/* 核心逻辑冒烟测试: 用内存存档驱动状态、公式、双阵营点按玩法与存档逻辑 */
import assert from 'node:assert/strict';
import { BASE_RULES, DESIGN } from '../src/config/design.js';
import { DEFAULT_FACTION } from '../src/config/factions.js';
import { SCENES, SCENE_MAP } from '../src/config/scenes.js';
import { ROLES, ROLE_MAP } from '../src/config/roles.js';
import { UPGRADES, UPGRADE_MAP } from '../src/config/upgrades.js';
import { ATTRIBUTE_INFO, LOOT_KINDS, TRAIT_MAP } from '../src/config/loot.js';
import { AI_FEATURE_COUNT, buildFeatures, createAiModel } from '../src/core/aiModel.js';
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

function settle(engine, maxMs = 3000, step = 20) {
  let elapsed = 0;
  while (engine.phase === PHASES.RESOLUTION && elapsed < maxMs) {
    engine.update(step);
    elapsed += step;
  }
  assert.notEqual(engine.phase, PHASES.RESOLUTION, '结算未在限定时间内完成');
  return engine.phase;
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

function advanceToCue(engine, maxMs = 4000, step = 20) {
  let elapsed = 0;
  while (
    engine.phase === PHASES.READY
    && engine.round
    && engine.round.state === 'hide'
    && elapsed < maxMs
  ) {
    engine.update(step);
    elapsed += step;
  }
  assert.equal(engine.phase, PHASES.READY);
  assert.notEqual(engine.round.state, 'hide', '未等到目标袋出现动静');
  return elapsed;
}

function advanceRoundEnd(engine, maxMs = 12000, step = 20) {
  let elapsed = 0;
  while (engine.phase === PHASES.READY && elapsed < maxMs) {
    engine.update(step);
    elapsed += step;
  }
  assert.equal(engine.phase, PHASES.RESOLUTION);
  return elapsed;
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
  assert.equal(ROLES.length, 7);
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

test('身份加成: 现实身份只带通用加成,不绑定点位', () => {
  const state = newState();
  let mods = getModifiers(state.data);
  assert.equal(mods.role.id, 'student');
  assert.equal(mods.scene.id, 'university');
  assert.ok(Math.abs(mods.incomeBonus - 0.25) < 1e-9);
  assert.ok(Math.abs(mods.incomeMult - 1.25) < 1e-9);
  assert.ok(Math.abs(mods.comboStep - 0.028) < 1e-9);

  state.selectRole('outsider');
  mods = getModifiers(state.data);
  assert.ok(Math.abs(mods.critMult - 2.0 * 1.25) < 1e-9);
  assert.ok(Math.abs(mods.incomeMult - 1.30) < 1e-9);
  state.data.totalEarned = 3200;
  state.selectScene('market');
  assert.ok(Math.abs(getModifiers(state.data).incomeMult - 1.30) < 1e-9);
  state.selectRole('repeater');
  assert.ok(Math.abs(getModifiers(state.data).incomeBonus - 0.30) < 1e-9);
  assert.equal(getModifiers(state.data).maxAlert, 8);
  state.selectRole('hajimi');
  assert.equal(getModifiers(state.data).maxAlert, 8);
  assert.ok(Math.abs(getModifiers(state.data).windowMult - 1.10) < 1e-9);
  assert.equal('affinityScene' in ROLE_MAP.student, false);
  assert.equal('affinityBonus' in ROLE_MAP.student, false);
  const catcher = newFactionState('catcher');
  assert.ok(Math.abs(getModifiers(catcher.data).incomeBonus - 0.25) < 1e-9);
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

test('偷手顺手拿走: 点击袋子立即到手并累积被注意,主动撤离存入背包并获奖励', () => {
  const state = newState();
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  startAndBegin(engine);
  const mods = getModifiers(state.data);
  const round = engine.round;
  assert.equal(round.bags.length, 3);
  assert.ok(round.bags.every((bag) => bag.kind && bag.platform && bag.conspicuous >= 1 && bag.baseValue > 0));
  engine.shift.crowdState = 'peak';
  engine.shift.watcherState = 'safe';
  engine.shift.risk = 0;
  engine.shift.riskOrders = 0;
  round.lucky = false;
  const first = round.bags[0];
  const expectedAttention = engine.thiefAttentionDelta(first);
  const result = engine.clickBag(1, 'bag', 'manual');
  assert.equal(result.type, first.seal ? 'crit' : 'hit');
  assert.equal(result.faction, 'thief');
  assert.equal(result.gain, calcGain(first.baseValue, 1, Boolean(first.seal), mods));
  assert.equal(result.attention, expectedAttention);
  assert.equal(engine.shift.alert, expectedAttention);
  assert.equal(result.loot.freshness, 1);
  assert.equal(state.data.satiation, 65 - DESIGN.ACTION_SATIATION_COST);
  settle(engine);
  assert.equal(engine.phase, PHASES.READY);

  engine.shift.crowdState = 'peak';
  engine.shift.watcherState = 'safe';
  engine.round.lucky = false;
  const second = engine.clickBag(2, 'bag', 'manual');
  assert.ok(second.gain > 0);
  settle(engine);
  assert.equal(engine.extract(), true);
  const summary = engine.lastSummary;
  assert.equal(summary.outcome, 'clean');
  assert.equal(summary.stamp, '美美撤离');
  assert.equal(summary.hits, 2);
  assert.equal(summary.stored, 2);
  assert.equal(state.data.backpack.length, 2);
  const gross = result.gain + second.gain;
  assert.equal(summary.cleanBonus, Math.round(gross * mods.scene.cleanBonus));
  assert.equal(summary.net, summary.cleanBonus);
  assert.equal(state.data.wallet, summary.cleanBonus);
  assert.equal(state.data.stats.hits, 2);
});

test('贵重目标: 点走显眼贵袋估值更高,同时更容易被注意', () => {
  const state = newState();
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  startAndBegin(engine);
  const mods = getModifiers(state.data);
  engine.shift.crowdState = 'normal';
  engine.shift.watcherState = 'safe';
  engine.shift.risk = 0;
  engine.round.lucky = false;
  const bag = engine.round.bags[0];
  bag.seal = true;
  bag.conspicuous = 2;
  bag.baseValue = 30;
  const result = engine.clickBag(1, 'bag', 'manual');
  assert.equal(result.type, 'crit');
  assert.equal(result.crit, true);
  assert.equal(result.gain, calcGain(30, 1, true, mods));
  assert.equal(result.loot.seal, true);
  assert.equal(result.attention, 2);
});

test('被注意上限: 累积被注意满额被逮,未撤外卖没收且背包旧物不受影响', () => {
  const state = newState();
  state.addLoot([{ kindId: 'mala', name: '麻辣烫', value: 12, nutrition: 18, attr: 'agility', freshness: 1 }]);
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  startAndBegin(engine);
  engine.shift.maxAlert = 3;
  engine.shift.crowdState = 'normal';
  engine.shift.watcherState = 'safe';
  engine.shift.risk = 0;
  engine.round.bags[0].conspicuous = 2;
  engine.round.lucky = false;
  const first = engine.clickBag(1, 'bag', 'manual');
  assert.equal(first.alert, 2);
  assert.equal(first.alertFull, false);
  settle(engine);
  assert.equal(engine.phase, PHASES.READY);
  engine.shift.crowdState = 'normal';
  engine.shift.watcherState = 'safe';
  engine.round.bags[0].conspicuous = 2;
  engine.round.lucky = false;
  const second = engine.clickBag(1, 'bag', 'manual');
  assert.equal(second.alert, 3);
  assert.equal(second.alertFull, true);
  settle(engine);
  assert.equal(engine.phase, PHASES.SUMMARY);
  const summary = engine.lastSummary;
  assert.equal(summary.outcome, 'caught');
  assert.equal(summary.stamp, '被逮个正着');
  assert.equal(summary.catchReason, 'alert');
  assert.equal(summary.stored, 0);
  assert.equal(summary.confiscated, 2);
  assert.equal(state.data.backpack.length, 1);
});

test('被抓原因: 站太久被逮记为 linger,注意逐步逼近上限', () => {
  const state = newState();
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  startAndBegin(engine);
  engine.shift.maxAlert = 3;
  engine.shift.watcherState = 'safe';
  engine.shift.risk = 0;
  engine.shift.crowdState = 'peak';
  let lingerEvents = 0;
  engine.addEventListener('state-changed', (event) => {
    if (event.detail?.reason === 'linger') lingerEvents += 1;
  });
  advance(engine, DESIGN.THIEF_LINGER_STEP_MS + 40);
  assert.equal(engine.shift.alert, 1);
  assert.equal(engine.phase, PHASES.READY);
  assert.equal(lingerEvents, 1);
  advance(engine, DESIGN.THIEF_LINGER_STEP_MS);
  assert.equal(engine.shift.alert, 2);
  assert.equal(engine.phase, PHASES.READY);
  advance(engine, DESIGN.THIEF_LINGER_STEP_MS);
  assert.equal(engine.shift.alert, 3);
  settle(engine);
  assert.equal(engine.phase, PHASES.SUMMARY);
  const summary = engine.lastSummary;
  assert.equal(summary.outcome, 'caught');
  assert.equal(summary.stamp, '被逮个正着');
  assert.equal(summary.catchReason, 'linger');
  assert.equal(summary.hits, 0);
  assert.equal(summary.confiscated, 0);
});

test('被抓原因: 折返时下手顶满注意记为 spotcheck', () => {
  const state = newState();
  const engine = new GameEngine(state, { rng: makeRng([0.5, 0.5, 0.5, 0.5, 0.25], 0.5) });
  engine.activate();
  startAndBegin(engine);
  assert.equal(engine.round.spotcheck, true);
  engine.shift.maxAlert = 3;
  engine.shift.crowdState = 'normal';
  engine.shift.watcherState = 'safe';
  engine.shift.risk = 0;
  engine.round.lucky = false;
  engine.round.bags[0].conspicuous = 1;
  const result = engine.clickBag(1, 'bag', 'manual');
  assert.equal(result.alert, 3);
  assert.equal(result.alertFull, true);
  assert.equal(result.redHanded, true);
  settle(engine);
  assert.equal(engine.phase, PHASES.SUMMARY);
  const summary = engine.lastSummary;
  assert.equal(summary.outcome, 'caught');
  assert.equal(summary.catchReason, 'spotcheck');
});

test('风声与人群掩护: 严查增加被注意,高峰人群与打岔降低被注意', () => {
  const crackState = newState();
  const crackEngine = new GameEngine(crackState, { rng: () => 0.5 });
  crackEngine.activate();
  startAndBegin(crackEngine);
  crackEngine.shift.crowdState = 'normal';
  crackEngine.shift.watcherState = 'safe';
  crackEngine.shift.risk = 1;
  crackEngine.shift.riskOrders = 3;
  crackEngine.round.lucky = false;
  crackEngine.round.bags[0].conspicuous = 1;
  const crackHit = crackEngine.clickBag(1, 'bag', 'manual');
  assert.equal(crackHit.attention, 2);
  assert.equal(crackEngine.shift.alert, 2);

  const coverState = newState();
  const coverEngine = new GameEngine(coverState, { rng: () => 0.5 });
  coverEngine.activate();
  startAndBegin(coverEngine);
  coverEngine.shift.crowdState = 'peak';
  coverEngine.shift.watcherState = 'safe';
  coverEngine.shift.risk = 0;
  coverEngine.round.lucky = true;
  coverEngine.round.bags[0].conspicuous = 1;
  const coverHit = coverEngine.clickBag(1, 'bag', 'manual');
  assert.equal(coverHit.attention, 1);
  assert.equal(coverEngine.shift.alert, 1);
});

test('存档写入与调试: 行动中不高频写入,外部修改本地存档后自动载入', () => {
  const storage = new MemoryStorage();
  const thiefKey = DESIGN.FACTION_STORAGE_KEYS.thief;
  const state = newState(storage);
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  const initialText = storage.getItem(thiefKey);
  startAndBegin(engine);
  engine.clickBag(1, 'bag', 'manual');
  assert.equal(storage.getItem(thiefKey), initialText, '行动中不应覆盖本地存档');
  assert.equal(state.data.satiation, 65 - DESIGN.ACTION_SATIATION_COST);

  const edited = JSON.parse(initialText);
  edited.wallet = 12345;
  edited.satiation = 88;
  storage.setItem(thiefKey, JSON.stringify(edited));
  assert.equal(state.syncExternal(), true);
  assert.equal(state.data.wallet, 12345);
  assert.equal(state.data.satiation, 88);
  settle(engine);
  assert.equal(engine.extract(), true);
  const bonus = engine.lastSummary.cleanBonus;
  assert.equal(state.data.wallet, 12345 + bonus);
  assert.notEqual(storage.getItem(thiefKey), JSON.stringify(edited));
});

test('外卖生命周期: 每次撤离后旧外卖新鲜度与售价、食用增益同步下降', () => {
  const state = newState();
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  const mods = getModifiers(state.data);
  startAndBegin(engine);
  engine.clickBag(1, 'bag', 'manual');
  settle(engine);
  engine.extract();
  const item = state.data.backpack[0];
  assert.equal(item.freshness, 1);
  const freshPrice = getSaleValue(item, mods);
  const freshNutrition = getFoodNutrition(item, mods);
  const freshGain = getFoodAttrGain(item);

  engine.leaveShift();
  startAndBegin(engine);
  engine.clickBag(2, 'bag', 'manual');
  settle(engine);
  engine.extract();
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
  engine.clickBag(1, 'bag', 'manual');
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

test('自动代班: 自动挑动静合适的袋子下手,未命中记为手滑', () => {
  const state = newState();
  state.creditCoins(1000);
  assert.equal(state.buyUpgrade('auto').ok, true);
  assert.equal(state.setAutoEnabled(true), true);
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  startAndBegin(engine, true);
  assert.equal(engine.isAutoControlling(), true);
  assert.ok(engine.round.auto);
  advanceRoundEnd(engine, 4000, 20);
  assert.equal(engine.phase, PHASES.RESOLUTION);
  assert.equal(engine.lastResult.source, 'auto');
  assert.equal(engine.lastResult.type, 'hit');
  settle(engine);
  assert.equal(engine.takeOverActiveShift(), true);
  assert.equal(state.data.autoEnabled, false);
  assert.equal(engine.extract(), true);

  const slipState = newState();
  slipState.creditCoins(1000);
  slipState.buyUpgrade('auto');
  slipState.setAutoEnabled(true);
  const slipEngine = new GameEngine(slipState, { rng: () => 0.9 });
  slipEngine.activate();
  startAndBegin(slipEngine, true);
  advanceRoundEnd(slipEngine, 4000, 20);
  assert.equal(slipEngine.phase, PHASES.RESOLUTION);
  assert.equal(slipEngine.lastResult.reason, 'slipped');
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
  assert.equal(getModifiers(state.data).role.name, '错拿的学生');
  state.creditCoins(300);
  assert.equal(state.selectRole('outsider'), true);
  state.save();

  assert.equal(state.switchFaction('catcher'), true);
  assert.equal(state.data.wallet, 70);
  assert.equal(state.data.upgrades.speed, 1);
  assert.equal(getModifiers(state.data).role.name, '取餐学生');

  const reloaded = new GameState(storage);
  assert.equal(reloaded.data.faction, 'catcher');
  assert.equal(reloaded.data.wallet, 70);
  assert.equal(reloaded.data.upgrades.speed, 1);
  reloaded.switchFaction('thief');
  assert.equal(reloaded.data.wallet, 300);
  assert.equal(reloaded.data.roleId, 'outsider');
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
  assert.equal(mods.role.name, '取餐学生');
  assert.equal(mods.scene.name, '宿舍楼下开放式货架');
  assert.equal(state.selectRole('guard'), true);
  mods = getModifiers(state.data);
  assert.equal(mods.role.name, '校卫队员');
  assert.ok(Math.abs(mods.critMult - 2.0 * 1.25) < 1e-9);
  state.creditCoins(600);
  assert.equal(state.selectScene('office'), true);
  mods = getModifiers(state.data);
  assert.equal(mods.scene.name, '教学楼连廊取餐点');
  assert.equal(describeUpgrade('speed', 0, mods).current, '基础收益 +0%');
  assert.equal(describeUpgrade('auto', 0, mods).current, '未解锁自动搭档');
});

test('抓手抓现行: 看行为线索,等对方拿起外卖后上前核对', () => {
  const state = newFactionState('catcher', new MemoryStorage(), { rng: () => 0.5 });
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  startAndBegin(engine);
  const round = engine.round;
  assert.equal(round.faction, 'catcher');
  assert.ok(round.person);
  assert.ok(round.person.cues.length > 0);

  const early = engine.confront('manual');
  assert.equal(early.type, 'ignored');
  assert.equal(early.reason, 'early');

  round.person.intent = 'thief';
  round.person.bagId = 1;
  round.person.pickedUp = true;
  const target = round.bags[0];
  const result = engine.confront('manual');
  assert.equal(result.type, target.seal ? 'crit' : 'hit');
  assert.equal(result.faction, 'catcher');
  assert.equal(result.loot, null);
  assert.ok(result.gain > 0);
  assert.equal(engine.shift.hits, 1);
  assert.equal(engine.shift.alert, 0);
  assert.equal(state.data.satiation, 65 - DESIGN.ACTION_SATIATION_COST);
  settle(engine);
  assert.equal(engine.extract(), true);
  const summary = engine.lastSummary;
  const mods = getModifiers(state.data);
  const allowance = Math.round(mods.scene.baseYield * BASE_RULES.CATCHER_SHIFT_ALLOWANCE / mods.scene.attempts);
  assert.equal(summary.faction, 'catcher');
  assert.equal(summary.outcome, 'clean');
  assert.equal(summary.stamp, '顺利收手');
  assert.equal(summary.stipend, 0);
  assert.equal(summary.catchEarned, result.gain);
  assert.equal(summary.allowance, allowance);
  assert.equal(summary.credited, result.gain + allowance);
  assert.equal(summary.cleanBonus, Math.round(summary.gross * mods.scene.cleanBonus));
  assert.equal(summary.net, summary.credited + summary.cleanBonus);
  assert.equal(state.data.wallet, summary.net);
  assert.equal(state.data.stats.hits, 1);
});

test('抓手失误: 误拦与放走各加 1 失误,满额被换下仍照常结算工时', () => {
  const state = newFactionState('catcher', new MemoryStorage(), { rng: () => 0.5 });
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  startAndBegin(engine);
  const mods = getModifiers(state.data);
  assert.equal(engine.shift.maxAlert, mods.scene.alertLimit);

  engine.round.person.intent = 'normal';
  engine.round.person.pickedUp = true;
  const wrong = engine.confront('manual');
  assert.equal(wrong.type, 'miss');
  assert.equal(wrong.reason, 'wrong_person');
  assert.equal(wrong.alertDelta, 1);
  settle(engine);
  assert.equal(engine.phase, PHASES.READY);
  assert.equal(engine.shift.alert, 1);

  engine.round.person.intent = 'thief';
  engine.round.person.approachAt = 0;
  engine.round.person.grabAt = 0;
  engine.round.person.leaveAt = 0;
  engine.round.person.pickedUp = false;
  advanceRoundEnd(engine);
  assert.equal(engine.lastResult.reason, 'escaped');
  assert.equal(engine.shift.alert, 2);
  settle(engine);
  assert.equal(engine.phase, PHASES.READY);

  engine.round.person.intent = 'thief';
  engine.round.person.approachAt = 0;
  engine.round.person.grabAt = 0;
  engine.round.person.leaveAt = 0;
  engine.round.person.pickedUp = false;
  advanceRoundEnd(engine);
  assert.equal(engine.lastResult.reason, 'escaped');
  assert.equal(engine.shift.alert, 3);
  settle(engine);
  assert.equal(engine.phase, PHASES.SUMMARY);
  const summary = engine.lastSummary;
  assert.equal(summary.outcome, 'caught');
  assert.equal(summary.stamp, '失误满额收手');
  assert.equal(summary.stipend, 0);
  assert.equal(summary.catchEarned, 0);
  assert.equal(summary.cleanBonus, 0);
  assert.equal(summary.misses, 3);
  assert.equal(summary.allowance, Math.round(mods.scene.baseYield * BASE_RULES.CATCHER_SHIFT_ALLOWANCE * 3 / mods.scene.attempts));
  assert.ok(summary.allowance > 0);
  assert.equal(summary.credited, summary.allowance);
  assert.equal(summary.net, summary.credited);
  assert.equal(state.data.wallet, summary.net);
  assert.equal(state.data.stats.caught, 1);
});

test('抓手连抓: 连续抓到偷手提高连抓倍率', () => {
  const state = newFactionState('catcher', new MemoryStorage(), { rng: () => 0.5 });
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  startAndBegin(engine);
  engine.round.person.intent = 'thief';
  engine.round.person.pickedUp = true;
  const result = engine.confront('manual');
  assert.equal(result.combo, 1);
  settle(engine);
  assert.equal(engine.phase, PHASES.READY);
  engine.round.person.intent = 'thief';
  engine.round.person.pickedUp = true;
  const second = engine.confront('manual');
  assert.equal(second.combo, 2);
});

test('抓手自动搭档: 自动核对偷手,未命中记为搭档走神', () => {
  const state = newFactionState('catcher', new MemoryStorage(), { rng: () => 0.5 });
  state.creditCoins(1000);
  assert.equal(state.buyUpgrade('auto').ok, true);
  assert.equal(state.setAutoEnabled(true), true);
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  startAndBegin(engine, true);
  assert.equal(engine.isAutoControlling(), true);
  assert.ok(engine.round.auto);
  engine.round.person.intent = 'thief';
  advanceRoundEnd(engine, 4000, 20);
  assert.equal(engine.phase, PHASES.RESOLUTION);
  assert.equal(engine.lastResult.source, 'auto');
  assert.equal(engine.lastResult.type, 'hit');
  assert.equal(engine.lastResult.faction, 'catcher');
  settle(engine);
  assert.equal(engine.takeOverActiveShift(), true);
  assert.equal(engine.extract(), true);

  const slipState = newFactionState('catcher', new MemoryStorage(), { rng: () => 0.9 });
  slipState.creditCoins(1000);
  slipState.buyUpgrade('auto');
  slipState.setAutoEnabled(true);
  const slipEngine = new GameEngine(slipState, { rng: () => 0.9 });
  slipEngine.activate();
  startAndBegin(slipEngine, true);
  slipEngine.round.person.intent = 'thief';
  advanceRoundEnd(slipEngine, 4000, 20);
  assert.equal(slipEngine.phase, PHASES.RESOLUTION);
  assert.equal(slipEngine.lastResult.reason, 'slipped');
  assert.equal(slipEngine.shift.alert, 1);
});

test('买饭与赊账: 双阵营均可花金币恢复饱食度,金币不足可赊账且满饱食度被拒', () => {
  const state = newFactionState('catcher');
  state.creditCoins(DESIGN.CATCHER_MEAL_COST);
  state.data.satiation = 20;
  const result = state.buyMeal();
  assert.equal(result.ok, true);
  assert.equal(result.cost, DESIGN.CATCHER_MEAL_COST);
  assert.equal(result.restored, DESIGN.CATCHER_MEAL_RESTORE);
  assert.equal(state.data.satiation, 20 + DESIGN.CATCHER_MEAL_RESTORE);
  assert.equal(state.data.wallet, 0);
  assert.equal(result.wallet, 0);

  const credit = state.buyMeal();
  assert.equal(credit.ok, true);
  assert.equal(state.data.wallet, -DESIGN.CATCHER_MEAL_COST);
  assert.equal(credit.wallet, -DESIGN.CATCHER_MEAL_COST);
  state.creditCoins(DESIGN.CATCHER_MEAL_COST + 15);
  assert.equal(state.data.wallet, 15);

  state.data.satiation = getModifiers(state.data).maxSatiation;
  assert.equal(state.buyMeal().reason, 'full');

  const thiefState = newState();
  assert.equal(thiefState.data.backpack.length, 0);
  thiefState.data.satiation = DESIGN.START_MIN_SATIATION - 1;
  assert.equal(thiefState.canStartAction(), false);
  const thiefMeal = thiefState.buyMeal();
  assert.equal(thiefMeal.ok, true);
  assert.equal(thiefMeal.restored, DESIGN.CATCHER_MEAL_RESTORE);
  assert.equal(thiefMeal.wallet, -DESIGN.CATCHER_MEAL_COST);
  assert.equal(thiefState.data.satiation, DESIGN.START_MIN_SATIATION - 1 + DESIGN.CATCHER_MEAL_RESTORE);
  assert.equal(thiefState.canStartAction(), true);
  assert.equal(thiefState.sellItem('none').reason, 'missing');
  const otherCatcher = newFactionState('catcher');
  assert.equal(otherCatcher.sellItem('none').reason, 'faction');
});

test('饱食兜底: 负金币可保存,彻查不加深欠款,后续收益自动抵扣', () => {
  const storage = new MemoryStorage();
  const raw = rawSave({ wallet: -40, satiation: DESIGN.START_MIN_SATIATION - 1 });
  storage.setItem(DESIGN.FACTION_STORAGE_KEYS.thief, JSON.stringify(raw));
  const state = newState(storage);
  assert.equal(state.data.wallet, -40);
  assert.equal(state.data.backpack.length, 0);
  assert.equal(state.canStartAction(), false);

  const meal = state.buyMeal();
  assert.equal(meal.ok, true);
  assert.equal(state.data.wallet, -40 - DESIGN.CATCHER_MEAL_COST);
  assert.equal(state.canStartAction(), true);
  assert.equal(state.debitCoins(10), 0);
  assert.equal(state.data.wallet, -40 - DESIGN.CATCHER_MEAL_COST);

  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  assert.equal(engine.startShift(), true);

  state.creditCoins(25);
  assert.equal(state.data.wallet, -40 - DESIGN.CATCHER_MEAL_COST + 25);
  state.save();
  const reloaded = newState(storage);
  assert.equal(reloaded.data.wallet, -40 - DESIGN.CATCHER_MEAL_COST + 25);
});

test('对手经验进化: 双向加权与线性衰减', () => {
  const model = createAiModel();
  const initial = model.getState('thief');
  assert.equal(initial.samples, 12);
  assert.equal(initial.weights.length, AI_FEATURE_COUNT);
  const feature = [1, 0, 0, 0, 0, 0];
  const baseThief = model.score('thief', feature);
  const baseCatcher = model.score('catcher', feature);
  model.record({ faction: 'thief', won: true, features: feature });
  const ownDelta = model.score('thief', feature) - baseThief;
  const oppDelta = model.score('catcher', feature) - baseCatcher;
  assert.ok(ownDelta > 0 && oppDelta < 0);
  assert.ok(Math.abs(ownDelta + oppDelta * 3) < 1e-9);
  let prev = ownDelta;
  for (let i = 0; i < 8; i += 1) {
    const before = model.score('thief', feature);
    model.record({ faction: 'thief', won: true, features: feature });
    const delta = model.score('thief', feature) - before;
    assert.ok(delta < prev);
    prev = delta;
  }
  const beforeLoss = model.score('thief', feature);
  model.record({ faction: 'thief', won: false, features: feature });
  assert.ok(model.score('thief', feature) < beforeLoss);
});

test('对手经验清空: 恢复初始体量并生成标准特征', () => {
  const model = createAiModel();
  const initial = model.getState('thief');
  model.record({ faction: 'thief', won: true, features: [0, 1, 1, 0, 1, 0] });
  assert.ok(model.getState('thief').samples > initial.samples);
  model.clear();
  assert.deepEqual(model.getState('thief'), initial);
  assert.equal(model.getState('catcher').samples, 12);
  const built = buildFeatures({
    faction: 'thief',
    bag: { conspicuous: 3, seal: true },
    shift: { crowdState: 'peak', watcherState: 'patrol', alert: 2, maxAlert: 8 },
    lastOutcome: 1
  });
  assert.equal(built.length, AI_FEATURE_COUNT);
  assert.equal(built[0], 1);
  assert.equal(built[1], 1);
  assert.equal(built[2], 1);
  assert.equal(built[4], 1);
  assert.equal(built[5], 1);
});


test('点位现场脾气: 不同点位初始留意与事件倾向不同', () => {
  const uniEngine = new GameEngine(newState(), { rng: () => 0.25 });
  uniEngine.activate();
  startAndBegin(uniEngine);
  assert.equal(uniEngine.shift.watcherState, 'safe');

  const luxState = newState();
  luxState.creditCoins(SCENE_MAP.luxury.unlockAt);
  assert.equal(luxState.selectScene('luxury'), true);
  const luxEngine = new GameEngine(luxState, { rng: () => 0.25 });
  luxEngine.activate();
  startAndBegin(luxEngine);
  assert.equal(luxEngine.shift.watcherState, 'look');
});

test('折返事件: 偷手这轮下手被注意额外 +2 并记入红手次数', () => {
  const state = newState();
  const engine = new GameEngine(state, { rng: makeRng([0.5, 0.5, 0.5, 0.5, 0.25], 0.5) });
  engine.activate();
  startAndBegin(engine);
  engine.shift.crowdState = 'normal';
  engine.shift.watcherState = 'safe';
  engine.shift.risk = 0;
  engine.round.lucky = false;
  const bag = engine.round.bags[0];
  bag.conspicuous = 1;
  const result = engine.clickBag(1, 'bag', 'manual');
  assert.equal(result.attention, 3);
  assert.equal(result.redHanded, true);
  settle(engine);
  assert.equal(engine.extract(), true);
  const summary = engine.lastSummary;
  assert.equal(summary.outcome, 'clean');
  assert.equal(summary.redHanded, 1);
});

test('折返事件: 抓手核对窗口收紧三成', () => {
  const state = newFactionState('catcher');
  const engine = new GameEngine(state, { rng: makeRng([0.5, 0.5, 0.5, 0.5, 0.25], 0.5) });
  engine.activate();
  startAndBegin(engine);
  assert.equal(engine.round.spotcheck, true);
  const span = engine.round.person.leaveAt - engine.round.person.grabAt;
  const fullSpan = DESIGN.CATCHER_LEAVE_WINDOW_MIN_MS + 0.5 * DESIGN.CATCHER_LEAVE_WINDOW_VAR_MS;
  assert.equal(span, Math.round(fullSpan * 0.7));
});

test('抓手放行收入: 整班只放行正常取餐也有值守补贴与工时津贴', () => {
  const state = newFactionState('catcher', new MemoryStorage(), { rng: () => 0.5 });
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  startAndBegin(engine);
  const mods = getModifiers(state.data);
  const attempts = engine.shift.attempts;
  const stipend = Math.max(1, Math.round(mods.scene.baseYield * BASE_RULES.CATCHER_ROUND_STIPEND));
  for (let i = 0; i < attempts; i += 1) {
    assert.equal(engine.phase, PHASES.READY);
    const person = engine.round.person;
    person.intent = 'normal';
    person.approachAt = 0;
    person.grabAt = 0;
    person.leaveAt = 0;
    engine.update(20);
  }
  assert.equal(engine.phase, PHASES.SUMMARY);
  const summary = engine.lastSummary;
  const expectedAllowance = Math.max(1, Math.round(mods.scene.baseYield * BASE_RULES.CATCHER_SHIFT_ALLOWANCE));
  assert.equal(summary.outcome, 'clean');
  assert.equal(summary.hits, 0);
  assert.equal(summary.misses, 0);
  assert.equal(summary.stipend, stipend * attempts);
  assert.equal(summary.catchEarned, 0);
  assert.equal(summary.allowance, expectedAllowance);
  assert.equal(summary.gross, expectedAllowance + stipend * attempts);
  assert.equal(summary.credited, summary.gross);
  assert.equal(summary.cleanBonus, Math.round(summary.gross * mods.scene.cleanBonus));
  assert.equal(summary.net, summary.credited + summary.cleanBonus);
  assert.equal(state.data.wallet, summary.net);
  assert.equal(state.data.satiation, 65 - DESIGN.ACTION_SATIATION_COST * attempts);
});

test('抓手收手门槛: 未守满一轮不可收手,守一轮后所得非零', () => {
  const state = newFactionState('catcher', new MemoryStorage(), { rng: () => 0.5 });
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  startAndBegin(engine);
  assert.equal(engine.finishEarly(), false);
  assert.equal(engine.phase, PHASES.READY);
  engine.round.person.intent = 'normal';
  engine.round.person.approachAt = 0;
  engine.round.person.grabAt = 0;
  engine.round.person.leaveAt = 0;
  engine.update(20);
  assert.equal(engine.phase, PHASES.READY);
  assert.equal(engine.extract(), true);
  const summary = engine.lastSummary;
  assert.equal(summary.outcome, 'clean');
  assert.ok(summary.allowance >= 1);
  assert.ok(summary.stipend >= 1);
  assert.ok(summary.net > 0);
});

test('抓手贵重目标: 拦下带封签的偷手触发人赃并获并计入连抓', () => {
  const state = newFactionState('catcher', new MemoryStorage(), { rng: () => 0.5 });
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  startAndBegin(engine);
  const mods = getModifiers(state.data);
  engine.round.person.intent = 'thief';
  engine.round.person.bagId = 2;
  engine.round.person.pickedUp = true;
  const bag = engine.round.bags[1];
  bag.seal = true;
  bag.baseValue = 24;
  const result = engine.confront('manual');
  assert.equal(result.type, 'crit');
  assert.equal(result.crit, true);
  assert.equal(result.gain, calcGain(24, 1, true, mods));
  assert.equal(engine.shift.crits, 1);
  settle(engine);
  assert.equal(engine.extract(), true);
  assert.equal(engine.lastSummary.crits, 1);
});

test('离线搭档: 自动搭档离线按工时、值守与抓获折算金币', () => {
  const state = newFactionState('catcher', new MemoryStorage());
  state.creditCoins(1000);
  assert.equal(state.buyUpgrade('auto').ok, true);
  assert.equal(state.setAutoEnabled(true), true);
  assert.ok(calcOfflineCoins(getModifiers(state.data), 3600) > 0);
});

test('图鉴扩展: 新增外卖品类数值合法并参与抽取', () => {
  const ids = new Set(LOOT_KINDS.map((kind) => kind.id));
  for (const id of ['jianbing', 'guandongzhu', 'zhujiao']) {
    assert.ok(ids.has(id), `缺少品类 ${id}`);
  }
  assert.ok(LOOT_KINDS.length >= 10);
  for (const kind of LOOT_KINDS) {
    assert.ok(kind.value > 0 && kind.nutrition > 0);
    assert.ok(kind.conspicuous >= 1 && kind.conspicuous <= 3);
    assert.ok(kind.attr && kind.weight > 0);
  }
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
