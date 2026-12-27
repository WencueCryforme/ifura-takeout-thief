/* 校门口围墙栅栏: 白天近景,铁艺栅栏、砖柱、外卖车与墙边临时架 */
import * as THREE from 'three';
import {
  addBox,
  addCylinder,
  addDirectional,
  addGlow,
  addHemisphere,
  addPoint,
  addSphere,
  glowMat,
  makeSign,
  standard
} from '../kit.js';
import { makeBollard, makeScooter, makeTrashBin, makeTree } from '../props.js';
import { FP_CAMERA, makePickupShelf, makeWatcher } from '../fpProps.js';

export function buildLuxury() {
  const group = new THREE.Group();
  const accent = '#d9a13b';

  addBox(group, 14, 0.1, 10, standard('#d5d6d0', { roughness: 0.94 }), 0, -0.05, 2.2, {
    castShadow: false
  });

  const wallMat = standard('#e6dfd2', { roughness: 0.9 });
  addBox(group, 12, 3.4, 0.22, wallMat, 0, 1.7, -2.05);
  const pillarMat = standard('#cbc3b3', { roughness: 0.88 });
  for (const x of [-4.2, -2.1, 0, 2.1, 4.2]) {
    addCylinder(group, 0.24, 0.26, 3.8, pillarMat, x, 1.9, -1.9, { segments: 14 });
  }
  const railMat = standard('#8e9698', { roughness: 0.55, metalness: 0.4 });
  for (const x of [-3.6, -3.1, -2.6, -1.6, -1.1, -0.6, 0.6, 1.1, 1.6, 2.6, 3.1, 3.6]) {
    addCylinder(group, 0.022, 0.022, 1.5, railMat, x, 1.05, -1.82, { segments: 8 });
  }
  for (const y of [0.55, 1.15, 1.75]) {
    addBox(group, 11.4, 0.04, 0.04, railMat, 0, y, -1.82);
  }

  const gateSign = makeSign('校门口 · 外卖暂存区', {
    width: 2.7,
    height: 0.46,
    bg: '#ffffff',
    fg: '#4a463c',
    border: '#d9a13b',
    glow: '#e0a13c',
    glowOpacity: 0.05,
    radius: 0.18
  });
  gateSign.position.set(0.15, 3.18, -1.9);
  group.add(gateSign);

  const shelf = makePickupShelf({
    accent,
    frame: '#9a9c94',
    board: '#eee9dc',
    signText: '校门口临时架 · 自取'
  });
  group.add(shelf.group);

  /* 校门墙角与临时公告栏 */
  addBox(group, 1.7, 0.9, 0.4, standard('#cfc6b5', { roughness: 0.9 }), 1.72, 0.45, -1.42);
  addBox(group, 1.8, 0.07, 0.46, standard('#e6dfd2', { roughness: 0.8 }), 1.72, 0.93, -1.42);
  const notice = makeSign('骑手不进校 · 请自行核对取餐', {
    width: 0.86,
    height: 0.26,
    bg: '#ffffff',
    fg: '#4a463c',
    border: '#d9a13b',
    glow: '#e0a13c',
    glowOpacity: 0.04,
    radius: 0.08,
    shadow: false
  });
  notice.position.set(1.72, 1.24, -1.82);
  group.add(notice);

  const watcher = makeWatcher({
    skin: '#f1cdb0',
    hair: '#20202c',
    outfit: '#6b8f7a',
    apron: '#f2ede2',
    accent,
    hairStyle: 'cap',
    glasses: false,
    pants: '#4b5362'
  });
  watcher.group.position.set(1.72, 0, -1.72);
  watcher.group.scale.setScalar(1.02);
  watcher.lookYaw = Math.atan2(-1.72, 1.8);
  watcher.safeYaw = -0.14;
  group.add(watcher.group);

  const bollardA = makeBollard({ color: '#d9a13b', pole: '#8e9698', height: 0.82 });
  bollardA.position.set(-2.05, 0, 0.92);
  group.add(bollardA);
  const bollardB = makeBollard({ color: '#d9a13b', pole: '#8e9698', height: 0.82 });
  bollardB.position.set(-2.75, 0, 0.86);
  group.add(bollardB);

  const scooter = makeScooter({ color: '#e0a13c', accent: '#8e8474' });
  scooter.position.set(2.65, 0, 0.95);
  scooter.rotation.y = -0.45;
  scooter.scale.setScalar(0.9);
  group.add(scooter);

  const potMat = standard('#c4bcae', { roughness: 0.7 });
  const leafMat = standard('#4d8a72', { roughness: 0.9, flatShading: true });
  const leafMat2 = standard('#68a58a', { roughness: 0.9, flatShading: true });
  for (const [px, pz, s] of [[2.55, 0.75, 1], [2.15, 1.1, 0.75]]) {
    addCylinder(group, 0.28 * s, 0.36 * s, 0.5 * s, potMat, px, 0.25 * s, pz, { segments: 18 });
    addSphere(group, 0.36 * s, leafMat, px, 0.74 * s, pz, { ws: 7, hs: 5, sy: 1.25 });
    addSphere(group, 0.27 * s, leafMat2, px - 0.16 * s, 0.66 * s, pz + 0.1 * s, {
      ws: 7,
      hs: 5,
      sy: 1.05
    });
  }

  /* 门柱顶灯、墙外树冠与门边分类垃圾桶 */
  const lampMat = glowMat('#ffe9bf');
  const capMat = standard('#6e6a60', { roughness: 0.55, metalness: 0.35 });
  for (const x of [-4.2, -2.1, 0, 2.1, 4.2]) {
    addCylinder(group, 0.085, 0.105, 0.2, lampMat, x, 4.0, -1.9, { segments: 12, castShadow: false });
    addCylinder(group, 0.135, 0.135, 0.045, capMat, x, 4.12, -1.9, { segments: 14 });
    addCylinder(group, 0.15, 0.15, 0.05, capMat, x, 3.82, -1.9, { segments: 14 });
    addGlow(group, '#ffe3a3', 1.15, x, 4.0, -1.82, 0.34);
  }
  const wallTree = makeTree({ leaf: '#4f8a66', leaf2: '#6ba27d', trunk: '#5a4032', seed: 17 });
  wallTree.position.set(2.95, 0, -4.1);
  wallTree.scale.setScalar(1.45);
  group.add(wallTree);
  const bin = makeTrashBin({ body: '#c6c2b6', lid: '#6b8f7a', accent: '#d9a13b' });
  bin.position.set(-1.72, 0, -0.82);
  bin.rotation.y = 0.3;
  group.add(bin);

  addHemisphere(group, '#ffffff', '#c6c3b9', 1.08);
  addDirectional(group, '#fff6e2', 2.15, [4, 9.5, 6.5], { bounds: 9 });
  addPoint(group, '#fff0d4', 6, [0, 3.0, 1.9], { distance: 9 });

  const dangerLight = addPoint(group, '#ff4050', 0, [0, 2.8, 1.8], { distance: 9 });
  dangerLight.visible = false;

  return {
    id: 'luxury',
    group,
    shelf,
    watcher,
    cameras: { main: FP_CAMERA },
    hitTargets: shelf.slots.flatMap((slot) => [slot.hit, slot.sealHit]),
    dangerLights: [dangerLight],
    alarmLights: [],
    updaters: []
  };
}
