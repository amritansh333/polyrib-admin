import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, Mail, Pencil, Phone, UserRound } from 'lucide-react';
import api from '../../../lib/api';
import type {
  EnquiryRecord,
  EnquiryStatusHistoryEntry,
  EnquiryInternalNote,
} from '../enquiryTypes';
import SelectedProductsHierarchy from './SelectedProductsHierarchy';
import EnquiryManagement from './EnquiryManagement';

export default function EnquiryDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [record, setRecord] = React.useState<EnquiryRecord | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .get<{ success: boolean; data: EnquiryRecord }>(`/admin/enquiries/${id}`)
      .then((response) => setRecord(response.data.data))
      .catch((caught) => setError(caught?.message || 'Unable to load this enquiry.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <main className="enquiry-detail">
        <div className="enquiry-detail__loading">Loading enquiry...</div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="enquiry-detail">
        <div className="enquiry-detail__error">{error}</div>
      </main>
    );
  }

  if (!record) {
    return (
      <main className="enquiry-detail">
        <div className="enquiry-detail__error">The requested enquiry could not be found.</div>
      </main>
    );
  }

  const selectedProducts = Array.isArray(record.selectedProducts) ? record.selectedProducts : [];

  return (
    <main className="enquiry-detail">
      <header className="enquiry-detail__header">
        <div>
          <nav className="enquiry-breadcrumb" aria-label="Breadcrumb">
            <Link to="/dashboard">Admin</Link>
            <span>/</span>
            <Link to="/enquiries">Enquiries</Link>
            <span>/</span>
            <span>{record.fullName || 'Enquiry'}</span>
          </nav>
          <button
            type="button"
            className="enquiry-back-button"
            onClick={() => navigate('/enquiries')}
          >
            <ArrowLeft size={16} /> Back to enquiries
          </button>
          <div className="enquiry-detail__title-row">
            <div>
              <p className="enquiry-section-kicker">Customer enquiry</p>
              <h1>{record.fullName || 'Not provided'}</h1>
              <p>{record.company || 'Company not provided'}</p>
            </div>
            <span className={`enquiry-status enquiry-status--${statusClass(record.status)}`}>
              {record.status || 'New'}
            </span>
          </div>
        </div>
        <button
          type="button"
          className="enquiry-edit-button"
          onClick={() => navigate(`/enquiries/${id}/edit`)}
        >
          <Pencil size={16} /> Manage enquiry
        </button>
      </header>

      <div className="enquiry-detail__body">
        <div className="enquiry-detail__main">
          <section className="enquiry-card">
            <div className="enquiry-card__heading">
              <p className="enquiry-section-kicker">Customer</p>
              <h2>Customer Information</h2>
            </div>
            <div className="enquiry-contact-grid">
              <div className="enquiry-contact-item">
                <span>
                  <UserRound size={17} />
                </span>
                <div>
                  <small>Full name</small>
                  <strong>{record.fullName || 'Not provided'}</strong>
                </div>
              </div>
              <div className="enquiry-contact-item">
                <span>
                  <Building2 size={17} />
                </span>
                <div>
                  <small>Company</small>
                  <strong>{record.company || 'Not provided'}</strong>
                </div>
              </div>
              <div className="enquiry-contact-item">
                <span>
                  <Mail size={17} />
                </span>
                <div>
                  <small>Email</small>
                  {record.email ? (
                    <a href={`mailto:${record.email}`}>{record.email}</a>
                  ) : (
                    <strong>Not provided</strong>
                  )}
                </div>
              </div>
              <div className="enquiry-contact-item">
                <span>
                  <Phone size={17} />
                </span>
                <div>
                  <small>Phone</small>
                  {record.phone ? (
                    <a href={`tel:${record.phone}`}>{record.phone}</a>
                  ) : (
                    <strong>Not provided</strong>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className="enquiry-card">
            <div className="enquiry-card__heading">
              <p className="enquiry-section-kicker">Customer message</p>
              <h2>Enquiry Requirement</h2>
            </div>
            <div className="enquiry-requirement">
              {record.requirement?.trim() ? record.requirement : 'No requirement was provided.'}
            </div>
          </section>

          <SelectedProductsHierarchy entries={selectedProducts} />

          <section className="enquiry-card">
            <div className="enquiry-card__heading">
              <p className="enquiry-section-kicker">Audit trail</p>
              <h2>Status History</h2>
            </div>
            <StatusHistory entries={record.statusHistory || []} />
          </section>
        </div>

        <aside className="enquiry-detail__aside">
          <EnquiryManagement enquiry={record} onUpdated={setRecord} />

          <section className="enquiry-card enquiry-meta-card">
            <div className="enquiry-card__heading">
              <p className="enquiry-section-kicker">Record</p>
              <h2>Submission Information</h2>
            </div>
            <dl>
              <div>
                <dt>Enquiry ID</dt>
                <dd>{record._id || record.id || 'Not available'}</dd>
              </div>
              <div>
                <dt>Submitted</dt>
                <dd>{formatDate(record.createdAt)}</dd>
              </div>
              <div>
                <dt>Last updated</dt>
                <dd>{formatDate(record.updatedAt)}</dd>
              </div>
            </dl>
            <details className="enquiry-technical">
              <summary>Technical metadata</summary>
              <dl>
                <div>
                  <dt>Duplicate fingerprint</dt>
                  <dd>{record.duplicateFingerprint || 'Not available'}</dd>
                </div>
                <div>
                  <dt>Schema version</dt>
                  <dd>{record.__v ?? 'Not available'}</dd>
                </div>
              </dl>
            </details>
          </section>

          <section className="enquiry-card">
            <div className="enquiry-card__heading">
              <p className="enquiry-section-kicker">Private</p>
              <h2>Internal Notes</h2>
            </div>
            <InternalNotes entries={record.internalNotes || []} />
          </section>
        </aside>
      </div>
    </main>
  );
}

function StatusHistory({ entries }: { entries: EnquiryStatusHistoryEntry[] }) {
  if (!entries.length)
    return <div className="enquiry-empty-inline">No status changes have been recorded.</div>;
  return (
    <div className="enquiry-history">
      {[...entries].reverse().map((entry, index) => (
        <div className="enquiry-history__item" key={`${entry.changedAt}-${index}`}>
          <span />
          <div>
            <strong>
              {entry.previousStatus || 'No previous status'} → {entry.newStatus}
            </strong>
            <p>
              {formatDate(entry.changedAt)} · {getUserName(entry.changedBy)}
            </p>
            {entry.remarks && <blockquote>{entry.remarks}</blockquote>}
          </div>
        </div>
      ))}
    </div>
  );
}

function InternalNotes({ entries }: { entries: EnquiryInternalNote[] }) {
  if (!entries.length) return <div className="enquiry-empty-inline">No internal notes yet.</div>;
  return (
    <div className="enquiry-notes">
      {[...entries].reverse().map((entry, index) => (
        <article key={`${entry.createdAt}-${index}`}>
          <strong>{getUserName(entry.createdBy)}</strong>
          <time>{formatDate(entry.createdAt)}</time>
          <p>{entry.content}</p>
        </article>
      ))}
    </div>
  );
}

function getUserName(
  value: EnquiryStatusHistoryEntry['changedBy'] | EnquiryInternalNote['createdBy']
) {
  if (!value) return 'Unknown administrator';
  if (typeof value === 'string') return value;
  return value.name || value.email || 'Unknown administrator';
}

function formatDate(value?: string | null) {
  if (!value) return 'Not provided';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not provided';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function statusClass(status?: string) {
  const normalized = (status || 'new').toLowerCase();
  if (normalized === 'converted' || normalized === 'closed') return 'green';
  if (normalized === 'rejected') return 'red';
  if (normalized === 'quotation sent' || normalized === 'quotation in progress') return 'amber';
  return 'blue';
}
