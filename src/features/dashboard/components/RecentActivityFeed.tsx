import {
  Archive,
  CalendarDays,
  ClipboardList,
  Download,
  Eye,
  FilePenLine,
  Package,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { DashboardActivity } from '../types/dashboard';
import { formatDate } from '../utils/dashboardFormat';

function activityIcon(type: string) {
  if (type.includes('download')) return Download;
  if (type.includes('view')) return Eye;
  if (type.includes('lead')) return Users;
  if (type.includes('enquiry')) return ClipboardList;
  if (type.includes('drawing')) return FilePenLine;
  if (type.includes('product')) return Package;
  if (type.includes('event')) return CalendarDays;
  return Archive;
}

function relativeTime(value?: string) {
  if (!value) return 'Unknown time';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown time';
  const elapsed = Math.max(0, Date.now() - date.getTime());
  const minutes = Math.floor(elapsed / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(value);
}

export default function RecentActivityFeed({
  items,
  loading,
}: {
  items: DashboardActivity[];
  loading: boolean;
}) {
  const navigate = useNavigate();
  const timelineItems = items.slice(0, 6);

  return (
    <section className="dashboard-panel dashboard-activity-panel">
      <header className="dashboard-panel-header">
        <div>
          <small>System timeline</small>
          <h2>Recent activity</h2>
        </div>
        {items[0]?.link && (
          <button type="button" onClick={() => navigate('/system-logs')}>
            View all
          </button>
        )}
      </header>
      {loading ? (
        <div className="dashboard-panel-loading">Loading activity…</div>
      ) : items.length === 0 ? (
        <div className="dashboard-empty">
          <Archive />
          <strong>No recorded activity</strong>
          <span>Real activity will appear as records are created or changed.</span>
        </div>
      ) : (
        <div className="dashboard-timeline-track">
          {timelineItems.map((item) => {
            const Icon = activityIcon(item.type);
            return (
              <button
                type="button"
                className="dashboard-timeline-item"
                key={item.id}
                onClick={() => item.link && navigate(item.link)}
                disabled={!item.link}
              >
                <span
                  className={`dashboard-timeline-icon dashboard-timeline-icon--${item.category.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <Icon />
                </span>
                <span className="dashboard-timeline-copy">
                  <span className="dashboard-timeline-meta">
                    <b>{item.category}</b>
                    <time title={formatDate(item.timestamp, true)}>
                      {relativeTime(item.timestamp)}
                    </time>
                  </span>
                  <strong>{item.title}</strong>
                  <span>{item.entityName}</span>
                  {item.description && <small>{item.description}</small>}
                  {item.adminName && <em>By {item.adminName}</em>}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
