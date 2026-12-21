import { useMemo, useState } from 'react';
import {
  CheckCircle,
  Download,
  ListOrdered,
  LogOut,
  RotateCcw,
  Search,
  Ticket,
  Users,
} from 'lucide-react';
import AdminLogin from '../components/AdminLogin';
import StatCard from '../components/StatCard';
import QueueTable from '../components/QueueTable';
import {
  QUEUE_STATUSES,
  SERVICE_CATEGORIES,
  SHOP_STATUSES,
} from '../data/sampleQueue';
import { useQueue } from '../hooks/useQueue';
import {
  ADMIN_SESSION_KEY,
  callNextToken,
  exportQueueToCSV,
  getQueueStats,
  markTokenCompleted,
  markTokenServing,
  reopenToken,
  resetQueueStorage,
  saveQueue,
  saveSettings,
  skipTokenToBack,
} from '../services/queueStorage';

function isAdminAuthenticated() {
  try {
    return window.sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

export default function AdminDashboard() {
  const { queue, settings } = useQueue();
  const [authenticated, setAuthenticated] = useState(isAdminAuthenticated);
  const [adminNotice, setAdminNotice] = useState(null);
  const [filterTab, setFilterTab] = useState('all');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const stats = useMemo(() => getQueueStats(queue, settings), [queue, settings]);

  const serviceBreakdown = useMemo(() => {
    const counts = Object.fromEntries(SERVICE_CATEGORIES.map((c) => [c, 0]));
    queue.forEach((item) => {
      counts[item.serviceType] = (counts[item.serviceType] || 0) + 1;
    });
    const max = Math.max(1, ...Object.values(counts));
    return SERVICE_CATEGORIES.map((category) => ({
      category,
      count: counts[category] || 0,
      percent: Math.round(((counts[category] || 0) / max) * 100),
    }));
  }, [queue]);

  const filteredQueue = useMemo(() => {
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
        return (
          item.tokenNumber.toLowerCase().includes(query) ||
          item.studentName.toLowerCase().includes(query) ||
          item.studentId.toLowerCase().includes(query) ||
          item.department.toLowerCase().includes(query) ||
          item.serviceType.toLowerCase().includes(query)
        );
      }
      return true;
    });
  }, [queue, filterTab, serviceFilter, searchTerm]);

  const handleLoginSuccess = () => {
    try {
      window.sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
    } catch {
      // Ignore sessionStorage errors.
    }
    setAuthenticated(true);
  };

  const handleLogout = () => {
    try {
      window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // Ignore sessionStorage errors.
    }
    setAuthenticated(false);
    setAdminNotice(null);
  };

  if (!authenticated) {
    return <AdminLogin onLoginSuccess={handleLoginSuccess} />;
  }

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
    setAdminNotice({
      type: 'success',
      text: `Now serving ${promotedToken.tokenNumber} (${promotedToken.studentName}).`,
    });
  };

  const handleServeToken = (tokenId) => {
    const target = queue.find((item) => item.id === tokenId);
    if (
      !target ||
      target.status === QUEUE_STATUSES.COMPLETED ||
      target.status === QUEUE_STATUSES.CANCELLED
    ) {
      return;
    }

    saveQueue(markTokenServing(queue, tokenId));
    setAdminNotice({
      type: 'success',
      text: `Token ${target.tokenNumber} is now marked as Currently Serving.`,
    });
  };

  const handleCompleteToken = (tokenId) => {
    const target = queue.find((item) => item.id === tokenId);
    if (!target || target.status === QUEUE_STATUSES.COMPLETED) return;

    saveQueue(markTokenCompleted(queue, tokenId));
    setAdminNotice({
      type: 'success',
      text: `Token ${target.tokenNumber} has been marked as Completed.`,
    });
  };

  const handleSkipToken = (tokenId) => {
    const target = queue.find((item) => item.id === tokenId);
    if (!target || target.status !== QUEUE_STATUSES.WAITING) return;

    saveQueue(skipTokenToBack(queue, tokenId));
    setAdminNotice({
      type: 'info',
      text: `Token ${target.tokenNumber} was moved to the back of the waiting queue.`,
    });
  };

  const handleReopenToken = (tokenId) => {
    const target = queue.find((item) => item.id === tokenId);
    if (!target) return;

    saveQueue(reopenToken(queue, tokenId));
    setAdminNotice({
      type: 'info',
      text: `Token ${target.tokenNumber} has been re-opened to Waiting.`,
    });
  };

  const handleResetQueue = () => {
    const confirmed = window.confirm(
      'Reset the queue back to the initial sample data? This will overwrite all current queue changes.'
    );
    if (!confirmed) return;

    resetQueueStorage();
    setAdminNotice({
      type: 'info',
      text: 'Queue has been reset to the initial sample entries.',
    });
  };

  const handleExportCSV = () => {
    const csv = exportQueueToCSV(queue);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `stationery-queue-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setAdminNotice({
      type: 'success',
      text: 'Queue report exported as CSV.',
    });
  };

  const handleShopStatusChange = (status) => {
    saveSettings({ shopStatus: status });
    setAdminNotice({
      type: 'info',
      text: `Shop queue status set to ${status}.`,
    });
  };

  const handleAvgMinutesChange = (event) => {
    const value = Number(event.target.value);
    if (!Number.isFinite(value) || value < 1 || value > 60) return;
    saveSettings({ avgServiceMinutes: value });
  };

  const handleEstimateModeToggle = (event) => {
    saveSettings({ useServiceBasedEstimate: event.target.checked });
  };

  return (
    <div className="page-section">
      <div className="section-heading-row">
        <div className="page-header">
          <h1>Admin Dashboard</h1>
          <p className="page-subtitle">
            Manage stationery shop tokens, service settings, and queue
            progression.
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={handleLogout}>
          <LogOut size={14} aria-hidden="true" /> Lock Admin
        </button>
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

      <section className="card admin-settings-card">
        <div className="settings-group">
          <span className="token-label">Shop Queue Status</span>
          <div className="filter-tabs" role="group" aria-label="Shop status">
            {Object.values(SHOP_STATUSES).map((status) => (
              <button
                key={status}
                type="button"
                className={
                  settings.shopStatus === status ? 'tab-btn active' : 'tab-btn'
                }
                onClick={() => handleShopStatusChange(status)}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-group">
          <label htmlFor="avg-service-mins" className="token-label">
            Avg. Service Duration (mins)
          </label>
          <input
            id="avg-service-mins"
            type="number"
            min="1"
            max="60"
            value={settings.avgServiceMinutes}
            disabled={settings.useServiceBasedEstimate}
            onChange={handleAvgMinutesChange}
            className="settings-number-input"
          />
        </div>

        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={settings.useServiceBasedEstimate}
            onChange={handleEstimateModeToggle}
          />
          <span>Use per-service duration estimates</span>
        </label>
      </section>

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
          className="btn-secondary"
          onClick={handleExportCSV}
        >
          <Download size={14} aria-hidden="true" /> Export CSV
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
        </div>

        <div className="filter-bar admin-filter-bar">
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
            <button
              type="button"
              role="tab"
              aria-selected={filterTab === 'cancelled'}
              className={filterTab === 'cancelled' ? 'tab-btn active' : 'tab-btn'}
              onClick={() => setFilterTab('cancelled')}
            >
              Cancelled ({stats.cancelled})
            </button>
          </div>

          <div className="filter-controls">
            <div className="search-input-wrap">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                placeholder="Search name, ID, token..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label="Search admin queue"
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
          items={filteredQueue}
          showActions={true}
          maskPII={false}
          onServeToken={handleServeToken}
          onCompleteToken={handleCompleteToken}
          onSkipToken={handleSkipToken}
          onReopenToken={handleReopenToken}
          emptyMessage="No tokens match this filter."
        />
      </section>

      <section className="card">
        <h2>Service Breakdown</h2>
        <div className="breakdown-list">
          {serviceBreakdown.map(({ category, count, percent }) => (
            <div key={category} className="breakdown-row">
              <span className="breakdown-label">{category}</span>
              <div className="breakdown-track" aria-hidden="true">
                <div
                  className="breakdown-fill"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <span className="breakdown-count">{count}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
