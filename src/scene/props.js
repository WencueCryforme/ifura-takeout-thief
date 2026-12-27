/* 场景道具: 外卖架、流浪猫、街灯、单车、摊位、分类垃圾桶、公告栏与校园小物 */
import * as THREE from 'three';
import {
  addBox,
  addCylinder,
  addGlow,
  addGroundGlow,
  addPlane,
  addSphere,
  addTube,
  createCanvasTexture,
  createRng,
  glowMat,
  makeSign,
  roundedRectPath,
  shade,
  standard
} from './kit.js';

export function makeCup(color = '#f4eee2', lid = '#c7493a') {
  const group = new THREE.Group();
  addCylinder(group, 0.075, 0.055, 0.2, standard(color, { roughness: 0.7 }), 0, 0.1, 0, { segments: 16 });
  addCylinder(group, 0.084, 0.084, 0.026, standard(lid, { roughness: 0.55 }), 0, 0.21, 0, { segments: 16 });
  addCylinder(group, 0.012, 0.012, 0.22, standard(shade(lid, 0.35), { roughness: 0.5 }), 0.03, 0.32, 0, {
    rz: -0.22,
    segments: 8
  });
  return group;
}

export function makeTakeoutBag(color = '#f4c55d', accent = '#fff2d2') {
  const group = new THREE.Group();
  const bagMat = standard(color, { roughness: 0.9 });
  const sideMat = standard(shade(color, -0.16), { roughness: 0.88 });
  const foldMat = standard(shade(color, 0.1), { roughness: 0.86 });
  const accentMat = standard(accent, { roughness: 0.82 });
  /* 袋身、底部折痕与顶部折口 */
  addBox(group, 0.38, 0.44, 0.3, bagMat, 0, 0.22, 0);
  addBox(group, 0.35, 0.026, 0.27, sideMat, 0, 0.008, 0);
  addBox(group, 0.405, 0.066, 0.33, foldMat, 0, 0.472, 0);
  addBox(group, 0.39, 0.05, 0.32, accentMat, 0, 0.36, 0);
  /* 两侧风琴褶各凸出袋身约 9mm; 底部折痕线与正面小标贴避开贴纸平面 */
  for (const x of [-0.194, 0.194]) {
    addBox(group, 0.016, 0.4, 0.22, sideMat, x, 0.22, 0, { castShadow: false });
  }
  addBox(group, 0.3, 0.016, 0.014, sideMat, 0, 0.044, 0.153, { castShadow: false });
  addBox(group, 0.082, 0.082, 0.012, accentMat, -0.118, 0.1, 0.153, { castShadow: false });
  /* 小票斜插在袋口 */
  addBox(group, 0.058, 0.082, 0.008, standard('#fbf7ec', { roughness: 0.92 }), -0.128, 0.522, 0.04, {
    rz: 0.16,
    castShadow: false
  });
  /* 提手半环末端嵌入袋口折边, 前后略微张开 */
  const handleMat = standard(shade(color, -0.42), { roughness: 0.58 });
  for (const z of [-0.1, 0.1]) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.013, 6, 16, Math.PI), handleMat);
    handle.position.set(0, 0.49, z);
    handle.rotation.x = z < 0 ? -0.14 : 0.14;
    handle.castShadow = true;
    group.add(handle);
  }
  return group;
}

