/* 双阵营状态机: 偷手混入取餐潮顺手牵羊,抓手观察行为线索后上前核对 */
import { BASE_RULES, DESIGN } from '../config/design.js';
import { getSceneEvents } from '../config/events.js';
import { PLATFORM_NAMES, rollLootKind } from '../config/loot.js';
import { calcGain, clamp, getModifiers, isAutoUnlocked } from './formulas.js';
import { buildFeatures, createAiModel } from './aiModel.js';

/* 三只袋子各装一份校园常见外卖; 显眼度决定下手后的被注意增量 */
function rollBags(rng, scene, mods) {
  const scale = scene.baseYield / 10;
  return [1, 2, 3].map((id) => {
    const kind = rollLootKind(rng, scene.id);
    const seal = rng() < mods.critChance;
    return {
      id,
      kind,
      platform: PLATFORM_NAMES[Math.floor(rng() * PLATFORM_NAMES.length)],
      seal,
      conspicuous: clamp((kind.conspicuous || 1) + (seal ? 1 : 0), 1, 3),
      baseValue: Math.max(
        1,
        Math.round(kind.value * scale * mods.baseMult * mods.incomeMult)
      )
    };
  });
}

const CROWD_STATES = Object.freeze(['peak', 'normal', 'sparse']);
const WATCHER_STATES = Object.freeze(['safe', 'look', 'patrol']);

/* 四处点位的现场脾气: 人群、留意与事件权重各不相同,让点位打起来有区别 */
export const SCENE_DYNAMICS = Object.freeze({
  university: Object.freeze({
    crowd: Object.freeze({ peak: 0.50, normal: 0.35, sparse: 0.15 }),
    watcher: Object.freeze({ safe: 0.50, look: 0.30, patrol: 0.20 }),
    events: Object.freeze({ crackdown: 1, patrol: 1, luck: 1.2, spotcheck: 0.6 })
  }),
  office: Object.freeze({
    crowd: Object.freeze({ peak: 0.35, normal: 0.40, sparse: 0.25 }),
    watcher: Object.freeze({ safe: 0.30, look: 0.45, patrol: 0.25 }),
    events: Object.freeze({ crackdown: 1, patrol: 1.4, luck: 1, spotcheck: 1 })
  }),
  market: Object.freeze({
    crowd: Object.freeze({ peak: 0.45, normal: 0.30, sparse: 0.25 }),
    watcher: Object.freeze({ safe: 0.32, look: 0.36, patrol: 0.32 }),
    events: Object.freeze({ crackdown: 1.15, patrol: 1.15, luck: 1.4, spotcheck: 1.3 })
  }),
  luxury: Object.freeze({
    crowd: Object.freeze({ peak: 0.25, normal: 0.35, sparse: 0.40 }),
    watcher: Object.freeze({ safe: 0.22, look: 0.48, patrol: 0.30 }),
    events: Object.freeze({ crackdown: 1.3, patrol: 1.3, luck: 0.8, spotcheck: 1.2 })
  })
});

function getDynamics(sceneId) {
  return SCENE_DYNAMICS[sceneId] || SCENE_DYNAMICS.university;
}

