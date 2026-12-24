/* 主界面控制器: 双阵营界面、搜-打-撤与守点抓现行、背包处置、折叠通知与状态机/存档/音频/世界对接 */
import { DESIGN } from '../config/design.js';
import { FACTIONS, getFaction } from '../config/factions.js';
import { getRoles } from '../config/roles.js';
import { getScenes, getSceneMap } from '../config/scenes.js';
import { getUpgrades } from '../config/upgrades.js';
import { ATTRIBUTE_INFO, TRAITS } from '../config/loot.js';
import { PHASES } from '../core/engine.js';
import {
  clamp,
  describeUpgrade,
  getFoodAttrGain,
  getFoodNutrition,
  getInspectionChance,
  getModifiers,
  getNextUnlockInfo,
  getSaleDetectChance,
  getSaleValue,
  getUpgradeCost,
  getUpgradeLevel,
  isAutoUnlocked,
  isItemEdible,
  isSceneUnlocked
} from '../core/formulas.js';
import {
  formatDuration,
  formatExact,
  formatMultiplier,
  formatNumber,
  formatPercent
} from '../core/format.js';
import { icon, hydrateIcons } from './icons.js';

const LOOK_YAW_RAD = (40 * Math.PI) / 180;
const LOOK_UP_RAD = (18 * Math.PI) / 180;
const LOOK_DOWN_RAD = (24 * Math.PI) / 180;
const DRAG_LOOK_X = 0.0029;
const DRAG_LOOK_Y = 0.0023;
const KEY_LOOK_YAW = 2.0;
const KEY_LOOK_PITCH = 1.3;
const HOLD_RING_CIRCUMFERENCE = 2 * Math.PI * 26;
const DRAG_CANCEL_PX = 12;
const LOOK_KEY_CODES = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'KeyA',
  'KeyD',
  'KeyW',
  'KeyS'
]);

const WATCHER_TEXT = Object.freeze({
  thief: Object.freeze({
    safe: '没往这边看',
    warn: '要回头了',
    look: '正盯着这边'
  }),
  catcher: Object.freeze({
    hide: '贼影没露头',
    warn: '贼影在靠近',
    reach: '正在伸手!'
  })
});

const FACTION_LABELS = Object.freeze({
  thief: Object.freeze({
    start: '开始搜点',
    startHungry: '饿得没劲',
    startAuto: '开始代班',
    auto: '自动代班',
    takeover: '接管代班',
    stopAuto: '停止代班',
    cashOut: '撤离',
    propLabel: '本轮估值',
    comboLabel: '连击',
    progressLabel: '进度',
    resourceLabel: '饱食度',
    alertLabel: '警戒',
    lootLabel: '本轮战利品',
    watcherLabel: '视线',
    blocked: '饱食度太低,先撤离吃份外卖再出发',
    takeoverToast: '已接管,按住袋子直接拿',
    cashOutToast: '已接管,按住袋子直接拿'
  }),
  catcher: Object.freeze({
    start: '开始值守',
    startHungry: '精力不足',
    startAuto: '开始搭档值守',
    auto: '自动搭档',
    takeover: '亲自盯梢',
    stopAuto: '停止搭档',
    cashOut: '交班',
    propLabel: '本轮绩效',
    comboLabel: '连抓',
    progressLabel: '值守',
    resourceLabel: '精力',
    alertLabel: '失职',
    lootLabel: '已抓获',
    watcherLabel: '贼影',
    blocked: '精力见底,先吃份盒饭再值守',
    takeoverToast: '已亲自盯梢,按住有动静的袋子抓现行'
  })
});

function factionLabels(faction) {
  return FACTION_LABELS[faction === 'catcher' ? 'catcher' : 'thief'];
}

function missLabel(result) {
  if (result.faction === 'catcher') {
    if (result.reason === 'escaped') return '没抓住,被溜走';
    if (result.reason === 'slipped') return '搭档走神';
    if (result.reason === 'timeout') return '超时放走';
    return '失手';
  }
  if (result.reason === 'timeout') return '超时空手';
  if (result.reason === 'spotcheck') return '被折返的人撞见';
  if (result.reason === 'seen') return '被盯着时还动手';
  if (result.reason === 'slipped') return '代班手滑';
  return '失手';
}

function freshnessLabel(value) {
  const freshness = clamp(Number(value) || 0, 0, 1);
  if (freshness >= 0.85) return '刚出锅';
  if (freshness >= 0.6) return '还热乎';
  if (freshness >= 0.35) return '有点凉';
  if (freshness >= DESIGN.MIN_EDIBLE_FRESHNESS) return '快不新鲜';
  return '已放坏';
}

export class AppUI {
  constructor({ state, engine, audio, world }) {
    this.state = state;
    this.engine = engine;
    this.audio = audio;
    this.world = world;

    const $ = (id) => document.getElementById(id);
    this.app = $('app');
    this.stage = $('stage');
    this.canvas = $('world');
    this.stageSceneName = $('stageSceneName');
    this.panelBtn = $('panelBtn');
    this.panelCloseBtn = $('panelCloseBtn');
    this.sheetBackdrop = $('sheetBackdrop');
    this.sidePanel = $('sidePanel');
    this.soundBtn = $('soundBtn');
    this.themeBtn = $('themeBtn');
    this.helpBtn = $('helpBtn');
    this.factionMark = $('factionMark');
    this.factionTag = $('factionTag');
    this.factionBar = $('factionBar');
    this.factionNote = $('factionNote');
    this.mealBtn = $('mealBtn');
    this.satiationLabel = $('satiationLabel');
    this.hudEarnedLabel = $('hudEarnedLabel');
    this.hudComboLabel = $('hudComboLabel');
    this.hudProgressLabel = $('hudProgressLabel');
    this.hudSatiationLabel = $('hudSatiationLabel');
    this.hudAlertLabel = $('hudAlertLabel');
    this.lootChipLabel = $('lootChipLabel');
    this.watcherChipLabel = $('watcherChipLabel');
    this.walletCard = $('walletCard');
    this.walletValue = $('walletValue');
    this.mobileWalletValue = $('mobileWalletValue');
    this.progressLabel = $('progressLabel');
    this.progressValue = $('progressValue');
    this.progressBar = $('progressBar');
    this.progressTrack = $('progressTrack');
    this.panelSatiation = $('panelSatiation');
    this.tabs = Array.from(document.querySelectorAll('.tab[data-tab]'));
    this.tabBtnBackpack = $('tabBtnBackpack');
    this.shiftLock = $('shiftLock');
    this.panelBody = $('panelBody');
    this.tabView = $('tabView');
    this.idleBar = $('idleBar');
    this.autoToggle = $('autoToggle');
    this.autoToggleText = $('autoToggleText');
    this.startBtn = $('startBtn');
    this.startBtnLabel = $('startBtnLabel');
    this.shiftHud = $('shiftHud');
    this.hudEarned = $('hudEarned');
    this.hudCombo = $('hudCombo');
    this.hudComboBonus = $('hudComboBonus');
    this.hudProgress = $('hudProgress');
    this.hudSatiation = $('hudSatiation');
    this.alertPips = $('alertPips');
    this.hudAlertChip = $('hudAlertChip');
    this.lootChip = $('lootChip');
    this.lootChipValue = $('lootChipValue');
    this.watcherChip = $('watcherChip');
    this.watcherText = $('watcherText');
    this.riskChip = $('riskChip');
    this.riskText = $('riskText');
    this.takeoverBtn = $('takeoverBtn');
    this.cashOutBtn = $('cashOutBtn');
    this.stageFlash = $('stageFlash');
    this.floatLayer = $('floatLayer');
    this.dangerOverlay = $('dangerOverlay');
    this.aimHint = $('aimHint');
    this.tagLoupe = $('tagLoupe');
    this.loupeBag = $('loupeBag');
    this.loupePlatform = $('loupePlatform');
    this.loupeName = $('loupeName');
    this.holdRing = $('holdRing');
    this.holdRingProgress = $('holdRingProgress');
    this.noticeStack = $('noticeStack');
    this.toastLayer = $('toastLayer');
    this.modalRoot = $('modalRoot');

    this.activeTab = 'scenes';
    this.mode = 'idle';
    this.modalOpen = false;
    this.modalType = null;
    this.pauseGameplay = false;
    this.panelOpen = false;
    this.mobileQuery = window.matchMedia('(max-width: 900px)');
    this.knownUnlocked = new Set(
      getScenes(this.state.data.faction)
        .filter((scene) => isSceneUnlocked(scene, this.state.data))
        .map((scene) => scene.id)
    );
    this.lastWallet = this.state.data.wallet;
    this.flashTimer = null;
    this.reducedMotion = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.holdBag = null;
    this.hoverBag = null;
    this.keyBag = null;
    this.pointer = null;
    this.lookTarget = { yaw: 0, pitch: 0 };
    this.lookKeys = new Set();
    this.lastAim = { bagId: null, part: 'bag' };
    this.lastWatcherState = null;
    this.lastChipWatcher = '';
    this.hintKey = '';
    this.lastHoldPct = -1;
    this.lastLootText = '';
    this.lastSealHidden = null;
    this.lastRiskHidden = null;
    this.lastOverlayLevel = -1;
    this.lastLoupeKey = '';
    this.lastTakeoverHidden = false;
    this.lastRingBag = null;
    this.lastCashLabel = '';
    this.lastCashDisabled = null;
    this.hintText = undefined;
    this.hintTone = undefined;
    this.sellConfirmTimer = null;
    this.sellConfirmId = null;
    this.externalCheckMs = 0;
    this.lastSatiationText = '';

    this.onShiftLeave = this.onShiftLeave.bind(this);
    this.onStateChanged = this.onStateChanged.bind(this);
    this.onAutoChange = this.onAutoChange.bind(this);
    this.onViewportChange = this.onViewportChange.bind(this);
    this.onResize = this.onResize.bind(this);
  }

  init() {
    hydrateIcons(document);
    this.setupAuthors();
    this.applyThemeMode();
    this.bindEvents();
    this.bindEngineEvents();
    this.bindPointerControl();
    this.applyFactionUI();
    this.setMode('idle');
    this.refreshAll();
    this.syncPanelForViewport();
    this.enterSession();
    this.startLoop();
  }

  setupAuthors() {
    document.title = DESIGN.APP_TITLE;
    const brandTitle = document.getElementById('brandTitle');
    if (brandTitle) brandTitle.textContent = DESIGN.APP_SHORT_TITLE;
    document.querySelectorAll('[data-author-link], #authorLink').forEach((link) => {
      link.textContent = DESIGN.AUTHOR.name;
      link.href = DESIGN.AUTHOR.url;
    });
  }

  bindEngineEvents() {
    this.engine.addEventListener('shift-start', (event) => this.onShiftStart(event.detail));
    this.engine.addEventListener('shift-event', (event) => this.pushNotice(event.detail));
    this.engine.addEventListener('shift-blocked', () => {
      this.showToast(factionLabels(this.state.data.faction).blocked, 'warn');
    });
    this.engine.addEventListener('round-start', (event) => this.onRoundStart(event.detail));
    this.engine.addEventListener('attempt', (event) => this.onAttempt(event.detail));
    this.engine.addEventListener('shift-end', (event) => this.onShiftEnd(event.detail));
    this.engine.addEventListener('shift-leave', this.onShiftLeave);
    this.engine.addEventListener('state-changed', this.onStateChanged);
    this.engine.addEventListener('auto-change', this.onAutoChange);
  }