export function makeShelf({
  frame = '#b4aea1',
  board = '#ece5d5',
  accent = '#ffb454',
  signText = '外卖暂存点',
  bagColors = ['#f2b84b', '#ff8a7a', '#6fd6ff', '#8fe3b0'],
  width = 2.5
} = {}) {
  const group = new THREE.Group();
  const frameMat = standard(frame, { roughness: 0.45, metalness: 0.55 });
  const boardMat = standard(board, { roughness: 0.76, metalness: 0.02 });
  const postX = width / 2 - 0.055;
  for (const x of [-postX, postX]) {
    for (const z of [-0.34, 0.34]) {
      addBox(group, 0.075, 2.22, 0.075, frameMat, x, 1.11, z);
    }
    addBox(group, 0.06, 0.05, 0.74, frameMat, x, 0.2, 0);
    addBox(group, 0.06, 0.05, 0.74, frameMat, x, 2.06, 0);
  }

  const shelfCenters = [0.52, 1.07, 1.62];
  const shelfTops = [0.555, 1.105, 1.655];
  shelfCenters.forEach((y) => {
    addBox(group, width, 0.07, 0.82, boardMat, 0, y, 0);
    addBox(group, width, 0.024, 0.022, glowMat(accent), 0, y - 0.03, 0.421, {
      castShadow: false,
      receiveShadow: false
    });
  });

  addBox(
    group,
    width + 0.18,
    0.55,
    0.13,
    standard(shade(frame, -0.12), { roughness: 0.5, metalness: 0.4 }),
    0,
    2.42,
    0.02
  );
  const sign = makeSign(signText, {
    width: width - 0.12,
    height: 0.44,
    bg: '#ffffff',
    fg: '#3d4452',
    border: accent,
    glow: accent,
    glowOpacity: 0.46,
    radius: 0.18
  });
  sign.position.set(0, 2.42, 0.1);
  group.add(sign);

  const lowerBags = [
    [-0.78, shelfTops[0], 0.02, bagColors[0] || '#f2b84b', 0.88],
    [0.02, shelfTops[0], 0.03, bagColors[1] || '#ff8a7a', 0.88],
    [0.8, shelfTops[0], 0.02, bagColors[2] || '#6fd6ff', 0.88],
    [-0.68, shelfTops[1], 0.02, bagColors[3] || '#8fe3b0', 0.86],
    [0.62, shelfTops[1], 0.02, bagColors[0] || '#f2b84b', 0.86]
  ];
  lowerBags.forEach(([x, y, z, color, scale]) => {
    const bag = makeTakeoutBag(color);
    bag.position.set(x, y, z);
    bag.scale.setScalar(scale);
    group.add(bag);
  });
  const cup = makeCup('#f2e9d8', '#d44d3f');
  cup.position.set(0.03, shelfTops[1], 0.1);
  group.add(cup);

  addBox(group, 0.3, 0.17, 0.24, standard('#f1ede2', { roughness: 0.85 }), -0.8, shelfTops[2] + 0.085, 0.02);
  addBox(group, 0.24, 0.05, 0.015, glowMat(accent), -0.8, shelfTops[2] + 0.12, 0.145, {
    castShadow: false
  });
  const extraCup = makeCup('#e9e2d2', '#4b8a7a');
  extraCup.position.set(0.82, shelfTops[2], 0.08);
  group.add(extraCup);

  const slot = new THREE.Group();
  slot.position.set(0, shelfTops[2], 0.05);
  group.add(slot);

  const bag = makeTakeoutBag('#ffc55c', '#fff4d6');
  bag.scale.setScalar(1.06);
  slot.add(bag);

  const marker = new THREE.Group();
  marker.visible = false;
  slot.add(marker);
  const ringMat = glowMat(accent);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.027, 8, 52), ringMat);
  ring1.rotation.x = Math.PI / 2;
  ring1.position.y = 0.3;
  marker.add(ring1);
  const ring2Mat = new THREE.MeshBasicMaterial({
    color: accent,
    transparent: true,
    opacity: 0.6,
    toneMapped: false,
    depthWrite: false
  });
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.014, 8, 60), ring2Mat);
  ring2.rotation.x = Math.PI / 2;
  ring2.position.y = 0.3;
  marker.add(ring2);
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.56, 2.2, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.085,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false
    })
  );
  beam.position.y = 1.4;
  marker.add(beam);
  const glowTop = addGlow(marker, accent, 1.7, 0, 0.38, 0, 0.42);
  const glowCore = addGlow(marker, accent, 0.95, 0, 0.25, 0.03, 0.5);

  return {
    group,
    slot,
    bag,
    marker,
    ring1,
    ring2,
    beam,
    glowTop,
    glowCore,
    shelfTopY: shelfTops[2],
    slotBase: slot.position.clone()
  };
}

