/* 背包外卖图鉴与食用特殊属性: 售价、饱食度、基础属性与校园生活文案 */
export const PLATFORM_NAMES = Object.freeze(['美团', '饿了么', '校园送']);

export const LOOT_KINDS = Object.freeze([
  Object.freeze({
    id: 'mala',
    name: '麻辣烫',
    value: 12,
    nutrition: 18,
    attr: 'agility',
    weight: 1.0,
    note: '汤还烫手,趁热拎走'
  }),
  Object.freeze({
    id: 'huangmenji',
    name: '黄焖鸡米饭',
    value: 15,
    nutrition: 22,
    attr: 'stamina',
    weight: 0.9,
    note: '分量扎实,蹲点扛饿'
  }),
  Object.freeze({
    id: 'luosifen',
    name: '螺蛳粉',
    value: 13,
    nutrition: 16,
    attr: 'nerve',
    weight: 0.9,
    note: '味道冲,楼道里老远能闻见'
  }),
  Object.freeze({
    id: 'milktea',
    name: '奶茶',
    value: 9,
    nutrition: 10,
    attr: 'luck',
    weight: 1.2,
    note: '半糖去冰,杯壁还挂着水珠'
  }),
  Object.freeze({
    id: 'zhaji',
    name: '炸鸡套餐',
    value: 18,
    nutrition: 24,
    attr: 'agility',
    weight: 0.8,
    note: '酥皮还脆,油香往外冒'
  }),
  Object.freeze({
    id: 'roukou',
    name: '烤肉拌饭',
    value: 16,
    nutrition: 20,
    attr: 'stamina',
    weight: 0.9,
    note: '酱汁足,饭盒压得实沉'
  }),
  Object.freeze({
    id: 'baozi',
    name: '包子豆浆',
    value: 8,
    nutrition: 12,
    attr: 'nerve',
    weight: 1.1,
    note: '早餐摊的经典搭配'
  }),
  Object.freeze({
    id: 'heiniu',
    name: '和牛便当',
    value: 34,
    nutrition: 28,
    attr: 'luck',
    weight: 0.35,
    note: '礼宾代收的那份,盒子沉甸甸'
  })
]);

export const LOOT_MAP = Object.freeze(
  Object.fromEntries(LOOT_KINDS.map((kind) => [kind.id, kind]))
);

export const ATTRIBUTE_INFO = Object.freeze({
  stamina: Object.freeze({ name: '胃口', desc: '饱食度上限 +2' }),
  agility: Object.freeze({ name: '手快', desc: '按取进度 +2%' }),
  nerve: Object.freeze({ name: '镇定', desc: '每 8 点警戒上限 +1' }),
  luck: Object.freeze({ name: '顺手', desc: '售价 +2%、特殊属性概率 +0.5%' })
});

export const TRAITS = Object.freeze([
  Object.freeze({
    id: 'nightowl',
    name: '熬夜冠军',
    desc: '行动饱食度消耗 -25%'
  }),
  Object.freeze({
    id: 'steady',
    name: '手稳如老狗',
    desc: '按住取餐进度 +12%'
  }),
  Object.freeze({
    id: 'familiar',
    name: '混了个脸熟',
    desc: '转售被发现概率 -20%'
  }),
  Object.freeze({
    id: 'ironstomach',
    name: '铁胃',
    desc: '食用额外增加 8 点饱食度'
  }),
  Object.freeze({
    id: 'lucky',
    name: '今日手气好',
    desc: '遇到金色封签的概率 +4%'
  })
]);

export const TRAIT_MAP = Object.freeze(
  Object.fromEntries(TRAITS.map((trait) => [trait.id, trait]))
);

export function rollLootKind(rng = Math.random, sceneId = 'university') {
  const pool = LOOT_KINDS.filter((kind) => {
    if (sceneId === 'luxury') return true;
    if (sceneId === 'market') return kind.id !== 'heiniu';
    return kind.id !== 'heiniu';
  });
  const total = pool.reduce((sum, kind) => sum + kind.weight, 0);
  let pick = rng() * total;
  for (const kind of pool) {
    pick -= kind.weight;
    if (pick <= 0) return kind;
  }
  return pool[pool.length - 1];
}