  bindEvents() {
    this.tabs.forEach((tabButton) => {
      tabButton.addEventListener('click', () => {
        if (this.mode !== 'idle') return;
        const tab = tabButton.dataset.tab;
        if (tab === this.activeTab) return;
        this.ensureAudio();
        this.audio.play('click');
        this.setActiveTab(tab, true);
      });
    });

    this.tabView.addEventListener('click', (event) => {
      const sceneCard = event.target.closest('.scene-card');
      if (sceneCard) {
        this.handleSceneClick(sceneCard.dataset.sceneId);
        return;
      }
      const roleCard = event.target.closest('.role-card');
      if (roleCard) {
        this.handleRoleClick(roleCard.dataset.roleId);
        return;
      }
      const buyButton = event.target.closest('[data-buy-upgrade]');
      if (buyButton) {
        this.handleBuy(buyButton.dataset.buyUpgrade);
        return;
      }
      const sellButton = event.target.closest('[data-sell]');
      if (sellButton) {
        this.handleBackpackAction('sell', sellButton.dataset.sell, sellButton);
        return;
      }
      const eatButton = event.target.closest('[data-eat]');
      if (eatButton) {
        this.handleBackpackAction('eat', eatButton.dataset.eat, eatButton);
      }
    });

    this.startBtn.addEventListener('click', () => {
      if (this.engine.phase !== PHASES.IDLE) return;
      this.ensureAudio();
      const auto = Boolean(this.state.data.autoEnabled && isAutoUnlocked(this.state.data));
      this.startBtn.blur();
      this.engine.startShift({ fromAuto: auto });
    });

    this.autoToggle.addEventListener('click', () => this.handleAutoToggle());

    this.takeoverBtn.addEventListener('click', () => {
      this.takeoverBtn.blur();
      if (!this.engine.isAutoControlling()) return;
      this.ensureAudio();
      this.audio.play('toggle');
      this.engine.takeOverActiveShift();
      this.resetPointerState();
      this.showToast(factionLabels(this.state.data.faction).takeoverToast, 'info');
    });

    this.cashOutBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      if (!this.engine.isShiftActive()) return;
      this.ensureAudio();
      this.audio.play('click');
      this.resetPointerState();
      if (this.engine.isAutoControlling()) this.engine.stopAuto('cash-out');
      this.engine.finishEarly();
      this.cashOutBtn.blur();
    });

    this.panelBtn.addEventListener('click', () => {
      this.ensureAudio();
      this.openPanel();
      this.panelBtn.blur();
    });
    this.panelCloseBtn.addEventListener('click', () => {
      this.audio.play('click');
      this.closePanel();
    });
    this.sheetBackdrop.addEventListener('click', () => this.closePanel());

    this.soundBtn.addEventListener('click', () => {
      const next = !this.state.data.soundOn;
      this.state.setSoundOn(next);
      this.audio.setEnabled(next);
      this.updateSoundButton();
      if (next) {
        this.audio.unlock();
        this.audio.play('toggle');
      }
      this.soundBtn.blur();
    });

    this.themeBtn.addEventListener('click', () => {
      const next = this.state.data.themeMode === 'dark' ? 'light' : 'dark';
      this.state.setThemeMode(next);
      this.applyThemeMode();
      this.audio.play('toggle');
      this.themeBtn.blur();
    });

    this.helpBtn.addEventListener('click', () => this.openHelp());
    this.helpBtn.addEventListener('pointerdown', (event) => event.stopPropagation());
    if (this.factionBar) {
      this.factionBar.addEventListener('click', (event) => {
        const button = event.target.closest('[data-faction]');
        if (button) this.handleFactionSwitch(button.dataset.faction);
      });
    }
    if (this.mealBtn) {
      this.mealBtn.addEventListener('click', () => this.handleMealBuy());
    }

    window.addEventListener('blur', () => this.onWindowBlur());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.resetPointerState();
        this.state.save();
      } else if (this.state.syncExternal()) {
        this.onExternalSave();
      }
    });
    window.addEventListener('beforeunload', () => this.state.save());
    window.addEventListener('resize', this.onResize);
    if (typeof this.mobileQuery.addEventListener === 'function') {
      this.mobileQuery.addEventListener('change', this.onViewportChange);
    }

    const firstGesture = () => {
      if (this.audio.enabled) this.audio.unlock();
      window.removeEventListener('pointerdown', firstGesture);
      window.removeEventListener('keydown', firstGesture);
    };
    window.addEventListener('pointerdown', firstGesture, { passive: true });
    window.addEventListener('keydown', firstGesture);
    this.bindKeyboardLook();
  }

  ensureAudio() {
    if (this.audio.enabled) this.audio.unlock();
  }

  onExternalSave() {
    this.applyThemeMode();
    this.refreshAll();
    this.engine.notifyConfigChanged();
    this.showToast('已载入外部修改的本地存档', 'info');
  }

  applyThemeMode() {
    const mode = this.state.data.themeMode === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.themeMode = mode;
    if (this.themeBtn) {
      this.themeBtn.innerHTML = icon(mode === 'light' ? 'moon' : 'sun');
      this.themeBtn.setAttribute('aria-label', mode === 'light' ? '切换暗色主题' : '切换亮色主题');
      this.themeBtn.setAttribute('aria-pressed', String(mode === 'dark'));
    }
  }

  /* 阵营界面: 同步顶部标记、侧栏切换按钮、HUD 文案、背包入口与精力补给按钮 */
  applyFactionUI() {
    const faction = getFaction(this.state.data.faction);
    const labels = factionLabels(faction.id);
    this.app.dataset.faction = faction.id;
    document.documentElement.dataset.faction = faction.id;
    if (this.factionMark) this.factionMark.innerHTML = icon(faction.glyph);
    if (this.factionTag) this.factionTag.textContent = faction.name;
    if (this.factionBar) {
      this.factionBar.querySelectorAll('[data-faction]').forEach((button) => {
        const active = button.dataset.faction === faction.id;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
      });
    }
    if (this.factionNote) {
      this.factionNote.textContent = `当前 ${faction.name} 存档 · 对手由${faction.opponentName}接管`;
    }
    if (this.satiationLabel) this.satiationLabel.textContent = labels.resourceLabel;
    if (this.hudEarnedLabel) this.hudEarnedLabel.textContent = labels.propLabel;
    if (this.hudComboLabel) this.hudComboLabel.textContent = labels.comboLabel;
    if (this.hudProgressLabel) this.hudProgressLabel.textContent = labels.progressLabel;
    if (this.hudSatiationLabel) this.hudSatiationLabel.textContent = labels.resourceLabel;
    if (this.hudAlertLabel) this.hudAlertLabel.textContent = labels.alertLabel;
    if (this.lootChipLabel) this.lootChipLabel.textContent = labels.lootLabel;
    if (this.watcherChipLabel) this.watcherChipLabel.textContent = labels.watcherLabel;
    if (this.tabBtnBackpack) {
      const hideBackpack = faction.id === 'catcher';
      this.tabBtnBackpack.hidden = hideBackpack;
      if (hideBackpack && this.activeTab === 'backpack') this.activeTab = 'scenes';
    }
    if (this.mealBtn) {
      this.mealBtn.hidden = faction.id !== 'catcher';
      this.mealBtn.textContent = `花 ${DESIGN.CATCHER_MEAL_COST} 金币吃份盒饭 · ${labels.resourceLabel} +${DESIGN.CATCHER_MEAL_RESTORE}`;
    }
    this.lastSatiationText = '';
  }

  /* 设置抽屉: 手机端由底部滑出,桌面端常驻 */
  onViewportChange() {
    this.syncPanelForViewport();
  }

  onResize() {
    this.syncPanelForViewport();
  }

  applyPanelState() {
    const hidden = this.mobileQuery.matches && !this.panelOpen;
    this.app.classList.toggle('panel-open', this.panelOpen);
    this.panelBtn.setAttribute('aria-expanded', String(this.panelOpen));
    this.sidePanel.inert = hidden;
    if (hidden) this.sidePanel.setAttribute('aria-hidden', 'true');
    else this.sidePanel.removeAttribute('aria-hidden');
  }

  syncPanelForViewport() {
    if (!this.mobileQuery.matches && this.panelOpen) {
      this.panelOpen = false;
    }
    this.applyPanelState();
  }

  openPanel({ silent = false } = {}) {
    if (this.mode !== 'idle' || this.panelOpen) return;
    if (!this.mobileQuery.matches) return;
    this.panelOpen = true;
    this.applyPanelState();
    if (!silent) this.audio.play('click');
    this.panelCloseBtn.focus({ preventScroll: true });
  }

  closePanel({ restoreFocus = true } = {}) {
    if (!this.panelOpen) return;
    this.panelOpen = false;
    this.applyPanelState();
    if (restoreFocus && this.mobileQuery.matches) {
      this.panelBtn.focus({ preventScroll: true });
    }
  }

  /* 指针交互: 按住袋子直接拿,拖空白处转头; 悬停或数字键看外卖贴纸 */
  bindPointerControl() {
    const canvas = this.canvas;
    if (!canvas) return;
    canvas.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if (this.modalOpen || this.pauseGameplay || this.panelOpen) return;
      if (this.mode !== 'shifting') return;
      if (this.pointer) return;
      event.preventDefault();
      this.ensureAudio();
      const point = this.localPoint(event);
      const ready = this.engine.phase === PHASES.READY && !this.engine.isAutoControlling();
      let pick = null;
      if (ready && this.world && this.engine.round) pick = this.world.pickAt(point.x, point.y);
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        /* 指针捕获不可用时仍按普通事件处理 */
      }
      this.pointer = {
        id: event.pointerId,
        mode: pick && pick.bagId ? 'hold' : 'drag',
        startX: event.clientX,
        startY: event.clientY,
        lastX: event.clientX,
        lastY: event.clientY
      };
      if (this.pointer.mode === 'hold') {
        this.keyBag = null;
        this.startHold(pick.bagId, pick.part);
      } else {
        this.hoverBag = null;
        this.keyBag = null;
        this.releaseHold();
        this.syncFocus();
      }
      this.updateCursor();
    });

    canvas.addEventListener('pointermove', (event) => {
      if (this.pointer && this.pointer.id === event.pointerId) {
        const pointer = this.pointer;
        const dx = event.clientX - pointer.lastX;
        const dy = event.clientY - pointer.lastY;
        pointer.lastX = event.clientX;
        pointer.lastY = event.clientY;
        if (pointer.mode === 'hold' && this.holdBag) {
          const moved = Math.hypot(event.clientX - pointer.startX, event.clientY - pointer.startY);
          if (moved > DRAG_CANCEL_PX) {
            this.releaseHold();
            pointer.mode = 'drag';
          } else if (this.world && this.engine.phase === PHASES.READY) {
            const point = this.localPoint(event);
            const pick = this.world.pickAt(point.x, point.y);
            if (pick && pick.bagId === this.holdBag.bagId && pick.part !== this.holdBag.part) {
              this.holdBag.part = pick.part;
            }
          }
        } else if (pointer.mode === 'drag') {
          this.nudgeLook(dx * -DRAG_LOOK_X, dy * -DRAG_LOOK_Y);
        }
        return;
      }
      if (event.pointerType === 'mouse') this.updateHover(event);
    });

    const endPointer = (event) => {
      if (!this.pointer || this.pointer.id !== event.pointerId) return;
      this.pointer = null;
      this.releaseHold();
      if (event.pointerType === 'mouse' && event.type !== 'pointercancel') this.updateHover(event);
      this.updateCursor();
    };
    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);
    canvas.addEventListener('lostpointercapture', endPointer);
    canvas.addEventListener('pointerleave', (event) => {
      if (event.pointerType !== 'mouse' || this.pointer) return;
      this.hoverBag = null;
      this.syncFocus();
      this.updateCursor();
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  localPoint(event) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  updateHover(event) {
    if (this.modalOpen || this.pauseGameplay || this.panelOpen || this.mode !== 'shifting') {
      this.hoverBag = null;
      return;
    }
    const ready = this.engine.phase === PHASES.READY && !this.engine.isAutoControlling();
    if (!ready || !this.world) {
      this.hoverBag = null;
      this.syncFocus();
      return;
    }
    const point = this.localPoint(event);
    const pick = this.world.pickAt(point.x, point.y);
    if (pick.bagId) {
      this.keyBag = null;
      this.hoverBag = pick;
    } else {
      this.hoverBag = null;
    }
    this.syncFocus();
    this.updateCursor();
  }

  updateCursor() {
    if (!this.canvas) return;
    let cursor = 'default';
    if (this.mode === 'shifting') {
      if ((this.pointer && this.pointer.mode === 'drag') || this.holdBag) cursor = 'grabbing';
      else if (this.hoverBag && this.hoverBag.bagId) cursor = 'pointer';
      else cursor = 'grab';
    }
    this.canvas.style.cursor = cursor;
  }

  startHold(bagId, part = 'bag') {
    if (this.engine.isAutoControlling() || this.engine.phase !== PHASES.READY) return;
    this.holdBag = { bagId, part: part === 'seal' ? 'seal' : 'bag' };
    this.hoverBag = { bagId, part: this.holdBag.part };
    this.syncControl();
    this.syncFocus();
    this.updateCursor();
  }

  releaseHold() {
    if (!this.holdBag) return;
    this.holdBag = null;
    this.engine.setControl({ holding: false, bagId: null, part: 'bag' });
    this.syncFocus();
    this.updateCursor();
  }

  resetPointerState() {
    this.pointer = null;
    this.holdBag = null;
    this.hoverBag = null;
    this.keyBag = null;
    this.lookKeys.clear();
    this.engine.setControl({ holding: false, bagId: null, part: 'bag' });
    this.syncFocus();
    this.updateCursor();
  }

  syncFocus() {
    if (!this.world) return;
    const round = this.engine.round;
    const progress = round && this.engine.phase === PHASES.READY ? round.holdProgress : 0;
    const held = this.holdBag;
    const inspect = held || this.hoverBag || this.keyBag;
    this.world.setFocus({
      hoverBagId: inspect ? inspect.bagId : null,
      heldBagId: held ? held.bagId : null,
      progress
    });
  }

  bindKeyboardLook() {
    window.addEventListener('keydown', (event) => this.onKeyDown(event));
    window.addEventListener('keyup', (event) => this.onKeyUp(event));
  }

  nudgeLook(deltaYaw, deltaPitch) {
    if (this.modalOpen || this.pauseGameplay || this.panelOpen) return;
    if (this.mode !== 'shifting') return;
    this.lookTarget.yaw = clamp(this.lookTarget.yaw + deltaYaw, -LOOK_YAW_RAD, LOOK_YAW_RAD);
    this.lookTarget.pitch = clamp(this.lookTarget.pitch + deltaPitch, -LOOK_DOWN_RAD, LOOK_UP_RAD);
    if (this.world) this.world.setLook(this.lookTarget.yaw, this.lookTarget.pitch);
  }

  resetLook() {
    this.lookTarget.yaw = 0;
    this.lookTarget.pitch = 0;
    if (this.world) {
      this.world.resetLook();
      this.world.setLook(0, 0);
    }
  }

  onWindowBlur() {
    this.resetPointerState();
  }

  onKeyDown(event) {
    if (event.code === 'Escape') {
      if (this.modalOpen && this.modalType === 'help') {
        this.closeHelp();
        return;
      }
      if (this.panelOpen) this.closePanel();
      return;
    }
    if (this.modalOpen || this.pauseGameplay || this.panelOpen) return;
    const tag = event.target && event.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (event.code === 'Space') {
      if (!this.engine.sessionActive) return;
      if (this.engine.phase === PHASES.READY) {
        event.preventDefault();
        if (event.repeat) return;
        if (this.engine.isAutoControlling()) {
          this.takeOverFromAuto();
          return;
        }
        if (this.holdBag) return;
        const focus = this.hoverBag || this.keyBag;
        if (focus && focus.bagId) {
          this.ensureAudio();
          this.startHold(focus.bagId, focus.part || 'bag');
        } else {
          const hint = this.state.data.faction === 'catcher'
            ? '先看准哪只袋子在晃,或按 1 / 2 / 3 选中袋子'
            : '先把鼠标移到袋子上,或按 1 / 2 / 3 选中袋子';
          this.showToast(hint, 'info');
        }
      } else if (this.engine.isShiftActive()) {
        event.preventDefault();
      }
      return;
    }
    if (event.code === 'Digit1' || event.code === 'Digit2' || event.code === 'Digit3'
      || event.code === 'Numpad1' || event.code === 'Numpad2' || event.code === 'Numpad3') {
      if (this.mode !== 'shifting' || this.engine.phase !== PHASES.READY || this.engine.isAutoControlling()) {
        return;
      }
      const digit = Number(event.code.slice(-1));
      if (digit >= 1 && digit <= 3) {
        event.preventDefault();
        this.keyBag = { bagId: digit, part: 'bag' };
        this.hoverBag = null;
        this.syncFocus();
      }
      return;
    }

    if (LOOK_KEY_CODES.has(event.code)) {
      if (!this.engine.isShiftActive()) return;
      event.preventDefault();
      this.lookKeys.add(event.code);
    }
  }

  onKeyUp(event) {
    if (event.code === 'Space') {
      if (this.pointer && this.pointer.mode === 'hold') return;
      this.releaseHold();
      return;
    }
    if (LOOK_KEY_CODES.has(event.code)) {
      this.lookKeys.delete(event.code);
    }
  }

  takeOverFromAuto() {
    if (!this.engine.isAutoControlling()) return;
    this.audio.play('toggle');
    this.engine.takeOverActiveShift();
    this.resetPointerState();
    this.showToast(factionLabels(this.state.data.faction).takeoverToast, 'info');
  }

  /* 引擎事件 */
  onShiftStart(detail) {
    this.closeModal();
    this.clearNotices();
    if (detail.mods && this.world) {
      if (this.world.currentId !== detail.mods.scene.id) {
        this.world.setTheme(detail.mods.scene.id);
      }
      this.world.setWindow(detail.mods.windowMult);
      this.world.clearRound();
      this.world.setWatcher(null);
      this.world.setDanger(0, false);
    }
    this.lastWatcherState = null;
    this.lastChipWatcher = '';
    this.lastLootText = '';
    this.lastSealHidden = null;
    this.lastRiskHidden = null;
    this.resetPointerState();
    this.lookKeys.clear();
    this.resetLook();
    this.clearHint();
    this.lastOverlayLevel = -1;
    this.lastLoupeKey = '';
    this.lastHoldPct = -1;
    this.lastRingBag = null;
    this.tagLoupe.hidden = true;
    this.holdRing.hidden = true;
    this.setMode('shifting');
    this.updateHud();
    this.updateActionButtons();
    this.audio.play('start');
  }

  onRoundStart(snapshot) {
    const round = snapshot.round;
    if (!round) return;
    this.holdBag = null;
    this.hoverBag = null;
    this.keyBag = null;
    this.pointer = null;
    this.engine.setControl({ holding: false, bagId: null, part: 'bag' });
    this.lastLoupeKey = '';
    this.lastRingBag = null;
    this.lastHoldPct = -1;
    this.tagLoupe.hidden = true;
    this.holdRing.hidden = true;
    if (this.world) {
      this.world.showRound(round);
      this.syncFocus();
    }
    this.clearHint();
    this.stageFlash.className = 'stage-flash';
    this.updateHud();
    this.updateActionButtons();
  }

  onAttempt(result) {
    const anchorBag = result.bagId || 1;
    const anchor = this.world ? this.world.projectBag(anchorBag, 0.44) : null;
    if (this.world) {
      this.world.playResult(result);
      this.world.setDanger(result.alert / result.alertMax, result.alert > 0);
    }
    this.resetPointerState();
    this.lastLoupeKey = '';
    this.lastRingBag = null;
    this.tagLoupe.hidden = true;
    this.holdRing.hidden = true;

    const labels = factionLabels(result.faction);
    if (result.type === 'crit') {
      this.audio.play('crit');
      this.flashStage('crit');
      const text = result.faction === 'catcher'
        ? `人赃并获 +${formatExact(result.gain)} 绩效`
        : `封签暴击 +${formatExact(result.gain)}`;
      this.spawnFloat(text, 'crit', anchor);
    } else if (result.type === 'hit') {
      this.audio.play('hit');
      this.flashStage('hit');
      const text = result.faction === 'catcher'
        ? `抓获 +${formatExact(result.gain)} 绩效`
        : `+${formatExact(result.gain)} 估值`;
      this.spawnFloat(text, 'hit', anchor);
    } else {
      const label = missLabel(result);
      this.audio.play('miss');
      this.flashStage('miss');
      const alertNote = result.alertDelta > 0
        ? ` · ${labels.alertLabel} +${result.alertDelta}`
        : '';
      this.spawnFloat(`${label}${alertNote}`, 'miss', anchor);
    }

    this.updateWallet();
    this.updateHud();
    this.updateActionButtons();
  }

  onShiftEnd(summary) {
    this.setMode('summary');
    this.lookKeys.clear();
    this.clearHint();
    if (this.world) {
      this.world.clearRound();
      this.world.setWatcher(null);
      this.world.setDanger(0, false);
    }
    this.lastWatcherState = null;
    if (summary.caught) {
      if (this.world) this.world.playCaught();
      this.audio.play('caught');
      this.flashStage('caught');
    } else {
      this.audio.play('summary');
    }
    this.showSummary(summary);
  }

  onShiftLeave() {
    this.closeModal();
    this.clearNotices();
    this.clearHint();
    this.resetPointerState();
    this.lookKeys.clear();
    if (this.world) {
      this.world.clearRound();
      this.world.setWatcher(null);
      this.world.setDanger(0, false);
    }
    this.lastWatcherState = null;
    this.setMode('idle');
    this.refreshAll();
  }

  onStateChanged() {
    this.updateWallet();
    this.updateSatiation();
    this.updateMealButton();
    const newly = this.checkUnlocks();
    if (this.mode === 'idle') {
      this.updateIdleBar();
      if (newly.length > 0 && this.activeTab === 'scenes') {
        this.renderActiveTab();
      }
    }
  }

  onAutoChange() {
    this.updateIdleBar();
    if (this.mode === 'shifting') {
      this.updateHud();
      this.updateActionButtons();
    }
  }

  /* 主循环: 世界更新 -> 写入控制状态 -> 引擎更新 -> 实时 HUD */
  startLoop() {
    let last = performance.now();
    const frame = (now) => {
      const dt = Math.min(100, Math.max(0, now - last));
      last = now;
      const running = this.engine.sessionActive && !this.pauseGameplay;

      this.externalCheckMs += dt;
      if (this.externalCheckMs >= 800) {
        this.externalCheckMs = 0;
        if (this.state.syncExternal()) this.onExternalSave();
      }

      if (running && this.mode === 'shifting') {
        this.updateLookKeys(dt);
      }
      if (this.world) this.world.update(dt / 1000);

      if (running) {
        if (this.mode === 'shifting') this.syncControl();
        this.engine.update(dt);
      }
      if (this.mode === 'shifting') this.syncLive();

      if (this.world) this.world.render();
      this.rafId = window.requestAnimationFrame(frame);
    };
    this.rafId = window.requestAnimationFrame(frame);
  }

  updateLookKeys(dt) {
    if (this.lookKeys.size === 0) return;
    let yawDir = 0;
    let pitchDir = 0;
    if (this.lookKeys.has('ArrowLeft') || this.lookKeys.has('KeyA')) yawDir += 1;
    if (this.lookKeys.has('ArrowRight') || this.lookKeys.has('KeyD')) yawDir -= 1;
    if (this.lookKeys.has('ArrowUp') || this.lookKeys.has('KeyW')) pitchDir += 1;
    if (this.lookKeys.has('ArrowDown') || this.lookKeys.has('KeyS')) pitchDir -= 1;
    if (yawDir === 0 && pitchDir === 0) return;
    const seconds = dt / 1000;
    this.nudgeLook(yawDir * KEY_LOOK_YAW * seconds, pitchDir * KEY_LOOK_PITCH * seconds);
  }

  syncControl() {
    const ready = this.engine.phase === PHASES.READY;
    const auto = this.engine.isAutoControlling();
    const held = this.holdBag;
    const holding = Boolean(ready && !auto && held && held.bagId);
    this.lastAim = {
      bagId: holding ? held.bagId : null,
      part: holding ? held.part : 'bag'
    };
    this.engine.setControl({
      holding,
      bagId: holding ? held.bagId : null,
      part: holding ? held.part : 'bag'
    });
  }

  syncLive() {
    const snapshot = this.engine.getSnapshot();
    const faction = snapshot.faction;
    const labels = factionLabels(faction);
    const ready = snapshot.phase === PHASES.READY;
    const round = snapshot.round;
    const shift = snapshot.shift;
    const auto = snapshot.autoControlling;
    const watcherState = ready && round
      ? round.watcher.state
      : (faction === 'catcher' ? 'hide' : 'safe');

    if (shift) {
      const lootText = faction === 'catcher'
        ? `${shift.hits} 次 · 绩效 ${formatExact(shift.earned)}`
        : `${shift.loot.length} 份 · 估值 ${formatExact(shift.earned)}`;
      if (lootText !== this.lastLootText) {
        this.lastLootText = lootText;
        this.lootChipValue.textContent = lootText;
      }
      const riskOn = shift.risk > 0;
      if (riskOn !== this.lastRiskHidden) {
        this.lastRiskHidden = riskOn;
        this.riskChip.hidden = !riskOn;
      }
      if (riskOn) {
        const riskText = `严查中 · 剩 ${shift.riskOrders} 轮`;
        if (this.riskText.textContent !== riskText) this.riskText.textContent = riskText;
      }
    }

    if (watcherState !== this.lastChipWatcher) {
      this.lastChipWatcher = watcherState;
      const chipState = faction === 'catcher'
        ? watcherState === 'hide' ? 'safe' : watcherState === 'reach' ? 'look' : watcherState
        : watcherState;
      this.watcherChip.className = `status-chip watcher-chip is-${chipState}`;
      this.watcherText.textContent = WATCHER_TEXT[faction][watcherState]
        || WATCHER_TEXT[faction][faction === 'catcher' ? 'hide' : 'safe'];
    }

    const nextWatcher = ready && round ? watcherState : null;
    if (nextWatcher !== this.lastWatcherState) {
      this.lastWatcherState = nextWatcher;
      if (this.world) this.world.setWatcher(nextWatcher);
    }
    if (this.world) {
      if (faction === 'catcher') {
        this.world.setCue(
          ready && round ? round.targetBagId : null,
          ready && round ? round.watcher.state : 'hide'
        );
      } else {
        this.world.setCue(null, 'hide');
      }
    }

    const alertRatio = shift ? shift.alert / shift.maxAlert : 0;
    if (this.world) {
      this.world.setDanger(alertRatio, Boolean(shift && shift.alert > 0 && ready));
    }
    const level = ready ? alertRatio * 0.28 : 0;
    const rounded = Math.round(level * 100) / 100;
    if (rounded !== this.lastOverlayLevel) {
      this.lastOverlayLevel = rounded;
      this.dangerOverlay.style.opacity = String(rounded);
    }

    this.updatePickGuide({ ready, round, auto, watcherState, faction, labels });
    this.updateActionButtons();
  }

  updatePickGuide({ ready, round, auto, watcherState, faction = 'thief' }) {
    this.updateLoupe({ ready, round, auto });
    this.updateHoldRing({ ready, round, auto });

    if (!ready || !round || auto) {
      this.setHint('', '');
      return;
    }
    const held = this.holdBag;
    if (faction === 'catcher') {
      const target = round.bags[round.targetBagId - 1];
      const holdingTarget = Boolean(held && held.bagId === round.targetBagId);
      let hint = '';
      let tone = '';
      if (watcherState === 'reach') {
        hint = holdingTarget
          ? '按住别松手,抓现行进度走满就拿下'
          : `贼影正在伸手!按住 ${target.kind.name} 这一只`;
        tone = 'danger';
      } else if (watcherState === 'warn') {
        hint = holdingTarget
          ? '按住别松手,贼影正在靠近'
          : `贼影盯上了 ${target.kind.name},准备按住它`;
        tone = 'good';
      } else if (held) {
        hint = holdingTarget ? '等贼影靠近或伸手时再按住,现在太早' : '先松手,按错袋子了';
        tone = '';
      } else {
        hint = '盯紧货架,等哪只袋子晃起来就按住哪只';
        tone = '';
      }
      this.setHint(hint, tone);
      return;
    }
    const inspect = held || this.hoverBag || this.keyBag;
    const bag = inspect?.bagId ? round.bags[inspect.bagId - 1] : null;
    let hint = '';
    let tone = '';
    if (watcherState === 'look') {
      hint = '正被盯着,先停手等他转回去';
      tone = 'danger';
    } else if (held) {
      if (held.part === 'seal' && bag?.seal) {
        hint = '金色封签,按住别松手拿暴击';
        tone = 'good';
      } else {
        hint = '按住别松手,进度走满就装进背包';
        tone = '';
      }
    } else if (!bag) {
      hint = '搜看货架与值守的人,按住任意外卖袋直接拿';
      tone = '';
    } else if (bag.seal) {
      hint = `${bag.kind.name}带金色封签,按住封签位置可拿暴击`;
      tone = 'good';
    } else {
      hint = `按住 ${bag.id} 号袋拿走${bag.kind.name}`;
      tone = '';
    }
    this.setHint(hint, tone);
  }

  updateLoupe({ ready, round, auto }) {
    const inspect = ready && round && !auto ? (this.holdBag || this.hoverBag || this.keyBag) : null;
    const bag = inspect && inspect.bagId && round.bags ? round.bags[inspect.bagId - 1] : null;
    if (!bag) {
      if (this.lastLoupeKey !== '') {
        this.lastLoupeKey = '';
        this.tagLoupe.hidden = true;
      }
      return;
    }
    const key = `${bag.id}|${bag.platform}|${bag.kind.name}|${bag.seal ? 's' : 'b'}`;
    if (key === this.lastLoupeKey) return;
    this.lastLoupeKey = key;
    this.tagLoupe.hidden = false;
    this.tagLoupe.className = `tag-loupe${bag.seal ? ' is-seal' : ''}`;
    this.tagLoupe.dataset.platform = bag.platform;
    this.loupeBag.textContent = `${bag.id} 号袋`;
    this.loupePlatform.textContent = bag.platform;
    this.loupeName.textContent = bag.seal ? `${bag.kind.name} · 金色封签` : bag.kind.name;
  }

  updateHoldRing({ ready, round, auto }) {
    const held = this.holdBag;
    const show = Boolean(ready && round && !auto && held && held.bagId);
    if (!show) {
      if (this.lastRingBag !== null) {
        this.lastRingBag = null;
        this.holdRing.hidden = true;
        this.updateHoldRingProgress(0);
      }
      return;
    }
    this.lastRingBag = held.bagId;
    this.holdRing.hidden = false;
    if (this.world) {
      const anchor = this.world.projectBag(held.bagId, 0.1);
      if (anchor) {
        this.holdRing.style.left = `${anchor.x.toFixed(1)}px`;
        this.holdRing.style.top = `${anchor.y.toFixed(1)}px`;
      }
    }
    this.updateHoldRingProgress(round.holdProgress || 0);
  }

  updateHoldRingProgress(progress) {
    const pct = Math.round(clamp(progress, 0, 1) * 200);
    if (pct === this.lastHoldPct) return;
    this.lastHoldPct = pct;
    const offset = HOLD_RING_CIRCUMFERENCE * (1 - pct / 200);
    this.holdRingProgress.style.strokeDashoffset = offset.toFixed(2);
  }

  setHint(text, tone) {
    if (text === this.hintText && tone === this.hintTone) return;
    this.hintText = text;
    this.hintTone = tone;
    if (!text) {
      this.aimHint.hidden = true;
      this.aimHint.textContent = '';
      this.aimHint.className = 'aim-hint';
      return;
    }
    this.aimHint.hidden = false;
    this.aimHint.textContent = text;
    this.aimHint.className = tone ? `aim-hint is-${tone}` : 'aim-hint';
  }

  clearHint() {
    this.setHint('', '');
  }

  updateActionButtons() {
    const snapshot = this.engine.getSnapshot();
    const auto = snapshot.autoControlling;
    const labels = factionLabels(this.state.data.faction);
    const showTakeover = Boolean(snapshot.active && auto);
    if (showTakeover !== this.lastTakeoverHidden) {
      this.lastTakeoverHidden = showTakeover;
      this.takeoverBtn.hidden = !showTakeover;
    }
    if (this.takeoverBtn.textContent !== labels.takeover) {
      this.takeoverBtn.textContent = labels.takeover;
    }
    const cashLabel = auto ? labels.stopAuto : labels.cashOut;
    if (cashLabel !== this.lastCashLabel) {
      this.lastCashLabel = cashLabel;
      this.cashOutBtn.textContent = cashLabel;
    }
    const cashDisabled = !snapshot.active;
    if (cashDisabled !== this.lastCashDisabled) {
      this.lastCashDisabled = cashDisabled;
      this.cashOutBtn.disabled = cashDisabled;
    }
  }

  /* 左下角通知: 默认折叠摘要,点击展开详情 */
  pushNotice(detail) {
    if (!detail) return;
    const tone = detail.tone || 'warn';
    const notice = document.createElement('article');
    notice.className = `notice is-${tone}`;
    notice.dataset.channel = detail.channel || '现场动静';

    const head = document.createElement('button');
    head.type = 'button';
    head.className = 'notice-head';
    head.setAttribute('aria-expanded', 'false');
    const tag = document.createElement('span');
    tag.className = 'notice-tag';
    tag.textContent = detail.channel || '现场动静';
    const title = document.createElement('strong');
    title.textContent = detail.title || '通知';
    const summary = document.createElement('span');
    summary.className = 'notice-summary';
    summary.textContent = detail.summary || '';
    const caret = document.createElement('span');
    caret.className = 'notice-caret';
    caret.setAttribute('aria-hidden', 'true');
    caret.textContent = '+';
    head.append(tag, title, summary, caret);

    const body = document.createElement('div');
    body.className = 'notice-detail';
    body.hidden = true;
    body.textContent = detail.detail || detail.summary || '';

    head.addEventListener('click', () => {
      const expanded = head.getAttribute('aria-expanded') === 'true';
      head.setAttribute('aria-expanded', String(!expanded));
      body.hidden = expanded;
      caret.textContent = expanded ? '+' : '−';
    });

    notice.append(head, body);
    this.noticeStack.appendChild(notice);
    while (this.noticeStack.children.length > 3) {
      this.noticeStack.firstElementChild.remove();
    }
    window.requestAnimationFrame(() => notice.classList.add('is-show'));
    window.setTimeout(() => {
      notice.classList.remove('is-show');
      notice.classList.add('is-out');
      window.setTimeout(() => notice.remove(), 260);
    }, tone === 'danger' ? 14000 : 11000);
    this.audio.play(tone === 'good' ? 'event' : 'warn');
  }

  clearNotices() {
    this.noticeStack.innerHTML = '';
  }

  /* 顶部与侧栏基础展示 */
  setMode(mode) {
    this.mode = mode;
    this.app.dataset.mode = mode;
    const shifting = mode === 'shifting';
    const busy = shifting || mode === 'summary';
    if (busy) this.closePanel({ restoreFocus: false });
    this.shiftHud.hidden = !shifting;
    this.idleBar.hidden = mode !== 'idle';
    this.shiftLock.hidden = !busy;
    this.tabView.hidden = busy;
    this.tabs.forEach((tabButton) => {
      tabButton.disabled = busy;
    });
    this.updateMealButton();
    if (!shifting) {
      this.resetPointerState();
      this.clearHint();
      this.tagLoupe.hidden = true;
      this.lastLoupeKey = '';
      this.holdRing.hidden = true;
      this.lastRingBag = null;
      this.updateHoldRingProgress(0);
      this.dangerOverlay.style.opacity = '0';
      this.lastOverlayLevel = -1;
      this.takeoverBtn.hidden = true;
      this.lastTakeoverHidden = false;
      if (mode === 'summary') {
        this.takeoverBtn.blur();
        this.cashOutBtn.blur();
      }
    }
  }

  refreshAll() {
    this.updateWallet();
    this.updateSatiation();
    this.updateTabsUI();
    this.updateStageBadge();
    this.updateSoundButton();
    this.updateIdleBar();
    this.updateMealButton();
    if (this.mode === 'idle') {
      this.renderActiveTab();
    } else {
      this.updateHud();
      this.updateActionButtons();
    }
  }

  updateWallet() {
    const data = this.state.data;
    const text = formatNumber(data.wallet);
    this.walletValue.textContent = text;
    this.mobileWalletValue.textContent = text;
    if (data.wallet > this.lastWallet) {
      this.walletCard.classList.remove('is-bump');
      void this.walletCard.offsetWidth;
      this.walletCard.classList.add('is-bump');
    }
    this.lastWallet = data.wallet;

    const info = getNextUnlockInfo(data);
    if (info) {
      const percent = Math.round(info.progress * 100);
      this.progressLabel.textContent = `下一点位 · ${info.scene.name}`;
      this.progressValue.textContent = `${formatNumber(info.current)} / ${formatNumber(info.target)}`;
      this.progressBar.style.width = `${Math.max(3, percent)}%`;
      this.progressTrack.setAttribute('aria-valuenow', String(percent));
      this.progressTrack.classList.remove('is-complete');
    } else {
      this.progressLabel.textContent = '全部点位已解锁';
      this.progressValue.textContent = '';
      this.progressBar.style.width = '100%';
      this.progressTrack.setAttribute('aria-valuenow', '100');
      this.progressTrack.classList.add('is-complete');
    }
  }

  updateSatiation() {
    const mods = getModifiers(this.state.data);
    const text = `${Math.round(this.state.data.satiation)} / ${mods.maxSatiation}`;
    if (text === this.lastSatiationText) return;
    this.lastSatiationText = text;
    this.panelSatiation.textContent = text;
    this.hudSatiation.textContent = text;
  }

  updateTabsUI() {
    this.tabs.forEach((tabButton) => {
      const active = tabButton.dataset.tab === this.activeTab;
      tabButton.classList.toggle('is-active', active);
      tabButton.setAttribute('aria-selected', String(active));
    });
  }

  updateStageBadge() {
    const faction = this.state.data.faction;
    const sceneMap = getSceneMap(faction);
    const scenes = getScenes(faction);
    const scene = sceneMap[this.state.data.sceneId] || scenes[0];
    this.stageSceneName.textContent = scene.name;
    this.app.style.setProperty('--scene-accent', scene.accent);
    this.app.style.setProperty('--scene-accent-2', scene.accent2);
    if (this.world && this.world.currentId !== scene.id) {
      this.world.setTheme(scene.id);
    }
  }

  updateSoundButton() {
    const enabled = Boolean(this.state.data.soundOn);
    this.soundBtn.innerHTML = icon(enabled ? 'volume' : 'mute');
    this.soundBtn.classList.toggle('is-off', !enabled);
    this.soundBtn.setAttribute('aria-label', enabled ? '关闭声音与音乐' : '开启声音与音乐');
    this.soundBtn.setAttribute('aria-pressed', String(enabled));
  }

  updateIdleBar() {
    const mods = getModifiers(this.state.data);
    const labels = factionLabels(this.state.data.faction);
    const autoOn = Boolean(this.state.data.autoEnabled && mods.autoUnlocked);
    const hungry = !this.state.canStartAction();
    this.startBtnLabel.textContent = hungry
      ? labels.startHungry
      : autoOn ? labels.startAuto : labels.start;
    this.startBtn.classList.toggle('is-hungry', hungry);
    this.autoToggle.classList.toggle('is-on', autoOn);
    this.autoToggle.classList.toggle('is-locked', !mods.autoUnlocked);
    this.autoToggle.setAttribute('aria-pressed', String(autoOn));
    this.autoToggleText.textContent = labels.auto;
    if (!mods.autoUnlocked) {
      this.autoToggle.setAttribute('aria-label', `${labels.auto}未解锁,点击前往强化`);
    } else {
      this.autoToggle.setAttribute('aria-label', autoOn ? `关闭${labels.auto}` : `开启${labels.auto}`);
    }
  }

  updateMealButton() {
    if (!this.mealBtn) return;
    const catcher = this.state.data.faction === 'catcher';
    this.mealBtn.hidden = !catcher;
    if (!catcher) return;
    const mods = getModifiers(this.state.data);
    const full = this.state.data.satiation >= mods.maxSatiation;
    this.mealBtn.disabled = full || this.mode !== 'idle';
    this.mealBtn.textContent = full
      ? '精力已满,不用加餐'
      : `花 ${DESIGN.CATCHER_MEAL_COST} 金币吃份盒饭 · 精力 +${DESIGN.CATCHER_MEAL_RESTORE}`;
  }

  updateHud() {
    const snapshot = this.engine.getSnapshot();
    const shift = snapshot.shift;
    if (!shift) return;
    const mods = shift.mods;
    this.hudEarned.textContent = formatExact(shift.earned);
    this.hudCombo.textContent = `×${shift.combo}`;
    this.hudComboBonus.textContent = `+${(shift.combo * mods.comboStep * 100).toFixed(1)}%`;
    this.hudProgress.textContent = `${shift.attemptsDone} / ${shift.attempts}`;
    this.hudSatiation.textContent = `${Math.round(this.state.data.satiation)} / ${mods.maxSatiation}`;
    this.panelSatiation.textContent = this.hudSatiation.textContent;
    this.alertPips.innerHTML = this.buildPips(shift.alert, shift.maxAlert);
    const labels = factionLabels(shift.faction);
    this.alertPips.setAttribute('aria-label', `${labels.alertLabel} ${shift.alert} / ${shift.maxAlert}`);
    this.hudAlertChip.classList.toggle('is-danger', shift.alert >= shift.maxAlert - 1);
  }

  buildPips(alert, maxAlert) {
    const pips = [];
    for (let i = 0; i < maxAlert; i += 1) {
      const classes = ['pip'];
      if (i < alert) classes.push('is-on');
      if (i === maxAlert - 1) classes.push('is-last');
      pips.push(`<span class="${classes.join(' ')}"></span>`);
    }
    return pips.join('');
  }

  /* 侧栏内容渲染 */
  setActiveTab(tab, resetScroll = true) {
    if (!['scenes', 'roles', 'backpack', 'upgrades'].includes(tab)) return;
    if (tab === 'backpack' && this.state.data.faction === 'catcher') return;
    this.activeTab = tab;
    this.updateTabsUI();
    this.renderActiveTab({ resetScroll });
  }

  renderActiveTab({ resetScroll = false } = {}) {
    if (this.mode !== 'idle') return;
    const scrollTop = this.panelBody.scrollTop;
    let html = '';
    if (this.activeTab === 'scenes') html = this.renderScenesTab();
    else if (this.activeTab === 'roles') html = this.renderRolesTab();
    else if (this.activeTab === 'backpack') html = this.renderBackpackTab();
    else html = this.renderUpgradesTab();
    this.tabView.innerHTML = html;
    this.panelBody.scrollTop = resetScroll ? 0 : scrollTop;
  }

  renderScenesTab() {
    const data = this.state.data;
    const catcher = data.faction === 'catcher';
    const sealLabel = catcher ? '贵重外卖率' : '金色封签率';
    const cycleLabel = catcher ? '贼影周期' : '视线周期';
    const cards = getScenes(data.faction).map((scene) => {
      const unlocked = isSceneUnlocked(scene, data);
      const selected = data.sceneId === scene.id;
      let buttonLabel = '切换';
      if (!unlocked) buttonLabel = `${icon('lock')}未解锁`;
      else if (selected) buttonLabel = `${icon('check')}当前`;
      const desc = unlocked ? scene.metaLine : `累计${catcher ? '绩效' : '收益'} ${formatNumber(scene.unlockAt)} 解锁`;
      return `<article class="card scene-card ${selected ? 'is-selected' : ''} ${unlocked ? '' : 'is-locked'}" data-scene-id="${scene.id}" style="--card-accent:${scene.accent};--card-accent-2:${scene.accent2}">
        <div class="card-top">
          <span class="card-icon">${icon(scene.glyph)}</span>
          <div class="card-title">
            <div class="title-line"><h3>${scene.name}</h3></div>
            <p class="card-desc">${desc}</p>
          </div>
        </div>
        <div class="stat-pills">
          <span class="stat-pill"><small>基础${catcher ? '绩效' : '收益'}</small><strong>${scene.baseYield}</strong></span>
          <span class="stat-pill"><small>${sealLabel}</small><strong>${formatPercent(scene.critRate)}</strong></span>
          <span class="stat-pill"><small>${catcher ? '人赃并获' : '暴击倍率'}</small><strong>${formatMultiplier(scene.critMult)}</strong></span>
          <span class="stat-pill"><small>${cycleLabel}</small><strong>${scene.roundTime.toFixed(2)}s</strong></span>
        </div>
        <div class="card-foot">
          <button class="card-btn ${selected ? 'is-current' : ''} ${unlocked ? '' : 'is-locked'}" type="button">${buttonLabel}</button>
        </div>
      </article>`;
    }).join('');
    return `<div class="card-list">${cards}</div>`;
  }

  renderRolesTab() {
    const data = this.state.data;
    const cards = getRoles(data.faction).map((role) => {
      const selected = data.roleId === role.id;
      const pills = role.bonusPills.map((pill) => `<span class="bonus-pill">${pill}</span>`).join('');
      const buttonLabel = selected ? `${icon('check')}当前` : '选用';
      return `<article class="card role-card ${selected ? 'is-selected' : ''}" data-role-id="${role.id}" style="--card-accent:${role.accent}">
        <div class="card-top">
          <span class="card-icon">${icon(role.glyph)}</span>
          <div class="card-title">
            <div class="title-line"><h3>${role.name}</h3></div>
            <p class="card-desc">${role.description}</p>
          </div>
        </div>
        <div class="bonus-pills">${pills}</div>
        <div class="card-foot">
          <button class="card-btn ${selected ? 'is-current' : ''}" type="button">${buttonLabel}</button>
        </div>
      </article>`;
    }).join('');
    return `<div class="card-list">${cards}</div>`;
  }

  renderBackpackTab() {
    const data = this.state.data;
    const mods = getModifiers(data);
    const detect = getSaleDetectChance(data.stats.resales, mods);
    const inspection = getInspectionChance(data.stats.resales);
    const satiationPct = Math.round((data.satiation / mods.maxSatiation) * 100);
    const attrs = Object.entries(ATTRIBUTE_INFO).map(([key, info]) => (
      `<span class="attr-pill"><small>${info.name}</small><strong>+${data.attributes[key] || 0}</strong></span>`
    )).join('');
    const traits = mods.traits.length > 0
      ? mods.traits.map((id) => {
        const trait = TRAITS.find((item) => item.id === id);
        return `<span class="trait-pill" title="${trait.desc}">${trait.name}</span>`;
      }).join('')
      : '<span class="empty-note">食用外卖有概率悟出特殊属性</span>';
    const items = data.backpack.length === 0
      ? '<div class="empty-note">背包空空。去点位搜一趟,撤离后外卖会存进这里。</div>'
      : data.backpack.map((item) => {
        const edible = isItemEdible(item);
        const price = getSaleValue(item, mods);
        const nutrition = getFoodNutrition(item, mods);
        const gain = getFoodAttrGain(item);
        const attrName = ATTRIBUTE_INFO[item.attr]?.name || '胃口';
        return `<article class="card loot-card ${edible ? '' : 'is-stale'}">
          <div class="loot-head">
            <div><h3>${item.name}${item.seal ? ' · 封签' : ''}</h3><p>${freshnessLabel(item.freshness)} · 新鲜度 ${Math.round(item.freshness * 100)}%</p></div>
            <span class="fresh-bar"><i style="width:${Math.round(item.freshness * 100)}%"></i></span>
          </div>
          <div class="loot-info">
            <span>卖出 <strong>${formatExact(price)}</strong> 金币</span>
            <span>食用 <strong>+${nutrition}</strong> 饱食、${attrName} <strong>+${gain}</strong></span>
          </div>
          <div class="loot-actions">
            <button class="card-btn" type="button" data-sell="${item.id}">卖出</button>
            <button class="card-btn" type="button" data-eat="${item.id}" ${edible ? '' : 'disabled'}>食用</button>
          </div>
        </article>`;
      }).join('');
    return `<div class="backpack-view">
      <section class="backpack-status">
        <div class="status-head"><strong>饱食度</strong><span>${Math.round(data.satiation)} / ${mods.maxSatiation}</span></div>
        <div class="satiation-track"><i style="width:${satiationPct}%"></i></div>
        <p class="status-note">行动中无法食用,先撤离再吃;每次出手消耗饱食度。</p>
        <div class="attr-list">${attrs}</div>
        <div class="trait-list">${traits}</div>
      </section>
      <section class="risk-status">
        <div class="status-head"><strong>转售风险</strong><span>累计转售 ${data.stats.resales} 次</span></div>
        <p class="status-note">卖出被发现 ${formatPercent(detect, 0)};被发现后触发彻查 ${formatPercent(inspection, 0)},会没收背包外卖并扣金币。</p>
      </section>
      <div class="card-list">${items}</div>
    </div>`;
  }

  renderUpgradesTab() {
    const data = this.state.data;
    const mods = getModifiers(data);
    const cards = getUpgrades(data.faction).map((upgrade) => {
      const level = getUpgradeLevel(data, upgrade.id);
      const maxed = level >= upgrade.maxLevel;
      const cost = getUpgradeCost(upgrade, level);
      const affordable = !maxed && data.wallet >= cost;
      const effect = describeUpgrade(upgrade.id, level, mods);
      const buttonContent = maxed
        ? '已满级'
        : `<span>升级</span><strong><i class="coin-dot" aria-hidden="true"></i>${formatNumber(cost)}</strong>`;
      return `<article class="card upgrade-card ${maxed ? 'is-max' : ''} ${affordable ? 'is-affordable' : ''}" data-upgrade-id="${upgrade.id}" style="--card-accent:${upgrade.accent}">
        <span class="card-icon">${icon(upgrade.glyph)}</span>
        <div class="upgrade-info">
          <div class="title-line"><h3>${upgrade.name}</h3><span class="level-chip">Lv.${level}${maxed ? ' · 满级' : ''}</span></div>
          <div class="effect-line">
            <span class="effect-now">${effect.current}</span>
            ${maxed ? '' : `<span class="effect-arrow">${icon('arrow')}</span><span class="effect-next">${effect.next}</span>`}
          </div>
        </div>
        <button class="buy-btn ${affordable ? '' : 'is-poor'} ${maxed ? 'is-max' : ''}" type="button" data-buy-upgrade="${upgrade.id}" ${maxed ? 'disabled' : ''} aria-label="${maxed ? `${upgrade.name}已满级` : `花费 ${cost} 金币升级${upgrade.name}`}">
          ${buttonContent}
        </button>
      </article>`;
    }).join('');
    return `<div class="card-list">${cards}</div>`;
  }

  /* 玩家操作 */
  handleSceneClick(sceneId) {
    if (this.mode !== 'idle') return;
    const scene = getSceneMap(this.state.data.faction)[sceneId];
    if (!scene) return;
    if (!isSceneUnlocked(scene, this.state.data)) {
      this.audio.play('deny');
      const word = this.state.data.faction === 'catcher' ? '绩效' : '收益';
      this.showToast(`累计${word}达到 ${formatNumber(scene.unlockAt)} 金币后解锁`, 'warn');
      return;
    }
    if (this.state.data.sceneId === sceneId) {
      this.audio.play('click');
      return;
    }
    this.state.selectScene(sceneId);
    this.engine.notifyConfigChanged();
    if (this.world) this.world.setTheme(sceneId);
    this.stage.classList.remove('is-switching');
    void this.stage.offsetWidth;
    this.stage.classList.add('is-switching');
    window.setTimeout(() => this.stage.classList.remove('is-switching'), 420);
    this.resetLook();
    this.audio.play('select');
    this.updateStageBadge();
    this.updateIdleBar();
    this.renderActiveTab();
    this.updateWallet();
  }

  handleRoleClick(roleId) {
    if (this.mode !== 'idle') return;
    const role = getRoles(this.state.data.faction).find((item) => item.id === roleId);
    if (!role) return;
    if (this.state.data.roleId === roleId) {
      this.audio.play('click');
      return;
    }
    this.state.selectRole(roleId);
    this.engine.notifyConfigChanged();
    this.audio.play('select');
    this.updateIdleBar();
    this.renderActiveTab();
  }

  handleBuy(upgradeId) {
    if (this.mode !== 'idle') return;
    const scrollTop = this.panelBody.scrollTop;
    const result = this.state.buyUpgrade(upgradeId);
    if (result.ok) {
      this.audio.play('buy');
      const upgrade = getUpgrades(this.state.data.faction).find((item) => item.id === upgradeId);
      if (result.unlockedAuto) {
        const labels = factionLabels(this.state.data.faction);
        this.showToast(`${labels.auto}已解锁,可开启${labels.auto}`, 'gold');
      } else {
        this.showToast(`${upgrade.name}升到 Lv.${result.level}`, 'info');
      }
      this.updateWallet();
      this.updateIdleBar();
      this.renderActiveTab();
      this.panelBody.scrollTop = scrollTop;
      const card = this.tabView.querySelector(`[data-upgrade-id="${upgradeId}"]`);
      if (card) {
        card.classList.add('is-just-bought');
        window.setTimeout(() => card.classList.remove('is-just-bought'), 500);
      }
    } else if (result.reason === 'poor') {
      this.audio.play('deny');
      this.showToast(`金币不足,还差 ${formatNumber(result.shortfall)}`, 'warn');
      const card = this.tabView.querySelector(`[data-upgrade-id="${upgradeId}"]`);
      if (card) {
        card.classList.remove('is-shaking');
        void card.offsetWidth;
        card.classList.add('is-shaking');
        window.setTimeout(() => card.classList.remove('is-shaking'), 400);
      }
    }
  }

  handleBackpackAction(action, itemId, button) {
    if (this.mode !== 'idle') return;
    if (this.sellConfirmTimer && this.sellConfirmId !== itemId) {
      window.clearTimeout(this.sellConfirmTimer);
      this.sellConfirmTimer = null;
      this.sellConfirmId = null;
      this.renderActiveTab();
      button = this.tabView.querySelector(`[data-sell="${itemId}"]`) || button;
    }
    if (action === 'sell') {
      const mods = getModifiers(this.state.data);
      const risky = getSaleDetectChance(this.state.data.stats.resales, mods) >= 0.25;
      if (risky && !button.classList.contains('is-confirming')) {
        button.classList.add('is-confirming');
        button.textContent = '确认卖出';
        this.sellConfirmId = itemId;
        this.sellConfirmTimer = window.setTimeout(() => {
          this.sellConfirmTimer = null;
          this.sellConfirmId = null;
          if (this.mode === 'idle') this.renderActiveTab();
        }, 3000);
        return;
      }
      if (this.sellConfirmTimer) window.clearTimeout(this.sellConfirmTimer);
      this.sellConfirmTimer = null;
      this.sellConfirmId = null;
      const result = this.state.sellItem(itemId);
      if (!result.ok) return;
      if (result.inspection) {
        this.audio.play('caught');
        this.showToast(`彻查!没收 ${result.confiscated} 份外卖,罚没 ${formatExact(result.penalty)} 金币`, 'warn');
        this.pushNotice({
          channel: '群聊消息',
          title: '彻查',
          summary: `转售被盯上,没收 ${result.confiscated} 份并扣 ${formatExact(result.penalty)} 金币`,
          detail: `累计转售 ${this.state.data.stats.resales} 次后风声变紧,这次卖外卖被当场发现,还牵连出彻查。`,
          tone: 'danger'
        });
      } else if (result.detected) {
        this.audio.play('deny');
        this.showToast(`转售被发现,扣了 ${formatExact(result.penalty)} 金币`, 'warn');
      } else {
        this.audio.play('buy');
        this.showToast(`卖出 ${result.item.name},进账 ${formatExact(result.gain)} 金币`, 'gold');
      }
    } else {
      const result = this.state.eatItem(itemId);
      if (!result.ok) {
        this.audio.play('deny');
        this.showToast(result.reason === 'full' ? '饱食度已满,吃不下' : '这份已经放坏,不能吃', 'warn');
        return;
      }
      this.audio.play('event');
      const attrName = ATTRIBUTE_INFO[result.attr]?.name || '胃口';
      this.showToast(`吃了${result.item.name}:饱食度 +${result.nutrition},${attrName} +${result.amount}`, 'good');
      if (result.trait) {
        this.pushNotice({
          channel: '现场动静',
          title: `特殊属性 · ${result.trait.name}`,
          summary: result.trait.desc,
          detail: `吃完这份${result.item.name}悟出了新本事:${result.trait.desc}。`,
          tone: 'good'
        });
      }
    }
    this.refreshAll();
  }

  handleAutoToggle() {
    if (this.mode !== 'idle' || this.engine.phase !== PHASES.IDLE) return;
    this.autoToggle.blur();
    const mods = getModifiers(this.state.data);
    if (!mods.autoUnlocked) {
      this.audio.play('deny');
      this.setActiveTab('upgrades', true);
      this.openPanel({ silent: true });
      const card = this.tabView.querySelector('[data-upgrade-id="auto"]');
      if (card) {
        card.classList.add('is-highlight');
        window.setTimeout(() => card.classList.remove('is-highlight'), 1800);
        window.requestAnimationFrame(() => {
          card.scrollIntoView({ block: 'center', behavior: this.reducedMotion ? 'auto' : 'smooth' });
        });
      }
      return;
    }
    this.ensureAudio();
    const next = !this.state.data.autoEnabled;
    this.engine.setAutoPreference(next);
    this.audio.play('toggle');
  }

  /* 阵营切换: 行动中禁止,切换后载入另一阵营独立存档并刷新整套界面 */
  handleFactionSwitch(factionId) {
    if (!FACTIONS[factionId]) return;
    if (this.mode !== 'idle' || this.engine.phase !== PHASES.IDLE) {
      this.audio.play('deny');
      this.showToast('行动中不能切换阵营,先交班或撤离再切', 'warn');
      return;
    }
    if (this.state.data.faction === factionId) {
      this.audio.play('click');
      return;
    }
    this.engine.leaveShift();
    if (!this.state.switchFaction(factionId)) return;
    const faction = getFaction(factionId);
    this.knownUnlocked = new Set(
      getScenes(factionId)
        .filter((scene) => isSceneUnlocked(scene, this.state.data))
        .map((scene) => scene.id)
    );
    this.lastWallet = this.state.data.wallet;
    this.lastCashLabel = '';
    this.lastCashDisabled = null;
    this.lastLootText = '';
    this.lastChipWatcher = '';
    this.lastWatcherState = null;
    this.lastLoupeKey = '';
    this.lastRiskHidden = null;
    this.lastTakeoverHidden = false;
    if (this.world) {
      this.world.clearRound();
      this.world.setWatcher(null);
      this.world.setCue(null, 'hide');
    }
    this.applyFactionUI();
    this.engine.notifyConfigChanged();
    const report = this.state.consumeOfflineReport();
    this.refreshAll();
    this.renderActiveTab();
    this.audio.play('select');
    if (report && report.coins > 0) {
      this.showToast(`离线期间${faction.opponentName}替你攒下 ${formatExact(report.coins)} 金币`, 'gold');
    } else {
      this.showToast(`已切换到${faction.name},两阵营存档独立保存`, 'info');
    }
  }

  handleMealBuy() {
    if (this.mode !== 'idle') return;
    const result = this.state.buyMeal();
    if (!result.ok) {
      this.audio.play('deny');
      if (result.reason === 'poor') {
        this.showToast(`金币不足,还差 ${formatNumber(result.shortfall)}`, 'warn');
      } else if (result.reason === 'full') {
        this.showToast('精力已满,不用加餐', 'info');
      }
      return;
    }
    this.audio.play('event');
    this.showToast(`吃份盒饭,精力恢复 ${result.restored}`, 'good');
    this.refreshAll();
    this.renderActiveTab();
  }

  enterSession() {
    if (this.engine.sessionActive) return;
    const offline = this.state.consumeOfflineReport();
    if (offline) {
      this.showOffline(offline, () => this.activateSession());
    } else {
      this.activateSession();
    }
  }

  activateSession() {
    if (this.engine.sessionActive) return;
    this.engine.activate();
    this.refreshAll();
  }

  /* 弹窗 */
  closeModal() {
    const type = this.modalType;
    this.modalRoot.innerHTML = '';
    this.modalOpen = false;
    this.modalType = null;
    if (type === 'help' || type === 'offline') this.pauseGameplay = false;
  }

  showSummary(summary) {
    const catcher = summary.faction === 'catcher';
    const labels = factionLabels(summary.faction);
    const stillAuto = Boolean(summary.isAuto && this.state.data.autoEnabled);
    const tone = summary.outcome === 'clean' ? 'clean' : summary.outcome === 'caught' ? 'caught' : 'early';
    const stamp = summary.stamp;
    const netText = summary.net >= 0
      ? `+${formatExact(summary.net)}`
      : `-${formatExact(-summary.net)}`;
    const cleanLabel = catcher ? '圆满收班奖励' : '美美撤离奖励';
    const penaltyLabel = catcher ? '失职扣款' : '被逮封口费';
    const bonusLine = summary.cleanBonus > 0
      ? `<div class="summary-line is-bonus"><span>${cleanLabel} (+${formatPercent(summary.cleanBonusRate, 0)})</span><span>+${formatExact(summary.cleanBonus)}</span></div>`
      : '';
    const penaltyLine = summary.penalty > 0
      ? `<div class="summary-line is-penalty"><span>${penaltyLabel} (-${formatPercent(summary.catchPenaltyRate, 0)})</span><span>-${formatExact(summary.penalty)}</span></div>`
      : '';
    const eventLine = summary.events > 0
      ? `<div class="summary-line is-event"><span>群聊与突发</span><span>${summary.events} 次${summary.redHanded > 0 ? ` · 折返 ${summary.redHanded}` : ''}</span></div>`
      : '';
    const grossLine = catcher
      ? summary.caught
        ? `<div class="summary-line is-penalty"><span>失职未结算绩效</span><span>-${formatExact(summary.gross)}</span></div>`
        : `<div class="summary-line"><span>本轮抓获绩效</span><span>+${formatExact(summary.credited)}</span></div>`
      : `<div class="summary-line"><span>本轮外卖估值</span><span>+${formatExact(summary.gross)}</span></div>`;
    const lootLine = catcher
      ? `<div class="summary-line"><span>放走次数</span><span>${summary.misses} 次</span></div>`
      : summary.confiscated > 0
        ? `<div class="summary-line is-penalty"><span>被没收外卖</span><span>${summary.confiscated} 份</span></div>`
        : `<div class="summary-line is-bonus"><span>存入背包</span><span>${summary.stored} 份</span></div>`;
    const stats = catcher
      ? `<div><small>抓获</small><strong>${summary.hits} / ${summary.attemptsDone}</strong></div>
          <div><small>人赃并获</small><strong>${summary.crits} 次</strong></div>
          <div><small>最高连抓</small><strong>×${summary.bestCombo}</strong></div>
          <div><small>${labels.resourceLabel}</small><strong>${Math.round(summary.satiation)} / ${summary.maxSatiation}</strong></div>`
      : `<div><small>到手</small><strong>${summary.hits} / ${summary.attemptsDone}</strong></div>
          <div><small>封签暴击</small><strong>${summary.crits} 次</strong></div>
          <div><small>最高连击</small><strong>×${summary.bestCombo}</strong></div>
          <div><small>饱食度</small><strong>${Math.round(summary.satiation)} / ${summary.maxSatiation}</strong></div>`;

    this.modalOpen = true;
    this.modalType = 'summary';
    this.pauseGameplay = false;
    this.modalRoot.innerHTML = `<div class="modal-backdrop" data-summary-backdrop>
      <div class="modal-card summary-card is-${tone}" role="dialog" aria-modal="true" aria-labelledby="summaryTitle">
        <h2 id="summaryTitle" hidden>${catcher ? '交班回执' : '撤离回执'}</h2>
        <div class="summary-ribbon">
          <span class="summary-stamp">${stamp}</span>
          <span class="summary-mode">${summary.sceneName} · ${summary.isAuto ? (catcher ? '搭档' : '代班') : '手动'}</span>
        </div>
        <div class="summary-total">
          <small>本轮净入账</small>
          <strong><span class="coin-dot" aria-hidden="true"></span>${netText}</strong>
          <span>金币</span>
        </div>
        <div class="summary-stats">${stats}</div>
        <div class="summary-ledger">
          ${grossLine}
          ${eventLine}
          ${bonusLine}
          ${penaltyLine}
          ${lootLine}
          <div class="summary-line is-wallet"><span>钱包现有</span><span>${formatExact(summary.wallet)} 金币</span></div>
        </div>
        <div class="summary-actions">
          <button class="btn btn-primary" id="summaryPrimaryBtn" type="button">${stillAuto ? (catcher ? '亲自盯梢' : '亲自上手') : (catcher ? '再守一轮' : '再来一轮')}</button>
          <button class="btn btn-ghost" id="summarySecondaryBtn" type="button">${catcher ? '回大厅休整' : '回大厅整理背包'}</button>
        </div>
      </div>
    </div>`;
    hydrateIcons(this.modalRoot);

    const primaryBtn = this.modalRoot.querySelector('#summaryPrimaryBtn');
    const secondaryBtn = this.modalRoot.querySelector('#summarySecondaryBtn');
    if (primaryBtn) {
      primaryBtn.addEventListener('click', () => {
        this.audio.play('click');
        this.closeModal();
        if (this.state.data.autoEnabled) this.engine.stopAuto('summary-takeover');
        this.engine.startShift({ fromAuto: false });
      });
    }
    if (secondaryBtn) {
      secondaryBtn.addEventListener('click', () => {
        this.audio.play('click');
        this.closeModal();
        if (this.state.data.autoEnabled) this.engine.stopAuto('summary-leave');
        this.engine.leaveShift();
        this.setActiveTab(catcher ? 'roles' : 'backpack', true);
      });
    }
  }

  openHelp() {
    if (this.modalOpen) return;
    this.ensureAudio();
    this.audio.play('click');
    const faction = getFaction(this.state.data.faction);
    const catcher = faction.id === 'catcher';
    this.modalOpen = true;
    this.modalType = 'help';
    this.pauseGameplay = true;
    this.resetPointerState();
    this.clearHint();
    this.lookKeys.clear();
    this.modalRoot.innerHTML = `<div class="modal-backdrop" data-modal-backdrop>
      <div class="modal-card help-card" role="dialog" aria-modal="true" aria-labelledby="helpTitle">
        <button class="modal-close" id="helpCloseBtn" type="button" aria-label="关闭玩法说明">${icon('close')}</button>
        <h2 id="helpTitle">玩法说明 · ${faction.name}</h2>
        <p class="modal-lead">行动中打开本页会暂停计时,关闭后继续。</p>
        ${this.renderHelpSections(faction.id)}
        <div class="danger-zone">
          <div>
            <strong>重置${catcher ? '当前阵营' : ''}本地存档</strong>
            <p>清空${catcher ? '抓手' : '偷手'}的金币、${catcher ? '精力' : '背包'}、强化、解锁进度与全部统计${catcher ? ',另一阵营存档不受影响' : ''},无法恢复。</p>
          </div>
          <button class="btn btn-danger-ghost" id="resetSaveBtn" type="button">重置本地存档</button>
        </div>
      </div>
    </div>`;
    hydrateIcons(this.modalRoot);

    const closeBtn = this.modalRoot.querySelector('#helpCloseBtn');
    const backdrop = this.modalRoot.querySelector('[data-modal-backdrop]');
    if (closeBtn) closeBtn.addEventListener('click', () => this.closeHelp());
    if (backdrop) {
      backdrop.addEventListener('click', (event) => {
        if (event.target === backdrop) this.closeHelp();
      });
    }

    const resetBtn = this.modalRoot.querySelector('#resetSaveBtn');
    let confirmTimer = null;
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (!resetBtn.classList.contains('is-confirming')) {
          resetBtn.classList.add('is-confirming');
          resetBtn.textContent = '再点一次,确认清空';
          this.audio.play('click');
          confirmTimer = window.setTimeout(() => {
            resetBtn.classList.remove('is-confirming');
            resetBtn.textContent = '重置本地存档';
          }, 3000);
          return;
        }
        window.clearTimeout(confirmTimer);
        this.audio.play('deny');
        this.resetProgress();
      });
    }
  }

  /* 玩法说明按阵营区分,撤离与伏击逻辑互为镜像 */
  renderHelpSections(faction) {
    const offlineLine = `离开时按 ${formatPercent(DESIGN.OFFLINE_EFFICIENCY, 0)} 效率折算,最多 ${DESIGN.OFFLINE_CAP_SECONDS / 3600} 小时。`;
    if (faction === 'catcher') {
      return `<div class="help-grid">
          <section class="help-section">
            <h3>${icon('target')} 守点抓现行</h3>
            <ul class="help-list">
              <li><strong>守</strong><span>站在值守点位货架前,拖空白处或按方向键、WASD 转头观察货架与贼影;左下角群聊消息与现场动静默认折叠,点击可展开详情。</span></li>
              <li><strong>盯</strong><span>每轮算法偷手会在三只袋子里盯上其中一只;贼影没露头时先别按住,等目标袋晃起来再动手。</span></li>
              <li><strong>抓</strong><span>贼影靠近或伸手时,按住正在晃动的那只袋子推进抓现行进度;松手或拖开会回落;按住带金色封签的贵重外卖封签位置可人赃并获。</span></li>
              <li><strong>交班</strong><span>守满次数或被投诉前随时点「交班」;安全守满即为「圆满收班」,抓获绩效当场结算并获额外奖励。</span></li>
            </ul>
          </section>
          <section class="help-section">
            <h3>${icon('alert')} 贼影三态与突发</h3>
            <ul class="help-list">
              <li><strong>贼影三态</strong><span>贼影没露头、在靠近、正在伸手;潜伏时按住无效,靠近和伸手时按住目标袋才会推进。</span></li>
              <li><strong>风声与打岔</strong><span>群聊消息与巡查会让贼影更谨慎,伸手时间更短;夜猫打岔、隔壁吆喝等动静会让贼影犹豫,伸手时间更长。</span></li>
              <li><strong>放走</strong><span>贼影伸手结束仍未抓住,它会带着那份外卖溜走,失职 +1。</span></li>
              <li><strong>失职被投诉</strong><span>失职拉满即被投诉交班,本轮抓获绩效不结算,还要按比例扣失职款。</span></li>
            </ul>
          </section>
          <section class="help-section">
            <h3>${icon('coin')} 精力、绩效与双阵营</h3>
            <ul class="help-list">
              <li><strong>精力</strong><span>每次出手都会扣精力;行动中不能加餐,必须先交班;精力太低时无法值守。</span></li>
              <li><strong>盒饭补给</strong><span>在大厅侧栏花 ${DESIGN.CATCHER_MEAL_COST} 金币吃份盒饭恢复 ${DESIGN.CATCHER_MEAL_RESTORE} 点精力,不消耗背包外卖。</span></li>
              <li><strong>绩效</strong><span>每次抓获按目标外卖价值结算金币,人赃并获收益更高;隔轮抓获有连抓加成,圆满收班另有奖励。</span></li>
              <li><strong>双阵营</strong><span>侧栏顶部可在抓手与偷手之间切换;两阵营金币、强化、点位与统计各自独立储存,切换后对手由本游戏算法接管。</span></li>
            </ul>
          </section>
          <section class="help-section">
            <h3>${icon('spark')} 成长、搭档与存档</h3>
            <ul class="help-list">
              <li><strong>金币成长</strong><span>在「强化」里提升基础绩效、贵重外卖率、动作容差、连抓、失职上限与搭档。</span></li>
              <li><strong>身份与点位</strong><span>四种值守身份各有加成与主场点位;点位逐级提高绩效与节奏。</span></li>
              <li><strong>自动搭档</strong><span>搭档 Lv.1 解锁,自动按节奏抓现行;按空格或点「亲自盯梢」切回手动。</span></li>
              <li><strong>离线搭档</strong><span>${offlineLine}</span></li>
              <li><strong>本地存档</strong><span>两阵营存档分别存在当前浏览器本地存储;存档只在交班与配置变更等节点写入,可在开发者工具中直接修改后继续调试。</span></li>
            </ul>
          </section>
        </div>`;
    }
    return `<div class="help-grid">
          <section class="help-section">
            <h3>${icon('target')} 搜-打-撤</h3>
            <ul class="help-list">
              <li><strong>搜</strong><span>站在暂存架前,拖空白处或按方向键、WASD 转头,看清值守的人与货架;左下角群聊消息与现场动静默认折叠,点击可展开详情。</span></li>
              <li><strong>打</strong><span>趁着值守背身或分心,直接按住任意外卖袋,进度环走满就装进本轮战利品;松手或拖开会回落。</span></li>
              <li><strong>金色封签</strong><span>有些外卖带金色封签,按住封签位置取餐可让那份外卖估值暴击。</span></li>
              <li><strong>撤</strong><span>打满次数或被逮前随时点「撤离」;安全打满即为「美美撤离」,本轮外卖存入背包,旧外卖新鲜度下降。</span></li>
            </ul>
          </section>
          <section class="help-section">
            <h3>${icon('alert')} 视线与突发</h3>
            <ul class="help-list">
              <li><strong>视线三态</strong><span>值守的人没往这边看、要回头了、正盯着这边;盯着时先停手等他转回去。</span></li>
              <li><strong>风声与巡查</strong><span>宿舍群、物业群等消息会让巡检更紧,夜猫分神等动静会拉长安全时间。</span></li>
              <li><strong>折返</strong><span>值守的人突然回头,或有人折返回来,反应不及会被撞见,警戒 +2。</span></li>
              <li><strong>被逮</strong><span>警戒拉满即被逮,本轮外卖被没收并扣封口费。</span></li>
            </ul>
          </section>
          <section class="help-section">
            <h3>${icon('coin')} 背包与新鲜度</h3>
            <ul class="help-list">
              <li><strong>卖出</strong><span>在「背包」里卖出换金币;累计转售次数越多,被发现是偷盗的概率越高,被发现时有概率触发「彻查」,没收外卖并扣金币。</span></li>
              <li><strong>食用</strong><span>食用增加饱食度并获得基础属性,有概率悟出特殊属性;饱食度满了就不能再吃,放坏的外卖也不能吃。</span></li>
              <li><strong>新鲜度</strong><span>每轮撤离后,背包里旧的外卖新鲜度下降,卖出价和食用增益同步降低。</span></li>
              <li><strong>饱食度</strong><span>行动中每次出手都会扣饱食度;行动期间不能吃外卖,必须先撤离。饱食度太低时无法出发。</span></li>
            </ul>
          </section>
          <section class="help-section">
            <h3>${icon('spark')} 成长、代班与双阵营存档</h3>
            <ul class="help-list">
              <li><strong>金币成长</strong><span>在「强化」里提升收益、金色封签率、拿取容差、连击、警戒上限与代班搭子;累计收益达标解锁新点位。</span></li>
              <li><strong>身份与点位</strong><span>四种身份各有加成与主场点位;点位逐级提高外卖价值与节奏。</span></li>
              <li><strong>自动代班</strong><span>代班搭子 Lv.1 解锁,自动按节奏搜打撤;按空格或点「接管代班」切回手动。</span></li>
              <li><strong>离线代班</strong><span>${offlineLine}</span></li>
              <li><strong>双阵营与本地存档</strong><span>侧栏顶部可在偷手与抓手之间切换;两阵营存档各自独立储存互不继承;存档只在撤离与配置变更等节点写入,可在开发者工具中直接修改后继续调试。</span></li>
            </ul>
          </section>
        </div>`;
  }

  closeHelp() {
    if (this.modalType !== 'help') return;
    this.closeModal();
    this.audio.play('click');
    this.helpBtn.focus();
  }

  showOffline(report, onDone) {
    this.modalOpen = true;
    this.modalType = 'offline';
    this.pauseGameplay = true;
    const cappedNote = report.capped
      ? `,按最多 ${DESIGN.OFFLINE_CAP_SECONDS / 3600} 小时折算`
      : '';
    this.modalRoot.innerHTML = `<div class="modal-backdrop">
      <div class="modal-card offline-card" role="dialog" aria-modal="true" aria-labelledby="offlineTitle">
        <h2 id="offlineTitle">离线${this.state.data.faction === 'catcher' ? '搭档' : '代班'}收益</h2>
        <p class="modal-lead">离开 ${formatDuration(report.elapsedSeconds)}${cappedNote},按 ${formatPercent(DESIGN.OFFLINE_EFFICIENCY, 0)} 效率折算:</p>
        <div class="offline-amount"><span class="coin-dot" aria-hidden="true"></span><strong>+${formatExact(report.coins)}</strong><span>金币</span></div>
        <button class="btn btn-primary btn-wide" id="offlineOkBtn" type="button">收下</button>
      </div>
    </div>`;
    const okBtn = this.modalRoot.querySelector('#offlineOkBtn');
    if (okBtn) {
      okBtn.addEventListener('click', () => {
        this.closeModal();
        this.audio.play('summary');
        if (onDone) onDone();
      });
    }
  }

  resetProgress() {
    if (this.engine.isShiftActive() || this.state.data.autoEnabled) {
      this.engine.stopAuto('reset');
      if (this.engine.isShiftActive() || this.engine.phase === PHASES.SUMMARY) {
        this.engine.leaveShift();
      }
    }
    this.state.reset();
    window.location.reload();
  }

  /* 提示与反馈 */
  showToast(message, tone = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast is-${tone}`;
    const dot = document.createElement('i');
    dot.className = 'toast-dot';
    dot.setAttribute('aria-hidden', 'true');
    const text = document.createElement('span');
    text.textContent = message;
    toast.append(dot, text);
    while (this.toastLayer.children.length >= 3) {
      this.toastLayer.firstElementChild.remove();
    }
    this.toastLayer.appendChild(toast);
    window.requestAnimationFrame(() => toast.classList.add('is-show'));
    window.setTimeout(() => {
      toast.classList.remove('is-show');
      toast.classList.add('is-hide');
      window.setTimeout(() => toast.remove(), 300);
    }, 2500);
  }

  spawnFloat(text, type, anchor) {
    const width = this.floatLayer.clientWidth || 1;
    const height = this.floatLayer.clientHeight || 1;
    const baseX = anchor ? anchor.x : width * 0.5;
    const baseY = anchor ? anchor.y : height * 0.44;
    const x = Math.min(width - 80, Math.max(80, baseX + (Math.random() - 0.5) * 36));
    const y = Math.min(height - 90, Math.max(70, baseY + (Math.random() - 0.5) * 14));
    const element = document.createElement('span');
    element.className = `float-text is-${type}`;
    element.textContent = text;
    element.style.left = `${x}px`;
    element.style.top = `${y}px`;
    this.floatLayer.appendChild(element);
    window.setTimeout(() => element.remove(), 1200);
  }

  flashStage(kind) {
    this.stageFlash.className = 'stage-flash';
    void this.stageFlash.offsetWidth;
    this.stageFlash.classList.add(`is-${kind}`);
    if (this.flashTimer) window.clearTimeout(this.flashTimer);
    this.flashTimer = window.setTimeout(() => {
      this.stageFlash.className = 'stage-flash';
    }, 760);
  }

  checkUnlocks() {
    const newly = [];
    for (const scene of getScenes(this.state.data.faction)) {
      if (isSceneUnlocked(scene, this.state.data) && !this.knownUnlocked.has(scene.id)) {
        this.knownUnlocked.add(scene.id);
        newly.push(scene);
      }
    }
    for (const scene of newly) {
      this.audio.play('unlock');
      this.showToast(`新点位解锁: ${scene.name}`, 'gold');
    }
    return newly;
  }
}
