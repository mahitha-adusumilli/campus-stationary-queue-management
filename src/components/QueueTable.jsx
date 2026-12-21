import { Inbox } from 'lucide-react';
import { QUEUE_STATUSES } from '../data/sampleQueue';
import {
  maskStudentId,
  maskStudentName,
  sortQueueForDisplay,
} from '../services/queueStorage';

function getStatusClassName(status) {
  if (status === QUEUE_STATUSES.SERVING) return 'status-label status-serving';
  if (status === QUEUE_STATUSES.COMPLETED) return 'status-label status-completed';
  if (status === QUEUE_STATUSES.CANCELLED) return 'status-label status-cancelled';
  return 'status-label status-waiting';
}

export default function QueueTable({
  items = [],
  showActions = false,
  maskPII = false,
  onServeToken,
  onCompleteToken,
  onSkipToken,
  onReopenToken,
  emptyMessage = 'No queue entries available.',
}) {
  if (items.length === 0) {
    return (
      <div className="card empty-state">
        <Inbox size={28} className="empty-state-icon" aria-hidden="true" />
        <p>{emptyMessage}</p>
      </div>
    );
  }

  const orderedItems = sortQueueForDisplay(items);

  return (
    <div className="table-wrapper">
      <table className="queue-table">
        <thead>
          <tr>
            <th>Token #</th>
            <th>Student</th>
            <th>Department</th>
            <th>Service Type</th>
            <th>Status</th>
            {showActions && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {orderedItems.map((item) => {
            const isServing = item.status === QUEUE_STATUSES.SERVING;
            const isCompleted = item.status === QUEUE_STATUSES.COMPLETED;
            const isCancelled = item.status === QUEUE_STATUSES.CANCELLED;
            const isWaiting = item.status === QUEUE_STATUSES.WAITING;
            const displayName = maskPII
              ? maskStudentName(item.studentName)
              : item.studentName;
            const displayId = maskPII
              ? maskStudentId(item.studentId)
              : item.studentId;

            return (
              <tr
                key={item.id}
                className={isServing ? 'queue-row-serving' : undefined}
              >
                <td className="token-cell">{item.tokenNumber}</td>
                <td>
                  {displayName} <span className="student-id">({displayId})</span>
                </td>
                <td>{item.department}</td>
                <td>{item.serviceType}</td>
                <td>
                  <span className={getStatusClassName(item.status)}>
                    {item.status}
                  </span>
                </td>
                {showActions && (
                  <td className="actions-cell">
                    {!isCompleted && !isCancelled ? (
                      <>
                        <button
                          type="button"
                          className="btn-small"
                          disabled={isServing}
                          onClick={() => onServeToken && onServeToken(item.id)}
                        >
                          Mark Serving
                        </button>
                        <button
                          type="button"
                          className="btn-small btn-secondary"
                          onClick={() => onCompleteToken && onCompleteToken(item.id)}
                        >
                          Complete
                        </button>
                        {isWaiting && onSkipToken && (
                          <button
                            type="button"
                            className="btn-small btn-secondary"
                            onClick={() => onSkipToken(item.id)}
                          >
                            Skip
                          </button>
                        )}
                      </>
                    ) : (
                      onReopenToken && (
                        <button
                          type="button"
                          className="btn-small btn-secondary"
                          onClick={() => onReopenToken(item.id)}
                        >
                          Re-open
                        </button>
                      )
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
