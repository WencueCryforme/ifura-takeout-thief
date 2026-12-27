/* 第一人称近景道具: 取餐架、带平台贴纸的外卖袋、金色封签与取餐角色 */
import * as THREE from 'three';
import {
  addBox,
  addCylinder,
  addGlow,
  addSphere,
  addTube,
  glowMat,
  makeSign,
  shade,
  standard
} from './kit.js';
import { makeCup, makeTakeoutBag } from './props.js';

export const SLOT_X = Object.freeze([-0.54, 0, 0.54]);

export const FP_CAMERA = Object.freeze({
  position: Object.freeze([0, 1.56, 2.2]),
  target: Object.freeze([0, 1.22, 0.06])
});

/* 外卖平台色卡: 袋上贴纸顶部色条用,不承载核验信息 */
export const PLATFORM_STYLE = Object.freeze({
  美团: Object.freeze({ color: '#ffd100', ink: '#1b1500' }),
  饿了么: Object.freeze({ color: '#1e9bff', ink: '#ffffff' }),
  校园送: Object.freeze({ color: '#3ecf8e', ink: '#062014' })
});

const TAG_W = 256;
const TAG_H = 184;

function drawTag(context, width, height, label = {}) {
  const platform = label.platform || '外卖';
  const name = label.name || '外卖';
  const order = Number(label.order) || 1;
  const style = PLATFORM_STYLE[platform] || PLATFORM_STYLE['美团'];
  const font = '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
  context.clearRect(0, 0, width, height);
  context.fillStyle = '#fffaf0';
  context.fillRect(0, 0, width, height);
  context.strokeStyle = 'rgba(38, 30, 18, 0.42)';
  context.lineWidth = 4;
  context.strokeRect(2, 2, width - 4, height - 4);
  /* 顶部平台色条与平台名 */
  context.fillStyle = style.color;
  context.fillRect(4, 4, width - 8, 54);
  context.fillStyle = style.ink;
  context.font = `800 32px ${font}`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(platform, width / 2, 32);
  /* 菜名大字 */
  context.fillStyle = '#15120c';
  context.font = `900 46px ${font}`;
  context.fillText(String(name).slice(0, 5), width / 2, 102);
  /* 底部取餐序号与条码图形 */
  context.strokeStyle = 'rgba(38, 30, 18, 0.18)';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(16, 138);
  context.lineTo(width - 16, 138);
  context.stroke();
  context.fillStyle = '#5f5342';
  context.font = `800 22px ${font}`;
  context.textAlign = 'left';
  context.fillText(`#${String(order).padStart(2, '0')}`, 18, 160);
  context.fillStyle = '#201a12';
  let cursor = 92;
  for (let i = 0; i < 26; i += 1) {
    const bar = ((order * 7 + i * 5) % 3) + 1;
    if (i % 2 === 0) context.fillRect(cursor, 146, bar, 28);
    cursor += bar + 1;
  }
}

function makeTag() {
  const canvas = document.createElement('canvas');
  canvas.width = TAG_W;
  canvas.height = TAG_H;
  const context = canvas.getContext('2d');
  drawTag(context, TAG_W, TAG_H, { name: '外卖', platform: '美团', order: 1 });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: false,
    toneMapped: true,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.215), material);
  mesh.position.set(0.01, 0.25, 0.168);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return { mesh, canvas, context, texture };
}

function makeSeal() {
  const group = new THREE.Group();
  const goldMat = standard('#ffd166', {
    roughness: 0.3,
    metalness: 0.58,
    emissive: '#c9831a',
    emissiveIntensity: 0.26
  });
  /* 十二边压纹金章与一圈扇贝边 */
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.08, 0.026, 12), goldMat);
  disc.rotation.x = Math.PI / 2;
  group.add(disc);
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2;
    addSphere(group, 0.013, goldMat, Math.cos(angle) * 0.08, Math.sin(angle) * 0.08, 0.002, {
      ws: 8,
      hs: 6,
      castShadow: false
    });
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.007, 6, 28), glowMat('#fff1c2'));
  ring.position.z = 0.014;
  group.add(ring);
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.004, 6, 24), glowMat('#fff1c2'));
  innerRing.position.z = 0.015;
  group.add(innerRing);
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.03, 0.02, 6),
    standard('#b3560a', { roughness: 0.4, metalness: 0.4 })
  );
  core.rotation.x = Math.PI / 2;
  core.position.z = 0.022;
  group.add(core);
  /* 两条垂下的短丝带, 位于金章背面并略微外撇 */
  const ribbonMat = standard('#d94f3d', { roughness: 0.72 });
  addBox(group, 0.04, 0.1, 0.012, ribbonMat, -0.044, -0.105, -0.02, { rz: -0.16, castShadow: false });
  addBox(group, 0.04, 0.1, 0.012, ribbonMat, 0.044, -0.105, -0.02, { rz: 0.16, castShadow: false });
  const glow = addGlow(group, '#ffd166', 0.5, 0, 0, 0.03, 0.42);
  group.userData.glow = glow;
  return group;
}

