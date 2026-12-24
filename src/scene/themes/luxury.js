/* 云顶豪宅门厅: 第一人称近景,大理石、金边立柱、水晶吊灯与礼宾台 */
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
import { makeBollard } from '../props.js';
import { FP_CAMERA, makePickupShelf, makeWatcher } from '../fpProps.js';

export function buildLuxury() {
  const group = new THREE.Group();
  const accent = '#f5c56b';

  addBox(group, 14, 0.1, 10, standard('#262630', { roughness: 0.42, metalness: 0.22 }), 0, -0.05, 2.2, {
    castShadow: false
  });
  addBox(group, 12, 0.012, 0.26, glowMat('#d8b25e'), 0, 0.012, 1.5, { castShadow: false, receiveShadow: false });
  addBox(group, 12, 0.012, 0.12, glowMat('#d8b25e'), 0, 0.012, 2.6, { castShadow: false, receiveShadow: false });

  const marbleMat = standard('#353544', { roughness: 0.3, metalness: 0.24 });
  addBox(group, 12, 5.8, 0.22, marbleMat, 0, 2.9, -2.05);
  const trimMat = glowMat('#d8b25e');
  addBox(group, 12, 0.05, 0.08, trimMat, 0, 2.2, -1.9, { castShadow: false, receiveShadow: false });
  addBox(group, 12, 0.05, 0.08, trimMat, 0, 4.1, -1.9, { castShadow: false, receiveShadow: false });
  for (const x of [-4.2, -2.1, 0, 2.1, 4.2]) {
    addBox(group, 0.08, 5.6, 0.08, trimMat, x, 2.9, -1.91, { castShadow: false, receiveShadow: false });
  }

  const columnMat = standard('#4a4a5c', { roughness: 0.34, metalness: 0.28 });
  for (const x of [-3.15, 3.15]) {
    addCylinder(group, 0.34, 0.38, 4.4, columnMat, x, 2.2, -1.25, { segments: 18 });
    addBox(group, 0.92, 0.22, 0.92, standard('#3a3a4a', { roughness: 0.4, metalness: 0.3 }), x, 0.11, -1.25);
    addBox(group, 0.92, 0.22, 0.92, standard('#3a3a4a', { roughness: 0.4, metalness: 0.3 }), x, 4.3, -1.25);
    addBox(group, 0.72, 0.08, 0.72, glowMat('#d8b25e'), x, 0.25, -1.25, {
      castShadow: false,
      receiveShadow: false
    });
  }

  const lobbySign = makeSign('云顶华庭 · 礼宾代收', {
    width: 2.7,
    height: 0.46,
    bg: '#15131b',
    fg: '#ffe8b6',
    border: accent,
    glow: accent,
    glowOpacity: 0.46,
    radius: 0.18
  });
  lobbySign.position.set(0.15, 3.18, -1.9);
  group.add(lobbySign);

  const shelf = makePickupShelf({
    accent,
    frame: '#3a3a4a',
    board: '#e6dfd2',
    signText: '礼宾代收点 · 自取'
  });
  group.add(shelf.group);

  /* 礼宾站在自己的代收台后,台面上摆着登记板 */
  addBox(group, 1.7, 0.95, 0.4, standard('#232536', { roughness: 0.42, metalness: 0.3 }), 1.72, 0.475, -1.42);
  addBox(group, 1.8, 0.07, 0.46, standard('#d8b25e', { roughness: 0.36, metalness: 0.55 }), 1.72, 0.98, -1.42);
  addBox(group, 0.34, 0.03, 0.24, standard('#f0e3c4', { roughness: 0.8 }), 1.42, 1.015, -1.38, { rx: -0.12 });
  addBox(group, 0.24, 0.04, 0.03, standard('#2c2b38', { roughness: 0.5 }), 1.42, 1.04, -1.27, { rx: -0.12 });

  const watcher = makeWatcher({
    skin: '#f1cdb0',
    hair: '#20202c',
    outfit: '#1d2338',
    apron: '#c9a45c',
    accent,
    hairStyle: 'cap',
    glasses: false,
    pants: '#1a1d2c'
  });
  watcher.group.position.set(1.72, 0, -1.72);
  watcher.group.scale.setScalar(1.02);
  watcher.lookYaw = Math.atan2(-1.72, 1.8);
  watcher.safeYaw = -0.14;
  group.add(watcher.group);

  const chandelierY = 3.55;
  addCylinder(group, 0.035, 0.035, 0.9, glowMat('#d8b25e'), 0, 4.4, 0.1, { segments: 8 });
  addSphere(group, 0.2, glowMat('#ffe6b0'), 0, chandelierY + 0.36, 0.1, { castShadow: false });
  const crystalMat = glowMat('#ffe6b0');
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const radius = i % 2 === 0 ? 0.62 : 0.4;
    addSphere(group, 0.075, crystalMat, Math.cos(angle) * radius, chandelierY + (i % 2) * 0.14, 0.1 + Math.sin(angle) * radius, {
      castShadow: false
    });
  }
  addGlow(group, '#ffe6b0', 3.2, 0, chandelierY + 0.2, 0.1, 0.28);

  const bollardA = makeBollard({ color: '#d8b25e', pole: '#1b2033', height: 0.82 });
  bollardA.position.set(-2.05, 0, 0.92);
  group.add(bollardA);
  const bollardB = makeBollard({ color: '#d8b25e', pole: '#1b2033', height: 0.82 });
  bollardB.position.set(-2.75, 0, 0.86);
  group.add(bollardB);

  const potMat = standard('#33333f', { roughness: 0.5, metalness: 0.2 });
  const leafMat = standard('#295a4c', { roughness: 0.9, flatShading: true });
  const leafMat2 = standard('#3c7a63', { roughness: 0.9, flatShading: true });
  for (const [px, pz, s] of [[2.55, 0.75, 1], [2.15, 1.1, 0.75]]) {
    addCylinder(group, 0.28 * s, 0.36 * s, 0.5 * s, potMat, px, 0.25 * s, pz, { segments: 18 });
    addSphere(group, 0.36 * s, leafMat, px, 0.74 * s, pz, { ws: 7, hs: 5, sy: 1.25 });
    addSphere(group, 0.27 * s, leafMat2, px - 0.16 * s, 0.66 * s, pz + 0.1 * s, { ws: 7, hs: 5, sy: 1.05 });
  }

  addHemisphere(group, '#ffe6b8', '#1a1610', 0.84);
  addDirectional(group, '#ffe3b0', 2.15, [4, 9.5, 6.5], { bounds: 9 });
  addPoint(group, '#ffe0a3', 18, [0, 3.5, 0.1], { distance: 8 });
  addPoint(group, '#f5c56b', 30, [0, 3.0, 1.9], { distance: 9 });
  addPoint(group, '#ffb454', 16, [2.4, 2.6, 0.2], { distance: 8 });
  addPoint(group, '#8a9cff', 10, [-2.6, 2.4, 0.5], { distance: 7 });
  addPoint(group, '#ffe2b0', 9, [1.72, 2.1, -0.85], { distance: 4.5 });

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
