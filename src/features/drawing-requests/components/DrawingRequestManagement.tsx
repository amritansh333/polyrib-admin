import React from 'react';
import { ArrowLeft, CalendarDays, Save, UserRound } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../../lib/api';
import type { DrawingRequest } from '../drawingRequestTypes';
import { formatDate } from '../drawingRequestUtils';

const statuses = [
  'New',
  'Under Review',
  'Technical Review',
  'Quotation Preparation',
  'Quotation Sent',
  'Completed',
  'Rejected',
];

export default function DrawingRequestManagement() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = React.useState<DrawingRequest | null>(null);
  const [admins, setAdmins] = React.useState<Array<{ id: string; name: string; email: string }>>(
    []
  );
  const [status, setStatus] = React.useState('New');
  const [assignedTo, setAssignedTo] = React.useState('');
  const [followUpDate, setFollowUpDate] = React.useState('');
  const [note, setNote] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');
  const [message, setMessage] = React.useState('');
  const originalStatus = item?.status || 'New';
  const originalAssigned =
    typeof item?.assignedTo === 'object' && item.assignedTo
      ? String(item.assignedTo._id || item.assignedTo.id || '')
      : typeof item?.assignedTo === 'string'
        ? item.assignedTo
        : '';
  const originalFollowUp = item?.followUpDate ? String(item.followUpDate).slice(0, 10) : '';

  const load = React.useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const [requestResponse, usersResponse] = await Promise.all([
        api.get(`/admin/drawing-requests/${id}`),
        api.get('/admin/users', { params: { limit: 100, status: 'Active' } }),
      ]);
      const request = requestResponse.data?.data as DrawingRequest;
      setItem(request);
      setStatus(request.status || 'New');
      setAssignedTo(
        typeof request.assignedTo === 'object' && request.assignedTo
          ? String(request.assignedTo._id || request.assignedTo.id || '')
          : typeof request.assignedTo === 'string'
            ? request.assignedTo
            : ''
      );
      setFollowUpDate(request.followUpDate ? String(request.followUpDate).slice(0, 10) : '');
      setAdmins(
        (usersResponse.data?.data || [])
          .map((user: { id?: string; _id?: string; name?: string; email?: string }) => ({
            id: String(user.id || user._id || ''),
            name: user.name || 'Administrator',
            email: user.email || '',
          }))
          .filter((user: { id: string }) => user.id)
      );
    } catch (err: any) {
      setError(err?.message || 'Unable to load this drawing request.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!id) return;
    setSaving(true);
    setError('');
    setMessage('');
    try {
      if (status !== originalStatus) {
        await api.patch(`/admin/drawing-requests/${id}/status`, { status });
      }
      if (assignedTo !== originalAssigned) {
        await api.patch(`/admin/drawing-requests/${id}/assign`, { assignedTo: assignedTo || null });
      }
      if (followUpDate !== originalFollowUp) {
        await api.patch(`/admin/drawing-requests/${id}/follow-up`, {
          followUpDate: followUpDate || null,
        });
      }
      if (note.trim()) {
        await api.post(`/admin/drawing-requests/${id}/notes`, { content: note.trim() });
      }
      setNote('');
      setMessage('Drawing request updated successfully.');
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Unable to save changes.');
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return (
      <div className="dr-page">
        <div className="dr-detail-loading">
          <div />
          <div />
          <div />
        </div>
      </div>
    );
  if (error && !item)
    return (
      <div className="dr-page">
        <div className="dr-state dr-state-error">
          <strong>Unable to open management workspace</strong>
          <p>{error}</p>
        </div>
      </div>
    );
  if (!item) return null;

  const requestId = String(item._id || item.id || id || '');

  return (
    <div className="dr-page dr-management-page">
      <header className="dr-detail-header">
        <button
          type="button"
          className="dr-back"
          onClick={() => navigate(`/drawing-requests/${requestId}`)}
        >
          <ArrowLeft />
          Back to details
        </button>
        <div className="dr-detail-title">
          <div>
            <span className="dr-eyebrow">Management workspace</span>
            <h1>{item.fullName || 'Drawing Request'}</h1>
            <p>
              {item.company || 'No company'} · Request {requestId.slice(-8).toUpperCase()}
            </p>
          </div>
          <button type="button" onClick={() => navigate(`/drawing-requests/${requestId}`)}>
            View request
          </button>
        </div>
      </header>

      <form className="dr-management-layout" onSubmit={(event) => void save(event)}>
        <div className="dr-management-main">
          <section className="dr-panel">
            <header>
              <span>Customer information</span>
              <small>Submitted by customer · read-only</small>
            </header>
            <dl className="dr-readonly-grid">
              <div>
                <dt>Full name</dt>
                <dd>{item.fullName || '-'}</dd>
              </div>
              <div>
                <dt>Company</dt>
                <dd>{item.company || '-'}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{item.email || '-'}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>{item.phone || '-'}</dd>
              </div>
              <div className="dr-readonly-wide">
                <dt>Customer notes</dt>
                <dd>{item.notes || 'No customer notes submitted.'}</dd>
              </div>
            </dl>
          </section>

          <section className="dr-panel">
            <header>
              <span>Internal notes</span>
              <small>Private · Administrators only</small>
            </header>
            <textarea
              className="dr-management-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={3000}
              placeholder="Add a note for the internal team..."
            />
            {item.internalNotes?.length ? (
              <div className="dr-notes-list dr-management-notes">
                {[...item.internalNotes].reverse().map((entry, index) => (
                  <article key={`${entry.createdAt || index}-${index}`}>
                    <div>
                      <strong>
                        {typeof entry.createdBy === 'object'
                          ? entry.createdBy?.name || entry.createdBy?.email
                          : 'Administrator'}
                      </strong>
                      <time>{formatDate(entry.createdAt, true)}</time>
                    </div>
                    <p>{entry.content}</p>
                  </article>
                ))}
              </div>
            ) : (
              <p className="dr-muted-empty">No internal notes yet.</p>
            )}
          </section>
        </div>

        <aside className="dr-management-side">
          <section className="dr-panel">
            <header>
              <span>Status</span>
            </header>
            <label className="dr-field">
              Current status
              <select value={status} onChange={(event) => setStatus(event.target.value)}>
                {statuses.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
          </section>
          <section className="dr-panel">
            <header>
              <span>Assignment</span>
            </header>
            <label className="dr-field">
              <UserRound />
              Assigned administrator
              <select value={assignedTo} onChange={(event) => setAssignedTo(event.target.value)}>
                <option value="">Unassigned</option>
                {admins.map((admin) => (
                  <option key={admin.id} value={admin.id}>
                    {admin.name}
                    {admin.email ? ` · ${admin.email}` : ''}
                  </option>
                ))}
              </select>
            </label>
          </section>
          <section className="dr-panel">
            <header>
              <span>Follow-up</span>
            </header>
            <label className="dr-field">
              <CalendarDays />
              Next follow-up
              <input
                type="date"
                value={followUpDate}
                onChange={(event) => setFollowUpDate(event.target.value)}
              />
            </label>
            {followUpDate && (
              <button type="button" className="dr-clear-date" onClick={() => setFollowUpDate('')}>
                Clear follow-up date
              </button>
            )}
          </section>
          {message && <div className="dr-success-message">{message}</div>}
          {error && <div className="dr-inline-error">{error}</div>}
          <button type="submit" className="dr-save" disabled={saving}>
            <Save />
            {saving ? 'Saving changes...' : 'Save changes'}
          </button>
        </aside>
      </form>
    </div>
  );
}
