import { CalendarPlus, Download, Eye, RefreshCw, ShieldCheck, TriangleAlert } from 'lucide-react';
import type { DataEntity } from '../../../types/admin';
import { formatLeadDate } from '../leadUtils';
import '../styles/leads.css';

export default function LeadActivityStats({ lead }: { lead: DataEntity }) {
  const downloads = Array.isArray(lead.downloadHistory) ? lead.downloadHistory : [];
  const views = Array.isArray(lead.viewHistory) ? lead.viewHistory : [];
  const completed = downloads.filter(
    (event) => !event.status || event.status === 'completed'
  ).length;
  const failed = downloads.filter((event) => event.status === 'failed').length;
  const cards = [
    {
      label: 'Stored download count',
      value: typeof lead.downloadCount === 'number' ? lead.downloadCount : 'Unavailable',
      icon: Download,
      tone: 'blue',
    },
    {
      label: 'Stored view count',
      value: typeof lead.viewCount === 'number' ? lead.viewCount : 'Unavailable',
      icon: Eye,
      tone: 'violet',
    },
    { label: 'Successful downloads', value: completed, icon: Download, tone: 'green' },
    { label: 'Failed downloads', value: failed, icon: TriangleAlert, tone: 'red' },
  ];
  const dates = [
    ['Last downloaded', lead.lastDownloadedAt],
    ['Last viewed', lead.lastViewedAt],
    ['Verified', lead.verifiedAt],
    ['Lead created', lead.createdAt],
    ['Last updated', lead.updatedAt],
  ] as const;
  return (
    <section className="lead-detail-section">
      <header>
        <div className="lead-section-icon">
          <RefreshCw />
        </div>
        <div>
          <span>Activity statistics</span>
          <strong>Stored counters and engagement history</strong>
        </div>
      </header>
      <div className="lead-stat-grid">
        {cards.map(({ label, value, icon: Icon, tone }) => (
          <article className={`lead-stat-card ${tone}`} key={label}>
            <Icon />
            <div>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          </article>
        ))}
      </div>
      <div className="lead-date-grid">
        {dates.map(([label, value]) => (
          <div key={label}>
            <span>{label}</span>
            <strong>{formatLeadDate(value)}</strong>
          </div>
        ))}
      </div>
      {typeof lead.viewCount !== 'number' && views.length === 0 && (
        <p className="lead-data-note">
          View counter and view history are unavailable on this legacy lead.
        </p>
      )}
    </section>
  );
}
