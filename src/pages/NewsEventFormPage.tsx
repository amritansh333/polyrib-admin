import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import PageContainer from '../components/PageContainer';
import Input from '../components/Input';
import Textarea from '../components/Textarea';
import Select from '../components/Select';
import Button from '../components/Button';
import DashboardCard from '../components/DashboardCard';
import { uploadService } from '../services/uploadService';
import { useToast } from '../providers/ToastProvider';
import {
  createAdminNewsEvent,
  getAdminNewsEvent,
  updateAdminNewsEvent,
  publishAdminNewsEvent,
  unpublishAdminNewsEvent,
  featureAdminNewsEvent,
  listAdminTags,
  createAdminTag,
  listAdminNewsEvents,
} from '../lib/adminNewsEventsApi';

function normalizeSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function NewsEventFormPage({ mode }: { mode: 'create' | 'edit' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = React.useState(mode === 'edit');
  const [saving, setSaving] = React.useState(false);

  const [title, setTitle] = React.useState('');
  const [slug, setSlug] = React.useState('');
  const [slugTouched, setSlugTouched] = React.useState(false);
  const [type, setType] = React.useState<'News' | 'Event'>('Event');
  const [excerpt, setExcerpt] = React.useState('');
  const [body, setBody] = React.useState('');
  const [coverImage, setCoverImage] = React.useState('');
  const [coverAlt, setCoverAlt] = React.useState('');
  const [tags, setTags] = React.useState<string[]>([]);
  const [tagInput, setTagInput] = React.useState('');
  const [status, setStatus] = React.useState<'draft' | 'published' | 'archived'>('draft');
  const [publishedAt, setPublishedAt] = React.useState('');
  const [featured, setFeatured] = React.useState(false);

  // gallery and videos
  const [gallery, setGallery] = React.useState<
    Array<{ url: string; alt?: string; caption?: string; sortOrder?: number }>
  >([]);
  const [videos, setVideos] = React.useState<Array<any>>([]);

  const [eventData, setEventData] = React.useState<any>({});
  const [seoMetaTitle, setSeoMetaTitle] = React.useState('');
  const [seoMetaDescription, setSeoMetaDescription] = React.useState('');
  const [seoKeywords, setSeoKeywords] = React.useState<string[]>([]);
  const [seoKeywordInput, setSeoKeywordInput] = React.useState('');
  const [availableTags, setAvailableTags] = React.useState<any[]>([]);
  const [slugError, setSlugError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let mounted = true;
    async function loadTags() {
      try {
        const t = await listAdminTags();
        if (!mounted) return;
        setAvailableTags(t || []);
      } catch (err) {
        console.error(err);
      }
    }
    void loadTags();
    return () => {
      mounted = false;
    };
  }, []);

  React.useEffect(() => {
    if (mode === 'edit' && id) {
      setLoading(true);
      getAdminNewsEvent(id)
        .then((it) => {
          setTitle(it.title || it.name || '');
          setSlug(it.slug || '');
          setSlugTouched(true);
          setType(it.type || 'News');
          setExcerpt(it.excerpt || '');
          setBody(it.body || '');
          setCoverImage(it.coverImage || it.image || '');
          setCoverAlt(it.coverAlt || '');
          setTags(it.tags || []);
          setStatus(it.status || 'draft');
          setPublishedAt(it.publishedAt || '');
          setFeatured(!!it.featured);
          setEventData(it.event || {});
          setSeoMetaTitle(it.seo?.metaTitle || '');
          setSeoMetaDescription(it.seo?.metaDescription || '');
          setSeoKeywords(it.seo?.keywords || []);
          setGallery(it.gallery || []);
          setVideos(it.videos || []);
        })
        .catch((err) => {
          console.error(err);
          toast?.danger('Unable to load item');
        })
        .finally(() => setLoading(false));
    }
  }, [id, mode]);

  React.useEffect(() => {
    if (!slugTouched) {
      setSlug(normalizeSlug(title));
    }
  }, [title, slugTouched]);

  React.useEffect(() => {
    let mounted = true;
    async function validateSlug() {
      if (!slug) {
        setSlugError(null);
        return;
      }
      try {
        // try to detect existing items with same slug
        const resp: any = await listAdminNewsEvents({ page: 1, limit: 1, slug });
        const rows = Array.isArray(resp.items ? resp.items : resp) ? resp.items || resp : [];
        if (!mounted) return;
        if (rows.length > 0) {
          const found = rows[0];
          const foundId = found._id || found.id;
          if (mode === 'create' || (mode === 'edit' && String(foundId) !== String(id))) {
            setSlugError('Slug already in use');
            return;
          }
        }
        setSlugError(null);
      } catch (err) {
        // ignore errors for slug check
        setSlugError(null);
      }
    }

    const t = setTimeout(validateSlug, 500);
    return () => {
      mounted = false;
      clearTimeout(t);
    };
  }, [slug, id, mode]);

  const handleUploadCover = async (file: File) => {
    try {
      const uploaded = await uploadService.uploadImage(file, { resourceKey: 'news-events' });
      setCoverImage(uploaded.url);
      toast?.success('Cover uploaded');
    } catch (err) {
      console.error(err);
      toast?.danger('Upload failed');
    }
  };

  const handleUploadGallery = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    try {
      const arr = Array.from(files);
      const uploaded = await uploadService.uploadMultipart(arr, {
        resourceKey: 'news-events/gallery',
      });
      const newItems = uploaded.map((u, idx) => ({
        url: u.url,
        alt: '',
        caption: '',
        sortOrder: gallery.length + idx + 1,
      }));
      setGallery((cur) => [...cur, ...newItems]);
      toast?.success('Gallery images uploaded');
    } catch (err) {
      console.error(err);
      toast?.danger('Gallery upload failed');
    }
  };

  const removeGalleryItem = (index: number) =>
    setGallery((cur) =>
      cur.filter((_, i) => i !== index).map((item, i) => ({ ...item, sortOrder: i + 1 }))
    );
  const moveGalleryItem = (from: number, to: number) =>
    setGallery((cur) => {
      const arr = [...cur];
      const item = arr.splice(from, 1)[0];
      arr.splice(to, 0, item);
      return arr.map((item, i) => ({ ...item, sortOrder: i + 1 }));
    });

  const handleAddVideo = () => {
    setVideos((cur) => [
      ...cur,
      { provider: 'youtube', videoId: '', url: '', poster: '', title: '', caption: '', alt: '', sortOrder: cur.length + 1 },
    ]);
  };
  const removeVideo = (index: number) =>
    setVideos((cur) => cur.filter((_, i) => i !== index).map((item, i) => ({ ...item, sortOrder: i + 1 })));
  const updateVideo = (index: number, patch: any) =>
    setVideos((cur) => cur.map((v, i) => (i === index ? { ...v, ...patch } : v)));
  const uploadVideoPoster = async (file: File, index: number) => {
    try {
      const u = await uploadService.uploadImage(file, { resourceKey: 'news-events/videos' });
      updateVideo(index, { poster: u.url });
      toast?.success('Poster uploaded');
    } catch (err) {
      console.error(err);
      toast?.danger('Poster upload failed');
    }
  };

  const handleUploadVideo = async (file: File, index: number) => {
    try {
      const uploaded = await uploadService.uploadVideo(file, {
        resourceKey: `events/${slug || 'event'}`,
        onUploadProgress: (progress) => {
          updateVideo(index, { uploadProgress: progress });
        },
      });
      updateVideo(index, { url: uploaded.url, videoId: uploaded.url, uploadProgress: 100 });
      toast?.success('Video uploaded');
    } catch {
      toast?.danger('Video upload failed');
    }
  };

  const addTag = async (value?: string) => {
    const v = (value ?? tagInput).trim();
    if (!v) return;
    // if tag exists in availableTags by name, add its slug (or name)
    const existing = availableTags.find(
      (t: any) => t.name?.toLowerCase() === v.toLowerCase() || t.slug === v
    );
    if (existing) {
      setTags((cur) => Array.from(new Set([...cur, existing.slug || existing.name])));
      setTagInput('');
      return;
    }

    // create tag via API
    try {
      const slugNew = normalizeSlug(v);
      const created = await createAdminTag({ name: v, slug: slugNew });
      setAvailableTags((cur) => [...(cur || []), created]);
      setTags((cur) => Array.from(new Set([...cur, created.slug || created.name])));
      setTagInput('');
      toast?.success('Tag created');
    } catch (err) {
      console.error(err);
      toast?.danger('Unable to create tag');
    }
  };

  const removeTag = (t: string) => setTags((cur) => cur.filter((x) => x !== t));

  const validatePayload = () => {
    if (!title.trim()) {
      toast?.danger('Title is required');
      return false;
    }
    if (!slug.trim()) {
      toast?.danger('Slug is required');
      return false;
    }
    if (!excerpt.trim()) {
      toast?.danger('Excerpt is required');
      return false;
    }
    if (slugError) {
      toast?.danger(slugError);
      return false;
    }
    if (
      type === 'Event' &&
      eventData &&
      eventData.startDate &&
      eventData.endDate &&
      new Date(eventData.endDate) < new Date(eventData.startDate)
    ) {
      toast?.danger('Event end date must be after start date');
      return false;
    }
    for (const key of ['eventWebsite', 'registrationUrl']) {
      const value = eventData[key];
      if (value && !/^https?:\/\//i.test(value)) {
        toast?.danger(`${key === 'eventWebsite' ? 'Event website' : 'Registration URL'} must use http(s)`);
        return false;
      }
    }
    return true;
  };

  const handleSave = async () => {
    if (!validatePayload()) return;
    setSaving(true);
    const payload: any = {
      type,
      title,
      slug,
      excerpt,
      body,
      coverImage,
      coverAlt: coverAlt || title,
      tags,
      featured,
      status,
      publishedAt: publishedAt || undefined,
      seo: {
        metaTitle: seoMetaTitle,
        metaDescription: seoMetaDescription,
        keywords: seoKeywords,
      },
      event: eventData,
      gallery,
      videos,
    };

    try {
      if (mode === 'create') {
        const created = await createAdminNewsEvent(payload);
        toast?.success('Created');
        navigate(`/news-events/${created._id || created.id}`);
      } else if (mode === 'edit' && id) {
        const updated = await updateAdminNewsEvent(id, payload);
        toast?.success('Saved');
        navigate(`/news-events/${updated._id || updated.id}`);
      }
    } catch (err: any) {
      console.error(err);
      toast?.danger(err?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!id) return;
    try {
      await publishAdminNewsEvent(id);
      toast?.success('Published');
      setStatus('published');
    } catch (err) {
      console.error(err);
      toast?.danger('Publish failed');
    }
  };

  const handleUnpublish = async () => {
    if (!id) return;
    try {
      await unpublishAdminNewsEvent(id);
      toast?.success('Unpublished');
      setStatus('draft');
    } catch (err) {
      console.error(err);
      toast?.danger('Unpublish failed');
    }
  };

  return (
    <PageContainer>
      <PageHeader eyebrow="Website Content" title={mode === 'create' ? 'New Item' : 'Edit Item'} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="mb-4">
            <label className="block text-sm font-medium">Title</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium">Slug</label>
            <Input
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value);
                setSlugTouched(true);
              }}
            />
            {slugError && <p className="text-sm text-red-600">{slugError}</p>}
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium">Type</label>
            <Select
              value={type}
              onChange={(e: any) => setType(e.target.value)}
              options={[
                { label: 'News', value: 'News' },
                { label: 'Event', value: 'Event' },
              ]}
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium">Excerpt</label>
            <Textarea value={excerpt} onChange={(e) => setExcerpt(e.target.value)} />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium">Body (HTML)</label>
            <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={12} />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium">Cover Image</label>
            <div className="flex gap-2 items-center">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => e.target.files && handleUploadCover(e.target.files[0])}
              />
              {coverImage && <img src={coverImage} alt="cover" className="h-16 rounded-2xl object-cover" />}
            </div>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium">Cover Image Alt Text</label>
            <Input value={coverAlt} onChange={(event) => setCoverAlt(event.target.value)} />
          </div>

          <DashboardCard title="Event Details" className="mb-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div><label className="block text-sm font-medium">Start Date</label><Input type="datetime-local" value={eventData.startDate ? eventData.startDate.slice(0, 16) : ''} onChange={(event) => setEventData((cur: any) => ({ ...cur, startDate: event.target.value }))} /></div>
              <div><label className="block text-sm font-medium">End Date</label><Input type="datetime-local" value={eventData.endDate ? eventData.endDate.slice(0, 16) : ''} onChange={(event) => setEventData((cur: any) => ({ ...cur, endDate: event.target.value }))} /></div>
              {[
                ['location', 'Location'],
                ['city', 'City'],
                ['country', 'Country'],
                ['venue', 'Venue'],
                ['booth', 'Booth Number'],
                ['eventWebsite', 'Event Website'],
                ['registrationUrl', 'Registration URL'],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="block text-sm font-medium">{label}</label>
                  <Input type={key === 'eventWebsite' || key === 'registrationUrl' ? 'url' : 'text'} value={eventData[key] || ''} onChange={(event) => setEventData((cur: any) => ({ ...cur, [key]: event.target.value }))} />
                </div>
              ))}
            </div>
          </DashboardCard>

          <div className="mb-6">
            <label className="block text-sm font-medium">Gallery</label>
            <div className="flex gap-2 items-center mb-2">
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handleUploadGallery(e.target.files)}
              />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {gallery.map((g, idx) => (
                <div key={idx} className="overflow-hidden rounded-3xl border p-2">
                  <img
                    src={g.url}
                    alt={g.alt || `Gallery ${idx + 1}`}
                    className="mb-2 h-24 w-full rounded-2xl object-cover"
                  />
                  <Input
                    placeholder="Alt text"
                    value={g.alt}
                    onChange={(e) =>
                      setGallery((cur) =>
                        cur.map((it, i) => (i === idx ? { ...it, alt: e.target.value } : it))
                      )
                    }
                  />
                  <Input
                    placeholder="Caption"
                    value={g.caption}
                    onChange={(e) =>
                      setGallery((cur) =>
                        cur.map((it, i) => (i === idx ? { ...it, caption: e.target.value } : it))
                      )
                    }
                  />
                  <Input
                    type="number"
                    min={1}
                    placeholder="Sort order"
                    value={g.sortOrder || idx + 1}
                    onChange={(e) =>
                      setGallery((cur) =>
                        cur.map((it, i) => (i === idx ? { ...it, sortOrder: Number(e.target.value) || i + 1 } : it))
                      )
                    }
                  />
                  <div className="flex gap-2 mt-2">
                    <Button onClick={() => idx > 0 && moveGalleryItem(idx, idx - 1)}>Up</Button>
                    <Button
                      onClick={() => idx < gallery.length - 1 && moveGalleryItem(idx, idx + 1)}
                    >
                      Down
                    </Button>
                    <Button onClick={() => removeGalleryItem(idx)}>Remove</Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium">Videos</label>
            <div className="flex gap-2 items-center mb-2">
              <Button onClick={handleAddVideo}>Add Video</Button>
            </div>
            <div className="space-y-4">
              {videos.map((v, idx) => (
                <div key={idx} className="overflow-hidden rounded-3xl border p-2">
                  <div className="flex gap-2">
                    <Select
                      value={v.provider}
                      onChange={(e: any) => updateVideo(idx, { provider: e.target.value })}
                      options={[
                        { label: 'YouTube', value: 'youtube' },
                        { label: 'Vimeo', value: 'vimeo' },
                        { label: 'Hosted', value: 'hosted' },
                      ]}
                    />
                    <Input
                      placeholder="Video ID or URL"
                      value={v.videoId || v.url}
                      onChange={(e) =>
                        updateVideo(idx, { videoId: e.target.value, url: e.target.value })
                      }
                    />
                  </div>
                  <div className="mt-2">
                    <Input
                      placeholder="Title"
                      value={v.title}
                      onChange={(e) => updateVideo(idx, { title: e.target.value })}
                    />
                    <Input
                      placeholder="Caption"
                      value={v.caption}
                      onChange={(e) => updateVideo(idx, { caption: e.target.value })}
                    />
                    <Input
                      placeholder="Alt text"
                      value={v.alt}
                      onChange={(e) => updateVideo(idx, { alt: e.target.value })}
                    />
                    <Input
                      type="number"
                      min={1}
                      placeholder="Sort order"
                      value={v.sortOrder || idx + 1}
                      onChange={(e) => updateVideo(idx, { sortOrder: Number(e.target.value) || idx + 1 })}
                    />
                    <div className="mt-2">
                      <label className="block text-xs font-medium">Upload MP4/WebM video</label>
                      <input
                        type="file"
                        accept="video/mp4,video/webm,video/quicktime"
                        onChange={(e) => e.target.files?.[0] && handleUploadVideo(e.target.files[0], idx)}
                      />
                      {v.uploadProgress !== undefined && v.uploadProgress < 100 && (
                        <p className="text-xs text-muted-foreground">Uploading: {v.uploadProgress}%</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                          e.target.files && uploadVideoPoster(e.target.files[0], idx)
                        }
                      />
                      {v.poster && (
                        <img src={v.poster} alt="poster" className="h-12 rounded-2xl object-cover" />
                      )}
                    </div>
                    <div className="flex gap-2 mt-2">
                      <Button
                        onClick={() =>
                          idx > 0 &&
                          setVideos((cur) => {
                            const arr = [...cur];
                            const it = arr.splice(idx, 1)[0];
                            arr.splice(idx - 1, 0, it);
                            return arr;
                          })
                        }
                      >
                        Up
                      </Button>
                      <Button
                        onClick={() =>
                          idx < videos.length - 1 &&
                          setVideos((cur) => {
                            const arr = [...cur];
                            const it = arr.splice(idx, 1)[0];
                            arr.splice(idx + 1, 0, it);
                            return arr;
                          })
                        }
                      >
                        Down
                      </Button>
                      <Button onClick={() => removeVideo(idx)}>Remove</Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium">Tags</label>
            <div className="flex gap-2">
              <Input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    void addTag();
                  }
                }}
              />
              <Button onClick={() => addTag()}>Add</Button>
            </div>
            <div className="mt-2 flex gap-2 flex-wrap">
              {tags.map((t) => (
                <button
                  key={t}
                  onClick={() => removeTag(t)}
                  className="rounded-full bg-surface-subtle px-2 py-1"
                >
                  {t} ×
                </button>
              ))}
            </div>
            <div className="mt-2">
              <p className="text-sm text-muted-foreground">Suggested tags:</p>
              <div className="flex gap-2 flex-wrap mt-2">
                {(availableTags || []).slice(0, 20).map((tg: any) => (
                  <button
                    key={tg.slug || tg.name}
                    onClick={() => addTag(tg.slug || tg.name)}
                    className="rounded-full bg-surface-subtle px-2 py-1"
                  >
                    {tg.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <aside className="rounded-3xl border border-border bg-card p-4">
          <div className="mb-4">
            <label className="block text-sm font-medium">Status</label>
            <Select
              value={status}
              onChange={(e: any) => setStatus(e.target.value)}
              options={[
                { label: 'Draft', value: 'draft' },
                { label: 'Published', value: 'published' },
                { label: 'Archived', value: 'archived' },
              ]}
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium">Published At</label>
            <Input
              type="datetime-local"
              value={publishedAt ? publishedAt.slice(0, 16) : ''}
              onChange={(e) => setPublishedAt(e.target.value)}
            />
          </div>

          <div className="mb-4">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
              />{' '}
              Featured
            </label>
          </div>

          <DashboardCard title="SEO Settings" className="mb-4">
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium">Meta Title</label>
                <Input value={seoMetaTitle} maxLength={160} onChange={(event) => setSeoMetaTitle(event.target.value)} />
                <p className="mt-1 text-xs text-muted-foreground">{seoMetaTitle.length}/160</p>
              </div>
              <div>
                <label className="block text-sm font-medium">Meta Description</label>
                <Textarea value={seoMetaDescription} maxLength={320} onChange={(event) => setSeoMetaDescription(event.target.value)} rows={4} />
                <p className="mt-1 text-xs text-muted-foreground">{seoMetaDescription.length}/320</p>
              </div>
              <div>
                <label className="block text-sm font-medium">Keywords</label>
                <div className="flex gap-2">
                  <Input value={seoKeywordInput} onChange={(event) => setSeoKeywordInput(event.target.value)} onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      const value = seoKeywordInput.trim();
                      if (value) setSeoKeywords((current) => Array.from(new Set([...current, value])));
                      setSeoKeywordInput('');
                    }
                  }} />
                  <Button type="button" onClick={() => {
                    const value = seoKeywordInput.trim();
                    if (value) setSeoKeywords((current) => Array.from(new Set([...current, value])));
                    setSeoKeywordInput('');
                  }}>Add</Button>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {seoKeywords.map((keyword) => (
                    <button key={keyword} type="button" onClick={() => setSeoKeywords((current) => current.filter((item) => item !== keyword))} className="rounded-full border border-border px-2 py-1 text-xs">{keyword} ×</button>
                  ))}
                </div>
              </div>
            </div>
          </DashboardCard>

          <div className="flex gap-2 mb-4">
            <Button onClick={handleSave} disabled={saving}>
              {mode === 'create' ? 'Create' : 'Save'}
            </Button>
            {mode === 'edit' && (
              <>
                <Button onClick={handlePublish}>Publish</Button>
                <Button onClick={handleUnpublish}>Unpublish</Button>
              </>
            )}
          </div>

          {slug && (
            <div className="mb-4">
              <p className="text-sm">Preview:</p>
              <a
                href={type === 'Event' ? `/events/${slug}` : `/news/${slug}`}
                target="_blank"
                rel="noreferrer"
                className="text-primary underline"
              >
                Open on public site
              </a>
            </div>
          )}
        </aside>
      </div>
    </PageContainer>
  );
}
