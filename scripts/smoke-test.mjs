/* 核心逻辑冒烟测试: 用内存存档直接驱动状态、公式与第一人称取餐引擎,不依赖浏览器 */
import assert from 'node:assert/strict';
import { DESIGN } from '../src/config/design.js';
import { SCENES, SCENE_MAP } from '../src/config/scenes.js';
import { ROLES, ROLE_MAP } from '../src/config/roles.js';
import { UPGRADES, UPGRADE_MAP } from '../src/config/upgrades.js';
import {
  calcGain,
  calcOfflineCoins,
  getAutoHitRateForLevel,
  getModifiers,
  getUpgradeCost,
  isAutoUnlocked,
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

function newState(storage = new MemoryStorage()) {
  return new GameState(storage);
}

/* 可编排随机源: 依次返回给定值,耗尽后回落到默认值 */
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

/* 按住指定袋子直到本轮出结果,默认按住目标袋 */
function grab(engine, { part = 'bag', bagId = null } = {}) {
  const round = engine.round;
  assert.ok(round);
  engine.setControl({
    holding: true,
    bagId: bagId ?? round.targetBagId,
    part
  });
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

function rawSave(overrides = {}) {
  const base = createDefaultState(Date.now());
  return {
    ...base,
    ...overrides,
    upgrades: { ...base.upgrades, ...(overrides.upgrades || {}) },
    stats: { ...base.stats, ...(overrides.stats || {}) }
  };
}

test('默认存档: 初始金币、身份、档口与解锁状态正确', () => {
  const state = newState();
  const data = state.data;
  assert.equal(data.schema, DESIGN.SAVE_SCHEMA);
  assert.equal(data.wallet, 0);
  assert.equal(data.totalEarned, 0);
  assert.equal(data.roleId, DESIGN.DEFAULT_ROLE_ID);
  assert.equal(data.sceneId, DESIGN.DEFAULT_SCENE_ID);
  assert.equal(data.autoEnabled, false);
  assert.equal(data.soundOn, true);
  for (const upgrade of UPGRADES) {
    assert.equal(data.upgrades[upgrade.id], 0);
  }
  assert.equal(ROLES.length, 4);
  assert.equal(SCENES.length, 4);
});

test('档口解锁: 累计收益达标后自动可用,未达标不可选', () => {
  const state = newState();
  const office = SCENE_MAP.office;
  const market = SCENE_MAP.market;
  const luxury = SCENE_MAP.luxury;
  assert.equal(isSceneUnlocked(SCENE_MAP.university, state.data), true);
  assert.equal(isSceneUnlocked(office, state.data), false);
  assert.equal(state.selectScene('office'), false);
  assert.equal(state.data.sceneId, 'university');

  state.creditCoins(office.unlockAt);
  assert.equal(isSceneUnlocked(office, state.data), true);
  assert.equal(state.selectScene('office'), true);
  assert.equal(state.data.sceneId, 'office');
  assert.equal(isSceneUnlocked(market, state.data), false);
  assert.equal(state.selectScene('market'), false);

  state.creditCoins(market.unlockAt);
  assert.equal(state.selectScene('market'), true);
  assert.equal(isSceneUnlocked(luxury, state.data), false);
  state.creditCoins(luxury.unlockAt);
  assert.equal(state.selectScene('luxury'), true);
  assert.equal(state.getUnlockedSceneCount(), 4);
});

test('身份加成: 四种身份的主加成与主场加成分别生效', () => {
  const state = newState();
  let mods = getModifiers(state.data);
  assert.equal(mods.role.id, 'student');
  assert.equal(mods.scene.id, 'university');
  assert.ok(Math.abs(mods.affinity - 0.25) < 1e-9);
  assert.ok(Math.abs(mods.affinityMult - 1.25) < 1e-9);
  assert.ok(Math.abs(mods.comboStep - 0.028) < 1e-9);

  state.selectRole('worker');
  mods = getModifiers(state.data);
  assert.equal(mods.role.id, 'worker');
  assert.ok(Math.abs(mods.critMult - 2.0 * 1.25) < 1e-9);
  assert.equal(mods.affinity, 0);

  state.data.totalEarned = 600;
  state.selectScene('office');
  mods = getModifiers(state.data);
  assert.ok(Math.abs(mods.critMult - 2.1 * 1.25) < 1e-9);
  assert.ok(Math.abs(mods.affinity - 0.35) < 1e-9);
  assert.ok(Math.abs(mods.affinityMult - 1.35) < 1e-9);

  state.selectRole('nightcat');
  mods = getModifiers(state.data);
  assert.ok(Math.abs(mods.critChance - (0.14 + 0.06)) < 1e-9);

  state.selectRole('scout');
  mods = getModifiers(state.data);
  assert.equal(mods.maxAlert, 3 + 1);
  assert.ok(Math.abs(mods.windowMult - 1.18) < 1e-9);
  assert.ok(Math.abs(mods.halfWindowDeg - 28 * 1.18) < 1e-9);

  state.selectScene('university');
  state.selectRole('student');
  mods = getModifiers(state.data);
  assert.equal(ROLE_MAP.student.affinityScene, 'university');
  assert.equal(mods.role.id, 'student');
  assert.ok(Math.abs(mods.halfWindowDeg - 28) < 1e-9);
});

test('强化购买: 余额不足被拒,费用递增,满级与自动代班解锁正确', () => {
  const state = newState();
  state.creditCoins(10);
  const poor = state.buyUpgrade('speed');
  assert.equal(poor.ok, false);
  assert.equal(poor.reason, 'poor');
  assert.equal(poor.shortfall, 20);
  assert.equal(state.data.wallet, 10);
  assert.equal(state.data.upgrades.speed, 0);

  state.creditCoins(5000);
  const first = state.buyUpgrade('speed');
  assert.equal(first.ok, true);
  assert.equal(first.level, 1);
  assert.equal(first.cost, 30);
  assert.equal(state.data.upgrades.speed, 1);
  const cost1 = getUpgradeCost(UPGRADE_MAP.speed, 1);
  const cost2 = getUpgradeCost(UPGRADE_MAP.speed, 2);
  assert.ok(cost1 > 30);
  assert.ok(cost2 > cost1);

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
  const autoBuy = state.buyUpgrade('auto');
  assert.equal(autoBuy.ok, true);
  assert.equal(autoBuy.unlockedAuto, true);
  assert.equal(isAutoUnlocked(state.data), true);
  assert.equal(state.setAutoEnabled(true), true);
  assert.equal(state.data.autoEnabled, true);

  for (let level = 1; level < UPGRADE_MAP.auto.maxLevel; level += 1) {
    state.creditCoins(100000);
    assert.equal(state.buyUpgrade('auto').ok, true);
  }
  assert.equal(state.data.upgrades.auto, UPGRADE_MAP.auto.maxLevel);
  const maxed = state.buyUpgrade('auto');
  assert.equal(maxed.ok, false);
  assert.equal(maxed.reason, 'max');
  assert.equal(getAutoHitRateForLevel(1), 0.8);
  assert.ok(Math.abs(getAutoHitRateForLevel(2) - 0.82) < 1e-9);
  assert.equal(getAutoHitRateForLevel(10), 0.98);
});

test('第一人称取餐: 按住目标袋得手,小票尾号齐全,打满全部单数安全收工', () => {
  const state = newState();
  const engine = new GameEngine(state, { rng: () => 0.5 });
  const events = [];
  engine.addEventListener('attempt', (event) => events.push(event.detail));
  engine.activate();
  assert.equal(engine.sessionActive, true);
  assert.equal(engine.phase, PHASES.IDLE);

  const mods = getModifiers(state.data);
  const scene = mods.scene;
  startAndBegin(engine);
  const firstRound = engine.round;
  assert.equal(firstRound.targetBagId, 2);
  assert.equal(firstRound.bags.length, 3);
  assert.equal(new Set(firstRound.bags.map((bag) => bag.tail)).size, 3);
  assert.equal(firstRound.targetTail, firstRound.bags[1].tail);
  assert.equal(firstRound.targetTail, 56);
  assert.equal(firstRound.hasGoldenSeal, false);
  assert.equal(firstRound.holdMs, DESIGN.GRAB_HOLD_MS);
  assert.equal(firstRound.timeLimit, Math.round(scene.roundTime * DESIGN.ORDER_TIME_FACTOR));

  let expectedGross = 0;
  for (let i = 0; i < scene.attempts; i += 1) {
    assert.equal(engine.phase, PHASES.READY);
    const round = engine.round;
    const nextCombo = Math.min(mods.comboCap, engine.shift.combo + 1);
    const expectedGain = calcGain(round.baseValue, nextCombo, false, mods);
    const result = grab(engine);
    assert.equal(result.type, 'hit');
    assert.equal(result.source, 'manual');
    assert.equal(result.gain, expectedGain);
    assert.equal(result.combo, nextCombo);
    assert.equal(result.alert, 0);
    assert.equal(result.targetTail, round.targetTail);
    assert.equal(result.pickedBagId, round.targetBagId);
    expectedGross += expectedGain;
    finishRound(engine, DESIGN.ROUND_RESOLVE_MS);
  }

  assert.equal(engine.phase, PHASES.SUMMARY);
  const summary = engine.lastSummary;
  assert.equal(summary.outcome, 'clean');
  assert.equal(summary.hits, scene.attempts);
  assert.equal(summary.crits, 0);
  assert.equal(summary.misses, 0);
  assert.equal(summary.attemptsDone, scene.attempts);
  assert.equal(summary.gross, expectedGross);
  assert.equal(summary.cleanBonus, Math.round(expectedGross * scene.cleanBonus));
  assert.equal(summary.penalty, 0);
  assert.equal(summary.net, summary.gross + summary.cleanBonus);
  assert.equal(summary.alert, 0);
  assert.equal(summary.events, 0);
  assert.equal(state.data.wallet, summary.net);
  assert.equal(state.data.totalEarned, summary.net);
  assert.equal(state.data.stats.shifts, 1);
  assert.equal(state.data.stats.hits, scene.attempts);
  assert.equal(state.data.stats.bestCombo, scene.attempts);
  assert.equal(events.length, scene.attempts);
  assert.equal(events[0].combo, 1);
});

test('金色封签: 按住目标袋封签取餐触发暴击,收益乘暴击倍率', () => {
  const state = newState();
  const engine = new GameEngine(state, { rng: makeRng([0.5, 0.5, 0.05]) });
  engine.activate();
  const mods = getModifiers(state.data);
  startAndBegin(engine);
  const round = engine.round;
  assert.equal(round.targetBagId, 2);
  assert.equal(round.hasGoldenSeal, true);

  const result = grab(engine, { part: 'seal' });
  assert.equal(result.type, 'crit');
  assert.equal(result.crit, true);
  assert.equal(result.hasGoldenSeal, true);
  assert.equal(result.combo, 1);
  assert.equal(result.gain, calcGain(round.baseValue, 1, true, mods));
  assert.equal(engine.shift.crits, 1);
  assert.equal(state.data.wallet, result.gain);
});

test('拿错袋: 按住非目标袋进度走满判错拿,警戒 +1 并标出拿错的袋', () => {
  const state = newState();
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  startAndBegin(engine);
  const round = engine.round;
  const wrongId = round.targetBagId === 1 ? 2 : 1;
  const result = grab(engine, { bagId: wrongId });
  assert.equal(result.type, 'miss');
  assert.equal(result.reason, 'wrong');
  assert.equal(result.source, 'manual');
  assert.equal(result.pickedBagId, wrongId);
  assert.equal(result.targetTail, round.targetTail);
  assert.equal(result.alert, 1);
  assert.equal(result.alertDelta, 1);
  assert.equal(engine.shift.hits, 0);
  assert.equal(engine.shift.misses, 1);
});

test('松手与移开: 抓取进度回落,重新按住仍可完成', () => {
  const state = newState();
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  startAndBegin(engine);
  const round = engine.round;
  assert.equal(round.targetBagId, 2);

  engine.setControl({ holding: true, bagId: round.targetBagId, part: 'bag' });
  for (let i = 0; i < 20; i += 1) engine.update(20);
  const progress1 = engine.round.holdProgress;
  assert.ok(progress1 > 0.42 && progress1 < 0.55, `进度应在五成左右,实际 ${progress1}`);
  assert.equal(engine.phase, PHASES.READY);

  engine.setControl({ holding: false, bagId: null, part: 'bag' });
  for (let i = 0; i < 5; i += 1) engine.update(30);
  const progress2 = engine.round.holdProgress;
  assert.ok(progress2 > 0.04 && progress2 < progress1, `进度应回落,实际 ${progress2}`);
  assert.equal(engine.phase, PHASES.READY);

  const result = grab(engine);
  assert.equal(result.type, 'hit');
  assert.equal(result.combo, 1);
});

test('松手不涨进度,超时判失手并增加警戒', () => {
  const state = newState();
  const engine = new GameEngine(state, { rng: () => 0.5 });
  const events = [];
  engine.addEventListener('attempt', (event) => events.push(event.detail));
  engine.activate();
  startAndBegin(engine);
  const round = engine.round;

  engine.setControl({ holding: false, bagId: null, part: 'bag' });
  for (let i = 0; i < 10; i += 1) engine.update(50);
  assert.equal(engine.round.holdProgress, 0);
  assert.equal(engine.phase, PHASES.READY);

  stepUntilNotReady(engine, 15000, 80);
  const result = engine.lastResult;
  assert.equal(result.type, 'miss');
  assert.equal(result.reason, 'timeout');
  assert.equal(result.source, 'manual');
  assert.equal(result.targetTail, round.targetTail);
  assert.equal(result.alert, 1);
  assert.equal(result.alertDelta, 1);
  assert.equal(result.gain, 0);
  assert.equal(events.length, 1);
  assert.equal(engine.shift.attemptsDone, 1);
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
  assert.ok(Math.abs(toWarn - 3296) <= 40, `安全期时长异常: ${toWarn}`);

  let toLook = 0;
  while (engine.round.watcher.state === 'warn' && toLook < 2000) {
    engine.update(20);
    toLook += 20;
  }
  assert.equal(engine.round.watcher.state, 'look');
  assert.ok(Math.abs(toLook - DESIGN.WATCHER_WARN_MS) <= 40, `回头预警时长异常: ${toLook}`);

  let toSafe = 0;
  while (engine.round.watcher.state === 'look' && toSafe < 3000) {
    engine.update(20);
    toSafe += 20;
  }
  assert.equal(engine.round.watcher.state, 'safe');
  assert.ok(toSafe >= 850, `被注视时长异常: ${toSafe}`);
  assert.equal(engine.phase, PHASES.READY);
});

test('视线被抓: 正盯着这边时还按住取餐,警戒 +1 且连击清零', () => {
  const state = newState();
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  startAndBegin(engine);
  waitForLook(engine);
  engine.setControl({ holding: true, bagId: engine.round.targetBagId, part: 'bag' });
  const elapsed = stepUntilNotReady(engine, 2000, 20);
  assert.ok(elapsed >= 300 && elapsed <= 420, `被发现耗时异常: ${elapsed}`);
  const result = engine.lastResult;
  assert.equal(result.type, 'miss');
  assert.equal(result.reason, 'seen');
  assert.equal(result.source, 'manual');
  assert.equal(result.alert, 1);
  assert.equal(result.alertDelta, 1);
  assert.equal(result.redHanded, false);
  assert.equal(result.combo, 0);
  assert.equal(engine.shift.attemptsDone, 1);

  finishRound(engine, DESIGN.MISS_RESOLVE_MS);
  assert.equal(engine.phase, PHASES.READY);
  assert.equal(engine.round.watcher.state, 'safe');

  const result2 = grab(engine);
  assert.equal(result2.type, 'hit');
  assert.equal(result2.combo, 1);
});

test('连续被看见: 警戒拉满被逮并扣封口费', () => {
  const state = newState();
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  const scene = getModifiers(state.data).scene;
  startAndBegin(engine);

  for (let i = 0; i < scene.alertLimit; i += 1) {
    assert.equal(engine.phase, PHASES.READY);
    waitForLook(engine);
    engine.setControl({ holding: true, bagId: engine.round.targetBagId, part: 'bag' });
    stepUntilNotReady(engine, 2000, 20);
    assert.equal(engine.lastResult.reason, 'seen');
    assert.equal(engine.lastResult.alert, i + 1);
    engine.setControl({ holding: false, bagId: null, part: 'bag' });
    finishRound(engine, DESIGN.MISS_RESOLVE_MS);
  }

  assert.equal(engine.phase, PHASES.SUMMARY);
  const summary = engine.lastSummary;
  assert.equal(summary.outcome, 'caught');
  assert.equal(summary.caught, true);
  assert.equal(summary.early, false);
  assert.equal(summary.alert, scene.alertLimit);
  assert.equal(summary.alertMax, scene.alertLimit);
  assert.equal(summary.hits, 0);
  assert.equal(summary.misses, scene.alertLimit);
  assert.equal(summary.attemptsDone, scene.alertLimit);
  assert.equal(summary.gross, 0);
  assert.equal(summary.cleanBonus, 0);
  assert.equal(summary.penalty, 0);
  assert.equal(summary.net, 0);
  assert.equal(state.data.stats.caught, 1);
  assert.equal(state.data.stats.misses, scene.alertLimit);
});

test('突发回马枪: 触发横幅事件,正盯着时还动手记回马枪且警戒 +2', () => {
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

  assert.ok(engine.round.sudden, '应生成突发回马枪');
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
  assert.equal(engine.round.watcher.state, 'look');
  engine.setControl({ holding: true, bagId: engine.round.targetBagId, part: 'bag' });
  stepUntilNotReady(engine, 2000, 20);

  const result = engine.lastResult;
  assert.equal(result.type, 'miss');
  assert.equal(result.reason, 'spotcheck');
  assert.equal(result.redHanded, true);
  assert.equal(result.alert, 2);
  assert.equal(result.alertDelta, 2);
  assert.equal(engine.shift.redHanded, 1);
  const spot = events.find((item) => item.kind === 'spotcheck');
  assert.ok(spot, '应派发回马枪事件');
  assert.equal(spot.tone, 'danger');
  assert.equal(spot.redHanded, true);
});

test('随机事件: 严查风声使风险持续数单,到期后自动解除', () => {
  const state = newState();
  const engine = new GameEngine(state, { rng: makeRng([0.05]) });
  const events = [];
  engine.addEventListener('shift-event', (event) => events.push(event.detail));
  engine.activate();
  startAndBegin(engine);

  assert.equal(events.length, 1);
  assert.equal(events[0].kind, 'crackdown');
  assert.equal(events[0].tone, 'warn');
  assert.equal(events[0].risk, 1);
  assert.equal(events[0].riskOrders, 3);
  assert.equal(engine.shift.risk, 1);
  assert.equal(engine.shift.riskOrders, 3);
  assert.equal(engine.round.risk, true);
  assert.equal(engine.round.watcher.riskActive, true);
  assert.ok(Math.abs(engine.round.watcher.duration - 3200 * 1.03 * 0.78) < 0.01);
  assert.equal(engine.shift.events, 1);

  const riskFlags = [];
  for (let i = 0; i < 4; i += 1) {
    if (i > 0) {
      assert.equal(engine.phase, PHASES.READY);
    }
    riskFlags.push(engine.round.risk);
    const result = grab(engine);
    assert.equal(result.type, 'hit');
    finishRound(engine, DESIGN.ROUND_RESOLVE_MS);
  }
  assert.deepEqual(riskFlags, [true, true, true, false]);
  assert.equal(engine.phase, PHASES.READY);
  assert.equal(engine.shift.risk, 0);
  assert.equal(engine.shift.riskOrders, 0);
  assert.equal(engine.round.watcher.riskActive, false);
  assert.equal(engine.round.riskOrders, 0);
});

test('随机事件: 夜猫望风延长安全时间', () => {
  const state = newState();
  const engine = new GameEngine(state, { rng: makeRng([0.28]) });
  const events = [];
  engine.addEventListener('shift-event', (event) => events.push(event.detail));
  engine.activate();
  startAndBegin(engine);

  assert.equal(events.length, 1);
  assert.equal(events[0].kind, 'luck');
  assert.equal(events[0].tone, 'good');
  assert.equal(engine.round.lucky, true);
  assert.equal(engine.round.watcher.lucky, true);
  assert.equal(engine.round.watcher.riskActive, false);
  assert.ok(Math.abs(engine.round.watcher.duration - 3200 * 1.03 * 1.5) < 0.01);
  assert.ok(Math.abs(engine.round.watcher.warn - DESIGN.WATCHER_WARN_MS * 1.2) < 0.01);
});

test('提前收工: 不扣封口费也不拿安全奖励;警戒已满时按被逮处理', () => {
  const state = newState();
  const engine = new GameEngine(state, { rng: () => 0.5 });
  engine.activate();
  startAndBegin(engine);
  const hit = grab(engine);
  assert.equal(hit.type, 'hit');
  finishRound(engine, DESIGN.ROUND_RESOLVE_MS);
  assert.equal(engine.phase, PHASES.READY);
  assert.equal(engine.finishEarly(), true);
  assert.equal(engine.phase, PHASES.SUMMARY);
  const early = engine.lastSummary;
  assert.equal(early.outcome, 'early');
  assert.equal(early.early, true);
  assert.equal(early.caught, false);
  assert.equal(early.cleanBonus, 0);
  assert.equal(early.penalty, 0);
  assert.equal(early.net, hit.gain);
  assert.equal(state.data.wallet, hit.gain);

  const state2 = newState();
  const engine2 = new GameEngine(state2, { rng: () => 0.5 });
  engine2.activate();
  startAndBegin(engine2);
  engine2.shift.alert = engine2.shift.maxAlert;
  assert.equal(engine2.finishEarly(), true);
  assert.equal(engine2.phase, PHASES.SUMMARY);
  assert.equal(engine2.lastSummary.outcome, 'caught');
  assert.equal(engine2.lastSummary.caught, true);
});

test('自动代班: 自动按单取餐得手,接管后切回手动', () => {
  const state = newState();
  state.creditCoins(1000);
  assert.equal(state.buyUpgrade('auto').ok, true);
  assert.equal(state.data.upgrades.auto, 1);
  assert.equal(state.setAutoEnabled(true), true);
  const engine = new GameEngine(state, { rng: () => 0.5 });
  const events = [];
  engine.addEventListener('attempt', (event) => events.push(event.detail));
  engine.activate();
  assert.equal(engine.startShift({ fromAuto: true }), true);
  assert.equal(engine.isAutoControlling(), true);
  for (let i = 0; i < 20 && engine.phase === PHASES.STARTING; i += 1) {
    engine.update(80);
  }
  assert.equal(engine.phase, PHASES.READY);
  assert.ok(engine.round.auto);
  assert.equal(engine.round.auto.startAt, 530);
  assert.equal(engine.round.auto.resolveAt, 530 + DESIGN.GRAB_HOLD_MS + 180);

  stepUntilNotReady(engine, 6000, 30);
  assert.equal(events.length, 1);
  assert.equal(events[0].source, 'auto');
  assert.equal(events[0].type, 'hit');
  assert.equal(events[0].gain, calcGain(engine.round.baseValue, 1, false, getModifiers(state.data)));
  finishRound(engine, DESIGN.ROUND_RESOLVE_MS);
  assert.equal(engine.phase, PHASES.READY);

  const beforeTakeOver = engine.round.targetBagId;
  assert.equal(engine.takeOverActiveShift(), true);
  assert.equal(engine.isAutoControlling(), false);
  assert.equal(state.data.autoEnabled, false);
  assert.equal(engine.round.auto, null);
  assert.equal(engine.round.targetBagId, beforeTakeOver);

  const manual = grab(engine);
  assert.equal(manual.source, 'manual');
  assert.equal(manual.type, 'hit');
  finishRound(engine, DESIGN.ROUND_RESOLVE_MS);
  assert.equal(engine.phase, PHASES.READY);
  const mods = getModifiers(state.data);
  assert.equal(mods.autoUnlocked, true);
  assert.equal(mods.autoHitRate, 0.8);
});

test('自动代班: 未命中记为代班失手并增加警戒', () => {
  const state = newState();
  state.creditCoins(1000);
  assert.equal(state.buyUpgrade('auto').ok, true);
  assert.equal(state.setAutoEnabled(true), true);
  const engine = new GameEngine(state, { rng: () => 0.9 });
  engine.activate();
  startAndBegin(engine, true);
  assert.ok(engine.round.auto);
  stepUntilNotReady(engine, 6000, 30);
  const result = engine.lastResult;
  assert.equal(result.type, 'miss');
  assert.equal(result.source, 'auto');
  assert.equal(result.reason, 'slipped');
  assert.equal(result.alert, 1);
  assert.equal(result.alertDelta, 1);
  assert.equal(result.gain, 0);
  finishRound(engine, DESIGN.MISS_RESOLVE_MS);
  assert.equal(engine.phase, PHASES.READY);
  assert.equal(engine.shift.attemptsDone, 1);
});

test('离线代班: 按时长折算、4 小时封顶、低于 1 分钟与未开启不结算', () => {
  const storage = new MemoryStorage();
  const now = Date.now();
  const oneHourAgo = now - 3600 * 1000 - 200;
  storage.setItem(DESIGN.STORAGE_KEY, JSON.stringify(rawSave({
    wallet: 100,
    totalEarned: 5000,
    upgrades: { auto: 1 },
    autoEnabled: true,
    lastSeenAt: oneHourAgo
  })));
  const state = new GameState(storage);
  const mods = getModifiers(state.data);
  const report = state.consumeOfflineReport();
  assert.ok(report);
  assert.equal(report.capped, false);
  assert.equal(report.elapsedSeconds, 3600);
  assert.equal(report.coveredSeconds, 3600);
  assert.equal(report.coins, calcOfflineCoins(mods, 3600));
  assert.ok(report.coins > 0);
  assert.equal(state.data.wallet, 100 + report.coins);
  assert.equal(state.data.stats.offlineCoins, report.coins);
  assert.equal(state.consumeOfflineReport(), null);

  const cappedStorage = new MemoryStorage();
  cappedStorage.setItem(DESIGN.STORAGE_KEY, JSON.stringify(rawSave({
    wallet: 0,
    totalEarned: 5000,
    upgrades: { auto: 3 },
    autoEnabled: true,
    lastSeenAt: now - 8 * 3600 * 1000 - 200
  })));
  const cappedState = new GameState(cappedStorage);
  const cappedMods = getModifiers(cappedState.data);
  const capped = cappedState.consumeOfflineReport();
  assert.ok(capped);
  assert.equal(capped.capped, true);
  assert.ok(capped.elapsedSeconds >= 8 * 3600);
  assert.equal(capped.coveredSeconds, DESIGN.OFFLINE_CAP_SECONDS);
  assert.equal(capped.coins, calcOfflineCoins(cappedMods, DESIGN.OFFLINE_CAP_SECONDS));

  const offStorage = new MemoryStorage();
  offStorage.setItem(DESIGN.STORAGE_KEY, JSON.stringify(rawSave({
    wallet: 50,
    totalEarned: 5000,
    upgrades: { auto: 1 },
    autoEnabled: false,
    lastSeenAt: oneHourAgo
  })));
  const offState = new GameState(offStorage);
  assert.equal(offState.consumeOfflineReport(), null);
  assert.equal(offState.data.wallet, 50);

  const shortStorage = new MemoryStorage();
  shortStorage.setItem(DESIGN.STORAGE_KEY, JSON.stringify(rawSave({
    wallet: 50,
    totalEarned: 5000,
    upgrades: { auto: 1 },
    autoEnabled: true,
    lastSeenAt: Date.now() - 20 * 1000
  })));
  const shortState = new GameState(shortStorage);
  assert.equal(shortState.consumeOfflineReport(), null);
  assert.equal(shortState.data.wallet, 50);
});

test('重置存档: 清空成长进度但保留声音设置', () => {
  const state = newState();
  state.creditCoins(3000);
  state.buyUpgrade('speed');
  state.selectRole('scout');
  state.data.totalEarned = 40000;
  state.selectScene('luxury');
  state.setSoundOn(false);
  state.reset();
  assert.equal(state.data.wallet, 0);
  assert.equal(state.data.totalEarned, 0);
  assert.equal(state.data.roleId, DESIGN.DEFAULT_ROLE_ID);
  assert.equal(state.data.sceneId, DESIGN.DEFAULT_SCENE_ID);
  assert.equal(state.data.upgrades.speed, 0);
  assert.equal(state.data.autoEnabled, false);
  assert.equal(state.data.soundOn, false);
  assert.equal(state.data.stats.shifts, 0);
});

test('展示格式: 数字、百分比、倍率与时长按约定输出', () => {
  assert.equal(formatNumber(999), '999');
  assert.equal(formatNumber(12345), '1.23万');
  assert.equal(formatNumber(128000), '12.8万');
  assert.equal(formatPercent(0), '0%');
  assert.equal(formatPercent(0.25), '25%');
  assert.equal(formatPercent(0.2, 0), '20%');
  assert.equal(formatMultiplier(2), '×2');
  assert.equal(formatMultiplier(2.25), '×2.25');
  assert.equal(formatDuration(45), '45 秒');
  assert.equal(formatDuration(3660), '1 小时 1 分钟');
  assert.equal(formatDuration(7200), '2 小时');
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
