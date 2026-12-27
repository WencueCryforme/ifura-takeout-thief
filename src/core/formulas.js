/* 核心数值公式: 纯函数,便于测试与界面预览共用 */
import { BASE_RULES, DESIGN } from '../config/design.js';
import { getRoleMap, getRoles, LEGACY_ROLE_ALIASES } from '../config/roles.js';
import { getSceneMap, getScenes } from '../config/scenes.js';
import { getUpgradeMap, getUpgrades } from '../config/upgrades.js';
import { TRAIT_MAP } from '../config/loot.js';

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function getUpgradeLevel(state, upgradeId) {
  return Math.max(0, Math.floor(Number(state?.upgrades?.[upgradeId]) || 0));
}

export function isAutoUnlocked(state) {
  return getUpgradeLevel(state, 'auto') >= 1;
}

export function isSceneUnlocked(scene, state) {
  return Number(state?.totalEarned || 0) >= scene.unlockAt;
}

function getFactionId(state) {
  return state?.faction === 'catcher' ? 'catcher' : 'thief';
}

export function getUnlockedScenes(state) {
  return getScenes(getFactionId(state)).filter((scene) => isSceneUnlocked(scene, state));
}

export function getNextLockedScene(state) {
  return getScenes(getFactionId(state)).find((scene) => !isSceneUnlocked(scene, state)) || null;
}

export function getRole(state) {
  const faction = getFactionId(state);
  const map = getRoleMap(faction);
  const rawId = state?.roleId;
  const id = map[rawId] ? rawId : (LEGACY_ROLE_ALIASES[faction]?.[rawId] || rawId);
  return map[id] || getRoles(faction)[0];
}

export function getScene(state) {
  const faction = getFactionId(state);
  const map = getSceneMap(faction);
  return map[state?.sceneId] || getScenes(faction)[0];
}

export function getAttributes(state) {
  const raw = state?.attributes || {};
  return {
    stamina: clamp(Math.floor(Number(raw.stamina) || 0), 0, DESIGN.FOOD_ATTR_CAP),
    agility: clamp(Math.floor(Number(raw.agility) || 0), 0, DESIGN.FOOD_ATTR_CAP),
    nerve: clamp(Math.floor(Number(raw.nerve) || 0), 0, DESIGN.FOOD_ATTR_CAP),
    luck: clamp(Math.floor(Number(raw.luck) || 0), 0, DESIGN.FOOD_ATTR_CAP)
  };
}

export function getTraits(state) {
  const raw = Array.isArray(state?.traits) ? state.traits : [];
  return raw.filter((id) => Boolean(TRAIT_MAP[id]));
}

export function hasTrait(state, traitId) {
  return getTraits(state).includes(traitId);
}