export function makeCat() {
  const group = new THREE.Group();
  const fur = standard('#5c5a56', { roughness: 0.82, metalness: 0.02 });
  const furLight = standard('#85817b', { roughness: 0.82 });
  const pink = standard('#ff93a6', { roughness: 0.7 });
  const eyeMat = glowMat('#ffd166');
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#10121c' });
  const glintMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });

  const body = addSphere(group, 0.43, fur, 0, 0.5, 0, { sx: 1, sy: 1.24, sz: 0.88 });
  addSphere(group, 0.27, furLight, 0, 0.48, 0.25, { sx: 1, sy: 1.1, sz: 0.62 });
  addSphere(group, 0.095, fur, -0.17, 0.07, 0.26, { sx: 1.05, sy: 0.62, sz: 1.35 });
  addSphere(group, 0.095, fur, 0.17, 0.07, 0.26, { sx: 1.05, sy: 0.62, sz: 1.35 });

  const head = new THREE.Group();
  head.position.set(0, 1.0, 0.06);
  group.add(head);
  addSphere(head, 0.35, fur, 0, 0, 0, { sx: 1.08, sy: 0.94, sz: 0.95 });

  for (const side of [-1, 1]) {
    addCylinder(head, 0.02, 0.135, 0.28, fur, side * 0.21, 0.295, -0.015, {
      segments: 4,
      rz: side * -0.22,
      ry: Math.PI / 4
    });
    addCylinder(head, 0.005, 0.07, 0.16, pink, side * 0.207, 0.28, 0.002, {
      segments: 4,
      rz: side * -0.22,
      ry: Math.PI / 4,
      castShadow: false
    });
    const eye = addSphere(head, 0.078, eyeMat, side * 0.135, 0.045, 0.3, {
      sx: 0.95,
      sy: 1.12,
      sz: 0.42,
      ws: 16,
      hs: 10,
      castShadow: false
    });
    eye.renderOrder = 2;
    addSphere(head, 0.038, pupilMat, side * 0.132, 0.045, 0.334, {
      sx: 0.54,
      sy: 1.3,
      sz: 0.3,
      castShadow: false
    });
    addSphere(head, 0.015, glintMat, side * 0.12 + 0.015, 0.065, 0.352, {
      castShadow: false,
      ws: 8,
      hs: 6
    });
    addCylinder(head, 0.008, 0.008, 0.2, new THREE.MeshBasicMaterial({ color: '#9aa4c2' }), side * 0.28, -0.035, 0.27, {
      rz: Math.PI / 2 + side * 0.18,
      castShadow: false
    });
  }
  addSphere(head, 0.1, furLight, 0, -0.07, 0.29, { sx: 1.25, sy: 0.8, sz: 0.65 });
  addSphere(head, 0.03, pink, 0, -0.045, 0.395, { sx: 1.15, sy: 0.8, sz: 0.8, ws: 10, hs: 8 });
  addCylinder(head, 0.008, 0.008, 0.12, new THREE.MeshBasicMaterial({ color: '#c8cde0' }), 0, -0.01, 0.36, {
    rz: Math.PI / 2,
    castShadow: false
  });

  const scarfMat = standard('#f2714b', { roughness: 0.8 });
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.068, 8, 26), scarfMat);
  scarf.position.set(0, 0.76, 0.04);
  scarf.rotation.x = Math.PI / 2 + 0.08;
  scarf.castShadow = true;
  group.add(scarf);
  addBox(group, 0.13, 0.3, 0.065, scarfMat, 0.24, 0.61, 0.27, { rz: -0.2, rx: -0.1 });
  addBox(group, 0.12, 0.045, 0.07, standard('#ffd27a', { roughness: 0.7 }), 0.275, 0.45, 0.295, {
    rz: -0.2
  });

  const tail = new THREE.Group();
  tail.position.set(0.12, 0.36, -0.3);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.36, -0.06, -0.18),
    new THREE.Vector3(0.58, 0.2, -0.08),
    new THREE.Vector3(0.5, 0.5, 0.12)
  ]);
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 18, 0.058, 8, false), fur);
  tailMesh.castShadow = true;
  tail.add(tailMesh);
  const tailTip = addSphere(tail, 0.078, furLight, 0.5, 0.5, 0.12, {});
  tailTip.scale.set(1.15, 1.15, 1.15);
  group.add(tail);

  group.userData.parts = { body, head, tail, scarf };
  return group;
}

export function makeTree({
  leaf = '#2f7259',
  leaf2 = '#47906d',
  trunk = '#4b322a',
  scale = 1,
  seed = 5
} = {}) {
  const group = new THREE.Group();
  const rng = createRng(seed);
  const trunkMat = standard(trunk, { roughness: 0.95 });
  addCylinder(group, 0.13, 0.2, 1.55, trunkMat, 0, 0.775, 0, { segments: 10 });
  addCylinder(group, 0.065, 0.085, 0.9, trunkMat, 0.25, 1.66, -0.05, { rz: -0.55, segments: 8 });
  addCylinder(group, 0.06, 0.08, 0.8, trunkMat, -0.24, 1.72, -0.02, { rz: 0.5, segments: 8 });

  const leafMats = [
    standard(leaf, { roughness: 0.94, flatShading: true }),
    standard(leaf2, { roughness: 0.94, flatShading: true })
  ];
  const blobs = [
    [0, 2.4, 0, 1.08, 0],
    [-0.68, 2.08, -0.08, 0.74, 1],
    [0.68, 2.18, 0.05, 0.8, 1],
    [0.08, 3.02, -0.1, 0.72, 0],
    [-0.2, 2.48, 0.42, 0.62, 1],
    [0.32, 2.05, -0.55, 0.58, 0]
  ];
  blobs.forEach(([x, y, z, radius, materialIndex], index) => {
    addSphere(group, radius, leafMats[materialIndex], x, y, z, {
      ws: 7,
      hs: 5,
      sy: 0.86,
      ry: rng() * 3 + index,
      rz: rng() * 0.4
    });
  });
  group.scale.setScalar(scale);
  return group;
}

export function makeStreetLamp({
  color = '#ffd58a',
  pole = '#8e9698',
  height = 3.4,
  arm = 1,
  glowOpacity = 0.55
} = {}) {
  const group = new THREE.Group();
  const poleMat = standard(pole, { roughness: 0.42, metalness: 0.55 });
  addCylinder(group, 0.13, 0.2, 0.16, poleMat, 0, 0.08, 0, { segments: 14 });
  addCylinder(group, 0.055, 0.08, height, poleMat, 0, height / 2 + 0.12, 0, { segments: 10 });
  addTube(group, [0, height + 0.07, 0], [0.5 * arm, height + 0.3, 0], 0.04, poleMat, 8);
  addTube(group, [0.48 * arm, height + 0.3, 0], [0.95 * arm, height + 0.2, 0], 0.04, poleMat, 8);
  addBox(group, 0.4, 0.085, 0.2, poleMat, 0.98 * arm, height + 0.16, 0);
  addSphere(group, 0.115, glowMat(color), 0.98 * arm, height + 0.085, 0, {
    sx: 1.55,
    sy: 0.5,
    sz: 0.82,
    ws: 14,
    hs: 8,
    castShadow: false
  });
  addGlow(group, color, 1.9, 0.98 * arm, height + 0.02, 0, glowOpacity);
  return group;
}

