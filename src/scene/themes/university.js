/* 宿舍楼下开放式货架: 白天校园近景,宿舍楼、公告栏与箱顶流浪猫 */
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
  makeTrashBin,
  makeTree,
  makeVendingMachine
} from '../props.js';
import { FP_CAMERA, makePickupShelf, makeWatcher } from '../fpProps.js';

export function buildUniversity() {
  const group = new THREE.Group();
  const accent = '#e0a13c';

  addBox(group, 14, 0.1, 10, standard('#d8d4c9', { roughness: 0.95 }), 0, -0.05, 2.2, {
    castShadow: false
  });

  addBox(group, 8.4, 6.4, 2.2, standard('#e8e0d1', { roughness: 0.9 }), 0.3, 3.2, -2.95);
  const windowMat = standard('#a8c6d9', { roughness: 0.35, metalness: 0.15 });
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
    bg: '#ffffff',
    fg: '#2f3a4a',
    border: '#d9a441',
    glow: '#e0a13c',
    glowOpacity: 0.06,
    radius: 0.2
  });
  dormSign.position.set(-1.7, 4.3, -1.7);
  group.add(dormSign);

  const railMat = standard('#b8b6ae', { roughness: 0.55, metalness: 0.35 });
  for (const y of [1.35, 2.25]) {
    addBox(group, 1.05, 0.09, 0.46, standard('#cbc4b6', { roughness: 0.85 }), -3.15, y, -1.78);
    addBox(group, 1.05, 0.05, 0.05, railMat, -3.15, y + 0.4, -1.56);
    for (const dx of [-0.45, 0, 0.45]) {
      addBox(group, 0.028, 0.4, 0.028, railMat, -3.15 + dx, y + 0.2, -1.56, { castShadow: false });
    }
  }

  const storeSign = makeSign('校园超市', {
    width: 1.45,
    height: 0.4,
    bg: '#ffffff',
    fg: '#5b4230',
    border: '#d98a5b',
    glow: '#e0a13c',
    glowOpacity: 0.05
  });
  storeSign.position.set(2.95, 2.72, -1.82);
  group.add(storeSign);
  const vending = makeVendingMachine({ body: '#dfe8ec', accent: '#e0a13c', title: '自助饮品' });
  vending.position.set(2.95, 0, -1.35);
  vending.rotation.y = -0.24;
  group.add(vending);

  const shelf = makePickupShelf({
    accent,
    frame: '#b4aea1',
    board: '#ece5d5',
    signText: '外卖暂存点 · 自取'
  });
  group.add(shelf.group);

  /* 楼下长椅与公告栏,旁边是顺路取餐的同学 */
  addBox(group, 1.15, 0.12, 0.42, standard('#c3986b', { roughness: 0.8 }), 1.84, 0.45, -0.26);
  addBox(group, 0.1, 0.45, 0.1, standard('#8b8f8c', { roughness: 0.6 }), 1.38, 0.22, -0.26);
  addBox(group, 0.1, 0.45, 0.1, standard('#8b8f8c', { roughness: 0.6 }), 2.3, 0.22, -0.26);
  const notice = makeSign('宿舍群公告 · 取餐请核对姓名', {
    width: 0.86,
    height: 0.3,
    bg: '#ffffff',
    fg: '#3d4452',
    border: '#d0c7b4',
    glow: '#e0a13c',
    glowOpacity: 0.04,
    radius: 0.08,
    shadow: false
  });
  notice.position.set(1.84, 0.78, -0.35);
  group.add(notice);

  const watcher = makeWatcher({
    skin: '#f0c8a4',
    hair: '#3a2f3e',
    outfit: '#5c86ad',
    apron: '#f2ede2',
    accent,
    hairStyle: 'bun',
    glasses: true,
    pants: '#4b5362'
  });
  watcher.group.position.set(1.84, 0, -0.76);
  watcher.group.scale.setScalar(1.0);
  watcher.lookYaw = Math.atan2(-1.84, 0.84);
  watcher.safeYaw = 0.06;
  group.add(watcher.group);

  const tree = makeTree({ leaf: '#4d8b62', leaf2: '#69a67a', seed: 8 });
  tree.position.set(-3.25, 0, -1.35);
  tree.scale.setScalar(0.78);
  group.add(tree);

  crateAndCat(group);
  const bike = makeBicycle({ color: '#78b7d9' });
  bike.position.set(-3.0, 0, 1.0);
  bike.rotation.y = 0.34;
  group.add(bike);

  /* 宿舍楼外墙空调机位、落水管与墙角分类垃圾桶 */
  const acBodyMat = standard('#e4e2dc', { roughness: 0.62, metalness: 0.12 });
  const acDarkMat = standard('#6f7680', { roughness: 0.55, metalness: 0.3 });
  for (const [ax, ay] of [[-2.3, 0.84], [2.32, 0.84], [-2.3, 2.14], [2.32, 2.14], [-2.3, 3.46]]) {
    addBox(group, 0.56, 0.36, 0.24, acBodyMat, ax, ay, -1.74);
    addBox(group, 0.5, 0.04, 0.29, acDarkMat, ax, ay - 0.19, -1.775);
    for (let i = 0; i < 3; i += 1) {
      addBox(group, 0.36, 0.022, 0.02, acDarkMat, ax, ay + 0.1 - i * 0.1, -1.615, { castShadow: false });
    }
  }
  const pipeMat = standard('#cfd2cf', { roughness: 0.5, metalness: 0.25 });
  addCylinder(group, 0.05, 0.05, 5.4, pipeMat, -2.72, 2.7, -1.8, { segments: 10 });
  for (const py of [0.6, 2.0, 3.4, 4.8]) {
    addBox(group, 0.15, 0.055, 0.12, standard('#9aa0a2', { roughness: 0.6 }), -2.72, py, -1.81);
  }
  const bin = makeTrashBin({ body: '#bcc3be', lid: '#4f7a68', accent: '#e0a13c' });
  bin.position.set(1.46, 0, -1.32);
  bin.rotation.y = -0.32;
  group.add(bin);

  addHemisphere(group, '#ffffff', '#c6c3b8', 1.08);
  addDirectional(group, '#fff6e4', 2.1, [4.5, 9, 6.5], { bounds: 9 });
  addPoint(group, '#fff0d2', 6, [0, 3.1, 1.9], { distance: 9 });
  addPoint(group, '#ffe9c6', 4, [-1.0, 1.9, 1.35], { distance: 5 });

  const dangerLight = addPoint(group, '#ff4050', 0, [0, 2.8, 1.8], { distance: 9 });
  dangerLight.visible = false;

  return {
    id: 'university',
    group,
    shelf,
    watcher,
    cat: group.userData.cat,
    cameras: { main: FP_CAMERA },
    hitTargets: shelf.slots.flatMap((slot) => [slot.hit, slot.sealHit]),
    dangerLights: [dangerLight],
    alarmLights: [],
    updaters: []
  };
}

function crateAndCat(group) {
  const crate = makeCrate({ size: 0.72, color: '#b98d5f', slat: '#d3ab79' });
  crate.position.set(-1.22, 0, 0.58);
  crate.rotation.y = 0.24;
  group.add(crate);
  const crate2 = makeCrate({ size: 0.58, color: '#ab8057', slat: '#c9a072' });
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
  group.userData.cat = cat;
}
