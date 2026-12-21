import { useMemo, useState } from 'react';
import { CheckCircle, ListOrdered, RotateCcw, Ticket, Users } from 'lucide-react';
import StatCard from '../components/StatCard';
import QueueTable from '../components/QueueTable';
import { QUEUE_STATUSES } from '../data/sampleQueue';
import { useQueue } from '../hooks/useQueue';
import {
  callNextToken,
  getQueueStats,
  markTokenCompleted,
  markTokenServing,
  resetQueueStorage,
  saveQueue,
} from '../services/queueStorage';

export default function AdminDashboard() {
  const { queue, setQueue } = useQueue();
  const [adminNotice, setAdminNotice] = useState(null);
  const [filterTab, setFilterTab] = useState('all');

  const stats = useMemo(() => getQueueStats(queue), [queue]);

  const filteredQueue = useMemo(() => {
    if (filterTab === 'active') {
      return queue.filter((item) => item.status !== QUEUE_STATUSES.COMPLETED);
    }
    if (filterTab === 'completed') {
      return queue.filter((item) => item.status === QUEUE_STATUSES.COMPLETED);
    }
    return queue;
  }, [queue, filterTab]);

  const handleCallNext = () => {
    const { queue: updatedQueue, promotedToken } = callNextToken(queue);

    if (!promotedToken) {
      setAdminNotice({
        type: 'info',
        text: 'No waiting tokens left to call.',
      });
      return;
    }

    saveQueue(updatedQueue);
    setQueue(updatedQueue);
    setAdminNotice({
      type: 'success',
      text: `Now serving ${promotedToken.tokenNumber} (${promotedToken.studentName}).`,
    });
  };

  const handleServeToken = (tokenId) => {
    const target = queue.find((item) => item.id === tokenId);
    if (!target || target.status === QUEUE_STATUSES.COMPLETED) return;

    const updatedQueue = markTokenServing(queue, tokenId);
    saveQueue(updatedQueue);
    setQueue(updatedQueue);
    setAdminNotice({
      type: 'success',
      text: `Token ${target.tokenNumber} is now marked as Currently Serving.`,
    });
  };

  const handleCompleteToken = (tokenId) => {
    const target = queue.find((item) => item.id === tokenId);
    if (!target || target.status === QUEUE_STATUSES.COMPLETED) return;

    const updatedQueue = markTokenCompleted(queue, tokenId);
    saveQueue(updatedQueue);
    setQueue(updatedQueue);
    setAdminNotice({
      type: 'success',
      text: `Token ${target.tokenNumber} has been marked as Completed.`,
    });
  };

  const handleResetQueue = () => {
    const confirmed = window.confirm(
      'Reset the queue back to the initial sample data? This will overwrite all current queue changes.'
    );
    if (!confirmed) return;

    const resetData = resetQueueStorage();
    setQueue(resetData);
    setAdminNotice({
      type: 'info',
      text: 'Queue has been reset to the initial sample entries.',
    });
  };

  return (
    <div className="page-section">
      <div className="page-header">
        <h1>Admin Dashboard</h1>
        <p className="page-subtitle">
          Manage stationery shop tokens and enforce first-come, first-served
          queue progression.
        </p>
      </div>

      {adminNotice && (
        <div
          className={`notice ${
            adminNotice.type === 'success' ? 'notice-success' : 'notice-info'
          }`}
          role="status"
        >
          {adminNotice.text}
        </div>
      )}

      <div className="stats-row">
        <StatCard label="Total Tokens" value={stats.total} icon={ListOrdered} />
        <StatCard
          label="Waiting Tokens"
          value={stats.waiting}
          icon={Users}
          tone="waiting"
        />
        <StatCard
          label="Currently Serving"
          value={stats.servingToken ? stats.servingToken.tokenNumber : 'None'}
          icon={Ticket}
          tone="serving"
        />
        <StatCard
          label="Completed Tokens"
          value={stats.completed}
          icon={CheckCircle}
          tone="completed"
        />
      </div>

      <div className="actions-bar admin-actions">
        <button
          type="button"
          className="btn-primary"
          disabled={stats.waiting === 0}
          onClick={handleCallNext}
        >
          Call Next Token
        </button>
        <button
          type="button"
          className="btn-danger"
          onClick={handleResetQueue}
        >
          <RotateCcw size={14} aria-hidden="true" /> Reset Sample Queue
        </button>
      </div>

      <section>
        <div className="section-heading-row">
          <h2>Queue Management Table</h2>
          <div className="filter-tabs" role="tablist" aria-label="Admin queue filter">
            <button
              type="button"
              role="tab"
              aria-selected={filterTab === 'all'}
              className={filterTab === 'all' ? 'tab-btn active' : 'tab-btn'}
              onClick={() => setFilterTab('all')}
            >
              All ({stats.total})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filterTab === 'active'}
              className={filterTab === 'active' ? 'tab-btn active' : 'tab-btn'}
              onClick={() => setFilterTab('active')}
            >
              Active ({stats.serving + stats.waiting})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filterTab === 'completed'}
              className={filterTab === 'completed' ? 'tab-btn active' : 'tab-btn'}
              onClick={() => setFilterTab('completed')}
            >
              Completed ({stats.completed})
            </button>
          </div>
        </div>

        <QueueTable
          items={filteredQueue}
          showActions={true}
          maskPII={false}
          onServeToken={handleServeToken}
          onCompleteToken={handleCompleteToken}
          emptyMessage="No tokens match this filter."
        />
      </section>
    </div>
  );
}
