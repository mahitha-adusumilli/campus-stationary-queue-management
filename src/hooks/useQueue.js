import { useCallback, useEffect, useState } from 'react';
import {
  ACTIVE_TOKEN_STORAGE_KEY,
  QUEUE_STORAGE_KEY,
  QUEUE_UPDATED_EVENT,
  loadActiveToken,
  loadQueue,
} from '../services/queueStorage';

/**
 * Subscribes a component to live queue and active token updates
 * across the current tab and other browser tabs.
 */
export function useQueue() {
  const [queue, setQueue] = useState(() => loadQueue());
  const [activeToken, setActiveToken] = useState(() => {
    const initialQueue = loadQueue();
    return loadActiveToken(initialQueue);
  });

  const refresh = useCallback(() => {
    const nextQueue = loadQueue();
    setQueue(nextQueue);
    setActiveToken(loadActiveToken(nextQueue));
  }, []);

  useEffect(() => {
    const handleCustomUpdate = () => refresh();
    const handleStorageChange = (event) => {
      if (
        event.key === null ||
        event.key === QUEUE_STORAGE_KEY ||
        event.key === ACTIVE_TOKEN_STORAGE_KEY
      ) {
        refresh();
      }
    };

    window.addEventListener(QUEUE_UPDATED_EVENT, handleCustomUpdate);
    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener(QUEUE_UPDATED_EVENT, handleCustomUpdate);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [refresh]);

  return { queue, activeToken, refresh, setQueue };
}
