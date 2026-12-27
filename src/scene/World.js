/* Three.js 第一人称近景世界: 静态机位转头观察、点选袋子、环境角色与状态反馈 */
import * as THREE from 'three';
import { clamp } from '../core/formulas.js';
import { getGlowTexture } from './kit.js';
import { FP_CAMERA } from './fpProps.js';
import { THEME_BUILDERS } from './themes/index.js';

const THEME_META = Object.freeze({
  university: { accent: '#ffb454', particle: '#ffd27a', exposure: 0.98 },
  office: { accent: '#6fd6ff', particle: '#9fe8ff', exposure: 1.05 },
  market: { accent: '#ff7aa8', particle: '#ffb8dd', exposure: 1.08 },
  luxury: { accent: '#f5c56b', particle: '#ffe3a6', exposure: 1.08 }
});

const MAX_YAW = THREE.MathUtils.degToRad(40);
const MAX_PITCH_UP = THREE.MathUtils.degToRad(18);
const MAX_PITCH_DOWN = THREE.MathUtils.degToRad(24);

let alertTexture = null;

function getAlertTexture() {
  if (alertTexture) return alertTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.beginPath();
  ctx.arc(64, 64, 54, 0, Math.PI * 2);
  ctx.fillStyle = '#ff4d5e';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#fff5f6';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 84px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', 64, 68);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  alertTexture = texture;
  return texture;
}

function baseAngles(preset) {
  const [px, py, pz] = preset.position;
  const [tx, ty, tz] = preset.target;
  const dx = tx - px;
  const dy = ty - py;
  const dz = tz - pz;
  const length = Math.hypot(dx, dy, dz) || 1;
  return {
    yaw: Math.atan2(-dx, -dz),
    pitch: Math.asin(clamp(dy / length, -1, 1))
  };
}

export class World {
  constructor(canvas, stageElement) {
    this.canvas = canvas;
    this.stageElement = stageElement;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 50);
    this.camera.rotation.order = 'YXZ';
    this.rigs = new Map();
    this.currentId = null;
    this.currentRig = null;
    this.fxGroup = new THREE.Group();
    this.scene.add(this.fxGroup);
    this.bursts = [];

    this.time = 0;
    this.camPos = new THREE.Vector3(0, 1.56, 2.2);
    this.lookYaw = 0;
    this.lookPitch = 0;
    this.lookTarget = { yaw: 0, pitch: 0 };
    this.windowMult = 1;
    this.roundTarget = null;
    this.grab = null;
    this.miss = null;
    this.caughtFx = 0;
    this.dangerRatio = 0;
    this.alertActive = false;
    this.watcherState = 'safe';
    this.watcherVisible = false;
    this.cue = { bagId: null, state: 'hide' };
    this.reducedMotion = false;
    this.focus = { hoverBagId: null, heldBagId: null, progress: 0 };

