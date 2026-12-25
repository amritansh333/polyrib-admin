import { Download, Eye, ShieldCheck } from 'lucide-react';
import { useMemo, useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import type { DashboardDownload, DashboardSeriesPoint } from '../types/dashboard';
import { formatCount, formatDate } from '../utils/dashboardFormat';

type Props = {
  views: number;
  downloads: number;
  verified: number;
  unverified: number;
  analytics: {
    granularity: 'day' | 'month';
    views: DashboardSeriesPoint[];
    downloads: DashboardSeriesPoint[];
  };
  periodLabel: string;
  statusDistributions?: {
    enquiries: Array<{ status: string; count: number }>;
    drawingRequests: Array<{ status: string; count: number }>;
  };
  latestDownloads?: DashboardDownload[];
  brochureProductActivity?: Array<{
    productSlug: string;
    productName?: string;
    views: number;
    downloads: number;
    uniqueViewCustomers: number;
    uniqueDownloadCustomers: number;
  }>;
};

function MiniLine({
  points,
  tone,
  selectedDate,
  onSelect,
}: {
  points: DashboardSeriesPoint[];
  tone: 'cyan' | 'green';
  selectedDate: string | null;
  onSelect: (date: string) => void;
}) {
  if (!points.length)
    return <div className="dashboard-chart-empty">No recorded activity in this period</div>;
  const width = 300;
  const height = 92;
  const max = Math.max(1, ...points.map((point) => point.count));
  const coords = points.map((point, index) => ({
    x: points.length === 1 ? width / 2 : (index / (points.length - 1)) * width,
    y: height - (point.count / max) * (height - 18) - 9,
  }));
  const path = coords
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
    .join(' ');
  const area = `${path} L ${coords[coords.length - 1].x} ${height} L ${coords[0].x} ${height} Z`;
  return (
    <svg
      className={`dashboard-mini-chart dashboard-mini-chart--${tone}`}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Actual activity trend"
    >
      <path d={area} className="dashboard-chart-area" />
      <path d={path} className="dashboard-chart-line" />
      {coords.map((point, index) => (
        <circle
          key={`${points[index].date}-${index}`}
          cx={point.x}
          cy={point.y}
          r={selectedDate === points[index].date ? 6 : 3.5}
          className={selectedDate === points[index].date ? 'dashboard-chart-point--selected' : ''}
          role="button"
          tabIndex={0}
          onMouseEnter={() => onSelect(points[index].date)}
          onTouchStart={() => onSelect(points[index].date)}
          onClick={() => onSelect(points[index].date)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') onSelect(points[index].date);
          }}
        >
          <title>{`${formatDate(points[index].date)}: ${points[index].count}`}</title>
        </circle>
      ))}
      <text x="0" y={height - 1}>
        {formatDate(points[0].date)}
      </text>
      {points.length > 1 && (
        <text x={width} y={height - 1} textAnchor="end">
          {formatDate(points[points.length - 1].date)}
        </text>
      )}
    </svg>
  );
}

function MiniBars({
  points,
  selectedDate,
  onSelect,
}: {
  points: DashboardSeriesPoint[];
  selectedDate: string | null;
  onSelect: (date: string) => void;
}) {
  if (!points.length)
    return <div className="dashboard-chart-empty">No recorded downloads in this period</div>;
  const max = Math.max(1, ...points.map((point) => point.count));
  return (
    <div className="dashboard-download-bars" role="img" aria-label="Brochure download activity">
      {points.map((point) => (
        <button
          type="button"
          key={point.date}
          className={selectedDate === point.date ? 'dashboard-download-bar--selected' : ''}
          title={`${formatDate(point.date)}: ${point.count} downloads`}
          onMouseEnter={() => onSelect(point.date)}
          onTouchStart={() => onSelect(point.date)}
          onClick={() => onSelect(point.date)}
          aria-label={`${formatDate(point.date)}, ${point.count} downloads`}
        >
          <span style={{ height: `${Math.max(8, (point.count / max) * 70)}px` }} />
          <small>{point.date.slice(5)}</small>
        </button>
      ))}
    </div>
  );
}

