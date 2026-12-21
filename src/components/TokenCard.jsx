import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, Clock, Copy, Printer, Ticket, XCircle } from 'lucide-react';
import { QUEUE_STATUSES } from '../data/sampleQueue';
import { formatTimestamp } from '../services/queueStorage';

function getStatusClassName(status) {
  if (status === QUEUE_STATUSES.SERVING) return 'status-label status-serving';
  if (status === QUEUE_STATUSES.COMPLETED) return 'status-label status-completed';
  if (status === QUEUE_STATUSES.CANCELLED) return 'status-label status-cancelled';
  return 'status-label status-waiting';
}

export default function TokenCard({
  token,
  queuePosition = null,
  onClearToken,
  onCancelToken,
  notificationsEnabled = false,
  onToggleNotifications,
}) {
  const [copied, setCopied] = useState(false);

  if (!token) {
    return (
      <div className="card empty-state">
        <Ticket size={32} className="empty-state-icon" aria-hidden="true" />
        <h3>No active token yet</h3>
        <p>You haven&apos;t requested a stationery queue token in this browser.</p>
        <Link className="button-link btn-primary" to="/generate">
          Generate Token
        </Link>
      </div>
    );
  }

  const handleCopyToken = async () => {
    try {
      await navigator.clipboard.writeText(token.tokenNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable.
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const isWaiting = token.status === QUEUE_STATUSES.WAITING;
  const isServing = token.status === QUEUE_STATUSES.SERVING;
  const isCompleted = token.status === QUEUE_STATUSES.COMPLETED;
  const isCancelled = token.status === QUEUE_STATUSES.CANCELLED;

  return (
    <div className="card token-card print-slip">
      <div className="token-card-header">
        <div>
          <span className="token-label">Token Number</span>
          <div className="token-number-row">
            <h2 className="token-number">{token.tokenNumber}</h2>
            <button
              type="button"
              className="btn-small btn-secondary no-print"
              onClick={handleCopyToken}
              aria-label="Copy token number"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
        <span className={getStatusClassName(token.status)}>{token.status}</span>
      </div>

      {isServing && (
        <div className="notice notice-success">
          It&apos;s your turn! Please proceed to the counter now.
        </div>
      )}

      {isWaiting && queuePosition && (
        <div className="token-position-box">
          <div className="token-position-item">
            <span className="token-label">Queue Position</span>
            <strong>#{queuePosition.position} in waiting list</strong>
          </div>
          <div className="token-position-item">
            <span className="token-label">Tokens Ahead</span>
            <strong>{queuePosition.aheadCount}</strong>
          </div>
          <div className="token-position-item">
            <span className="token-label">
              <Clock size={14} aria-hidden="true" /> Est. Wait
            </span>
            <strong>~{queuePosition.estimatedWaitMinutes} mins</strong>
          </div>
        </div>
      )}

      {isCompleted && (
        <div className="notice notice-info">
          This token has been completed. You can request a new token anytime.
        </div>
      )}

      {isCancelled && (
        <div className="notice notice-error">
          This token was cancelled and removed from the active queue.
        </div>
      )}

      <dl className="token-details-grid">
        <div>
          <dt>Student Name</dt>
          <dd>{token.studentName}</dd>
        </div>
        <div>
          <dt>Student ID</dt>
          <dd>{token.studentId}</dd>
        </div>
        <div>
          <dt>Department</dt>
          <dd>{token.department}</dd>
        </div>
        {token.yearOfStudy && (
          <div>
            <dt>Year of Study</dt>
            <dd>{token.yearOfStudy}</dd>
          </div>
        )}
        <div>
          <dt>Service Requested</dt>
          <dd>{token.serviceType}</dd>
        </div>
        <div>
          <dt>Requested At</dt>
          <dd>{formatTimestamp(token.createdAt)}</dd>
        </div>
        {token.completedAt && (
          <div>
            <dt>Completed At</dt>
            <dd>{formatTimestamp(token.completedAt)}</dd>
          </div>
        )}
        {token.description && (
          <div className="token-detail-full">
            <dt>Description</dt>
            <dd>{token.description}</dd>
          </div>
        )}
      </dl>

      <div className="actions-bar token-card-actions no-print">
        <Link className="button-link" to="/queue">
          View Queue Status
        </Link>
        <button type="button" className="btn-secondary" onClick={handlePrint}>
          <Printer size={14} aria-hidden="true" /> Print Slip
        </button>
        {isWaiting && onToggleNotifications && (
          <button
            type="button"
            className={notificationsEnabled ? 'btn-primary' : 'btn-secondary'}
            onClick={onToggleNotifications}
          >
            <Bell size={14} aria-hidden="true" />
            {notificationsEnabled ? 'Alerts On' : 'Notify Me'}
          </button>
        )}
        {isWaiting && onCancelToken && (
          <button type="button" className="btn-danger" onClick={onCancelToken}>
            <XCircle size={14} aria-hidden="true" /> Cancel Token
          </button>
        )}
        {onClearToken && (
          <button type="button" className="btn-secondary" onClick={onClearToken}>
            Clear View
          </button>
        )}
      </div>
    </div>
  );
}
