import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Clock, ListOrdered, Ticket, Users } from 'lucide-react';
import StatCard from '../components/StatCard';
import QueueTable from '../components/QueueTable';
import { QUEUE_STATUSES, SHOP_INFO } from '../data/sampleQueue';
import { useQueue } from '../hooks/useQueue';
import { getQueueStats, sortQueueForDisplay } from '../services/queueStorage';

export default function Dashboard() {
  const { queue } = useQueue();
  const stats = useMemo(() => getQueueStats(queue), [queue]);

  const activePreview = useMemo(() => {
    const activeItems = queue.filter(
      (item) => item.status !== QUEUE_STATUSES.COMPLETED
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
