/* 四处处点的三维搭建器索引 */
import { buildUniversity } from './university.js';
import { buildOffice } from './office.js';
import { buildMarket } from './market.js';
import { buildLuxury } from './luxury.js';

export const THEME_BUILDERS = Object.freeze({
  university: buildUniversity,
  office: buildOffice,
  market: buildMarket,
  luxury: buildLuxury
});
