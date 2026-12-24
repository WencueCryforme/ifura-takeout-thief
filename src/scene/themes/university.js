/* 大学宿舍楼下: 第一人称近景,无人看管的外卖暂存点、值班台与箱边夜猫 */
import * as THREE from 'three';
import {
  addBox,
  addCylinder,
  addDirectional,
  addGlow,
  addHemisphere,
  addPoint,
  makeSign,
  standard
} from '../kit.js';
import {
  makeBicycle,
  makeCat,
  makeCrate,
  makeStreetLamp,
  makeTree,
  makeVendingMachine
} from '../props.js';
import { FP_CAMERA, makePickupShelf, makeWatcher } from '../fpProps.js';

export function buildUniversity() {
  const group = new THREE.Group();
  const accent = '#ffb454';

  addBox(group, 14, 0.1, 10, standard('#2f3547', { roughness: 0.95 }), 0, -0.05, 2.2, {
    castShadow: false
  });

  addBox(group, 8.4, 6.4, 2.2, standard('#343b55', { roughness: 0.86 }), 0.3, 3.2, -2.95);
  const windowMat = standard('#ffd58a', {
    roughness: 0.6,
    emissive: '#ffc06b',
    emissiveIntensity: 0.34
  });
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 6; col += 1) {
      addBox(group, 0.72, 0.56, 0.05, windowMat, -2.1 + col * 1.16, 1.35 + row * 1.32, -1.83, {
        castShadow: false,
        receiveShadow: false
      });
    }
  }
  const dormSign = makeSign('三号宿舍楼', {
    width: 2.5,
    height: 0.5,
    bg: '#121829',
    fg: '#ffe0a3',
    border: '#ffb454',
    glow: '#ffb454',
    glowOpacity: 0.4,
    radius: 0.2
  });
  dormSign.position.set(-1.7, 4.3, -1.7);
  group.add(dormSign);

  const railMat = standard('#9a9bb3', { roughness: 0.45, metalness: 0.45 });
  for (const y of [1.35, 2.25]) {
    addBox(group, 1.05, 0.09, 0.46, standard('#262d44', { roughness: 0.82 }), -3.15, y, -1.78);
    addBox(group, 1.05, 0.05, 0.05, railMat, -3.15, y + 0.4, -1.56);
    for (const dx of [-0.45, 0, 0.45]) {
      addBox(group, 0.028, 0.4, 0.028, railMat, -3.15 + dx, y + 0.2, -1.56, { castShadow: false });
    }
  }

  const storeSign = makeSign('校园超市', {
    width: 1.45,
    height: 0.4,
    bg: '#2e1811',
    fg: '#ffe0a3',
    border: '#ff9f5b',
    glow: '#ff9f5b',
    glowOpacity: 0.45
  });
  storeSign.position.set(2.95, 2.72, -1.82);
  group.add(storeSign);
  const vending = makeVendingMachine({ body: '#2f4e72', accent: '#ffcf6e', title: '24H 自助' });
  vending.position.set(2.95, 0, -1.35);
  vending.rotation.y = -0.24;
  group.add(vending);
  addGlow(group, '#ffb454', 2.0, 2.95, 1.6, -1.15, 0.16);

  const shelf = makePickupShelf({
    accent,
    frame: '#2d3549',
    board: '#c2b9a8',
    signText: '外卖暂存点 · 核对尾号'
  });
  group.add(shelf.group);

  /* 宿管值班台退在右侧,不贴着货架,也不挡着取餐口 */
  const deskMat = standard('#3a3346', { roughness: 0.6, metalness: 0.2 });
  addBox(group, 1.15, 0.86, 0.46, deskMat, 1.84, 0.43, -0.26);
  addBox(group, 1.24, 0.07, 0.52, standard('#d9c7a7', { roughness: 0.55 }), 1.84, 0.9, -0.26);
  const deskSign = makeSign('宿管值班', {
    width: 0.62,
    height: 0.22,
    bg: '#1a1622',
    fg: '#ffe3ad',
    border: accent,
    glow: accent,
    glowOpacity: 0.3,
    radius: 0.1,
    shadow: false
  });
  deskSign.position.set(1.84, 0.64, -0.02);
  group.add(deskSign);
  addCylinder(group, 0.045, 0.055, 0.22, standard('#e07a5f', { roughness: 0.5 }), 1.42, 1.03, -0.3, {
    segments: 12
  });

  const watcher = makeWatcher({
    skin: '#f0c8a4',
    hair: '#3a2f3e',
    outfit: '#6a4a7c',
    apron: '#e7d7c2',
    accent,
    hairStyle: 'bun',
    glasses: true,
    pants: '#2a2a3e'
  });
  watcher.group.position.set(1.84, 0, -0.76);
  watcher.group.scale.setScalar(1.0);
  watcher.lookYaw = Math.atan2(-1.84, 0.84);
  watcher.safeYaw = 0.06;
  group.add(watcher.group);

  const tree = makeTree({ leaf: '#2b6350', leaf2: '#3f8464', seed: 8 });
  tree.position.set(-3.25, 0, -1.35);
  tree.scale.setScalar(0.78);
  group.add(tree);

  const lamp = makeStreetLamp({ color: '#ffd288', height: 3.3, arm: 1 });
  lamp.position.set(-2.72, 0, 0.15);
  lamp.rotation.y = -0.5;
  group.add(lamp);

  /* 纸箱放在货架左前方,夜猫蹲在箱顶,清楚看得见 */
  const crate = makeCrate({ size: 0.72, color: '#6b4a32', slat: '#927048' });
  crate.position.set(-1.22, 0, 0.58);
  crate.rotation.y = 0.24;
  group.add(crate);
  const crate2 = makeCrate({ size: 0.58, color: '#5b3f2e', slat: '#85613f' });
  crate2.position.set(-1.9, 0, 0.42);
  crate2.rotation.y = -0.2;
  group.add(crate2);

  const cat = makeCat();
  cat.position.set(-1.15, 0.62, 0.54);
  cat.rotation.y = 0.16;
  cat.scale.setScalar(0.56);
  cat.userData.calmLook = 0.2;
  cat.userData.alertLook = 0.95;
  group.add(cat);

  const bike = makeBicycle({ color: '#6fd6ff' });
  bike.position.set(-3.0, 0, 1.0);
  bike.rotation.y = 0.34;
  group.add(bike);

  addHemisphere(group, '#8b96d8', '#2b1d24', 0.62);
  addDirectional(group, '#ffd7ae', 1.5, [4.5, 9, 6.5], { bounds: 9 });
  addPoint(group, '#ffb65e', 14, [0, 3.1, 1.9], { distance: 9 });
  addPoint(group, '#ff9d4d', 9, [2.4, 2.7, 0.3], { distance: 8 });
  addPoint(group, '#ffc36b', 7, [-2.3, 3.1, 0.6], { distance: 8 });
  addPoint(group, '#ffe0ad', 4.5, [-1.0, 1.9, 1.35], { distance: 5 });
  addPoint(group, '#ffd2a0', 4, [1.84, 2.0, 0.2], { distance: 4.5 });

  const dangerLight = addPoint(group, '#ff4050', 0, [0, 2.8, 1.8], { distance: 9 });
  dangerLight.visible = false;

  return {
    id: 'university',
    group,
    shelf,
    watcher,
    cat,
    cameras: { main: FP_CAMERA },
    hitTargets: shelf.slots.flatMap((slot) => [slot.hit, slot.sealHit]),
    dangerLights: [dangerLight],
    alarmLights: [],
    updaters: []
  };
}
