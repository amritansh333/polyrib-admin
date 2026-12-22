import React from 'react';
import { Edit } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import useResourceItem from '../hooks/useResourceItem';
import { resolveAdminAssetUrl } from '../lib/assetUrl';

export default function CategoryDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { item, loading, error } = useResourceItem('categories', id);
  const category = item as any;

  if (loading) return <div className="p-6 text-sm text-muted-foreground">Loading category...</div>;
  if (error) return <div className="m-6 rounded-3xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div>;
  if (!category) return <div className="m-6 rounded-3xl border border-divider bg-white p-8 text-center">Category not found.</div>;
  const images = Array.isArray(category.images) ? category.images : [];

  return (
    <div className="space-y-5 p-4 md:p-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary">Catalog</p>
          <h1 className="mt-1 text-2xl font-bold text-charcoal">{category.name || 'Category'}</h1>
        </div>
        <button className="inline-flex items-center gap-2 rounded-2xl bg-primary px-4 py-2 text-sm font-semibold text-white" onClick={() => navigate(`/categories/${category.id}/edit`)}><Edit className="h-4 w-4" /> Edit</button>
      </div>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-3xl border border-divider bg-white p-5 lg:col-span-2">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-charcoal">Basic Information</h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            <Row label="Name" value={category.name} />
            <Row label="Slug" value={category.slug} />
            <Row label="Experience" value={experienceLabel(category.experience)} />
            <Row label="Order" value={category.order} />
            <Row label="Visible" value={category.isVisible === undefined ? '-' : String(category.isVisible)} />
            <Row label="Created" value={formatDate(category.createdAt)} />
            <Row label="Updated" value={formatDate(category.updatedAt)} />
            <Row label="ID" value={category.id} />
          </dl>
        </div>
        <div className="rounded-3xl border border-divider bg-white p-5">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-charcoal">Description</h2>
          <p className="whitespace-pre-wrap text-sm leading-6 text-charcoal-light">{category.description || 'No description available.'}</p>
        </div>
      </section>

      <section className="rounded-3xl border border-divider bg-white p-5">
        <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-charcoal">Images</h2>
        {images.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {images.map((image: any) => (
              <article key={image.id} className="overflow-hidden rounded-3xl border border-divider">
                <img src={resolveAdminAssetUrl(image.url)} alt={image.alt || category.name || 'Category'} className="h-44 w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                <dl className="grid gap-2 p-3 text-xs">
                  <Row label="Filename" value={image.filename} />
                  <Row label="Alt text" value={image.alt} />
                  <Row label="Format" value={image.format} />
                  <Row label="MIME" value={image.mimeType} />
                  <Row label="Size" value={formatSize(image.size)} />
                  <Row label="Dimensions" value={image.width || image.height ? `${image.width ?? '-'} x ${image.height ?? '-'}` : '-'} />
                  <Row label="Order" value={image.order} />
                  <Row label="Sort order" value={image.sortOrder} />
                  <Row label="Primary" value={image.id === category.primaryImageId || image.isPrimary ? 'Yes' : 'No'} />
                  <Row label="Created" value={formatDate(image.createdAt)} />
                  <div className="sm:col-span-2 break-all"><b>URL:</b> {image.url || '-'}</div>
                </dl>
              </article>
            ))}
          </div>
        ) : <p className="text-sm text-muted-foreground">No images available.</p>}
      </section>

      <section className="rounded-3xl border border-divider bg-white p-5">
        <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-charcoal">Associated Subcategories</h2>
        {Array.isArray(category.subCategories) && category.subCategories.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {category.subCategories.map((sub: any, index: number) => (
              <button key={sub.id || sub.slug || index} className="rounded-2xl border border-divider p-4 text-left" onClick={() => sub.id && navigate(`/subcategories/${sub.id}`)}>
                <p className="font-semibold text-charcoal">{sub.name || sub}</p>
                {sub.slug && <p className="mt-1 text-xs text-muted-foreground">/{sub.slug}</p>}
              </button>
            ))}
          </div>
        ) : <p className="text-sm text-muted-foreground">No subcategories available.</p>}
      </section>
    </div>
  );
}

function Row({ label, value }: { label: string; value: unknown }) {
  return <div className="rounded-2xl bg-surface-subtle p-3"><dt className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{label}</dt><dd className="mt-1 break-words text-sm font-semibold text-charcoal">{value === null || value === undefined || value === '' ? '-' : String(value)}</dd></div>;
}
function experienceLabel(value: unknown) { return value === 'machine_components' ? 'Machine Components' : value === 'semi_finished' ? 'Semi Finished' : '-'; }
function formatSize(value: unknown) { const bytes = Number(value || 0); return bytes ? `${(bytes / 1024).toFixed(bytes < 1024 * 1024 ? 1 : 2)} KB` : '-'; }
function formatDate(value: unknown) { if (!value) return '-'; const date = new Date(String(value)); return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString(); }
