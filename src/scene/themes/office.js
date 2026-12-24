/* 写字楼外卖架: 第一人称近景,冷蓝夜景、玻璃门厅、前台与电梯 */
import * as THREE from 'three';
import {
  addBox,
  addDirectional,
  addGlow,
  addHemisphere,
  addPoint,
  addSphere,
  glowMat,
  makeSign,
  standard
} from '../kit.js';
import {
  makeAframe,
  makeBicycle,
  makeCrate,
  makeVendingMachine
} from '../props.js';
import { FP_CAMERA, makePickupShelf, makeWatcher } from '../fpProps.js';

export function buildOffice() {
  const group = new THREE.Group();
  const accent = '#6fd6ff';

  addBox(group, 14, 0.1, 10, standard('#1c2334', { roughness: 0.62, metalness: 0.18 }), 0, -0.05, 2.2, {
    castShadow: false
  });
  addBox(group, 14, 0.02, 0.34, glowMat('#3d7ea6'), 0, 0.006, 1.45, { castShadow: false, receiveShadow: false });

  const glassMat = standard('#22344f', { roughness: 0.22, metalness: 0.5 });
  const frameMat = standard('#3d4a64', { roughness: 0.4, metalness: 0.55 });
  addBox(group, 12, 5.4, 0.16, glassMat, 0, 2.7, -2.0);
  for (const x of [-3.6, -2.2, -0.8, 0.8, 2.2, 3.6]) {
    addBox(group, 0.07, 5.2, 0.08, frameMat, x, 2.7, -1.9);
  }
  addBox(group, 12, 0.08, 0.1, frameMat, 0, 2.45, -1.9);
  for (const x of [-4.2, -2.9, -1.6]) {
    addBox(group, 1.1, 1.9, 0.05, glowMat('#15324d'), x, 3.55, -1.9, {
      castShadow: false,
      receiveShadow: false
    });
  }

  const elevatorMat = standard('#5d6b85', { roughness: 0.28, metalness: 0.65 });
  addBox(group, 1.5, 2.5, 0.24, standard('#2b3448', { roughness: 0.5, metalness: 0.4 }), -2.65, 1.25, -1.78);
  addBox(group, 0.66, 2.1, 0.08, elevatorMat, -2.98, 1.08, -1.64);
  addBox(group, 0.66, 2.1, 0.08, elevatorMat, -2.3, 1.08, -1.64);
  addBox(group, 0.9, 0.16, 0.05, glowMat(accent), -2.65, 2.42, -1.62, { castShadow: false });
  addBox(group, 0.16, 0.32, 0.05, standard('#1a2233', { roughness: 0.5 }), -1.78, 1.25, -1.62);

  const officeSign = makeSign('云杉写字楼 · 外卖架', {
    width: 2.55,
    height: 0.46,
    bg: '#0b1422',
    fg: '#d9f4ff',
    border: accent,
    glow: accent,
    glowOpacity: 0.42,
    radius: 0.18
  });
  officeSign.position.set(0.2, 2.9, -1.86);
  group.add(officeSign);

  const shelf = makePickupShelf({
    accent,
    frame: '#39465e',
    board: '#cfd8e2',
    signText: '写字楼外卖架 · 核对尾号'
  });
  group.add(shelf.group);

  /* 前台在自己的工位上,与外卖架隔开一段距离 */
  addBox(group, 1.25, 0.9, 0.46, standard('#2c374b', { roughness: 0.5, metalness: 0.25 }), 1.82, 0.45, -0.22);
  addBox(group, 1.34, 0.07, 0.54, standard('#b9c6d8', { roughness: 0.45, metalness: 0.2 }), 1.82, 0.94, -0.22);
  const deskSign = makeSign('前台', {
    width: 0.44,
    height: 0.2,
    bg: '#0c1626',
    fg: '#d9f4ff',
    border: accent,
    glow: accent,
    glowOpacity: 0.3,
    radius: 0.1,
    shadow: false
  });
  deskSign.position.set(1.82, 0.68, 0.02);
  group.add(deskSign);

  const watcher = makeWatcher({
    skin: '#f3cfb1',
    hair: '#2a2333',
    outfit: '#2f5f86',
    apron: '#eef3fa',
    accent,
    hairStyle: 'ponytail',
    glasses: false,
    pants: '#1c2434'
  });
  watcher.group.position.set(1.82, 0, -0.68);
  watcher.group.scale.setScalar(1.0);
  watcher.lookYaw = Math.atan2(-1.82, 0.76);
  watcher.safeYaw = 0.1;
  group.add(watcher.group);

  const vending = makeVendingMachine({ body: '#2a3b56', accent: '#6fd6ff', title: '饮品售卖' });
  vending.position.set(-2.85, 0, 0.42);
  vending.rotation.y = 0.34;
  group.add(vending);
  addGlow(group, '#6fd6ff', 2.0, -2.6, 1.7, 0.4, 0.16);

  const planterMat = standard('#2c3648', { roughness: 0.7 });
  const leafMat = standard('#2f6c74', { roughness: 0.92, flatShading: true });
  const leafMat2 = standard('#3f8b8d', { roughness: 0.92, flatShading: true });
  for (const [px, pz, scale] of [[2.35, 0.85, 1], [2.85, 0.35, 0.8]]) {
    addBox(group, 0.62 * scale, 0.52 * scale, 0.62 * scale, planterMat, px, 0.26 * scale, pz);
    addSphere(group, 0.34 * scale, leafMat, px, 0.75 * scale, pz, { ws: 7, hs: 5, sy: 1.3 });
    addSphere(group, 0.27 * scale, leafMat2, px - 0.18 * scale, 0.66 * scale, pz + 0.16 * scale, {
      ws: 7,
      hs: 5,
      sy: 1.05
    });
  }

  const crate = makeCrate({ size: 0.68, color: '#3f4a5f', slat: '#63708b' });
  crate.position.set(-1.6, 0, 0.68);
  crate.rotation.y = 0.24;
  group.add(crate);
  const crateB = makeCrate({ size: 0.56, color: '#354055', slat: '#586782' });
  crateB.position.set(-1.26, 0, 0.96);
  crateB.rotation.y = -0.3;
  group.add(crateB);

  const notice = makeAframe({
    lines: ['外卖请放指定货架', '取餐先核对手机尾号'],
    width: 0.6,
    height: 0.8,
    bg: '#e8eef7',
    fg: '#23324a',
    border: '#6fd6ff'
  });
  notice.position.set(2.72, 0, 0.5);
  notice.rotation.y = -0.42;
  notice.scale.setScalar(0.8);
  group.add(notice);

  const bike = makeBicycle({ color: '#6fd6ff' });
  bike.position.set(-3.15, 0, 1.35);
  bike.rotation.y = -0.22;
  group.add(bike);

  addSphere(group, 0.06, glowMat('#9fe8ff'), 2.15, 3.45, -1.84, { castShadow: false });
  addGlow(group, '#6fd6ff', 0.7, 2.15, 3.45, -1.84, 0.42);

  addHemisphere(group, '#9fc6ff', '#101726', 0.86);
  addDirectional(group, '#dbeaff', 2.05, [4, 9.5, 6.5], { bounds: 9 });
  addPoint(group, '#8fe1ff', 30, [0, 3.2, 1.9], { distance: 9 });
  addPoint(group, '#6fd6ff', 22, [-2.3, 2.7, 0.6], { distance: 8 });
  addPoint(group, '#ffd28a', 14, [1.82, 2.0, 0.05], { distance: 5 });

  const dangerLight = addPoint(group, '#ff4050', 0, [0, 2.8, 1.8], { distance: 9 });
  dangerLight.visible = false;

  return {
    id: 'office',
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
