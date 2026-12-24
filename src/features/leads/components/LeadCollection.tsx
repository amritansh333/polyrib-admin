import { ChevronLeft, ChevronRight, Eye, Mail, Phone } from 'lucide-react';
import type { DataEntity } from '../../../types/admin';
import { formatLeadDate, formatStatus, leadInterest, leadName, leadSource } from '../leadUtils';
import '../styles/leads.css';

function SourceBadge({ lead }: { lead: DataEntity }) {
  const source = leadSource(lead);
  const labels = {
    product: 'Product Lead',
    resource: 'Resource Lead',
    legacy: 'Legacy Lead',
    other: 'Other Source',
  };
  return <span className={`lead-source-badge ${source}`}>{labels[source]}</span>;
}

function StatusBadge({ lead }: { lead: DataEntity }) {
  const status = String(lead.status || '').toLowerCase();
  return <span className={`lead-status-badge ${status}`}>{formatStatus(status)}</span>;
}

export default function LeadCollection({
  rows,
  loading,
  error,
  viewMode,
  page,
  totalPages,
  onPageChange,
  onView,
}: {
  rows: DataEntity[];
  loading: boolean;
  error: string | null;
  viewMode: 'table' | 'cards';
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onView: (lead: DataEntity) => void;
}) {
  if (loading)
    return (
      <div className="lead-loading" role="status">
        Loading leads…
      </div>
    );
  if (error)
    return (
      <div className="lead-empty-state">
        <strong>Unable to load leads</strong>
        <span>{error}</span>
      </div>
    );
  if (!rows.length)
    return (
      <div className="lead-empty-state">
        <strong>No leads found</strong>
        <span>Adjust the search or filters and try again.</span>
      </div>
    );

  const pagination = (
    <div className="lead-pagination">
      <span>
        Page <strong>{page}</strong> of <strong>{totalPages}</strong>
      </span>
      <div>
        <button type="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft />
          Previous
        </button>
        <button type="button" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
          Next
          <ChevronRight />
        </button>
      </div>
    </div>
  );

  if (viewMode === 'cards') {
    return (
      <>
        <section className="lead-card-grid">
          {rows.map((lead) => (
            <article className="lead-customer-card" key={lead.id}>
              <div className="lead-customer-card-head">
                <div>
                  <strong>{leadName(lead)}</strong>
                  <span>{lead.companyName || 'Company not available'}</span>
                </div>
                <StatusBadge lead={lead} />
              </div>
              <div className="lead-source-row">
                <SourceBadge lead={lead} />
                <span>{leadInterest(lead)}</span>
              </div>
              <div className="lead-card-facts">
                <a href={lead.email ? `mailto:${lead.email}` : undefined}>
                  <Mail />
                  <span>{lead.email || 'Email not available'}</span>
                </a>
                <a href={lead.mobileNumber ? `tel:${lead.mobileNumber}` : undefined}>
                  <Phone />
                  <span>{lead.mobileNumber || 'Mobile not available'}</span>
                </a>
                <div>
                  <span>Downloads</span>
                  <strong>{typeof lead.downloadCount === 'number' ? lead.downloadCount : 0}</strong>
                </div>
                <div>
                  <span>Views</span>
                  <strong>
                    {typeof lead.viewCount === 'number' ? lead.viewCount : 'Unavailable'}
                  </strong>
                </div>
              </div>
              <div className="lead-card-dates">
                <span>
                  Last activity: {formatLeadDate(lead.lastDownloadedAt || lead.lastViewedAt)}
                </span>
                <span>Created: {formatLeadDate(lead.createdAt)}</span>
              </div>
              <button type="button" className="lead-card-action" onClick={() => onView(lead)}>
                <Eye />
                View complete lead
              </button>
            </article>
          ))}
        </section>
        {pagination}
      </>
    );
  }

  return (
    <div className="lead-table-shell">
      <div className="lead-table-scroll">
        <table className="lead-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Company</th>
              <th>Email</th>
              <th>Mobile</th>
              <th>Lead source</th>
              <th>Product / brochure</th>
              <th>OTP verification</th>
              <th>Downloads</th>
              <th>Views</th>
              <th>Last activity</th>
              <th>Created date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((lead) => {
              const lastActivity =
                lead.lastDownloadedAt && lead.lastViewedAt
                  ? new Date(lead.lastDownloadedAt) > new Date(lead.lastViewedAt)
                    ? lead.lastDownloadedAt
                    : lead.lastViewedAt
                  : lead.lastDownloadedAt || lead.lastViewedAt;
              return (
                <tr key={lead.id} onClick={() => onView(lead)}>
                  <td>
                    <strong>{leadName(lead)}</strong>
                  </td>
                  <td>{lead.companyName || 'Not available'}</td>
                  <td>
                    {lead.email ? (
                      <a href={`mailto:${lead.email}`}>{lead.email}</a>
                    ) : (
                      'Not available'
                    )}
                  </td>
                  <td>
                    {lead.mobileNumber ? (
                      <a href={`tel:${lead.mobileNumber}`}>{lead.mobileNumber}</a>
                    ) : (
                      'Not available'
                    )}
                  </td>
                  <td>
                    <SourceBadge lead={lead} />
                  </td>
                  <td>
                    <strong>{leadInterest(lead)}</strong>
                  </td>
                  <td>
                    <StatusBadge lead={lead} />
                  </td>
                  <td>{typeof lead.downloadCount === 'number' ? lead.downloadCount : 0}</td>
                  <td>{typeof lead.viewCount === 'number' ? lead.viewCount : 'Unavailable'}</td>
                  <td>{formatLeadDate(lastActivity)}</td>
                  <td>{formatLeadDate(lead.createdAt)}</td>
                  <td onClick={(event) => event.stopPropagation()}>
                    <button
                      type="button"
                      className="lead-table-action"
                      onClick={() => onView(lead)}
                    >
                      <Eye />
                      View
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {pagination}
    </div>
  );
}
