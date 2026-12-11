import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import PageContainer from '../components/PageContainer';
import Input from '../components/Input';
import Textarea from '../components/Textarea';
import Select from '../components/Select';
import Button from '../components/Button';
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
  const [type, setType] = React.useState<'News' | 'Event'>('News');
  const [excerpt, setExcerpt] = React.useState('');
  const [body, setBody] = React.useState('');
  const [coverImage, setCoverImage] = React.useState('');
  const [tags, setTags] = React.useState<string[]>([]);
  const [tagInput, setTagInput] = React.useState('');
  const [status, setStatus] = React.useState<'draft' | 'published' | 'archived'>('draft');
  const [publishedAt, setPublishedAt] = React.useState('');
  const [featured, setFeatured] = React.useState(false);

  // gallery and videos
  const [gallery, setGallery] = React.useState<
    Array<{ url: string; alt?: string; caption?: string }>
  >([]);
  const [videos, setVideos] = React.useState<Array<any>>([]);

  const [eventData, setEventData] = React.useState<any>({});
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
          setTags(it.tags || []);
          setStatus(it.status || 'draft');
          setPublishedAt(it.publishedAt || '');
          setFeatured(!!it.featured);
          setEventData(it.event || {});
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
      const newItems = uploaded.map((u, idx) => ({ url: u.url, alt: '', caption: '' }));
      setGallery((cur) => [...cur, ...newItems]);
      toast?.success('Gallery images uploaded');
    } catch (err) {
      console.error(err);
      toast?.danger('Gallery upload failed');
    }
  };

  const removeGalleryItem = (index: number) =>
    setGallery((cur) => cur.filter((_, i) => i !== index));
  const moveGalleryItem = (from: number, to: number) =>
    setGallery((cur) => {
      const arr = [...cur];
      const item = arr.splice(from, 1)[0];
      arr.splice(to, 0, item);
      return arr;
    });

  const handleAddVideo = () => {
    setVideos((cur) => [
      ...cur,
      { provider: 'youtube', videoId: '', url: '', poster: '', title: '', caption: '' },
    ]);
  };
  const removeVideo = (index: number) => setVideos((cur) => cur.filter((_, i) => i !== index));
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
      coverAlt: title,
      tags,
      featured,
      status,
      publishedAt: publishedAt || undefined,
      seo: {},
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
              {coverImage && <img src={coverImage} alt="cover" className="h-16 object-cover" />}
            </div>
          </div>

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
                <div key={idx} className="border p-2">
                  <img
                    src={g.url}
                    alt={g.alt || `Gallery ${idx + 1}`}
                    className="w-full h-24 object-cover mb-2"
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
                <div key={idx} className="border p-2">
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
                    <div className="flex items-center gap-2 mt-2">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                          e.target.files && uploadVideoPoster(e.target.files[0], idx)
                        }
                      />
                      {v.poster && (
                        <img src={v.poster} alt="poster" className="h-12 object-cover" />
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
              <Input value={tagInput} onChange={(e) => setTagInput(e.target.value)} />
              <Button onClick={() => addTag()}>Add</Button>
            </div>
            <div className="mt-2 flex gap-2 flex-wrap">
              {tags.map((t) => (
                <button
                  key={t}
                  onClick={() => removeTag(t)}
                  className="px-2 py-1 bg-surface-subtle rounded"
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
                    className="px-2 py-1 bg-surface-subtle rounded"
                  >
                    {tg.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <aside className="bg-card border border-border p-4">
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
              type="date"
              value={publishedAt ? publishedAt.slice(0, 10) : ''}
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
