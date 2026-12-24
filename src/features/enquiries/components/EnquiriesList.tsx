import React from 'react';
import { Eye, Filter, RefreshCw, Search, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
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

export default function EnquiriesList() {
  const navigate = useNavigate();
  const [rows, setRows] = React.useState<EnquiryRecord[]>([]);
  const [users, setUsers] = React.useState<EnquiryUserRef[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [query, setQuery] = React.useState('');
  const [status, setStatus] = React.useState('all');
  const [assignedTo, setAssignedTo] = React.useState('all');
  const [from, setFrom] = React.useState('');
  const [to, setTo] = React.useState('');
  const [sortBy, setSortBy] = React.useState('createdAt');
  const [sortOrder, setSortOrder] = React.useState<'asc' | 'desc'>('desc');
  const [page, setPage] = React.useState(1);
  const [pageSize] = React.useState(10);
  const [pagination, setPagination] = React.useState({ page: 1, limit: 10, total: 0, pages: 1 });

  React.useEffect(() => {
    api
      .get('/admin/users', { params: { limit: 100, status: 'Active' } })
      .then((response) => setUsers(response.data.data || []))
      .catch(() => setUsers([]));
  }, []);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/admin/enquiries', {
        params: {
          page,
          limit: pageSize,
          search: query.trim() || undefined,
          status: status === 'all' ? undefined : status,
          assignedTo: assignedTo === 'all' ? undefined : assignedTo,
          from: from || undefined,
          to: to || undefined,
          sortBy,
          sortOrder,
        },
      });
      setRows(response.data.data || []);
      setPagination(response.data.pagination || { page, limit: pageSize, total: 0, pages: 1 });
    } catch (caught: any) {
      setError(caught?.message || 'Unable to load enquiries.');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [assignedTo, from, page, pageSize, query, sortBy, sortOrder, status, to]);

  React.useEffect(() => {
    setPage(1);
  }, [query, status, assignedTo, from, to]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const changeSort = (key: string) => {
    setPage(1);
    if (sortBy === key) setSortOrder((current) => (current === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(key);
      setSortOrder('asc');
    }
  };

  return (
    <main className="enquiries-list">
      <header className="enquiries-list__header">
        <nav className="enquiry-breadcrumb" aria-label="Breadcrumb">
          <span>Admin</span>
          <span>/</span>
          <span>Enquiries</span>
        </nav>
        <div>
          <p className="enquiry-section-kicker">Sales queue</p>
          <h1>Enquiries</h1>
          <p>Customer enquiries submitted through the public Khanna Polyrib website.</p>
        </div>
        <div className="enquiries-list__total">
          <strong>{pagination.total}</strong>
          <span>Total records</span>
        </div>
      </header>

      <section className="enquiry-filters" aria-label="Enquiry filters">
        <label className="enquiry-filter-search">
          <Search size={17} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, company, email, phone or requirement..."
          />
        </label>
        <label>
          <span>Status</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">All statuses</option>
            {STATUSES.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Assignment</span>
          <select value={assignedTo} onChange={(event) => setAssignedTo(event.target.value)}>
            <option value="all">All assignments</option>
            <option value="unassigned">Unassigned</option>
            {users.map((user) => (
              <option key={getUserId(user)} value={getUserId(user)}>
                {user.name || user.email || getUserId(user)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>From</span>
          <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
        </label>
        <label>
          <span>To</span>
          <input type="date" value={to} onChange={(event) => setTo(event.target.value)} />
        </label>
        <button type="button" className="enquiry-refresh-button" onClick={() => void load()}>
          <RefreshCw size={15} /> Refresh
        </button>
      </section>

      {error && <div className="enquiry-detail__error">{error}</div>}

      <section className="enquiries-table-wrap" aria-busy={loading}>
        <table className="enquiries-table">
          <thead>
            <tr>
              <SortHeader
                label="Customer"
                sortKey="fullName"
                current={sortBy}
                direction={sortOrder}
                onSort={changeSort}
              />
              <th>Company</th>
              <th>Contact</th>
              <th>Products</th>
              <th>Requirement</th>
              <SortHeader
                label="Status"
                sortKey="status"
                current={sortBy}
                direction={sortOrder}
                onSort={changeSort}
              />
              <th>Assigned</th>
              <th>Follow-up</th>
              <SortHeader
                label="Submitted"
                sortKey="createdAt"
                current={sortBy}
                direction={sortOrder}
                onSort={changeSort}
              />
              <th>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={10}>
                  <div className="enquiry-list-loading">Loading enquiries...</div>
                </td>
              </tr>
            )}
            {!loading && rows.length === 0 && (
              <tr>
                <td colSpan={10}>
                  <div className="enquiry-empty-inline">
                    <Filter size={18} /> No enquiries match the current filters.
                  </div>
                </td>
              </tr>
            )}
            {!loading &&
              rows.map((row) => (
                <tr key={row._id || row.id}>
                  <td>
                    <button
                      type="button"
                      className="enquiry-customer-link"
                      onClick={() => navigate(`/enquiries/${row._id || row.id}`)}
                    >
                      <strong>{row.fullName || 'Not provided'}</strong>
                    </button>
                  </td>
                  <td>
                    <span className="enquiry-table-secondary">{row.company || 'Not provided'}</span>
                  </td>
                  <td>
                    <div className="enquiry-contact-cell">
                      {row.email && <a href={`mailto:${row.email}`}>{row.email}</a>}
                      {row.phone && <a href={`tel:${row.phone}`}>{row.phone}</a>}
                      {!row.email && !row.phone && <span>Not provided</span>}
                    </div>
                  </td>
                  <td>
                    <span className="enquiry-product-count">
                      {Array.isArray(row.selectedProducts) ? row.selectedProducts.length : 0}
                    </span>
                  </td>
                  <td>
                    <p className="enquiry-requirement-preview">
                      {row.requirement?.trim() || 'Not provided'}
                    </p>
                  </td>
                  <td>
                    <span className={`enquiry-status enquiry-status--${statusClass(row.status)}`}>
                      {row.status || 'New'}
                    </span>
                  </td>
                  <td>
                    <span className="enquiry-assignee">
                      <UserRound size={14} /> {getAssigneeName(row.assignedTo)}
                    </span>
                  </td>
                  <td>
                    <span className="enquiry-table-secondary">
                      {formatShortDate(row.followUpDate)}
                    </span>
                  </td>
                  <td>
                    <span className="enquiry-table-secondary">
                      {formatShortDate(row.createdAt)}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="enquiry-view-button"
                      onClick={() => navigate(`/enquiries/${row._id || row.id}`)}
                      aria-label={`View enquiry from ${row.fullName || 'customer'}`}
                    >
                      <Eye size={16} /> <span>View</span>
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>

        <div className="enquiries-card-list">
          {!loading && rows.length === 0 && (
            <div className="enquiry-empty-inline">No enquiries match the current filters.</div>
          )}
          {rows.map((row) => (
            <article className="enquiry-mobile-card" key={`mobile-${row._id || row.id}`}>
              <button type="button" onClick={() => navigate(`/enquiries/${row._id || row.id}`)}>
                <div className="enquiry-mobile-card__top">
                  <div>
                    <strong>{row.fullName || 'Not provided'}</strong>
                    <span>{row.company || 'Company not provided'}</span>
                  </div>
                  <span className={`enquiry-status enquiry-status--${statusClass(row.status)}`}>
                    {row.status || 'New'}
                  </span>
                </div>
                <dl>
                  <div>
                    <dt>Products</dt>
                    <dd>{Array.isArray(row.selectedProducts) ? row.selectedProducts.length : 0}</dd>
                  </div>
                  <div>
                    <dt>Submitted</dt>
                    <dd>{formatShortDate(row.createdAt)}</dd>
                  </div>
                  <div>
                    <dt>Assigned</dt>
                    <dd>{getAssigneeName(row.assignedTo)}</dd>
                  </div>
                </dl>
                <p>{row.requirement?.trim() || 'No requirement provided.'}</p>
              </button>
            </article>
          ))}
        </div>
      </section>

      <footer className="enquiry-pagination">
        <span>
          Page {pagination.page} of {pagination.pages} · {pagination.total} results
        </span>
        <div>
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((current) => current - 1)}
          >
            Previous
          </button>
          <button
            type="button"
            disabled={page >= pagination.pages}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </button>
        </div>
      </footer>
    </main>
  );
}

function SortHeader({
  label,
  sortKey,
  current,
  direction,
  onSort,
}: {
  label: string;
  sortKey: string;
  current: string;
  direction: 'asc' | 'desc';
  onSort: (key: string) => void;
}) {
  return (
    <th>
      <button type="button" onClick={() => onSort(sortKey)}>
        {label}
        {current === sortKey ? (direction === 'asc' ? ' ▲' : ' ▼') : ''}
      </button>
    </th>
  );
}

function getUserId(value: EnquiryUserRef | string | null | undefined) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value._id || value.id || '';
}

function getAssigneeName(value: EnquiryRecord['assignedTo']) {
  if (!value) return 'Unassigned';
  if (typeof value === 'string') return value;
  return value.name || value.email || 'Unassigned';
}

function formatShortDate(value?: string | null) {
  if (!value) return 'Not set';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not set';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function statusClass(status?: string) {
  const normalized = (status || 'new').toLowerCase();
  if (normalized === 'converted' || normalized === 'closed') return 'green';
  if (normalized === 'rejected') return 'red';
  if (normalized === 'quotation sent' || normalized === 'quotation in progress') return 'amber';
  return 'blue';
}
