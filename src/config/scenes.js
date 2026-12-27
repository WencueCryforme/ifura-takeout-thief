/* 校园取餐点: 两阵营共用同一批现实地点,各有独立数值与视角文案 */
const THIEF_SCENES = Object.freeze([
  Object.freeze({
    id: 'university',
    name: '宿舍楼下开放式货架',
    shortName: '宿舍楼下',
    glyph: 'university',
    tag: '新手友好',
    difficulty: 1,
    accent: '#ffb454',
    accent2: '#ff8a5b',
    themeClass: 'theme-university',
    baseYield: 10,
    critRate: 0.10,
    critMult: 2.0,
    alertLimit: 8,
    roundTime: 3.2,
    attempts: 8,
    catchPenalty: 0,
    cleanBonus: 0.10,
    unlockAt: 0,
    blurb: '宿舍楼下货架堆着下课高峰的外卖,取餐潮一起就是最好的掩护。',
    tip: '人流高峰多,不显眼的小件最稳。',
    metaLine: '人群高峰多 · 显眼 1~3'
  }),
  Object.freeze({
    id: 'office',
    name: '教学楼连廊取餐点',
    shortName: '教学楼连廊',
    glyph: 'office',
    tag: '收益更高',
    difficulty: 2,
    accent: '#6fd6ff',
    accent2: '#6b8cff',
    themeClass: 'theme-office',
    baseYield: 16,
    critRate: 0.14,
    critMult: 2.1,
    alertLimit: 8,
    roundTime: 2.85,
    attempts: 8,
    catchPenalty: 0,
    cleanBonus: 0.12,
    unlockAt: 600,
    blurb: '课间十分钟,连廊取餐台挤满师生,路过的人总爱多看两眼。',
    tip: '课间人多但留意勤,撤离留一手。',
    metaLine: '留意更勤 · 收益更高'
  }),
  Object.freeze({
    id: 'market',
    name: '食堂北侧临时架',
    shortName: '食堂北侧',
    glyph: 'market',
    tag: '高收益 · 高动静',
    difficulty: 3,
    accent: '#ff7aa8',
    accent2: '#ffb347',
    themeClass: 'theme-market',
    baseYield: 24,
    critRate: 0.18,
    critMult: 2.25,
    alertLimit: 7,
    roundTime: 2.55,
    attempts: 8,
    catchPenalty: 0,
    cleanBonus: 0.15,
    unlockAt: 3200,
    blurb: '饭点北侧临时架前全是找餐的人,喊名字的、翻袋的挤成一团。',
    tip: '饭点人多也乱,动静事件更频繁。',
    metaLine: '动静更频繁 · 显眼 7 满'
  }),
  Object.freeze({
    id: 'luxury',
    name: '校门口围墙栅栏',
    shortName: '校门口',
    glyph: 'luxury',
    tag: '刀尖舔蜜',
    difficulty: 4,
    accent: '#f5c56b',
    accent2: '#ffe6ad',
    themeClass: 'theme-luxury',
    baseYield: 34,
    critRate: 0.22,
    critMult: 2.6,
    alertLimit: 6,
    roundTime: 2.35,
    attempts: 8,
    catchPenalty: 0,
    cleanBonus: 0.18,
    unlockAt: 12800,
    blurb: '骑手进不了校,外卖挂在栅栏边,来往的人一眼就能看见谁伸手。',
    tip: '校门开阔撤得慢,拿一袋就该犹豫。',
    metaLine: '留意最紧 · 单份最值钱'
  })
]);

const CATCHER_SCENES = Object.freeze([
  Object.freeze({
    id: 'university',
    name: '宿舍楼下开放式货架',
    shortName: '宿舍楼下',
    glyph: 'university',
    tag: '新手友好',
    difficulty: 1,
    accent: '#ffb454',
    accent2: '#ff8a5b',
    themeClass: 'theme-university',
    baseYield: 10,
    critRate: 0.10,
    critMult: 2.0,
    alertLimit: 3,
    roundTime: 3.2,
    attempts: 8,
    catchPenalty: 0,
    cleanBonus: 0.10,
    unlockAt: 0,
    blurb: '下课取餐的人围在货架前,有人对订单,有人空手东张西望。',
    tip: '看清线索再核对,拿不准就收手。',
    metaLine: '线索简单 · 失误上限 3'
  }),
  Object.freeze({
    id: 'office',
    name: '教学楼连廊取餐点',
    shortName: '教学楼连廊',
    glyph: 'office',
    tag: '节奏加快',
    difficulty: 2,
    accent: '#6fd6ff',
    accent2: '#6b8cff',
    themeClass: 'theme-office',
    baseYield: 16,
    critRate: 0.14,
    critMult: 2.1,
    alertLimit: 3,
    roundTime: 2.85,
    attempts: 8,
    catchPenalty: 0,
    cleanBonus: 0.12,
    unlockAt: 600,
    blurb: '课间连廊人挤人,顺手拿走的人混在取餐师生里。',
    tip: '课间留意更勤,看清再拦。',
    metaLine: '留意更勤 · 收益更高'
  }),
  Object.freeze({
    id: 'market',
    name: '食堂北侧临时架',
    shortName: '食堂北侧',
    glyph: 'market',
    tag: '高收益 · 高失误',
    difficulty: 3,
    accent: '#ff7aa8',
    accent2: '#ffb347',
    themeClass: 'theme-market',
    baseYield: 24,
    critRate: 0.18,
    critMult: 2.25,
    alertLimit: 2,
    roundTime: 2.55,
    attempts: 8,
    catchPenalty: 0,
    cleanBonus: 0.15,
    unlockAt: 3200,
    blurb: '饭点北侧最挤,喊名字、翻袋子的人挤成一团,可疑动作混在人群里。',
    tip: '动静更频繁,只容两次失误。',
    metaLine: '动静更频繁 · 失误上限 2'
  }),
  Object.freeze({
    id: 'luxury',
    name: '校门口围墙栅栏',
    shortName: '校门口',
    glyph: 'luxury',
    tag: '高收益 · 高风险',
    difficulty: 4,
    accent: '#f5c56b',
    accent2: '#ffe6ad',
    themeClass: 'theme-luxury',
    baseYield: 34,
    critRate: 0.22,
    critMult: 2.6,
    alertLimit: 2,
    roundTime: 2.35,
    attempts: 8,
    catchPenalty: 0,
    cleanBonus: 0.18,
    unlockAt: 12800,
    blurb: '外卖挂在栅栏和校门口,校外人员与校内同学混在一起,认错代价更高。',
    tip: '留意最紧,两个失误就收手。',
    metaLine: '留意最紧 · 失误上限 2'
  })
]);

export const SCENES_BY_FACTION = Object.freeze({
  thief: THIEF_SCENES,
  catcher: CATCHER_SCENES
});

export const SCENES = THIEF_SCENES;

export function getScenes(faction = 'thief') {
  return SCENES_BY_FACTION[faction] || THIEF_SCENES;
}

export function getSceneMap(faction = 'thief') {
  return Object.freeze(
    Object.fromEntries(getScenes(faction).map((scene) => [scene.id, scene]))
  );
}

export const SCENE_MAP = getSceneMap('thief');
