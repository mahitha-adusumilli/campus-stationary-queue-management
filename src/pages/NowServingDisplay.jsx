import { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minimize2, Volume2, VolumeX } from 'lucide-react';
import { SHOP_INFO, SHOP_STATUSES } from '../data/sampleQueue';
import { useQueue } from '../hooks/useQueue';
import { getQueueStats, maskStudentName } from '../services/queueStorage';

function playChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {
    // Ignore audio errors if blocked by browser autoplay policy.
  }
}

export default function NowServingDisplay() {
  const { queue, settings } = useQueue();
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef(null);
  const prevServingIdRef = useRef(null);

  const stats = useMemo(() => getQueueStats(queue, settings), [queue, settings]);
  const upNext = stats.waitingItems.slice(0, 3);

  useEffect(() => {
    const currentId = stats.servingToken?.id || null;
    if (
      soundEnabled &&
      prevServingIdRef.current !== null &&
      currentId &&
      currentId !== prevServingIdRef.current
    ) {
      playChime();
    }
    prevServingIdRef.current = currentId;
  }, [stats.servingToken, soundEnabled]);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be unavailable in some browsers.
    }
  };

  return (
    <div ref={containerRef} className="kiosk-display">
      <div className="kiosk-topbar">
        <div>
          <span className="kiosk-shop-name">{SHOP_INFO.name}</span>
          <span
            className={`kiosk-status-pill ${
              settings.shopStatus === SHOP_STATUSES.OPEN ? 'open' : 'paused'
            }`}
          >
            {settings.shopStatus}
          </span>
        </div>
        <div className="actions-bar">
          <button
            type="button"
            className="kiosk-btn"
            onClick={() => setSoundEnabled((prev) => !prev)}
            aria-label={soundEnabled ? 'Mute chime alert' : 'Enable chime alert'}
          >
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
            <span>{soundEnabled ? 'Sound On' : 'Sound Off'}</span>
          </button>
          <button
            type="button"
            className="kiosk-btn"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
            <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
          </button>
        </div>
      </div>

      <div className="kiosk-main">
        <span className="kiosk-label">NOW SERVING</span>
        {stats.servingToken ? (
          <>
            <div className="kiosk-token-number">
              {stats.servingToken.tokenNumber}
            </div>
            <div className="kiosk-service">{stats.servingToken.serviceType}</div>
            <div className="kiosk-student">
              {maskStudentName(stats.servingToken.studentName)} &bull;{' '}
              {stats.servingToken.department}
            </div>
          </>
        ) : (
          <div className="kiosk-empty">No token is currently being served</div>
        )}
      </div>

      <div className="kiosk-footer">
        <div className="kiosk-upnext-label">
          UP NEXT ({stats.waiting} waiting &bull; ~{stats.estimatedWaitMinutes}{' '}
          mins total)
        </div>
        <div className="kiosk-upnext-grid">
          {upNext.length > 0 ? (
            upNext.map((item) => (
              <div key={item.id} className="kiosk-upnext-card">
                <div className="kiosk-upnext-token">{item.tokenNumber}</div>
                <div className="kiosk-upnext-service">{item.serviceType}</div>
              </div>
            ))
          ) : (
            <div className="kiosk-upnext-empty">Waiting queue is empty</div>
          )}
        </div>
      </div>
    </div>
  );
}
