import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bold,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Minus,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  createAdminNewsEvent,
  getAdminNewsEvent,
  listAdminNewsEvents,
  publishAdminNewsEvent,
  unpublishAdminNewsEvent,
  updateAdminNewsEvent,
  type AdminNewsEventPayload,
} from '../lib/adminNewsEventsApi';
import { resolveAdminAssetUrl } from '../lib/assetUrl';
import { uploadService } from '../services/uploadService';
import { useToast } from '../providers/ToastProvider';
import '../styles/event-cms.css';

type GalleryItem = { url: string; alt: string; caption: string; sortOrder: number };
type VideoItem = { url: string; alt: string; title: string; caption: string; poster: string; sortOrder: number; uploadProgress?: number };

function normalizeSlug(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function sanitizeEventHtml(html: string) {
  if (!html || typeof DOMParser === 'undefined') return '';
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script,style,iframe,object,embed,form,input,button,link,meta').forEach((node) => node.remove());
  doc.body.querySelectorAll('*').forEach((node) => {
    Array.from(node.attributes).forEach((attribute) => {
      if (!['href', 'title', 'target', 'rel'].includes(attribute.name)) node.removeAttribute(attribute.name);
      if (attribute.name === 'href' && !/^https?:\/\//i.test(attribute.value) && !attribute.value.startsWith('/') && !attribute.value.startsWith('#')) node.removeAttribute(attribute.name);
    });
  });
  return doc.body.innerHTML;
}

export default function NewsEventFormPage({ mode }: { mode: 'create' | 'edit' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const editorRef = React.useRef<HTMLDivElement>(null);
  const [loading, setLoading] = React.useState(mode === 'edit');
  const [saving, setSaving] = React.useState(false);
  const [title, setTitle] = React.useState('');
  const [slug, setSlug] = React.useState('');
  const [slugTouched, setSlugTouched] = React.useState(false);
  const [slugError, setSlugError] = React.useState('');
  const [excerpt, setExcerpt] = React.useState('');
  const [body, setBody] = React.useState('');
  const [status, setStatus] = React.useState<'draft' | 'published' | 'archived'>('draft');
  const [featured, setFeatured] = React.useState(false);
  const [publishedAt, setPublishedAt] = React.useState('');
  const [coverImage, setCoverImage] = React.useState('');
  const [coverAlt, setCoverAlt] = React.useState('');
  const [gallery, setGallery] = React.useState<GalleryItem[]>([]);
  const [videos, setVideos] = React.useState<VideoItem[]>([]);
  const [eventData, setEventData] = React.useState<Record<string, string>>({});
  const [tags, setTags] = React.useState<string[]>([]);
  const [tagInput, setTagInput] = React.useState('');
  const [seoTitle, setSeoTitle] = React.useState('');
  const [seoDescription, setSeoDescription] = React.useState('');
  const [seoKeywords, setSeoKeywords] = React.useState<string[]>([]);
  const [keywordInput, setKeywordInput] = React.useState('');

  React.useEffect(() => {
    if (mode !== 'edit' || !id) return;
    setLoading(true);
    getAdminNewsEvent(id)
      .then((item) => {
        setTitle(item.title || '');
        setSlug(item.slug || '');
        setSlugTouched(true);
        setExcerpt(item.excerpt || '');
        setBody(item.body || '');
        setStatus(item.status || 'draft');
        setFeatured(!!item.featured);
        setPublishedAt(item.publishedAt ? String(item.publishedAt).slice(0, 16) : '');
        setCoverImage(item.coverImage || '');
        setCoverAlt(item.coverAlt || '');
        setGallery((item.gallery || []).map((entry: any, index: number) => ({ url: entry.url || '', alt: entry.alt || '', caption: entry.caption || '', sortOrder: entry.sortOrder ?? index + 1 })));
        setVideos((item.videos || []).map((entry: any, index: number) => ({ url: entry.url || '', alt: entry.alt || '', title: entry.title || '', caption: entry.caption || '', poster: entry.poster || '', sortOrder: entry.sortOrder ?? index + 1 })));
        setEventData(Object.fromEntries(Object.entries(item.event || {}).map(([key, value]) => [
          key,
          value == null ? '' :
            (key === 'startDate' || key === 'endDate') && typeof value === 'string'
              ? value.slice(0, 16)
              : String(value),
        ])));
        setTags(item.tags || []);
        setSeoTitle(item.seo?.metaTitle || '');
        setSeoDescription(item.seo?.metaDescription || '');
        setSeoKeywords(item.seo?.keywords || []);
      })
      .catch(() => toast.push('Unable to load event.', 'error'))
      .finally(() => setLoading(false));
  }, [id, mode, toast]);

  React.useEffect(() => {
    if (!slugTouched) setSlug(normalizeSlug(title));
  }, [title, slugTouched]);

  React.useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== body) editorRef.current.innerHTML = body;
  }, [loading, body]);

  React.useEffect(() => {
    if (!slug) { setSlugError(''); return; }
    const timer = window.setTimeout(async () => {
      try {
        const response: any = await listAdminNewsEvents({ page: 1, limit: 1, slug, type: 'Event' });
        const row = response.items?.[0];
        const rowId = row?._id || row?.id;
        setSlugError(row && (mode === 'create' || String(rowId) !== String(id)) ? 'Slug is already in use' : '');
      } catch {
        setSlugError('');
      }
    }, 450);
    return () => window.clearTimeout(timer);
  }, [slug, id, mode]);

  const updateEventField = (key: string, value: string) =>
    setEventData((current) => ({ ...current, [key]: value }));

  const uploadCover = async (file?: File) => {
    if (!file) return;
    try {
      const uploaded = await uploadService.uploadImage(file, { resourceKey: `events/${normalizeSlug(slug || title || 'event')}/cover` });
      setCoverImage(uploaded.url);
      toast.push('Cover image uploaded.', 'success');
    } catch (error: any) {
      toast.push(error?.message || 'Cover upload failed.', 'error');
    }
  };

  const uploadGallery = async (files: FileList | null) => {
    if (!files?.length) return;
    try {
      const uploaded = await uploadService.uploadMultipart(Array.from(files), { resourceKey: `events/${normalizeSlug(slug || title || 'event')}/gallery` });
      setGallery((current) => [...current, ...uploaded.map((item, index) => ({ url: item.url, alt: '', caption: '', sortOrder: current.length + index + 1 }))]);
      toast.push('Gallery images uploaded.', 'success');
    } catch (error: any) {
      toast.push(error?.message || 'Gallery upload failed.', 'error');
    }
  };

  const updateGallery = (index: number, patch: Partial<GalleryItem>) =>
    setGallery((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item));

  const removeGallery = (index: number) =>
    setGallery((current) => current.filter((_, itemIndex) => itemIndex !== index).map((item, itemIndex) => ({ ...item, sortOrder: itemIndex + 1 })));

  const moveGallery = (index: number, direction: -1 | 1) => {
    setGallery((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next.map((item, itemIndex) => ({ ...item, sortOrder: itemIndex + 1 }));
    });
  };

  const updateVideo = (index: number, patch: Partial<VideoItem>) =>
    setVideos((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item));

  const uploadVideo = async (file: File, index: number) => {
    try {
      const uploaded = await uploadService.uploadVideo(file, {
        resourceKey: `events/${normalizeSlug(slug || title || 'event')}/videos`,
        onUploadProgress: (progress) => updateVideo(index, { uploadProgress: progress }),
      });
      updateVideo(index, { url: uploaded.url, uploadProgress: 100 });
      toast.push('Video uploaded.', 'success');
    } catch (error: any) {
      toast.push(error?.message || 'Video upload failed.', 'error');
    }
  };

  const removeVideo = (index: number) =>
    setVideos((current) => current.filter((_, itemIndex) => itemIndex !== index).map((item, itemIndex) => ({ ...item, sortOrder: itemIndex + 1 })));

  const moveVideo = (index: number, direction: -1 | 1) => {
    setVideos((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next.map((item, itemIndex) => ({ ...item, sortOrder: itemIndex + 1 }));
    });
  };

  const addTag = () => {
    const value = normalizeSlug(tagInput);
    if (value) setTags((current) => Array.from(new Set([...current, value])));
    setTagInput('');
  };

  const addKeyword = () => {
    const value = keywordInput.trim();
    if (value) setSeoKeywords((current) => Array.from(new Set([...current, value])));
    setKeywordInput('');
  };

  const formatCommand = (command: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    setBody(sanitizeEventHtml(editorRef.current?.innerHTML || ''));
  };

  const validate = () => {
    if (!title.trim()) { toast.push('Title is required.', 'error'); return false; }
    if (!slug.trim()) { toast.push('Slug is required.', 'error'); return false; }
    if (slugError) { toast.push(slugError, 'error'); return false; }
    if (eventData.startDate && eventData.endDate && new Date(eventData.endDate) < new Date(eventData.startDate)) {
      toast.push('End date cannot precede start date.', 'error');
      return false;
    }
    for (const [key, label] of [['eventWebsite', 'Event website'], ['registrationUrl', 'Registration URL']] as const) {
      if (eventData[key] && !/^https?:\/\//i.test(eventData[key])) { toast.push(`${label} must use http(s)://`, 'error'); return false; }
    }
    return true;
  };

  const save = async () => {
    if (!validate()) return;
    setSaving(true);
    const cleanedBody = sanitizeEventHtml(editorRef.current?.innerHTML || body);
    const payload: AdminNewsEventPayload & { gallery: GalleryItem[]; videos: VideoItem[] } = {
      type: 'Event',
      title: title.trim(),
      slug,
      excerpt,
      body: cleanedBody,
      coverImage,
      coverAlt,
      tags,
      featured,
      status,
      publishedAt: publishedAt || undefined,
      event: eventData,
      gallery,
      videos,
      seo: { metaTitle: seoTitle, metaDescription: seoDescription, keywords: seoKeywords },
    };
    try {
      const saved = mode === 'create'
        ? await createAdminNewsEvent(payload)
        : await updateAdminNewsEvent(id!, payload);
      toast.push(mode === 'create' ? 'Event created.' : 'Event saved.', 'success');
      navigate(`/events/${saved._id || saved.id}`);
    } catch (error: any) {
      toast.push(error?.message || 'Unable to save event.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const publish = async () => {
    if (!id) return;
    try {
      await publishAdminNewsEvent(id);
      setStatus('published');
      toast.push('Event published.', 'success');
    } catch {
      toast.push('Unable to publish event.', 'error');
    }
  };

  const unpublish = async () => {
    if (!id) return;
    try {
      await unpublishAdminNewsEvent(id);
      setStatus('draft');
      toast.push('Event moved to draft.', 'success');
    } catch {
      toast.push('Unable to update publication.', 'error');
    }
  };

  if (loading) return <div className="event-cms"><div className="event-detail-skeleton" /></div>;

  return (
    <div className="event-cms event-form">
      <header className="event-page-header event-form-header">
        <div>
          <nav className="event-breadcrumb"><button type="button" onClick={() => navigate('/events')}>Events & Exhibitions</button><b>/</b><span>{mode === 'create' ? 'New event' : 'Edit event'}</span></nav>
          <h1>{mode === 'create' ? 'Create new event' : 'Edit event'}</h1>
          <p>{mode === 'create' ? 'Add exhibition details, photographs, videos and SEO.' : 'Update event details and media.'}</p>
        </div>
        <div className="event-detail-actions">
          <button type="button" className="event-button event-button-secondary" onClick={() => navigate('/events')}><ArrowLeft /> Cancel</button>
          {mode === 'edit' && (status === 'published'
            ? <button type="button" className="event-button event-button-secondary" onClick={() => void unpublish()}>Unpublish</button>
            : <button type="button" className="event-button event-button-secondary" onClick={() => void publish()}>Publish</button>)}
          <button type="button" className="event-button event-button-primary" disabled={saving} onClick={() => void save()}>{saving ? 'Saving...' : mode === 'create' ? 'Create event' : 'Save changes'}</button>
        </div>
      </header>

      <div className="event-form-layout">
        <main>
          <section className="event-form-section">
            <div className="event-section-heading"><div><span>Section A</span><h2>Basic event details</h2></div></div>
            <div className="event-form-grid">
              <label className="event-field event-field-wide"><span>Title *</span><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Exhibition or event title" /></label>
              <label className="event-field event-field-wide"><span>Slug *</span><input value={slug} onChange={(event) => { setSlug(normalizeSlug(event.target.value)); setSlugTouched(true); }} placeholder="event-slug" />{slugError && <small className="event-field-error">{slugError}</small>}</label>
              <label className="event-field event-field-wide"><span>Excerpt</span><textarea value={excerpt} onChange={(event) => setExcerpt(event.target.value)} rows={3} maxLength={1000} /></label>
            </div>
          </section>

          <section className="event-form-section">
            <div className="event-section-heading"><div><span>Section B</span><h2>Event information</h2></div></div>
            <div className="event-form-grid">
              <label className="event-field"><span>Start date</span><input type="datetime-local" value={eventData.startDate || ''} onChange={(event) => updateEventField('startDate', event.target.value)} /></label>
              <label className="event-field"><span>End date</span><input type="datetime-local" value={eventData.endDate || ''} onChange={(event) => updateEventField('endDate', event.target.value)} /></label>
              {[
                ['location', 'Location'],
                ['city', 'City'],
                ['country', 'Country'],
                ['venue', 'Venue'],
                ['booth', 'Booth number'],
                ['eventWebsite', 'Event website'],
                ['registrationUrl', 'Registration URL'],
              ].map(([key, label]) => (
                <label className="event-field" key={key}><span>{label}</span><input type={key.includes('Url') || key === 'eventWebsite' ? 'url' : 'text'} value={eventData[key] || ''} onChange={(event) => updateEventField(key, event.target.value)} /></label>
              ))}
            </div>
          </section>

          <section className="event-form-section">
            <div className="event-section-heading"><div><span>Section C</span><h2>Cover photograph</h2></div></div>
            <div className="event-cover-manager">
              {coverImage ? (
                <div className="event-cover-preview-editor"><img src={resolveAdminAssetUrl(coverImage)} alt={coverAlt || title} /><button type="button" onClick={() => setCoverImage('')}><X /> Remove</button></div>
              ) : <label className="event-upload-drop"><Upload /><strong>Upload cover image</strong><span>JPEG, PNG, WebP or GIF</span><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => void uploadCover(event.target.files?.[0])} /></label>}
              {coverImage && <label className="event-field event-cover-upload-replace"><span>Replace cover image</span><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => void uploadCover(event.target.files?.[0])} /></label>}
              <label className="event-field event-field-wide"><span>Cover alt text</span><input value={coverAlt} onChange={(event) => setCoverAlt(event.target.value)} /></label>
            </div>
          </section>

          <section className="event-form-section">
            <div className="event-section-heading"><div><span>Section D</span><h2>Event content</h2></div></div>
            <div className="event-editor-toolbar">
              <button type="button" onClick={() => formatCommand('formatBlock', 'h2')} title="Heading">H2</button>
              <button type="button" onClick={() => formatCommand('formatBlock', 'h3')} title="Subheading">H3</button>
              <button type="button" onClick={() => formatCommand('bold')} title="Bold"><Bold /></button>
              <button type="button" onClick={() => formatCommand('italic')} title="Italic"><Italic /></button>
              <button type="button" onClick={() => formatCommand('insertUnorderedList')} title="Bullet list"><List /></button>
              <button type="button" onClick={() => formatCommand('insertOrderedList')} title="Numbered list"><ListOrdered /></button>
              <button type="button" onClick={() => { const url = window.prompt('Link URL'); if (url && /^https?:\/\//i.test(url)) formatCommand('createLink', url); }} title="Link"><LinkIcon /></button>
              <button type="button" onClick={() => formatCommand('insertParagraph')} title="New paragraph"><Plus /></button>
              <button type="button" onClick={() => formatCommand('insertHorizontalRule')} title="Divider"><Minus /></button>
            </div>
            <div
              ref={editorRef}
              className="event-rich-editor"
              contentEditable
              suppressContentEditableWarning
              onInput={(event) => setBody(sanitizeEventHtml(event.currentTarget.innerHTML))}
              data-placeholder="Write the complete event or exhibition story..."
            />
          </section>

          <section className="event-form-section">
            <div className="event-section-heading"><div><span>Section E</span><h2>Photo gallery <em>{gallery.length}</em></h2></div></div>
            <label className="event-gallery-upload"><Upload /><span>Upload multiple images</span><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple onChange={(event) => void uploadGallery(event.target.files)} /></label>
            {gallery.length ? (
              <div className="event-gallery-manager">
                {[...gallery].sort((a, b) => a.sortOrder - b.sortOrder).map((item, index) => (
                  <article key={`${item.url}-${index}`}>
                    <img src={resolveAdminAssetUrl(item.url)} alt={item.alt || `Gallery image ${index + 1}`} />
                    <label><span>Alt text</span><input value={item.alt} onChange={(event) => updateGallery(index, { alt: event.target.value })} /></label>
                    <label><span>Caption</span><input value={item.caption} onChange={(event) => updateGallery(index, { caption: event.target.value })} /></label>
                    <label><span>Sort order</span><input type="number" min={1} value={item.sortOrder} onChange={(event) => updateGallery(index, { sortOrder: Number(event.target.value) || index + 1 })} /></label>
                    <div className="event-media-item-actions">
                      <button type="button" disabled={index === 0} onClick={() => moveGallery(index, -1)}><ArrowUp /> Up</button>
                      <button type="button" disabled={index === gallery.length - 1} onClick={() => moveGallery(index, 1)}><ArrowDown /> Down</button>
                      <button type="button" className="event-danger-action" onClick={() => removeGallery(index)}><Trash2 /> Remove</button>
                    </div>
                  </article>
                ))}
              </div>
            ) : <div className="event-section-empty"><ImageIconFallback /><span>No gallery images</span></div>}
          </section>

          <section className="event-form-section">
            <div className="event-section-heading"><div><span>Section F</span><h2>Video gallery <em>{videos.length}</em></h2></div></div>
            <button type="button" className="event-gallery-upload" onClick={() => setVideos((current) => [...current, { url: '', alt: '', title: '', caption: '', poster: '', sortOrder: current.length + 1 }])}><Plus /><span>Add video</span></button>
            {videos.map((item, index) => (
              <article className="event-video-manager" key={`${item.url}-${index}`}>
                {item.url && (
                  <video controls preload="metadata" poster={item.poster ? resolveAdminAssetUrl(item.poster) : undefined}>
                    <source src={resolveAdminAssetUrl(item.url)} />
                  </video>
                )}
                <div className="event-form-grid">
                  <label className="event-field event-field-wide"><span>Video URL or upload</span><input value={item.url} onChange={(event) => updateVideo(index, { url: event.target.value })} placeholder="/uploads/events/video.mp4 or https://..." /></label>
                  <label className="event-field"><span>Upload MP4, WebM or MOV</span><input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(event) => event.target.files?.[0] && void uploadVideo(event.target.files[0], index)} /></label>
                  {typeof item.uploadProgress === 'number' && item.uploadProgress < 100 && <p className="event-upload-progress">Uploading: {item.uploadProgress}%</p>}
                  <label className="event-field"><span>Poster image URL</span><input value={item.poster} onChange={(event) => updateVideo(index, { poster: event.target.value })} /></label>
                  <label className="event-field"><span>Alt text</span><input value={item.alt} onChange={(event) => updateVideo(index, { alt: event.target.value })} /></label>
                  <label className="event-field"><span>Caption</span><input value={item.caption} onChange={(event) => updateVideo(index, { caption: event.target.value })} /></label>
                  <label className="event-field"><span>Sort order</span><input type="number" min={1} value={item.sortOrder} onChange={(event) => updateVideo(index, { sortOrder: Number(event.target.value) || index + 1 })} /></label>
                </div>
                <div className="event-media-item-actions">
                  <button type="button" disabled={index === 0} onClick={() => moveVideo(index, -1)}><ArrowUp /> Up</button>
                  <button type="button" disabled={index === videos.length - 1} onClick={() => moveVideo(index, 1)}><ArrowDown /> Down</button>
                  <button type="button" className="event-danger-action" onClick={() => removeVideo(index)}><Trash2 /> Remove</button>
                </div>
              </article>
            ))}
          </section>
        </main>

        <aside className="event-form-aside">
          <section className="event-form-section">
            <div className="event-section-heading"><div><span>Publishing</span><h2>Visibility</h2></div></div>
            <label className="event-field"><span>Status</span><select value={status} onChange={(event) => setStatus(event.target.value as typeof status)}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></label>
            <label className="event-field"><span>Published date</span><input type="datetime-local" value={publishedAt} onChange={(event) => setPublishedAt(event.target.value)} /></label>
            <label className="event-feature-toggle"><input type="checkbox" checked={featured} onChange={(event) => setFeatured(event.target.checked)} /><span>Featured event</span></label>
          </section>

          <section className="event-form-section">
            <div className="event-section-heading"><div><span>Section G</span><h2>Tags</h2></div></div>
            <div className="event-dynamic-input"><input value={tagInput} onChange={(event) => setTagInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addTag(); } }} placeholder="Add tag" /><button type="button" onClick={addTag}><Plus /></button></div>
            <div className="event-tag-list">{tags.map((tag) => <button type="button" key={tag} onClick={() => setTags((current) => current.filter((item) => item !== tag))}>{tag}<X /></button>)}</div>
          </section>

          <section className="event-form-section">
            <div className="event-section-heading"><div><span>Section H</span><h2>SEO metadata</h2></div></div>
            <label className="event-field"><span>Meta title</span><input value={seoTitle} maxLength={160} onChange={(event) => setSeoTitle(event.target.value)} /><small>{seoTitle.length}/160</small></label>
            <label className="event-field"><span>Meta description</span><textarea value={seoDescription} maxLength={320} rows={4} onChange={(event) => setSeoDescription(event.target.value)} /><small>{seoDescription.length}/320</small></label>
            <label className="event-dynamic-input"><input value={keywordInput} onChange={(event) => setKeywordInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addKeyword(); } }} placeholder="Add SEO keyword" /><button type="button" onClick={addKeyword}><Plus /></button></label>
            <div className="event-tag-list">{seoKeywords.map((keyword) => <button type="button" key={keyword} onClick={() => setSeoKeywords((current) => current.filter((item) => item !== keyword))}>{keyword}<X /></button>)}</div>
          </section>
        </aside>
      </div>
    </div>
  );
}

function ImageIconFallback() {
  return <Upload />;
}
