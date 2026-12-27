/* 场景基础套件: 程序化几何体、发光贴图、楼体立面与招牌 */
import * as THREE from 'three';

export const STAGE_R = 7.2;
const FONT_STACK = '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", "Hiragino Sans GB", sans-serif';
let sharedGlowTexture = null;

export function createRng(seed = 1) {
  let state = seed >>> 0;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function standard(color, options = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.82,
    metalness: 0.04,
    ...options
  });
}

export function glowMat(color, options = {}) {
  return new THREE.MeshBasicMaterial({
    color,
    toneMapped: false,
    ...options
  });
}

export function shade(color, amount) {
  const next = new THREE.Color(color);
  if (amount >= 0) next.lerp(new THREE.Color('#ffffff'), amount);
  else next.lerp(new THREE.Color('#6b6f76'), Math.min(1, -amount));
  return `#${next.getHexString()}`;
}

export function createCanvasTexture(width, height, draw, options = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(2, Math.round(width));
  canvas.height = Math.max(2, Math.round(height));
  const ctx = canvas.getContext('2d');
  draw(ctx, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = options.anisotropy ?? 4;
  if (options.wrapX) {
    texture.wrapS = THREE.RepeatWrapping;
  }
  if (options.wrapY) {
    texture.wrapT = THREE.RepeatWrapping;
  }
  return texture;
}

export function getGlowTexture() {
  if (!sharedGlowTexture) {
    sharedGlowTexture = createCanvasTexture(128, 128, (ctx, w, h) => {
      const gradient = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      gradient.addColorStop(0, 'rgba(255,255,255,1)');
      gradient.addColorStop(0.22, 'rgba(255,255,255,0.68)');
      gradient.addColorStop(0.58, 'rgba(255,255,255,0.18)');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
    });
  }
  return sharedGlowTexture;
}

export function addGlow(parent, color, size, x = 0, y = 0, z = 0, opacity = 0.6) {
  const material = new THREE.SpriteMaterial({
    map: getGlowTexture(),
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(size, size, 1);
  sprite.position.set(x, y, z);
  parent.add(sprite);
  return sprite;
}

export function addGroundGlow(parent, color, radius, x = 0, z = 0, opacity = 0.22) {
  const material = new THREE.MeshBasicMaterial({
    map: getGlowTexture(),
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, 0.014, z);
  mesh.renderOrder = 0;
  parent.add(mesh);
  return mesh;
}

export function addBox(parent, width, height, depth, material, x = 0, y = 0, z = 0, options = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  if (options.rx) mesh.rotation.x = options.rx;
  if (options.ry) mesh.rotation.y = options.ry;
  if (options.rz) mesh.rotation.z = options.rz;
  mesh.castShadow = options.castShadow ?? true;
  mesh.receiveShadow = options.receiveShadow ?? true;
  if (options.name) mesh.name = options.name;
  parent.add(mesh);
  return mesh;
}

export function addCylinder(parent, radiusTop, radiusBottom, height, material, x = 0, y = 0, z = 0, options = {}) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(
      radiusTop,
      radiusBottom,
      height,
      options.segments ?? 20,
      options.heightSegments ?? 1,
      options.openEnded ?? false
    ),
    material
  );
  mesh.position.set(x, y, z);
  if (options.rx) mesh.rotation.x = options.rx;
  if (options.ry) mesh.rotation.y = options.ry;
  if (options.rz) mesh.rotation.z = options.rz;
  mesh.castShadow = options.castShadow ?? true;
  mesh.receiveShadow = options.receiveShadow ?? true;
  parent.add(mesh);
  return mesh;
}

export function addSphere(parent, radius, material, x = 0, y = 0, z = 0, options = {}) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, options.ws ?? 20, options.hs ?? 14),
    material
  );
  mesh.position.set(x, y, z);
  mesh.scale.set(options.sx ?? 1, options.sy ?? 1, options.sz ?? 1);
  if (options.rx) mesh.rotation.x = options.rx;
  if (options.ry) mesh.rotation.y = options.ry;
  if (options.rz) mesh.rotation.z = options.rz;
  mesh.castShadow = options.castShadow ?? true;
  mesh.receiveShadow = options.receiveShadow ?? true;
  parent.add(mesh);
  return mesh;
}

export function addPlane(parent, width, height, material, x = 0, y = 0, z = 0, options = {}) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  mesh.position.set(x, y, z);
  if (options.rx) mesh.rotation.x = options.rx;
  if (options.ry) mesh.rotation.y = options.ry;
  if (options.rz) mesh.rotation.z = options.rz;
  mesh.castShadow = options.castShadow ?? false;
  mesh.receiveShadow = options.receiveShadow ?? false;
  parent.add(mesh);
  return mesh;
}

