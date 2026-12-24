import React from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  Eye,
  FileText,
  Grid2X2,
  LayoutList,
  Mail,
  Phone,
  RefreshCw,
  Search,
  Settings2,
  UserRound,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../../lib/api';
import type {
  DrawingRequest,
  DrawingRequestStats,
  DrawingRequestFile,
} from '../drawingRequestTypes';
import { formatDate, formatFileSize, statusTone } from '../drawingRequestUtils';

const statuses = [
  'New',
  'Under Review',
  'Technical Review',
  'Quotation Preparation',
  'Quotation Sent',
  'Completed',
  'Rejected',
];

export default function DrawingRequestsList() {
  const navigate = useNavigate();
  const [rows, setRows] = React.useState<DrawingRequest[]>([]);
  const [stats, setStats] = React.useState<DrawingRequestStats | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [search, setSearch] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [status, setStatus] = React.useState('');
  const [assignedTo, setAssignedTo] = React.useState('');
  const [from, setFrom] = React.useState('');
  const [to, setTo] = React.useState('');
  const [followUpFrom, setFollowUpFrom] = React.useState('');
  const [followUpTo, setFollowUpTo] = React.useState('');
  const [sort, setSort] = React.useState('newest');
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const [view, setView] = React.useState<'table' | 'card'>(() =>
    localStorage.getItem('drawing-requests-view') === 'card' ? 'card' : 'table'
  );
  const [admins, setAdmins] = React.useState<Array<{ id: string; name: string }>>([]);

  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  React.useEffect(() => {
    localStorage.setItem('drawing-requests-view', view);
  }, [view]);

  React.useEffect(() => {
    void api
      .get('/admin/users', { params: { limit: 100, status: 'Active' } })
      .then((response) => {
        const data = response.data?.data || [];
        setAdmins(
          data
            .map((item: { id?: string; _id?: string; name?: string }) => ({
              id: String(item.id || item._id || ''),
              name: item.name || 'Administrator',
            }))
            .filter((item: { id: string }) => item.id)
        );
      })
      .catch(() => setAdmins([]));
  }, []);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    const sortParams =
      sort === 'oldest'
        ? { sortBy: 'createdAt', sortOrder: 'asc' }
        : sort === 'updated'
          ? { sortBy: 'updatedAt', sortOrder: 'desc' }
          : { sortBy: 'createdAt', sortOrder: 'desc' };
    try {
      const [listResponse, statsResponse] = await Promise.all([
        api.get('/admin/drawing-requests', {
          params: {
            page,
            limit: 10,
            search: debouncedSearch || undefined,
            status: status || undefined,
            assignedTo: assignedTo || undefined,
            from: from || undefined,
            to: to || undefined,
            followUpFrom: followUpFrom || undefined,
            followUpTo: followUpTo || undefined,
            ...sortParams,
          },
        }),
        api.get('/admin/drawing-requests/stats/summary'),
      ]);
      setRows(listResponse.data?.data || []);
      setTotal(listResponse.data?.pagination?.total || 0);
      setTotalPages(listResponse.data?.pagination?.pages || 1);
      setStats(statsResponse.data?.data || null);
    } catch (err: any) {
      setError(err?.message || 'Unable to load drawing requests.');
    } finally {
      setLoading(false);
    }
  }, [assignedTo, debouncedSearch, followUpFrom, followUpTo, from, page, sort, status, to]);

  React.useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, assignedTo, from, to, followUpFrom, followUpTo, sort]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const clearFilters = () => {
    setSearch('');
    setStatus('');
    setAssignedTo('');
    setFrom('');
    setTo('');
    setFollowUpFrom('');
    setFollowUpTo('');
  };

  return (
    <div className="dr-page">
      <header className="dr-header">
        <div>
          <span className="dr-eyebrow">Engineering queue</span>
          <h1>Drawing Requests</h1>
          <p>Manage customer drawing submissions, documents and follow-ups.</p>
        </div>
        <button type="button" className="dr-refresh" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={loading ? 'dr-spin' : ''} /> Refresh
        </button>
      </header>

      {stats && (
        <section className="dr-stat-grid" aria-label="Drawing request statistics">
          <StatCard label="Total requests" value={stats.total} icon={<FileText />} tone="blue" />
          <StatCard label="New requests" value={stats.newRequests} icon={<Clock3 />} tone="cyan" />
          <StatCard
            label="In progress"
            value={stats.inProgress}
            icon={<Settings2 />}
            tone="amber"
          />
          <StatCard label="Completed" value={stats.completed} icon={<Eye />} tone="green" />
          <StatCard label="Closed" value={stats.closed} icon={<UserRound />} tone="slate" />
        </section>
      )}

      <section className="dr-toolbar">
        <div className="dr-search">
          <Search />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, company, email, phone or request ID"
            aria-label="Search drawing requests"
          />
        </div>
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          {statuses.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select
          value={assignedTo}
          onChange={(event) => setAssignedTo(event.target.value)}
          aria-label="Filter by administrator"
        >
          <option value="">All assignees</option>
          {admins.map((admin) => (
            <option key={admin.id} value={admin.id}>
              {admin.name}
            </option>
          ))}
        </select>
        <select
          value={sort}
          onChange={(event) => setSort(event.target.value)}
          aria-label="Sort requests"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="updated">Recently updated</option>
        </select>
        <div className="dr-view-toggle" aria-label="Viewing mode">
          <button
            type="button"
            className={view === 'table' ? 'active' : ''}
            onClick={() => setView('table')}
            aria-label="Table view"
          >
            <LayoutList />
          </button>
          <button
            type="button"
            className={view === 'card' ? 'active' : ''}
            onClick={() => setView('card')}
            aria-label="Card view"
          >
            <Grid2X2 />
          </button>
        </div>
      </section>

      <section className="dr-date-filters">
        <label>
          Submitted from{' '}
          <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
        </label>
        <label>
          Submitted to{' '}
          <input type="date" value={to} onChange={(event) => setTo(event.target.value)} />
        </label>
        <label>
          Follow-up from{' '}
          <input
            type="date"
            value={followUpFrom}
            onChange={(event) => setFollowUpFrom(event.target.value)}
          />
        </label>
        <label>
          Follow-up to{' '}
          <input
            type="date"
            value={followUpTo}
            onChange={(event) => setFollowUpTo(event.target.value)}
          />
        </label>
        <button type="button" onClick={clearFilters}>
          Clear filters
        </button>
      </section>

      {loading ? (
        <div className="dr-loading" aria-label="Loading drawing requests">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} />
          ))}
        </div>
      ) : error ? (
        <div className="dr-state dr-state-error">
          <strong>Unable to load drawing requests</strong>
          <p>{error}</p>
        </div>
      ) : rows.length === 0 ? (
        <div className="dr-state">
          <FileText />
          <strong>No drawing requests found</strong>
          <p>Try adjusting the search or filters.</p>
        </div>
      ) : view === 'table' ? (
        <DrawingRequestTable
          rows={rows}
          onView={(id) => navigate(`/drawing-requests/${id}`)}
          onEdit={(id) => navigate(`/drawing-requests/${id}/edit`)}
        />
      ) : (
        <div className="dr-card-grid">
          {rows.map((row) => (
            <DrawingRequestCard
              key={getId(row)}
              request={row}
              onView={() => navigate(`/drawing-requests/${getId(row)}`)}
              onEdit={() => navigate(`/drawing-requests/${getId(row)}/edit`)}
            />
          ))}
        </div>
      )}

      {!loading && !error && rows.length > 0 && (
        <div className="dr-pagination">
          <span>{total} requests</span>
          <div>
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1}
            >
              <ChevronLeft />
            </button>
            <span>
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              disabled={page >= totalPages}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tone: string;
}) {
  return (
    <article className={`dr-stat dr-stat-${tone}`}>
      <div className="dr-stat-icon">{icon}</div>
      <div>
        <strong>{value}</strong>
        <span>{label}</span>
      </div>
    </article>
  );
}

