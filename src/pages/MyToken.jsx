import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import TokenCard from '../components/TokenCard';
import { useQueue } from '../hooks/useQueue';
import { getTokenPosition, saveActiveToken } from '../services/queueStorage';

export default function MyToken() {
  const location = useLocation();
  const { queue, activeToken } = useQueue();
  const [bannerMessage, setBannerMessage] = useState(
    () => location.state?.message || ''
  );

  useEffect(() => {
    if (location.state?.message) {
      setBannerMessage(location.state.message);
    }
  }, [location.state]);

  const queuePosition = activeToken
    ? getTokenPosition(queue, activeToken.id)
    : null;

  const handleClearToken = () => {
    saveActiveToken(null);
    setBannerMessage('Active token cleared from your view.');
  };

  return (
    <div className="page-section">
      <div className="page-header">
        <h1>My Token</h1>
        <p className="page-subtitle">
          Track your active token details and live queue position.
        </p>
      </div>

      {bannerMessage && (
        <div className="notice notice-success" role="status">
          {bannerMessage}
        </div>
      )}

      <TokenCard
        token={activeToken}
        queuePosition={queuePosition}
        onClearToken={activeToken ? handleClearToken : undefined}
      />
    </div>
  );
}