export function addTube(parent, start, end, radius, material, segments = 8) {
  const a = start.isVector3 ? start : new THREE.Vector3(...start);
  const b = end.isVector3 ? end : new THREE.Vector3(...end);
  const direction = new THREE.Vector3().subVectors(b, a);
  const length = direction.length();
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, length, segments),
    material
  );
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function roundedRectPath(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function makeFacadeTexture(options = {}) {
  const {
    width = 256,
    height = 512,
    base = '#d8d2c5',
    top = shade(base, 0.16),
    dark = '#b9b2a5',
    frame = 'rgba(0,0,0,0.28)',
    litColors = ['#e8eef2'],
    cols = 4,
    rows = 9,
    winW = 0.56,
    winH = 0.5,
    marginX = 0.13,
    marginTop = 0.07,
    marginBottom = 0.07,
    litRatio = 0.5,
    seed = 1,
    band = null,
    shine = true
  } = options;

  return createCanvasTexture(width, height, (ctx, w, h) => {
    const rng = createRng(seed);
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, top);
    bg.addColorStop(1, base);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    if (band) {
      ctx.fillStyle = band;
      ctx.fillRect(0, 0, w, h * 0.045);
      ctx.fillRect(0, h * 0.955, w, h * 0.045);
    }

    const usableW = w * (1 - marginX * 2);
    const usableH = h * (1 - marginTop - marginBottom);
    const cellW = usableW / cols;
    const cellH = usableH / rows;
    const gapX = cellW * (1 - winW);
    const gapY = cellH * (1 - winH);

    for (let col = 0; col <= cols; col += 1) {
      const x = w * marginX + col * cellW;
      ctx.fillStyle = 'rgba(0,0,0,0.10)';
      ctx.fillRect(x - 1, h * marginTop, 2, usableH);
    }

    for (let row = 0; row < rows; row += 1) {
      const rowY = h * marginTop + row * cellH;
      for (let col = 0; col < cols; col += 1) {
        const wx = w * marginX + col * cellW + gapX / 2;
        const wy = rowY + gapY / 2;
        const ww = cellW * winW;
        const wh = cellH * winH;
        const isLit = rng() < litRatio;
        const radius = Math.min(ww, wh) * 0.12;
        roundedRectPath(ctx, wx, wy, ww, wh, radius);
        if (isLit) {
          const color = litColors[Math.floor(rng() * litColors.length)];
          const glow = ctx.createLinearGradient(0, wy, 0, wy + wh);
          glow.addColorStop(0, color);
          glow.addColorStop(1, shade(color, 0.22));
          ctx.fillStyle = glow;
          ctx.fill();
          if (rng() < 0.42) {
            ctx.fillStyle = 'rgba(8,12,24,0.30)';
            const shadeH = wh * (0.18 + rng() * 0.28);
            roundedRectPath(ctx, wx + 1, wy + 1, ww - 2, shadeH, radius * 0.7);
            ctx.fill();
          }
          if (shine && rng() < 0.3) {
            ctx.fillStyle = 'rgba(255,255,255,0.2)';
            ctx.fillRect(wx + ww * 0.1, wy + wh * 0.12, ww * 0.12, wh * 0.72);
          }
        } else {
          const off = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
          off.addColorStop(0, shade(dark, 0.14));
          off.addColorStop(0.5, dark);
          off.addColorStop(1, shade(dark, 0.06));
          ctx.fillStyle = off;
          ctx.fill();
          if (rng() < 0.22) {
            ctx.fillStyle = 'rgba(120,170,220,0.10)';
            ctx.fillRect(wx + ww * 0.62, wy + 1, ww * 0.18, wh - 2);
          }
        }
        ctx.lineWidth = Math.max(1, w * 0.006);
        ctx.strokeStyle = frame;
        roundedRectPath(ctx, wx, wy, ww, wh, radius);
        ctx.stroke();
      }
      if (row < rows - 1) {
        ctx.fillStyle = 'rgba(255,255,255,0.035)';
        ctx.fillRect(0, rowY + cellH - 1, w, 2);
      }
    }

    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(0, 0, w, h * 0.025);
    ctx.fillRect(0, h * 0.975, w, h * 0.025);
  });
}

export function facadeMaterial(options = {}) {
  const texture = makeFacadeTexture(options);
  return new THREE.MeshStandardMaterial({
    map: texture,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: texture,
    emissiveIntensity: options.emissiveIntensity ?? 0.42,
    roughness: 0.86,
    metalness: 0.05
  });
}