export function getModifiers(state) {
  const faction = getFactionId(state);
  const role = getRole(state);
  const scene = getScene(state);
  const attributes = getAttributes(state);
  const traits = getTraits(state);
  const levels = {
    speed: getUpgradeLevel(state, 'speed'),
    precision: getUpgradeLevel(state, 'precision'),
    footwork: getUpgradeLevel(state, 'footwork'),
    combo: getUpgradeLevel(state, 'combo'),
    scout: getUpgradeLevel(state, 'scout'),
    auto: getUpgradeLevel(state, 'auto')
  };

  const baseMult = 1 + BASE_RULES.SPEED_BONUS_PER_LEVEL * levels.speed;
  const critChance = clamp(
    scene.critRate
      + BASE_RULES.PRECISION_CRIT_PER_LEVEL * levels.precision
      + (role.critRateBonus || 0)
      + (traits.includes('lucky') ? 0.04 : 0),
    0,
    BASE_RULES.MAX_CRIT_CHANCE
  );
  const critMult = scene.critMult * (1 + (role.critMultBonus || 0));
  const windowMult = (1 + BASE_RULES.FOOTWORK_WINDOW_PER_LEVEL * levels.footwork)
    * (role.windowMult || 1);
  const halfWindowDeg = Math.min(
    BASE_RULES.MAX_HALF_ZONE_DEG,
    (BASE_RULES.BASE_ZONE_DEG / 2) * windowMult
  );
  const halfCritDeg = Math.min(
    halfWindowDeg * 0.6,
    (BASE_RULES.BASE_CRIT_DEG / 2) * windowMult
  );
  const maxAlert = scene.alertLimit
    + Math.floor(levels.scout / BASE_RULES.SCOUT_ALERT_EVERY_LEVELS)
    + Math.floor(attributes.nerve / 8)
    + (role.alertBonus || 0);
  const comboBonusMult = role.comboBonusMult || 1;
  const comboStep = (
    BASE_RULES.BASE_COMBO_STEP
    + BASE_RULES.COMBO_STEP_PER_LEVEL * levels.combo
  ) * comboBonusMult;
  const comboCap = BASE_RULES.BASE_COMBO_CAP
    + Math.floor(levels.combo / BASE_RULES.COMBO_CAP_EVERY_LEVELS);
  const affinity = role.affinityScene === scene.id ? (role.affinityBonus || 0) : 0;
  const affinityMult = 1 + affinity;
  const autoUnlocked = levels.auto >= 1;
  const autoHitRate = autoUnlocked
    ? Math.min(
      BASE_RULES.AUTO_MAX_HIT_RATE,
      BASE_RULES.AUTO_BASE_HIT_RATE
        + BASE_RULES.AUTO_HIT_RATE_PER_LEVEL * (levels.auto - 1)
    )
    : 0;
  const holdMs = Math.round(
    DESIGN.GRAB_HOLD_MS
      * (1 - Math.min(0.3, attributes.agility * 0.02))
      * (traits.includes('steady') ? 0.88 : 1)
  );
  const maxSatiation = DESIGN.MAX_SATIATION + attributes.stamina * 2;
  const satiationCostMult = traits.includes('nightowl') ? 0.75 : 1;
  const saleMult = 1 + attributes.luck * 0.02;
  const detectMult = traits.includes('familiar') ? 0.8 : 1;
  const traitChance = clamp(
    DESIGN.SPECIAL_TRAIT_CHANCE + attributes.luck * 0.005,
    0,
    0.8
  );

  return {
    faction,
    role,
    scene,
    attributes,
    traits,
    levels,
    baseMult,
    critChance,
    critMult,
    windowMult,
    halfWindowDeg,
    halfCritDeg,
    maxAlert,
    comboBonusMult,
    comboStep,
    comboCap,
    affinity,
    affinityMult,
    autoUnlocked,
    autoHitRate,
    holdMs,
    maxSatiation,
    satiationCostMult,
    saleMult,
    detectMult,
    traitChance
  };
}

export function getUpgradeCost(upgrade, level) {
  if (level >= upgrade.maxLevel) return null;
  const raw = upgrade.baseCost * Math.pow(upgrade.growth, level);
  return Math.max(1, Math.round(raw / 5) * 5);
}

export function getAutoHitRateForLevel(level) {
  if (level < 1) return 0;
  return Math.min(
    BASE_RULES.AUTO_MAX_HIT_RATE,
    BASE_RULES.AUTO_BASE_HIT_RATE
      + BASE_RULES.AUTO_HIT_RATE_PER_LEVEL * (level - 1)
  );
}

