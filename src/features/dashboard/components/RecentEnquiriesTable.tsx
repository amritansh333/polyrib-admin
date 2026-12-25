import { ArrowRight, Mail, Phone } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { DashboardEnquiry } from '../types/dashboard';
import { formatDate } from '../utils/dashboardFormat';

export default function RecentEnquiriesTable({
  rows,
  loading,
}: {
  rows: DashboardEnquiry[];
  loading: boolean;
}) {
  const navigate = useNavigate();
  return (
    <section className="dashboard-panel">
      <header className="dashboard-panel-header">
        <div>
          <small>Commercial pipeline</small>
          <h2>Recent enquiries</h2>
        </div>
        <button type="button" onClick={() => navigate('/enquiries')}>
          View all enquiries <ArrowRight />
        </button>
      </header>
      {loading ? (
        <div className="dashboard-panel-loading">Loading enquiries…</div>
      ) : rows.length === 0 ? (
        <div className="dashboard-empty">
          <strong>No enquiries found</strong>
          <span>Real enquiries will appear as they are submitted.</span>
        </div>
      ) : (
        <div className="dashboard-table-wrap">
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Company</th>
                <th>Contact</th>
                <th>Enquiry</th>
                <th>Status</th>
                <th>Submitted</th>
                <th>
                  <span className="sr-only">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 6).map((row) => {
                const id = row._id || row.id;
                return (
                  <tr key={id}>
                    <td>
                      <strong>{row.fullName || row.name || 'Unknown customer'}</strong>
                    </td>
                    <td>{row.company || '—'}</td>
                    <td>
                      {row.email && (
                        <a href={`mailto:${row.email}`}>
                          <Mail />
                          {row.email}
                        </a>
                      )}
                      {row.phone && (
                        <a href={`tel:${row.phone}`}>
                          <Phone />
                          {row.phone}
                        </a>
                      )}
                    </td>
                    <td>
                      <span className="dashboard-interest">
                        {row.requirement || row.selectedProducts?.join(', ') || 'General enquiry'}
                      </span>
                    </td>
                    <td>
                      <span className="dashboard-badge dashboard-badge--success">
                        {row.status || 'New'}
                      </span>
                    </td>
                    <td>{formatDate(row.createdAt)}</td>
                    <td>
                      {id && (
                        <button
                          type="button"
                          className="dashboard-row-action"
                          onClick={() => navigate(`/enquiries/${id}`)}
                        >
                          View <ArrowRight />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
