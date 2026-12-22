import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, ExternalLink, Pencil, Trash2 } from 'lucide-react';
import PageContainer from '../components/PageContainer';
import PageHeader from '../components/PageHeader';
import DashboardCard from '../components/DashboardCard';
import Button from '../components/Button';
import StatusBadge from '../components/StatusBadge';
import ConfirmationDialog from '../components/ConfirmationDialog';
import LoadingSkeleton from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';
import { deleteAdminNewsEvent, getAdminNewsEvent } from '../lib/adminNewsEventsApi';
import { resolveAdminAssetUrl } from '../lib/assetUrl';
import { useToast } from '../providers/ToastProvider';

const formatDate = (value?: string) => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString();
};

export default function NewsEventDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [item, setItem] = React.useState<any | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [deleting, setDeleting] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);

  React.useEffect(() => {
    if (!id) return;
    setLoading(true);
    getAdminNewsEvent(id)
      .then(setItem)
      .catch(() => setItem(null))
      .finally(() => setLoading(false));
  }, [id]);

  const remove = async () => {
    if (!id) return;
    setDeleting(true);
    try {
      await deleteAdminNewsEvent(id);
      toast.push('Event deleted.', 'success');
      navigate('/events');
    } catch {
      toast.push('Unable to delete event.', 'error');
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <PageContainer>
        <LoadingSkeleton className="h-40 w-full" />
      </PageContainer>
    );
  }
  if (!item) {
    return (
      <PageContainer>
        <EmptyState title="Event not found" description="The event may have been deleted or is unavailable." />
      </PageContainer>
    );
  }

  const event = item.event || {};
  const seo = item.seo || {};

  return (
    <>
      <PageHeader
        eyebrow="Event"
        title={item.title}
        description={item.excerpt || 'Event & exhibition record'}
        breadcrumbs={[{ to: '/dashboard', label: 'Admin' }, { to: '/events', label: 'Events' }, { to: `/events/${id}`, label: item.title }]}
        action={
          <>
            <Button variant="outline" onClick={() => navigate('/events')}><ArrowLeft />Back</Button>
            <Button variant="outline" onClick={() => navigate(`/events/${id}/edit`)}><Pencil />Edit Event</Button>
            <Button variant="danger" onClick={() => setDeleteOpen(true)}><Trash2 />Delete</Button>
          </>
        }
        meta={
          <>
            <StatusBadge tone={item.status === 'published' ? 'green' : 'amber'}>{String(item.status || 'draft').toUpperCase()}</StatusBadge>
            {item.featured && <StatusBadge tone="blue">FEATURED</StatusBadge>}
          </>
        }
      />
      <PageContainer className="space-y-6">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <DashboardCard title="Basic Information" className="xl:col-span-2">
            <dl className="grid gap-4 sm:grid-cols-2">
              {[
                ['Event ID', item._id || item.id],
                ['Content Type', item.type],
                ['Title', item.title],
                ['Slug', item.slug],
                ['Excerpt', item.excerpt || '-'],
                ['Cover Alt Text', item.coverAlt || '-'],
                ['Publication Status', item.status],
                ['Featured', item.featured ? 'Yes' : 'No'],
                ['Published At', formatDate(item.publishedAt)],
                ['Created At', formatDate(item.createdAt)],
                ['Updated At', formatDate(item.updatedAt)],
              ].map(([label, value]) => (
                <div key={label} className="border-b border-divider pb-3">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</dt>
                  <dd className="mt-1 break-words text-sm text-charcoal">{String(value ?? '-')}</dd>
                </div>
              ))}
            </dl>
            {item.coverImage && (
              <img src={resolveAdminAssetUrl(item.coverImage)} alt={item.coverAlt || item.title} className="mt-6 max-h-[420px] w-full rounded-3xl object-cover" />
            )}
            <div className="mt-6">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Full Body Content</p>
              <article className="prose max-w-none" dangerouslySetInnerHTML={{ __html: item.body || '' }} />
            </div>
          </DashboardCard>

          <DashboardCard title="Event Information">
            <dl className="grid gap-4">
              {[
                ['Start Date', formatDate(event.startDate)],
                ['End Date', formatDate(event.endDate)],
                ['Location', event.location],
                ['City', event.city],
                ['Country', event.country],
                ['Venue', event.venue],
                ['Booth Number', event.booth],
                ['Event Website', event.eventWebsite],
                ['Registration URL', event.registrationUrl],
              ].map(([label, value]) => (
                <div key={label} className="border-b border-divider pb-3">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</dt>
                  {label.endsWith('URL') || label === 'Event Website' ? (
                    value ? <a href={String(value)} target="_blank" rel="noopener noreferrer" className="mt-1 flex items-center gap-1 text-sm text-primary hover:underline">{String(value)}<ExternalLink className="h-3 w-3" /></a> : <dd className="mt-1 text-sm">-</dd>
                  ) : <dd className="mt-1 text-sm text-charcoal">{String(value ?? '-')}</dd>}
                </div>
              ))}
            </dl>
          </DashboardCard>
        </div>

        <DashboardCard title={`Gallery (${item.gallery?.length || 0} images)`}>
          {item.gallery?.length ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[...item.gallery].sort((a: any, b: any) => (a.sortOrder || 0) - (b.sortOrder || 0)).map((image: any, index: number) => (
                <a key={`${image.url}-${index}`} href={resolveAdminAssetUrl(image.url)} target="_blank" rel="noopener noreferrer" className="group overflow-hidden rounded-3xl border border-border bg-surface-subtle p-2">
                  <img src={resolveAdminAssetUrl(image.url)} alt={image.alt || `Gallery image ${index + 1}`} className="aspect-video w-full rounded-2xl object-cover" />
                  <p className="mt-2 text-xs font-semibold text-primary">Order {image.sortOrder ?? index + 1}</p>
                  <p className="mt-1 break-all text-xs text-muted-foreground">{image.url}</p>
                  {image.alt && <p className="mt-1 text-xs"><strong>Alt:</strong> {image.alt}</p>}
                  {image.caption && <p className="mt-1 text-sm">{image.caption}</p>}
                </a>
              ))}
            </div>
          ) : <EmptyState title="No gallery images" description="Gallery items added to this event will appear here." />}
        </DashboardCard>

        <DashboardCard title={`Videos (${item.videos?.length || 0})`}>
          {item.videos?.length ? (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {[...item.videos].sort((a: any, b: any) => (a.sortOrder || 0) - (b.sortOrder || 0)).map((video: any, index: number) => (
                <div key={`${video.url}-${index}`} className="overflow-hidden rounded-3xl border border-border p-3">
                  {/^https?:\/\//i.test(video.url) && /youtube|vimeo/i.test(video.url) ? (
                    <iframe className="aspect-video w-full" src={video.url} title={video.title || video.caption || `Event video ${index + 1}`} allowFullScreen />
                  ) : (
                    <video className="aspect-video w-full bg-black" controls src={resolveAdminAssetUrl(video.url)} poster={video.poster ? resolveAdminAssetUrl(video.poster) : undefined} />
                  )}
                  <p className="mt-2 text-xs font-semibold text-primary">Order {video.sortOrder ?? index + 1}</p>
                  <p className="mt-1 break-all text-xs text-muted-foreground">{video.url}</p>
                  {video.alt && <p className="mt-1 text-xs"><strong>Alt:</strong> {video.alt}</p>}
                  {video.caption && <p className="mt-1 text-sm">{video.caption}</p>}
                </div>
              ))}
            </div>
          ) : <EmptyState title="No videos" description="Uploaded or external videos will appear here." />}
        </DashboardCard>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <DashboardCard title="Tags">
            {item.tags?.length ? <div className="flex flex-wrap gap-2">{item.tags.map((tag: string) => <StatusBadge key={tag} tone="neutral">{tag}</StatusBadge>)}</div> : <p className="text-sm text-muted-foreground">No tags</p>}
          </DashboardCard>
          <DashboardCard title="SEO Information">
            <dl className="grid gap-3">
              <div><dt className="text-xs font-semibold uppercase text-muted-foreground">Meta Title</dt><dd className="mt-1 text-sm">{seo.metaTitle || '-'}</dd></div>
              <div><dt className="text-xs font-semibold uppercase text-muted-foreground">Meta Description</dt><dd className="mt-1 text-sm">{seo.metaDescription || '-'}</dd></div>
              <div><dt className="text-xs font-semibold uppercase text-muted-foreground">Keywords</dt><dd className="mt-1 text-sm">{seo.keywords?.length ? seo.keywords.join(', ') : '-'}</dd></div>
            </dl>
          </DashboardCard>
        </div>
      </PageContainer>
      <ConfirmationDialog open={deleteOpen} title="Delete event?" description={`Delete “${item.title}”? This action cannot be undone.`} confirmLabel={deleting ? 'Deleting...' : 'Delete Event'} danger onClose={() => setDeleteOpen(false)} onConfirm={() => void remove()} />
    </>
  );
}
