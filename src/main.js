/* 应用入口: 组装本地存档、班次引擎、音频、3D 世界与界面,并在无 WebGL 时降级运行 */
import './styles.css';
import { GameState } from './core/state.js';
import { GameEngine } from './core/engine.js';
import { AudioEngine } from './core/audio.js';
import { World } from './scene/World.js';
import { AppUI } from './ui/app.js';
import { installWebGuards } from './ui/webGuard.js';

function canUseWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext
      && (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

function createWorld(canvas, stage) {
  if (!canUseWebGL()) return null;
  try {
    return new World(canvas, stage);
  } catch (error) {
    console.warn('[world] 3D 场景初始化失败,已切换为无 3D 模式', error);
    return null;
  }
}

function bootstrap() {
  installWebGuards();
  const app = document.getElementById('app');
  const stage = document.getElementById('stage');
  const canvas = document.getElementById('world');
  const fallback = document.getElementById('webglFallback');
  if (!app || !stage || !canvas) return;

  const state = new GameState();
  const engine = new GameEngine(state);
  const audio = new AudioEngine(state.data.soundOn);
  const world = createWorld(canvas, stage);

  if (!world) {
    stage.classList.add('is-flat');
    canvas.hidden = true;
    if (fallback) fallback.hidden = false;
  }

  const ui = new AppUI({ state, engine, audio, world });
  ui.init();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