export function addTower(parent, options = {}) {
  const {
    x = 0,
    z = 0,
    y = 0,
    w = 3,
    d = 2,
    h = 5,
    cols = 4,
    rows = 8,
    seed = 1,
    sideCols = Math.max(2, Math.round(cols * d / w)),
    roof = null,
    emissiveIntensity = 0.42
  } = options;

  const frontMat = facadeMaterial({ ...options, cols, rows, seed, emissiveIntensity });
  const backMat = facadeMaterial({ ...options, cols, rows, seed: seed + 31, emissiveIntensity });
  const sideMat = facadeMaterial({
    ...options,
    cols: sideCols,
    rows,
    seed: seed + 53,
    emissiveIntensity
  });
  const topMat = standard(roof || shade(options.base || '#1c2740', -0.25), {
    roughness: 0.9,
    metalness: 0.08
  });
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    [sideMat, sideMat, topMat, topMat, frontMat, backMat]
  );
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function makeSign(text, options = {}) {
  const {
    width = 2.4,
    height = 0.6,
    bg = '#ffffff',
    fg = '#3d4452',
    border = null,
    glow = '#e0a13c',
    glowOpacity = 0.06,
    showGlow = true,
    vertical = false,
    radius = 0.16,
    fontWeight = 900,
    borderWidth = 0.04,
    lines = null,
    shadow = true,
    padding = 0.09
  } = options;

  const pxPerUnit = 220;
  const canvasW = Math.min(1024, Math.max(128, Math.round(width * pxPerUnit)));
  const canvasH = Math.min(1280, Math.max(96, Math.round(height * pxPerUnit)));

  const texture = createCanvasTexture(canvasW, canvasH, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    if (bg) {
      ctx.fillStyle = bg;
      roundedRectPath(ctx, w * 0.012, h * 0.025, w * 0.976, h * 0.95, Math.min(w, h) * radius);
      ctx.fill();
    }
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = Math.max(2, Math.min(w, h) * borderWidth);
      roundedRectPath(
        ctx,
        w * 0.035,
        h * 0.07,
        w * 0.93,
        h * 0.86,
        Math.min(w, h) * radius * 0.8
      );
      ctx.stroke();
    }

    const fontFamily = `${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fg;
    if (shadow) {
      ctx.shadowColor = glow;
      ctx.shadowBlur = Math.min(w, h) * 0.14;
    }

    if (vertical) {
      const chars = [...String(text)].filter((char) => char.trim() !== '');
      const usable = h * 0.84;
      const step = usable / Math.max(1, chars.length);
      const fontPx = Math.min(w * 0.62, step * 0.84);
      ctx.font = `${fontWeight} ${fontPx}px ${fontFamily}`;
      const startY = h * 0.08 + step / 2;
      chars.forEach((char, index) => {
        ctx.fillText(char, w / 2, startY + index * step + fontPx * 0.04);
      });
    } else {
      const items = Array.isArray(lines) ? lines : String(text).split('\n');
      const usableW = w * (1 - padding * 2);
      const usableH = h * (1 - padding * 2);
      const lineHeight = usableH / items.length;
      const longest = Math.max(1, ...items.map((item) => [...item].length));
      const fontPx = Math.min(lineHeight * 0.74, usableW / (longest * 1.02));
      ctx.font = `${fontWeight} ${fontPx}px ${fontFamily}`;
      const startY = h * padding + lineHeight / 2;
      items.forEach((item, index) => {
        ctx.fillText(item, w / 2, startY + index * lineHeight + fontPx * 0.04);
      });
    }
  });

  const group = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    toneMapped: false,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  plane.renderOrder = 2;
  group.add(plane);
  if (showGlow && glow) {
    const size = Math.max(width, height) * 1.45;
    addGlow(group, glow, size, 0, 0, -0.05, glowOpacity);
  }
  group.userData.width = width;
  group.userData.height = height;
  return group;
}

export function makeTicker(text, options = {}) {
  const {
    width = 2.4,
    height = 0.32,
    fg = '#3d4452',
    bg = '#ffffff',
    border = '#d0c7b4',
    speed = 0.05
  } = options;
  const canvasW = 1024;
  const canvasH = Math.max(64, Math.round(1024 * height / width));
  const texture = createCanvasTexture(canvasW, canvasH, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = border;
    ctx.lineWidth = 4;
    ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.fillStyle = fg;
    ctx.font = `800 ${Math.round(h * 0.56)}px ${FONT_STACK}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const unit = `${text}   ·   `;
    const unitWidth = ctx.measureText(unit).width;
    for (let x = 0; x < w + unitWidth; x += unitWidth) {
      ctx.fillText(unit, x, h / 2 + 1);
    }
  }, { wrapX: true });
  const material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  mesh.userData.scrollSpeed = speed;
  return mesh;
}

