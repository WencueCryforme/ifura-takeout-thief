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
    blurb: '下课铃一响,外卖全堆在宿舍楼下的开放式货架上,包装看着都差不多。看人流、看谁在留意货架,点一下袋子顺手拿走,拿完就撤。',
    tip: '适合熟悉人群掩护与见好就收,不显眼的小件更稳。',
    metaLine: '人群掩护 · 显眼度 1~3 · 拿满 8 袋自动撤离'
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
    blurb: '课间十分钟,教学楼拐角的取餐台挤满人,自驾车与外卖混在一起。单份收益更高,大袋、汤水和贵重外卖也更显眼。',
    tip: '趁课间人流混进去,算好显眼度,给撤离留一手。',
    metaLine: '被注意上限 8 · 收益更高 · 贵重目标更常见'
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
    blurb: '饭点一到,食堂北侧的临时架前全是找餐的人,喊名字的、翻袋的挤成一团。收益高,现场乱,也更难藏。',
    tip: '饭点人挤人时最好混,贵重目标也更常见。',
    metaLine: '人群掩护 · 高收益 · 贵重目标更常见'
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
    blurb: '骑手进不了校,外卖挂在围墙栅栏和校门口临时架上,来往的人一眼就能看见谁伸手。单份价值最高,也最惹眼。',
    tip: '校外人员与猫狗都爱在这一带转,被注意快满就得收手。',
    metaLine: '人群掩护 · 单份价值最高 · 容错极低'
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
    blurb: '下课取餐的人围在货架前,有人对着手机订单翻找,有人空手东张西望。等对方真把外卖拿起来再上前核对,认错人或放跑都记一次失误。',
    tip: '看清行为线索再核对,拿不准就先收手。',
    metaLine: '行为线索 · 失误上限 3 · 连抓越多收益越高'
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
    blurb: '课间十分钟,教学楼拐角的取餐台人挤人,顺手拿走的人混在取餐人群里。看清行为线索再拦,贵重外卖人赃并获更值钱。',
    tip: '认得同学、认得订单,才分得清谁是错拿谁是顺手牵羊。',
    metaLine: '行为线索 · 失误上限 3 · 贵重目标更常见'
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
    blurb: '饭点食堂北侧最挤,喊名字、翻袋子的人挤成一团,可疑动作也混在取餐潮里;只容两次失误,见好就收。',
    tip: '饭点人杂,看准拿起外卖那一刻再核对。',
    metaLine: '行为线索 · 失误上限 2 · 贵重目标更常见'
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
    blurb: '骑手进不了校,外卖挂在围墙栅栏和校门口,校外人员与校内同学混在一起,可疑行为更隐蔽,认错人的代价也更高。',
    tip: '非本校人员、一次拿多份,都是要看清的线索。',
    metaLine: '行为线索 · 失误上限 2 · 连抓加成更高'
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