export function makePickupShelf({
  accent = '#ffb454',
  frame = '#b4aea1',
  board = '#ece5d5',
  signText = '外卖暂存点',
  plainFrame = false
} = {}) {
  const group = new THREE.Group();
  const frameMat = standard(frame, { roughness: 0.46, metalness: 0.5 });
  const boardMat = standard(board, { roughness: 0.8, metalness: 0.02 });
  const darkMat = standard(frame, { roughness: 0.7, metalness: 0.25 });
  const topY = 0.96;
  const width = 2.36;
  const depth = 0.68;

  addBox(group, width, 0.09, depth, boardMat, 0, topY - 0.045, 0.02);
  addBox(group, width + 0.06, 0.035, depth + 0.06, frameMat, 0, topY - 0.11, 0.02);
  addBox(group, width - 0.1, 0.022, 0.03, glowMat(accent), 0, topY - 0.11, depth / 2 + 0.045, {
    castShadow: false,
    receiveShadow: false
  });
  for (const x of [-width / 2 + 0.12, width / 2 - 0.12]) {
    for (const z of [-0.22, 0.24]) {
      addBox(group, 0.08, topY - 0.12, 0.08, frameMat, x, (topY - 0.12) / 2, z);
    }
  }
  addBox(group, width - 0.22, 0.055, 0.5, darkMat, 0, 0.38, 0.02);
  addBox(group, width - 0.34, 0.55, 0.04, standard(frame, { roughness: 0.8 }), 0, 0.64, -0.25);

  if (!plainFrame) {
    for (const x of [-width / 2 + 0.08, width / 2 - 0.08]) {
      addBox(group, 0.09, 1.36, 0.09, frameMat, x, topY + 0.68, -0.3);
    }
    addBox(group, width + 0.06, 0.11, 0.11, frameMat, 0, topY + 1.4, -0.3);
    const sign = makeSign(signText, {
      width: 1.66,
      height: 0.33,
      bg: '#ffffff',
      fg: '#3d4452',
      border: accent,
      glow: accent,
      glowOpacity: 0.06,
      radius: 0.18
    });
    sign.position.set(0, topY + 1.08, -0.22);
    group.add(sign);
  }

  const bagColors = ['#dba044', '#d97c69', '#68a8c8'];
  const hitMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false
  });
  const slots = SLOT_X.map((x, index) => {
    const id = index + 1;
    const slot = new THREE.Group();
    slot.position.set(x, topY, 0.08);
    group.add(slot);

    const bag = makeTakeoutBag(bagColors[index % bagColors.length], '#fff2d2');
    bag.position.set(0, 0, 0);
    bag.scale.setScalar(1.2);
    bag.rotation.y = (index - 1) * -0.12;
    slot.add(bag);
    const tag = makeTag();
    bag.add(tag.mesh);

    const seal = makeSeal();
    seal.position.set(0, 0.505, 0.315);
    seal.visible = false;
    slot.add(seal);

    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.235, 12, 8), hitMaterial);
    hit.position.set(0, 0.34, 0.05);
    hit.userData = { bagId: id, part: 'bag' };
    slot.add(hit);

    const sealHit = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 6), hitMaterial);
    sealHit.position.set(0, 0.505, 0.315);
    sealHit.userData = { bagId: id, part: 'seal' };
    slot.add(sealHit);

    const hoverGlow = addGlow(slot, '#cfd8e6', 0.95, 0, 0.34, 0.05, 0);
    hoverGlow.visible = false;

    return {
      id,
      slot,
      bag,
      tag,
      seal,
      hit,
      sealHit,
      hoverGlow,
      baseY: topY
    };
  });

  /* 台面三边防滑沿: 嵌入台面 10mm, 凸出台面 24mm */
  addBox(group, width - 0.06, 0.034, 0.04, frameMat, 0, topY + 0.007, 0.33);
  for (const x of [-width / 2 + 0.034, width / 2 - 0.034]) {
    addBox(group, 0.034, 0.034, 0.58, frameMat, x, topY + 0.007, 0, { castShadow: false });
  }
  /* 下层板前沿色条 */
  addBox(group, 2.0, 0.022, 0.024, standard(accent, { roughness: 0.6 }), 0, 0.357, 0.275, {
    castShadow: false,
    receiveShadow: false
  });
  /* 两侧交叉斜撑与横杆 */
  const braceMat = standard(shade(frame, -0.2), { roughness: 0.55, metalness: 0.35 });
  for (const x of [-width / 2 + 0.12, width / 2 - 0.12]) {
    addTube(group, [x, 0.78, -0.22], [x, 0.78, 0.24], 0.014, braceMat);
    addTube(group, [x, 0.14, -0.22], [x, 0.14, 0.24], 0.014, braceMat);
    addTube(group, [x, 0.14, -0.22], [x, 0.78, 0.24], 0.011, braceMat);
    addTube(group, [x, 0.14, 0.24], [x, 0.78, -0.22], 0.011, braceMat);
  }
  /* 下层板: 备用空杯与叠好的纸袋 */
  const spareCup = makeCup('#efe6d6', shade(accent, -0.2));
  spareCup.position.set(-0.78, 0.4075, 0.06);
  spareCup.scale.setScalar(0.92);
  group.add(spareCup);
  const flatMat = standard(shade(board, -0.08), { roughness: 0.9 });
  addBox(group, 0.42, 0.03, 0.34, flatMat, 0.72, 0.421, 0.03, { castShadow: false });
  addBox(group, 0.4, 0.025, 0.32, flatMat, 0.7, 0.4485, 0.02, { ry: 0.18, castShadow: false });

  function setLabels(labels = []) {
    slots.forEach((slot, index) => {
      const bag = labels[index] || {};
      drawTag(slot.tag.context, TAG_W, TAG_H, {
        name: bag.kind?.name || '外卖',
        platform: bag.platform || '美团',
        order: index + 1
      });
      slot.tag.texture.needsUpdate = true;
    });
  }

  return {
    group,
    slots,
    setLabels,
    sign: null,
    topY,
    width,
    depth
  };
}

