import {
  QUEUE_STATUSES,
  SERVICE_ESTIMATED_MINUTES,
  SHOP_STATUSES,
  sampleQueue,
} from '../data/sampleQueue';

export const QUEUE_STORAGE_KEY = 'stationery_queue_items';
export const ACTIVE_TOKEN_STORAGE_KEY = 'stationery_active_token_id';
export const SETTINGS_STORAGE_KEY = 'stationery_queue_settings';
export const THEME_STORAGE_KEY = 'stationery_theme';
export const ADMIN_SESSION_KEY = 'stationery_admin_authenticated';
export const QUEUE_UPDATED_EVENT = 'stationery-queue-updated';
export const AVG_SERVICE_MINUTES = 5;

const VALID_STATUS_SET = new Set(Object.values(QUEUE_STATUSES));
const VALID_SHOP_STATUS_SET = new Set(Object.values(SHOP_STATUSES));

export const DEFAULT_SETTINGS = {
  avgServiceMinutes: AVG_SERVICE_MINUTES,
  shopStatus: SHOP_STATUSES.OPEN,
  useServiceBasedEstimate: false,
};

function cloneSampleQueue() {
  return sampleQueue.map((item) => ({ ...item }));
}

function isValidQueueItem(item) {
  return (
    item &&
    typeof item === 'object' &&
    typeof item.id === 'string' &&
    typeof item.tokenNumber === 'string' &&
    typeof item.studentName === 'string' &&
    typeof item.studentId === 'string' &&
    typeof item.department === 'string' &&
    typeof item.serviceType === 'string' &&
    typeof item.status === 'string' &&
    VALID_STATUS_SET.has(item.status) &&
    typeof item.createdAt === 'string'
  );
}

/**
 * Ensures at most one item has Currently Serving status (auto-healing corrupted storage).
 */
function normalizeSingleServing(queue) {
  let foundServing = false;
  return queue.map((item) => {
    if (item.status === QUEUE_STATUSES.SERVING) {
      if (!foundServing) {
        foundServing = true;
        return item;
      }
      return { ...item, status: QUEUE_STATUSES.WAITING };
    }
    return item;
  });
}

function notifyQueueUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(QUEUE_UPDATED_EVENT));
  }
}

function parseTokenNumericPart(tokenNumber) {
  if (typeof tokenNumber !== 'string') return 0;
  const match = tokenNumber.match(/(\d+)$/);
  return match ? Number.parseInt(match[1], 10) : 0;
}

export function loadQueue() {
  try {
    const raw = window.localStorage.getItem(QUEUE_STORAGE_KEY);
    if (!raw) {
      const seeded = cloneSampleQueue();
      window.localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every(isValidQueueItem)) {
      const seeded = cloneSampleQueue();
      window.localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }

    return normalizeSingleServing(parsed);
  } catch {
    const seeded = cloneSampleQueue();
    try {
      window.localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(seeded));
    } catch {
      // Ignore storage write errors.
    }
    return seeded;
  }
}

export function saveQueue(queue) {
  const safeQueue = Array.isArray(queue) ? normalizeSingleServing(queue) : [];
  try {
    window.localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(safeQueue));
  } catch {
    // Ignore storage write errors.
  }
  notifyQueueUpdated();
  return safeQueue;
}

