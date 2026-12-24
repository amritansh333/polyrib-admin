import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, Pencil, Plus, RefreshCw, Search, Trash2 } from 'lucide-react';
import {
  deleteAdminBlog,
  listAdminBlogs,
  listAdminBlogCategories,
  type AdminBlogListItem,
} from '../lib/adminBlogApi';
import { BLOG_FALLBACK_IMAGE, resolveBlogImageUrl } from '../lib/assetUrl';
import { useToast } from '../providers/ToastProvider';
import '../styles/blog-cms.css';

function formatDate(value?: string) {
  if (!value) return 'No publication date';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'No publication date'
    : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function BlogListPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [blogs, setBlogs] = React.useState<AdminBlogListItem[]>([]);
  const [categories, setCategories] = React.useState<string[]>([]);
  const [query, setQuery] = React.useState('');
  const [status, setStatus] = React.useState('all');
  const [category, setCategory] = React.useState('all');
  const [sort, setSort] = React.useState('publishedAt:desc');
  const [page, setPage] = React.useState(1);
  const [meta, setMeta] = React.useState({ total: 0, pages: 1 });
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [actionId, setActionId] = React.useState('');

  const refresh = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await listAdminBlogs({
        query: query.trim() || undefined,
        status: status === 'all' ? undefined : status,
        category: category === 'all' ? undefined : category,
        sort,
        page,
        limit: 20,
      });
      setBlogs(result.items);
      setMeta({ total: result.meta.total, pages: result.meta.pages });
    } catch {
      setBlogs([]);
      setError('Unable to load blog posts.');
    } finally {
      setLoading(false);
    }
  }, [category, page, query, sort, status]);

  React.useEffect(() => {
    void listAdminBlogCategories().then(setCategories).catch(() => setCategories([]));
  }, []);

  React.useEffect(() => {
    const timeout = window.setTimeout(() => void refresh(), 180);
    return () => window.clearTimeout(timeout);
  }, [refresh]);

  const publishedCount = blogs.filter((blog) => blog.status === 'Published').length;
  const draftCount = blogs.filter((blog) => blog.status === 'Draft').length;

  const runAction = async (id: string, action: () => Promise<unknown>, message: string) => {
    setActionId(id);
    try {
      await action();
      toast.push(message, 'success');
      await refresh();
    } catch {
      toast.push('The action could not be completed.', 'error');
    } finally {
      setActionId('');
    }
  };

  const removeBlog = (blog: AdminBlogListItem) => {
    if (!window.confirm(`Delete "${blog.title}"? This cannot be undone.`)) return;
    void runAction(blog.id, () => deleteAdminBlog(blog.id), 'Blog post deleted.');
  };

  return (
    <main className="blog-cms">
      <header className="blog-cms__header">
        <div>
          <button className="blog-cms__back" type="button" onClick={() => navigate('/dashboard')}>
            <ArrowLeft size={16} /> Admin
          </button>
          <p className="blog-cms__eyebrow">Editorial workspace</p>
          <h1>Blogs</h1>
          <p className="blog-cms__lede">Create and manage complete articles for the website.</p>
        </div>
        <button className="blog-cms__button blog-cms__button--primary" type="button" onClick={() => navigate('/blog/new')}>
          <Plus size={18} /> New blog
        </button>
      </header>

      <section className="blog-cms__stats" aria-label="Blog statistics">
        <div><span>Total articles</span><strong>{meta.total}</strong></div>
        <div><span>Published</span><strong>{publishedCount}</strong></div>
        <div><span>Drafts</span><strong>{draftCount}</strong></div>
      </section>

      <section className="blog-cms__toolbar" aria-label="Blog filters">
        <label className="blog-cms__search">
          <Search size={17} />
          <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search title, slug, category, or tag" />
        </label>
        <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} aria-label="Filter by status">
          <option value="all">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
        <select value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }} aria-label="Filter by category">
          <option value="all">All categories</option>
          {categories.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort blogs">
          <option value="publishedAt:desc">Publication: newest</option>
          <option value="publishedAt:asc">Publication: oldest</option>
          <option value="updatedAt:desc">Recently updated</option>
          <option value="title:asc">Title: A-Z</option>
          <option value="title:desc">Title: Z-A</option>
        </select>
        <button className="blog-cms__icon-button" type="button" onClick={() => void refresh()} title="Refresh" aria-label="Refresh">
          <RefreshCw size={17} />
        </button>
      </section>

      {loading ? (
        <div className="blog-cms__grid">{[0, 1, 2, 3].map((item) => <div className="blog-cms__card-skeleton" key={item} />)}</div>
      ) : error ? (
        <div className="blog-cms__empty"><h2>Unable to load posts</h2><p>{error}</p></div>
      ) : blogs.length === 0 ? (
        <div className="blog-cms__empty"><h2>No blog posts found</h2><p>Adjust your filters or create a new article.</p></div>
      ) : (
        <>
          <section className="blog-cms__grid" aria-label="Blog articles">
            {blogs.map((blog) => {
              const published = blog.status === 'Published';
              return (
                <article className="blog-cms__card" key={blog.id}>
                  <button className="blog-cms__card-image" type="button" onClick={() => navigate(`/blog/${blog.id}`)} aria-label={`View ${blog.title}`}>
                    <img
                      src={blog.image ? resolveBlogImageUrl(blog.image) : BLOG_FALLBACK_IMAGE}
                      alt={blog.title}
                      onError={(event) => { event.currentTarget.src = BLOG_FALLBACK_IMAGE; }}
                    />
                    <span className={`blog-cms__status blog-cms__status--${published ? 'published' : 'draft'}`}>{published ? 'Published' : 'Draft'}</span>
                  </button>
                  <div className="blog-cms__card-body">
                    <p className="blog-cms__category">{blog.category || 'Uncategorized'} · {blog.type}</p>
                    <h2><button type="button" onClick={() => navigate(`/blog/${blog.id}`)}>{blog.title}</button></h2>
                    <p className="blog-cms__excerpt">{blog.excerpt || 'No excerpt available.'}</p>
                    <p className="blog-cms__slug">/{blog.slug}</p>
                    <div className="blog-cms__tags">
                      {blog.tags.slice(0, 3).map((tag) => <span key={tag}>{tag}</span>)}
                    </div>
                    <div className="blog-cms__meta">
                      <span>{formatDate(published ? blog.publishedAt : blog.updatedAt)}</span>
                      <span>{blog.readTime || 'Read time not set'}</span>
                    </div>
                    <div className="blog-cms__card-actions">
                      <button type="button" onClick={() => navigate(`/blog/${blog.id}`)}><Eye size={15} /> View</button>
                      <button type="button" onClick={() => navigate(`/blog/${blog.id}/edit`)}><Pencil size={15} /> Edit</button>
                      <button type="button" className="blog-cms__card-actions--danger" disabled={actionId === blog.id} onClick={() => removeBlog(blog)}><Trash2 size={15} /> Delete</button>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
          {meta.pages > 1 && (
            <nav className="blog-cms__pagination" aria-label="Blog pages">
              <button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button>
              <span>Page {page} of {meta.pages}</span>
              <button type="button" disabled={page >= meta.pages} onClick={() => setPage((value) => value + 1)}>Next</button>
            </nav>
          )}
        </>
      )}
    </main>
  );
}
