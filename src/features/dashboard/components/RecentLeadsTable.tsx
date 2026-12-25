import { ArrowRight, Mail, Phone } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { DashboardLead } from '../types/dashboard';
import { formatCount, formatDate } from '../utils/dashboardFormat';

function isVerified(lead: DashboardLead) {
  return (
    Boolean(lead.verifiedAt) ||
    ['verified', 'otp_verified', 'download_authorized'].includes(String(lead.status))
  );
}

export default function RecentLeadsTable({
  rows,
  loading,
}: {
  rows: DashboardLead[];
  loading: boolean;
}) {
  const navigate = useNavigate();
  return (
    <section className="dashboard-panel dashboard-leads-panel">
      <header className="dashboard-panel-header">
        <div>
          <small>Commercial pipeline</small>
          <h2>Recent leads</h2>
        </div>
        <button type="button" onClick={() => navigate('/leads')}>
          View all leads <ArrowRight />
        </button>
      </header>
      {loading ? (
        <div className="dashboard-panel-loading">Loading leads…</div>
      ) : rows.length === 0 ? (
        <div className="dashboard-empty">
          <strong>No leads found</strong>
          <span>Try resetting the active filters.</span>
        </div>
      ) : (
        <div className="dashboard-table-wrap">
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Company</th>
                <th>Interest</th>
                <th>Verification</th>
                <th>Downloads</th>
                <th>Created</th>
                <th>
                  <span className="sr-only">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 6).map((lead) => {
                const id = lead._id || lead.id;
                const name =
                  [lead.firstName, lead.lastName].filter(Boolean).join(' ') || 'Unknown customer';
                const verified = isVerified(lead);
                return (
                  <tr key={id || lead.submissionId}>
                    <td>
                      <strong>{name}</strong>
                      {lead.email && (
                        <a href={`mailto:${lead.email}`}>
                          <Mail />
                          {lead.email}
                        </a>
                      )}
                      {lead.mobileNumber && (
                        <a href={`tel:${lead.mobileNumber}`}>
                          <Phone />
                          {lead.mobileNumber}
                        </a>
                      )}
                    </td>
                    <td>{lead.companyName || '—'}</td>
                    <td>
                      <span className="dashboard-interest">
                        {lead.productName ||
                          lead.brochureName ||
                          lead.sourcePage ||
                          'General enquiry'}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`dashboard-badge ${verified ? 'dashboard-badge--success' : 'dashboard-badge--neutral'}`}
                      >
                        {verified ? 'Verified' : 'Unverified'}
                      </span>
                    </td>
                    <td>{formatCount(lead.downloadCount)}</td>
                    <td>{formatDate(lead.createdAt)}</td>
                    <td>
                      {id ? (
                        <button
                          type="button"
                          className="dashboard-row-action"
                          onClick={() => navigate(`/leads/${id}`)}
                        >
                          View
                          <ArrowRight />
                        </button>
                      ) : null}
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