export function makeBicycle({ color = '#6fd6ff', dark = '#1a2030' } = {}) {
  const group = new THREE.Group();
  const frameMat = standard(color, { roughness: 0.4, metalness: 0.45 });
  const darkMat = standard(dark, { roughness: 0.5, metalness: 0.5 });
  const tireMat = standard('#11141d', { roughness: 0.9 });
  const wheelGeometry = new THREE.TorusGeometry(0.33, 0.036, 8, 28);
  for (const x of [-0.52, 0.52]) {
    const wheel = new THREE.Mesh(wheelGeometry, tireMat);
    wheel.position.set(x, 0.35, 0);
    wheel.castShadow = true;
    group.add(wheel);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.09, 12), darkMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(x, 0.35, 0);
    group.add(hub);
    for (let i = 0; i < 3; i += 1) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.62, 5), darkMat);
      bar.position.set(x, 0.35, 0);
      bar.rotation.z = (Math.PI / 3) * i;
      group.add(bar);
    }
  }
  addTube(group, [-0.52, 0.35, 0], [-0.18, 0.8, 0], 0.027, frameMat);
  addTube(group, [-0.18, 0.8, 0], [0.38, 0.88, 0], 0.03, frameMat);
  addTube(group, [0.38, 0.88, 0], [0.52, 0.35, 0], 0.03, frameMat);
  addTube(group, [-0.18, 0.8, 0], [0, 0.38, 0], 0.03, frameMat);
  addTube(group, [0, 0.38, 0], [0.38, 0.88, 0], 0.032, frameMat);
  addTube(group, [0, 0.38, 0], [-0.52, 0.35, 0], 0.024, frameMat);
  addTube(group, [-0.18, 0.8, 0], [-0.23, 1.0, 0], 0.025, darkMat);
  addBox(group, 0.3, 0.07, 0.15, darkMat, -0.25, 1.03, 0);
  addTube(group, [0.38, 0.88, 0], [0.42, 1.08, 0], 0.026, darkMat);
  addTube(group, [0.42, 1.08, -0.21], [0.42, 1.08, 0.21], 0.026, darkMat);
  addBox(group, 0.28, 0.22, 0.32, standard(shade(color, -0.3), { roughness: 0.7, metalness: 0.2 }), 0.68, 0.86, 0);
  addBox(group, 0.24, 0.035, 0.26, darkMat, 0.68, 0.975, 0, { castShadow: false });
  addCylinder(group, 0.045, 0.045, 0.07, glowMat('#ffe5a8'), 0.56, 0.88, 0.26, { rz: Math.PI / 2, castShadow: false });
  addTube(group, [0, 0.38, 0.06], [-0.18, 0.02, 0.2], 0.016, darkMat, 6);
  return group;
}

export function makeScooter({ color = '#ffd166', accent = '#1e2638' } = {}) {
  const group = new THREE.Group();
  const bodyMat = standard(color, { roughness: 0.42, metalness: 0.25 });
  const darkMat = standard(accent, { roughness: 0.55, metalness: 0.35 });
  const tireMat = standard('#11141d', { roughness: 0.92 });
  for (const x of [-0.5, 0.5]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.07, 8, 24), tireMat);
    wheel.position.set(x, 0.3, 0);
    wheel.castShadow = true;
    group.add(wheel);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 14), darkMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(x, 0.3, 0);
    group.add(hub);
  }
  addBox(group, 0.95, 0.09, 0.28, darkMat, -0.02, 0.38, 0);
  addBox(group, 0.52, 0.26, 0.32, bodyMat, -0.32, 0.55, 0, { rz: 0.06 });
  addBox(group, 0.5, 0.1, 0.3, darkMat, -0.33, 0.73, 0);
  addBox(group, 0.15, 0.54, 0.33, bodyMat, 0.43, 0.68, 0, { rz: -0.14 });
  addTube(group, [0.46, 0.72, 0], [0.55, 1.1, 0], 0.035, darkMat);
  addTube(group, [0.55, 1.1, -0.28], [0.55, 1.1, 0.28], 0.028, darkMat);
  for (const z of [-0.24, 0.24]) {
    addSphere(group, 0.05, darkMat, 0.56, 1.12, z, { ws: 10, hs: 8 });
    addTube(group, [0.55, 1.1, z * 0.7], [0.7, 1.0, z], 0.012, darkMat, 6);
  }
  addSphere(group, 0.075, glowMat('#fff0bd'), 0.56, 0.9, 0, { sx: 0.7, sy: 1, sz: 1, castShadow: false });
  addGlow(group, '#ffe3a3', 0.8, 0.62, 0.9, 0, 0.55);
  addBox(group, 0.3, 0.06, 0.08, bodyMat, -0.05, 0.44, 0.15, { rz: 0.08 });
  addTube(group, [-0.08, 0.38, 0.16], [-0.26, 0.03, 0.22], 0.014, darkMat, 6);
  return group;
}