export function loadActiveTokenId() {
  try {
    return window.localStorage.getItem(ACTIVE_TOKEN_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

export function loadActiveToken(queue) {
  const tokenId = loadActiveTokenId();
  if (!tokenId) return null;
  const currentQueue = Array.isArray(queue) ? queue : loadQueue();
  return currentQueue.find((item) => item.id === tokenId) || null;
}

export function saveActiveToken(tokenId) {
  try {
    if (tokenId) {
      window.localStorage.setItem(ACTIVE_TOKEN_STORAGE_KEY, tokenId);
    } else {
      window.localStorage.removeItem(ACTIVE_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage write errors.
  }
  notifyQueueUpdated();
}

export function loadSettings() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    const avgMinutes = Number(parsed?.avgServiceMinutes);
    const shopStatus = VALID_SHOP_STATUS_SET.has(parsed?.shopStatus)
      ? parsed.shopStatus
      : SHOP_STATUSES.OPEN;

    return {
      avgServiceMinutes:
        Number.isFinite(avgMinutes) && avgMinutes >= 1 && avgMinutes <= 60
          ? Math.round(avgMinutes)
          : AVG_SERVICE_MINUTES,
      shopStatus,
      useServiceBasedEstimate: Boolean(parsed?.useServiceBasedEstimate),
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(nextSettings) {
  const current = loadSettings();
  const merged = { ...current, ...nextSettings };
  const avgMinutes = Number(merged.avgServiceMinutes);
  const safe = {
    avgServiceMinutes:
      Number.isFinite(avgMinutes) && avgMinutes >= 1 && avgMinutes <= 60
        ? Math.round(avgMinutes)
        : AVG_SERVICE_MINUTES,
    shopStatus: VALID_SHOP_STATUS_SET.has(merged.shopStatus)
      ? merged.shopStatus
      : SHOP_STATUSES.OPEN,
    useServiceBasedEstimate: Boolean(merged.useServiceBasedEstimate),
  };

  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(safe));
  } catch {
    // Ignore storage write errors.
  }
  notifyQueueUpdated();
  return safe;
}

export function estimateItemDuration(item, settings = DEFAULT_SETTINGS) {
  if (settings?.useServiceBasedEstimate) {
    return SERVICE_ESTIMATED_MINUTES[item?.serviceType] ?? settings.avgServiceMinutes ?? AVG_SERVICE_MINUTES;
  }
  return settings?.avgServiceMinutes ?? AVG_SERVICE_MINUTES;
}

export function generateNextTokenNumber(queue = []) {
  const maxNumber = queue.reduce((max, item) => {
    const num = parseTokenNumericPart(item?.tokenNumber);
    return num > max ? num : max;
  }, 0);

  return `ST-${String(maxNumber + 1).padStart(3, '0')}`;
}

export function createTokenId(queue = []) {
  const existingIds = new Set(queue.map((item) => item.id));
  let counter = queue.length + 101;
  let candidate = `tok-${counter}`;

  while (existingIds.has(candidate)) {
    counter += 1;
    candidate = `tok-${counter}`;
  }

  return candidate;
}

export function findActiveTokenByStudentId(queue = [], studentId = '') {
  const normalized = String(studentId).trim().toUpperCase();
  if (!normalized) return null;

  return (
    queue.find(
      (item) =>
        item.studentId.toUpperCase() === normalized &&
        (item.status === QUEUE_STATUSES.WAITING ||
          item.status === QUEUE_STATUSES.SERVING)
    ) || null
  );
}

export function sortQueueFCFS(queue = []) {
  return [...queue].sort((a, b) => {
    const timeA = Date.parse(a.createdAt) || 0;
    const timeB = Date.parse(b.createdAt) || 0;
    if (timeA !== timeB) return timeA - timeB;
    return parseTokenNumericPart(a.tokenNumber) - parseTokenNumericPart(b.tokenNumber);
  });
}

export function sortQueueForDisplay(queue = []) {
  const statusRank = {
    [QUEUE_STATUSES.SERVING]: 0,
    [QUEUE_STATUSES.WAITING]: 1,
    [QUEUE_STATUSES.COMPLETED]: 2,
    [QUEUE_STATUSES.CANCELLED]: 3,
  };

  return sortQueueFCFS(queue).sort((a, b) => {
    const rankA = statusRank[a.status] ?? 99;
    const rankB = statusRank[b.status] ?? 99;
    return rankA - rankB;
  });
}

export function getQueueStats(queue = [], settings = DEFAULT_SETTINGS) {
  const servingToken =
    queue.find((item) => item.status === QUEUE_STATUSES.SERVING) || null;
  const waitingItems = sortQueueFCFS(
    queue.filter((item) => item.status === QUEUE_STATUSES.WAITING)
  );
  const completedCount = queue.filter(
    (item) => item.status === QUEUE_STATUSES.COMPLETED
  ).length;
  const cancelledCount = queue.filter(
    (item) => item.status === QUEUE_STATUSES.CANCELLED
  ).length;

  const waitingDuration = waitingItems.reduce(
    (sum, item) => sum + estimateItemDuration(item, settings),
    0
  );
  const servingDuration = servingToken
    ? estimateItemDuration(servingToken, settings)
    : 0;

  return {
    total: queue.length,
    waiting: waitingItems.length,
    serving: servingToken ? 1 : 0,
    servingToken,
    completed: completedCount,
    cancelled: cancelledCount,
    estimatedWaitMinutes: waitingDuration + servingDuration,
    waitingItems,
  };
}

export function getTokenPosition(queue = [], tokenId, settings = DEFAULT_SETTINGS) {
  if (!tokenId) return null;

  const target = queue.find((item) => item.id === tokenId);
  if (!target || target.status !== QUEUE_STATUSES.WAITING) return null;

  const waitingItems = sortQueueFCFS(
    queue.filter((item) => item.status === QUEUE_STATUSES.WAITING)
  );
  const index = waitingItems.findIndex((item) => item.id === tokenId);
  if (index === -1) return null;

  const servingToken =
    queue.find((item) => item.status === QUEUE_STATUSES.SERVING) || null;
  const aheadWaiting = waitingItems.slice(0, index);
  const aheadCount = aheadWaiting.length + (servingToken ? 1 : 0);

  const estimatedWaitMinutes =
    aheadWaiting.reduce(
      (sum, item) => sum + estimateItemDuration(item, settings),
      0
    ) + (servingToken ? estimateItemDuration(servingToken, settings) : 0);

  return {
    position: index + 1,
    aheadCount,
    estimatedWaitMinutes,
  };
}

export function callNextToken(queue = []) {
  const waitingItems = sortQueueFCFS(
    queue.filter((item) => item.status === QUEUE_STATUSES.WAITING)
  );
  const nextToken = waitingItems[0] || null;

  if (!nextToken) {
    return { queue: [...queue], promotedToken: null };
  }

  const now = new Date().toISOString();
  const updatedQueue = queue.map((item) => {
    if (item.id === nextToken.id) {
      return { ...item, status: QUEUE_STATUSES.SERVING };
    }
    if (item.status === QUEUE_STATUSES.SERVING) {
      return { ...item, status: QUEUE_STATUSES.COMPLETED, completedAt: now };
    }
    return item;
  });

  return {
    queue: updatedQueue,
    promotedToken: updatedQueue.find((item) => item.id === nextToken.id) || null,
  };
}

export function markTokenServing(queue = [], tokenId) {
  const target = queue.find((item) => item.id === tokenId);
  if (
    !target ||
    target.status === QUEUE_STATUSES.COMPLETED ||
    target.status === QUEUE_STATUSES.CANCELLED
  ) {
    return [...queue];
  }

  const now = new Date().toISOString();
  return queue.map((item) => {
    if (item.id === tokenId) {
      return { ...item, status: QUEUE_STATUSES.SERVING };
    }
    if (item.status === QUEUE_STATUSES.SERVING) {
      return { ...item, status: QUEUE_STATUSES.COMPLETED, completedAt: now };
    }
    return item;
  });
}

export function markTokenCompleted(queue = [], tokenId) {
  const now = new Date().toISOString();
  return queue.map((item) =>
    item.id === tokenId
      ? { ...item, status: QUEUE_STATUSES.COMPLETED, completedAt: now }
      : item
  );
}

export function markTokenCancelled(queue = [], tokenId) {
  return queue.map((item) =>
    item.id === tokenId && item.status === QUEUE_STATUSES.WAITING
      ? { ...item, status: QUEUE_STATUSES.CANCELLED }
      : item
  );
}

/**
 * Re-open a Completed or Cancelled token back into Waiting status.
 */
export function reopenToken(queue = [], tokenId) {
  return queue.map((item) => {
    if (
      item.id === tokenId &&
      (item.status === QUEUE_STATUSES.COMPLETED ||
        item.status === QUEUE_STATUSES.CANCELLED)
    ) {
      const rest = { ...item, status: QUEUE_STATUSES.WAITING };
      delete rest.completedAt;
      return rest;
    }
    return item;
  });
}

/**
 * Skip a waiting token by moving its effective queue timestamp to the back.
 */
export function skipTokenToBack(queue = [], tokenId) {
  const target = queue.find((item) => item.id === tokenId);
  if (!target || target.status !== QUEUE_STATUSES.WAITING) {
    return [...queue];
  }

  const maxTime = queue.reduce((max, item) => {
    const t = Date.parse(item.createdAt) || 0;
    return t > max ? t : max;
  }, Date.now());

  const newTimestamp = new Date(Math.max(Date.now(), maxTime) + 1000).toISOString();
  return queue.map((item) =>
    item.id === tokenId ? { ...item, createdAt: newTimestamp } : item
  );
}

export function resetQueueStorage() {
  const seeded = cloneSampleQueue();
  try {
    window.localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(seeded));
    window.localStorage.removeItem(ACTIVE_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage write errors.
  }
  notifyQueueUpdated();
  return seeded;
}

export function exportQueueToCSV(queue = []) {
  const headers = [
    'Token Number',
    'Student Name',
    'Student ID',
    'Department',
    'Year of Study',
    'Service Type',
    'Description',
    'Status',
    'Created At',
    'Completed At',
  ];

  const escapeCell = (value) => {
    const str = String(value ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = sortQueueFCFS(queue).map((item) =>
    [
      item.tokenNumber,
      item.studentName,
      item.studentId,
      item.department,
      item.yearOfStudy || '',
      item.serviceType,
      item.description || '',
      item.status,
      item.createdAt,
      item.completedAt || '',
    ]
      .map(escapeCell)
      .join(',')
  );

  return [headers.map(escapeCell).join(','), ...rows].join('\n');
}

export function maskStudentName(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Student';
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

export function maskStudentId(studentId = '') {
  const id = String(studentId).trim();
  if (id.length <= 4) return id.replace(/./g, '*');
  return `${id.slice(0, 2)}***${id.slice(-3)}`;
}

export function formatTimestamp(isoString) {
  if (!isoString) return 'N/A';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}
