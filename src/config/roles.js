/* 预设身份: 每个阵营各有四种身份,拥有主加成与主场点位 */
const THIEF_ROLES = Object.freeze([
  Object.freeze({
    id: 'student',
    name: '饿急眼的大学生',
    shortName: '大学生',
    glyph: 'student',
    accent: '#ffb454',
    tagline: '下课铃一响,胃比脚步先到。',
    description: '连击越长越赚,适合手稳、追求连中的玩家。',
    bonusPills: ['连击每层加成 +40%', '大学宿舍楼下收益 +25%'],
    comboBonusMult: 1.4,
    affinityScene: 'university',
    affinityBonus: 0.25
  }),
  Object.freeze({
    id: 'worker',
    name: '带薪摸鱼打工人',
    shortName: '打工人',
    glyph: 'worker',
    accent: '#6fd6ff',
    tagline: '开会是假动作,等外卖才是正事。',
    description: '暴击更值钱,回自己楼下拿外卖还能多赚一笔。',
    bonusPills: ['暴击收益 +25%', '写字楼外卖架收益 +35%'],
    critMultBonus: 0.25,
    affinityScene: 'office',
    affinityBonus: 0.35
  }),
  Object.freeze({
    id: 'nightcat',
    name: '夜行猫系青年',
    shortName: '夜猫子',
    glyph: 'nightcat',
    accent: '#ff8fb8',
    tagline: '昼伏夜出,越晚越精神。',
    description: '天生更容易遇到带金色封签的外卖,夜市烟火是主场。',
    bonusPills: ['金色封签率 +6%', '夜市后巷收益 +30%'],
    critRateBonus: 0.06,
    affinityScene: 'market',
    affinityBonus: 0.30
  }),
  Object.freeze({
    id: 'scout',
    name: '退役侦察兵',
    shortName: '侦察兵',
    glyph: 'scout',
    accent: '#8fe3b0',
    tagline: '曾经盯梢千里,如今盯紧一份麻辣烫。',
    description: '容错最高,拿取容差更宽,还能多扛一次失手。',
    bonusPills: ['警戒上限 +1', '拿取容差 +18%', '云顶豪宅门厅收益 +25%'],
    alertBonus: 1,
    windowMult: 1.18,
    affinityScene: 'luxury',
    affinityBonus: 0.25
  })
]);

const CATCHER_ROLES = Object.freeze([
  Object.freeze({
    id: 'student',
    name: '宿管阿姨',
    shortName: '宿管',
    glyph: 'student',
    accent: '#6fd6ff',
    tagline: '谁家外卖少一份,她比谁都清楚。',
    description: '抓现行更从容,在宿舍楼下值守时绩效更高。',
    bonusPills: ['抓现行容差 +18%', '宿舍楼下值守绩效 +25%'],
    windowMult: 1.18,
    affinityScene: 'university',
    affinityBonus: 0.25
  }),
  Object.freeze({
    id: 'worker',
    name: '前台小姐姐',
    shortName: '前台',
    glyph: 'worker',
    accent: '#6fd6ff',
    tagline: '抬头就能看见货架,谁伸手都躲不过。',
    description: '人赃并获更值钱,在自己楼里值守绩效更高。',
    bonusPills: ['人赃并获收益 +25%', '写字楼值守绩效 +35%'],
    critMultBonus: 0.25,
    affinityScene: 'office',
    affinityBonus: 0.35
  }),
  Object.freeze({
    id: 'nightcat',
    name: '夜市摊主',
    shortName: '摊主',
    glyph: 'nightcat',
    accent: '#ff8fb8',
    tagline: '一边翻烤串,一边盯着自家摊位。',
    description: '更容易遇到贵重外卖,夜市后巷是主场。',
    bonusPills: ['贵重外卖率 +6%', '夜市后巷值守绩效 +30%'],
    critRateBonus: 0.06,
    affinityScene: 'market',
    affinityBonus: 0.30
  }),
  Object.freeze({
    id: 'scout',
    name: '值班礼宾',
    shortName: '礼宾',
    glyph: 'scout',
    accent: '#8fe3b0',
    tagline: '站姿笔挺,余光却一直落在门厅。',
    description: '容错最高,失职上限更多,还能多扛一次放走。',
    bonusPills: ['失职上限 +1', '抓现行容差 +10%', '云顶豪宅值守绩效 +25%'],
    alertBonus: 1,
    windowMult: 1.1,
    affinityScene: 'luxury',
    affinityBonus: 0.25
  })
]);

export const ROLES_BY_FACTION = Object.freeze({
  thief: THIEF_ROLES,
  catcher: CATCHER_ROLES
});

export const ROLES = THIEF_ROLES;

export function getRoles(faction = 'thief') {
  return ROLES_BY_FACTION[faction] || THIEF_ROLES;
}

export function getRoleMap(faction = 'thief') {
  return Object.freeze(
    Object.fromEntries(getRoles(faction).map((role) => [role.id, role]))
  );
}

export const ROLE_MAP = getRoleMap('thief');
