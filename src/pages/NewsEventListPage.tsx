import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarDays, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import PageContainer from '../components/PageContainer';
import Toolbar from '../components/Toolbar';
import SearchBar from '../components/SearchBar';
import Select from '../components/Select';
import Button from '../components/Button';
import StatusBadge from '../components/StatusBadge';
import ResourceTable, { type ResourceTableColumn } from '../components/ResourceTable';
import ActionMenu from '../components/ActionMenu';
import ConfirmationDialog from '../components/ConfirmationDialog';
import { useToast } from '../providers/ToastProvider';
import {
  deleteAdminNewsEvent,
  getAdminEventStats,
  listAdminNewsEvents,
} from '../lib/adminNewsEventsApi';
import { resolveAdminAssetUrl } from '../lib/assetUrl';

type EventRow = {
  _id?: string;
  id?: string;
  type?: string;
  title: string;
  slug: string;
  coverImage?: string;
  coverAlt?: string;
  status?: string;
  featured?: boolean;
  createdAt?: string;
  event?: {
    startDate?: string;
    endDate?: string;
    location?: string;
    city?: string;
    country?: string;
  };
  gallery?: unknown[];
  videos?: unknown[];
};

const formatDate = (value?: string) => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '-'
    : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

export default function NewsEventListPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [rows, setRows] = React.useState<EventRow[]>([]);
  const [stats, setStats] = React.useState({ total: 0, published: 0, draft: 0, upcoming: 0 });
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState('');
  const [status, setStatus] = React.useState('all');
  const [featured, setFeatured] = React.useState('all');
  const [year, setYear] = React.useState('all');
  const [sort, setSort] = React.useState('createdAt:desc');
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [deleteId, setDeleteId] = React.useState<string | null>(null);
  const [deleteTitle, setDeleteTitle] = React.useState('');

  const refresh = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [response, eventStats] = await Promise.all([
        listAdminNewsEvents({
          type: 'Event',
          search: query.trim() || undefined,
          status: status === 'all' ? undefined : status,
          featured: featured === 'all' ? undefined : featured,
          year: year === 'all' ? undefined : year,
          sort,
          page,
          limit: 10,
        }),
        getAdminEventStats(),
      ]);
      setRows((response.items || []).filter((item: EventRow) => item.type === 'Event'));
      setTotalPages(response.meta?.totalPages || response.meta?.pages || 1);
      setStats(eventStats || { total: 0, published: 0, draft: 0, upcoming: 0 });
    } catch (err) {
      setError('Unable to load events. Retry the operation.');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [featured, page, query, sort, status, year]);

  React.useEffect(() => {
    void refresh();
  }, [refresh]);

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteAdminNewsEvent(deleteId);
      toast.push('Event deleted.', 'success');
      setDeleteId(null);
      await refresh();
    } catch {
      toast.push('Unable to delete event.', 'error');
    }
  };

  const columns: ResourceTableColumn<EventRow>[] = [
    {
      key: 'coverImage',
      header: 'Cover',
      render: (row) => (
        row.coverImage ? (
          <img
            src={resolveAdminAssetUrl(row.coverImage)}
            alt={row.coverAlt || row.title}
            className="h-14 w-24 object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-14 w-24 items-center justify-center bg-surface-subtle text-muted-foreground">
            <CalendarDays className="h-5 w-5" />
          </div>
        )
      ),
    },
    {
      key: 'title',
      header: 'Event',
      render: (row) => (
        <div>
          <Link to={`/events/${row._id || row.id}`} className="font-semibold text-charcoal hover:text-primary">
            {row.title}
          </Link>
          <p className="text-xs text-muted-foreground">{row.slug}</p>
        </div>
      ),
    },
    {
      key: 'location',
      header: 'Location',
      render: (row) => (
        <span>{[row.event?.city, row.event?.country].filter(Boolean).join(', ') || row.event?.location || '-'}</span>
      ),
    },
    { key: 'startDate', header: 'Start', render: (row) => formatDate(row.event?.startDate) },
    { key: 'endDate', header: 'End', render: (row) => formatDate(row.event?.endDate) },
    { key: 'gallery', header: 'Gallery', render: (row) => String(row.gallery?.length || 0) },
    { key: 'videos', header: 'Videos', render: (row) => String(row.videos?.length || 0) },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <StatusBadge tone={row.status === 'published' ? 'green' : 'amber'}>
          {String(row.status || 'draft').toUpperCase()}
        </StatusBadge>
      ),
    },
    {
      key: 'featured',
      header: 'Featured',
      render: (row) => <StatusBadge tone={row.featured ? 'blue' : 'neutral'}>{row.featured ? 'YES' : 'NO'}</StatusBadge>,
    },
  ];

  const years = ['all', ...Array.from({ length: 6 }, (_, index) => String(new Date().getFullYear() - index + 1))];

  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="Events & Exhibitions"
        description="Manage company events, exhibitions, galleries, videos and event information displayed on the public website."
        breadcrumbs={[{ to: '/dashboard', label: 'Admin' }, { to: '/events', label: 'Events & Exhibitions' }]}
        action={
          <Button type="button" onClick={() => navigate('/events/create')}>
            <Plus />
            New Event
          </Button>
        }
        meta={
          <>
            <StatusBadge tone="blue">{stats.total} total</StatusBadge>
            <StatusBadge tone="green">{stats.published} published</StatusBadge>
            <StatusBadge tone="amber">{stats.draft} draft</StatusBadge>
          </>
        }
      />
      <PageContainer>
        <Toolbar className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(220px,1fr)_150px_150px_140px_180px_auto]">
          <SearchBar value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search title, slug or location..." />
          <Select aria-label="Publication status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} options={[{ label: 'All statuses', value: 'all' }, { label: 'Published', value: 'published' }, { label: 'Draft', value: 'draft' }]} />
          <Select aria-label="Featured" value={featured} onChange={(event) => { setFeatured(event.target.value); setPage(1); }} options={[{ label: 'All featured', value: 'all' }, { label: 'Featured', value: 'true' }, { label: 'Not featured', value: 'false' }]} />
          <Select aria-label="Event year" value={year} onChange={(event) => { setYear(event.target.value); setPage(1); }} options={years.map((item) => ({ label: item === 'all' ? 'All years' : item, value: item }))} />
          <Select aria-label="Sort" value={sort} onChange={(event) => setSort(event.target.value)} options={[{ label: 'Newest created', value: 'createdAt:desc' }, { label: 'Oldest created', value: 'createdAt:asc' }, { label: 'Start date', value: 'startDate:desc' }]} />
          <Button type="button" variant="outline" onClick={() => void refresh()}><RefreshCw />Refresh</Button>
        </Toolbar>
        <div className="mt-6">
          <ResourceTable
            rows={rows}
            columns={columns}
            loading={loading}
            error={error}
            pageSize={10}
            onView={(row) => navigate(`/events/${row._id || row.id}`)}
            onEdit={(row) => navigate(`/events/${row._id || row.id}/edit`)}
            onDelete={(ids) => {
              const row = rows.find((item) => String(item._id || item.id) === ids[0]);
              setDeleteId(ids[0]);
              setDeleteTitle(row?.title || 'this event');
            }}
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
            renderRowActions={(row) => (
              <ActionMenu
                items={[
                  { label: 'View Details', icon: <CalendarDays className="h-4 w-4" />, onSelect: () => navigate(`/events/${row._id || row.id}`) },
                  { label: 'Edit Event', icon: <Pencil className="h-4 w-4" />, onSelect: () => navigate(`/events/${row._id || row.id}/edit`) },
                  { label: 'Delete Event', danger: true, icon: <Trash2 className="h-4 w-4" />, onSelect: () => { setDeleteId(String(row._id || row.id)); setDeleteTitle(row.title); } },
                ]}
              />
            )}
          />
        </div>
      </PageContainer>
      <ConfirmationDialog
        open={Boolean(deleteId)}
        title="Delete event?"
        description={`“${deleteTitle}” will be removed from the admin and public website. This action cannot be undone.`}
        confirmLabel="Delete Event"
        danger
        onClose={() => setDeleteId(null)}
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
}
