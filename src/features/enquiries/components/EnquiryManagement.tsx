import React from 'react';
import { CalendarDays, Check, StickyNote, UserRoundCheck } from 'lucide-react';
import api from '../../../lib/api';
import type { EnquiryRecord, EnquiryUserRef } from '../enquiryTypes';

const STATUSES = [
  'New',
  'Contacted',
  'Quotation In Progress',
  'Quotation Sent',
  'Converted',
  'Closed',
  'Rejected',
];

export default function EnquiryManagement({
  enquiry,
  onUpdated,
}: {
  enquiry: EnquiryRecord;
  onUpdated: (record: EnquiryRecord) => void;
}) {
  const id = enquiry._id || enquiry.id || '';
  const [users, setUsers] = React.useState<EnquiryUserRef[]>([]);
  const [status, setStatus] = React.useState(enquiry.status || 'New');
  const [assignedId, setAssignedId] = React.useState(getUserId(enquiry.assignedTo));
  const [followUpDate, setFollowUpDate] = React.useState(
    enquiry.followUpDate ? String(enquiry.followUpDate).slice(0, 10) : ''
  );
  const [note, setNote] = React.useState('');
  const [saving, setSaving] = React.useState('');
  const [message, setMessage] = React.useState('');
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    api
      .get('/admin/users', { params: { limit: 100, status: 'Active' } })
      .then((response) => setUsers(response.data.data || []))
      .catch(() => setUsers([]));
  }, []);

  React.useEffect(() => {
    setStatus(enquiry.status || 'New');
    setAssignedId(getUserId(enquiry.assignedTo));
    setFollowUpDate(enquiry.followUpDate ? String(enquiry.followUpDate).slice(0, 10) : '');
  }, [enquiry]);

  const applyResult = (result: EnquiryRecord, successMessage: string) => {
    onUpdated(result);
    setMessage(successMessage);
    setError('');
  };

  const run = async (action: string, request: () => Promise<EnquiryRecord>) => {
    setSaving(action);
    setMessage('');
    setError('');
    try {
      const result = await request();
      applyResult(result, 'Changes saved successfully.');
    } catch (caught: any) {
      setError(caught?.message || 'Unable to save changes.');
    } finally {
      setSaving('');
    }
  };

  return (
    <section className="enquiry-management">
      <div className="enquiry-management__heading">
        <p className="enquiry-section-kicker">Admin workflow</p>
        <h2>Enquiry Management</h2>
      </div>

      {(message || error) && (
        <div
          className={
            error ? 'enquiry-form-message enquiry-form-message--error' : 'enquiry-form-message'
          }
        >
          {error || message}
        </div>
      )}

      <div className="enquiry-management__field">
        <label htmlFor="enquiry-status">
          <Check size={16} /> Status
        </label>
        <select
          id="enquiry-status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          {STATUSES.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
        <button
          type="button"
          className="enquiry-save-button"
          disabled={saving === 'status' || status === (enquiry.status || 'New')}
          onClick={() =>
            run('status', async () => {
              const response = await api.patch(`/admin/enquiries/${id}/status`, { status });
              return response.data.data;
            })
          }
        >
          {saving === 'status' ? 'Saving...' : 'Save status'}
        </button>
      </div>

      <div className="enquiry-management__field">
        <label htmlFor="enquiry-assignee">
          <UserRoundCheck size={16} /> Assigned administrator
        </label>
        <select
          id="enquiry-assignee"
          value={assignedId}
          onChange={(event) => setAssignedId(event.target.value)}
        >
          <option value="">Unassigned</option>
          {users.map((user) => (
            <option key={getUserId(user)} value={getUserId(user)}>
              {user.name || user.email || getUserId(user)}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="enquiry-save-button"
          disabled={saving === 'assignment'}
          onClick={() =>
            run('assignment', async () => {
              const response = await api.patch(`/admin/enquiries/${id}/assign`, {
                assignedTo: assignedId || null,
              });
              return response.data.data;
            })
          }
        >
          {saving === 'assignment' ? 'Saving...' : 'Save assignment'}
        </button>
      </div>

      <div className="enquiry-management__field">
        <label htmlFor="enquiry-followup">
          <CalendarDays size={16} /> Follow-up date
        </label>
        <input
          id="enquiry-followup"
          type="date"
          value={followUpDate}
          onChange={(event) => setFollowUpDate(event.target.value)}
        />
        <button
          type="button"
          className="enquiry-save-button"
          disabled={saving === 'followup'}
          onClick={() =>
            run('followup', async () => {
              const response = await api.patch(`/admin/enquiries/${id}/follow-up`, {
                followUpDate: followUpDate || null,
              });
              return response.data.data;
            })
          }
        >
          {saving === 'followup' ? 'Saving...' : 'Save follow-up'}
        </button>
      </div>

      <div className="enquiry-management__field">
        <label htmlFor="enquiry-note">
          <StickyNote size={16} /> Add internal note
        </label>
        <textarea
          id="enquiry-note"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Add a private note for the sales team..."
          maxLength={3000}
        />
        <div className="enquiry-note-footer">
          <span>{note.length}/3000</span>
          <button
            type="button"
            className="enquiry-save-button"
            disabled={saving === 'note' || !note.trim()}
            onClick={() =>
              run('note', async () => {
                const response = await api.post(`/admin/enquiries/${id}/notes`, { content: note });
                setNote('');
                return response.data.data;
              })
            }
          >
            {saving === 'note' ? 'Saving...' : 'Add note'}
          </button>
        </div>
      </div>
    </section>
  );
}

function getUserId(value: EnquiryUserRef | string | null | undefined) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value._id || value.id || '';
}
