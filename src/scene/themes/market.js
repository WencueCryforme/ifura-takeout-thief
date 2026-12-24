/* 夜市后巷: 第一人称近景,霓虹灯笼、摊位雨棚与摊主 */
import * as THREE from 'three';
import {
  addBox,
  addCylinder,
  addDirectional,
  addGlow,
  addGroundGlow,
  addHemisphere,
  addPoint,
  glowMat,
  makeSign,
  standard
} from '../kit.js';
import {
  makeCrate,
  makeLantern,
  makeScooter,
  makeTree
} from '../props.js';
import { FP_CAMERA, makePickupShelf, makeWatcher } from '../fpProps.js';

export function buildMarket() {
  const group = new THREE.Group();
  const accent = '#ff7aa8';

  addBox(group, 14, 0.1, 10, standard('#221f29', { roughness: 0.94 }), 0, -0.05, 2.2, {
    castShadow: false
  });
  addGroundGlow(group, '#ff7aa8', 2.6, 0.3, 1.4, 0.14);
  addGroundGlow(group, '#ffb347', 2.2, -2.2, 0.3, 0.1);

  const brickMat = standard('#3c2a31', { roughness: 0.95 });
  addBox(group, 12, 5.6, 0.2, brickMat, 0, 2.8, -2.05);
  const brickLine = standard('#2a1d24', { roughness: 0.95 });
  for (let i = 0; i < 7; i += 1) {
    addBox(group, 11.6, 0.035, 0.035, brickLine, 0, 0.62 + i * 0.42, -1.94, {
      castShadow: false,
      receiveShadow: false
    });
  }
  for (let i = 0; i < 6; i += 1) {
    for (let j = 0; j < 4; j += 1) {
      addBox(group, 0.035, 0.42, 0.035, brickLine, -4.8 + i * 1.92 + (j % 2) * 0.5, 0.4 + j * 0.86, -1.94, {
        castShadow: false,
        receiveShadow: false
      });
    }
  }

  const alleySign = makeSign('夜市后巷', {
    width: 2.1,
    height: 0.46,
    bg: '#210d18',
    fg: '#ffd6e2',
    border: accent,
    glow: accent,
    glowOpacity: 0.45,
    radius: 0.2
  });
  alleySign.position.set(-1.65, 3.05, -1.9);
  group.add(alleySign);

  const shelf = makePickupShelf({
    accent,
    frame: '#4a2c33',
    board: '#e0c9a2',
    signText: '夜市外卖摊位 · 核对尾号'
  });
  group.add(shelf.group);

  const awningMatA = standard('#a83a4a', { roughness: 0.86 });
  const awningMatB = standard('#f0d19a', { roughness: 0.86 });
  for (let i = 0; i < 8; i += 1) {
    addBox(group, 0.34, 0.06, 1.5, i % 2 === 0 ? awningMatA : awningMatB, 0.35 + i * 0.34, 2.42, 0.1, {
      rx: 0.12,
      castShadow: false
    });
  }
  addBox(group, 0.07, 2.36, 0.07, standard('#3a2a2c', { roughness: 0.7 }), 2.95, 1.18, 0.7);
  addBox(group, 0.07, 2.36, 0.07, standard('#3a2a2c', { roughness: 0.7 }), 0.35, 1.18, 0.7);

  /* 摊主守在自己的小摊后面,不在外卖架跟前 */
  addBox(group, 1.18, 0.82, 0.44, standard('#4a3036', { roughness: 0.82 }), 1.84, 0.41, -0.22);
  addBox(group, 1.28, 0.07, 0.52, standard('#7a4a4f', { roughness: 0.72 }), 1.84, 0.87, -0.22);
  const stallSign = makeSign('炸串', {
    width: 0.52,
    height: 0.24,
    bg: '#2a1218',
    fg: '#ffe0b0',
    border: '#ffb347',
    glow: '#ffb347',
    glowOpacity: 0.32,
    radius: 0.1,
    shadow: false
  });
  stallSign.position.set(1.84, 0.62, 0.02);
  group.add(stallSign);

  const watcher = makeWatcher({
    skin: '#e9bf94',
    hair: '#2e2420',
    outfit: '#7a3b32',
    apron: '#e2c38a',
    accent,
    hairStyle: 'cap',
    glasses: false,
    pants: '#2a2026'
  });
  watcher.group.position.set(1.84, 0, -0.68);
  watcher.group.scale.setScalar(1.0);
  watcher.lookYaw = Math.atan2(-1.84, 0.76);
  watcher.safeYaw = 0.05;
  group.add(watcher.group);

  const lanternA = makeLantern({ color: '#ff6b57', scale: 1.05, glow: '#ff8a5b' });
  lanternA.position.set(-2.35, 2.75, -0.6);
  group.add(lanternA);
  const lanternB = makeLantern({ color: '#ff9d4d', scale: 0.85, glow: '#ffb347' });
  lanternB.position.set(2.55, 2.55, -0.9);
  group.add(lanternB);
  addGlow(group, '#ff8a5b', 1.7, -2.35, 2.75, -0.55, 0.3);
  addGlow(group, '#ffb347', 1.4, 2.55, 2.55, -0.85, 0.24);

  const stallBase = standard('#4a3036', { roughness: 0.86 });
  addBox(group, 1.25, 0.86, 0.72, stallBase, -2.35, 0.43, 0.28);
  addBox(group, 1.36, 0.07, 0.8, standard('#7a4a4f', { roughness: 0.7 }), -2.35, 0.9, 0.28);
  const leftSign = makeSign('烤冷面', {
    width: 0.98,
    height: 0.32,
    bg: '#2a1218',
    fg: '#ffd6a3',
    border: '#ff9d4d',
    glow: '#ffb347',
    glowOpacity: 0.36,
    radius: 0.14
  });
  leftSign.position.set(-2.35, 1.28, 0.66);
  group.add(leftSign);
  for (let i = 0; i < 3; i += 1) {
    addCylinder(group, 0.1, 0.08, 0.18, standard('#e6d6bd', { roughness: 0.7 }), -2.7 + i * 0.34, 1.03, 0.34, {
      segments: 12
    });
  }

  const scooter = makeScooter({ color: '#ffd166', accent: '#25202c' });
  scooter.position.set(2.55, 0, 1.25);
  scooter.rotation.y = -0.55;
  scooter.scale.setScalar(0.92);
  group.add(scooter);

  const crateA = makeCrate({ size: 0.74, color: '#6b4a32', slat: '#927048' });
  crateA.position.set(-1.35, 0, 0.98);
  crateA.rotation.y = 0.24;
  group.add(crateA);
  const crateB = makeCrate({ size: 0.62, color: '#593c2c', slat: '#82603d' });
  crateB.position.set(-1.82, 0, 0.88);
  crateB.rotation.y = -0.32;
  group.add(crateB);

  const tree = makeTree({ leaf: '#3b5f4a', leaf2: '#5c8a5f', trunk: '#4a3328', seed: 21 });
  tree.position.set(-3.3, 0, -1.1);
  tree.scale.setScalar(0.68);
  group.add(tree);

  addHemisphere(group, '#ffb88a', '#1a1016', 0.78);
  addDirectional(group, '#ffc48a', 2.05, [4.5, 9, 6.5], { bounds: 9 });
  addPoint(group, '#ff7aa8', 28, [0, 3.0, 1.9], { distance: 9 });
  addPoint(group, '#ffb347', 20, [2.5, 2.6, 0.2], { distance: 8 });
  addPoint(group, '#ff6b57', 16, [-2.4, 2.6, 0.2], { distance: 8 });
  addPoint(group, '#ffd2a0', 8, [1.84, 2.05, 0.15], { distance: 4.5 });

  const dangerLight = addPoint(group, '#ff3344', 0, [0, 2.8, 1.8], { distance: 9 });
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
