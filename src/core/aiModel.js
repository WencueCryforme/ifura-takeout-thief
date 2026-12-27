/* 轻量自研 AI 经验进化: 分阵营线性权重、IndexedDB 储存、双向带权学习与线性衰减 */
const DB_NAME = 'whatif-ura-takeout-thief.ai.v1';
const STORE = 'factions';
const INITIAL_SAMPLES = 12;
const BASE_LR = 0.12;
const DECAY_SPAN = 60;
const WEIGHT_LIMIT = 1.5;
const OWN_WIN_RATE = 0.75;
const OPP_WIN_RATE = 0.25;

export const AI_FEATURE_COUNT = 6;

const INITIAL_WEIGHTS = Object.freeze({
  thief: Object.freeze([-0.45, 0.25, -0.30, -0.20, 0.30, 0]),
  catcher: Object.freeze([0.25, 0, 0.35, 0.15, 0.30, 0])
});

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function makeRecord(faction) {
  return {
    id: faction,
    weights: [...INITIAL_WEIGHTS[faction]],
    bias: 0,
    samples: INITIAL_SAMPLES
  };
}

function openDb() {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function readRecords(db) {
  return new Promise((resolve) => {
    if (!db) {
      resolve(null);
      return;
    }
    try {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function writeRecord(db, record) {
  if (!db) return;
  try {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(record);
  } catch {
    /* 存储不可用时退回内存权重 */
  }
}

function eraseRecords(db) {
  if (!db) return;
  try {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).clear();
  } catch {
    /* 存储不可用时仅重置内存权重 */
  }
}

function normalize(features) {
  const raw = Array.isArray(features) ? features : [];
  return Array.from({ length: AI_FEATURE_COUNT }, (_, i) => {
    const value = Number(raw[i]);
    return Number.isFinite(value) ? clamp(value, -1, 1) : 0;
  });
}

export function buildFeatures({ faction, bag = null, shift = null, lastOutcome = 0 }) {
  const conspicuous = bag?.conspicuous ? (bag.conspicuous - 1) / 2 : 0.5;
  const crowd = shift?.crowdState === 'peak' ? 1 : shift?.crowdState === 'sparse' ? 0 : 0.5;
  const watcher = shift?.watcherState === 'patrol' ? 1 : shift?.watcherState === 'look' ? 0.5 : 0;
  const alertRatio = shift && shift.maxAlert > 0 ? shift.alert / shift.maxAlert : 0;
  const linger = clamp(alertRatio, 0, 1);
  const valuable = bag?.seal ? 1 : 0;
  const outcome = clamp(Number(lastOutcome) || 0, -1, 1);
  return [conspicuous, crowd, watcher, linger, valuable, outcome];
}

export function createAiModel() {
  const memory = {
    thief: makeRecord('thief'),
    catcher: makeRecord('catcher')
  };
  let db = null;
  let ready = false;
  let pendingClear = false;
  const pendingRecords = [];

  const load = async () => {
    if (ready) return memory;
    db = await openDb();
    const records = await readRecords(db);
    if (!pendingClear && Array.isArray(records)) {
      for (const record of records) {
        const target = memory[record?.id];
        if (!target) continue;
        const weights = normalize(record.weights);
        if (record.weights?.length === AI_FEATURE_COUNT) target.weights = weights;
        target.bias = clamp(Number(record.bias) || 0, -WEIGHT_LIMIT, WEIGHT_LIMIT);
        target.samples = Math.max(INITIAL_SAMPLES, Math.floor(Number(record.samples) || INITIAL_SAMPLES));
      }
    }
    ready = true;
    pendingClear = false;
    while (pendingRecords.length) writeRecord(db, pendingRecords.shift());
    return memory;
  };

  const score = (faction, features) => {
    const target = memory[faction === 'catcher' ? 'catcher' : 'thief'];
    const vector = normalize(features);
    let total = target.bias;
    for (let i = 0; i < AI_FEATURE_COUNT; i += 1) {
      total += target.weights[i] * vector[i];
    }
    return total;
  };

  const update = (faction, features, rate, sign) => {
    const target = memory[faction];
    const vector = normalize(features);
    const lr = BASE_LR / (1 + target.samples / DECAY_SPAN);
    for (let i = 0; i < AI_FEATURE_COUNT; i += 1) {
      target.weights[i] = clamp(
        target.weights[i] + lr * rate * sign * vector[i],
        -WEIGHT_LIMIT,
        WEIGHT_LIMIT
      );
    }
    target.samples += 1;
    const snapshot = { ...target, weights: [...target.weights] };
    if (ready) writeRecord(db, snapshot);
    else pendingRecords.push(snapshot);
  };

  const record = ({ faction, won, features, opponentFeatures = null }) => {
    const player = faction === 'catcher' ? 'catcher' : 'thief';
    const opponent = player === 'thief' ? 'catcher' : 'thief';
    const selfFeatures = normalize(features);
    const otherFeatures = normalize(opponentFeatures || features);
    if (won) {
      update(player, selfFeatures, OWN_WIN_RATE, 1);
      update(opponent, selfFeatures, OPP_WIN_RATE, -1);
    } else {
      update(player, otherFeatures, OPP_WIN_RATE, -1);
      update(opponent, selfFeatures, OWN_WIN_RATE, 1);
    }
  };

  const clear = () => {
    memory.thief = makeRecord('thief');
    memory.catcher = makeRecord('catcher');
    if (ready) eraseRecords(db);
    else {
      pendingClear = true;
      pendingRecords.length = 0;
    }
  };

  const getState = (faction) => {
    const target = memory[faction];
    return {
      weights: [...target.weights],
      bias: target.bias,
      samples: target.samples
    };
  };

  return { load, score, record, clear, getState };
}
