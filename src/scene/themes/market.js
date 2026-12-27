/* 食堂北侧临时架: 白天饭点近景,食堂窗口、遮阳棚与取餐人群 */
import * as THREE from 'three';
import {
  addBox,
  addCylinder,
  addDirectional,
  addHemisphere,
  addPoint,
  makeSign,
  standard
} from '../kit.js';
import {
  makeCrate,
  makeNoticeBoard,
  makeScooter,
  makeTrashBin,
  makeTree
} from '../props.js';
import { FP_CAMERA, makePickupShelf, makeWatcher } from '../fpProps.js';

export function buildMarket() {
  const group = new THREE.Group();
  const accent = '#d97b5a';

  addBox(group, 14, 0.1, 10, standard('#d7d2c7', { roughness: 0.95 }), 0, -0.05, 2.2, {
    castShadow: false
  });

  const brickMat = standard('#e6ddd0', { roughness: 0.92 });
  addBox(group, 12, 5.6, 0.2, brickMat, 0, 2.8, -2.05);
  const brickLine = standard('#cdc3b3', { roughness: 0.95 });
  for (let i = 0; i < 7; i += 1) {
    addBox(group, 11.6, 0.035, 0.035, brickLine, 0, 0.62 + i * 0.42, -1.94, {
      castShadow: false,
      receiveShadow: false
    });
  }
  for (let i = 0; i < 6; i += 1) {
    for (let j = 0; j < 4; j += 1) {
      addBox(group, 0.035, 0.42, 0.035, brickLine, -4.8 + i * 1.92 + (j % 2) * 0.5, 0.4 + j * 0.86, -1.934, {
        castShadow: false,
        receiveShadow: false
      });
    }
  }

  const canteenSign = makeSign('第一食堂 · 北侧取餐', {
    width: 2.2,
    height: 0.46,
    bg: '#ffffff',
    fg: '#5c4434',
    border: '#d98a5b',
    glow: '#e0a13c',
    glowOpacity: 0.05,
    radius: 0.2
  });
  canteenSign.position.set(-1.65, 3.05, -1.9);
  group.add(canteenSign);

  const shelf = makePickupShelf({
    accent,
    frame: '#b98d6a',
    board: '#f0e6d2',
    signText: '食堂北侧临时架 · 自取'
  });
  group.add(shelf.group);

  const awningMatA = standard('#c96b5a', { roughness: 0.9 });
  const awningMatB = standard('#f4eee0', { roughness: 0.9 });
  for (let i = 0; i < 8; i += 1) {
    addBox(group, 0.34, 0.06, 1.5, i % 2 === 0 ? awningMatA : awningMatB, 0.35 + i * 0.34, 2.42, 0.1, {
      rx: 0.12,
      castShadow: false
    });
  }
  addBox(group, 0.07, 2.36, 0.07, standard('#a9967e', { roughness: 0.8 }), 3.4, 1.18, 0.7);
  addBox(group, 0.07, 2.36, 0.07, standard('#a9967e', { roughness: 0.8 }), -3.4, 1.18, 0.7);

  /* 食堂取餐窗口与餐盘回收台 */
  addBox(group, 1.18, 0.82, 0.44, standard('#c9bca8', { roughness: 0.85 }), 1.84, 0.41, -0.22);
  addBox(group, 1.24, 0.07, 0.52, standard('#e6e0d4', { roughness: 0.7 }), 1.86, 0.87, -0.22);
  const stallSign = makeSign('取餐窗口 2', {
    width: 0.66,
    height: 0.24,
    bg: '#ffffff',
    fg: '#5c4434',
    border: '#d98a5b',
    glow: '#e0a13c',
    glowOpacity: 0.04,
    radius: 0.1,
    shadow: false
  });
  stallSign.position.set(1.84, 0.62, 0.02);
  group.add(stallSign);

  const watcher = makeWatcher({
    skin: '#e9bf94',
    hair: '#2e2420',
    outfit: '#6b8f7a',
    apron: '#f2ede2',
    accent,
    hairStyle: 'cap',
    glasses: false,
    pants: '#4b5362'
  });
  watcher.group.position.set(1.84, 0, -0.68);
  watcher.group.scale.setScalar(1.0);
  watcher.lookYaw = Math.atan2(-1.84, 0.76);
  watcher.safeYaw = 0.05;
  group.add(watcher.group);

  const trayRack = standard('#b5b0a4', { roughness: 0.6, metalness: 0.25 });
  addBox(group, 1.25, 0.86, 0.72, standard('#d4c8b4', { roughness: 0.86 }), -2.35, 0.43, 0.28);
  addBox(group, 1.36, 0.07, 0.8, standard('#ece5d6', { roughness: 0.75 }), -2.35, 0.9, 0.28);
  for (const y of [0.36, 0.62]) {
    addBox(group, 1.0, 0.04, 0.5, trayRack, -2.35, y, 0.28);
  }
  const leftSign = makeSign('餐盘回收', {
    width: 0.98,
    height: 0.32,
    bg: '#ffffff',
    fg: '#5c4434',
    border: '#d98a5b',
    glow: '#e0a13c',
    glowOpacity: 0.04,
    radius: 0.14
  });
  leftSign.position.set(-2.35, 1.28, 0.66);
  group.add(leftSign);

  const scooter = makeScooter({ color: '#e0a13c', accent: '#8e8474' });
  scooter.position.set(2.55, 0, 1.25);
  scooter.rotation.y = -0.55;
  scooter.scale.setScalar(0.92);
  group.add(scooter);

  const crateA = makeCrate({ size: 0.74, color: '#b98d5f', slat: '#d3ab79' });
  crateA.position.set(-1.35, 0, 0.98);
  crateA.rotation.y = 0.24;
  group.add(crateA);
  const crateB = makeCrate({ size: 0.62, color: '#ab8057', slat: '#c9a072' });
  crateB.position.set(-1.82, 0, 0.88);
  crateB.rotation.y = -0.32;
  group.add(crateB);

  const tree = makeTree({ leaf: '#538760', leaf2: '#6ea477', trunk: '#6e4e38', seed: 21 });
  tree.position.set(-3.55, 0, 0.4);
  tree.scale.setScalar(0.68);
  group.add(tree);

  /* 遮阳棚下吊挂三块档口菜单牌与墙角公告栏、垃圾桶 */
  const menuColors = ['#d98a5b', '#c96b5a', '#6b8f7a'];
  const menuBack = standard('#2d2422', { roughness: 0.82 });
  const rodMat = standard('#4a3a30', { roughness: 0.7 });
  menuColors.forEach((color, index) => {
    const mx = 0.5 + index * 0.52;
    const my = 2.74;
    const mz = 0.55;
    addCylinder(group, 0.01, 0.01, 0.56, rodMat, mx - 0.12, 2.58, mz, { segments: 6, castShadow: false });
    addCylinder(group, 0.01, 0.01, 0.56, rodMat, mx + 0.12, 2.58, mz, { segments: 6, castShadow: false });
    addBox(group, 0.42, 0.3, 0.035, menuBack, mx, my, mz);
    addBox(group, 0.34, 0.2, 0.012, standard(color, { roughness: 0.86 }), mx, my + 0.01, mz + 0.024);
    addBox(group, 0.2, 0.03, 0.01, standard('#fff3dd', { roughness: 0.86 }), mx - 0.03, my + 0.03, mz + 0.034, {
      castShadow: false
    });
    addBox(group, 0.26, 0.02, 0.01, standard('#fff3dd', { roughness: 0.86 }), mx, my - 0.03, mz + 0.034, {
      castShadow: false
    });
  });
  const noticeBoard = makeNoticeBoard({ frame: '#9a8f7c', board: '#f2ead8', trim: '#d97b5a', accent: '#6b8f7a', seed: 11 });
  noticeBoard.position.set(-2.45, 0, -0.95);
  noticeBoard.rotation.y = 0.42;
  group.add(noticeBoard);
  const bin = makeTrashBin({ body: '#c4c2b8', lid: '#6b8f7a', accent: '#d97b5a' });
  bin.position.set(1.38, 0, -1.35);
  bin.rotation.y = -0.32;
  group.add(bin);

  addHemisphere(group, '#ffffff', '#c9c2b4', 1.08);
  addDirectional(group, '#fff6e2', 2.15, [4.5, 9, 6.5], { bounds: 9 });
  addPoint(group, '#fff0d4', 6, [0, 3.0, 1.9], { distance: 9 });

  const dangerLight = addPoint(group, '#ff4050', 0, [0, 2.8, 1.8], { distance: 9 });
  dangerLight.visible = false;

  return {
    id: 'market',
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
