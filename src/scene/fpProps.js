/* 第一人称近景道具: 取餐架、带平台贴纸的外卖袋、金色封签与值班角色 */
import * as THREE from 'three';
import {
  addBox,
  addCylinder,
  addGlow,
  addSphere,
  glowMat,
  makeSign,
  standard
} from './kit.js';
import { makeTakeoutBag } from './props.js';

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
  const style = PLATFORM_STYLE[platform] || PLATFORM_STYLE['美团'];
  context.clearRect(0, 0, width, height);
  context.fillStyle = '#fff8e8';
  context.fillRect(0, 0, width, height);
  context.fillStyle = style.color;
  context.fillRect(0, 0, width, 56);
  context.fillStyle = style.ink;
  context.font = '800 34px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(platform, width / 2, 30);
  context.strokeStyle = 'rgba(20, 16, 8, 0.35)';
  context.lineWidth = 4;
  context.strokeRect(2, 2, width - 4, height - 4);
  context.fillStyle = '#7a6a55';
  context.font = '700 24px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
  context.textAlign = 'center';
  context.fillText('今日外卖', width / 2, 92);
  context.fillStyle = '#15120c';
  context.font = '900 48px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
  context.fillText(String(name).slice(0, 5), width / 2, 142);
}

function makeTag() {
  const canvas = document.createElement('canvas');
  canvas.width = TAG_W;
  canvas.height = TAG_H;
  const context = canvas.getContext('2d');
  drawTag(context, TAG_W, TAG_H, { name: '外卖', platform: '美团' });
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
  const discMat = standard('#ffd166', {
    roughness: 0.32,
    metalness: 0.55,
    emissive: '#ffb02e',
    emissiveIntensity: 0.42
  });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.024, 24), discMat);
  disc.rotation.x = Math.PI / 2;
  group.add(disc);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.075, 0.012, 8, 28),
    glowMat('#fff1c2')
  );
  group.add(ring);
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.03, 6),
    glowMat('#b3560a')
  );
  core.rotation.x = Math.PI / 2;
  group.add(core);
  const ribbonMat = standard('#d84a3a', { roughness: 0.7 });
  addBox(group, 0.042, 0.12, 0.012, ribbonMat, -0.036, -0.115, 0);
  addBox(group, 0.042, 0.12, 0.012, ribbonMat, 0.036, -0.115, 0);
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

  function setLabels(labels = []) {
    slots.forEach((slot, index) => {
      const bag = labels[index] || {};
      drawTag(slot.tag.context, TAG_W, TAG_H, {
        name: bag.kind?.name || '外卖',
        platform: bag.platform || '美团'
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
  const apronMat = standard(apron, { roughness: 0.88 });
  const pantsMat = standard(pants, { roughness: 0.86 });
  const darkMat = standard('#5b626e', { roughness: 0.8 });

  for (const x of [-0.115, 0.115]) {
    addBox(group, 0.145, 0.62, 0.17, pantsMat, x, 0.34, 0);
    addBox(group, 0.16, 0.075, 0.24, darkMat, x, 0.045, 0.035);
  }
  addBox(group, 0.46, 0.56, 0.27, outfitMat, 0, 0.92, 0);
  addBox(group, 0.36, 0.44, 0.035, apronMat, 0, 0.87, 0.15);
  addBox(group, 0.38, 0.05, 0.04, glowMat(accent), 0, 1.095, 0.16, {
    castShadow: false,
    receiveShadow: false
  });
  addCylinder(group, 0.075, 0.085, 0.09, skinMat, 0, 1.245, 0, { segments: 12 });

  const head = new THREE.Group();
  head.position.set(0, 1.3, 0);
  group.add(head);
  addSphere(head, 0.158, skinMat, 0, 0.135, 0, { ws: 18, hs: 14 });
  for (const x of [-0.057, 0.057]) {
    addSphere(head, 0.023, darkMat, x, 0.155, 0.142, { ws: 8, hs: 6, castShadow: false });
    addBox(head, 0.07, 0.014, 0.014, hairMat, x, 0.205, 0.143, { castShadow: false, receiveShadow: false });
  }
  addBox(head, 0.07, 0.013, 0.02, standard('#b85f5f', { roughness: 0.7 }), 0, 0.075, 0.145, {
    castShadow: false,
    receiveShadow: false
  });
  if (glasses) {
    for (const x of [-0.058, 0.058]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.009, 6, 18), darkMat);
      rim.position.set(x, 0.155, 0.156);
      head.add(rim);
    }
    addBox(head, 0.034, 0.01, 0.012, darkMat, 0, 0.155, 0.158, { castShadow: false, receiveShadow: false });
  }
  const hairCap = addSphere(head, 0.172, hairMat, 0, 0.175, -0.022, { ws: 18, hs: 14 });
  hairCap.scale.set(1.02, 0.86, 1.02);
  if (hairStyle === 'bun') {
    addSphere(head, 0.085, hairMat, 0, 0.285, -0.12, { ws: 12, hs: 10 });
    addCylinder(head, 0.035, 0.04, 0.32, accent ? glowMat(accent) : hairMat, 0.195, 0.16, -0.02, {
      rz: 0.5,
      segments: 8
    });
  } else if (hairStyle === 'ponytail') {
    addSphere(head, 0.08, hairMat, 0, 0.235, -0.17, { ws: 12, hs: 10 });
    addBox(head, 0.11, 0.3, 0.1, hairMat, 0, 0.02, -0.175, { rx: 0.25 });
  } else if (hairStyle === 'cap') {
    const capMat = standard(outfit, { roughness: 0.78 });
    addCylinder(head, 0.172, 0.176, 0.1, capMat, 0, 0.255, 0.005, { segments: 20 });
    addBox(head, 0.24, 0.022, 0.18, capMat, 0, 0.222, 0.18);
    addBox(head, 0.09, 0.05, 0.02, glowMat(accent), 0, 0.265, 0.18, {
      castShadow: false,
      receiveShadow: false
    });
  } else {
    addBox(head, 0.28, 0.1, 0.24, hairMat, 0, 0.22, 0, { castShadow: false });
  }

  const armL = new THREE.Group();
  armL.position.set(-0.3, 1.16, 0);
  addBox(armL, 0.115, 0.36, 0.13, outfitMat, 0, -0.16, 0);
  addBox(armL, 0.1, 0.2, 0.11, skinMat, 0, -0.41, 0.01);
  group.add(armL);
  const armR = new THREE.Group();
  armR.position.set(0.3, 1.16, 0);
  addBox(armR, 0.115, 0.36, 0.13, outfitMat, 0, -0.16, 0);
  addBox(armR, 0.1, 0.2, 0.11, skinMat, 0, -0.41, 0.01);
  const phone = new THREE.Group();
  addBox(phone, 0.11, 0.18, 0.022, darkMat, 0, 0, 0);
  addBox(phone, 0.09, 0.145, 0.01, glowMat('#9fdcff'), 0, 0, 0.015, {
    castShadow: false,
    receiveShadow: false
  });
  phone.position.set(0, -0.5, 0.09);
  phone.rotation.x = -0.5;
  armR.add(phone);
  group.add(armR);

  armL.rotation.x = -0.25;
  armR.rotation.x = -1.05;
  return {
    group,
    head,
    armL,
    armR,
    phone,
    restArmL: -0.25,
    restArmR: -1.05,
    baseHeadY: 1.3
  };
}
