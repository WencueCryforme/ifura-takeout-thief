/* 本地存档与玩家数据: 所有成长都落在 localStorage,不依赖任何后端 */
import { DESIGN } from '../config/design.js';
import { ROLE_MAP } from '../config/roles.js';
import { SCENES, SCENE_MAP } from '../config/scenes.js';
import { UPGRADES, UPGRADE_MAP } from '../config/upgrades.js';
import { calcOfflineCoins, getModifiers, getUpgradeCost, getUpgradeLevel, isAutoUnlocked, isSceneUnlocked } from './formulas.js';

function toSafeInt(value, fallback = 0) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(0, Math.floor(number));
}

function toSafeNumber(value, fallback = 0) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(0, number);
}

export function createDefaultState(now = Date.now()) {
  return {
    schema: DESIGN.SAVE_SCHEMA,
    wallet: 0,
    totalEarned: 0,
    roleId: DESIGN.DEFAULT_ROLE_ID,
    sceneId: DESIGN.DEFAULT_SCENE_ID,
    upgrades: Object.fromEntries(UPGRADES.map((upgrade) => [upgrade.id, 0])),
    stats: {
      shifts: 0,
      hits: 0,
      crits: 0,
      misses: 0,
      caught: 0,
      bestCombo: 0,
      autoShifts: 0,
      offlineCoins: 0
    },
    autoEnabled: false,
    soundOn: DESIGN.SOUND_DEFAULT,
    lastSeenAt: now
  };
}

export function sanitizeState(raw, now = Date.now()) {
  const clean = createDefaultState(now);
  if (!raw || typeof raw !== 'object') return clean;

  clean.wallet = toSafeInt(raw.wallet, 0);
  clean.totalEarned = Math.max(toSafeInt(raw.totalEarned, 0), clean.wallet);
  clean.roleId = ROLE_MAP[raw.roleId] ? raw.roleId : clean.roleId;

  for (const upgrade of UPGRADES) {
    const level = toSafeInt(raw.upgrades?.[upgrade.id], 0);
    clean.upgrades[upgrade.id] = Math.min(upgrade.maxLevel, level);
  }

  const scene = SCENE_MAP[raw.sceneId];
  clean.sceneId = scene && isSceneUnlocked(scene, clean) ? scene.id : clean.sceneId;

  const rawStats = raw.stats && typeof raw.stats === 'object' ? raw.stats : {};
  for (const key of Object.keys(clean.stats)) {
    clean.stats[key] = toSafeInt(rawStats[key], 0);
  }
  clean.stats.bestCombo = Math.min(999, clean.stats.bestCombo);

  clean.soundOn = typeof raw.soundOn === 'boolean' ? raw.soundOn : DESIGN.SOUND_DEFAULT;
  clean.lastSeenAt = toSafeNumber(raw.lastSeenAt, now) || now;
  clean.autoEnabled = Boolean(raw.autoEnabled) && clean.upgrades.auto >= 1;
  return clean;
}

export class GameState {
  constructor(storage = globalThis.localStorage) {
    this.storage = storage;
    this.data = createDefaultState();
    this.offlineReport = null;
    this.saveAvailable = true;
    this.load();
  }

  load() {
    const now = Date.now();
    let raw = null;
    try {
      const text = this.storage?.getItem(DESIGN.STORAGE_KEY);
      if (text) raw = JSON.parse(text);
    } catch {
      raw = null;
      this.saveAvailable = false;
    }

    if (raw && typeof raw === 'object') {
      this.data = sanitizeState(raw, now);
      if (this.data.autoEnabled && isAutoUnlocked(this.data)) {
        const elapsed = Math.floor((now - (Number(raw.lastSeenAt) || now)) / 1000);
        const offlineCoins = calcOfflineCoins(getModifiers(this.data), elapsed);
        if (offlineCoins > 0) {
          this.data.wallet += offlineCoins;
          this.data.totalEarned += offlineCoins;
          this.data.stats.offlineCoins += offlineCoins;
          this.offlineReport = {
            elapsedSeconds: Math.max(0, elapsed),
            coveredSeconds: Math.min(elapsed, DESIGN.OFFLINE_CAP_SECONDS),
            capped: elapsed > DESIGN.OFFLINE_CAP_SECONDS,
            coins: offlineCoins
          };
        }
      }
    } else {
      this.data = createDefaultState(now);
    }
    this.data.lastSeenAt = now;
    this.save();
  }

  save() {
    this.data.lastSeenAt = Date.now();
    try {
      this.storage?.setItem(DESIGN.STORAGE_KEY, JSON.stringify(this.data));
      this.saveAvailable = true;
    } catch {
      this.saveAvailable = false;
    }
  }

  reset() {
    const keepSound = this.data.soundOn;
    this.data = createDefaultState();
    this.data.soundOn = keepSound;
    this.offlineReport = null;
    this.save();
  }

  consumeOfflineReport() {
    const report = this.offlineReport;
    this.offlineReport = null;
    return report;
  }

  selectRole(roleId) {
    if (!ROLE_MAP[roleId]) return false;
    this.data.roleId = roleId;
    this.save();
    return true;
  }

  selectScene(sceneId) {
    const scene = SCENE_MAP[sceneId];
    if (!scene || !isSceneUnlocked(scene, this.data)) return false;
    this.data.sceneId = sceneId;
    this.save();
    return true;
  }

  buyUpgrade(upgradeId) {
    const upgrade = UPGRADE_MAP[upgradeId];
    if (!upgrade) return { ok: false, reason: 'missing' };
    const level = getUpgradeLevel(this.data, upgradeId);
    if (level >= upgrade.maxLevel) {
      return { ok: false, reason: 'max', level };
    }
    const cost = getUpgradeCost(upgrade, level);
    if (this.data.wallet < cost) {
      return { ok: false, reason: 'poor', cost, level, shortfall: cost - this.data.wallet };
    }
    this.data.wallet -= cost;
    this.data.upgrades[upgradeId] = level + 1;
    this.save();
    return {
      ok: true,
      cost,
      level: level + 1,
      unlockedAuto: upgradeId === 'auto' && level === 0
    };
  }

  setAutoEnabled(enabled) {
    if (enabled && !isAutoUnlocked(this.data)) return false;
    this.data.autoEnabled = Boolean(enabled);
    this.save();
    return true;
  }

  setSoundOn(enabled) {
    this.data.soundOn = Boolean(enabled);
    this.save();
  }

  creditCoins(amount) {
    const value = Math.max(0, Math.floor(Number(amount) || 0));
    this.data.wallet += value;
    this.data.totalEarned += value;
    return value;
  }

  debitCoins(amount) {
    const value = Math.min(
      this.data.wallet,
      Math.max(0, Math.floor(Number(amount) || 0))
    );
    this.data.wallet -= value;
    return value;
  }

  recordShift({ caught, hits, crits, misses, bestCombo, isAuto }) {
    const stats = this.data.stats;
    stats.shifts += 1;
    stats.hits += Math.max(0, Math.floor(hits) || 0);
    stats.crits += Math.max(0, Math.floor(crits) || 0);
    stats.misses += Math.max(0, Math.floor(misses) || 0);
    if (caught) stats.caught += 1;
    stats.bestCombo = Math.max(stats.bestCombo, Math.max(0, Math.floor(bestCombo) || 0));
    if (isAuto) stats.autoShifts += 1;
    this.save();
  }

  getUnlockedSceneCount() {
    return SCENES.filter((scene) => isSceneUnlocked(scene, this.data)).length;
  }
}
