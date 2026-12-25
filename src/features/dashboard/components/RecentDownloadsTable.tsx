import { ArrowRight, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { DashboardDownload } from '../types/dashboard';
import { formatDate } from '../utils/dashboardFormat';

export default function RecentDownloadsTable({
  rows,
  loading,
}: {
  rows: DashboardDownload[];
  loading: boolean;
}) {
  const navigate = useNavigate();
  return (
    <section className="dashboard-panel dashboard-download-panel">
      <header className="dashboard-panel-header">
        <div>
          <small>Brochure intelligence</small>
          <h2>Recent downloads</h2>
        </div>
        <button type="button" onClick={() => navigate('/leads')}>
          View download history <ArrowRight />
        </button>
      </header>
      {loading ? (
        <div className="dashboard-panel-loading">Loading downloads…</div>
      ) : rows.length === 0 ? (
        <div className="dashboard-empty">
          <Download />
          <strong>No successful downloads</strong>
          <span>Completed brochure downloads will appear here.</span>
        </div>
      ) : (
        <div className="dashboard-table-wrap">
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>Brochure</th>
                <th>Customer</th>
                <th>Company</th>
                <th>Downloaded</th>
                <th>Status</th>
                <th>
                  <span className="sr-only">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 6).map((row) => (
                <tr key={row.eventId || `${row.leadId}-${row.downloadedAt}`}>
                  <td>
                    <strong>{row.productName || row.brochureName || 'Unknown brochure'}</strong>
                    {row.productSlug && <small>{row.productSlug}</small>}
                  </td>
                  <td>
                    {row.customerName ||
                      [row.firstName, row.lastName].filter(Boolean).join(' ') ||
                      '—'}
                    {row.email && <small>{row.email}</small>}
                  </td>
                  <td>{row.companyName || '—'}</td>
                  <td>{formatDate(row.downloadedAt, true)}</td>
                  <td>
                    <span className="dashboard-badge dashboard-badge--success">
                      {row.status || 'completed'}
                    </span>
                  </td>
                  <td>
                    {row.leadId ? (
                      <button
                        type="button"
                        className="dashboard-row-action"
                        onClick={() => navigate(`/leads/${row.leadId}`)}
                      >
                        Lead
                        <ArrowRight />
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
