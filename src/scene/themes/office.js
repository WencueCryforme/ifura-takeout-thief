/* 教学楼连廊取餐点: 白天校园近景,连廊窗格、公告栏与课间学生 */
import * as THREE from 'three';
import {
  addBox,
  addDirectional,
  addHemisphere,
  addPoint,
  addSphere,
  makeSign,
  standard
} from '../kit.js';
import {
  makeAframe,
  makeBicycle,
  makeCrate,
  makeNoticeBoard,
  makeTrashBin,
  makeVendingMachine
} from '../props.js';
import { FP_CAMERA, makePickupShelf, makeWatcher } from '../fpProps.js';

export function buildOffice() {
  const group = new THREE.Group();
  const accent = '#4f9ac4';

  addBox(group, 14, 0.1, 10, standard('#dadcd8', { roughness: 0.88 }), 0, -0.05, 2.2, {
    castShadow: false
  });

  const glassMat = standard('#c3d9e6', { roughness: 0.25, metalness: 0.15 });
  const frameMat = standard('#b8b5ab', { roughness: 0.65, metalness: 0.2 });
  addBox(group, 12, 5.4, 0.16, glassMat, 0, 2.7, -2.0);
  for (const x of [-3.6, -2.2, -0.8, 0.8, 2.2, 3.6]) {
    addBox(group, 0.07, 5.2, 0.08, frameMat, x, 2.7, -1.9);
  }
  addBox(group, 11.96, 0.08, 0.1, frameMat, 0, 2.45, -1.9);
  for (const x of [-4.2, -2.9, -1.6]) {
    addBox(group, 1.1, 1.9, 0.05, standard('#dae4e9', { roughness: 0.9 }), x, 3.55, -1.9, {
      castShadow: false,
      receiveShadow: false
    });
  }

  const officeSign = makeSign('第三教学楼 · 连廊取餐', {
    width: 2.55,
    height: 0.46,
    bg: '#ffffff',
    fg: '#2f4252',
    border: '#8dbad4',
    glow: '#9fc6d8',
    glowOpacity: 0.04,
    radius: 0.18
  });
  officeSign.position.set(0.2, 2.9, -1.8);
  group.add(officeSign);

  const shelf = makePickupShelf({
    accent,
    frame: '#9aa7ad',
    board: '#f0ece2',
    signText: '连廊取餐点 · 自取'
  });
  group.add(shelf.group);

  /* 连廊长椅与课程公告栏 */
  addBox(group, 1.25, 0.12, 0.42, standard('#c29b6e', { roughness: 0.8 }), 1.82, 0.45, -0.22);
  addBox(group, 0.1, 0.45, 0.1, standard('#8b8f8c', { roughness: 0.6 }), 1.32, 0.22, -0.22);
  addBox(group, 0.1, 0.45, 0.1, standard('#8b8f8c', { roughness: 0.6 }), 2.32, 0.22, -0.22);
  const boardSign = makeSign('课间取餐 · 请核对订单', {
    width: 0.6,
    height: 0.26,
    bg: '#ffffff',
    fg: '#3d4452',
    border: '#9db6c4',
    glow: '#9fc6d8',
    glowOpacity: 0.04,
    radius: 0.08,
    shadow: false
  });
  boardSign.position.set(1.82, 0.78, -0.32);
  group.add(boardSign);

  const watcher = makeWatcher({
    skin: '#f3cfb1',
    hair: '#2a2333',
    outfit: '#6d8fad',
    apron: '#f2ede2',
    accent,
    hairStyle: 'ponytail',
    glasses: false,
    pants: '#4b5362'
  });
  watcher.group.position.set(1.82, 0, -0.68);
  watcher.group.scale.setScalar(1.0);
  watcher.lookYaw = Math.atan2(-1.82, 0.76);
  watcher.safeYaw = 0.1;
  group.add(watcher.group);

  const vending = makeVendingMachine({ body: '#dfe8ec', accent: '#6fb2d1', title: '饮品售卖' });
  vending.position.set(-2.85, 0, 0.42);
  vending.rotation.y = 0.34;
  group.add(vending);

  const planterMat = standard('#c4bcae', { roughness: 0.85 });
  const leafMat = standard('#4d8a72', { roughness: 0.92, flatShading: true });
  const leafMat2 = standard('#68a58a', { roughness: 0.92, flatShading: true });
  for (const [px, pz, scale] of [[2.35, 0.85, 1], [2.85, 0.35, 0.8]]) {
    addBox(group, 0.62 * scale, 0.52 * scale, 0.62 * scale, planterMat, px, 0.26 * scale, pz);
    addSphere(group, 0.34 * scale, leafMat, px, 0.75 * scale, pz, { ws: 7, hs: 5, sy: 1.3 });
    addSphere(group, 0.27 * scale, leafMat2, px - 0.18 * scale, 0.66 * scale, pz + 0.16 * scale, {
      ws: 7,
      hs: 5,
      sy: 1.05
    });
  }

  const crate = makeCrate({ size: 0.68, color: '#b98d5f', slat: '#d3ab79' });
  crate.position.set(-1.6, 0, 0.68);
  crate.rotation.y = 0.24;
  group.add(crate);
  const crateB = makeCrate({ size: 0.56, color: '#ab8057', slat: '#c9a072' });
  crateB.position.set(-1.26, 0, 0.96);
  crateB.rotation.y = -0.3;
  group.add(crateB);

  const notice = makeAframe({
    lines: ['外卖请放指定货架', '取餐时请核对姓名'],
    width: 0.6,
    height: 0.8,
    bg: '#ffffff',
    fg: '#3d4452',
    border: '#9db6c4'
  });
  notice.position.set(2.72, 0, 0.5);
  notice.rotation.y = -0.42;
  notice.scale.setScalar(0.8);
  group.add(notice);

  const bike = makeBicycle({ color: '#78b7d9' });
  bike.position.set(-3.15, 0, 1.35);
  bike.rotation.y = -0.22;
  group.add(bike);

  /* 连廊墙面公告栏与角落分类垃圾桶 */
  const board = makeNoticeBoard({ frame: '#98a5ab', board: '#f1ede2', trim: '#4f9ac4', accent: '#d98a5b', seed: 7 });
  board.position.set(2.92, 0, -1.32);
  board.rotation.y = -0.42;
  group.add(board);
  const bin = makeTrashBin({ body: '#c2c8c6', lid: '#4f9ac4', accent: '#d98a5b' });
  bin.position.set(-1.58, 0, -0.78);
  bin.rotation.y = 0.34;
  group.add(bin);

  addHemisphere(group, '#ffffff', '#c3c8c5', 1.05);
  addDirectional(group, '#fff8ea', 2.15, [4, 9.5, 6.5], { bounds: 9 });
  addPoint(group, '#fff2dc', 6, [0, 3.2, 1.9], { distance: 9 });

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
