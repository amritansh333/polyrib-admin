import { ArrowRight, FileImage, Mail, Phone } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { DashboardDrawingRequest } from '../types/dashboard';
import { formatDate } from '../utils/dashboardFormat';

export default function RecentDrawingRequestsTable({
  rows,
  loading,
}: {
  rows: DashboardDrawingRequest[];
  loading: boolean;
}) {
  const navigate = useNavigate();
  return (
    <section className="dashboard-panel">
      <header className="dashboard-panel-header">
        <div>
          <small>Engineering queue</small>
          <h2>Recent drawing requests</h2>
        </div>
        <button type="button" onClick={() => navigate('/drawing-requests')}>
          View all drawing requests <ArrowRight />
        </button>
      </header>
      {loading ? (
        <div className="dashboard-panel-loading">Loading drawing requests…</div>
      ) : rows.length === 0 ? (
        <div className="dashboard-empty">
          <strong>No drawing requests found</strong>
          <span>Real submissions will appear here.</span>
        </div>
      ) : (
        <div className="dashboard-table-wrap">
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Company</th>
                <th>Contact</th>
                <th>Files</th>
                <th>Status</th>
                <th>Assigned to</th>
                <th>Follow-up</th>
                <th>Submitted</th>
                <th>
                  <span className="sr-only">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 6).map((row) => {
                const id = row._id || row.id;
                const assignee =
                  typeof row.assignedTo === 'object'
                    ? row.assignedTo?.name || row.assignedTo?.email
                    : null;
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
                      <span className="dashboard-file-count">
                        <FileImage />
                        {row.files?.length || 0}
                      </span>
                    </td>
                    <td>
                      <span className="dashboard-badge dashboard-badge--success">
                        {row.status || 'New'}
                      </span>
                    </td>
                    <td>{assignee || 'Unassigned'}</td>
                    <td>{row.followUpDate ? formatDate(row.followUpDate) : '—'}</td>
                    <td>{formatDate(row.createdAt)}</td>
                    <td>
                      {id && (
                        <button
                          type="button"
                          className="dashboard-row-action"
                          onClick={() => navigate(`/drawing-requests/${id}`)}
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
