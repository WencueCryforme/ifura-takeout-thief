/* 属性强化: 花金币把收益、暴击、容错与自动化逐级抬高 */
export const UPGRADES = Object.freeze([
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
    description: '每级使目标袋出现金色封签的概率 +1.2%,按住封签位置取餐可暴击。',
    baseCost: 45,
    growth: 1.55,
    maxLevel: 20
  }),
  Object.freeze({
    id: 'footwork',
    name: '轻功',
    glyph: 'footwork',
    accent: '#6fd6ff',
    summary: '拿取容差',
    description: '每级使按中袋子的判定容差与封签判定范围 +4%,取餐更从容。',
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
    summary: '警戒上限',
    description: '每 3 级使警戒上限 +1,能多扛一次失手。',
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
    description: '解锁后自动按搜-打-撤节奏取餐带回背包,升级提高代班命中率。',
    baseCost: 180,
    growth: 1.70,
    maxLevel: 10
  })
]);

export const UPGRADE_MAP = Object.freeze(
  Object.fromEntries(UPGRADES.map((upgrade) => [upgrade.id, upgrade]))
);