export function makeStall({
  width = 3,
  colorA = '#d8433f',
  colorB = '#f6e3c5',
  title = '老张烧烤',
  fg = '#ffe2a8',
  bg = '#1a0f12',
  glow = '#ffb347',
  frame = '#33241f',
  counter = '#5b3b2a'
} = {}) {
  const group = new THREE.Group();
  const frameMat = standard(frame, { roughness: 0.78 });
  const counterMat = standard(counter, { roughness: 0.82 });
  const half = width / 2;
  const frontZ = 0.58;
  const backZ = -0.55;

  for (const x of [-half + 0.08, half - 0.08]) {
    addBox(group, 0.09, 2.35, 0.09, frameMat, x, 1.175, frontZ);
    addBox(group, 0.09, 2.45, 0.09, frameMat, x, 1.225, backZ);
  }
  addBox(group, width - 0.12, 0.95, 0.62, counterMat, 0, 0.475, 0.18);
  addBox(group, width - 0.04, 0.08, 0.72, standard(shade(counter, 0.18), { roughness: 0.7 }), 0, 0.99, 0.2);
  addBox(group, width - 0.16, 2.1, 0.08, standard(shade(frame, -0.16), { roughness: 0.86 }), 0, 1.2, backZ - 0.04);
  addBox(group, width - 0.5, 0.34, 0.03, standard(shade(colorA, -0.25), { roughness: 0.8 }), 0, 0.55, 0.51);
  addBox(group, width - 0.86, 0.1, 0.04, glowMat(glow), 0, 0.55, 0.555, {
    castShadow: false,
    receiveShadow: false
  });

  const stripeCount = Math.max(6, Math.round(width / 0.38));
  const stripeWidth = (width + 0.25) / stripeCount;
  for (let i = 0; i < stripeCount; i += 1) {
    const stripeMat = standard(i % 2 === 0 ? colorA : colorB, { roughness: 0.86 });
    addBox(
      group,
      stripeWidth,
      0.06,
      1.85,
      stripeMat,
      -half - 0.12 + stripeWidth * (i + 0.5),
      2.55,
      0.18,
      { rx: 0.2 }
    );
  }
  addBox(group, width + 0.22, 0.08, 0.08, frameMat, 0, 2.37, -0.72);
  addBox(group, width + 0.22, 0.08, 0.08, frameMat, 0, 2.58, 1.1);
  addBox(group, width - 0.5, 0.035, 0.05, glowMat(glow), 0, 2.3, 0.78, {
    castShadow: false,
    receiveShadow: false
  });

  const sign = makeSign(title, {
    width: Math.min(width - 0.35, 2.3),
    height: 0.46,
    bg,
    fg,
    border: colorA,
    glow,
    glowOpacity: 0.52,
    radius: 0.16
  });
  sign.position.set(0, 2.95, 0.95);
  group.add(sign);
  addBox(group, 0.05, 0.34, 0.05, frameMat, -0.7, 2.68, 0.82);
  addBox(group, 0.05, 0.34, 0.05, frameMat, 0.7, 2.68, 0.82);

  addCylinder(group, 0.25, 0.24, 0.28, standard('#bfc5cf', { roughness: 0.35, metalness: 0.6 }), -half * 0.45, 1.17, 0.28, {
    segments: 18
  });
  addCylinder(group, 0.27, 0.27, 0.045, standard('#d8dde6', { roughness: 0.4, metalness: 0.5 }), -half * 0.45, 1.33, 0.28, {
    segments: 18
  });
  addBox(group, 0.72, 0.07, 0.34, standard('#2d2422', { roughness: 0.72 }), half * 0.28, 1.07, 0.28);
  for (let i = 0; i < 5; i += 1) {
    addTube(
      group,
      [half * 0.28 - 0.26 + i * 0.13, 1.11, 0.28],
      [half * 0.28 - 0.2 + i * 0.13, 1.35, 0.22],
      0.012,
      standard('#c78b4c', { roughness: 0.8 }),
      5
    );
    addSphere(group, 0.045, standard(i % 2 === 0 ? '#a84e34' : '#e1b05a', { roughness: 0.8 }), half * 0.28 - 0.2 + i * 0.13, 1.37, 0.22, {
      ws: 8,
      hs: 6
    });
  }
  for (let i = 0; i < 3; i += 1) {
    addCylinder(group, 0.11, 0.075, 0.06, standard('#efe7d8', { roughness: 0.6 }), 0.05 + i * 0.025, 1.05 + i * 0.045, 0.45, {
      segments: 16
    });
  }
  addGlow(group, glow, 3.3, 0, 2.08, 1.25, 0.28);
  addGroundGlow(group, glow, 2.2, 0, 1.5, 0.16);
  return group;
}

export function makeCrate({ size = 0.72, color = '#6b4a32', slat = '#926a44' } = {}) {
  const group = new THREE.Group();
  const bodyMat = standard(color, { roughness: 0.9 });
  const slatMat = standard(slat, { roughness: 0.86 });
  addBox(group, size, size * 0.86, size, bodyMat, 0, size * 0.43, 0);
  for (const y of [size * 0.18, size * 0.68]) {
    addBox(group, size + 0.025, 0.075, size + 0.025, slatMat, 0, y, 0);
  }
  /* 竖板高出箱体 15mm, 避免顶面与箱体顶面共面闪烁 */
  for (const x of [-size * 0.4, size * 0.4]) {
    addBox(group, 0.07, size * 0.86 + 0.015, size + 0.045, slatMat, x, size * 0.43 + 0.0075, 0);
  }
  return group;
}

