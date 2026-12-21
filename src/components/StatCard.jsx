export default function StatCard({ label, value, icon: Icon, tone = 'default' }) {
  const toneClass = tone !== 'default' ? `stat-card stat-${tone}` : 'stat-card';

  return (
    <div className={toneClass}>
      <div className="stat-header">
        {Icon && <Icon size={16} aria-hidden="true" />}
        <span>{label}</span>
      </div>
      <div className="stat-value">{value}</div>
    </div>
  );
}
