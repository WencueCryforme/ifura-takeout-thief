/* 本地存档与玩家数据: 双阵营独立存档,偏好存于元信息,写入收敛到行动结束与配置节点 */
import { DESIGN } from '../config/design.js';
import { DEFAULT_FACTION, normalizeFaction } from '../config/factions.js';
import { getRoleMap } from '../config/roles.js';
import { getSceneMap, getScenes } from '../config/scenes.js';
import { getUpgrades } from '../config/upgrades.js';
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

function toSafeWallet(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.max(Number.MIN_SAFE_INTEGER, Math.trunc(number));
}

function toSafeNumber(value, fallback = 0) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(0, number);
}

export function createDefaultState(now = Date.now(), faction = DEFAULT_FACTION) {
  const factionId = normalizeFaction(faction);
  return {
    schema: DESIGN.SAVE_SCHEMA,
    faction: factionId,
    wallet: 0,
    totalEarned: 0,
    roleId: DESIGN.DEFAULT_ROLE_ID,
    sceneId: DESIGN.DEFAULT_SCENE_ID,
    upgrades: Object.fromEntries(getUpgrades(factionId).map((upgrade) => [upgrade.id, 0])),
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
  const seen = new Set();
  return raw.slice(0, DESIGN.MAX_BACKPACK).map((item) => {
    const kind = LOOT_MAP[item?.kindId] || rollLootKind(() => 0, 'university');
    const baseId = toSafeInt(String(item?.id ?? '').replace(/^loot-/, ''), nextLootId++);
    let idNumber = baseId;
    while (seen.has(idNumber)) idNumber += 1;
    seen.add(idNumber);
    return {
      id: `loot-${idNumber}`,
      kindId: kind.id,
      name: typeof item?.name === 'string' && item.name ? item.name : kind.name,
      value: Math.max(1, toSafeInt(item?.value, kind.value)),
      nutrition: Math.max(1, toSafeInt(item?.nutrition, kind.nutrition)),
      attr: ATTRIBUTE_INFO[item?.attr] ? item.attr : kind.attr,
      freshness: clamp(toSafeNumber(item?.freshness, 1), 0, 1),
      seal: Boolean(item?.seal)
    };
  });
}

export function sanitizeState(raw, now = Date.now(), faction = DEFAULT_FACTION) {
  const factionId = normalizeFaction(faction);
  const clean = createDefaultState(now, factionId);
  if (!raw || typeof raw !== 'object') return clean;

  clean.wallet = toSafeWallet(raw.wallet);
  clean.totalEarned = Math.max(toSafeInt(raw.totalEarned, 0), clean.wallet);
  const roleMap = getRoleMap(factionId);
  clean.roleId = roleMap[raw.roleId] ? raw.roleId : clean.roleId;

  const upgradeMap = Object.fromEntries(getUpgrades(factionId).map((upgrade) => [upgrade.id, upgrade]));
  for (const upgrade of Object.values(upgradeMap)) {
    const level = toSafeInt(raw.upgrades?.[upgrade.id], 0);
    clean.upgrades[upgrade.id] = Math.min(upgrade.maxLevel, level);
  }

  const sceneMap = getSceneMap(factionId);
  const scene = sceneMap[raw.sceneId];
  clean.sceneId = scene && isSceneUnlocked(scene, clean) ? scene.id : clean.sceneId;

  const rawStats = raw.stats && typeof raw.stats === 'object' ? raw.stats : {};
  for (const key of Object.keys(clean.stats)) {
    clean.stats[key] = toSafeInt(rawStats[key], 0);
  }
  clean.stats.bestCombo = Math.min(999, clean.stats.bestCombo);

  if (factionId === 'thief') {
    const rawAttributes = raw.attributes && typeof raw.attributes === 'object' ? raw.attributes : {};
    for (const key of Object.keys(clean.attributes)) {
      clean.attributes[key] = clamp(toSafeInt(rawAttributes[key], 0), 0, DESIGN.FOOD_ATTR_CAP);
    }
    clean.traits = Array.isArray(raw.traits)
      ? [...new Set(raw.traits.filter((id) => Boolean(TRAIT_MAP[id])))].slice(0, DESIGN.MAX_TRAITS)
      : [];
    clean.backpack = sanitizeBackpack(raw.backpack);
  } else {
    clean.attributes = { stamina: 0, agility: 0, nerve: 0, luck: 0 };
    clean.traits = [];
    clean.backpack = [];
  }

  clean.soundOn = typeof raw.soundOn === 'boolean' ? raw.soundOn : DESIGN.SOUND_DEFAULT;
  clean.themeMode = raw.themeMode === 'dark' ? 'dark' : 'light';
  const seenAt = toSafeNumber(raw.lastSeenAt, now);
  clean.lastSeenAt = seenAt > now ? now : seenAt || now;
  clean.autoEnabled = Boolean(raw.autoEnabled) && clean.upgrades.auto >= 1;

  const mods = getModifiers(clean);
  clean.satiation = clamp(toSafeNumber(raw.satiation, 65), 0, mods.maxSatiation);
  return clean;
}

export class GameState {
  constructor(storage = globalThis.localStorage, options = {}) {
    this.storage = storage;
    this.rng = typeof options.rng === 'function' ? options.rng : Math.random;
    this.data = createDefaultState(Date.now(), DEFAULT_FACTION);
    this.offlineReport = null;
    this.saveAvailable = true;
    this.lastSavedText = null;
    this.lastMetaText = null;
    this.meta = {
      faction: DEFAULT_FACTION,
      soundOn: DESIGN.SOUND_DEFAULT,
      themeMode: 'light'
    };
    this.migrateLegacy();
    this.loadMeta();
    if (options.faction) {
      const forced = normalizeFaction(options.faction);
      if (forced !== this.meta.faction) {
        this.meta.faction = forced;
        this.writeMeta();
      }
    }
    this.load();
  }

  get faction() {
    return this.meta.faction;
  }

  /* 旧版单存档只有偷手数据,迁移到偷手独立存档,默认阵营仍为抓手 */
  migrateLegacy() {
    if (!this.storage) return;
    try {
      const legacyText = this.storage.getItem(DESIGN.STORAGE_KEY);
      if (!legacyText) return;
      if (!this.storage.getItem(DESIGN.FACTION_STORAGE_KEYS.thief)) {
        const legacy = JSON.parse(legacyText);
        if (legacy && typeof legacy === 'object') {
          legacy.faction = 'thief';
          legacy.schema = DESIGN.SAVE_SCHEMA;
          this.storage.setItem(DESIGN.FACTION_STORAGE_KEYS.thief, JSON.stringify(legacy));
        }
      }
    } catch {
      this.saveAvailable = false;
    }
  }

  loadMeta() {
    let meta = null;
    let legacy = null;
    try {
      const metaText = this.storage?.getItem(DESIGN.META_STORAGE_KEY);
      if (metaText) {
        meta = JSON.parse(metaText);
        this.lastMetaText = metaText;
      }
      const legacyText = this.storage?.getItem(DESIGN.STORAGE_KEY);
      if (legacyText) legacy = JSON.parse(legacyText);
    } catch {
      meta = null;
      this.saveAvailable = false;
    }
    const soundOn = typeof meta?.soundOn === 'boolean'
      ? meta.soundOn
      : typeof legacy?.soundOn === 'boolean'
        ? legacy.soundOn
        : DESIGN.SOUND_DEFAULT;
    const themeMode = meta?.themeMode === 'dark' || legacy?.themeMode === 'dark' ? 'dark' : 'light';
    this.meta = {
      faction: normalizeFaction(meta?.faction ?? DEFAULT_FACTION),
      soundOn,
      themeMode
    };
    this.applyMetaToData();
  }

  applyMetaToData() {
    this.data.faction = this.meta.faction;
    this.data.soundOn = this.meta.soundOn;
    this.data.themeMode = this.meta.themeMode;
  }

  writeMeta() {
    if (!this.storage) return;
    try {
      const metaText = JSON.stringify(this.meta);
      this.storage.setItem(DESIGN.META_STORAGE_KEY, metaText);
      this.lastMetaText = metaText;
    } catch {
      this.saveAvailable = false;
    }
  }

  /* 偏好写入同步到当前阵营存档的偏好字段,不覆盖玩法数据 */
  syncPreferenceToFactionSave() {
    if (!this.storage) return;
    try {
      const text = this.storage.getItem(this.storageKey());
      if (!text) return;
      const raw = JSON.parse(text);
      if (!raw || typeof raw !== 'object') return;
      raw.themeMode = this.meta.themeMode;
      raw.soundOn = this.meta.soundOn;
      const nextText = JSON.stringify(raw);
      this.storage.setItem(this.storageKey(), nextText);
      this.lastSavedText = nextText;
    } catch {
      /* 存档不可用时仅保留元信息偏好 */
    }
  }

  storageKey(faction = this.meta.faction) {
    return DESIGN.FACTION_STORAGE_KEYS[faction] || DESIGN.FACTION_STORAGE_KEYS[DEFAULT_FACTION];
  }

  load() {
    const now = Date.now();
    const faction = this.meta.faction;
    const key = this.storageKey(faction);
    let raw = null;
    let text = null;
    try {
      text = this.storage?.getItem(key);
      if (text) raw = JSON.parse(text);
    } catch {
      raw = null;
      this.saveAvailable = false;
    }

    if (raw && typeof raw === 'object') {
      this.lastSavedText = text;
      this.data = sanitizeState(raw, now, faction);
      this.applyMetaToData();
      this.data.lastSeenAt = now;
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
          this.data.lastSeenAt = now;
          this.save();
          return;
        }
      }
      this.save();
    } else {
      this.data = createDefaultState(now, faction);
      this.applyMetaToData();
      this.save();
    }
    this.data.lastSeenAt = now;
  }

  /* 检测浏览器控制台或外部标签页对当前阵营存档的直接修改,避免被旧内存覆盖 */
  syncExternal() {
    const result = this.syncExternalWithMeta();
    return result.dataChanged || result.metaChanged;
  }

  syncExternalWithMeta(options = {}) {
    const allowGameplay = options.allowGameplay !== false;
    let text = null;
    try {
      text = this.storage?.getItem(this.storageKey()) ?? null;
    } catch {
      this.saveAvailable = false;
      return { dataChanged: false, metaChanged: false };
    }
    let metaChanged = false;
    try {
      const metaText = this.storage?.getItem(DESIGN.META_STORAGE_KEY);
      if (metaText && metaText !== this.lastMetaText) {
        const rawMeta = JSON.parse(metaText);
        if (rawMeta && typeof rawMeta === 'object') {
          const soundOn = typeof rawMeta.soundOn === 'boolean' ? rawMeta.soundOn : DESIGN.SOUND_DEFAULT;
          const themeMode = rawMeta.themeMode === 'dark' ? 'dark' : 'light';
          if (soundOn !== this.meta.soundOn || themeMode !== this.meta.themeMode) {
            metaChanged = true;
          }
          this.meta.soundOn = soundOn;
          this.meta.themeMode = themeMode;
          this.lastMetaText = metaText;
          this.applyMetaToData();
        }
      }
    } catch {
      /* 元信息损坏时沿用内存偏好 */
    }
    if (text === null) {
      if (this.lastSavedText === null) return { dataChanged: false, metaChanged };
      if (allowGameplay) {
        this.data = createDefaultState(Date.now(), this.meta.faction);
        this.applyMetaToData();
        this.lastSavedText = null;
        this.save();
      }
      return { dataChanged: allowGameplay, metaChanged };
    }
    if (text === this.lastSavedText) return { dataChanged: false, metaChanged };
    let raw = null;
    try {
      raw = JSON.parse(text);
    } catch {
      return { dataChanged: false, metaChanged };
    }
    if (!raw || typeof raw !== 'object') return { dataChanged: false, metaChanged };
    if (allowGameplay) {
      this.data = sanitizeState(raw, Date.now(), this.meta.faction);
      this.applyMetaToData();
      this.lastSavedText = text;
    }
    return { dataChanged: allowGameplay, metaChanged };
  }

  save() {
    this.syncExternalWithMeta({ allowGameplay: false });
    this.applyMetaToData();
    this.data.lastSeenAt = Date.now();
    try {
      const metaText = JSON.stringify(this.meta);
      if (metaText !== this.lastMetaText) {
        this.storage?.setItem(DESIGN.META_STORAGE_KEY, metaText);
        this.lastMetaText = metaText;
      }
      const text = JSON.stringify(this.data);
      this.storage?.setItem(this.storageKey(), text);
      this.lastSavedText = text;
      this.saveAvailable = true;
    } catch {
      this.saveAvailable = false;
    }
  }

  /* 切换阵营: 先保存当前阵营,再读取目标阵营独立存档,偏好保持通用 */
  switchFaction(next) {
    const target = normalizeFaction(next);
    if (target === this.meta.faction) return false;
    this.save();
    this.meta.faction = target;
    this.writeMeta();
    this.offlineReport = null;
    this.load();
    return true;
  }

  reset() {
    this.data = createDefaultState(Date.now(), this.meta.faction);
    this.applyMetaToData();
    this.offlineReport = null;
    this.save();
  }

  consumeOfflineReport() {
    const report = this.offlineReport;
    this.offlineReport = null;
    return report;
  }

  selectRole(roleId) {
    if (!getRoleMap(this.meta.faction)[roleId]) return false;
    this.data.roleId = roleId;
    this.save();
    return true;
  }

  selectScene(sceneId) {
    const scene = getSceneMap(this.meta.faction)[sceneId];
    if (!scene || !isSceneUnlocked(scene, this.data)) return false;
    this.data.sceneId = sceneId;
    this.save();
    return true;
  }

  buyUpgrade(upgradeId) {
    const upgrade = getUpgrades(this.meta.faction).find((item) => item.id === upgradeId);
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
    this.meta.soundOn = Boolean(enabled);
    this.data.soundOn = this.meta.soundOn;
    this.writeMeta();
    this.syncPreferenceToFactionSave();
  }

  setThemeMode(mode) {
    const next = mode === 'dark' ? 'dark' : 'light';
    if (this.meta.themeMode === next) return false;
    this.meta.themeMode = next;
    this.data.themeMode = next;
    this.lastMetaText = null;
    this.writeMeta();
    this.syncPreferenceToFactionSave();
    return true;
  }

  /* 双阵营饱食不足时均可用金币买饭恢复,金币不足允许赊账,后续收益自动抵扣 */
  buyMeal() {
    const mods = getModifiers(this.data);
    if (this.data.satiation >= mods.maxSatiation) {
      return { ok: false, reason: 'full' };
    }
    const before = this.data.satiation;
    this.data.wallet = toSafeWallet(this.data.wallet - DESIGN.CATCHER_MEAL_COST);
    this.data.satiation = Math.min(mods.maxSatiation, this.data.satiation + DESIGN.CATCHER_MEAL_RESTORE);
    this.save();
    return {
      ok: true,
      cost: DESIGN.CATCHER_MEAL_COST,
      restored: this.data.satiation - before,
      wallet: this.data.wallet
    };
  }

  creditCoins(amount) {
    const value = Math.max(0, Math.floor(Number(amount) || 0));
    this.data.wallet += value;
    this.data.totalEarned += value;
    return value;
  }

  debitCoins(amount) {
    const available = Math.max(0, this.data.wallet);
    const value = Math.min(
      available,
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
    if (this.meta.faction !== 'thief') return 0;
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
    if (this.meta.faction !== 'thief') return { ok: false, reason: 'faction' };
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
    if (this.meta.faction !== 'thief') return { ok: false, reason: 'faction' };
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
    const scenes = getScenes(this.meta.faction);
    return scenes.filter((scene) => isSceneUnlocked(scene, this.data)).length;
  }

  get heldAttributes() {
    return getAttributes(this.data);
  }

  get heldTraits() {
    return getTraits(this.data);
  }
}
