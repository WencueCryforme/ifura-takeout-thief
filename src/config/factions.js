/* 双阵营定义: 抓手默认,偷手可选,两阵营互为对手并由算法接管 */
export const FACTIONS = Object.freeze({
  catcher: Object.freeze({
    id: 'catcher',
    name: '抓手',
    shortName: '抓手',
    glyph: 'shield',
    accent: '#6fd6ff',
    accent2: '#6b8cff',
    tagline: '守住这排外卖,看清行为再核对',
    opponentName: 'AI 偷手'
  }),
  thief: Object.freeze({
    id: 'thief',
    name: '偷手',
    shortName: '偷手',
    glyph: 'mask',
    accent: '#ffb454',
    accent2: '#ff8a5b',
    tagline: '看准人流与显眼度,把外卖顺手带走',
    opponentName: 'AI 抓手'
  })
});

export const FACTION_LIST = Object.freeze([FACTIONS.catcher, FACTIONS.thief]);
export const DEFAULT_FACTION = 'catcher';

export function normalizeFaction(value) {
  return value === 'thief' ? 'thief' : DEFAULT_FACTION;
}

export function getFaction(value) {
  return FACTIONS[normalizeFaction(value)];
}

export function oppositeFaction(value) {
  return normalizeFaction(value) === 'thief' ? 'catcher' : 'thief';
}
