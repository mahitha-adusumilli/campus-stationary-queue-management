import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import TokenCard from '../components/TokenCard';
import { QUEUE_STATUSES } from '../data/sampleQueue';
import { useQueue } from '../hooks/useQueue';
import {
  getTokenPosition,
  markTokenCancelled,
  saveActiveToken,
  saveQueue,
} from '../services/queueStorage';

export default function MyToken() {
  const location = useLocation();
  const navigate = useNavigate();
  const { queue, activeToken, settings } = useQueue();
  const [bannerMessage, setBannerMessage] = useState(
    () => location.state?.message || ''
  );
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const lastNotifiedRef = useRef('');

  // Clear router location state so success banners don't stay stuck on refresh.
  useEffect(() => {
    if (location.state?.message) {
      setBannerMessage(location.state.message);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  const queuePosition = activeToken
    ? getTokenPosition(queue, activeToken.id, settings)
    : null;

  // Fire browser notification when token is 1 away or currently serving.
  useEffect(() => {
    if (!notificationsEnabled || !activeToken) return;
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    let alertKey = '';
    let alertBody = '';

    if (activeToken.status === QUEUE_STATUSES.SERVING) {
      alertKey = `${activeToken.id}-serving`;
      alertBody = `Token ${activeToken.tokenNumber} is now being served!`;
    } else if (queuePosition && queuePosition.aheadCount === 1) {
      alertKey = `${activeToken.id}-next`;
      alertBody = `Token ${activeToken.tokenNumber} is up next — only 1 token ahead.`;
    }

    if (alertKey && lastNotifiedRef.current !== alertKey) {
      lastNotifiedRef.current = alertKey;
      new Notification('Campus Stationery Queue', { body: alertBody });
    }
  }, [notificationsEnabled, activeToken, queuePosition]);

  const handleToggleNotifications = async () => {
    if (notificationsEnabled) {
      setNotificationsEnabled(false);
      return;
    }

    if (typeof window === 'undefined' || !('Notification' in window)) {
      setBannerMessage('Browser notifications are not supported on this device.');
      return;
    }

    if (Notification.permission === 'granted') {
      setNotificationsEnabled(true);
      setBannerMessage('Turn alerts enabled for your token.');
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      setNotificationsEnabled(true);
      setBannerMessage('Turn alerts enabled for your token.');
    } else {
      setBannerMessage('Notification permission was declined.');
    }
  };

  const handleCancelToken = () => {
    if (!activeToken || activeToken.status !== QUEUE_STATUSES.WAITING) return;
    const confirmed = window.confirm(
      `Cancel token ${activeToken.tokenNumber}? This removes it from the active queue.`
    );
    if (!confirmed) return;

    const updatedQueue = markTokenCancelled(queue, activeToken.id);
    saveQueue(updatedQueue);
    setBannerMessage(`Token ${activeToken.tokenNumber} has been cancelled.`);
  };

  const handleClearToken = () => {
    saveActiveToken(null);
    setNotificationsEnabled(false);
    setBannerMessage('Active token cleared from your view.');
  };

  return (
    <div className="page-section">
      <div className="page-header no-print">
        <h1>My Token</h1>
        <p className="page-subtitle">
          Track your active token details, live queue position, and estimated
          wait time.
        </p>
      </div>

      {bannerMessage && (
        <div className="notice notice-success no-print" role="status">
          {bannerMessage}
        </div>
      )}

      <TokenCard
        token={activeToken}
        queuePosition={queuePosition}
        onCancelToken={activeToken ? handleCancelToken : undefined}
        onClearToken={activeToken ? handleClearToken : undefined}
        notificationsEnabled={notificationsEnabled}
        onToggleNotifications={handleToggleNotifications}
      />
    </div>
  );
}