export function describeUpgrade(upgradeId, level, mods) {
  const faction = mods?.faction === 'catcher' ? 'catcher' : 'thief';
  const upgrade = getUpgradeMap(faction)[upgradeId]
    || getUpgrades(faction).find((item) => item.id === upgradeId);
  if (!upgrade) return { current: '', next: '' };
  const nextLevel = Math.min(upgrade.maxLevel, level + 1);
  if (faction === 'catcher') {
    switch (upgradeId) {
      case 'speed':
        return {
          current: `基础收益 +${level * 10}%`,
          next: `基础收益 +${nextLevel * 10}%`
        };
      case 'precision':
        return {
          current: `贵重外卖率 +${(level * 1.2).toFixed(1)}%`,
          next: `贵重外卖率 +${(nextLevel * 1.2).toFixed(1)}%`
        };
      case 'footwork':
        return {
          current: `点选容差 +${level * 4}%`,
          next: `点选容差 +${nextLevel * 4}%`
        };
      case 'combo': {
        const roleMult = mods?.comboBonusMult || 1;
        const currentStep = (BASE_RULES.BASE_COMBO_STEP + BASE_RULES.COMBO_STEP_PER_LEVEL * level) * roleMult;
        const nextStep = (BASE_RULES.BASE_COMBO_STEP + BASE_RULES.COMBO_STEP_PER_LEVEL * nextLevel) * roleMult;
        const currentCap = BASE_RULES.BASE_COMBO_CAP + Math.floor(level / BASE_RULES.COMBO_CAP_EVERY_LEVELS);
        const nextCap = BASE_RULES.BASE_COMBO_CAP + Math.floor(nextLevel / BASE_RULES.COMBO_CAP_EVERY_LEVELS);
        return {
          current: `${(currentStep * 100).toFixed(2)}% / 层 · 上限 ${currentCap}`,
          next: `${(nextStep * 100).toFixed(2)}% / 层 · 上限 ${nextCap}`
        };
      }
      case 'scout': {
        const currentExtra = Math.floor(level / BASE_RULES.SCOUT_ALERT_EVERY_LEVELS);
        const nextExtra = Math.floor(nextLevel / BASE_RULES.SCOUT_ALERT_EVERY_LEVELS);
        return {
          current: `失误上限 +${currentExtra}`,
          next: `失误上限 +${nextExtra}`
        };
      }
      case 'auto':
        return {
          current: level >= 1 ? `搭档命中率 ${Math.round(getAutoHitRateForLevel(level) * 100)}%` : '未解锁自动搭档',
          next: `搭档命中率 ${Math.round(getAutoHitRateForLevel(nextLevel) * 100)}%`
        };
      default:
        return { current: '', next: '' };
    }
  }
  switch (upgradeId) {
    case 'speed':
      return {
        current: `基础收益 +${level * 10}%`,
        next: `基础收益 +${nextLevel * 10}%`
      };
    case 'precision':
      return {
        current: `金色封签率 +${(level * 1.2).toFixed(1)}%`,
        next: `金色封签率 +${(nextLevel * 1.2).toFixed(1)}%`
      };
    case 'footwork':
      return {
        current: `点选容差 +${level * 4}%`,
        next: `点选容差 +${nextLevel * 4}%`
      };
    case 'combo': {
      const roleMult = mods?.comboBonusMult || 1;
      const currentStep = (BASE_RULES.BASE_COMBO_STEP + BASE_RULES.COMBO_STEP_PER_LEVEL * level) * roleMult;
      const nextStep = (BASE_RULES.BASE_COMBO_STEP + BASE_RULES.COMBO_STEP_PER_LEVEL * nextLevel) * roleMult;
      const currentCap = BASE_RULES.BASE_COMBO_CAP + Math.floor(level / BASE_RULES.COMBO_CAP_EVERY_LEVELS);
      const nextCap = BASE_RULES.BASE_COMBO_CAP + Math.floor(nextLevel / BASE_RULES.COMBO_CAP_EVERY_LEVELS);
      return {
        current: `${(currentStep * 100).toFixed(2)}% / 层 · 上限 ${currentCap}`,
        next: `${(nextStep * 100).toFixed(2)}% / 层 · 上限 ${nextCap}`
      };
    }
    case 'scout': {
      const currentExtra = Math.floor(level / BASE_RULES.SCOUT_ALERT_EVERY_LEVELS);
      const nextExtra = Math.floor(nextLevel / BASE_RULES.SCOUT_ALERT_EVERY_LEVELS);
      return {
        current: `被注意上限 +${currentExtra}`,
        next: `被注意上限 +${nextExtra}`
      };
    }
    case 'auto':
      return {
        current: level >= 1 ? `代班命中率 ${Math.round(getAutoHitRateForLevel(level) * 100)}%` : '未解锁自动代班',
        next: `代班命中率 ${Math.round(getAutoHitRateForLevel(nextLevel) * 100)}%`
      };
    default:
      return { current: '', next: '' };
  }
}

export function rollOrderValue(mods, rng = Math.random) {
  const variance = BASE_RULES.VALUE_MIN_MULT
    + rng() * (BASE_RULES.VALUE_MAX_MULT - BASE_RULES.VALUE_MIN_MULT);
  return mods.scene.baseYield * variance * mods.baseMult * mods.affinityMult;
}

export function calcGain(baseValue, comboAfter, isCrit, mods) {
  const comboBonus = 1 + comboAfter * mods.comboStep;
  const critFactor = isCrit ? mods.critMult : 1;
  return Math.max(
    BASE_RULES.COMBO_PREVIEW_GAIN_MIN,
    Math.round(baseValue * comboBonus * critFactor)
  );
}

export function previewGains(baseValue, combo, mods) {
  const nextCombo = Math.min(mods.comboCap, combo + 1);
  return {
    nextCombo,
    hit: calcGain(baseValue, nextCombo, false, mods),
    crit: calcGain(baseValue, nextCombo, true, mods)
  };
}

/* 外卖新鲜度决定售价与食用收益,每轮撤离后递减 */
export function getSaleValue(item, mods) {
  const freshness = clamp(Number(item?.freshness) || 0, 0, 1);
  const base = Math.max(1, Number(item?.value) || 1);
  return Math.max(1, Math.round(base * (0.35 + 0.65 * freshness) * (mods?.saleMult || 1)));
}

