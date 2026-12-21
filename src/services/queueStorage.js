import { QUEUE_STATUSES, sampleQueue } from '../data/sampleQueue';

export const QUEUE_STORAGE_KEY = 'stationery_queue_items';
export const ACTIVE_TOKEN_STORAGE_KEY = 'stationery_active_token_id';
export const QUEUE_UPDATED_EVENT = 'stationery-queue-updated';
export const AVG_SERVICE_MINUTES = 5;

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
    typeof item.createdAt === 'string'
  );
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

/**
 * Load queue items safely from LocalStorage, seeding with sampleQueue on first load
 * or when stored data is corrupted/malformed.
 */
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

    return parsed;
  } catch {
    const seeded = cloneSampleQueue();
    try {
      window.localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(seeded));
    } catch {
      // Ignore storage write errors (e.g. private browsing quota limits).
    }
    return seeded;
  }
}

/**
 * Save the queue array to LocalStorage and notify listeners.
 */
export function saveQueue(queue) {
  const safeQueue = Array.isArray(queue) ? queue : [];
  try {
    window.localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(safeQueue));
  } catch {
    // Ignore storage write errors.
  }
  notifyQueueUpdated();
  return safeQueue;
}

/**
 * Retrieve the currently active student's token from LocalStorage.
 */
export function loadActiveToken(queue) {
  try {
    const tokenId = window.localStorage.getItem(ACTIVE_TOKEN_STORAGE_KEY);
    if (!tokenId) return null;

    const currentQueue = Array.isArray(queue) ? queue : loadQueue();
    return currentQueue.find((item) => item.id === tokenId) || null;
  } catch {
    return null;
  }
}

/**
 * Save (or clear when null/empty) the active student token ID in LocalStorage.
 */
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

/**
 * Generate the next unique sequential token number (e.g., ST-010).
 */
export function generateNextTokenNumber(queue = []) {
  const maxNumber = queue.reduce((max, item) => {
    const num = parseTokenNumericPart(item?.tokenNumber);
    return num > max ? num : max;
  }, 0);

  return `ST-${String(maxNumber + 1).padStart(3, '0')}`;
}

/**
 * Generate a collision-free unique token ID.
 */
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

/**
 * Sort queue entries in first-come, first-served (FCFS) order by createdAt,
 * breaking ties using the numeric token number.
 */
export function sortQueueFCFS(queue = []) {
  return [...queue].sort((a, b) => {
    const timeA = Date.parse(a.createdAt) || 0;
    const timeB = Date.parse(b.createdAt) || 0;
    if (timeA !== timeB) return timeA - timeB;
    return parseTokenNumericPart(a.tokenNumber) - parseTokenNumericPart(b.tokenNumber);
  });
}

/**
 * Order tokens for display: Currently Serving first, then Waiting (FCFS), then Completed.
 */
export function sortQueueForDisplay(queue = []) {
  const statusRank = {
    [QUEUE_STATUSES.SERVING]: 0,
    [QUEUE_STATUSES.WAITING]: 1,
    [QUEUE_STATUSES.COMPLETED]: 2,
  };

  return sortQueueFCFS(queue).sort((a, b) => {
    const rankA = statusRank[a.status] ?? 99;
    const rankB = statusRank[b.status] ?? 99;
    return rankA - rankB;
  });
}

/**
 * Compute live summary statistics from the queue.
 */
export function getQueueStats(queue = []) {
  const servingToken =
    queue.find((item) => item.status === QUEUE_STATUSES.SERVING) || null;
  const waitingItems = sortQueueFCFS(
    queue.filter((item) => item.status === QUEUE_STATUSES.WAITING)
  );
  const completedCount = queue.filter(
    (item) => item.status === QUEUE_STATUSES.COMPLETED
  ).length;

  return {
    total: queue.length,
    waiting: waitingItems.length,
    serving: servingToken ? 1 : 0,
    servingToken,
    completed: completedCount,
    estimatedWaitMinutes: waitingItems.length * AVG_SERVICE_MINUTES,
    waitingItems,
  };
}

/**
 * Compute a waiting token's position and how many tokens are ahead of it.
 */
export function getTokenPosition(queue = [], tokenId) {
  if (!tokenId) return null;

  const target = queue.find((item) => item.id === tokenId);
  if (!target || target.status !== QUEUE_STATUSES.WAITING) return null;

  const waitingItems = sortQueueFCFS(
    queue.filter((item) => item.status === QUEUE_STATUSES.WAITING)
  );
  const index = waitingItems.findIndex((item) => item.id === tokenId);
  if (index === -1) return null;

  const hasServing = queue.some((item) => item.status === QUEUE_STATUSES.SERVING);
  const aheadCount = index + (hasServing ? 1 : 0);

  return {
    position: index + 1,
    aheadCount,
    estimatedWaitMinutes: aheadCount * AVG_SERVICE_MINUTES,
  };
}

/**
 * Call next waiting token: complete current serving token (if any)
 * and promote the earliest FCFS waiting token to Currently Serving.
 */
export function callNextToken(queue = []) {
  const waitingItems = sortQueueFCFS(
    queue.filter((item) => item.status === QUEUE_STATUSES.WAITING)
  );
  const nextToken = waitingItems[0] || null;

  if (!nextToken) {
    return { queue: [...queue], promotedToken: null };
  }

  const updatedQueue = queue.map((item) => {
    if (item.id === nextToken.id) {
      return { ...item, status: QUEUE_STATUSES.SERVING };
    }
    if (item.status === QUEUE_STATUSES.SERVING) {
      return { ...item, status: QUEUE_STATUSES.COMPLETED };
    }
    return item;
  });

  return {
    queue: updatedQueue,
    promotedToken: updatedQueue.find((item) => item.id === nextToken.id) || null,
  };
}

/**
 * Mark a specific token as Currently Serving, enforcing the single active serving rule.
 * Any previously serving token is automatically marked Completed.
 */
export function markTokenServing(queue = [], tokenId) {
  const target = queue.find((item) => item.id === tokenId);
  if (!target || target.status === QUEUE_STATUSES.COMPLETED) {
    return [...queue];
  }

  return queue.map((item) => {
    if (item.id === tokenId) {
      return { ...item, status: QUEUE_STATUSES.SERVING };
    }
    if (item.status === QUEUE_STATUSES.SERVING) {
      return { ...item, status: QUEUE_STATUSES.COMPLETED };
    }
    return item;
  });
}

/**
 * Mark a specific token as Completed.
 */
export function markTokenCompleted(queue = [], tokenId) {
  return queue.map((item) =>
    item.id === tokenId ? { ...item, status: QUEUE_STATUSES.COMPLETED } : item
  );
}

/**
 * Reset queue data back to initial sample entries and clear the active token.
 */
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

/**
 * Mask student full name for public queue displays (e.g. "Sneha Kulkarni" -> "Sneha K.").
 */
export function maskStudentName(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Student';
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

/**
 * Mask student ID for public queue displays (e.g. "IT2024022" -> "IT***022").
 */
export function maskStudentId(studentId = '') {
  const id = String(studentId).trim();
  if (id.length <= 4) return id.replace(/./g, '*');
  return `${id.slice(0, 2)}***${id.slice(-3)}`;
}

/**
 * Format an ISO timestamp into a readable local date/time string.
 */
export function formatTimestamp(isoString) {
  if (!isoString) return 'N/A';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}
