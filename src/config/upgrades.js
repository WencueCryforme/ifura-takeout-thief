/* 属性强化: 两阵营各有六项强化,共用效果机制与不同文案 */
const THIEF_UPGRADES = Object.freeze([
  Object.freeze({
    id: 'speed',
    name: '手速',
    glyph: 'speed',
    accent: '#ffb454',
    summary: '基础收益',
    description: '每级使每单基础收益 +10%。',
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
    description: '每级使目标袋出现金色封签的概率 +1.2%,点中封签即可暴击。',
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
    description: '每级使点中袋子的判定容差与封签判定范围 +4%,顺手拿走更从容。',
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
    description: '每级使每层连击加成 +0.25%,每 4 级连击上限 +1。',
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
    description: '每 3 级使被注意上限 +1,能多扛一次动静。',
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
    description: '解锁后自动挑动静合适的袋子下手并在拿不动前撤离,升级提高代班命中率。',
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
    summary: '基础绩效',
    description: '每级使每次抓获基础绩效 +10%。',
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
    description: '每级使目标袋出现带封签贵重外卖的概率 +1.2%,点中封签核对可人赃并获。',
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
    description: '每级使点中袋子的判定容差与封签判定范围 +4%,核对更从容。',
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
    description: '每级使每层连抓加成 +0.25%,每 4 级连抓上限 +1。',
    baseCost: 55,
    growth: 1.60,
    maxLevel: 20
  }),
  Object.freeze({
    id: 'scout',
    name: '心态',
    glyph: 'scoutUp',
    accent: '#8fe3b0',
    summary: '失职上限',
    description: '每 3 级使失职上限 +1,能多扛一次放走。',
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
    description: '解锁后搭档自动观察线索并核对偷手,失职接近上限时自动交班,升级提高搭档命中率。',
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