function StatusChart({
  title,
  rows,
  kind,
}: {
  title: string;
  rows: Array<{ status: string; count: number }>;
  kind: 'enquiries' | 'drawingRequests';
}) {
  const navigate = useNavigate();
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  const max = Math.max(1, ...rows.map((row) => row.count));
  return (
    <article className="dashboard-status-chart">
      <header>
        <h3>{title}</h3>
        <strong>{formatCount(total)}</strong>
      </header>
      {rows.length ? (
        rows.map((row) => (
          <button
            type="button"
            className="dashboard-status-row"
            key={row.status}
            title={`${row.status}: ${row.count} (${total ? Math.round((row.count / total) * 100) : 0}%)`}
            onClick={() => {
              const base = kind === 'enquiries' ? '/enquiries' : '/drawing-requests';
              navigate(`${base}?status=${encodeURIComponent(row.status)}`);
            }}
          >
            <span>{row.status}</span>
            <div>
              <i style={{ width: `${(row.count / max) * 100}%` }} />
            </div>
            <b>
              {formatCount(row.count)} · {total ? Math.round((row.count / total) * 100) : 0}%
            </b>
          </button>
        ))
      ) : (
        <div className="dashboard-chart-empty">No recorded records</div>
      )}
    </article>
  );
}

export default function DashboardAnalytics(props: Props) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedKind, setSelectedKind] = useState<'views' | 'downloads'>('views');
  const [verificationView, setVerificationView] = useState<'verified' | 'unverified' | null>(null);
  const totalLeads = props.verified + props.unverified;
  const verificationPercent = totalLeads ? Math.round((props.verified / totalLeads) * 100) : 0;
  const selectedPoint = useMemo(() => {
    if (!selectedDate) return null;
    const points = selectedKind === 'views' ? props.analytics.views : props.analytics.downloads;
    return points.find((point) => point.date === selectedDate) || null;
  }, [props.analytics, selectedDate, selectedKind]);

  const selectDate = (kind: 'views' | 'downloads', date: string) => {
    setSelectedKind(kind);
    setSelectedDate(date);
  };

  return (
    <>
      <section className="dashboard-analytics" aria-label="Brochure and lead analytics">
        <article className="dashboard-analytics-card">
          <header>
            <span className="dashboard-analytics-icon dashboard-analytics-icon--cyan">
              <Eye />
            </span>
            <div>
              <small>Brochure activity</small>
              <h3>Brochure views</h3>
            </div>
            <strong>{formatCount(props.views)}</strong>
          </header>
          <MiniLine
            points={props.analytics.views}
            tone="cyan"
            selectedDate={selectedKind === 'views' ? selectedDate : null}
            onSelect={(date) => selectDate('views', date)}
          />
          <footer>
            <span>{props.periodLabel}</span>
            <button type="button" onClick={() => setSelectedDate(null)}>
              Real view events
            </button>
          </footer>
        </article>
        <article className="dashboard-analytics-card">
          <header>
            <span className="dashboard-analytics-icon dashboard-analytics-icon--green">
              <Download />
            </span>
            <div>
              <small>Brochure activity</small>
              <h3>Brochure downloads</h3>
            </div>
            <strong>{formatCount(props.downloads)}</strong>
          </header>
          <MiniBars
            points={props.analytics.downloads}
            selectedDate={selectedKind === 'downloads' ? selectedDate : null}
            onSelect={(date) => selectDate('downloads', date)}
          />
          <footer>
            <span>{props.periodLabel}</span>
            <button type="button" onClick={() => setSelectedDate(null)}>
              Completed downloads
            </button>
          </footer>
        </article>
        <article className="dashboard-analytics-card dashboard-verification-card">
          <header>
            <span className="dashboard-analytics-icon dashboard-analytics-icon--blue">
              <ShieldCheck />
            </span>
            <div>
              <small>Lead assurance</small>
              <h3>Verified leads</h3>
            </div>
            <strong>{formatCount(props.verified)}</strong>
          </header>
          <div className="dashboard-verification">
            <button
              type="button"
              className="dashboard-verification-ring"
              style={{ '--verified': `${verificationPercent * 3.6}deg` } as CSSProperties}
              onClick={() =>
                setVerificationView(verificationView === 'verified' ? null : 'verified')
              }
            >
              <div>
                <strong>{verificationPercent}%</strong>
                <span>verified</span>
              </div>
            </button>
            <div className="dashboard-verification-stats">
              <button
                type="button"
                onClick={() =>
                  setVerificationView(verificationView === 'verified' ? null : 'verified')
                }
              >
                <i className="dashboard-dot dashboard-dot--verified" />
                Verified <b>{formatCount(props.verified)}</b>
              </button>
              <button
                type="button"
                onClick={() =>
                  setVerificationView(verificationView === 'unverified' ? null : 'unverified')
                }
              >
                <i className="dashboard-dot dashboard-dot--unverified" />
                Unverified <b>{formatCount(props.unverified)}</b>
              </button>
            </div>
          </div>
          {verificationView && (
            <div className="dashboard-chart-selection">
              Showing {verificationView} leads:{' '}
              {formatCount(verificationView === 'verified' ? props.verified : props.unverified)}{' '}
              <button type="button" onClick={() => setVerificationView(null)}>
                Clear
              </button>
            </div>
          )}
        </article>
      </section>
      {selectedPoint && (
        <div className="dashboard-chart-selection" role="status">
          <strong>
            {formatDate(selectedPoint.date)} — {formatCount(selectedPoint.count)} {selectedKind}
          </strong>
          <span>
            {selectedPoint.records?.length
              ? `${selectedPoint.records.length} matching event record${selectedPoint.records.length === 1 ? '' : 's'} shown`
              : 'No event details returned'}
          </span>
          <button type="button" onClick={() => setSelectedDate(null)}>
            Return to complete range
          </button>
        </div>
      )}
      <section className="dashboard-status-grid" aria-label="Request status distributions">
        <StatusChart
          title="Enquiry status"
          kind="enquiries"
          rows={props.statusDistributions?.enquiries || []}
        />
        <StatusChart
          title="Drawing request status"
          kind="drawingRequests"
          rows={props.statusDistributions?.drawingRequests || []}
        />
      </section>
      {props.brochureProductActivity?.length ? (
        <section
          className="dashboard-panel dashboard-brochure-panel"
          aria-label="Brochure activity by brochure"
        >
          <header className="dashboard-panel-header">
            <div>
              <small>Brochure intelligence</small>
              <h2>Activity by brochure</h2>
            </div>
          </header>
          <div className="dashboard-table-wrap">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Brochure / product</th>
                  <th>Views</th>
                  <th>Downloads</th>
                  <th>Unique viewing leads</th>
                  <th>Unique downloading leads</th>
                </tr>
              </thead>
              <tbody>
                {props.brochureProductActivity.slice(0, 8).map((row) => (
                  <tr key={row.productSlug}>
                    <td>
                      <strong>{row.productName || row.productSlug}</strong>
                      <small>{row.productSlug}</small>
                    </td>
                    <td>{formatCount(row.views)}</td>
                    <td>{formatCount(row.downloads)}</td>
                    <td>{formatCount(row.uniqueViewCustomers)}</td>
                    <td>{formatCount(row.uniqueDownloadCustomers)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
      {props.latestDownloads?.length ? (
        <section
          className="dashboard-panel dashboard-download-panel"
          aria-label="Recent brochure download activity"
        >
          <header className="dashboard-panel-header">
            <div>
              <small>Completed downloads</small>
              <h2>Download activity</h2>
            </div>
          </header>
          <div className="dashboard-table-wrap">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Company</th>
                  <th>Brochure</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {props.latestDownloads.slice(0, 6).map((row) => (
                  <tr key={row.eventId || `${row.leadId}-${row.downloadedAt}`}>
                    <td>
                      <strong>
                        {row.customerName ||
                          [row.firstName, row.lastName].filter(Boolean).join(' ') ||
                          'Unknown customer'}
                      </strong>
                      {row.email && <small>{row.email}</small>}
                    </td>
                    <td>{row.companyName || '—'}</td>
                    <td>{row.productName || row.brochureName || row.productSlug || '—'}</td>
                    <td>
                      <span className="dashboard-badge dashboard-badge--success">
                        {row.status || 'completed'}
                      </span>
                    </td>
                    <td>{formatDate(row.downloadedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </>
  );
}
