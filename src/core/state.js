/* 本地存档与玩家数据: 写入收敛到撤离与配置节点,便于浏览器调试与存档修改 */
import { DESIGN } from '../config/design.js';
import { ROLE_MAP } from '../config/roles.js';
import { SCENES, SCENE_MAP } from '../config/scenes.js';
import { UPGRADES, UPGRADE_MAP } from '../config/upgrades.js';
import { ATTRIBUTE_INFO, LOOT_MAP, TRAIT_MAP, rollLootKind } from '../config/loot.js';
import {
  calcOfflineCoins,
  clamp,
  getAttributes,
  getFoodAttrGain,
  getFoodNutrition,
  getInspectionChance,
  getModifiers,
  getSaleDetectChance,
  getSaleValue,
  getTraits,
  getUpgradeCost,
  getUpgradeLevel,
  isAutoUnlocked,
  isItemEdible,
  isSceneUnlocked
} from './formulas.js';

let nextLootId = 1;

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
    satiation: 65,
    attributes: { stamina: 0, agility: 0, nerve: 0, luck: 0 },
    traits: [],
    backpack: [],
    stats: {
      shifts: 0,
      hits: 0,
      crits: 0,
      misses: 0,
      caught: 0,
      bestCombo: 0,
      autoShifts: 0,
      offlineCoins: 0,
      resales: 0,
      sales: 0,
      eaten: 0,
      inspections: 0
    },
    autoEnabled: false,
    soundOn: DESIGN.SOUND_DEFAULT,
    themeMode: 'light',
    lastSeenAt: now
  };
}

function sanitizeBackpack(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, DESIGN.MAX_BACKPACK).map((item) => {
    const kind = LOOT_MAP[item?.kindId] || rollLootKind(() => 0, 'university');
    return {
      id: `loot-${toSafeInt(item?.id, nextLootId++)}`,
      kindId: kind.id,
      name: typeof item?.name === 'string' && item.name ? item.name : kind.name,
      value: Math.max(1, toSafeInt(item?.value, kind.value)),
      nutrition: Math.max(1, toSafeInt(item?.nutrition, kind.nutrition)),
      attr: ATTRIBUTE_INFO[item?.attr] ? item.attr : kind.attr,
      freshness: clamp(Number(item?.freshness), 0, 1),
      seal: Boolean(item?.seal)
    };
  });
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

  const rawAttributes = raw.attributes && typeof raw.attributes === 'object' ? raw.attributes : {};
  for (const key of Object.keys(clean.attributes)) {
    clean.attributes[key] = clamp(toSafeInt(rawAttributes[key], 0), 0, DESIGN.FOOD_ATTR_CAP);
  }

  clean.traits = Array.isArray(raw.traits)
    ? [...new Set(raw.traits.filter((id) => Boolean(TRAIT_MAP[id])))].slice(0, DESIGN.MAX_TRAITS)
    : [];

  clean.backpack = sanitizeBackpack(raw.backpack);
  clean.soundOn = typeof raw.soundOn === 'boolean' ? raw.soundOn : DESIGN.SOUND_DEFAULT;
  clean.themeMode = raw.themeMode === 'dark' ? 'dark' : 'light';
  clean.lastSeenAt = toSafeNumber(raw.lastSeenAt, now) || now;
  clean.autoEnabled = Boolean(raw.autoEnabled) && clean.upgrades.auto >= 1;

  const mods = getModifiers(clean);
  clean.satiation = clamp(toSafeNumber(raw.satiation, 65), 0, mods.maxSatiation);
  return clean;
}

export class GameState {
  constructor(storage = globalThis.localStorage, options = {}) {
    this.storage = storage;
    this.rng = typeof options.rng === 'function' ? options.rng : Math.random;
    this.data = createDefaultState();
    this.offlineReport = null;
    this.saveAvailable = true;
    this.lastSavedText = null;
    this.load();
  }

