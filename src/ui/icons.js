/* 内联线性图标库: 不依赖外部字体与图片资源 */
function wrap(inner, extraClass = '') {
  return `<svg class="icon ${extraClass}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`;
}

const ICON_PATHS = {
  coin: '<circle cx="12" cy="12" r="8.6" fill="currentColor" fill-opacity=".15"/><circle cx="12" cy="12" r="8.6"/><path d="M9.1 8.2 12 12l2.9-3.8M12 12v4.6M9.4 12.9h5.2M9.4 15.1h5.2"/>',
  volume: '<path d="M4 9.5h3.2L12 5.6v12.8l-4.8-3.9H4z"/><path d="M15.4 9.1a4.2 4.2 0 0 1 0 5.8"/><path d="M18 6.7a7.7 7.7 0 0 1 0 10.6"/>',
  mute: '<path d="M4 9.5h3.2L12 5.6v12.8l-4.8-3.9H4z"/><path d="m15.6 9.6 5 4.8m0-4.8-5 4.8"/>',
  help: '<circle cx="12" cy="12" r="8.8"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.6 2.2c-.8.5-1.2 1-1.2 1.9"/><circle cx="12" cy="16.8" r=".9" fill="currentColor" stroke="none"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  lock: '<rect x="5" y="10" width="14" height="10" rx="2.6"/><path d="M8.5 10V7.8a3.5 3.5 0 0 1 7 0V10"/><circle cx="12" cy="15" r="1.2" fill="currentColor" stroke="none"/>',
  check: '<path d="m5 12.6 4.4 4.3L19 7.3"/>',
  arrow: '<path d="M5 12h13M13 6.6 18.4 12 13 17.4"/>',
  play: '<path d="M8 5.5 18 12 8 18.5z" fill="currentColor" stroke="none"/>',
  home: '<path d="m4 11 8-7 8 7"/><path d="M6.5 9.5V19h11V9.5"/><path d="M10 19v-5h4v5"/>',
  reset: '<path d="M5.2 8.8A7.6 7.6 0 1 1 4.5 14"/><path d="M5 4.5v4.8h4.8"/>',
  speed: '<path d="M13.2 2.8 5.8 13h5.4l-.8 8.2L18.2 11h-5.6z"/>',
  precision: '<path d="M2.8 12s3.5-6.2 9.2-6.2S21.2 12 21.2 12s-3.5 6.2-9.2 6.2S2.8 12 2.8 12Z"/><circle cx="12" cy="12" r="2.9"/><circle cx="12" cy="12" r=".9" fill="currentColor" stroke="none"/>',
  footwork: '<path d="M4 8.5h9.5a2.5 2.5 0 1 0-2.2-3.7"/><path d="M4 12.5h14a2.6 2.6 0 1 1-2.3 3.8"/><path d="M4 16.5h6.2"/>',
  combo: '<path d="M12.6 3.2c.4 3-1.2 4.4-2.6 6.2-1.2 1.5-1.8 2.9-1.8 4.6a4.8 4.8 0 0 0 9.6 0c0-2.2-1-3.8-2.4-5.2-.2 1.2-.7 2-1.5 2.7.2-2.8-.2-5.6-1.3-8.3Z"/><path d="M12 14.2c1 0 1.7.8 1.7 1.7a1.7 1.7 0 0 1-3.4 0c0-.9.7-1.7 1.7-1.7Z"/>',
  scoutUp: '<path d="M12 3 5 5.8v5.4c0 4.2 2.8 7.4 7 9.8 4.2-2.4 7-5.6 7-9.8V5.8z"/><path d="m8.8 11.8 2.2 2.2 4.2-4.3"/>',
  auto: '<rect x="4" y="7.2" width="16" height="12" rx="3.6"/><path d="M12 3.5v3.7"/><circle cx="12" cy="3.2" r="1" fill="currentColor" stroke="none"/><path d="M8.6 12.2v1.8M15.4 12.2v1.8"/><path d="M9.2 16.4h5.6"/>',
  student: '<path d="m2.8 9.4 9.2-4.6 9.2 4.6-9.2 4.6z"/><path d="M6.5 11.6v4.2c2 2 9 2 11 0v-4.2"/><path d="M21.2 9.4v5.2"/>',
  worker: '<rect x="3.2" y="7" width="17.6" height="12.4" rx="2.6"/><path d="M9 7V5.2h6V7"/><path d="M3.5 12.2c5.2 2.2 11.8 2.2 17 0"/><path d="M12 12.8v2.2"/>',
  nightcat: '<path d="M5 9.2 4.2 3.8l4.4 2.5a9 9 0 0 1 6.8 0l4.4-2.5L19 9.2a7.8 7.8 0 0 1 1 3.8c0 4.2-3.6 6.8-8 6.8s-8-2.6-8-6.8c0-1.4.4-2.7 1-3.8Z"/><path d="M9 12.8v1.8M15 12.8v1.8"/><path d="M10.8 16.2c.8-.5 1.6-.5 2.4 0"/>',
  scout: '<circle cx="12" cy="12" r="8.6"/><path d="m15.6 8.4-2 5.2-5.2 2 2-5.2z"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>',
  university: '<path d="M4 21V6.5L12 3l8 3.5V21"/><path d="M2.5 21h19"/><path d="M8 9.5h2M14 9.5h2M8 13.5h2M14 13.5h2M8 17.5h2M14 17.5h2"/>',
  office: '<path d="M6 21V4.5h9V21"/><path d="M15 9.5h3.5V21"/><path d="M3 21h18"/><path d="M9 8h1.2M12 8h1.2M9 11.5h1.2M12 11.5h1.2M9 15h1.2M12 15h1.2"/>',
  market: '<path d="M4.5 9.5 6 4h12l1.5 5.5"/><path d="M4.5 9.5h15v2.2a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0z"/><path d="M6 13.5V20h12v-6.4"/><path d="M9.5 20v-3.5h5V20"/>',
  luxury: '<path d="m3.5 8 4.6 4L12 5l3.9 7 4.6-4-1.8 10H5.3z"/><path d="M5.3 18h13.4"/><circle cx="12" cy="4.2" r="1" fill="currentColor" stroke="none"/>',
  catMark: '<path d="M5 9.4 4 3.6l4.6 2.6a9.2 9.2 0 0 1 6.8 0L20 3.6l-1 5.8a8.2 8.2 0 0 1 1 4c0 4.4-3.7 7-8 7s-8-2.6-8-7c0-1.5.4-2.9 1-4Z" fill="currentColor" fill-opacity=".14"/><path d="M8.7 12.6v2.2M15.3 12.6v2.2"/><path d="M10.6 16.2c.9-.5 1.9-.5 2.8 0"/>',
  spark: '<path d="M12 3.5 13.6 9l5.4 1.8-5.4 1.8L12 18l-1.6-5.4L5 10.8 10.4 9z"/><path d="M18.6 3.2v3M17.1 4.7h3"/>',
  alert: '<path d="M12 4 3.2 19h17.6z"/><path d="M12 9.5v4.2"/><circle cx="12" cy="16.4" r=".9" fill="currentColor" stroke="none"/>',
  clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.4V12l3.1 1.9"/>',
  target: '<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/>',
  info: '<circle cx="12" cy="12" r="8.8"/><path d="M12 10.8v5.4"/><circle cx="12" cy="7.8" r=".95" fill="currentColor" stroke="none"/>',
  settings: '<path d="M4 7h8M16 7h4M4 17h4M12 17h8"/><circle cx="14" cy="7" r="2.2"/><circle cx="10" cy="17" r="2.2"/>',
  moon: '<path d="M20.2 14.6A8.4 8.4 0 0 1 9.4 3.8a8.6 8.6 0 1 0 10.8 10.8Z"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.4M12 19v2.4M4.4 4.4l1.7 1.7M17.9 17.9l1.7 1.7M2.6 12H5M19 12h2.4M4.4 19.6l1.7-1.7M17.9 6.1l1.7-1.7"/>',
  shield: '<path d="M12 3 5 5.8v5.4c0 4.2 2.8 7.4 7 9.8 4.2-2.4 7-5.6 7-9.8V5.8z"/><path d="M8.8 12.2 11 14.4l4.2-4.4"/>',
  mask: '<path d="M4.2 8.4c2.4-1.6 5-2.2 7.8-2.2s5.4.6 7.8 2.2c.4 3.8-.6 7-2.8 9.4-1.6 1.7-3.2 2.2-5 1.2-1.8 1-3.4.5-5-1.2-2.2-2.4-3.2-5.6-2.8-9.4Z"/><path d="M8.2 10.6c.9-.4 1.9-.4 2.8 0M13 10.6c.9-.4 1.9-.4 2.8 0"/><path d="M9.2 15c1.8.9 3.8.9 5.6 0"/>'
};

export function icon(name, extraClass = '') {
  return wrap(ICON_PATHS[name] || ICON_PATHS.info, extraClass);
}

export function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((element) => {
    if (element.dataset.iconReady === '1') return;
    element.innerHTML = icon(element.dataset.icon);
    element.dataset.iconReady = '1';
  });
}
