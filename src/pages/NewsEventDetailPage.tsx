import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  ExternalLink,
  Globe2,
  Image as ImageIcon,
  MapPin,
  Pencil,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { deleteAdminNewsEvent, getAdminNewsEvent } from '../lib/adminNewsEventsApi';
import { resolveAdminAssetUrl } from '../lib/assetUrl';
import { useToast } from '../providers/ToastProvider';
import '../styles/event-cms.css';

function formatDate(value?: string, withTime = false) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return withTime
    ? date.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })
    : date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

function sanitizeEventHtml(html: string) {
  if (!html || typeof DOMParser === 'undefined') return '';
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script,style,iframe,object,embed,form,input,button,link,meta').forEach((node) => node.remove());
  doc.body.querySelectorAll('*').forEach((node) => {
    Array.from(node.attributes).forEach((attribute) => {
      if (!['href', 'title', 'target', 'rel'].includes(attribute.name)) node.removeAttribute(attribute.name);
      if (attribute.name === 'href' && !/^https?:\/\//i.test(attribute.value) && !attribute.value.startsWith('/') && !attribute.value.startsWith('#')) {
        node.removeAttribute(attribute.name);
      }
    });
    if (node.tagName === 'A') {
      node.setAttribute('target', '_blank');
      node.setAttribute('rel', 'noopener noreferrer');
    }
  });
  return doc.body.innerHTML;
}

function safeExternalUrl(value?: string) {
  return value && /^https?:\/\//i.test(value) ? value : '';
}