    this.raycaster = new THREE.Raycaster();
    this.tmpVector = new THREE.Vector3();

    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    this.createParticles();
    this.bindEvents();
    this.resize();
  }

  createParticles() {
    const count = 90;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 9;
      positions[i * 3 + 1] = 0.4 + Math.random() * 4.2;
      positions[i * 3 + 2] = -2.2 + Math.random() * 5.6;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      map: getGlowTexture(),
      color: '#ffd27a',
      size: 0.05,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true
    });
    this.particles = new THREE.Points(geometry, material);
    this.particles.frustumCulled = false;
    this.scene.add(this.particles);
  }

  bindEvents() {
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', () => this.resize());
    }
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.stageElement);
    }
  }

  resize() {
    const width = Math.max(1, this.stageElement.clientWidth);
    const height = Math.max(1, this.stageElement.clientHeight);
    this.width = width;
    this.height = height;
    const aspect = width / height;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = aspect;
    /* 竖屏窄视野下拉开纵向视场,保证三只袋子都在默认画面内 */
    this.camera.fov = clamp(60 + Math.max(0, 1 - aspect) * 34, 60, 80);
    this.camera.updateProjectionMatrix();
  }

  ensureRig(sceneId) {
    if (this.rigs.has(sceneId)) return this.rigs.get(sceneId);
    const builder = THEME_BUILDERS[sceneId] || THEME_BUILDERS.university;
    const rig = builder();
    rig.slots = rig.shelf.slots;
    for (const slot of rig.slots) {
      slot.bagBaseScale = slot.bag.scale.x;
      slot.bagBaseRotY = slot.bag.rotation.y;
    }
    rig.group.visible = false;
    const watcher = rig.watcher;
    if (watcher) {
      watcher.group.rotation.y = watcher.safeYaw ?? 0;
      if (!watcher.alertMark) {
        const mark = new THREE.Sprite(new THREE.SpriteMaterial({
          map: getAlertTexture(),
          transparent: true,
          depthWrite: false,
          depthTest: false
        }));
        mark.position.set(0, 2.06, 0);
        mark.scale.set(0.36, 0.36, 1);
        mark.visible = false;
        watcher.group.add(mark);
        watcher.alertMark = mark;
      }
    }
    this.scene.add(rig.group);
    this.rigs.set(sceneId, rig);
    return rig;
  }

  cameraPreset() {
    const rig = this.currentRig;
    return (rig && rig.cameras && rig.cameras.main) || FP_CAMERA;
  }

  resetSlots() {
    const rig = this.currentRig;
    if (!rig) return;
    for (const slot of rig.slots) {
      slot.bag.visible = true;
      slot.bag.position.set(0, 0, 0);
      slot.bag.rotation.set(0, slot.bagBaseRotY, 0);
      slot.bag.scale.setScalar(slot.bagBaseScale);
      slot.seal.visible = false;
      slot.seal.position.x = 0;
      slot.seal.rotation.z = 0;
      slot.seal.userData.glow.material.opacity = 0.42;
      slot.hoverGlow.visible = false;
      slot.hoverGlow.material.opacity = 0;
      const scale = this.windowMult || 1;
      slot.hit.scale.setScalar(scale);
      slot.sealHit.scale.setScalar(scale);
    }
    this.grab = null;
    this.miss = null;
    this.cue = { bagId: null, state: 'hide' };
    this.focus = { hoverBagId: null, heldBagId: null, progress: 0 };
  }

  setTheme(sceneId) {
    const meta = THEME_META[sceneId] || THEME_META.university;
    const rig = this.ensureRig(sceneId);
    if (this.currentRig && this.currentRig !== rig) {
      this.currentRig.group.visible = false;
    }
    this.currentId = sceneId;
    this.currentRig = rig;
    rig.group.visible = true;
    this.stageElement.dataset.theme = sceneId;
    this.renderer.toneMappingExposure = meta.exposure;
    this.particles.material.color.set(meta.particle);
    this.roundTarget = null;
    this.windowMult = 1;
    this.lookYaw = 0;
    this.lookPitch = 0;
    this.lookTarget = { yaw: 0, pitch: 0 };
    this.watcherState = 'safe';
    this.watcherVisible = false;
    if (rig.watcher) rig.watcher.group.rotation.y = rig.watcher.safeYaw ?? 0;
    if (rig.watcher && rig.watcher.alertMark) rig.watcher.alertMark.visible = false;
    this.caughtFx = 0;
    this.dangerRatio = 0;
    this.alertActive = false;
    for (const light of rig.dangerLights || []) {
      light.visible = false;
      light.intensity = 0;
    }
    for (const entry of rig.alarmLights || []) {
      entry.light.visible = false;
      entry.light.intensity = 0;
    }
    this.resetSlots();
    const preset = this.cameraPreset();
    this.camPos.set(preset.position[0], preset.position[1], preset.position[2]);
    const angles = baseAngles(preset);
    this.camera.position.copy(this.camPos);
    this.camera.rotation.set(angles.pitch, angles.yaw, 0);
    this.camera.updateMatrixWorld(true);
    this.scene.updateMatrixWorld(true);
  }

  setWindow(mult) {
    this.windowMult = clamp(Number(mult) || 1, 0.8, 2.4);
    const rig = this.currentRig;
    if (!rig) return;
    for (const slot of rig.slots) {
      slot.hit.scale.setScalar(this.windowMult);
      slot.sealHit.scale.setScalar(this.windowMult);
    }
  }

  setLook(yaw, pitch) {
    this.lookTarget.yaw = clamp(Number(yaw) || 0, -MAX_YAW, MAX_YAW);
    this.lookTarget.pitch = clamp(Number(pitch) || 0, -MAX_PITCH_DOWN, MAX_PITCH_UP);
  }

  resetLook() {
    this.lookTarget.yaw = 0;
    this.lookTarget.pitch = 0;
  }

  showRound(round) {
    const rig = this.currentRig;
    if (!rig || !round) return;
    this.roundTarget = { active: true };
    if (typeof rig.shelf.setLabels === 'function') {
      rig.shelf.setLabels(round.bags || []);
    }
    this.grab = null;
    this.miss = null;
    this.cue = { bagId: null, state: 'hide' };
    this.focus = { hoverBagId: null, heldBagId: null, progress: 0 };
    for (const slot of rig.slots) {
      const bag = round.bags?.[slot.id - 1];
      slot.bag.visible = true;
      slot.bag.position.set(0, 0, 0);
      slot.bag.rotation.set(0, slot.bagBaseRotY, 0);
      slot.bag.scale.setScalar(slot.bagBaseScale);
      slot.seal.visible = Boolean(bag?.seal);
      slot.seal.position.x = 0;
      slot.seal.rotation.z = 0;
      slot.seal.userData.glow.material.opacity = 0.42;
      slot.hoverGlow.visible = false;
      slot.hoverGlow.material.opacity = 0;
    }
    this.caughtFx = 0;
  }

  clearRound() {
    this.roundTarget = null;
    this.resetSlots();
  }

  setWatcher(state) {
    if (!state) {
      this.watcherState = 'safe';
      this.watcherVisible = false;
      return;
    }
    this.watcherState = ['safe', 'warn', 'look', 'hide', 'reach'].includes(state) ? state : 'safe';
    this.watcherVisible = true;
  }

  setCue(bagId, state = 'hide') {
    this.cue = {
      bagId: Number.isInteger(bagId) && bagId > 0 ? bagId : null,
      state: ['warn', 'reach'].includes(state) ? state : 'hide'
    };
  }

  setDanger(ratio, active) {
    this.dangerRatio = clamp(Number(ratio) || 0, 0, 1);
    this.alertActive = Boolean(active);
  }

  /* 把屏幕坐标射线化,返回命中的袋子或封签 */
  pickAt(x, y) {
    const rig = this.currentRig;
    if (!rig || !this.roundTarget || !this.width || !this.height) {
      return { bagId: null, part: 'bag' };
    }
    const nx = (x / this.width) * 2 - 1;
    const ny = -(y / this.height) * 2 + 1;
    this.camera.updateMatrixWorld(true);
    this.scene.updateMatrixWorld(true);
    this.raycaster.setFromCamera({ x: nx, y: ny }, this.camera);
    const targets = [];
    for (const slot of rig.slots) {
      if (!slot.bag.visible) continue;
      targets.push(slot.hit);
      if (slot.seal.visible) targets.push(slot.sealHit);
    }
    const hits = this.raycaster.intersectObjects(targets, false);
    let fallback = null;
    for (const hit of hits) {
      const data = hit.object.userData || {};
      if (data.part === 'seal') return { bagId: data.bagId, part: 'seal' };
      if (fallback === null) fallback = { bagId: data.bagId, part: 'bag' };
    }
    return fallback || { bagId: null, part: 'bag' };
  }

  setFocus({ hoverBagId = null, heldBagId = null, progress = 0 } = {}) {
    this.focus.hoverBagId = hoverBagId;
    this.focus.heldBagId = heldBagId;
    this.focus.progress = clamp(Number(progress) || 0, 0, 1);
  }

  projectBag(bagId, extraHeight = 0.34) {
    const rig = this.currentRig;
    if (!rig) return null;
    const slot = rig.slots[Math.max(0, Math.min(rig.slots.length - 1, bagId - 1))];
    if (!slot) return null;
    this.camera.updateMatrixWorld(true);
    rig.group.updateMatrixWorld(true);
    this.tmpVector.set(0, 0.34 + extraHeight, 0.05);
    slot.slot.localToWorld(this.tmpVector);
    this.tmpVector.project(this.camera);
    return {
      x: (this.tmpVector.x * 0.5 + 0.5) * (this.width || 1),
      y: (-this.tmpVector.y * 0.5 + 0.5) * (this.height || 1),
      behind: this.tmpVector.z > 1
    };
  }

  slotWorldPosition(bagId, extraHeight = 0.34) {
    const rig = this.currentRig;
    const slot = rig ? rig.slots[Math.max(0, Math.min(rig.slots.length - 1, bagId - 1))] : null;
    const point = new THREE.Vector3();
    if (!slot) return point;
    rig.group.updateMatrixWorld(true);
    point.set(0, 0.34 + extraHeight, 0.06);
    slot.slot.localToWorld(point);
    return point;
  }

  playResult(result) {
    const rig = this.currentRig;
    if (!rig || !result) return;
    if (result.type === 'hit' || result.type === 'crit') {
      const isCrit = result.type === 'crit';
      this.grab = { t: 0, dur: isCrit ? 0.56 : 0.46, bagId: result.bagId, type: result.type };
      this.miss = null;
      const position = this.slotWorldPosition(result.bagId, 0.42);
      this.spawnBurst(position, result.type);
    } else {
      this.miss = {
        t: 0,
        dur: result.redHanded ? 0.72 : 0.5,
        bagId: result.bagId || 1,
        wrong: false,
        redHanded: Boolean(result.redHanded)
      };
      this.grab = null;
    }
  }

  playCaught() {
    this.caughtFx = 1.6;
  }

  spawnBurst(position, type) {
    const isCrit = type === 'crit';
    const count = isCrit ? 20 : 10;
    const palette = isCrit
      ? ['#ffe08a', '#ffb454', '#fff2c2', '#ff9f5b']
      : ['#ffd166', '#ffe3a0', '#f7b955'];
    const geometry = new THREE.CylinderGeometry(0.03, 0.03, 0.014, 10);
    const materials = palette.map((color) => new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 1,
      toneMapped: false
    }));
    const group = new THREE.Group();
    group.position.copy(position);
    this.fxGroup.add(group);
    const items = [];
    for (let i = 0; i < count; i += 1) {
      const mesh = new THREE.Mesh(geometry, materials[i % materials.length]);
      mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      mesh.scale.setScalar(0.72 + Math.random() * 0.5);
      group.add(mesh);
      const angle = Math.random() * Math.PI * 2;
      const power = 0.28 + Math.random() * 0.55;
      items.push({
        mesh,
        vx: Math.cos(angle) * power,
        vy: 0.95 + Math.random() * (isCrit ? 1.2 : 0.85),
        vz: Math.sin(angle) * power * 0.55 + 0.18,
        rx: (Math.random() - 0.5) * 8,
        rz: (Math.random() - 0.5) * 8
      });
    }
    const flashMaterial = new THREE.SpriteMaterial({
      map: getGlowTexture(),
      color: isCrit ? '#ffe08a' : '#ffd166',
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false
    });
    const flash = new THREE.Sprite(flashMaterial);
    const flashBase = isCrit ? 1.0 : 0.66;
    flash.scale.setScalar(flashBase);
    group.add(flash);
    this.bursts.push({
      group,
      items,
      materials,
      flash,
      flashBase,
      geometry,
      age: 0,
      life: isCrit ? 0.9 : 0.72
    });
  }

  updateBursts(delta) {
    for (let i = this.bursts.length - 1; i >= 0; i -= 1) {
      const burst = this.bursts[i];
      burst.age += delta;
      const progress = burst.age / burst.life;
      if (progress >= 1) {
        this.fxGroup.remove(burst.group);
        burst.geometry.dispose();
        burst.materials.forEach((material) => material.dispose());
        burst.flash.material.dispose();
        this.bursts.splice(i, 1);
        continue;
      }
      burst.items.forEach((item) => {
        item.vy -= 3.6 * delta;
        item.mesh.position.x += item.vx * delta;
        item.mesh.position.y += item.vy * delta;
        item.mesh.position.z += item.vz * delta;
        item.mesh.rotation.x += item.rx * delta;
        item.mesh.rotation.z += item.rz * delta;
      });
      const fade = Math.max(0, 1 - progress);
      burst.materials.forEach((material) => {
        material.opacity = fade;
      });
      burst.flash.material.opacity = 0.7 * fade;
      burst.flash.scale.setScalar(burst.flashBase * (1 + progress * 1.4));
    }
  }

  updateFocusFx() {
    const rig = this.currentRig;
    if (!rig) return;
    const focus = this.focus;
    for (const slot of rig.slots) {
      const isHeld = focus.heldBagId === slot.id;
      const isHover = !isHeld && focus.hoverBagId === slot.id;
      const isCue = this.cue.bagId === slot.id && this.cue.state !== 'hide';
      const show = !this.grab && slot.bag.visible && (isHeld || isHover || isCue);
      slot.hoverGlow.visible = show;
      if (show) {
        const cueColor = this.cue.state === 'reach' ? '#ffd166' : '#ffb454';
        slot.hoverGlow.material.color.set(
          isHeld ? '#fff1c9' : isCue ? cueColor : '#cfd8e6'
        );
        slot.hoverGlow.material.opacity = isHeld
          ? 0.3 + focus.progress * 0.34
          : isCue
            ? (this.cue.state === 'reach' ? 0.46 : 0.28)
            : 0.22;
      }
      if (!this.grab && slot.bag.visible) {
        const lift = isHeld ? focus.progress : 0;
        slot.bag.position.y = lift * 0.035;
        slot.bag.position.z = lift * 0.05;
      }
    }
  }

  updateRoundFx(delta) {
    const rig = this.currentRig;
    if (!rig) return;
    if (this.grab) {
      this.grab.t += delta;
      const k = Math.min(1, this.grab.t / this.grab.dur);
      const slot = rig.slots[this.grab.bagId - 1];
      if (slot) {
        const arc = Math.sin(Math.min(1, k * 1.15) * Math.PI);
        slot.bag.position.set(k * 0.3, arc * 0.42 + k * 0.22, k * 0.04);
        slot.bag.rotation.y = slot.bagBaseRotY + k * 3.4;
        slot.bag.scale.setScalar(slot.bagBaseScale * Math.max(0.03, 1 - k * 0.86));
        slot.seal.visible = false;
        if (k >= 1) {
          slot.bag.visible = false;
          slot.bag.scale.setScalar(0.03);
          this.grab = null;
        }
      }
    }
    if (this.miss) {
      this.miss.t += delta;
      const k = Math.min(1, this.miss.t / this.miss.dur);
      const slot = rig.slots[this.miss.bagId - 1];
      if (slot) {
        const power = this.miss.redHanded ? 1.5 : this.miss.wrong ? 1.2 : 1;
        slot.bag.position.x = Math.sin(k * Math.PI * 5) * 0.035 * (1 - k) * power;
        slot.bag.rotation.z = Math.sin(k * Math.PI * 4) * 0.08 * (1 - k) * power;
        slot.seal.position.x = Math.sin(k * Math.PI * 6) * 0.02 * (1 - k) * power;
        if (k >= 1) {
          slot.bag.position.x = 0;
          slot.bag.rotation.z = 0;
          slot.seal.position.x = 0;
          this.miss = null;
        }
      }
    }
    for (const slot of rig.slots) {
      const busy = (this.grab && this.grab.bagId === slot.id)
        || (this.miss && this.miss.bagId === slot.id);
      if (busy) continue;
      if (this.cue.bagId === slot.id && this.cue.state !== 'hide' && slot.bag.visible) {
        const reaching = this.cue.state === 'reach';
        const amp = reaching ? 0.036 : 0.016;
        const speed = reaching ? 25 : 12;
        slot.bag.position.x = Math.sin(this.time * speed) * amp;
        slot.bag.rotation.z = Math.sin(this.time * speed * 0.8) * amp * 0.9;
      } else {
        slot.bag.position.x = 0;
        slot.bag.rotation.z = 0;
        slot.seal.position.x = 0;
      }
    }
  }

  updateWatcher(delta) {
    const rig = this.currentRig;
    if (!rig || !rig.watcher) return;
    const watcher = rig.watcher;
    const rawState = this.watcherVisible ? this.watcherState : 'safe';
    const state = rawState === 'hide' ? 'safe' : rawState === 'reach' ? 'look' : rawState;
    const lookYaw = watcher.lookYaw ?? 0;
    const safeYaw = watcher.safeYaw ?? 0;
    const targetYaw = state === 'look'
      ? lookYaw
      : state === 'warn'
        ? safeYaw * 0.55 + lookYaw * 0.45
        : safeYaw;
    const damp = 1 - Math.exp(-delta * 6);
    watcher.group.rotation.y += (targetYaw - watcher.group.rotation.y) * damp;
    const headTarget = state === 'look' ? -0.04 : state === 'warn' ? 0.12 : 0.3;
    watcher.head.rotation.x += (headTarget - watcher.head.rotation.x) * damp;
    const armR = state === 'safe' ? watcher.restArmR : state === 'warn' ? -0.55 : 0.1;
    const armL = state === 'safe' ? watcher.restArmL : state === 'warn' ? -0.12 : 0.08;
    watcher.armR.rotation.x += (armR - watcher.armR.rotation.x) * damp;
    watcher.armL.rotation.x += (armL - watcher.armL.rotation.x) * damp;
    const mark = watcher.alertMark;
    if (mark) {
      const on = state === 'look';
      mark.visible = on;
      if (on) {
        const pulse = 1 + Math.sin(this.time * 7) * 0.12;
        mark.scale.set(0.36 * pulse, 0.36 * pulse, 1);
        mark.position.y = 2.02 + Math.abs(Math.sin(this.time * 3.2)) * 0.06;
        mark.material.opacity = 0.86 + Math.abs(Math.sin(this.time * 5)) * 0.14;
      }
    }
    const cat = rig.cat;
    if (cat) {
      const parts = cat.userData.parts;
      if (parts && parts.head) {
        const calm = cat.userData.calmLook ?? 0.16;
        const alertYaw = cat.userData.alertLook ?? 0.9;
        const catTarget = state === 'look' ? alertYaw : state === 'warn' ? alertYaw * 0.6 : calm;
        parts.head.rotation.y += (catTarget - parts.head.rotation.y) * damp;
      }
    }
  }

  updateLights(delta) {
    const rig = this.currentRig;
    if (!rig) return;
    const ratio = this.alertActive ? this.dangerRatio : 0;
    for (const light of rig.dangerLights || []) {
      if (ratio > 0.001) {
        light.visible = true;
        light.intensity = ratio * 4.2;
      } else {
        light.visible = false;
        light.intensity = 0;
      }
    }
    if (this.caughtFx > 0) {
      this.caughtFx = Math.max(0, this.caughtFx - delta);
      const on = this.caughtFx > 0;
      for (const entry of rig.alarmLights || []) {
        entry.light.visible = on;
        entry.light.intensity = on ? 16 : 0;
      }
    } else {
      for (const entry of rig.alarmLights || []) {
        if (entry.light.visible) {
          entry.light.visible = false;
          entry.light.intensity = 0;
        }
      }
    }
  }

  updateCamera(delta) {
    const rig = this.currentRig;
    if (!rig) return;
    const preset = this.cameraPreset();
    const damp = 1 - Math.exp(-delta * 9);
    this.camPos.x += (preset.position[0] - this.camPos.x) * damp;
    this.camPos.y += (preset.position[1] - this.camPos.y) * damp;
    this.camPos.z += (preset.position[2] - this.camPos.z) * damp;
    const lookDamp = 1 - Math.exp(-delta * 18);
    this.lookYaw += (this.lookTarget.yaw - this.lookYaw) * lookDamp;
    this.lookPitch += (this.lookTarget.pitch - this.lookPitch) * lookDamp;
    const angles = baseAngles(preset);
    this.camera.position.copy(this.camPos);
    this.camera.rotation.set(angles.pitch + this.lookPitch, angles.yaw + this.lookYaw, 0);
    this.camera.updateMatrixWorld(true);
  }

  update(delta) {
    const step = Math.min(0.05, Math.max(0, Number(delta) || 0));
    this.time += step;
    const rig = this.currentRig;
    if (!rig) return;
    if (Array.isArray(rig.updaters)) {
      for (const updater of rig.updaters) updater(this.time, step);
    }
    this.updateRoundFx(step);
    this.updateWatcher(step);
    this.updateBursts(step);
    this.updateLights(step);
    this.updateCamera(step);
    this.updateFocusFx();
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