export function makeWatcher({
  skin = '#f1c7a3',
  hair = '#2b2534',
  outfit = '#6b8fad',
  apron = '#e9e2d4',
  accent = '#ffb454',
  hairStyle = 'bun',
  glasses = false,
  pants = '#4b5362'
} = {}) {
  const group = new THREE.Group();
  const skinMat = standard(skin, { roughness: 0.82 });
  const hairMat = standard(hair, { roughness: 0.86 });
  const outfitMat = standard(outfit, { roughness: 0.82 });
  const apronMat = new THREE.MeshStandardMaterial({
    color: apron,
    roughness: 0.88,
    metalness: 0.04,
    side: THREE.DoubleSide
  });
  const pantsMat = standard(pants, { roughness: 0.86 });
  const darkMat = standard('#5b626e', { roughness: 0.8 });
  const shoeMat = standard('#ecebe6', { roughness: 0.72 });
  const soleMat = standard('#3b3f4a', { roughness: 0.86 });
  const trimMat = standard(accent, { roughness: 0.62 });
  const whiteMat = standard('#fbfbf6', { roughness: 0.5 });

  /* 双腿: 锥形裤腿、圆头鞋与鞋底 */
  for (const x of [-0.105, 0.105]) {
    addCylinder(group, 0.068, 0.06, 0.56, pantsMat, x, 0.36, 0, { segments: 12 });
    addSphere(group, 0.075, shoeMat, x, 0.075, 0.045, { sx: 1, sy: 0.62, sz: 1.72, ws: 14, hs: 10 });
    addBox(group, 0.145, 0.032, 0.26, soleMat, x, 0.02, 0.05);
  }
  /* 胯部与圆润上身 */
  addSphere(group, 0.19, pantsMat, 0, 0.645, 0, { sx: 0.95, sy: 0.72, sz: 0.62, ws: 18, hs: 12 });
  addSphere(group, 0.255, outfitMat, 0, 0.98, 0, { sx: 0.9, sy: 1.14, sz: 0.62, ws: 22, hs: 16 });
  /* 围裙: 贴合躯干弧面的半圆筒 + 胸挡 + 腰带 + 口袋 */
  const apronShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.246, 0.46, 18, 1, true, -0.85, 1.7),
    apronMat
  );
  apronShell.position.set(0, 0.9, 0);
  apronShell.scale.set(1, 1, 0.72);
  apronShell.castShadow = true;
  apronShell.receiveShadow = true;
  group.add(apronShell);
  addBox(group, 0.2, 0.16, 0.026, apronMat, 0, 1.135, 0.148);
  addBox(group, 0.14, 0.12, 0.026, standard(shade(apron, -0.07), { roughness: 0.88 }), 0, 0.835, 0.178, {
    castShadow: false
  });
  addCylinder(group, 0.006, 0.006, 0.09, standard('#c8544a', { roughness: 0.6 }), 0.038, 0.9, 0.176, {
    rz: 0.14,
    segments: 6,
    castShadow: false
  });
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.234, 0.02, 8, 30), trimMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.set(0, 0.955, 0);
  belt.scale.set(1, 0.74, 1);
  belt.castShadow = true;
  group.add(belt);
  for (const side of [-1, 1]) {
    addTube(group, [side * 0.082, 1.205, 0.142], [side * 0.052, 1.272, 0.062], 0.012, apronMat, 6);
  }
  /* 胸牌 */
  addBox(group, 0.072, 0.05, 0.018, whiteMat, 0.058, 1.125, 0.168, { castShadow: false });
  addBox(group, 0.05, 0.014, 0.014, trimMat, 0.058, 1.11, 0.176, { castShadow: false });
  /* 衣领与颈 */
  addCylinder(group, 0.066, 0.074, 0.1, skinMat, 0, 1.27, 0, { segments: 12 });
  addCylinder(group, 0.086, 0.096, 0.045, standard(shade(apron, -0.04), { roughness: 0.86 }), 0, 1.262, 0.004, {
    segments: 14
  });

  /* 头部 */
  const head = new THREE.Group();
  head.position.set(0, 1.3, 0);
  group.add(head);
  addSphere(head, 0.158, skinMat, 0, 0.135, 0, { ws: 20, hs: 16, sx: 0.96, sy: 1.05, sz: 1 });
  for (const side of [-1, 1]) {
    addSphere(head, 0.032, skinMat, side * 0.152, 0.14, 0.005, {
      sx: 0.55,
      sy: 1.1,
      sz: 0.8,
      ws: 10,
      hs: 8
    });
    const ex = side * 0.055;
    addSphere(head, 0.029, whiteMat, ex, 0.162, 0.135, {
      sx: 1,
      sy: 0.92,
      sz: 0.55,
      ws: 12,
      hs: 8,
      castShadow: false
    });
    addSphere(head, 0.0185, standard('#241d26', { roughness: 0.4 }), ex, 0.16, 0.146, {
      sx: 1,
      sy: 1.02,
      sz: 0.5,
      ws: 10,
      hs: 8,
      castShadow: false
    });
    addSphere(head, 0.0055, new THREE.MeshBasicMaterial({ color: '#ffffff' }), ex + 0.006, 0.166, 0.155, {
      sz: 0.5,
      ws: 6,
      hs: 5,
      castShadow: false
    });
    addBox(head, 0.06, 0.014, 0.016, hairMat, ex, 0.203, 0.145, { castShadow: false, receiveShadow: false });
    addSphere(head, 0.046, hairMat, side * 0.095, 0.236, 0.128, {
      sx: 1.05,
      sy: 0.7,
      sz: 0.55,
      ws: 10,
      hs: 7,
      castShadow: false
    });
    addSphere(head, 0.046, hairMat, side * 0.032, 0.244, 0.136, {
      sx: 1.05,
      sy: 0.66,
      sz: 0.52,
      ws: 10,
      hs: 7,
      castShadow: false
    });
  }
  addSphere(head, 0.021, skinMat, 0, 0.118, 0.152, { sx: 0.85, sy: 1.15, sz: 0.95, ws: 10, hs: 8 });
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.024, 0.006, 6, 12, Math.PI),
    standard('#9a4d4d', { roughness: 0.7 })
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, 0.088, 0.145);
  smile.castShadow = false;
  head.add(smile);
  if (glasses) {
    for (const side of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.008, 6, 20), darkMat);
      rim.position.set(side * 0.057, 0.16, 0.158);
      head.add(rim);
      addBox(head, 0.012, 0.01, 0.12, darkMat, side * 0.118, 0.16, 0.1, {
        castShadow: false,
        receiveShadow: false
      });
    }
    addBox(head, 0.032, 0.008, 0.012, darkMat, 0, 0.16, 0.16, { castShadow: false, receiveShadow: false });
  }
  /* 发型: 发帽加差异发髻, 额前留碎发 */
  const hairCap = addSphere(head, 0.172, hairMat, 0, 0.175, -0.022, { ws: 20, hs: 14 });
  hairCap.scale.set(1.02, 0.86, 1.02);
  if (hairStyle === 'bun') {
    addSphere(head, 0.085, hairMat, 0, 0.285, -0.12, { ws: 14, hs: 10 });
    addCylinder(head, 0.011, 0.011, 0.24, trimMat, 0.04, 0.288, -0.035, { rz: 1.12, segments: 6 });
    addSphere(head, 0.018, trimMat, -0.068, 0.345, -0.02, { ws: 8, hs: 6 });
  } else if (hairStyle === 'ponytail') {
    addSphere(head, 0.08, hairMat, 0, 0.235, -0.17, { ws: 12, hs: 10 });
    addCylinder(head, 0.036, 0.058, 0.3, hairMat, 0, 0.06, -0.185, { rx: 0.32, segments: 10 });
    addSphere(head, 0.036, hairMat, 0, -0.085, -0.232, { ws: 10, hs: 8 });
  } else if (hairStyle === 'cap') {
    const capMat = standard(outfit, { roughness: 0.78 });
    addCylinder(head, 0.172, 0.176, 0.1, capMat, 0, 0.255, 0.005, { segments: 20 });
    addBox(head, 0.26, 0.02, 0.2, capMat, 0, 0.212, 0.19, { rx: 0.16 });
    addBox(head, 0.09, 0.05, 0.02, trimMat, 0, 0.265, 0.18, {
      castShadow: false,
      receiveShadow: false
    });
    addSphere(head, 0.02, trimMat, 0, 0.307, 0.005, { ws: 8, hs: 6 });
  } else {
    for (const side of [-1, 1]) {
      addSphere(head, 0.062, hairMat, side * 0.136, 0.13, -0.015, {
        sx: 0.74,
        sy: 1.55,
        sz: 0.95,
        ws: 12,
        hs: 10
      });
    }
    addSphere(head, 0.11, hairMat, 0, 0.08, -0.1, { sx: 1.1, sy: 1.35, sz: 0.72, ws: 14, hs: 10 });
  }

  /* 手臂: 肩部球帽 + 锥形上臂 + 袖口 + 小臂与手 */
  function makeArm(side) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.275, 1.13, 0);
    addSphere(arm, 0.078, outfitMat, -side * 0.045, 0.005, 0, { ws: 14, hs: 10 });
    addCylinder(arm, 0.06, 0.052, 0.34, outfitMat, 0, -0.16, 0, { segments: 12 });
    addCylinder(arm, 0.055, 0.055, 0.035, standard(shade(outfit, -0.2), { roughness: 0.8 }), 0, -0.315, 0, {
      segments: 12
    });
    addCylinder(arm, 0.048, 0.042, 0.2, skinMat, 0, -0.425, 0.015, { segments: 10 });
    addSphere(arm, 0.052, skinMat, 0, -0.535, 0.02, { sx: 1, sy: 0.92, sz: 1.08, ws: 12, hs: 10 });
    addSphere(arm, 0.022, skinMat, side * 0.032, -0.528, 0.055, { ws: 8, hs: 6 });
    return arm;
  }
  const armL = makeArm(-1);
  const armR = makeArm(1);
  const phone = new THREE.Group();
  addBox(phone, 0.11, 0.18, 0.022, darkMat, 0, 0, 0);
  addBox(phone, 0.09, 0.145, 0.01, glowMat('#9fdcff'), 0, 0, 0.015, {
    castShadow: false,
    receiveShadow: false
  });
  addBox(phone, 0.034, 0.008, 0.008, trimMat, 0, 0.078, 0.017, { castShadow: false });
  phone.position.set(0, -0.5, 0.09);
  phone.rotation.x = -0.5;
  armR.add(phone);
  group.add(armL);
  group.add(armR);

  armL.rotation.x = -0.22;
  armR.rotation.x = -1.0;
  return {
    group,
    head,
    armL,
    armR,
    phone,
    restArmL: -0.22,
    restArmR: -1.0,
    baseHeadY: 1.3
  };
}