export function makeLantern({ color = '#ff6b57', scale = 1, glow = '#ff8a5b' } = {}) {
  const group = new THREE.Group();
  const bodyMat = standard(color, { roughness: 0.6, emissive: color, emissiveIntensity: 0.35 });
  const capMat = standard('#e8b66a', { roughness: 0.45, metalness: 0.5 });
  addSphere(group, 0.22, bodyMat, 0, 0, 0, { sx: 1, sy: 1.16, sz: 1, castShadow: false });
  addCylinder(group, 0.1, 0.1, 0.055, capMat, 0, 0.255, 0, { segments: 12, castShadow: false });
  addCylinder(group, 0.1, 0.1, 0.055, capMat, 0, -0.255, 0, { segments: 12, castShadow: false });
  addCylinder(group, 0.018, 0.018, 0.26, glowMat('#ffd27a'), 0, -0.42, 0, { segments: 6, castShadow: false });
  addGlow(group, glow, 1.15, 0, 0, 0, 0.5);
  group.scale.setScalar(scale);
  return group;
}

export function makeAframe({
  lines = ['外卖请放指定货架', '请勿顺手牵羊'],
  width = 0.64,
  height = 0.82,
  bg = '#f2e7cd',
  fg = '#3a2c25',
  border = '#c9a35c',
  frame = '#5a3b27'
} = {}) {
  const group = new THREE.Group();
  const frameMat = standard(frame, { roughness: 0.82 });
  addBox(group, width + 0.08, 0.84, 0.055, frameMat, 0, 0.55, 0.02, { rx: -0.13 });
  const board = makeSign(lines.join('\n'), {
    width,
    height,
    bg,
    fg,
    border,
    showGlow: false,
    radius: 0.06,
    padding: 0.11,
    shadow: false
  });
  board.position.set(0, 0.55, 0.07);
  board.rotation.x = -0.13;
  group.add(board);
  addTube(group, [-0.25, 0.13, 0.12], [-0.26, 0.9, -0.24], 0.026, frameMat, 6);
  addTube(group, [0.25, 0.13, 0.12], [0.26, 0.9, -0.24], 0.026, frameMat, 6);
  addTube(group, [-0.26, 0.9, -0.24], [0.26, 0.9, -0.24], 0.026, frameMat, 6);
  return group;
}

export function makeVendingMachine({
  body = '#29476b',
  accent = '#ffcf6e',
  title = '24H 自助'
} = {}) {
  const group = new THREE.Group();
  const bodyMat = standard(body, { roughness: 0.48, metalness: 0.32 });
  addBox(group, 1.12, 1.95, 0.74, bodyMat, 0, 0.975, 0);
  addBox(group, 0.98, 1.0, 0.04, standard('#09111f', { roughness: 0.3 }), -0.02, 1.28, 0.374);

  const frontTexture = createCanvasTexture(384, 384, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#12233d');
    bg.addColorStop(1, '#0a1526');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    const colors = ['#ffcf6e', '#ff7d7d', '#6fd6ff', '#8fe3b0', '#c9a2ff', '#ffa45c'];
    const rows = 3;
    const cols = 5;
    const cellW = (w - 36) / cols;
    const cellH = (h - 100) / rows;
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const x = 18 + col * cellW;
        const y = 18 + row * cellH;
        const color = colors[(row * 2 + col) % colors.length];
        ctx.fillStyle = 'rgba(255,255,255,0.07)';
        roundedRectPath(ctx, x + 4, y + 4, cellW - 8, cellH - 14, 8);
        ctx.fill();
        ctx.fillStyle = color;
        roundedRectPath(ctx, x + cellW * 0.29, y + 10, cellW * 0.42, cellH * 0.58, 7);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.fillRect(x + cellW * 0.35, y + 15, cellW * 0.08, cellH * 0.4);
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillRect(x + cellW * 0.24, y + cellH * 0.2, cellW * 0.52, 4);
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.fillRect(x + cellW * 0.18, y + cellH - 8, cellW * 0.64, 3);
      }
    }
    ctx.fillStyle = '#0d1a2d';
    ctx.fillRect(0, h - 72, w, 72);
    ctx.fillStyle = accent;
    ctx.font = '800 28px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('冰镇饮料 · 扫码即取', w / 2, h - 36);
  });
  const front = new THREE.Mesh(
    new THREE.PlaneGeometry(0.94, 0.96),
    new THREE.MeshBasicMaterial({ map: frontTexture, toneMapped: false })
  );
  front.position.set(-0.02, 1.28, 0.406);
  group.add(front);

  addBox(group, 0.34, 0.2, 0.03, standard('#0a0f19', { roughness: 0.4 }), 0.27, 0.56, 0.38);
  addBox(group, 0.16, 0.42, 0.03, glowMat(accent), -0.38, 0.56, 0.385, {
    castShadow: false,
    receiveShadow: false
  });
  addBox(group, 1.12, 0.22, 0.05, glowMat(accent), 0, 2.08, 0.355, {
    castShadow: false,
    receiveShadow: false
  });
  addBox(group, 1.03, 0.08, 0.05, standard('#0a101b', { roughness: 0.7 }), 0, 0.07, 0.35);
  const sign = makeSign(title, {
    width: 0.86,
    height: 0.2,
    bg: '#0a101b',
    fg: accent,
    glow: accent,
    showGlow: false,
    radius: 0.2,
    padding: 0.04
  });
  sign.position.set(0, 1.9, 0.405);
  group.add(sign);
  addGlow(group, accent, 1.8, 0, 1.25, 0.45, 0.25);
  return group;
}