function getId(request: DrawingRequest) {
  return String(request._id || request.id || '');
}

function assignedName(request: DrawingRequest) {
  if (typeof request.assignedTo === 'object' && request.assignedTo)
    return request.assignedTo.name || 'Assigned';
  return request.assignedTo ? 'Assigned' : 'Unassigned';
}

function DrawingRequestTable({
  rows,
  onView,
  onEdit,
}: {
  rows: DrawingRequest[];
  onView: (id: string) => void;
  onEdit: (id: string) => void;
}) {
  return (
    <div className="dr-table-wrap industrial-scrollbar">
      <table className="dr-table">
        <thead>
          <tr>
            <th>Request</th>
            <th>Customer</th>
            <th>Contact</th>
            <th>Documents</th>
            <th>Preview</th>
            <th>Status</th>
            <th>Assigned to</th>
            <th>Follow-up</th>
            <th>Downloads</th>
            <th>Updated</th>
            <th>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((request) => {
            const id = getId(request);
            const firstFile = request.files?.[0];
            return (
              <tr key={id}>
                <td>
                  <strong>{id.slice(-8).toUpperCase()}</strong>
                  <span>{formatDate(request.createdAt)}</span>
                </td>
                <td>
                  <strong>{request.fullName || 'Unknown customer'}</strong>
                  <span>{request.company || 'No company'}</span>
                </td>
                <td>
                  {request.email ? (
                    <a href={`mailto:${request.email}`}>
                      <Mail />
                      {request.email}
                    </a>
                  ) : (
                    <span>-</span>
                  )}
                  {request.phone ? (
                    <a href={`tel:${request.phone}`}>
                      <Phone />
                      {request.phone}
                    </a>
                  ) : null}
                </td>
                <td>
                  <span className="dr-file-count">
                    <FileText />
                    {request.files?.length || 0}
                  </span>
                </td>
                <td>
                  <TablePreview request={request} file={firstFile} />
                </td>
                <td>
                  <span className={`dr-status dr-status-${statusTone(request.status)}`}>
                    {request.status || 'New'}
                  </span>
                </td>
                <td>
                  <span className="dr-assignee">
                    <UserRound />
                    {assignedName(request)}
                  </span>
                </td>
                <td>
                  <span className={isOverdue(request.followUpDate) ? 'dr-overdue' : ''}>
                    {formatDate(request.followUpDate)}
                  </span>
                </td>
                <td>
                  <span className="dr-file-count">
                    <Download />
                    {request.downloadHistory?.length || 0}
                  </span>
                </td>
                <td>
                  <span>{formatDate(request.updatedAt, true)}</span>
                </td>
                <td>
                  <div className="dr-row-actions">
                    <button type="button" onClick={() => onView(id)}>
                      <Eye />
                      View
                    </button>
                    <button type="button" onClick={() => onEdit(id)}>
                      <Settings2 />
                      Manage
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function DrawingRequestCard({
  request,
  onView,
  onEdit,
}: {
  request: DrawingRequest;
  onView: () => void;
  onEdit: () => void;
}) {
  const firstFile = request.files?.[0];
  return (
    <article className="dr-request-card">
      <div className="dr-card-preview">
        <TablePreview request={request} file={firstFile} large />
      </div>
      <div className="dr-card-body">
        <div className="dr-card-heading">
          <div>
            <h2>{request.fullName || 'Unknown customer'}</h2>
            <p>{request.company || 'No company'}</p>
          </div>
          <span className={`dr-status dr-status-${statusTone(request.status)}`}>
            {request.status || 'New'}
          </span>
        </div>
        <div className="dr-card-id">
          <span>Request</span>
          <strong>{getId(request).slice(-8).toUpperCase()}</strong>
          <span>{formatDate(request.createdAt)}</span>
        </div>
        <div className="dr-card-contact">
          {request.email && (
            <a href={`mailto:${request.email}`}>
              <Mail />
              {request.email}
            </a>
          )}
          {request.phone && (
            <a href={`tel:${request.phone}`}>
              <Phone />
              {request.phone}
            </a>
          )}
        </div>
        <dl className="dr-card-details">
          <div>
            <dt>Assigned</dt>
            <dd>{assignedName(request)}</dd>
          </div>
          <div>
            <dt>Follow-up</dt>
            <dd className={isOverdue(request.followUpDate) ? 'dr-overdue' : ''}>
              {formatDate(request.followUpDate)}
            </dd>
          </div>
          <div>
            <dt>Files</dt>
            <dd>{request.files?.length || 0}</dd>
          </div>
          <div>
            <dt>Downloads</dt>
            <dd>{request.downloadHistory?.length || 0}</dd>
          </div>
          <div>
            <dt>Updated</dt>
            <dd>{formatDate(request.updatedAt)}</dd>
          </div>
        </dl>
        <div className="dr-card-actions">
          <button type="button" onClick={onView}>
            <Eye />
            View details
          </button>
          <button type="button" onClick={onEdit}>
            <Settings2 />
            Edit
          </button>
        </div>
      </div>
    </article>
  );
}

function TablePreview({
  request,
  file,
  large = false,
}: {
  request: DrawingRequest;
  file?: DrawingRequestFile;
  large?: boolean;
}) {
  const [url, setUrl] = React.useState('');
  const mime = file?.detectedMimeType || file?.mimeType || '';
  const extension = (file?.extension || '').replace(/^\./, '').toUpperCase();
  const isImage = mime.startsWith('image/') || ['JPG', 'JPEG', 'PNG'].includes(extension);
  React.useEffect(() => {
    if (!file?.fileId || !isImage) return;
    let objectUrl = '';
    let active = true;
    void api
      .get(`/admin/drawing-requests/${getId(request)}/files/${file.fileId}/preview`, {
        responseType: 'blob',
      })
      .then((response) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(response.data);
        setUrl(objectUrl);
      })
      .catch(() => active && setUrl(''));
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file?.fileId, isImage, request]);

  return (
    <div className={large ? 'dr-preview-large' : 'dr-preview-thumb'}>
      {url ? (
        <img src={url} alt={file?.originalFilename || 'Drawing preview'} />
      ) : (
        <div>
          <FileText />
          <span>{extension || 'FILE'}</span>
          {large && file?.originalFilename && <small>{file.originalFilename}</small>}
        </div>
      )}
    </div>
  );
}

function isOverdue(value?: string | null) {
  if (!value) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.getTime() < Date.now();
}
