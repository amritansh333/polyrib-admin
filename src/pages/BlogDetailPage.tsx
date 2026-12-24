import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Pencil, Trash2, X } from 'lucide-react';
import { deleteAdminBlog, getAdminBlog, type AdminBlogDetail } from '../lib/adminBlogApi';
import { BLOG_FALLBACK_IMAGE, resolveBlogImageUrl } from '../lib/assetUrl';
import { useToast } from '../providers/ToastProvider';
import type { EntityImage } from '../types/admin';
import '../styles/blog-cms.css';

function formatDate(value?: string, withTime = false) {
  if (!value) return 'Not set';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not set';
  return date.toLocaleString('en-US', withTime
    ? { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }
    : { month: 'long', day: 'numeric', year: 'numeric' });
}

function formatSize(size?: number) {
  if (!size) return 'Unknown';
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function ImagePreview({ image, title, onOpen }: { image: EntityImage; title: string; onOpen: (src: string, alt: string) => void }) {
  const [failed, setFailed] = React.useState(false);
  const src = failed ? BLOG_FALLBACK_IMAGE : resolveBlogImageUrl(image.url);
  return (
    <button className="blog-detail__gallery-card" type="button" onClick={() => onOpen(src, image.alt || title)}>
      <img src={src} alt={image.alt || title} onError={() => setFailed(true)} />
      <div>
        <strong>{image.filename || 'Untitled image'}</strong>
        {image.isPrimary && <span className="blog-detail__primary">Primary</span>}
        <span>{image.width && image.height ? `${image.width} × ${image.height}` : 'Dimensions unavailable'} · {image.format || 'Format unavailable'}</span>
        <span>{formatSize(image.size)} · Order {typeof image.order === 'number' ? image.order + 1 : 'N/A'}</span>
        {image.alt && <em>{image.alt}</em>}
      </div>
    </button>
  );
}

export default function BlogDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [blog, setBlog] = React.useState<AdminBlogDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [modal, setModal] = React.useState<{ src: string; alt: string } | null>(null);

  React.useEffect(() => {
    if (!id) return;
    setLoading(true);
    getAdminBlog(id).then(setBlog).catch(() => setError('Unable to load this blog post.')).finally(() => setLoading(false));
  }, [id]);

  const remove = async () => {
    if (!blog || !window.confirm(`Delete "${blog.title}"? This cannot be undone.`)) return;
    try {
      await deleteAdminBlog(blog.id);
      toast.push('Blog post deleted.', 'success');
      navigate('/blog');
    } catch {
      toast.push('Unable to delete the blog post.', 'error');
    }
  };

  if (loading) return <main className="blog-detail"><div className="blog-detail__loading" /></main>;
  if (error || !blog) return (
    <main className="blog-detail"><div className="blog-detail__empty"><h1>Blog unavailable</h1><p>{error || 'The requested post could not be found.'}</p><button type="button" onClick={() => navigate('/blog')}>Back to blogs</button></div></main>
  );

  const published = blog.status === 'Published';
  const primary = blog.primaryImageId ? blog.images.find((image) => image.id === blog.primaryImageId) : blog.images.find((image) => image.isPrimary);
  const primaryImage = primary || blog.images[0];
  const featuredSrc = primaryImage?.url ? resolveBlogImageUrl(primaryImage.url) : BLOG_FALLBACK_IMAGE;

  return (
    <main className="blog-detail">
      <header className="blog-detail__header">
        <button className="blog-detail__back" type="button" onClick={() => navigate('/blog')}><ArrowLeft size={16} /> Back to blogs</button>
        <div className="blog-detail__title-row">
          <div>
            <p className="blog-detail__eyebrow">{blog.category} · {blog.type}</p>
            <h1>{blog.title}</h1>
            <p className="blog-detail__slug">/{blog.slug}</p>
          </div>
          <div className="blog-detail__actions">
            {published && <button type="button" className="blog-detail__secondary" onClick={() => window.open(`/blog/${blog.slug}`, '_blank')}><ExternalLink size={16} /> Preview</button>}
            <button type="button" className="blog-detail__primary" onClick={() => navigate(`/blog/${id}/edit`)}><Pencil size={16} /> Edit</button>
            <button type="button" className="blog-detail__danger" onClick={() => void remove()}><Trash2 size={16} /> Delete</button>
          </div>
        </div>
      </header>

      <article className="blog-detail__layout">
        <aside className="blog-detail__rail">
          <section className="blog-detail__panel">
            <div className={`blog-detail__status ${published ? 'is-published' : 'is-draft'}`}>{published ? 'Published' : 'Draft'}</div>
            <dl>
              <div><dt>Category</dt><dd>{blog.category || 'Not set'}</dd></div>
              <div><dt>Type</dt><dd>{blog.type}</dd></div>
              <div><dt>Read time</dt><dd>{blog.readTimeMinutes} minutes</dd></div>
              <div><dt>Published</dt><dd>{formatDate(blog.publishedAt)}</dd></div>
              <div><dt>Created</dt><dd>{formatDate(blog.createdAt, true)}</dd></div>
              <div><dt>Updated</dt><dd>{formatDate(blog.updatedAt, true)}</dd></div>
            </dl>
          </section>
          {blog.tags.length > 0 && (
            <section className="blog-detail__panel">
              <h2>Tags</h2>
              <div className="blog-detail__tags">{blog.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
            </section>
          )}
          <section className="blog-detail__panel">
            <h2>SEO</h2>
            <dl className="blog-detail__seo">
              <div><dt>Meta title</dt><dd>{blog.seo?.metaTitle || 'Not set'}</dd></div>
              <div><dt>Meta description</dt><dd>{blog.seo?.metaDescription || 'Not set'}</dd></div>
              {blog.seo?.keywords?.length > 0 && <div><dt>Keywords</dt><dd className="blog-detail__tags">{blog.seo.keywords.map((keyword) => <span key={keyword}>{keyword}</span>)}</dd></div>}
            </dl>
          </section>
        </aside>

        <div className="blog-detail__content">
          <section className="blog-detail__overview">
            <p className="blog-detail__label">Article overview</p>
            <p className="blog-detail__excerpt">{blog.excerpt || 'No excerpt available.'}</p>
            {blog.intro && <p className="blog-detail__intro">{blog.intro}</p>}
          </section>

          {primaryImage && (
            <section className="blog-detail__featured">
              <button type="button" onClick={() => setModal({ src: featuredSrc, alt: primaryImage.alt || blog.title })}>
                <img src={featuredSrc} alt={primaryImage.alt || blog.title} onError={(event) => { event.currentTarget.src = BLOG_FALLBACK_IMAGE; }} />
              </button>
              <div>
                <strong>{primaryImage.filename || 'Featured image'}</strong>
                <span>{primaryImage.alt || 'No alt text'} · {primaryImage.width && primaryImage.height ? `${primaryImage.width} × ${primaryImage.height}` : 'Dimensions unavailable'} · {primaryImage.format || 'Format unavailable'} · {formatSize(primaryImage.size)}</span>
              </div>
            </section>
          )}

          {blog.keyTakeaways.length > 0 && (
            <section className="blog-detail__takeaways">
              <p className="blog-detail__label">Key takeaways</p>
              <div>{blog.keyTakeaways.map((takeaway, index) => <article key={`${takeaway}-${index}`}><span>{String(index + 1).padStart(2, '0')}</span><p>{takeaway}</p></article>)}</div>
            </section>
          )}

          {blog.sections.length > 0 && (
            <section className="blog-detail__article">
              <p className="blog-detail__label">Complete article</p>
              {blog.sections.map((section, index) => (
                <section key={`${section.heading}-${index}`}>
                  <h2>{section.heading || `Section ${index + 1}`}</h2>
                  {section.paragraphs.map((paragraph, paragraphIndex) => <p key={paragraphIndex}>{paragraph}</p>)}
                  {section.bullets.length > 0 && <ul>{section.bullets.map((bullet, bulletIndex) => <li key={bulletIndex}>{bullet}</li>)}</ul>}
                </section>
              ))}
            </section>
          )}

          {blog.images.length > 0 && (
            <section className="blog-detail__gallery">
              <p className="blog-detail__label">Image gallery</p>
              <div>{blog.images.map((image) => <ImagePreview key={image.id} image={{ ...image, isPrimary: image.id === blog.primaryImageId || image.isPrimary }} title={blog.title} onOpen={(src, alt) => setModal({ src, alt })} />)}</div>
            </section>
          )}
        </div>
      </article>

      {modal && <div className="blog-detail__modal" role="dialog" aria-modal="true" onClick={() => setModal(null)}><button type="button" aria-label="Close preview" onClick={() => setModal(null)}><X size={20} /></button><img src={modal.src} alt={modal.alt} onClick={(event) => event.stopPropagation()} /></div>}
    </main>
  );
}