export function makeLuxuryCar({ body = '#20263b', accent = '#f5c56b' } = {}) {
  const group = new THREE.Group();
  const paint = standard(body, { roughness: 0.26, metalness: 0.72 });
  const trim = standard(accent, { roughness: 0.28, metalness: 0.8 });
  const glass = standard('#0c1528', { roughness: 0.12, metalness: 0.55, emissive: '#274c7c', emissiveIntensity: 0.35 });
  const tireMat = standard('#0d0f17', { roughness: 0.92 });
  addBox(group, 2.65, 0.42, 1.08, paint, 0, 0.58, 0);
  addBox(group, 2.25, 0.16, 1.02, paint, 0.12, 0.84, 0, { rz: 0.005 });
  addBox(group, 1.32, 0.3, 0.84, glass, -0.16, 1.08, 0, { castShadow: false });
  addBox(group, 0.92, 0.085, 0.88, paint, -0.2, 1.255, 0);
  addBox(group, 0.12, 0.32, 0.86, paint, -0.8, 1.08, 0, { rz: -0.42 });
  addBox(group, 0.1, 0.26, 0.86, paint, 0.45, 1.06, 0, { rz: 0.5 });
  addBox(group, 2.5, 0.035, 1.09, trim, 0, 0.75, 0, { castShadow: false });
  for (const x of [-0.85, 0.86]) {
    for (const z of [-0.56, 0.56]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.26, 22), tireMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(x, 0.36, z);
      wheel.castShadow = true;
      group.add(wheel);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.272, 16), trim);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(x, 0.36, z);
      group.add(rim);
    }
  }
  addBox(group, 0.05, 0.11, 0.3, glowMat('#fff3c9'), 1.33, 0.68, 0.31, { castShadow: false });
  addBox(group, 0.05, 0.11, 0.3, glowMat('#fff3c9'), 1.33, 0.68, -0.31, { castShadow: false });
  addBox(group, 0.05, 0.09, 0.34, glowMat('#ff5d6c'), -1.33, 0.7, 0.28, { castShadow: false });
  addBox(group, 0.05, 0.09, 0.34, glowMat('#ff5d6c'), -1.33, 0.7, -0.28, { castShadow: false });
  addBox(group, 0.08, 0.16, 0.36, standard('#0a0e18'), 1.31, 0.5, 0);
  addGlow(group, '#ffe3a3', 1.6, 1.4, 0.68, 0.3, 0.4);
  addGlow(group, '#ff6b6b', 1.2, -1.38, 0.68, 0.25, 0.35);
  addGroundGlow(group, '#f5c56b', 2.0, 0, 0, 0.12);
  return group;
}

export function makeBollard({ color = '#f5c56b', pole = '#1b2033', height = 0.8 } = {}) {
  const group = new THREE.Group();
  const poleMat = standard(pole, { roughness: 0.4, metalness: 0.6 });
  addCylinder(group, 0.07, 0.09, height, poleMat, 0, height / 2, 0, { segments: 12 });
  addCylinder(group, 0.115, 0.115, 0.05, poleMat, 0, height + 0.025, 0, { segments: 14 });
  addCylinder(group, 0.085, 0.085, 0.08, glowMat(color), 0, height - 0.03, 0, {
    segments: 14,
    castShadow: false,
    receiveShadow: false
  });
  addGlow(group, color, 1.0, 0, height - 0.02, 0, 0.5);
  return group;
}

export function makeTrashBin({ body = '#b9c0bd', lid = '#4f7a68', accent = '#d9a13b', label = '#f3f0e8' } = {}) {
  const group = new THREE.Group();
  const bodyMat = standard(body, { roughness: 0.72, metalness: 0.1 });
  const lidMat = standard(lid, { roughness: 0.68 });
  const darkMat = standard('#4a4f55', { roughness: 0.8 });
  const labelMat = standard(label, { roughness: 0.85 });
  /* 双桶分类: 左右两只并排, 桶口与顶盖尺寸各自错开避免共面 */
  for (const x of [-0.19, 0.19]) {
    addBox(group, 0.34, 0.72, 0.42, bodyMat, x, 0.39, 0);
    addBox(group, 0.36, 0.05, 0.44, darkMat, x, 0.045, 0, { castShadow: false });
    addBox(group, 0.352, 0.075, 0.43, lidMat, x, 0.765, 0);
    addBox(group, 0.28, 0.22, 0.014, labelMat, x, 0.5, 0.212, { castShadow: false });
    addBox(group, 0.25, 0.045, 0.024, standard(x < 0 ? lid : accent, { roughness: 0.8 }), x, 0.585, 0.213, {
      castShadow: false
    });
    addBox(group, 0.09, 0.09, 0.01, standard(x < 0 ? accent : lid, { roughness: 0.8 }), x, 0.47, 0.222, {
      castShadow: false
    });
    addBox(group, 0.24, 0.02, 0.3, darkMat, x, 0.806, 0, { castShadow: false });
  }
  return group;
}

