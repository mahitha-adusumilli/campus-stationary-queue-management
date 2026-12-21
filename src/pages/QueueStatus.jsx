import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Ticket, Tv } from 'lucide-react';
import QueueTable from '../components/QueueTable';
import {
  QUEUE_STATUSES,
  SERVICE_CATEGORIES,
  SHOP_STATUSES,
} from '../data/sampleQueue';
import { useQueue } from '../hooks/useQueue';
import { getQueueStats } from '../services/queueStorage';

export default function QueueStatus() {
  const { queue, settings } = useQueue();
  const [filterTab, setFilterTab] = useState('active');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const stats = useMemo(() => getQueueStats(queue, settings), [queue, settings]);

  const filteredItems = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return queue.filter((item) => {
      if (
        filterTab === 'active' &&
        (item.status === QUEUE_STATUSES.COMPLETED ||
          item.status === QUEUE_STATUSES.CANCELLED)
      ) {
        return false;
      }
      if (
        filterTab === 'completed' &&
        item.status !== QUEUE_STATUSES.COMPLETED
      ) {
        return false;
      }
      if (
        filterTab === 'cancelled' &&
        item.status !== QUEUE_STATUSES.CANCELLED
      ) {
        return false;
      }
      if (serviceFilter !== 'all' && item.serviceType !== serviceFilter) {
        return false;
      }
      if (query) {
        const matchesToken = item.tokenNumber.toLowerCase().includes(query);
        const matchesService = item.serviceType.toLowerCase().includes(query);
        const matchesDept = item.department.toLowerCase().includes(query);
        return matchesToken || matchesService || matchesDept;
      }
      return true;
    });
  }, [queue, filterTab, serviceFilter, searchTerm]);

  return (
    <div className="page-section">
      <div className="section-heading-row">
        <div className="page-header">
          <h1>Queue Status</h1>
          <p className="page-subtitle">
            Live shop queue ordered first-come, first-served. Student details are
            masked for privacy.
          </p>
        </div>
        <Link to="/display" className="button-link">
          <Tv size={15} aria-hidden="true" /> Open Live Display
        </Link>
      </div>

      {settings.shopStatus !== SHOP_STATUSES.OPEN && (
        <div className="notice notice-error" role="status">
          The shop queue is currently <strong>{settings.shopStatus}</strong>.
        </div>
      )}

      <div className="card serving-banner">
        <div className="serving-banner-icon">
          <Ticket size={22} aria-hidden="true" />
        </div>
        <div>
          <span className="token-label">Currently Serving</span>
          <div className="serving-banner-value">
            {stats.servingToken ? (
              <>
                <strong>{stats.servingToken.tokenNumber}</strong> —{' '}
                {stats.servingToken.serviceType}
              </>
            ) : (
              'No token is currently being served'
            )}
          </div>
        </div>
      </div>

      <div className="filter-bar">
        <div className="filter-tabs" role="tablist" aria-label="Queue filter">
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
          <button
            type="button"
            role="tab"
            aria-selected={filterTab === 'cancelled'}
            className={filterTab === 'cancelled' ? 'tab-btn active' : 'tab-btn'}
            onClick={() => setFilterTab('cancelled')}
          >
            Cancelled ({stats.cancelled})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filterTab === 'all'}
            className={filterTab === 'all' ? 'tab-btn active' : 'tab-btn'}
            onClick={() => setFilterTab('all')}
          >
            All ({stats.total})
          </button>
        </div>

        <div className="filter-controls">
          <div className="search-input-wrap">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search token, service, dept..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Search queue"
            />
          </div>
          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            aria-label="Filter by service category"
          >
            <option value="all">All Services</option>
            {SERVICE_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
      </div>

      <QueueTable
        items={filteredItems}
        showActions={false}
        maskPII={true}
        emptyMessage={
          filterTab === 'active'
            ? 'No active tokens are currently waiting in the queue.'
            : 'No queue entries match your current filter.'
        }
      />
    </div>
  );
}
