/* 核心数值公式: 纯函数,便于测试与界面预览共用 */
import { BASE_RULES, DESIGN } from '../config/design.js';
import { ROLE_MAP, ROLES } from '../config/roles.js';
import { SCENES, SCENE_MAP } from '../config/scenes.js';
import { UPGRADE_MAP } from '../config/upgrades.js';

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

export function getUnlockedScenes(state) {
  return SCENES.filter((scene) => isSceneUnlocked(scene, state));
}

export function getNextLockedScene(state) {
  return SCENES.find((scene) => !isSceneUnlocked(scene, state)) || null;
}

export function getRole(state) {
  return ROLE_MAP[state?.roleId] || ROLES[0];
}

export function getScene(state) {
  return SCENE_MAP[state?.sceneId] || SCENES[0];
}

export function getModifiers(state) {
  const role = getRole(state);
  const scene = getScene(state);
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
      + (role.critRateBonus || 0),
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

  return {
    role,
    scene,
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
    autoHitRate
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
  const upgrade = UPGRADE_MAP[upgradeId];
  const nextLevel = Math.min(upgrade.maxLevel, level + 1);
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
        current: `拿取容差 +${level * 4}%`,
        next: `拿取容差 +${nextLevel * 4}%`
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
        current: `警戒上限 +${currentExtra}`,
        next: `警戒上限 +${nextExtra}`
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
  const netFactor = (1 + scene.cleanBonus)
    * (1 - scene.catchPenalty * (1 - mods.autoHitRate) * 1.5);
  const perSecond = (expectedPerAttempt * netFactor) / cycleSeconds;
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