export function makeStage({ ground, base, rim, accent = null, innerRing = null }) {
  const group = new THREE.Group();
  const baseMat = standard(base, { roughness: 0.7, metalness: 0.24 });
  addCylinder(group, STAGE_R, STAGE_R - 0.42, 0.92, baseMat, 0, -0.48, 0, {
    segments: 88,
    castShadow: false,
    receiveShadow: true
  });
  const groundMat = standard(ground, { roughness: 0.93, metalness: 0.02 });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(STAGE_R, 88), groundMat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.004;
  disc.receiveShadow = true;
  group.add(disc);

  const rimMat = glowMat(rim);
  const rimGlowMat = new THREE.MeshBasicMaterial({
    color: rim,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  });
  const torus = new THREE.Mesh(new THREE.TorusGeometry(STAGE_R - 0.015, 0.05, 8, 140), rimMat);
  torus.rotation.x = Math.PI / 2;
  torus.position.y = 0.025;
  group.add(torus);
  const torusHalo = new THREE.Mesh(new THREE.TorusGeometry(STAGE_R + 0.03, 0.17, 8, 140), rimGlowMat);
  torusHalo.rotation.x = Math.PI / 2;
  torusHalo.position.y = -0.01;
  group.add(torusHalo);

  if (innerRing) {
    const ringMat = new THREE.MeshBasicMaterial({
      color: innerRing,
      transparent: true,
      opacity: 0.42,
      toneMapped: false,
      depthWrite: false
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.245, 96), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0.35, 0.018, 1.15);
    ring.renderOrder = 1;
    group.add(ring);
    const ringOuter = new THREE.Mesh(new THREE.RingGeometry(3.05, 3.08, 96), ringMat.clone());
    ringOuter.material.opacity = 0.18;
    ringOuter.rotation.x = -Math.PI / 2;
    ringOuter.position.set(0.35, 0.018, 1.15);
    ringOuter.renderOrder = 1;
    group.add(ringOuter);
  }

  if (accent) {
    addGroundGlow(group, accent, 2.8, 0.3, 1.5, 0.12);
  }
  return group;
}

export function addHemisphere(parent, sky, ground, intensity = 1) {
  const light = new THREE.HemisphereLight(sky, ground, intensity);
  parent.add(light);
  return light;
}

export function addDirectional(parent, color, intensity, position = [6, 11, 8], options = {}) {
  const light = new THREE.DirectionalLight(color, intensity);
  light.position.set(position[0], position[1], position[2]);
  const bounds = options.bounds ?? 9;
  if (options.shadow !== false) {
    light.castShadow = true;
    light.shadow.mapSize.set(options.shadowSize ?? 2048, options.shadowSize ?? 2048);
    light.shadow.camera.left = -bounds;
    light.shadow.camera.right = bounds;
    light.shadow.camera.top = bounds;
    light.shadow.camera.bottom = -bounds;
    light.shadow.camera.near = 0.5;
    light.shadow.camera.far = 38;
    light.shadow.bias = -0.0006;
    light.shadow.normalBias = 0.05;
  }
  parent.add(light);
  parent.add(light.target);
  return light;
}

export function addPoint(parent, color, intensity, position = [0, 3, 0], options = {}) {
  const light = new THREE.PointLight(
    color,
    intensity,
    options.distance ?? 10,
    options.decay ?? 2
  );
  light.position.set(position[0], position[1], position[2]);
  parent.add(light);
  return light;
}

export function addHangingBulbs(parent, start, end, count, color = '#ffd58a', sag = 0.45, radius = 0.075) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const wireMat = standard('#15131c', { roughness: 0.6 });
  const points = [];
  for (let i = 0; i <= 20; i += 1) {
    const t = i / 20;
    const point = new THREE.Vector3().lerpVectors(a, b, t);
    point.y -= sag * Math.sin(Math.PI * t);
    points.push(point);
  }
  const curve = new THREE.CatmullRomCurve3(points);
  const wire = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 36, 0.012, 5, false),
    wireMat
  );
  parent.add(wire);
  const bulbMat = glowMat(color);
  for (let i = 0; i < count; i += 1) {
    const t = (i + 0.9) / (count + 0.8);
    const point = curve.getPoint(t);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 10), bulbMat);
    bulb.position.copy(point);
    bulb.position.y -= radius * 0.9;
    parent.add(bulb);
    addGlow(parent, color, radius * 9, point.x, point.y - radius, point.z, 0.35);
  }
}
