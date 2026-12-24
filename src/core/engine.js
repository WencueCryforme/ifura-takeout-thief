/* 双阵营状态机: 偷手搜-打-撤取餐与抓手守点抓现行,对手均由算法控制 */
import { BASE_RULES, DESIGN } from '../config/design.js';
import { getSceneEvents } from '../config/events.js';
import { PLATFORM_NAMES, rollLootKind } from '../config/loot.js';
import { calcGain, clamp, getModifiers, isAutoUnlocked } from './formulas.js';

const SUDDEN_GRACE_MS = 320;

function emptyControl() {
  return { holding: false, bagId: null, part: 'bag' };
}

/* 三只袋子各装一份校园常见外卖,平台与是否带金色封签各自独立 */
function rollBags(rng, scene, mods, combo) {
  const scale = scene.baseYield / 10;
  return [1, 2, 3].map((id) => {
    const kind = rollLootKind(rng, scene.id);
    return {
      id,
      kind,
      platform: PLATFORM_NAMES[Math.floor(rng() * PLATFORM_NAMES.length)],
      seal: rng() < mods.critChance,
      baseValue: calcGain(kind.value * scale, combo, false, mods)
    };
  });
}

export const PHASES = Object.freeze({
  IDLE: 'idle',
  STARTING: 'starting',
  READY: 'ready',
  RESOLUTION: 'resolution',
  SUMMARY: 'summary'
});

export class GameEngine extends EventTarget {
  constructor(state, options = {}) {
    super();
    this.state = state;
    this.rng = typeof options.rng === 'function' ? options.rng : Math.random;
    this.phase = PHASES.IDLE;
    this.round = null;
    this.shift = null;
    this.lastResult = null;
    this.lastSummary = null;
    this.control = emptyControl();
    this.isAutoShift = false;
    this.autoClickDone = true;
    this.startDelay = 0;
    this.resolveDelay = 0;
    this.autoRestartDelay = 0;
    this.lobbyAutoDelay = 0;
    this.sessionActive = false;
  }