function pickWeighted(rng, table) {
  const entries = Object.entries(table);
  let roll = rng();
  for (const [key, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return key;
  }
  return entries[entries.length - 1][0];
}

const NORMAL_CUES = Object.freeze([
  '看手机订单',
  '按平台找餐',
  '核对小票',
  '只拿一份',
  '走得平缓'
]);
const MISTAKE_CUES = Object.freeze([
  '对着包装打量',
  '翻找了几秒',
  '像是核对订单',
  '拿得犹豫'
]);
const THIEF_CUES = Object.freeze([
  '空手过来',
  '没看手机',
  '东张西望',
  '贴着货架',
  '专挑大袋',
  '走得很快',
  '戴着头盔',
  '避开人堆'
]);

function pickCues(pool, count, rng) {
  const poolCopy = [...pool];
  const cues = [];
  for (let i = 0; i < count && poolCopy.length > 0; i += 1) {
    const index = Math.floor(rng() * poolCopy.length);
    cues.push(poolCopy.splice(index, 1)[0]);
  }
  return cues;
}

function buildPerson(rng, bags, scene, riskActive) {
  const thiefChance = clamp(
    BASE_RULES.CATCHER_THIEF_BASE
      + (scene.difficulty - 1) * BASE_RULES.CATCHER_THIEF_DIFF_STEP
      + (riskActive ? BASE_RULES.CATCHER_RISK_THIEF_BONUS : 0),
    0.12,
    0.72
  );
  const roll = rng();
  let intent = 'normal';
  if (roll < thiefChance) intent = 'thief';
  else if (roll < thiefChance + BASE_RULES.CATCHER_MISTAKE_CHANCE) intent = 'mistake';

  const target = bags[Math.floor(rng() * bags.length)];
  const bagIds = [target.id];
  if (intent === 'thief' && rng() < BASE_RULES.CATCHER_DOUBLE_CHANCE) {
    const others = bags.filter((bag) => bag.id !== target.id);
    if (others.length > 0) {
      bagIds.push(others[Math.floor(rng() * others.length)].id);
    }
  }

  let cues;
  if (intent === 'thief') {
    cues = pickCues(THIEF_CUES, 2 + Math.floor(rng() * 2), rng);
    if (bagIds.length > 1) cues.push('一次拿两份');
  } else if (intent === 'mistake') {
    cues = pickCues(MISTAKE_CUES, 2 + Math.floor(rng() * 2), rng);
  } else {
    cues = pickCues(NORMAL_CUES, 2 + Math.floor(rng() * 2), rng);
  }

  const approachAt = DESIGN.CATCHER_APPROACH_MIN_MS
    + rng() * DESIGN.CATCHER_APPROACH_VAR_MS;
  const browseAt = approachAt
    + DESIGN.CATCHER_BROWSE_MIN_MS
    + rng() * DESIGN.CATCHER_BROWSE_VAR_MS;
  const leaveWindow = DESIGN.CATCHER_LEAVE_WINDOW_MIN_MS
    + rng() * DESIGN.CATCHER_LEAVE_WINDOW_VAR_MS;
  const leaveAt = browseAt + leaveWindow;
  return {
    intent,
    bagIds,
    bagId: target.id,
    cues,
    approachAt,
    grabAt: browseAt,
    leaveAt,
    pickedUp: false
  };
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
    this.isAutoShift = false;
    this.autoClickDone = true;
    this.startDelay = 0;
    this.resolveDelay = 0;
    this.autoRestartDelay = 0;
    this.lobbyAutoDelay = 0;
    this.sessionActive = false;
    this.ai = createAiModel();
    this.ai.load();
    this.lastAiFeatures = null;
  }

  clearAiMemory() {
    this.ai.clear();
  }

  emit(type, detail = {}) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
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
    const dynamics = getDynamics(scene.id);
    const crowdState = pickWeighted(this.rng, dynamics.crowd);
    const watcherState = pickWeighted(this.rng, dynamics.watcher);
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
      stipend: 0,
      loot: [],
      alert: 0,
      maxAlert: mods.maxAlert,
      autoMistakesLeft: faction === 'catcher' && auto ? Math.max(0, mods.maxAlert - 1) : null,
      caught: false,
      catchReason: null,
      risk: 0,
      riskOrders: 0,
      events: 0,
      redHanded: 0,
      crowdState: CROWD_STATES.includes(crowdState) ? crowdState : 'normal',
      crowdLeft: DESIGN.THIEF_CROWD_CYCLE_MIN_MS + this.rng() * DESIGN.THIEF_CROWD_CYCLE_VAR_MS,
      watcherState: WATCHER_STATES.includes(watcherState) ? watcherState : 'safe',
      watcherLeft: DESIGN.THIEF_WATCHER_MIN_MS + this.rng() * DESIGN.THIEF_WATCHER_VAR_MS,
      lingerMs: 0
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
    const bias = getDynamics(shift.scene.id).events;
    const pool = [];
    if (!riskActive) {
      pool.push({ weight: BASE_RULES.CRACKDOWN_CHANCE * bias.crackdown, kind: 'crackdown', ...sceneEvents.crackdown });
      pool.push({ weight: BASE_RULES.PATROL_CHANCE * bias.patrol, kind: 'patrol', ...sceneEvents.patrol });
      pool.push({ weight: BASE_RULES.SPOTCHECK_CHANCE * bias.spotcheck, kind: 'spotcheck', ...sceneEvents.spotcheck });
    }
    pool.push({ weight: BASE_RULES.LUCKY_CHANCE * bias.luck, kind: 'luck', ...sceneEvents.luck });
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

  beginRound() {
    const shift = this.shift;
    if (!shift) return;
    if (shift.riskOrders > 0) {
      shift.riskOrders -= 1;
      if (shift.riskOrders === 0) shift.risk = 0;
    }
    const event = this.rollRoundEvent(shift, shift.risk > 0);
    let lucky = false;
    let spotcheck = false;
    if (event) {
      shift.events += 1;
      if (event.kind === 'crackdown' || event.kind === 'patrol') {
        shift.risk = 1;
        shift.riskOrders = event.orders;
      } else if (event.kind === 'luck') {
        lucky = true;
      } else if (event.kind === 'spotcheck') {
        spotcheck = true;
      }
    }
    const mods = shift.mods;
    const riskActive = shift.risk > 0;
    const bags = rollBags(this.rng, shift.scene, mods);
    const round = {
      index: shift.attemptsDone + 1,
      faction: shift.faction,
      mods,
      bags,
      targetBagId: null,
      elapsed: 0,
      risk: riskActive,
      riskOrders: shift.riskOrders,
      lucky,
      spotcheck,
      redHanded: spotcheck && shift.faction === 'thief',
      event,
      auto: null,
      resolved: false
    };
    round.features = buildFeatures({ faction: shift.faction, bag: bags[0], shift });
    if (shift.faction === 'catcher') {
      const person = buildPerson(this.rng, bags, shift.scene, riskActive);
      /* 折返动静下,取餐人停留更短,核对窗口收紧 */
      if (spotcheck) {
        const windowSpan = person.leaveAt - person.grabAt;
        person.leaveAt = person.grabAt + Math.round(windowSpan * BASE_RULES.CATCHER_SPOTCHECK_WINDOW);
      }
      round.person = person;
      round.targetBagId = person.bagId;
      if (this.isAutoControlling()) {
        const react = DESIGN.CATCHER_AUTO_REACT_MS + this.rng() * 180
          + clamp(this.ai.score('catcher', round.features) * 60, -40, 40);
        round.auto = {
          at: Math.min(person.leaveAt - 140, person.grabAt + react)
        };
      }
    } else if (this.isAutoControlling()) {
      round.auto = {
        at: DESIGN.AUTO_NEXT_DELAY_MIN_MS + this.rng() * DESIGN.AUTO_NEXT_DELAY_VAR_MS
      };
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
        tone: event.kind === 'luck' ? 'good' : 'warn',
        orderIndex: round.index,
        risk: shift.risk,
        riskOrders: shift.riskOrders
      });
    }
    this.emit('round-start', this.getSnapshot());
  }

  /* 偷手点袋子就是顺手拿走; 抓手用 dedicated 核对动作观察行为后处置 */
  clickBag(bagId, part = 'bag', source = 'manual') {
    if (this.phase !== PHASES.READY || !this.round || !this.shift) {
      return { type: 'ignored', reason: 'busy' };
    }
    if (source === 'manual' && this.isAutoControlling()) {
      return { type: 'ignored', reason: 'auto' };
    }
    const shift = this.shift;
    const bag = this.round.bags[bagId - 1];
    if (!bag) return { type: 'ignored', reason: 'missing' };
    if (shift.faction !== 'thief') {
      return { type: 'ignored', reason: 'watch-mode' };
    }
    const attention = this.thiefAttentionDelta(bag);
    return this.resolveSuccess(bagId, bag.seal ? 'seal' : 'bag', source, { attention });
  }

  thiefAttentionDelta(bag) {
    const shift = this.shift;
    const round = this.round;
    let delta = bag.conspicuous;
    if (shift.loot.length > 0) delta += 1 + shift.loot.length;
    if (shift.crowdState === 'sparse') delta += 1;
    if (shift.crowdState === 'peak') delta -= 1;
    if (shift.watcherState !== 'safe') delta += 1;
    if (shift.risk > 0) delta += 1;
    if (round?.lucky) delta -= 1;
    if (round?.spotcheck) delta += BASE_RULES.SPOTCHECK_ALERT_DELTA;
    return Math.max(1, delta);
  }

  confront(source = 'manual') {
    if (this.phase !== PHASES.READY || !this.round || !this.shift) {
      return { type: 'ignored', reason: 'busy' };
    }
    if (source === 'manual' && this.isAutoControlling()) {
      return { type: 'ignored', reason: 'auto' };
    }
    const shift = this.shift;
    const round = this.round;
    const person = round.person;
    if (!person) return { type: 'ignored', reason: 'missing' };
    if (!person.pickedUp) {
      return { type: 'ignored', reason: 'early' };
    }
    if (person.intent === 'thief') {
      const bag = round.bags[person.bagId - 1];
      return this.resolveSuccess(person.bagId, bag.seal ? 'seal' : 'bag', source);
    }
    return this.resolveMiss('wrong_person', source, person.bagId);
  }

  updateReady(dt) {
    const round = this.round;
    const shift = this.shift;
    if (!round || !shift) return;
    round.elapsed += dt;
    this.updateConditions(dt);

    if (shift.faction === 'thief') {
      shift.lingerMs += dt;
      if (shift.lingerMs >= DESIGN.THIEF_LINGER_STEP_MS) {
        shift.lingerMs = 0;
        shift.alert = Math.min(shift.maxAlert, shift.alert + 1);
        this.emit('state-changed', { reason: 'linger' });
        if (shift.alert >= shift.maxAlert) {
          this.resolveMiss('lingered', 'manual');
          return;
        }
      }
      if (!this.isAutoControlling() || !round.auto) return;
      if (round.elapsed < round.auto.at) return;
      const fitting = round.bags.filter((bag) => {
        const delta = this.thiefAttentionDelta(bag);
        return shift.alert + delta < shift.maxAlert;
      });
      if (fitting.length === 0) {
        this.round = null;
        this.finishShift();
        return;
      }
      const bagScore = (bag) => bag.baseValue * (1 + clamp(
        this.ai.score('thief', buildFeatures({ faction: 'thief', bag, shift })) * 0.12,
        -0.2,
        0.2
      ));
      const chosen = fitting.reduce((best, bag) => (bagScore(bag) > bagScore(best) ? bag : best), fitting[0]);
      if (this.rng() >= shift.mods.autoHitRate) {
        this.resolveMiss('slipped', 'auto', chosen.id);
        return;
      }
      const attention = this.thiefAttentionDelta(chosen);
      this.resolveSuccess(chosen.id, chosen.seal ? 'seal' : 'bag', 'auto', { attention });
      return;
    }

    const person = round.person;
    if (!person) return;
    const state = round.elapsed < person.approachAt
      ? 'approach'
      : round.elapsed < person.grabAt
        ? 'browse'
        : round.elapsed < person.leaveAt ? 'picked' : 'left';
    round.state = state;
    if (state === 'picked' && !person.pickedUp) {
      person.pickedUp = true;
    }
    if (this.isAutoControlling() && round.auto && person.pickedUp && person.intent === 'thief') {
      if (round.elapsed >= round.auto.at) {
        if (this.rng() >= shift.mods.autoHitRate) {
          this.resolveMiss('slipped', 'auto', person.bagId);
          return;
        }
        this.confront('auto');
        return;
      }
    }
    if (state === 'left') {
      if (person.intent === 'thief') {
        this.resolveMiss('escaped', 'manual', person.bagId);
        return;
      }
      this.advanceQuietPerson();
    }
  }

  updateConditions(dt) {
    const shift = this.shift;
    if (!shift) return;
    shift.crowdLeft -= dt;
    const dynamics = getDynamics(shift.scene.id);
    if (shift.crowdLeft <= 0) {
      shift.crowdState = pickWeighted(this.rng, dynamics.crowd);
      shift.crowdLeft = DESIGN.THIEF_CROWD_CYCLE_MIN_MS
        + this.rng() * DESIGN.THIEF_CROWD_CYCLE_VAR_MS;
    }
    shift.watcherLeft -= dt;
    if (shift.watcherLeft <= 0) {
      shift.watcherState = pickWeighted(this.rng, dynamics.watcher);
      shift.watcherLeft = DESIGN.THIEF_WATCHER_MIN_MS
        + this.rng() * DESIGN.THIEF_WATCHER_VAR_MS;
    }
  }

  /* 放行补贴: 放走正常取餐计入本轮收入并消耗饱食度 */
  accrueQuietStipend() {
    const shift = this.shift;
    if (!shift || shift.faction !== 'catcher') return 0;
    const gain = Math.max(1, Math.round(shift.scene.baseYield * BASE_RULES.CATCHER_ROUND_STIPEND));
    shift.stipend += gain;
    shift.earned += gain;
    const satiationCost = this.state.applySatiationCost(DESIGN.ACTION_SATIATION_COST, shift.mods);
    this.emit('stipend', {
      gain,
      stipend: shift.stipend,
      earned: shift.earned,
      satiation: this.state.data.satiation,
      satiationCost,
      attemptsDone: shift.attemptsDone + 1,
      attemptsTotal: shift.attempts,
      roundIndex: this.round?.index || null
    });
    return gain;
  }

  advanceQuietPerson() {
    const shift = this.shift;
    if (!shift) return;
    if (shift.faction === 'catcher') this.accrueQuietStipend();
    shift.attemptsDone += 1;
    if (shift.attemptsDone >= shift.attempts) {
      this.round = null;
      this.finishShift();
      return;
    }
    this.beginRound();
  }

  resolveSuccess(bagId, part, source, options = {}) {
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
        seal: bag.seal
      }
      : null;
    const attention = shift.faction === 'thief'
      ? Math.max(0, Math.floor(Number(options.attention) || 0))
      : 0;
    shift.attemptsDone += 1;
    shift.hits += 1;
    if (crit) shift.crits += 1;
    shift.combo = comboAfter;
    shift.bestCombo = Math.max(shift.bestCombo, comboAfter);
    shift.earned += gain;
    if (loot) shift.loot.push(loot);
    const redHanded = Boolean(shift.faction === 'thief' && round.spotcheck);
    if (redHanded) shift.redHanded += 1;
    if (attention > 0) shift.alert = Math.min(shift.maxAlert, shift.alert + attention);
    const satiationCost = this.state.applySatiationCost(DESIGN.ACTION_SATIATION_COST, shift.mods);
    const alertFull = shift.alert >= shift.maxAlert;
    if (shift.faction === 'thief' && alertFull && !shift.catchReason) {
      shift.catchReason = round.spotcheck ? 'spotcheck' : 'alert';
    }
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
      targetBagId: round.person?.bagId ?? null,
      attention,
      satiation: this.state.data.satiation,
      satiationCost,
      alert: shift.alert,
      alertMax: shift.maxAlert,
      alertDelta: attention,
      alertFull,
      redHanded,
      attemptsDone: shift.attemptsDone,
      attemptsTotal: shift.attempts,
      earned: shift.earned,
      lootCount: shift.loot.length,
      roundIndex: round.index
    };
    this.lastResult = result;
    this.lastAiFeatures = this.round?.features || null;
    round.resolved = true;
    this.phase = PHASES.RESOLUTION;
    this.resolveDelay = shift.faction === 'thief' && alertFull
      ? DESIGN.CLICK_CAUGHT_RESOLVE_MS
      : crit ? DESIGN.CLICK_RESOLVE_MS + 80 : DESIGN.CLICK_RESOLVE_MS;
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
    if (shift.autoMistakesLeft !== null && source === 'auto') {
      shift.autoMistakesLeft = Math.max(0, shift.autoMistakesLeft - 1);
    }
    const alertDelta = 1;
    shift.alert = Math.min(shift.maxAlert, shift.alert + alertDelta);
    if (shift.faction === 'thief' && shift.alert >= shift.maxAlert && !shift.catchReason) {
      shift.catchReason = reason === 'lingered' ? 'linger' : reason === 'slipped' ? 'slipped' : 'alert';
    }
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
      targetBagId: round.person?.bagId ?? bagId,
      attention: 0,
      satiation: this.state.data.satiation,
      satiationCost,
      alert: shift.alert,
      alertMax: shift.maxAlert,
      alertDelta,
      redHanded: false,
      alertFull: shift.alert >= shift.maxAlert,
      attemptsDone: shift.attemptsDone,
      attemptsTotal: shift.attempts,
      earned: shift.earned,
      lootCount: shift.loot.length,
      roundIndex: round.index
    };
    this.lastResult = result;
    this.lastAiFeatures = this.round?.features || null;
    round.resolved = true;
    this.phase = PHASES.RESOLUTION;
    this.resolveDelay = DESIGN.CLICK_RESOLVE_MS;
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
      if (!shift.catchReason) shift.catchReason = 'alert';
      this.finishShift();
      return;
    }
    if (shift.attemptsDone >= shift.attempts) {
      this.round = null;
      this.finishShift();
      return;
    }
    if (
      this.isAutoControlling()
      && shift.faction === 'catcher'
      && shift.autoMistakesLeft === 0
    ) {
      this.round = null;
      this.finishShift();
      return;
    }
    this.beginRound();
  }

  /* 撤离 / 收手: 偷手安全撤离把外卖带回; 抓手放行与抓获所得照常结算,收手另有奖励 */
  extract() {
    if (!this.shift) return false;
    if (this.phase !== PHASES.READY && this.phase !== PHASES.STARTING) return false;
    if (this.shift.faction === 'catcher' && this.shift.attemptsDone === 0) return false;
    this.round = null;
    this.autoClickDone = true;
    this.finishShift();
    return true;
  }

  finishEarly() {
    return this.extract();
  }

  finishShift() {
    const shift = this.shift;
    if (!shift) return null;
    const { scene, faction } = shift;
    const baseEarned = shift.earned;
    const roundsDone = Math.max(0, Math.min(shift.attempts, shift.attemptsDone));
    const allowance = faction === 'catcher' && roundsDone > 0
      ? Math.max(1, Math.round(scene.baseYield * BASE_RULES.CATCHER_SHIFT_ALLOWANCE * roundsDone / shift.attempts))
      : 0;
    const gross = baseEarned + allowance;
    let cleanBonus = 0;
    let credited = 0;
    let stored = 0;
    let keptLoot = [];
    if (faction === 'thief') {
      if (!shift.caught) {
        this.state.decayBackpack();
        keptLoot = shift.loot;
        stored = this.state.addLoot(keptLoot);
        cleanBonus = Math.round(gross * scene.cleanBonus);
        if (cleanBonus > 0) this.state.creditCoins(cleanBonus);
      }
    } else {
      credited = gross > 0 ? this.state.creditCoins(gross) : 0;
      if (!shift.caught) {
        cleanBonus = Math.round(gross * scene.cleanBonus);
        if (cleanBonus > 0) this.state.creditCoins(cleanBonus);
      }
    }
    const outcome = shift.caught ? 'caught' : 'clean';
    const stamp = faction === 'catcher'
      ? outcome === 'clean' ? '顺利收手' : '失误满额收手'
      : outcome === 'clean' ? '美美撤离' : '被逮个正着';
    const exhausted = !this.state.canStartAction();
    if (exhausted) shift.caught = false;
    const wasAuto = Boolean(this.isAutoShift);
    this.ai.record({
      faction,
      won: outcome === 'clean',
      features: this.lastAiFeatures || buildFeatures({ faction, shift }),
      opponentFeatures: this.lastAiFeatures
    });
    this.lastAiFeatures = null;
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
      net: faction === 'catcher' ? credited + cleanBonus : cleanBonus,
      credited,
      gross,
      allowance,
      stipend: faction === 'catcher' ? shift.stipend : 0,
      catchEarned: faction === 'catcher' ? Math.max(0, baseEarned - shift.stipend) : baseEarned,
      cleanBonus,
      penalty: 0,
      caught: shift.caught,
      early: false,
      isAuto: wasAuto,
      hits: shift.hits,
      crits: shift.crits,
      misses: shift.misses,
      lootCount: faction === 'thief' ? keptLoot.length : 0,
      stored,
      confiscated: faction === 'thief' && shift.caught ? shift.loot.length : 0,
      escaped: faction === 'catcher' ? shift.misses : 0,
      attemptsDone: shift.attemptsDone,
      attemptsTotal: shift.attempts,
      bestCombo: shift.bestCombo,
      alert: shift.alert,
      alertMax: shift.maxAlert,
      catchReason: shift.caught ? (shift.catchReason || 'alert') : null,
      satiation: this.state.data.satiation,
      maxSatiation: shift.mods.maxSatiation,
      redHanded: shift.redHanded || 0,
      events: shift.events,
      wallet: this.state.data.wallet,
      totalEarned: this.state.data.totalEarned,
      sceneId: scene.id,
      sceneName: scene.name,
      roleName: shift.mods.role.name,
      cleanBonusRate: scene.cleanBonus,
      catchPenaltyRate: scene.catchPenalty,
      satiationExhausted: exhausted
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
      && !shift.caught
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
