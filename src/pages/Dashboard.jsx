import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Clock, ListOrdered, Ticket, Tv, Users } from 'lucide-react';
import StatCard from '../components/StatCard';
import QueueTable from '../components/QueueTable';
import { QUEUE_STATUSES, SHOP_INFO, SHOP_STATUSES } from '../data/sampleQueue';
import { useQueue } from '../hooks/useQueue';
import { getQueueStats, sortQueueForDisplay } from '../services/queueStorage';

export default function Dashboard() {
  const { queue, settings } = useQueue();
  const stats = useMemo(() => getQueueStats(queue, settings), [queue, settings]);

  const activePreview = useMemo(() => {
    const activeItems = queue.filter(
      (item) =>
        item.status !== QUEUE_STATUSES.COMPLETED &&
        item.status !== QUEUE_STATUSES.CANCELLED
    );
    return sortQueueForDisplay(activeItems).slice(0, 5);
  }, [queue]);

  return (
    <div className="page-section">
      <div className="page-header">
        <h1>{SHOP_INFO.name}</h1>
        <p className="page-subtitle">
          {SHOP_INFO.location} &bull; {SHOP_INFO.hours}
        </p>
      </div>

      {settings.shopStatus !== SHOP_STATUSES.OPEN && (
        <div className="notice notice-error" role="status">
          The shop queue is currently <strong>{settings.shopStatus}</strong>. New
          token requests are temporarily paused.
        </div>
      )}

      <div className="actions-bar">
        <Link className="button-link btn-primary" to="/generate">
          Generate Token
        </Link>
        <Link className="button-link" to="/my-token">
          View My Token
        </Link>
        <Link className="button-link" to="/queue">
          Full Queue Status
        </Link>
        <Link className="button-link" to="/display">
          <Tv size={15} aria-hidden="true" /> Live Display
        </Link>
      </div>

      <div className="stats-row">
        <StatCard
          label="Currently Serving"
          value={stats.servingToken ? stats.servingToken.tokenNumber : 'None'}
          icon={Ticket}
          tone="serving"
        />
        <StatCard
          label="Students Waiting"
          value={stats.waiting}
          icon={Users}
          tone="waiting"
        />
        <StatCard
          label="Total Tokens"
          value={stats.total}
          icon={ListOrdered}
        />
        <StatCard
          label="Estimated Wait"
          value={`~${stats.estimatedWaitMinutes} mins`}
          icon={Clock}
        />
      </div>

      <section className="card">
        <div className="section-heading-row">
          <h2>Active Queue Preview</h2>
          <Link to="/queue" className="text-link">
            View full queue &rarr;
          </Link>
        </div>
        <QueueTable
          items={activePreview}
          showActions={false}
          maskPII={true}
          emptyMessage="No active tokens right now. Generate a token to get started!"
        />
      </section>
    </div>
  );
}
