/* 数字与时长展示: 金币低于一万保留千分位,超过后切换中文紧凑单位 */
export function formatNumber(value) {
  const number = Number(value) || 0;
  const sign = number < 0 ? '-' : '';
  const abs = Math.abs(number);
  if (abs < 10000) {
    return sign + Math.round(abs).toLocaleString('en-US');
  }
  const units = [
    [1e12, '万亿'],
    [1e8, '亿'],
    [1e4, '万']
  ];
  for (const [size, suffix] of units) {
    if (abs >= size) {
      const scaled = abs / size;
      const digits = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
      const text = scaled.toFixed(digits).replace(/\.?0+$/, '');
      return `${sign}${text}${suffix}`;
    }
  }
  return sign + Math.round(abs).toLocaleString('en-US');
}

export function formatExact(value) {
  return Math.max(0, Math.round(Number(value) || 0)).toLocaleString('en-US');
}

export function formatPercent(value, digits = 1) {
  const number = (Number(value) || 0) * 100;
  return `${number.toFixed(digits).replace(/\.0+$/, '')}%`;
}

export function formatMultiplier(value) {
  const number = Number(value) || 0;
  return `×${(Math.round(number * 100) / 100).toFixed(2).replace(/\.?0+$/, '')}`;
}

export function formatDuration(totalSeconds) {
  const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0 && minutes > 0) return `${hours} 小时 ${minutes} 分钟`;
  if (hours > 0) return `${hours} 小时`;
  if (minutes > 0) return `${minutes} 分钟`;
  return `${seconds} 秒`;
}