  emit(type, detail = {}) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }

  setControl(next = {}) {
    this.control = {
      holding: Boolean(next.holding),
      bagId: next.bagId ?? null,
      part: next.part === 'seal' ? 'seal' : 'bag'
    };
  }

  activate() {
    if (this.sessionActive) return;
    this.sessionActive = true;
    if (this.phase === PHASES.IDLE && this.state.data.autoEnabled && isAutoUnlocked(this.state.data)) {
      this.lobbyAutoDelay = 900;
    }
    this.emit('session-active', this.getSnapshot());
  }

  isAutoControlling() {
    return Boolean(this.isAutoShift && this.state.data.autoEnabled);
  }

  isShiftActive() {
    return this.phase === PHASES.STARTING
      || this.phase === PHASES.READY
      || this.phase === PHASES.RESOLUTION;
  }

  setAutoPreference(enabled) {
    const previous = this.state.data.autoEnabled;
    const ok = this.state.setAutoEnabled(Boolean(enabled));
    if (!ok) {
      this.emit('auto-change', { auto: false, denied: true });
      return false;
    }
    if (previous !== this.state.data.autoEnabled) {
      this.emit('auto-change', { auto: this.state.data.autoEnabled });
    }
    if (this.phase === PHASES.IDLE) {
      this.lobbyAutoDelay = this.state.data.autoEnabled ? (this.sessionActive ? 700 : 0) : 0;
    }
    this.emit('state-changed', { reason: 'auto' });
    return true;
  }

  notifyConfigChanged() {
    if (this.phase === PHASES.IDLE && this.state.data.autoEnabled && isAutoUnlocked(this.state.data)) {
      this.lobbyAutoDelay = 900;
    }
  }

  takeOverActiveShift() {
    if (!this.isAutoControlling()) return false;
    this.stopAuto('takeover');
    return true;
  }

  stopAuto(reason = 'manual') {
    const hadAuto = this.state.data.autoEnabled;
    if (hadAuto) {
      this.state.setAutoEnabled(false);
    }
    this.isAutoShift = false;
    this.lobbyAutoDelay = 0;
    this.autoRestartDelay = 0;
    this.autoClickDone = true;
    if (this.round) {
      this.round.auto = null;
      this.round.holdProgress = 0;
      if (this.phase === PHASES.READY && this.shift) {
        this.round.sudden = null;
        this.round.watcher = this.createWatcher(
          this.shift.scene,
          Boolean(this.round.risk),
          Boolean(this.round.lucky),
          this.shift.faction
        );
      }
    }
    if (hadAuto) {
      this.emit('auto-change', { auto: false, reason });
    }
    this.emit('state-changed', { reason: 'auto' });
  }

  startShift({ fromAuto = null } = {}) {
    if (!this.sessionActive) return false;
    if (this.phase === PHASES.STARTING || this.phase === PHASES.READY || this.phase === PHASES.RESOLUTION) {
      return false;
    }
    if (!this.state.canStartAction()) {
      this.emit('shift-blocked', { satiation: this.state.data.satiation });
      return false;
    }
    const mods = getModifiers(this.state.data);
    const faction = mods.faction;
    const wantsAuto = fromAuto === null
      ? Boolean(this.state.data.autoEnabled && mods.autoUnlocked)
      : Boolean(fromAuto);
    const auto = wantsAuto && Boolean(this.state.data.autoEnabled && mods.autoUnlocked);
    const scene = mods.scene;
    this.shift = {
      faction,
      mods,
      scene,
      attempts: scene.attempts,
      attemptsDone: 0,
      hits: 0,
      crits: 0,
      misses: 0,
      combo: 0,
      bestCombo: 0,
      earned: 0,
      loot: [],
      alert: 0,
      maxAlert: mods.maxAlert,
      caught: false,
      early: false,
      redHanded: 0,
      risk: 0,
      riskOrders: 0,
      events: 0
    };
    this.isAutoShift = auto;
    this.lastSummary = null;
    this.lastResult = null;
    this.round = null;
    this.autoClickDone = false;
    this.phase = PHASES.STARTING;
    this.startDelay = DESIGN.ROUND_START_DELAY_MS;
    this.resolveDelay = 0;
    this.autoRestartDelay = 0;
    this.lobbyAutoDelay = 0;
    this.emit('shift-start', { auto, isAuto: auto, mods, faction });
    return true;
  }

  rollRoundEvent(shift, riskActive) {
    const sceneEvents = getSceneEvents(shift.scene.id, shift.faction);
    const pool = [];
    if (!riskActive) {
      pool.push({ weight: BASE_RULES.CRACKDOWN_CHANCE, kind: 'crackdown', ...sceneEvents.crackdown });
      pool.push({ weight: BASE_RULES.PATROL_CHANCE, kind: 'patrol', ...sceneEvents.patrol });
    }
    pool.push({ weight: BASE_RULES.LUCKY_CHANCE, kind: 'luck', ...sceneEvents.luck });
    let roll = this.rng();
    for (const item of pool) {
      if (roll < item.weight) {
        return {
          kind: item.kind,
          channel: item.channel,
          title: item.title,
          summary: item.summary,
          text: item.text,
          orders: item.orders || 1
        };
      }
      roll -= item.weight;
    }
    return null;
  }

  rollSafeDuration(watcher) {
    const factor = BASE_RULES.WATCHER_SAFE_MIN_MULT
      + this.rng() * BASE_RULES.WATCHER_SAFE_VAR_MULT;
    let duration = watcher.base * factor;
    if (watcher.lucky) duration *= BASE_RULES.LUCKY_SAFE_MULT;
    if (watcher.riskActive) duration *= BASE_RULES.RISK_SAFE_MULT;
    return Math.max(650, duration);
  }

  /* 偷手模式生成值守视线三态,抓手模式生成贼影潜伏/靠近/伸手三态 */
  createWatcher(scene, riskActive, lucky, faction = 'thief') {
    const base = scene.roundTime * 1000;
    if (faction === 'catcher') {
      const hideFactor = BASE_RULES.WATCHER_SAFE_MIN_MULT
        + this.rng() * BASE_RULES.WATCHER_SAFE_VAR_MULT;
      const reachFactor = BASE_RULES.CATCHER_REACH_MIN_MULT
        + this.rng() * BASE_RULES.CATCHER_REACH_VAR_MULT;
      const watcher = {
        state: 'hide',
        elapsed: 0,
        base,
        riskActive: Boolean(riskActive),
        lucky: Boolean(lucky),
        warn: DESIGN.WATCHER_WARN_MS
          * (riskActive ? BASE_RULES.RISK_WARN_MULT : 1)
          * (lucky ? BASE_RULES.CATCHER_LUCKY_WARN_MULT : 1),
        look: Math.max(
          520,
          base
            * reachFactor
            * (riskActive ? BASE_RULES.CATCHER_RISK_REACH_MULT : 1)
            * (lucky ? BASE_RULES.CATCHER_LUCKY_REACH_MULT : 1)
        ),
        duration: Math.max(
          650,
          base * hideFactor * (riskActive ? BASE_RULES.CATCHER_RISK_HIDE_MULT : 1)
        ),
        cycle: 0
      };
      return watcher;
    }
    const lookFactor = BASE_RULES.WATCHER_LOOK_MIN_MULT
      + this.rng() * BASE_RULES.WATCHER_LOOK_VAR_MULT;
    const warnBase = base * lookFactor * (riskActive ? BASE_RULES.RISK_LOOK_MULT : 1);
    const watcher = {
      state: 'safe',
      elapsed: 0,
      base,
      riskActive: Boolean(riskActive),
      lucky: Boolean(lucky),
      warn: DESIGN.WATCHER_WARN_MS
        * (riskActive ? BASE_RULES.RISK_WARN_MULT : 1)
        * (lucky ? BASE_RULES.LUCKY_WARN_MULT : 1),
      look: Math.max(420, warnBase),
      duration: 0,
      cycle: 0
    };
    watcher.duration = this.rollSafeDuration(watcher);
    return watcher;
  }

  beginRound() {
    const shift = this.shift;
    if (!shift) return;
    if (shift.riskOrders > 0) {
      shift.riskOrders -= 1;
      if (shift.riskOrders === 0) shift.risk = 0;
    }
    const event = this.rollRoundEvent(shift, shift.risk > 0);
    let lucky = false;
    if (event) {
      shift.events += 1;
      if (event.kind === 'crackdown' || event.kind === 'patrol') {
        shift.risk = 1;
        shift.riskOrders = event.orders;
      } else if (event.kind === 'luck') {
        lucky = true;
      }
    }
    const mods = shift.mods;
    const riskActive = shift.risk > 0;
    const bags = rollBags(this.rng, shift.scene, mods, shift.combo);
    const orderIndex = shift.attemptsDone + 1;
    const timeLimit = Math.round(shift.scene.roundTime * DESIGN.ORDER_TIME_FACTOR);
    const watcher = this.createWatcher(shift.scene, riskActive, lucky, shift.faction);
    let targetBagId = null;
    if (shift.faction === 'catcher') {
      targetBagId = bags[Math.floor(this.rng() * bags.length)].id;
    }
    const round = {
      index: orderIndex,
      faction: shift.faction,
      mods,
      bags,
      targetBagId,
      holdMs: mods.holdMs,
      holdProgress: 0,
      holdBagId: null,
      exposedMs: 0,
      elapsed: 0,
      timeLimit,
      risk: riskActive,
      riskOrders: shift.riskOrders,
      lucky,
      event,
      watcher,
      sudden: null,
      auto: null,
      resolved: false
    };
    if (this.isAutoControlling()) {
      const startAt = 420 + Math.round(this.rng() * 220);
      if (shift.faction === 'catcher') {
        const chosen = bags[targetBagId - 1];
        round.auto = {
          startAt,
          resolveAt: startAt + mods.holdMs + 180,
          bagId: targetBagId,
          part: chosen.seal ? 'seal' : 'bag'
        };
      } else {
        const chosen = bags[Math.floor(this.rng() * bags.length)];
        round.auto = {
          startAt,
          resolveAt: startAt + mods.holdMs + 180,
          bagId: chosen.id,
          part: chosen.seal ? 'seal' : 'bag'
        };
      }
    } else if (shift.faction === 'thief') {
      const suddenChance = riskActive
        ? BASE_RULES.SUDDEN_RISK_CHANCE
        : BASE_RULES.SUDDEN_BASE_CHANCE;
      if (!lucky && this.rng() < suddenChance) {
        const minAt = Math.min(1200, Math.max(700, timeLimit - 2400));
        const span = Math.max(400, timeLimit - 2600 - minAt);
        round.sudden = { at: minAt + Math.round(this.rng() * span), triggered: false, active: false };
      }
    }
    this.round = round;
    this.phase = PHASES.READY;
    if (event) {
      this.emit('shift-event', {
        kind: event.kind,
        channel: event.channel,
        title: event.title,
        summary: event.summary,
        detail: event.text,
        tone: event.kind === 'luck' && shift.faction === 'thief'
          ? 'good'
          : event.kind === 'luck' ? 'good' : 'warn',
        orderIndex,
        risk: shift.risk,
        riskOrders: shift.riskOrders
      });
    }
    this.emit('round-start', this.getSnapshot());
  }

  advanceWatcher(round, dt) {
    const shift = this.shift;
    const watcher = round.watcher;
    if (round.faction === 'catcher') {
      watcher.elapsed += dt;
      let escaped = false;
      let guard = 0;
      while (watcher.elapsed >= watcher.duration && guard < 8) {
        watcher.elapsed -= watcher.duration;
        guard += 1;
        if (watcher.state === 'hide') {
          watcher.state = 'warn';
          watcher.duration = watcher.warn;
        } else if (watcher.state === 'warn') {
          watcher.state = 'reach';
          watcher.duration = watcher.look;
        } else {
          escaped = true;
          break;
        }
      }
      return escaped;
    }
    const sudden = round.sudden;
    if (sudden && !sudden.triggered && watcher.state === 'safe' && round.elapsed >= sudden.at) {
      sudden.triggered = true;
      sudden.active = true;
      watcher.state = 'warn';
      watcher.elapsed = 0;
      watcher.duration = DESIGN.SUDDEN_WARN_MS;
      const spot = getSceneEvents(shift.scene.id, shift.faction).spotcheck;
      this.emit('shift-event', {
        kind: 'spotcheck',
        channel: spot.channel,
        title: spot.title,
        summary: spot.summary,
        detail: spot.text,
        tone: 'danger',
        orderIndex: round.index,
        risk: shift.risk,
        redHanded: true
      });
    }
    watcher.elapsed += dt;
    let guard = 0;
    while (watcher.elapsed >= watcher.duration && guard < 8) {
      watcher.elapsed -= watcher.duration;
      guard += 1;
      if (watcher.state === 'safe') {
        watcher.state = 'warn';
        watcher.duration = sudden?.active ? DESIGN.SUDDEN_WARN_MS : watcher.warn;
      } else if (watcher.state === 'warn') {
        watcher.state = 'look';
        watcher.duration = sudden?.active ? DESIGN.SUDDEN_LOOK_MS : watcher.look;
      } else {
        watcher.state = 'safe';
        watcher.duration = this.rollSafeDuration(watcher);
        watcher.cycle += 1;
        if (sudden?.active) sudden.active = false;
      }
    }
    return false;
  }

  updateReady(dt) {
    if (this.shift?.faction === 'catcher') {
      this.updateCatcherReady(dt);
      return;
    }
    const round = this.round;
    const shift = this.shift;
    if (!round || !shift) return;
    this.advanceWatcher(round, dt);
    round.elapsed += dt;
    if (this.isAutoControlling()) {
      const auto = round.auto;
      if (auto) {
        const span = Math.max(1, auto.resolveAt - auto.startAt);
        round.holdProgress = clamp((round.elapsed - auto.startAt) / span, 0, 1);
        if (round.elapsed >= auto.resolveAt) {
          if (this.rng() >= shift.mods.autoHitRate) {
            this.resolveMiss('slipped', 'auto', auto.bagId);
            return;
          }
          this.resolveSuccess(auto.bagId, auto.part, 'auto');
        }
      }
      return;
    }

    const control = this.control;
    const watcher = round.watcher;
    const holding = Boolean(control.holding) && control.bagId !== null;
    if (holding) {
      round.holdBagId = control.bagId;
      if (watcher.state === 'look') {
        round.exposedMs += dt;
        const grace = round.sudden?.active ? SUDDEN_GRACE_MS : DESIGN.SEEN_GRACE_MS;
        if (round.exposedMs >= grace) {
          this.resolveMiss(round.sudden?.active ? 'spotcheck' : 'seen', 'manual', control.bagId);
          return;
        }
      } else {
        round.exposedMs = 0;
      }
      round.holdProgress = Math.min(1, round.holdProgress + dt / round.holdMs);
    } else {
      round.holdBagId = null;
      round.exposedMs = 0;
      round.holdProgress = Math.max(
        0,
        round.holdProgress - (dt / 1000) * DESIGN.HOLD_DECAY_PER_SECOND
      );
    }

    if (round.elapsed >= round.timeLimit) {
      this.resolveMiss('timeout', 'manual');
      return;
    }
    if (round.holdProgress >= 1) {
      const crit = control.part === 'seal' && Boolean(round.bags[control.bagId - 1]?.seal);
      this.resolveSuccess(control.bagId, crit ? 'seal' : 'bag', 'manual');
    }
  }

  /* 抓手: 贼影靠近或伸手时按住目标袋推进抓现行进度,松手回落,伸手结束未抓住则放走 */
  updateCatcherReady(dt) {
    const round = this.round;
    const shift = this.shift;
    if (!round || !shift) return;
    const escaped = this.advanceWatcher(round, dt);
    round.elapsed += dt;
    if (this.isAutoControlling()) {
      const auto = round.auto;
      if (auto) {
        const span = Math.max(1, auto.resolveAt - auto.startAt);
        round.holdProgress = clamp((round.elapsed - auto.startAt) / span, 0, 1);
        if (round.elapsed >= auto.resolveAt) {
          if (this.rng() >= shift.mods.autoHitRate) {
            this.resolveMiss('slipped', 'auto', round.targetBagId);
            return;
          }
          this.resolveSuccess(round.targetBagId, auto.part, 'auto');
        }
      }
      return;
    }

    const control = this.control;
    const holding = Boolean(control.holding) && control.bagId !== null;
    const targetId = round.targetBagId;
    const activeWindow = round.watcher.state === 'warn' || round.watcher.state === 'reach';
    const onTarget = holding && control.bagId === targetId && activeWindow;
    if (onTarget) {
      round.holdBagId = targetId;
      round.holdProgress = Math.min(1, round.holdProgress + dt / round.holdMs);
    } else {
      round.holdBagId = null;
      round.holdProgress = Math.max(
        0,
        round.holdProgress - (dt / 1000) * DESIGN.HOLD_DECAY_PER_SECOND
      );
    }
    if (round.holdProgress >= 1) {
      const crit = control.part === 'seal' && Boolean(round.bags[targetId - 1]?.seal);
      this.resolveSuccess(targetId, crit ? 'seal' : 'bag', 'manual');
      return;
    }
    if (escaped) {
      this.resolveMiss('escaped', 'manual', targetId);
      return;
    }
    if (round.elapsed >= round.timeLimit) {
      this.resolveMiss('timeout', 'manual', targetId);
    }
  }

  resolveSuccess(bagId, part, source) {
    const round = this.round;
    const shift = this.shift;
    if (!round || !shift) return null;
    const bag = round.bags[bagId - 1];
    if (!bag) return null;
    const crit = part === 'seal' && bag.seal;
    const comboAfter = Math.min(shift.mods.comboCap, shift.combo + 1);
    const gain = calcGain(bag.baseValue, comboAfter, crit, shift.mods);
    const loot = shift.faction === 'thief'
      ? {
        kindId: bag.kind.id,
        name: bag.kind.name,
        value: gain,
        nutrition: bag.kind.nutrition,
        attr: bag.kind.attr,
        freshness: 1,
        seal: crit
      }
      : null;
    shift.attemptsDone += 1;
    shift.hits += 1;
    if (crit) shift.crits += 1;
    shift.combo = comboAfter;
    shift.bestCombo = Math.max(shift.bestCombo, comboAfter);
    shift.earned += gain;
    if (loot) shift.loot.push(loot);
    const satiationCost = this.state.applySatiationCost(DESIGN.ACTION_SATIATION_COST, shift.mods);
    const result = {
      type: crit ? 'crit' : 'hit',
      reason: null,
      source,
      faction: shift.faction,
      gain,
      crit,
      combo: comboAfter,
      lostCombo: 0,
      comboCap: shift.mods.comboCap,
      bagId,
      loot,
      targetBagId: round.targetBagId,
      satiation: this.state.data.satiation,
      satiationCost,
      alert: shift.alert,
      alertMax: shift.maxAlert,
      alertDelta: 0,
      redHanded: false,
      attemptsDone: shift.attemptsDone,
      attemptsTotal: shift.attempts,
      earned: shift.earned,
      lootCount: shift.loot.length,
      roundIndex: round.index,
      timeLimit: round.timeLimit
    };
    this.lastResult = result;
    round.holdProgress = 1;
    round.resolved = true;
    this.phase = PHASES.RESOLUTION;
    this.resolveDelay = crit ? DESIGN.CRIT_RESOLVE_MS : DESIGN.ROUND_RESOLVE_MS;
    this.emit('attempt', result);
    this.emit('state-changed', { reason: 'attempt' });
    return result;
  }

  resolveMiss(reason, source, bagId = null) {
    const round = this.round;
    const shift = this.shift;
    if (!round || !shift) return null;
    const lostCombo = shift.combo;
    shift.combo = 0;
    shift.attemptsDone += 1;
    shift.misses += 1;
    const redHanded = reason === 'spotcheck';
    const alertDelta = redHanded ? BASE_RULES.SPOTCHECK_ALERT_DELTA : BASE_RULES.SEEN_ALERT_DELTA;
    shift.alert = Math.min(shift.maxAlert, shift.alert + alertDelta);
    if (redHanded) shift.redHanded += 1;
    const satiationCost = this.state.applySatiationCost(DESIGN.ACTION_SATIATION_COST, shift.mods);
    const result = {
      type: 'miss',
      reason,
      source,
      faction: shift.faction,
      gain: 0,
      crit: false,
      combo: 0,
      lostCombo,
      comboCap: shift.mods.comboCap,
      bagId,
      loot: null,
      targetBagId: round.targetBagId,
      satiation: this.state.data.satiation,
      satiationCost,
      alert: shift.alert,
      alertMax: shift.maxAlert,
      alertDelta,
      redHanded,
      alertFull: shift.alert >= shift.maxAlert,
      attemptsDone: shift.attemptsDone,
      attemptsTotal: shift.attempts,
      earned: shift.earned,
      lootCount: shift.loot.length,
      roundIndex: round.index,
      timeLimit: round.timeLimit
    };
    this.lastResult = result;
    round.holdProgress = 0;
    round.holdBagId = null;
    round.resolved = true;
    this.phase = PHASES.RESOLUTION;
    this.resolveDelay = redHanded
      ? Math.max(DESIGN.MISS_RESOLVE_MS, 780)
      : DESIGN.MISS_RESOLVE_MS;
    this.emit('attempt', result);
    this.emit('state-changed', { reason: 'attempt' });
    return result;
  }

  afterResolution() {
    const shift = this.shift;
    if (!shift) {
      this.leaveShift();
      return;
    }
    if (shift.alert >= shift.maxAlert) {
      shift.caught = true;
      this.finishShift();
      return;
    }
    if (shift.attemptsDone >= shift.attempts) {
      this.finishShift();
      return;
    }
    this.beginRound();
  }

  finishEarly() {
    if (!this.isShiftActive() || !this.shift) return false;
    if (this.shift.alert >= this.shift.maxAlert) {
      this.shift.caught = true;
    } else {
      this.shift.early = true;
    }
    this.round = null;
    this.autoClickDone = true;
    this.finishShift();
    return true;
  }

  /* 交班结算: 偷手把带出的外卖存入背包;抓手结算抓获绩效并发放收班奖励 */
  finishShift() {
    const shift = this.shift;
    if (!shift) return null;
    const { scene, faction } = shift;
    const completed = !shift.caught
      && !shift.early
      && shift.attemptsDone >= shift.attempts
      && shift.alert < shift.maxAlert;
    const gross = shift.earned;
    let cleanBonus = 0;
    let penalty = 0;
    let credited = 0;
    let keptLoot = [];
    let stored = 0;
    let confiscated = 0;
    if (faction === 'thief') {
      if (completed) {
        cleanBonus = Math.round(gross * scene.cleanBonus);
        if (cleanBonus > 0) this.state.creditCoins(cleanBonus);
      }
      if (shift.caught) {
        penalty = Math.round(gross * scene.catchPenalty);
        penalty = this.state.debitCoins(penalty);
      }
      this.state.decayBackpack();
      keptLoot = shift.caught ? [] : shift.loot;
      stored = this.state.addLoot(keptLoot);
      confiscated = shift.caught ? shift.loot.length : 0;
    } else {
      if (shift.caught) {
        penalty = this.state.debitCoins(Math.round(gross * scene.catchPenalty));
      } else {
        credited = this.state.creditCoins(gross);
        if (completed) {
          cleanBonus = Math.round(gross * scene.cleanBonus);
          if (cleanBonus > 0) this.state.creditCoins(cleanBonus);
        }
      }
    }
    const outcome = shift.caught ? 'caught' : completed ? 'clean' : 'early';
    const stamp = faction === 'catcher'
      ? outcome === 'clean' ? '圆满收班' : outcome === 'early' ? '提前交班' : '失职被投诉'
      : outcome === 'clean' ? '美美撤离' : outcome === 'early' ? '提前撤离' : '被逮个正着';
    const wasAuto = Boolean(this.isAutoShift);
    this.state.recordShift({
      caught: shift.caught,
      hits: shift.hits,
      crits: shift.crits,
      misses: shift.misses,
      bestCombo: shift.bestCombo,
      isAuto: wasAuto
    });
    const summary = {
      faction,
      outcome,
      stamp,
      net: faction === 'catcher' ? credited + cleanBonus - penalty : cleanBonus - penalty,
      credited,
      gross,
      cleanBonus,
      penalty,
      caught: shift.caught,
      early: shift.early,
      isAuto: wasAuto,
      hits: shift.hits,
      crits: shift.crits,
      misses: shift.misses,
      lootCount: faction === 'thief' ? keptLoot.length : 0,
      stored,
      confiscated,
      escaped: faction === 'catcher' ? shift.misses : 0,
      attemptsDone: shift.attemptsDone,
      attemptsTotal: shift.attempts,
      bestCombo: shift.bestCombo,
      alert: shift.alert,
      alertMax: shift.maxAlert,
      satiation: this.state.data.satiation,
      maxSatiation: shift.mods.maxSatiation,
      redHanded: shift.redHanded,
      events: shift.events,
      wallet: this.state.data.wallet,
      totalEarned: this.state.data.totalEarned,
      sceneId: scene.id,
      sceneName: scene.name,
      roleName: shift.mods.role.name,
      cleanBonusRate: scene.cleanBonus,
      catchPenaltyRate: scene.catchPenalty
    };
    this.round = null;
    this.shift = null;
    this.lastResult = null;
    this.lastSummary = summary;
    this.autoClickDone = true;
    this.resolveDelay = 0;
    this.startDelay = 0;
    this.phase = PHASES.SUMMARY;
    const willAutoRestart = wasAuto
      && this.state.data.autoEnabled
      && isAutoUnlocked(this.state.data)
      && this.state.canStartAction();
    this.autoRestartDelay = willAutoRestart ? DESIGN.SUMMARY_AUTO_RESTART_MS : 0;
    this.state.save();
    this.emit('state-changed', { reason: 'shift-end' });
    this.emit('shift-end', summary);
    return summary;
  }

  leaveShift() {
    this.phase = PHASES.IDLE;
    this.round = null;
    this.shift = null;
    this.lastResult = null;
    this.lastSummary = null;
    this.isAutoShift = false;
    this.autoClickDone = true;
    this.startDelay = 0;
    this.resolveDelay = 0;
    this.autoRestartDelay = 0;
    this.lobbyAutoDelay = 0;
    this.emit('shift-leave', {});
    this.emit('state-changed', { reason: 'leave' });
  }

  update(dt) {
    const step = Math.min(100, Math.max(0, Number(dt) || 0));
    if (this.phase === PHASES.STARTING) {
      this.startDelay -= step;
      if (this.startDelay <= 0) {
        this.startDelay = 0;
        this.beginRound();
      }
      return;
    }
    if (this.phase === PHASES.READY) {
      this.updateReady(step);
      return;
    }
    if (this.phase === PHASES.RESOLUTION) {
      this.resolveDelay -= step;
      if (this.resolveDelay <= 0) {
        this.resolveDelay = 0;
        this.afterResolution();
      }
      return;
    }
    if (this.phase === PHASES.SUMMARY) {
      if (this.autoRestartDelay > 0) {
        this.autoRestartDelay -= step;
        if (this.autoRestartDelay <= 0) {
          this.autoRestartDelay = 0;
          if (
            this.sessionActive
            && this.state.data.autoEnabled
            && isAutoUnlocked(this.state.data)
            && this.state.canStartAction()
          ) {
            this.startShift({ fromAuto: true });
          }
        }
      }
      return;
    }
    if (this.phase === PHASES.IDLE) {
      if (
        this.sessionActive
        && this.state.data.autoEnabled
        && isAutoUnlocked(this.state.data)
        && this.state.canStartAction()
      ) {
        this.lobbyAutoDelay -= step;
        if (this.lobbyAutoDelay <= 0) {
          this.lobbyAutoDelay = 0;
          this.startShift({ fromAuto: true });
        }
      }
    }
  }

  getSnapshot() {
    const mods = this.shift?.mods || getModifiers(this.state.data);
    return {
      faction: this.state.data.faction,
      phase: this.phase,
      active: this.isShiftActive(),
      sessionActive: this.sessionActive,
      autoControlling: this.isAutoControlling(),
      autoEnabled: Boolean(this.state.data.autoEnabled),
      isAutoShift: Boolean(this.isAutoShift),
      shift: this.shift,
      round: this.round,
      mods,
      summary: this.lastSummary
    };
  }
}
