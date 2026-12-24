import React from 'react';
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Copy,
  Mail,
  Phone,
  Settings2,
  UserRound,
  Users,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../../lib/api';
import type { DrawingRequest } from '../drawingRequestTypes';
import { formatDate, statusTone } from '../drawingRequestUtils';
import DrawingRequestFilePreview from './DrawingRequestFilePreview';

export default function DrawingRequestDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = React.useState<DrawingRequest | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [note, setNote] = React.useState('');
  const [noteSaving, setNoteSaving] = React.useState(false);
  const [noteError, setNoteError] = React.useState('');

  const load = React.useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const response = await api.get(`/admin/drawing-requests/${id}`);
      setItem(response.data?.data || null);
    } catch (err: any) {
      setError(err?.message || 'Unable to load this drawing request.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Clipboard access can be denied by the browser.
    }
  };

  const addNote = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!id || !note.trim()) return;
    setNoteSaving(true);
    setNoteError('');
    try {
      await api.post(`/admin/drawing-requests/${id}/notes`, { content: note.trim() });
      setNote('');
      await load();
    } catch (err: any) {
      setNoteError(err?.response?.data?.message || err?.message || 'Unable to add internal note.');
    } finally {
      setNoteSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="dr-page">
        <div className="dr-detail-loading">
          <div />
          <div />
          <div />
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="dr-page">
        <div className="dr-state dr-state-error">
          <strong>Unable to load drawing request</strong>
          <p>{error}</p>
        </div>
      </div>
    );
  }
  if (!item) {
    return (
      <div className="dr-page">
        <div className="dr-state">
          <strong>Drawing request not found</strong>
          <p>The requested record is unavailable.</p>
        </div>
      </div>
    );
  }

  const requestId = String(item._id || item.id || id || '');
  const assigned =
    typeof item.assignedTo === 'object' && item.assignedTo
      ? item.assignedTo.name || item.assignedTo.email || 'Assigned'
      : item.assignedTo
        ? String(item.assignedTo)
        : 'Unassigned';

  return (
    <div className="dr-page dr-detail-page">
      <header className="dr-detail-header">
        <button type="button" className="dr-back" onClick={() => navigate('/drawing-requests')}>
          <ArrowLeft />
          Drawing Requests
        </button>
        <div className="dr-detail-title">
          <div>
            <span className="dr-eyebrow">Request {requestId.slice(-8).toUpperCase()}</span>
            <h1>{item.fullName || 'Drawing Request'}</h1>
            <p>
              {item.company || 'No company provided'} · Submitted {formatDate(item.createdAt, true)}
            </p>
          </div>
          <div className="dr-detail-actions">
            <span className={`dr-status dr-status-${statusTone(item.status)}`}>
              {item.status || 'New'}
            </span>
            <button type="button" onClick={() => navigate(`/drawing-requests/${requestId}/edit`)}>
              <Settings2 />
              Manage request
            </button>
          </div>
        </div>
      </header>

      {item.duplicateFingerprint && (
        <div className="dr-duplicate">
          <Users />
          <div>
            <strong>Possible duplicate request</strong>
            <span>Duplicate detection information is available for this submission.</span>
          </div>
        </div>
      )}

      <section className="dr-overview-grid">
        <article className="dr-panel dr-overview">
          <header>
            <span>Request overview</span>
          </header>
          <dl>
            <div>
              <dt>Request ID</dt>
              <dd>{requestId}</dd>
            </div>
            <div>
              <dt>Submitted</dt>
              <dd>{formatDate(item.createdAt, true)}</dd>
            </div>
            <div>
              <dt>Last updated</dt>
              <dd>{formatDate(item.updatedAt, true)}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>
                <span className={`dr-status dr-status-${statusTone(item.status)}`}>
                  {item.status || 'New'}
                </span>
              </dd>
            </div>
            <div>
              <dt>Assigned administrator</dt>
              <dd>
                <UserRound />
                {assigned}
              </dd>
            </div>
            <div>
              <dt>Follow-up</dt>
              <dd className={isOverdue(item.followUpDate) ? 'dr-overdue' : ''}>
                <CalendarDays />
                {formatDate(item.followUpDate, true)}
              </dd>
            </div>
          </dl>
        </article>

        <article className="dr-panel dr-customer">
          <header>
            <span>Customer information</span>
          </header>
          <dl>
            <div>
              <dt>Full name</dt>
              <dd>{item.fullName || '-'}</dd>
            </div>
            <div>
              <dt>Company</dt>
              <dd>
                <Building2 />
                {item.company || '-'}
              </dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>
                <a href={`mailto:${item.email || ''}`}>
                  <Mail />
                  {item.email || '-'}
                </a>
                <button
                  type="button"
                  onClick={() => copy(item.email || '')}
                  disabled={!item.email}
                  aria-label="Copy email"
                >
                  <Copy />
                </button>
              </dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>
                <a href={`tel:${item.phone || ''}`}>
                  <Phone />
                  {item.phone || '-'}
                </a>
                <button
                  type="button"
                  onClick={() => copy(item.phone || '')}
                  disabled={!item.phone}
                  aria-label="Copy phone"
                >
                  <Copy />
                </button>
              </dd>
            </div>
          </dl>
          <div className="dr-customer-notes">
            <span>Customer notes</span>
            <p>{item.notes ? item.notes : 'No notes were submitted with this request.'}</p>
          </div>
        </article>
      </section>

      <section className="dr-panel dr-files-panel">
        <header>
          <div>
            <span>Uploaded files</span>
            <small>{item.files?.length || 0} attachments</small>
          </div>
        </header>
        {item.files?.length ? (
          <div className="dr-file-grid">
            {item.files.map((file) => (
              <DrawingRequestFilePreview key={file.fileId} request={item} file={file} />
            ))}
          </div>
        ) : (
          <div className="dr-section-empty">
            <strong>No uploaded files</strong>
            <p>This customer did not attach any documents.</p>
          </div>
        )}
      </section>

      <section className="dr-detail-grid">
        <article className="dr-panel">
          <header>
            <span>Status history</span>
            <small>{item.statusHistory?.length || 0} changes</small>
          </header>
          {item.statusHistory?.length ? (
            <div className="dr-timeline">
              {[...item.statusHistory].reverse().map((entry, index) => (
                <div className="dr-timeline-entry" key={`${entry.changedAt || index}-${index}`}>
                  <div className="dr-timeline-dot" />
                  <div>
                    <strong>
                      {entry.previousStatus || 'Initial'} <span>to</span> {entry.newStatus}
                    </strong>
                    <p>Changed by {personName(entry.changedBy)}</p>
                    {entry.remarks && <blockquote>{entry.remarks}</blockquote>}
                    <time>{formatDate(entry.changedAt, true)}</time>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="dr-section-empty">
              <strong>No status changes</strong>
              <p>Status history will appear here.</p>
            </div>
          )}
        </article>

        <article className="dr-panel">
          <header>
            <span>Download history</span>
            <small>{item.downloadHistory?.length || 0} downloads</small>
          </header>
          {item.downloadHistory?.length ? (
            <div className="dr-history-table">
              {[...item.downloadHistory].reverse().map((entry, index) => (
                <div key={`${entry.downloadedAt || index}-${index}`}>
                  <div>
                    <strong>{fileName(item, entry.fileId)}</strong>
                    <span>{personName(entry.adminId)}</span>
                  </div>
                  <time>{formatDate(entry.downloadedAt, true)}</time>
                  <small>
                    {entry.ip || '-'} · {entry.userAgent || 'Browser unknown'}
                  </small>
                </div>
              ))}
            </div>
          ) : (
            <div className="dr-section-empty">
              <strong>No downloads recorded</strong>
              <p>Secure downloads will appear here.</p>
            </div>
          )}
        </article>
      </section>

      <details className="dr-technical">
        <summary>Technical metadata</summary>
        <dl>
          {item.files?.map((file, index) => (
            <div key={file.fileId || index}>
              <dt>{file.originalFilename || file.originalName || `File ${index + 1}`}</dt>
              <dd>
                <span>Stored filename: {file.storedFilename || '-'}</span>
                <span>Checksum: {file.checksum || '-'}</span>
                <span>Storage provider: {file.storageProvider || 'cloudinary'}</span>
                <span>Resource type: {file.resourceType || '-'}</span>
              </dd>
            </div>
          ))}
          {item.duplicateFingerprint && (
            <div>
              <dt>Duplicate fingerprint</dt>
              <dd>Detected</dd>
            </div>
          )}
          {item.idempotencyKey && (
            <div>
              <dt>Idempotency key</dt>
              <dd>Present</dd>
            </div>
          )}
          {!item.files?.length && !item.duplicateFingerprint && !item.idempotencyKey && (
            <div>
              <dt>No technical metadata</dt>
              <dd>-</dd>
            </div>
          )}
        </dl>
      </details>

      <section className="dr-panel dr-notes-panel">
        <header>
          <span>Internal notes</span>
          <small>Private · Administrators only</small>
        </header>
        <form onSubmit={(event) => void addNote(event)} className="dr-note-form">
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={3000}
            placeholder="Add an internal note..."
          />
          <button type="submit" disabled={noteSaving || !note.trim()}>
            {noteSaving ? 'Saving...' : 'Add note'}
          </button>
        </form>
        {noteError && <p className="dr-inline-error dr-note-error">{noteError}</p>}
        {item.internalNotes?.length ? (
          <div className="dr-notes-list">
            {[...item.internalNotes].reverse().map((entry, index) => (
              <article key={`${entry.createdAt || index}-${index}`}>
                <div>
                  <strong>{personName(entry.createdBy)}</strong>
                  <time>{formatDate(entry.createdAt, true)}</time>
                </div>
                <p>{entry.content || ''}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="dr-section-empty">
            <strong>No internal notes</strong>
            <p>Notes added by administrators remain private.</p>
          </div>
        )}
      </section>
    </div>
  );
}

function personName(value: unknown) {
  if (!value) return 'Unknown administrator';
  if (typeof value === 'object') {
    const person = value as { name?: string; email?: string; _id?: string; id?: string };
    return (
      person.name ||
      person.email ||
      String(person._id || person.id || '').slice(-8) ||
      'Unknown administrator'
    );
  }
  return String(value).slice(-8);
}

function fileName(item: DrawingRequest, fileId?: string) {
  const file = item.files?.find((candidate) => candidate.fileId === fileId);
  return (
    file?.originalFilename ||
    file?.originalName ||
    (fileId ? `File ${fileId.slice(-8)}` : 'Unknown file')
  );
}

function isOverdue(value?: string | null) {
  if (!value) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.getTime() < Date.now();
}
