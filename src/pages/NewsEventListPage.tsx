import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  Eye,
  Image as ImageIcon,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Video,
} from 'lucide-react';
import {
  deleteAdminNewsEvent,
  getAdminEventStats,
  listAdminNewsEvents,
} from '../lib/adminNewsEventsApi';
import { resolveAdminAssetUrl } from '../lib/assetUrl';
import { useToast } from '../providers/ToastProvider';
import '../styles/event-cms.css';

type EventRow = {
  _id?: string;
  id?: string;
  type?: string;
  title: string;
  slug: string;
  excerpt?: string;
  coverImage?: string;
  coverAlt?: string;
  status?: 'draft' | 'published' | 'archived';
  featured?: boolean;
  publishedAt?: string;
  event?: {
    startDate?: string;
    endDate?: string;
    location?: string;
    city?: string;
    country?: string;
    venue?: string;
    booth?: string;
  };
  gallery?: unknown[];
  videos?: unknown[];
};

function formatDate(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function dateRange(event: EventRow['event']) {
  const start = formatDate(event?.startDate);
  const end = formatDate(event?.endDate);
  if (start && end) return start === end ? start : `${start} - ${end}`;
  return start || end || 'Date to be announced';
}

export default function NewsEventListPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [rows, setRows] = React.useState<EventRow[]>([]);
  const [stats, setStats] = React.useState({ total: 0, published: 0, draft: 0, upcoming: 0 });
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [query, setQuery] = React.useState('');
  const [status, setStatus] = React.useState('all');
  const [featured, setFeatured] = React.useState('all');
  const [sort, setSort] = React.useState('startDate:desc');
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [deleteId, setDeleteId] = React.useState<string | null>(null);
  const [deleteTitle, setDeleteTitle] = React.useState('');
  const [deleting, setDeleting] = React.useState(false);

  const refresh = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [response, eventStats] = await Promise.all([
        listAdminNewsEvents({
          type: 'Event',
          search: query.trim() || undefined,
          status: status === 'all' ? undefined : status,
          featured: featured === 'all' ? undefined : featured,
          sort,
          page,
          limit: 12,
        }),
        getAdminEventStats(),
      ]);
      setRows((response.items || []).filter((item: EventRow) => item.type === 'Event'));
      setTotalPages(response.meta?.totalPages || 1);
      setStats(eventStats || { total: 0, published: 0, draft: 0, upcoming: 0 });
    } catch {
      setError('Unable to load events.');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [featured, page, query, sort, status]);

  React.useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), query ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [refresh, query]);

  const confirmDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await deleteAdminNewsEvent(deleteId);
      toast.push('Event deleted.', 'success');
      setDeleteId(null);
      await refresh();
    } catch {
      toast.push('Unable to delete event.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="event-cms event-list">
      <header className="event-page-header">
        <div>
          <nav className="event-breadcrumb"><span>Admin</span><b>/</b><span>Events & Exhibitions</span></nav>
          <div className="event-header-title">
            <div className="event-header-icon"><CalendarDays /></div>
            <div>
              <h1>Events & Exhibitions</h1>
              <p>Manage event programs, exhibition records, media galleries and public listings.</p>
            </div>
          </div>
        </div>
        <button className="event-button event-button-primary" type="button" onClick={() => navigate('/events/create')}>
          <Plus /> New Event
        </button>
      </header>

      <section className="event-stat-grid" aria-label="Event statistics">
        <div><span>Total events</span><strong>{stats.total}</strong></div>
        <div><span>Published</span><strong>{stats.published}</strong></div>
        <div><span>Drafts</span><strong>{stats.draft}</strong></div>
        <div><span>Featured</span><strong>{rows.filter((row) => row.featured).length}</strong></div>
      </section>

      <div className="event-toolbar">
        <label className="event-search">
          <Search />
          <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search title, slug, city or venue..." />
        </label>
        <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} aria-label="Status">
          <option value="all">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
        <select value={featured} onChange={(event) => { setFeatured(event.target.value); setPage(1); }} aria-label="Featured">
          <option value="all">All events</option>
          <option value="true">Featured</option>
          <option value="false">Not featured</option>
        </select>
        <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort">
          <option value="startDate:desc">Event date: newest</option>
          <option value="startDate:asc">Event date: oldest</option>
          <option value="publishedAt:desc">Publication date</option>
          <option value="createdAt:desc">Newest created</option>
        </select>
        <button className="event-button event-button-secondary" type="button" onClick={() => void refresh()}>
          <RefreshCw className={loading ? 'event-spinning' : ''} /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="event-card-grid">{Array.from({ length: 8 }).map((_, index) => <div className="event-card-skeleton" key={index} />)}</div>
      ) : error ? (
        <div className="event-empty"><CalendarDays /><h2>Unable to load events</h2><p>{error}</p></div>
      ) : rows.length === 0 ? (
        <div className="event-empty"><CalendarDays /><h2>No events found</h2><p>Create an event or adjust the search and filters.</p></div>
      ) : (
        <div className="event-card-grid">
          {rows.map((row) => {
            const id = String(row._id || row.id);
            return (
              <article className="event-card" key={id}>
                <button className="event-card-media" type="button" onClick={() => navigate(`/events/${id}`)}>
                  {row.coverImage ? (
                    <img src={resolveAdminAssetUrl(row.coverImage)} alt={row.coverAlt || row.title} loading="lazy" />
                  ) : (
                    <div className="event-media-placeholder"><CalendarDays /><span>Event photograph</span></div>
                  )}
                  <div className="event-card-badges">
                    <span className={`event-status event-status-${row.status || 'draft'}`}>{row.status || 'draft'}</span>
                    {row.featured && <span className="event-featured">Featured</span>}
                  </div>
                </button>
                <div className="event-card-body">
                  <p className="event-date"><CalendarDays /> {dateRange(row.event)}</p>
                  <h2>{row.title}</h2>
                  <p className="event-excerpt">{row.excerpt || 'No event description provided.'}</p>
                  <div className="event-location">
                    <MapPin />
                    <span>{[row.event?.venue, row.event?.city, row.event?.country].filter(Boolean).join(', ') || row.event?.location || 'Location to be announced'}</span>
                  </div>
                  {row.event?.booth && <p className="event-booth">Booth {row.event.booth}</p>}
                  <div className="event-media-counts">
                    <span><ImageIcon /> {row.gallery?.length || 0} images</span>
                    <span><Video /> {row.videos?.length || 0} videos</span>
                  </div>
                  <div className="event-card-actions">
                    <button type="button" onClick={() => navigate(`/events/${id}`)}><Eye /> View</button>
                    <button type="button" onClick={() => navigate(`/events/${id}/edit`)}><Pencil /> Edit</button>
                    <button type="button" className="event-danger-action" onClick={() => { setDeleteId(id); setDeleteTitle(row.title); }}><Trash2 /> Delete</button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="event-pagination">
          <button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>Next</button>
        </div>
      )}

      {deleteId && (
        <div className="event-modal-backdrop" role="dialog" aria-modal="true">
          <div className="event-modal event-confirm-modal">
            <div className="event-modal-icon event-modal-icon-danger"><Trash2 /></div>
            <h2>Delete “{deleteTitle}”?</h2>
            <p>This removes the event and its gallery references. This action cannot be undone.</p>
            <div className="event-modal-actions">
              <button type="button" className="event-button event-button-secondary" onClick={() => setDeleteId(null)}>Cancel</button>
              <button type="button" className="event-button event-button-danger" disabled={deleting} onClick={() => void confirmDelete()}>
                {deleting ? 'Deleting...' : 'Delete event'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