export function getFoodNutrition(item, mods) {
  const freshness = clamp(Number(item?.freshness) || 0, 0, 1);
  const base = Math.max(1, Number(item?.nutrition) || 1);
  const ironBonus = mods?.traits?.includes('ironstomach') ? 8 : 0;
  return Math.max(1, Math.round(base * (0.3 + 0.7 * freshness)) + ironBonus);
}

export function getFoodAttrGain(item) {
  const freshness = clamp(Number(item?.freshness) || 0, 0, 1);
  const nutrition = Math.max(1, Number(item?.nutrition) || 1);
  return Math.max(1, Math.round((nutrition / 10) * (0.3 + 0.7 * freshness)));
}

export function isItemEdible(item) {
  return clamp(Number(item?.freshness) || 0, 0, 1) >= DESIGN.MIN_EDIBLE_FRESHNESS;
}

export function getSaleDetectChance(resales, mods) {
  const count = Math.max(0, Math.floor(Number(resales) || 0));
  return clamp(
    (DESIGN.BASE_SALE_DETECT_CHANCE + count * DESIGN.SALE_DETECT_PER_RESALE)
      * (mods?.detectMult || 1),
    0,
    DESIGN.MAX_SALE_DETECT_CHANCE
  );
}

export function getInspectionChance(resales) {
  const count = Math.max(0, Math.floor(Number(resales) || 0));
  return clamp(
    DESIGN.BASE_INSPECTION_CHANCE + count * DESIGN.INSPECTION_PER_RESALE,
    0,
    DESIGN.MAX_INSPECTION_CHANCE
  );
}

/* 离线代班按期望收益折算,并乘以离线效率系数,避免挂机收益压过主动玩法 */
export function calcOfflineCoins(mods, elapsedSeconds) {
  if (!mods.autoUnlocked) return 0;
  if (elapsedSeconds < DESIGN.OFFLINE_MIN_SECONDS) return 0;
  const cappedSeconds = Math.min(elapsedSeconds, DESIGN.OFFLINE_CAP_SECONDS);
  const { scene } = mods;
  const averageVariance = (BASE_RULES.VALUE_MIN_MULT + BASE_RULES.VALUE_MAX_MULT) / 2;
  const avgBase = scene.baseYield * averageVariance * mods.baseMult * mods.affinityMult;
  const avgComboBonus = 1 + mods.autoHitRate * 0.65 * mods.comboCap * mods.comboStep;
  const critFactor = 1 + mods.critChance * (mods.critMult - 1);
  const expectedPerAttempt = avgBase * avgComboBonus * critFactor * mods.autoHitRate;
  const cycleSeconds = scene.roundTime * DESIGN.AUTO_TIME_FACTOR + 0.55;
  if (mods.faction === 'catcher') {
    const thiefChance = clamp(
      BASE_RULES.CATCHER_THIEF_BASE + (scene.difficulty - 1) * BASE_RULES.CATCHER_THIEF_DIFF_STEP,
      0.12,
      0.72
    );
    const stipend = Math.max(1, Math.round(scene.baseYield * BASE_RULES.CATCHER_ROUND_STIPEND));
    const allowance = scene.baseYield * BASE_RULES.CATCHER_SHIFT_ALLOWANCE * 0.85;
    const catches = scene.attempts * thiefChance * mods.autoHitRate;
    const stipends = scene.attempts * (1 - thiefChance) * stipend;
    const shiftExpect = (allowance + stipends + catches * avgBase * avgComboBonus * critFactor)
      * (1 + scene.cleanBonus);
    const perSecond = shiftExpect / (scene.attempts * cycleSeconds);
    return Math.max(0, Math.floor(perSecond * cappedSeconds * DESIGN.OFFLINE_EFFICIENCY));
  }
  const netFactor = (1 + scene.cleanBonus)
    * (1 - scene.catchPenalty * (1 - mods.autoHitRate) * 1.5);
  const perSecond = (expectedPerAttempt * netFactor * mods.saleMult) / cycleSeconds;
  return Math.max(0, Math.floor(perSecond * cappedSeconds * DESIGN.OFFLINE_EFFICIENCY));
}

export function getNextUnlockInfo(state) {
  const next = getNextLockedScene(state);
  if (!next) return null;
  const current = Math.max(0, Number(state.totalEarned) || 0);
  return {
    scene: next,
    current,
    target: next.unlockAt,
    remaining: Math.max(0, next.unlockAt - current),
    progress: clamp(current / next.unlockAt, 0, 1)
  };
}
