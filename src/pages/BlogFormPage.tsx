import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowDown, ArrowUp, Check, ImagePlus, Plus, Save, Trash2, X } from 'lucide-react';
import {
  createAdminBlog,
  getAdminBlog,
  listAdminBlogCategories,
  updateAdminBlog,
  type BlogSection,
} from '../lib/adminBlogApi';
import { uploadService } from '../services/uploadService';
import { resolveBlogImageUrl, BLOG_FALLBACK_IMAGE } from '../lib/assetUrl';
import { useToast } from '../providers/ToastProvider';
import type { EntityImage } from '../types/admin';
import '../styles/blog-cms.css';

const emptySection: BlogSection = { heading: '', paragraphs: [''], bullets: [] };

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function inputDate(value?: string) {
  if (!value) return new Date().toISOString().slice(0, 10);
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date().toISOString().slice(0, 10) : date.toISOString().slice(0, 10);
}

export default function BlogFormPage({ mode }: { mode: 'create' | 'edit' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [loading, setLoading] = React.useState(mode === 'edit');
  const [saving, setSaving] = React.useState(false);
  const [dirty, setDirty] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [categories, setCategories] = React.useState<string[]>([]);

  const [title, setTitle] = React.useState('');
  const [slug, setSlug] = React.useState('');
  const [slugTouched, setSlugTouched] = React.useState(false);
  const [type, setType] = React.useState<'Blog' | 'Gallery'>('Blog');
  const [category, setCategory] = React.useState('');
  const [excerpt, setExcerpt] = React.useState('');
  const [intro, setIntro] = React.useState('');
  const [readTimeMinutes, setReadTimeMinutes] = React.useState(10);
  const [status, setStatus] = React.useState<'draft' | 'published'>('draft');
  const [publishedAt, setPublishedAt] = React.useState(inputDate());
  const [takeaways, setTakeaways] = React.useState<string[]>([]);
  const [takeawayDraft, setTakeawayDraft] = React.useState('');
  const [sections, setSections] = React.useState<BlogSection[]>([]);
  const [tags, setTags] = React.useState<string[]>([]);
  const [tagDraft, setTagDraft] = React.useState('');
  const [metaTitle, setMetaTitle] = React.useState('');
  const [metaDescription, setMetaDescription] = React.useState('');
  const [keywords, setKeywords] = React.useState<string[]>([]);
  const [keywordDraft, setKeywordDraft] = React.useState('');
  const [images, setImages] = React.useState<EntityImage[]>([]);
  const [primaryImageId, setPrimaryImageId] = React.useState<string | null>(null);
  const [pendingFiles, setPendingFiles] = React.useState<File[]>([]);
  const [galleryBusy, setGalleryBusy] = React.useState(false);

  React.useEffect(() => {
    void listAdminBlogCategories().then(setCategories).catch(() => setCategories([]));
  }, []);

  React.useEffect(() => {
    if (mode !== 'edit' || !id) return;
    setLoading(true);
    getAdminBlog(id).then((blog) => {
      setTitle(blog.title);
      setSlug(blog.slug);
      setSlugTouched(true);
      setType(blog.type);
      setCategory(blog.category);
      setExcerpt(blog.excerpt);
      setIntro(blog.intro);
      setReadTimeMinutes(blog.readTimeMinutes || 10);
      setStatus(blog.status === 'Published' ? 'published' : 'draft');
      setPublishedAt(inputDate(blog.publishedAt));
      setTakeaways(blog.keyTakeaways || []);
      setSections(blog.sections || []);
      setTags(blog.tags || []);
      setMetaTitle(blog.seo?.metaTitle || '');
      setMetaDescription(blog.seo?.metaDescription || '');
      setKeywords(blog.seo?.keywords || []);
      setImages(blog.images || []);
      setPrimaryImageId(blog.primaryImageId);
      setDirty(false);
    }).catch(() => toast.push('Unable to load the blog post.', 'error')).finally(() => setLoading(false));
  }, [id, mode, toast]);

  React.useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [dirty]);

  const markDirty = () => setDirty(true);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = 'Title is required.';
    if (!slug.trim()) next.slug = 'Slug is required.';
    if (!category.trim()) next.category = 'Category is required.';
    if (!excerpt.trim()) next.excerpt = 'Excerpt is required.';
    if (!intro.trim()) next.intro = 'Intro is required.';
    if (!Number.isFinite(readTimeMinutes) || readTimeMinutes < 1 || readTimeMinutes > 180) next.readTimeMinutes = 'Read time must be from 1 to 180 minutes.';
    if (!publishedAt) next.publishedAt = 'Published date is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const payload = (nextStatus: 'draft' | 'published') => ({
    title: title.trim(),
    slug: slugify(slug || title),
    type,
    category: category.trim(),
    excerpt: excerpt.trim(),
    image: '',
    readTimeMinutes,
    intro: intro.trim(),
    tags: Array.from(new Set(tags.map((tag) => tag.trim()).filter(Boolean))),
    keyTakeaways: takeaways.map((item) => item.trim()).filter(Boolean),
    sections: sections
      .map((section) => ({
        heading: section.heading.trim(),
        paragraphs: section.paragraphs.map((item) => item.trim()).filter(Boolean),
        bullets: section.bullets.map((item) => item.trim()).filter(Boolean),
      }))
      .filter((section) => section.heading || section.paragraphs.length || section.bullets.length),
    status: nextStatus,
    publishedAt,
    seo: { metaTitle: metaTitle.trim(), metaDescription: metaDescription.trim(), keywords: Array.from(new Set(keywords.map((item) => item.trim()).filter(Boolean))) },
  });

  const submit = async (nextStatus: 'draft' | 'published') => {
    if (!validate()) return;
    setSaving(true);
    try {
      if (mode === 'edit' && id) {
        await updateAdminBlog(id, payload(nextStatus));
        toast.push(nextStatus === 'published' ? 'Blog published and saved.' : 'Draft saved.', 'success');
      } else {
        const created = await createAdminBlog(payload(nextStatus));
        if (pendingFiles.length && created.id) {
          const result = await uploadService.uploadEntityImages('blogs', created.id, pendingFiles);
          if (result.images[0]) await uploadService.setEntityPrimaryImage('blogs', created.id, result.images[0].id);
        }
        toast.push(nextStatus === 'published' ? 'Blog published successfully.' : 'Blog draft created.', 'success');
      }
      setDirty(false);
      navigate('/blog');
    } catch (error: any) {
      toast.push(error?.message || 'Unable to save the blog post.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const uploadGallery = async (files: File[]) => {
    if (!files.length) return;
    if (mode === 'create' || !id) {
      setPendingFiles((current) => [...current, ...files]);
      markDirty();
      return;
    }
    setGalleryBusy(true);
    try {
      const result = await uploadService.uploadEntityImages('blogs', id, files);
      setImages(result.images);
      setPrimaryImageId(result.primaryImageId);
      if (!primaryImageId && result.images[0]) setPrimaryImageId(result.images[0].id);
      markDirty();
    } catch (error: any) {
      toast.push(error?.message || 'Unable to upload images.', 'error');
    } finally {
      setGalleryBusy(false);
    }
  };

  const removeImage = async (imageId: string) => {
    if (!id || !window.confirm('Delete this image?')) return;
    setGalleryBusy(true);
    try {
      const result = await uploadService.deleteEntityImage('blogs', id, imageId);
      setImages(result.images);
      setPrimaryImageId(result.primaryImageId);
      markDirty();
    } catch (error: any) {
      toast.push(error?.message || 'Unable to delete image.', 'error');
    } finally {
      setGalleryBusy(false);
    }
  };

  const setPrimary = async (imageId: string) => {
    if (!id) return;
    setGalleryBusy(true);
    try {
      const result = await uploadService.setEntityPrimaryImage('blogs', id, imageId);
      setImages(result.images);
      setPrimaryImageId(result.primaryImageId);
      markDirty();
    } finally {
      setGalleryBusy(false);
    }
  };

  const reorderImage = async (index: number, direction: -1 | 1) => {
    if (!id) return;
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    const reordered = [...images];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setGalleryBusy(true);
    try {
      const result = await uploadService.reorderEntityImages('blogs', id, reordered.map((image) => image.id));
      setImages(result.images);
      setPrimaryImageId(result.primaryImageId);
      markDirty();
    } finally {
      setGalleryBusy(false);
    }
  };

  const updateAlt = async (imageId: string, alt: string) => {
    if (!id) return;
    setGalleryBusy(true);
    try {
      const result = await uploadService.updateEntityImageAlt('blogs', id, imageId, alt);
      setImages(result.images);
      setPrimaryImageId(result.primaryImageId);
    } finally {
      setGalleryBusy(false);
    }
  };

  if (loading) return <main className="blog-editor"><div className="blog-editor__loading" /></main>;

  return (
    <main className="blog-editor">
      <header className="blog-editor__header">
        <div>
          <button type="button" className="blog-editor__back" onClick={() => navigate('/blog')}><ArrowLeft size={16} /> Back to blogs</button>
          <p className="blog-editor__eyebrow">{mode === 'create' ? 'New article' : 'Article editor'}</p>
          <h1>{mode === 'create' ? 'Create a blog' : title || 'Edit blog'}</h1>
        </div>
        <span className={`blog-editor__status ${status === 'published' ? 'is-published' : 'is-draft'}`}>{status === 'published' ? 'Published' : 'Draft'}</span>
      </header>

      <form className="blog-editor__form" onSubmit={(event) => { event.preventDefault(); void submit(status); }}>
        <div className="blog-editor__main">
          <section className="blog-editor__panel">
            <div className="blog-editor__section-title"><span>01</span><div><h2>Basic information</h2><p>Core article metadata and publication details.</p></div></div>
            <div className="blog-editor__grid blog-editor__grid--two">
              <label>Title *<input value={title} onChange={(event) => { setTitle(event.target.value); if (!slugTouched) setSlug(slugify(event.target.value)); markDirty(); }} placeholder="Enter article title" /><small>{errors.title}</small></label>
              <label>Slug *<input value={slug} onChange={(event) => { setSlug(event.target.value); setSlugTouched(true); markDirty(); }} placeholder="article-url-slug" /><small>{errors.slug}</small></label>
              <label>Category *<input list="blog-categories" value={category} onChange={(event) => { setCategory(event.target.value); markDirty(); }} placeholder="Select or enter category" /><datalist id="blog-categories">{categories.map((item) => <option value={item} key={item} />)}</datalist><small>{errors.category}</small></label>
              <label>Type<select value={type} onChange={(event) => { setType(event.target.value as 'Blog' | 'Gallery'); markDirty(); }}><option value="Blog">Blog</option><option value="Gallery">Gallery</option></select></label>
              <label className="blog-editor__wide">Excerpt *<textarea rows={3} value={excerpt} onChange={(event) => { setExcerpt(event.target.value); markDirty(); }} placeholder="Short summary used on cards and search previews" /><small>{errors.excerpt}</small></label>
              <label className="blog-editor__wide">Intro *<textarea rows={5} value={intro} onChange={(event) => { setIntro(event.target.value); markDirty(); }} placeholder="Opening introduction for the article" /><small>{errors.intro}</small></label>
            </div>
          </section>

          <section className="blog-editor__panel">
            <div className="blog-editor__section-title"><span>02</span><div><h2>Key takeaways</h2><p>Add individual highlights shown as editorial cards.</p></div></div>
            <div className="blog-editor__dynamic-add"><input value={takeawayDraft} onChange={(event) => setTakeawayDraft(event.target.value)} placeholder="Add a key takeaway" /><button type="button" onClick={() => { if (takeawayDraft.trim()) { setTakeaways((current) => [...current, takeawayDraft.trim()]); setTakeawayDraft(''); markDirty(); } }}><Plus size={16} /> Add</button></div>
            <div className="blog-editor__takeaway-list">{takeaways.map((item, index) => <div key={`${item}-${index}`}><span>{String(index + 1).padStart(2, '0')}</span><input value={item} onChange={(event) => { setTakeaways((current) => current.map((value, itemIndex) => itemIndex === index ? event.target.value : value)); markDirty(); }} /><button type="button" aria-label="Remove takeaway" onClick={() => { setTakeaways((current) => current.filter((_, itemIndex) => itemIndex !== index)); markDirty(); }}><X size={15} /></button></div>)}</div>
          </section>

          <section className="blog-editor__panel">
            <div className="blog-editor__section-title"><span>03</span><div><h2>Article content</h2><p>Preserve headings, paragraphs, and bullet lists as structured sections.</p></div></div>
            <button className="blog-editor__add-section" type="button" onClick={() => { setSections((current) => [...current, { ...emptySection, paragraphs: [''], bullets: [] }]); markDirty(); }}><Plus size={16} /> Add section</button>
            <div className="blog-editor__sections">
              {sections.map((section, sectionIndex) => (
                <article className="blog-editor__section" key={sectionIndex}>
                  <div className="blog-editor__section-header"><strong>Section {sectionIndex + 1}</strong><div>
                    <button type="button" aria-label="Move section up" disabled={sectionIndex === 0} onClick={() => { setSections((current) => { const next = [...current]; [next[sectionIndex - 1], next[sectionIndex]] = [next[sectionIndex], next[sectionIndex - 1]]; return next; }); markDirty(); }}><ArrowUp size={15} /></button>
                    <button type="button" aria-label="Move section down" disabled={sectionIndex === sections.length - 1} onClick={() => { setSections((current) => { const next = [...current]; [next[sectionIndex], next[sectionIndex + 1]] = [next[sectionIndex + 1], next[sectionIndex]]; return next; }); markDirty(); }}><ArrowDown size={15} /></button>
                    <button type="button" aria-label="Delete section" onClick={() => { setSections((current) => current.filter((_, index) => index !== sectionIndex)); markDirty(); }}><Trash2 size={15} /></button>
                  </div></div>
                  <label>Section heading<input value={section.heading} onChange={(event) => { setSections((current) => current.map((item, index) => index === sectionIndex ? { ...item, heading: event.target.value } : item)); markDirty(); }} placeholder="Section heading" /></label>
                  <div className="blog-editor__subsection"><div><h3>Paragraphs</h3><button type="button" onClick={() => { setSections((current) => current.map((item, index) => index === sectionIndex ? { ...item, paragraphs: [...item.paragraphs, ''] } : item)); markDirty(); }}><Plus size={14} /> Add paragraph</button></div>
                    {section.paragraphs.map((paragraph, paragraphIndex) => <div className="blog-editor__row" key={paragraphIndex}><textarea rows={3} value={paragraph} onChange={(event) => { setSections((current) => current.map((item, index) => index === sectionIndex ? { ...item, paragraphs: item.paragraphs.map((value, valueIndex) => valueIndex === paragraphIndex ? event.target.value : value) } : item)); markDirty(); }} placeholder={`Paragraph ${paragraphIndex + 1}`} /><button type="button" onClick={() => { setSections((current) => current.map((item, index) => index === sectionIndex ? { ...item, paragraphs: item.paragraphs.filter((_, valueIndex) => valueIndex !== paragraphIndex) } : item)); markDirty(); }}><Trash2 size={14} /></button></div>)}
                  </div>
                  <div className="blog-editor__subsection"><div><h3>Bullets</h3><button type="button" onClick={() => { setSections((current) => current.map((item, index) => index === sectionIndex ? { ...item, bullets: [...item.bullets, ''] } : item)); markDirty(); }}><Plus size={14} /> Add bullet</button></div>
                    {section.bullets.map((bullet, bulletIndex) => <div className="blog-editor__row" key={bulletIndex}><input value={bullet} onChange={(event) => { setSections((current) => current.map((item, index) => index === sectionIndex ? { ...item, bullets: item.bullets.map((value, valueIndex) => valueIndex === bulletIndex ? event.target.value : value) } : item)); markDirty(); }} placeholder={`Bullet ${bulletIndex + 1}`} /><button type="button" onClick={() => { setSections((current) => current.map((item, index) => index === sectionIndex ? { ...item, bullets: item.bullets.filter((_, valueIndex) => valueIndex !== bulletIndex) } : item)); markDirty(); }}><Trash2 size={14} /></button></div>)}
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>

        <aside className="blog-editor__aside">
          <section className="blog-editor__panel">
            <div className="blog-editor__section-title"><span>04</span><div><h2>Publishing</h2><p>Status and read time.</p></div></div>
            <label>Status<select value={status} onChange={(event) => { setStatus(event.target.value as 'draft' | 'published'); markDirty(); }}><option value="draft">Draft</option><option value="published">Published</option></select></label>
            <label>Published date<input type="date" value={publishedAt} onChange={(event) => { setPublishedAt(event.target.value); markDirty(); }} /><small>{errors.publishedAt}</small></label>
            <label>Read time (minutes)<input type="number" min={1} max={180} value={readTimeMinutes} onChange={(event) => { setReadTimeMinutes(Number(event.target.value)); markDirty(); }} /><small>{errors.readTimeMinutes}</small></label>
          </section>

          <section className="blog-editor__panel">
            <div className="blog-editor__section-title"><span>05</span><div><h2>Images</h2><p>Upload, order, alt text, and featured image.</p></div></div>
            <label className="blog-editor__upload"><ImagePlus size={22} /><strong>Upload images</strong><span>JPEG, PNG or WebP</span><input type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" multiple disabled={galleryBusy} onChange={(event) => void uploadGallery(Array.from(event.target.files || []))} /></label>
            <div className="blog-editor__images">
              {images.map((image, index) => (
                <article key={image.id}>
                  <img src={resolveBlogImageUrl(image.url)} alt={image.alt || image.filename} onError={(event) => { event.currentTarget.src = BLOG_FALLBACK_IMAGE; }} />
                  {image.id === primaryImageId && <span className="blog-editor__primary">Featured</span>}
                  <input value={image.alt || ''} onChange={(event) => setImages((current) => current.map((item) => item.id === image.id ? { ...item, alt: event.target.value } : item))} onBlur={(event) => void updateAlt(image.id, event.target.value)} placeholder="Alt text" />
                  <div><button type="button" disabled={index === 0} onClick={() => void reorderImage(index, -1)}><ArrowUp size={14} /></button><button type="button" disabled={index === images.length - 1} onClick={() => void reorderImage(index, 1)}><ArrowDown size={14} /></button><button type="button" onClick={() => void setPrimary(image.id)}><Check size={14} /> Feature</button><button type="button" onClick={() => void removeImage(image.id)}><Trash2 size={14} /></button></div>
                </article>
              ))}
              {mode === 'create' && pendingFiles.map((file, index) => <article key={`${file.name}-${index}`}><img src={URL.createObjectURL(file)} alt={file.name} /><span className="blog-editor__primary">{index === 0 ? 'Featured' : 'Pending'}</span><div><button type="button" onClick={() => setPendingFiles((current) => current.filter((_, itemIndex) => itemIndex !== index))}><Trash2 size={14} /></button></div></article>)}
            </div>
          </section>

          <section className="blog-editor__panel">
            <div className="blog-editor__section-title"><span>06</span><div><h2>Tags</h2><p>Individual article labels.</p></div></div>
            <div className="blog-editor__dynamic-add"><input value={tagDraft} onChange={(event) => setTagDraft(event.target.value)} placeholder="Add tag" /><button type="button" onClick={() => { if (tagDraft.trim()) { setTags((current) => Array.from(new Set([...current, tagDraft.trim()]))); setTagDraft(''); markDirty(); } }}><Plus size={16} /></button></div>
            <div className="blog-editor__chips">{tags.map((tag) => <span key={tag}>{tag}<button type="button" onClick={() => { setTags((current) => current.filter((item) => item !== tag)); markDirty(); }}><X size={12} /></button></span>)}</div>
          </section>

          <section className="blog-editor__panel">
            <div className="blog-editor__section-title"><span>07</span><div><h2>SEO</h2><p>Search and social metadata.</p></div></div>
            <label>Meta title<input value={metaTitle} maxLength={160} onChange={(event) => { setMetaTitle(event.target.value); markDirty(); }} /><small>{metaTitle.length}/160</small></label>
            <label>Meta description<textarea rows={3} value={metaDescription} maxLength={320} onChange={(event) => { setMetaDescription(event.target.value); markDirty(); }} /><small>{metaDescription.length}/320</small></label>
            <label>Keywords</label>
            <div className="blog-editor__dynamic-add"><input value={keywordDraft} onChange={(event) => setKeywordDraft(event.target.value)} placeholder="Add keyword" /><button type="button" onClick={() => { if (keywordDraft.trim()) { setKeywords((current) => Array.from(new Set([...current, keywordDraft.trim()]))); setKeywordDraft(''); markDirty(); } }}><Plus size={16} /></button></div>
            <div className="blog-editor__chips">{keywords.map((keyword) => <span key={keyword}>{keyword}<button type="button" onClick={() => { setKeywords((current) => current.filter((item) => item !== keyword)); markDirty(); }}><X size={12} /></button></span>)}</div>
          </section>
        </aside>
      </form>

      <footer className="blog-editor__actions">
        <button type="button" className="blog-editor__cancel" disabled={saving} onClick={() => navigate('/blog')}>Cancel</button>
        <button type="button" className="blog-editor__draft" disabled={saving} onClick={() => void submit('draft')}>Save draft</button>
        <button type="button" className="blog-editor__publish" disabled={saving} onClick={() => void submit('published')}><Save size={16} /> {saving ? 'Saving...' : status === 'published' ? 'Save & publish' : 'Publish blog'}</button>
      </footer>
    </main>
  );
}
