/* 情景点位: 偷手与抓手各有一套数值与文案,共用同一批三维主题 */
const THIEF_SCENES = Object.freeze([
  Object.freeze({
    id: 'university',
    name: '大学宿舍楼下',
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
    blurb: '宿管阿姨在值班台刷手机,外卖堆在门口暂存架上。看人流、值守和每袋的显眼度;点一下袋子顺手拿走,拿完就撤。',
    tip: '适合熟悉人群掩护与见好就收,不显眼的小件更稳。',
    metaLine: '人群掩护 · 显眼度 1~3 · 拿满 8 袋自动撤离'
  }),
  Object.freeze({
    id: 'office',
    name: '写字楼外卖架',
    shortName: '写字楼',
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
    blurb: '加班的灯还亮着,前台在忙自己的,外卖摆在一楼暂存架。单份收益更高,大袋、汤水和贵重外卖也更显眼。',
    tip: '打工人主场: 算好人群和显眼度,给撤离留一手。',
    metaLine: '动静上限 8 · 收益更高 · 封签更常见'
  }),
  Object.freeze({
    id: 'market',
    name: '夜市后巷',
    shortName: '夜市',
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
    blurb: '烟火气最浓,摊主在摊位后招呼客人,外卖暂存点人来人往。收益高,现场更乱,也更难藏。',
    tip: '夜市摊主的主场,贵重目标更常见。',
    metaLine: '人群掩护 · 高收益 · 贵重目标更常见'
  }),
  Object.freeze({
    id: 'luxury',
    name: '云顶豪宅门厅',
    shortName: '云顶豪宅',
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
    blurb: '一份和牛外卖抵得上别人半晚的收获。礼宾就在台后,门厅安静,一点显眼动作都容易被记住。',
    tip: '退役侦察兵的主场,被注意快满就得收手。',
    metaLine: '人群掩护 · 单份价值最高 · 容错极低'
  })
]);

const CATCHER_SCENES = Object.freeze([
  Object.freeze({
    id: 'university',
    name: '大学宿舍楼下值守点',
    shortName: '宿舍值守',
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
    blurb: '替宿管阿姨盯一会儿暂存架,看行为线索:看手机订单还是空手、东张西望;等对方拿起外卖再上前核对,误拦或放走都算失职。',
    tip: '适合熟悉行为观察与核对,拿不准就及时交班。',
    metaLine: '行为线索 · 失职上限 3 · 连抓越多绩效越高'
  }),
  Object.freeze({
    id: 'office',
    name: '写字楼外卖架值守点',
    shortName: '写字楼值守',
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
    blurb: '替前台盯一会儿一楼外卖架,下班人群混进贼影,看清行为线索再拦,贵重外卖人赃并获更值钱。',
    tip: '前台小姐姐的主场: 看清行为再拦。',
    metaLine: '行为线索 · 失职上限 3 · 贵重目标更常见'
  }),
  Object.freeze({
    id: 'market',
    name: '夜市后巷值守点',
    shortName: '夜市值守',
    glyph: 'market',
    tag: '高绩效 · 高失职',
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
    blurb: '烟火气最浓,人多手杂,人多手杂,可疑行为混在取餐潮里;只容 2 次失职,见好就收。',
    tip: '夜市摊主的主场,贵重目标更常见。',
    metaLine: '行为线索 · 失职上限 2 · 贵重目标更常见'
  }),
  Object.freeze({
    id: 'luxury',
    name: '云顶豪宅门厅值守点',
    shortName: '云顶值守',
    glyph: 'luxury',
    tag: '高绩效 · 高风险',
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
    blurb: '值守云顶豪宅门厅,一份和牛便当抵得上别人半晚的收获,可疑行为更隐蔽,误拦代价更高。',
    tip: '值班礼宾的主场,容错就是绩效。',
    metaLine: '行为线索 · 失职上限 2 · 连抓加成更高'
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
