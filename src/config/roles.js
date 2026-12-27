/* 现实身份: 身份只带来生活化增益,不代表岗位或职责; 卡片描述控制在单行短句 */
const THIEF_ROLES = Object.freeze([
  Object.freeze({
    id: 'student',
    name: '错拿的学生',
    shortName: '学生',
    glyph: 'student',
    accent: '#ffb454',
    tagline: '下课取餐,拎错一份最像自己的。',
    description: '每天下课来取餐,最熟高峰人流。',
    bonusPills: ['连击加成 +40%', '宿舍楼下收益 +25%'],
    comboBonusMult: 1.4,
    affinityScene: 'university',
    affinityBonus: 0.25
  }),
  Object.freeze({
    id: 'compensate',
    name: '借偿的学生',
    shortName: '借偿',
    glyph: 'worker',
    accent: '#6fd6ff',
    tagline: '自己那份丢了,顺手拿别人的补上。',
    description: '熟悉翻找流程,下手更稳。',
    bonusPills: ['点选容差 +12%', '食堂北侧收益 +20%'],
    windowMult: 1.12,
    affinityScene: 'market',
    affinityBonus: 0.20
  }),
  Object.freeze({
    id: 'repeater',
    name: '多次偷拿的学生',
    shortName: '老手',
    glyph: 'scout',
    accent: '#8fe3b0',
    tagline: '哪会儿没人、哪格照不到都清楚。',
    description: '摸透了时段与盲区,专挑值钱的。',
    bonusPills: ['被注意上限 +1', '贵重目标率 +6%', '食堂北侧收益 +30%'],
    alertBonus: 1,
    critRateBonus: 0.06,
    affinityScene: 'market',
    affinityBonus: 0.30
  }),
  Object.freeze({
    id: 'outsider',
    name: '围墙外的闲散人员',
    shortName: '闲散人员',
    glyph: 'mask',
    accent: '#ff8fb8',
    tagline: '骑手进不来,栅栏外晃一圈就够。',
    description: '没有校园身份包袱,一次能拿多份。',
    bonusPills: ['贵重收益 +25%', '校门口收益 +30%'],
    critMultBonus: 0.25,
    affinityScene: 'luxury',
    affinityBonus: 0.30
  }),
  Object.freeze({
    id: 'fakeRider',
    name: '伪装骑手者',
    shortName: '假骑手',
    glyph: 'worker',
    accent: '#6fd6ff',
    tagline: '套上外卖服、戴上头盔混进去。',
    description: '靠装扮补齐熟悉度,专挑值钱的。',
    bonusPills: ['贵重目标率 +8%', '点选容差 +10%', '校门口收益 +25%'],
    critRateBonus: 0.08,
    windowMult: 1.10,
    affinityScene: 'luxury',
    affinityBonus: 0.25
  }),
  Object.freeze({
    id: 'hajimi',
    name: '哈基米',
    shortName: '哈基米',
    glyph: 'nightcat',
    accent: '#ffb3c7',
    tagline: '跳上货架,叼走最香的那袋就跑。',
    description: '校园流浪猫,没人按人的标准提防它。',
    bonusPills: ['被注意上限 +1', '点选容差 +10%', '宿舍楼下收益 +25%'],
    alertBonus: 1,
    windowMult: 1.10,
    affinityScene: 'university',
    affinityBonus: 0.25
  }),
  Object.freeze({
    id: 'bruce',
    name: '布鲁斯',
    shortName: '布鲁斯',
    glyph: 'scout',
    accent: '#f5c56b',
    tagline: '溜达过来嗅两下,叼起袋子就跑。',
    description: '校园流浪狗,动线自由不惹人细看。',
    bonusPills: ['被注意上限 +1', '点选容差 +10%', '校门口收益 +25%'],
    alertBonus: 1,
    windowMult: 1.10,
    affinityScene: 'luxury',
    affinityBonus: 0.25
  })
]);

const CATCHER_ROLES = Object.freeze([
  Object.freeze({
    id: 'student',
    name: '取餐学生',
    shortName: '学生',
    glyph: 'student',
    accent: '#6fd6ff',
    tagline: '等餐间隙,顺手看一眼货架。',
    description: '每天下课都来,最熟本栋常点商家。',
    bonusPills: ['连抓加成 +40%', '宿舍楼下收益 +25%'],
    comboBonusMult: 1.4,
    affinityScene: 'university',
    affinityBonus: 0.25
  }),
  Object.freeze({
    id: 'victim',
    name: '较真的丢餐学生',
    shortName: '较真同学',
    glyph: 'shield',
    accent: '#ff8fb8',
    tagline: '自己丢过一次,看见可疑就要核清。',
    description: '蹲守、拍视频、报警,容错更高。',
    bonusPills: ['失误上限 +1', '点选容差 +12%', '宿舍楼下收益 +20%'],
    alertBonus: 1,
    windowMult: 1.12,
    affinityScene: 'university',
    affinityBonus: 0.20
  }),
  Object.freeze({
    id: 'council',
    name: '学生会自律委',
    shortName: '自律委',
    glyph: 'worker',
    accent: '#8fe3b0',
    tagline: '认得同学,也认得校规。',
    description: '熟悉宿舍区与同学事务,核对更稳。',
    bonusPills: ['点选容差 +18%', '教学楼收益 +25%'],
    windowMult: 1.18,
    affinityScene: 'office',
    affinityBonus: 0.25
  }),
  Object.freeze({
    id: 'rider',
    name: '外卖骑手',
    shortName: '骑手',
    glyph: 'scout',
    accent: '#ffb454',
    tagline: '送达照片在手机里,一眼能比对。',
    description: '每单必到,丢餐自担,认得自己的餐。',
    bonusPills: ['人赃并获率 +6%', '食堂北侧收益 +30%'],
    critRateBonus: 0.06,
    affinityScene: 'market',
    affinityBonus: 0.30
  }),
  Object.freeze({
    id: 'guard',
    name: '校卫队员',
    shortName: '校卫',
    glyph: 'shield',
    accent: '#6fd6ff',
    tagline: '非本校人员,脚步眼神都不一样。',
    description: '守着门岗与监控,习惯核对姓名尾号。',
    bonusPills: ['失误上限 +1', '人赃并获收益 +25%', '校门口收益 +25%'],
    alertBonus: 1,
    critMultBonus: 0.25,
    affinityScene: 'luxury',
    affinityBonus: 0.25
  })
]);

export const ROLES_BY_FACTION = Object.freeze({
  thief: THIEF_ROLES,
  catcher: CATCHER_ROLES
});

export const ROLES = THIEF_ROLES;

export const LEGACY_ROLE_ALIASES = Object.freeze({
  thief: Object.freeze({ worker: 'fakeRider', nightcat: 'hajimi', scout: 'outsider' }),
  catcher: Object.freeze({ worker: 'rider', nightcat: 'council', scout: 'guard' })
});

export function getRoles(faction = 'thief') {
  return ROLES_BY_FACTION[faction] || THIEF_ROLES;
}

export function getRoleMap(faction = 'thief') {
  return Object.freeze(
    Object.fromEntries(getRoles(faction).map((role) => [role.id, role]))
  );
}

export const ROLE_MAP = getRoleMap('thief');
