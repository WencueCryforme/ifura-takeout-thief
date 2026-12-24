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
    alertLimit: 3,
    roundTime: 3.2,
    attempts: 8,
    catchPenalty: 0.20,
    cleanBonus: 0.10,
    unlockAt: 0,
    blurb: '宿管阿姨在值班台刷手机,外卖堆在门口暂存架上没人看。先搜再动手,拿完记得撤。',
    tip: '适合熟悉搜-打-撤与按住取餐,先把节奏摸顺。',
    metaLine: '8 次机会 · 视线从容 · 失手 3 次才会被逮'
  }),
  Object.freeze({
    id: 'office',
    name: '写字楼外卖架',
    shortName: '写字楼',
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
    catchPenalty: 0.20,
    cleanBonus: 0.12,
    unlockAt: 600,
    blurb: '加班的灯还亮着,前台在工位后忙自己的,外卖摆在一楼暂存架。单价更高,视线更勤。',
    tip: '打工人主场: 搜清值守节奏再下手。',
    metaLine: '8 次机会 · 视线偏快 · 封签更常见'
  }),
  Object.freeze({
    id: 'market',
    name: '夜市后巷',
    shortName: '夜市',
    glyph: 'market',
    tag: '高收益 · 高警戒',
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
    catchPenalty: 0.22,
    cleanBonus: 0.15,
    unlockAt: 3200,
    blurb: '烟火气最浓,摊主在摊位后招呼客人,外卖暂存点人来人往。手要快,两次失手就得撤。',
    tip: '夜猫子的主场,金色封签更常见。',
    metaLine: '8 次机会 · 视线紧凑 · 只容 2 次失手'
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
    alertLimit: 2,
    roundTime: 2.35,
    attempts: 8,
    catchPenalty: 0.25,
    cleanBonus: 0.18,
    unlockAt: 12800,
    blurb: '一份和牛外卖抵得上别人半晚的收获。礼宾在台后盯着电梯,外卖暂时放在门厅暂存架。',
    tip: '退役侦察兵的主场,容错就是收益。',
    metaLine: '8 次机会 · 视线飞快 · 容错极低'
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
    catchPenalty: 0.20,
    cleanBonus: 0.10,
    unlockAt: 0,
    blurb: '替宿管阿姨守一会儿暂存架,贼影会在货架前探头探脑,看准哪只袋子有动静再出手。',
    tip: '适合熟悉抓手节奏与抓现行,先看清贼影的三态。',
    metaLine: '8 次值守 · 贼影从容 · 失职 3 次才会被投诉'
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
    catchPenalty: 0.20,
    cleanBonus: 0.12,
    unlockAt: 600,
    blurb: '替前台盯一会儿一楼外卖架,下班的人脚步匆匆,贼影下手更快,出手要更准。',
    tip: '前台小姐姐的主场: 抓准贼影伸手的时机。',
    metaLine: '8 次值守 · 贼影偏快 · 贵重外卖更常见'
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
    catchPenalty: 0.22,
    cleanBonus: 0.15,
    unlockAt: 3200,
    blurb: '烟火气最浓,人多手杂,贼影混在人群里下手又快又隐蔽。只容 2 次失职就得交班。',
    tip: '夜市摊主的主场,贵重外卖更常见。',
    metaLine: '8 次值守 · 贼影紧凑 · 只容 2 次失职'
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
    catchPenalty: 0.25,
    cleanBonus: 0.18,
    unlockAt: 12800,
    blurb: '值守云顶豪宅门厅,一份和牛便当抵得上别人半晚的收获,贼影胆大心细,伸手极快。',
    tip: '值班礼宾的主场,容错就是绩效。',
    metaLine: '8 次值守 · 贼影飞快 · 容错极低'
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