export function makeNoticeBoard({
  frame = '#9a8f7c',
  board = '#f1ead8',
  trim = '#4f7d6a',
  posters = ['#f6d28a', '#f2b8a0', '#b8d8e8', '#f7f2e6'],
  accent = '#e0a13c',
  seed = 3
} = {}) {
  const group = new THREE.Group();
  const frameMat = standard(frame, { roughness: 0.66, metalness: 0.32 });
  const boardMat = standard(board, { roughness: 0.9 });
  const rng = createRng(seed);
  const width = 1.5;
  const height = 1.05;
  const halfW = width / 2;
  const centerY = 1.36;
  /* 双腿立柱、顶部横梁与小雨檐 */
  for (const x of [-halfW + 0.06, halfW - 0.06]) {
    addBox(group, 0.07, 2.02, 0.07, frameMat, x, 1.01, 0);
  }
  addBox(group, width + 0.1, 0.08, 0.12, frameMat, 0, 1.94, 0);
  addBox(group, width + 0.16, 0.05, 0.3, standard(shade(frame, -0.12), { roughness: 0.7 }), 0, 2.0, 0.05, {
    rx: 0.12
  });
  /* 背板与四边框 */
  addBox(group, width, height, 0.06, boardMat, 0, centerY, 0);
  addBox(group, width + 0.08, 0.06, 0.09, frameMat, 0, centerY + height / 2 + 0.01, 0.006);
  addBox(group, width + 0.08, 0.06, 0.09, frameMat, 0, centerY - height / 2 - 0.01, 0.006);
  for (const x of [-halfW - 0.03, halfW + 0.03]) {
    addBox(group, 0.06, height + 0.02, 0.074, frameMat, x, centerY, 0.004);
  }
  /* 版面上四张不重叠的招贴, 厚度与凸出层级各自错开 */
  const sheets = [
    { x: -0.34, y: 1.56, w: 0.46, h: 0.34, t: 0.016 },
    { x: 0.22, y: 1.58, w: 0.4, h: 0.3, t: 0.019 },
    { x: -0.28, y: 1.08, w: 0.52, h: 0.4, t: 0.022 },
    { x: 0.3, y: 1.14, w: 0.42, h: 0.44, t: 0.025 }
  ];
  sheets.forEach((sheet, index) => {
    const color = posters[index % posters.length];
    const back = 0.027;
    const front = back + sheet.t;
    addBox(group, sheet.w, sheet.h, sheet.t, standard(color, { roughness: 0.88 }), sheet.x, sheet.y, back + sheet.t / 2, {
      castShadow: false
    });
    /* 顶部色条、左侧配图色块与三条假字行, 依次比纸面凸出 9mm / 6mm / 3mm */
    const bandH = Math.min(0.075, sheet.h * 0.2);
    addBox(
      group,
      sheet.w - 0.07,
      bandH,
      0.012,
      standard(index % 2 === 0 ? trim : accent, { roughness: 0.82 }),
      sheet.x,
      sheet.y + sheet.h / 2 - bandH / 2 - 0.028,
      front + 0.003,
      { castShadow: false }
    );
    const blockW = sheet.w * 0.34;
    const blockH = sheet.h - bandH - 0.075;
    addBox(
      group,
      blockW,
      blockH,
      0.01,
      standard(shade(color, -0.16), { roughness: 0.86 }),
      sheet.x - sheet.w / 2 + blockW / 2 + 0.035,
      sheet.y - sheet.h / 2 + blockH / 2 + 0.035,
      front + 0.001,
      { castShadow: false }
    );
    for (let line = 0; line < 3; line += 1) {
      const lineW = sheet.w * (0.28 + rng() * 0.16);
      addBox(
        group,
        lineW,
        0.014,
        0.006,
        standard('#6a6257', { roughness: 0.85 }),
        sheet.x + sheet.w / 2 - lineW / 2 - 0.035,
        sheet.y + sheet.h * 0.08 - line * 0.04,
        front,
        { castShadow: false }
      );
    }
    for (const px of [-sheet.w / 2 + 0.035, sheet.w / 2 - 0.035]) {
      addSphere(group, 0.014, standard('#c8544a', { roughness: 0.5 }), sheet.x + px, sheet.y + sheet.h / 2 - 0.032, front + 0.004, {
        ws: 8,
        hs: 6,
        castShadow: false
      });
    }
  });
  return group;
}