export default function NewsEventDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [item, setItem] = React.useState<any | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [preview, setPreview] = React.useState<{ src: string; alt: string } | null>(null);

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

  if (loading) return <div className="event-cms"><div className="event-detail-skeleton" /></div>;
  if (!item) {
    return (
      <div className="event-cms">
        <div className="event-empty"><CalendarDays /><h2>Event not found</h2><p>The event may have been deleted or is unavailable.</p></div>
      </div>
    );
  }

  const event = item.event || {};
  const seo = item.seo || {};
  const gallery = [...(item.gallery || [])].sort((a: any, b: any) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const videos = [...(item.videos || [])].sort((a: any, b: any) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const website = safeExternalUrl(event.eventWebsite);
  const registration = safeExternalUrl(event.registrationUrl);

  return (
    <div className="event-cms event-detail">
      <header className="event-page-header event-detail-header">
        <div>
          <nav className="event-breadcrumb"><span>Admin</span><b>/</b><button type="button" onClick={() => navigate('/events')}>Events & Exhibitions</button><b>/</b><span>{item.title}</span></nav>
          <div className="event-detail-heading">
            <h1>{item.title}</h1>
            <div className="event-detail-badges">
              <span className={`event-status event-status-${item.status || 'draft'}`}>{item.status || 'draft'}</span>
              {item.featured && <span className="event-featured">Featured</span>}
              <span className="event-slug">/{item.slug}</span>
            </div>
          </div>
        </div>
        <div className="event-detail-actions">
          <button type="button" className="event-button event-button-secondary" onClick={() => navigate('/events')}><ArrowLeft /> Back</button>
          <button type="button" className="event-button event-button-primary" onClick={() => navigate(`/events/${id}/edit`)}><Pencil /> Edit</button>
          <button type="button" className="event-button event-button-danger" onClick={() => setDeleteOpen(true)}><Trash2 /> Delete</button>
        </div>
      </header>

      <section className="event-detail-grid">
        <article className="event-section event-overview">
          <div className="event-section-heading"><div><span>Section A</span><h2>Event overview</h2></div></div>
          <dl className="event-definition-grid">
            <div><dt>Title</dt><dd>{item.title}</dd></div>
            <div><dt>Slug</dt><dd className="event-mono">/{item.slug}</dd></div>
            <div><dt>Type</dt><dd>{item.type || 'Event'}</dd></div>
            <div><dt>Publication status</dt><dd>{item.status || 'draft'}</dd></div>
            <div><dt>Featured</dt><dd>{item.featured ? 'Yes' : 'No'}</dd></div>
            <div><dt>Published date</dt><dd>{formatDate(item.publishedAt, true) || 'Not published'}</dd></div>
            <div><dt>Created</dt><dd>{formatDate(item.createdAt, true) || '-'}</dd></div>
            <div><dt>Last updated</dt><dd>{formatDate(item.updatedAt, true) || '-'}</dd></div>
            <div className="event-definition-wide"><dt>Excerpt</dt><dd>{item.excerpt || '-'}</dd></div>
          </dl>
        </article>

        <article className="event-section event-information">
          <div className="event-section-heading"><div><span>Section B</span><h2>Event information</h2></div></div>
          <div className="event-info-grid">
            <div><CalendarDays /><span>Starts</span><strong>{formatDate(event.startDate, true) || 'Not set'}</strong></div>
            <div><CalendarDays /><span>Ends</span><strong>{formatDate(event.endDate, true) || 'Not set'}</strong></div>
            <div><MapPin /><span>City / Country</span><strong>{[event.city, event.country].filter(Boolean).join(', ') || 'Not set'}</strong></div>
            <div><Globe2 /><span>Venue</span><strong>{event.venue || event.location || 'Not set'}</strong></div>
            <div><ImageIcon /><span>Booth</span><strong>{event.booth || 'Not set'}</strong></div>
          </div>
          <div className="event-link-grid">
            {website && <a href={website} target="_blank" rel="noopener noreferrer"><Globe2 /><span>Event website<small>{website}</small></span><ExternalLink /></a>}
            {registration && <a href={registration} target="_blank" rel="noopener noreferrer"><CalendarDays /><span>Registration<small>{registration}</small></span><ExternalLink /></a>}
            {!website && !registration && <p className="event-muted">No event or registration links have been added.</p>}
          </div>
        </article>

        <article className="event-section event-cover-section">
          <div className="event-section-heading"><div><span>Section C</span><h2>Cover photograph</h2></div></div>
          {item.coverImage ? (
            <button type="button" className="event-cover-preview" onClick={() => setPreview({ src: resolveAdminAssetUrl(item.coverImage), alt: item.coverAlt || item.title })}>
              <img src={resolveAdminAssetUrl(item.coverImage)} alt={item.coverAlt || item.title} />
              <span>Open large preview</span>
            </button>
          ) : <div className="event-cover-empty"><ImageIcon /><span>No cover image</span></div>}
          <dl className="event-media-meta">
            <div><dt>Alt text</dt><dd>{item.coverAlt || '-'}</dd></div>
            <div><dt>Image path</dt><dd>{item.coverImage || '-'}</dd></div>
          </dl>
        </article>

        <article className="event-section event-body-section">
          <div className="event-section-heading"><div><span>Section D</span><h2>Event content</h2></div></div>
          {item.body ? (
            <article className="event-rich-content" dangerouslySetInnerHTML={{ __html: sanitizeEventHtml(item.body) }} />
          ) : <p className="event-muted">No event content has been added.</p>}
        </article>

        <article className="event-section event-gallery-section">
          <div className="event-section-heading"><div><span>Section E</span><h2>Photo gallery <em>{gallery.length}</em></h2></div></div>
          {gallery.length ? (
            <div className="event-gallery-grid">
              {gallery.map((image: any, index: number) => (
                <article className="event-gallery-item" key={`${image.url}-${index}`}>
                  <button type="button" onClick={() => setPreview({ src: resolveAdminAssetUrl(image.url), alt: image.alt || `Gallery image ${index + 1}` })}>
                    <img src={resolveAdminAssetUrl(image.url)} alt={image.alt || `Gallery image ${index + 1}`} loading="lazy" />
                  </button>
                  <div>
                    <span>#{image.sortOrder ?? index + 1}</span>
                    {image.caption && <p>{image.caption}</p>}
                    {image.alt && <small>Alt: {image.alt}</small>}
                  </div>
                </article>
              ))}
            </div>
          ) : <div className="event-section-empty"><ImageIcon /><span>No gallery images</span></div>}
        </article>

        <article className="event-section event-videos-section">
          <div className="event-section-heading"><div><span>Section F</span><h2>Video gallery <em>{videos.length}</em></h2></div></div>
          {videos.length ? (
            <div className="event-video-grid">
              {videos.map((video: any, index: number) => (
                <article className="event-video-item" key={`${video.url}-${index}`}>
                  {/^https?:\/\//i.test(video.url) && /youtube|youtu\.be|vimeo/i.test(video.url) ? (
                    <iframe src={video.url.includes('youtube') ? video.url.replace('watch?v=', 'embed/') : video.url} title={video.title || video.caption || `Event video ${index + 1}`} allowFullScreen />
                  ) : (
                    <video controls preload="metadata" poster={video.poster ? resolveAdminAssetUrl(video.poster) : undefined}>
                      <source src={resolveAdminAssetUrl(video.url)} />
                      Your browser does not support video playback.
                    </video>
                  )}
                  <div><span>#{video.sortOrder ?? index + 1}</span>{video.caption && <p>{video.caption}</p>}{video.alt && <small>Alt: {video.alt}</small>}</div>
                </article>
              ))}
            </div>
          ) : <div className="event-section-empty"><Video /><span>No videos</span></div>}
        </article>

        <article className="event-section event-tags-section">
          <div className="event-section-heading"><div><span>Section G</span><h2>Tags</h2></div></div>
          {item.tags?.length ? <div className="event-tag-list">{item.tags.map((tag: string) => <span key={tag}>{tag}</span>)}</div> : <p className="event-muted">No tags</p>}
        </article>

        <article className="event-section event-seo-section">
          <div className="event-section-heading"><div><span>Section H</span><h2>SEO metadata</h2></div></div>
          <dl>
            <div><dt>Meta title</dt><dd>{seo.metaTitle || '-'}</dd></div>
            <div><dt>Meta description</dt><dd>{seo.metaDescription || '-'}</dd></div>
            <div><dt>Keywords</dt><dd>{seo.keywords?.length ? <div className="event-tag-list">{seo.keywords.map((keyword: string) => <span key={keyword}>{keyword}</span>)}</div> : '-'}</dd></div>
          </dl>
        </article>
      </section>

      {preview && (
        <div className="event-modal-backdrop" role="dialog" aria-modal="true" onMouseDown={(event) => { if (event.target === event.currentTarget) setPreview(null); }}>
          <div className="event-modal event-image-modal">
            <button type="button" className="event-modal-close" onClick={() => setPreview(null)} aria-label="Close preview"><X /></button>
            <img src={preview.src} alt={preview.alt} />
          </div>
        </div>
      )}

      {deleteOpen && (
        <div className="event-modal-backdrop" role="dialog" aria-modal="true">
          <div className="event-modal event-confirm-modal">
            <div className="event-modal-icon event-modal-icon-danger"><Trash2 /></div>
            <h2>Delete “{item.title}”?</h2>
            <p>This action cannot be undone.</p>
            <div className="event-modal-actions">
              <button type="button" className="event-button event-button-secondary" onClick={() => setDeleteOpen(false)}>Cancel</button>
              <button type="button" className="event-button event-button-danger" disabled={deleting} onClick={() => void remove()}>{deleting ? 'Deleting...' : 'Delete event'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
