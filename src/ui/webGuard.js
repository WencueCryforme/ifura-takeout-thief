/* 浏览器交互守卫: 屏蔽右键菜单、文字选中、拖拽、双指缩放与整页滑动,仅放行输入控件与可滚动容器的纵向滚动 */
const EDITABLE_SELECTOR = 'input, textarea, select, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]';
const SCROLL_SELECTOR = '.panel-body, .help-card, .modal-backdrop';
const PASS_SELECTOR = `${EDITABLE_SELECTOR}, ${SCROLL_SELECTOR}`;

/* 从事件目标向上查找匹配的祖先元素,目标为非元素节点时退回其父元素 */
function closestMatch(target, selector) {
  const element = target && target.nodeType === 1 ? target : target && target.parentElement;
  if (!element || typeof element.closest !== 'function') return null;
  return element.closest(selector);
}

/* 右键菜单: 全局阻止浏览器默认菜单 */
function onContextMenu(event) {
  event.preventDefault();
}

/* 选区起点: 输入控件放行,其余阻止 */
function onSelectStart(event) {
  if (closestMatch(event.target, EDITABLE_SELECTOR)) return;
  event.preventDefault();
}

/* 元素拖拽: 输入控件放行,其余阻止 */
function onDragStart(event) {
  if (closestMatch(event.target, EDITABLE_SELECTOR)) return;
  event.preventDefault();
}

/* 无差别阻止默认行为,用于 iOS 手势事件 */
function onBlockGesture(event) {
  event.preventDefault();
}

/* 触摸按下: 仅多指时阻止,单指放行以免影响点击与指针事件 */
function onTouchStart(event) {
  const touches = event.touches;
  if (touches && touches.length > 1) event.preventDefault();
}

/* 触摸滑动: 多指一律阻止,单指仅在输入控件或可滚动容器内放行 */
function onTouchMove(event) {
  const touches = event.touches;
  if (touches && touches.length > 1) {
    event.preventDefault();
    return;
  }
  if (closestMatch(event.target, PASS_SELECTOR)) return;
  event.preventDefault();
}

/* 滚轮: Ctrl 组合与触控板捏合视为缩放并阻止,其余放行 */
function onWheel(event) {
  if (event.ctrlKey) event.preventDefault();
}

/* 安装全部事件守卫: 首次调用返回 true,重复调用幂等并返回 false */
export function installWebGuards() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (window.__webGuardsInstalled) return false;
  window.__webGuardsInstalled = true;

  document.addEventListener('contextmenu', onContextMenu, { capture: true });
  document.addEventListener('selectstart', onSelectStart, { capture: true });
  document.addEventListener('dragstart', onDragStart, { capture: true });
  document.addEventListener('gesturestart', onBlockGesture, { capture: true, passive: false });
  document.addEventListener('gesturechange', onBlockGesture, { capture: true, passive: false });
  document.addEventListener('gestureend', onBlockGesture, { capture: true, passive: false });
  document.addEventListener('touchstart', onTouchStart, { capture: true, passive: false });
  document.addEventListener('touchmove', onTouchMove, { capture: true, passive: false });
  window.addEventListener('wheel', onWheel, { capture: true, passive: false });
  return true;
}
