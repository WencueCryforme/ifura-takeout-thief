/* 现实身份: 身份只带来生活化增益,不代表岗位或职责 */
const THIEF_ROLES = Object.freeze([
  Object.freeze({
    id: 'student',
    name: '错拿的学生',
    shortName: '学生',
    glyph: 'student',
    accent: '#ffb454',
    tagline: '下课铃一响,拎起最像自己那份就走。',
    description: '每天下课来取餐,最熟人流高峰与货架位置,高峰里连着顺手越拿越顺。',
    bonusPills: ['连击每层加成 +40%', '宿舍楼下收益 +25%'],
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
    tagline: '自己的那份找不着了,顺手拿走别人的补上。',
    description: '给自己找好了说辞,翻找时手更稳,食堂北侧饭点最挤时最好下手。',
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
    tagline: '哪会儿没人、哪一格照不到,心里都有数。',
    description: '摸清了避峰时段与货架盲区,更沉得住气,也更认得值钱的那份。',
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
    tagline: '骑手进不来,校门栅栏外晃一圈就够。',
    description: '没有校园身份的包袱,常在校门围墙边蹲守,顺走多份也不慌。',
    bonusPills: ['贵重目标收益 +25%', '校门口收益 +30%'],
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
    tagline: '套上外卖服、戴上头盔,混进取餐人群。',
    description: '靠装扮补齐对货架与动线的熟悉度,专挑显眼又值钱的那份。',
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
    tagline: '喵一声跳上货架,叼走最香的那袋就跑。',
    description: '校园里的流浪猫,爬上货架叼走餐袋,没人会按人的标准提防它。',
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
    tagline: '溜达过来嗅两下,叼起餐袋撒腿就跑。',
    description: '校园里的流浪狗,动线自由,顺着校门栅栏叼走外卖也不惹人细看。',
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
    tagline: '等人取餐的间隙,顺手看一眼货架。',
    description: '每天下课都来,最熟本栋常点商家与餐盒样式,越看越准。',
    bonusPills: ['连抓每层加成 +40%', '宿舍楼下收益 +25%'],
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
    tagline: '自己丢过一次,再看见可疑的就一定要核清楚。',
    description: '被偷后自己买餐蹲守、拍视频、报警,认错人的容忍度更高,也更沉得住气。',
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
    tagline: '认得同学,也认得校规,核对时有底气。',
    description: '参与宿舍区秩序与同学事务,能蹲守、能核查约谈,看行为线索更稳。',
    bonusPills: ['点选容差 +18%', '教学楼连廊收益 +25%'],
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
    tagline: '送达照片还在手机里,谁的餐谁没拿一眼能比对。',
    description: '每单必到取餐点,丢餐要自担餐损,对送达照片与取餐时段最敏感。',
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
    tagline: '非本校人员来取餐,脚步和眼神都不太一样。',
    description: '巡逻与监控覆盖取餐区,习惯核对姓名、手机号尾号与菜品,校门口最有分量。',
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
