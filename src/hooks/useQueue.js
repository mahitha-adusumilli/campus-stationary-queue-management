import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ACTIVE_TOKEN_STORAGE_KEY,
  QUEUE_STORAGE_KEY,
  QUEUE_UPDATED_EVENT,
  SETTINGS_STORAGE_KEY,
  loadActiveTokenId,
  loadQueue,
  loadSettings,
} from '../services/queueStorage';

/**
 * Subscribes a component to live queue, active token, and settings updates
 * across the current tab and other browser tabs without double-reading storage.
 */
export function useQueue() {
  const [queue, setQueue] = useState(() => loadQueue());
  const [activeTokenId, setActiveTokenId] = useState(() => loadActiveTokenId());
  const [settings, setSettings] = useState(() => loadSettings());

  const activeToken = useMemo(() => {
    if (!activeTokenId) return null;
    return queue.find((item) => item.id === activeTokenId) || null;
  }, [queue, activeTokenId]);

  const refresh = useCallback(() => {
    setQueue(loadQueue());
    setActiveTokenId(loadActiveTokenId());
    setSettings(loadSettings());
  }, []);

  useEffect(() => {
    const handleCustomUpdate = () => refresh();
    const handleStorageChange = (event) => {
      if (
        event.key === null ||
        event.key === QUEUE_STORAGE_KEY ||
        event.key === ACTIVE_TOKEN_STORAGE_KEY ||
        event.key === SETTINGS_STORAGE_KEY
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

  return { queue, activeToken, settings, refresh };
}
