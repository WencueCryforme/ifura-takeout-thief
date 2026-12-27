/* 属性强化: 两阵营各有六项强化,共用效果机制与简短文案 */
const THIEF_UPGRADES = Object.freeze([
  Object.freeze({
    id: 'speed',
    name: '手速',
    glyph: 'speed',
    accent: '#ffb454',
    summary: '基础收益',
    description: '每级每单基础收益 +10%。',
    baseCost: 30,
    growth: 1.58,
    maxLevel: 25
  }),
  Object.freeze({
    id: 'precision',
    name: '眼力',
    glyph: 'precision',
    accent: '#ff7aa8',
    summary: '金色封签率',
    description: '每级金色封签率 +1.2%,点中封签暴击。',
    baseCost: 45,
    growth: 1.55,
    maxLevel: 20
  }),
  Object.freeze({
    id: 'footwork',
    name: '轻功',
    glyph: 'footwork',
    accent: '#6fd6ff',
    summary: '点选容差',
    description: '每级点选容差 +4%。',
    baseCost: 40,
    growth: 1.60,
    maxLevel: 15
  }),
  Object.freeze({
    id: 'combo',
    name: '连击学',
    glyph: 'combo',
    accent: '#ff8a5b',
    summary: '连击加成',
    description: '每级每层连击 +0.25%,每 4 级连击上限 +1。',
    baseCost: 55,
    growth: 1.60,
    maxLevel: 20
  }),
  Object.freeze({
    id: 'scout',
    name: '反侦察',
    glyph: 'scoutUp',
    accent: '#8fe3b0',
    summary: '被注意上限',
    description: '每 3 级被注意上限 +1。',
    baseCost: 80,
    growth: 1.80,
    maxLevel: 15
  }),
  Object.freeze({
    id: 'auto',
    name: '代班搭子',
    glyph: 'auto',
    accent: '#b39bff',
    summary: '自动代班',
    description: '解锁自动代班,升级提高命中率。',
    baseCost: 180,
    growth: 1.70,
    maxLevel: 10
  })
]);

const CATCHER_UPGRADES = Object.freeze([
  Object.freeze({
    id: 'speed',
    name: '眼力',
    glyph: 'speed',
    accent: '#6fd6ff',
    summary: '基础收益',
    description: '每级每次抓获基础收益 +10%。',
    baseCost: 30,
    growth: 1.58,
    maxLevel: 25
  }),
  Object.freeze({
    id: 'precision',
    name: '警觉',
    glyph: 'precision',
    accent: '#ff7aa8',
    summary: '贵重外卖率',
    description: '每级贵重外卖率 +1.2%,点中封签人赃并获。',
    baseCost: 45,
    growth: 1.55,
    maxLevel: 20
  }),
  Object.freeze({
    id: 'footwork',
    name: '身法',
    glyph: 'footwork',
    accent: '#6fd6ff',
    summary: '点选容差',
    description: '每级点选容差 +4%。',
    baseCost: 40,
    growth: 1.60,
    maxLevel: 15
  }),
  Object.freeze({
    id: 'combo',
    name: '连抓学',
    glyph: 'combo',
    accent: '#ff8a5b',
    summary: '连抓加成',
    description: '每级每层连抓 +0.25%,每 4 级连抓上限 +1。',
    baseCost: 55,
    growth: 1.60,
    maxLevel: 20
  }),
  Object.freeze({
    id: 'scout',
    name: '心态',
    glyph: 'scoutUp',
    accent: '#8fe3b0',
    summary: '失误上限',
    description: '每 3 级失误上限 +1。',
    baseCost: 80,
    growth: 1.80,
    maxLevel: 15
  }),
  Object.freeze({
    id: 'auto',
    name: '搭档',
    glyph: 'auto',
    accent: '#b39bff',
    summary: '自动核对',
    description: '解锁自动搭档,升级提高命中率。',
    baseCost: 180,
    growth: 1.70,
    maxLevel: 10
  })
]);

export const UPGRADES_BY_FACTION = Object.freeze({
  thief: THIEF_UPGRADES,
  catcher: CATCHER_UPGRADES
});

export const UPGRADES = THIEF_UPGRADES;

export function getUpgrades(faction = 'thief') {
  return UPGRADES_BY_FACTION[faction] || THIEF_UPGRADES;
}

export function getUpgradeMap(faction = 'thief') {
  return Object.freeze(
    Object.fromEntries(getUpgrades(faction).map((upgrade) => [upgrade.id, upgrade]))
  );
}

export const UPGRADE_MAP = getUpgradeMap('thief');