  load() {
    const now = Date.now();
    let raw = null;
    let text = null;
    try {
      text = this.storage?.getItem(DESIGN.STORAGE_KEY);
      if (text) raw = JSON.parse(text);
    } catch {
      raw = null;
      this.saveAvailable = false;
    }

    if (raw && typeof raw === 'object') {
      this.lastSavedText = text;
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
          this.save();
          return;
        }
      }
    } else {
      this.data = createDefaultState(now);
      this.save();
    }
    this.data.lastSeenAt = now;
  }

  /* 检测浏览器控制台或外部标签页对本地存档的直接修改,避免被旧内存覆盖 */
  syncExternal() {
    let text = null;
    try {
      text = this.storage?.getItem(DESIGN.STORAGE_KEY) ?? null;
    } catch {
      this.saveAvailable = false;
      return false;
    }
    if (text === null || text === this.lastSavedText) return false;
    let raw = null;
    try {
      raw = JSON.parse(text);
    } catch {
      return false;
    }
    if (!raw || typeof raw !== 'object') return false;
    this.data = sanitizeState(raw);
    this.lastSavedText = text;
    return true;
  }

  save() {
    this.syncExternal();
    this.data.lastSeenAt = Date.now();
    try {
      const text = JSON.stringify(this.data);
      this.storage?.setItem(DESIGN.STORAGE_KEY, text);
      this.lastSavedText = text;
      this.saveAvailable = true;
    } catch {
      this.saveAvailable = false;
    }
  }

  reset() {
    const keepSound = this.data.soundOn;
    const keepTheme = this.data.themeMode;
    this.data = createDefaultState();
    this.data.soundOn = keepSound;
    this.data.themeMode = keepTheme;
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

  setThemeMode(mode) {
    const next = mode === 'dark' ? 'dark' : 'light';
    if (this.data.themeMode === next) return false;
    this.data.themeMode = next;
    this.save();
    return true;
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
  }

  applySatiationCost(base, mods = null) {
    const mult = mods?.satiationCostMult ?? getModifiers(this.data).satiationCostMult;
    const cost = Math.max(1, Math.round(Math.max(0, Number(base) || 0) * mult));
    this.data.satiation = Math.max(0, this.data.satiation - cost);
    return cost;
  }

  canStartAction() {
    return this.data.satiation >= DESIGN.START_MIN_SATIATION;
  }

  decayBackpack() {
    for (const item of this.data.backpack) {
      item.freshness = clamp(
        (Number(item.freshness) || 0) - DESIGN.FRESHNESS_DECAY_PER_ROUND,
        0,
        1
      );
    }
  }

  addLoot(items) {
    let added = 0;
    for (const item of items) {
      if (this.data.backpack.length >= DESIGN.MAX_BACKPACK) break;
      this.data.backpack.push({
        id: `loot-${nextLootId++}`,
        kindId: item.kindId,
        name: item.name,
        value: Math.max(1, Math.round(Number(item.value) || 1)),
        nutrition: Math.max(1, Math.round(Number(item.nutrition) || 1)),
        attr: ATTRIBUTE_INFO[item.attr] ? item.attr : 'stamina',
        freshness: clamp(Number(item.freshness), 0, 1),
        seal: Boolean(item.seal)
      });
      added += 1;
    }
    return added;
  }

  sellItem(itemId) {
    const index = this.data.backpack.findIndex((item) => item.id === itemId);
    if (index < 0) return { ok: false, reason: 'missing' };
    const mods = getModifiers(this.data);
    const item = this.data.backpack[index];
    const detectChance = getSaleDetectChance(this.data.stats.resales, mods);
    const detected = this.rng() < detectChance;
    let inspection = false;
    let penalty = 0;
    let confiscated = 0;
    let gain = 0;
    if (detected) {
      penalty = this.debitCoins(Math.round(this.data.wallet * DESIGN.DETECT_COIN_RATE));
      if (this.rng() < getInspectionChance(this.data.stats.resales)) {
        inspection = true;
        this.data.stats.inspections += 1;
        penalty += this.debitCoins(Math.round(this.data.wallet * DESIGN.INSPECTION_COIN_RATE));
        const count = Math.min(DESIGN.INSPECTION_CONFISCATE_MAX, this.data.backpack.length - 1);
        this.data.backpack.splice(index, 1);
        for (let i = 0; i < count; i += 1) {
          this.data.backpack.splice(Math.floor(this.rng() * this.data.backpack.length), 1);
        }
        confiscated = count + 1;
      } else {
        this.data.backpack.splice(index, 1);
      }
    } else {
      gain = getSaleValue(item, mods);
      this.creditCoins(gain);
      this.data.stats.resales += 1;
      this.data.stats.sales += 1;
      this.data.backpack.splice(index, 1);
    }
    this.save();
    return { ok: true, item, gain, detected, inspection, penalty, confiscated };
  }

  eatItem(itemId) {
    const mods = getModifiers(this.data);
    if (this.data.satiation >= mods.maxSatiation) {
      return { ok: false, reason: 'full' };
    }
    const index = this.data.backpack.findIndex((item) => item.id === itemId);
    if (index < 0) return { ok: false, reason: 'missing' };
    const item = this.data.backpack[index];
    if (!isItemEdible(item)) return { ok: false, reason: 'stale' };
    const nutrition = getFoodNutrition(item, mods);
    const amount = getFoodAttrGain(item);
    this.data.satiation = Math.min(mods.maxSatiation, this.data.satiation + nutrition);
    this.data.attributes[item.attr] = clamp(
      (this.data.attributes[item.attr] || 0) + amount,
      0,
      DESIGN.FOOD_ATTR_CAP
    );
    this.data.stats.eaten += 1;
    this.data.backpack.splice(index, 1);
    let trait = null;
    if (this.data.traits.length < DESIGN.MAX_TRAITS && this.rng() < mods.traitChance) {
      const pool = Object.keys(TRAIT_MAP).filter((id) => !this.data.traits.includes(id));
      if (pool.length > 0) {
        trait = TRAIT_MAP[pool[Math.floor(this.rng() * pool.length)]];
        this.data.traits.push(trait.id);
      }
    }
    this.save();
    return { ok: true, item, nutrition, attr: item.attr, amount, trait };
  }

  getUnlockedSceneCount() {
    return SCENES.filter((scene) => isSceneUnlocked(scene, this.data)).length;
  }

  get heldAttributes() {
    return getAttributes(this.data);
  }

  get heldTraits() {
    return getTraits(this.data);
  }
}
