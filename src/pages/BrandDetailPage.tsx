import React from 'react';
import { Edit } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import useResourceItem from '../hooks/useResourceItem';
import { resolveAdminAssetUrl } from '../lib/assetUrl';

export default function BrandDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { item, loading, error } = useResourceItem('brands', id);
  const brand = item as any;
  if (loading) return <div className="p-6 text-sm text-muted-foreground">Loading brand...</div>;
  if (error) return <div className="m-6 rounded-3xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div>;
  if (!brand) return <div className="m-6 rounded-3xl border border-divider bg-white p-8 text-center">Brand not found.</div>;
  const images = Array.isArray(brand.images) ? brand.images : [];
  const subCategory = brand.subCategory;
  const materials = Array.isArray(brand.materials) ? brand.materials : [];

  return (
    <div className="space-y-5 p-4 md:p-6">
      <div className="flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-widest text-primary">Brand Portfolio</p><h1 className="mt-1 text-2xl font-bold text-charcoal">{brand.name}</h1></div><button className="inline-flex items-center gap-2 rounded-2xl bg-primary px-4 py-2 text-sm font-semibold text-white" onClick={() => navigate(`/brands/${brand.id}/edit`)}><Edit className="h-4 w-4" /> Edit</button></div>
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-3xl border border-divider bg-white p-5 lg:col-span-2"><h2 className="mb-4 text-sm font-bold uppercase tracking-widest">Basic Information</h2><dl className="grid gap-3 sm:grid-cols-2"><Row label="Name" value={brand.name} /><Row label="Slug" value={brand.slug} /><Row label="Experience" value={brand.experience} /><Row label="Order" value={brand.order} /><Row label="Created" value={formatDate(brand.createdAt)} /><Row label="Updated" value={formatDate(brand.updatedAt)} /><Row label="ID" value={brand.id} /></dl></div>
        <div className="rounded-3xl border border-divider bg-white p-5"><h2 className="mb-4 text-sm font-bold uppercase tracking-widest">Description</h2><p className="whitespace-pre-wrap text-sm leading-6 text-charcoal-light">{brand.description || 'No description available.'}</p></div>
      </section>
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-3xl border border-divider bg-white p-5"><h2 className="mb-4 text-sm font-bold uppercase tracking-widest">Subcategory</h2>{subCategory ? <button className="w-full rounded-2xl border border-divider p-4 text-left" onClick={() => subCategory.id && navigate(`/subcategories/${subCategory.id}`)}><p className="font-semibold">{typeof subCategory === 'object' ? subCategory.name : subCategory}</p>{typeof subCategory === 'object' && subCategory.slug && <p className="text-xs text-muted-foreground">/{subCategory.slug}</p>}</button> : <p className="text-sm text-muted-foreground">No subcategory assigned.</p>}</div>
        <div className="rounded-3xl border border-divider bg-white p-5"><h2 className="mb-4 text-sm font-bold uppercase tracking-widest">Materials</h2>{materials.length ? <ul className="space-y-2">{materials.map((material: any, index: number) => <li key={material.id || material._id || index} className="rounded-2xl border border-divider p-3 text-sm">{typeof material === 'object' ? `${material.name || '-'}${material.slug ? ` (${material.slug})` : ''}` : String(material)}</li>)}</ul> : <p className="text-sm text-muted-foreground">No materials assigned.</p>}</div>
      </section>
      <section className="rounded-3xl border border-divider bg-white p-5"><h2 className="mb-4 text-sm font-bold uppercase tracking-widest">Brand Images</h2>{images.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{images.map((image: any) => <article key={image.id} className="overflow-hidden rounded-3xl border border-divider"><img src={resolveAdminAssetUrl(image.url)} alt={image.alt || brand.name} className="h-44 w-full object-contain p-2" /><dl className="grid gap-2 p-3 text-xs"><Row label="Filename" value={image.filename} /><Row label="Alt" value={image.alt} /><Row label="Format" value={image.format} /><Row label="MIME" value={image.mimeType} /><Row label="Size" value={formatSize(image.size)} /><Row label="Dimensions" value={image.width || image.height ? `${image.width ?? '-'} x ${image.height ?? '-'}` : '-'} /><Row label="Order" value={image.order} /><Row label="Sort order" value={image.sortOrder} /><Row label="Primary" value={image.id === brand.primaryImageId || image.isPrimary ? 'Yes' : 'No'} /><Row label="Created" value={formatDate(image.createdAt)} /><div className="sm:col-span-2 break-all"><b>URL:</b> {image.url || '-'}</div></dl></article>)}</div> : <p className="text-sm text-muted-foreground">No images available.</p>}</section>
    </div>
  );
}
function Row({ label, value }: { label: string; value: unknown }) { return <div className="rounded-2xl bg-surface-subtle p-3"><dt className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{label}</dt><dd className="mt-1 break-words text-sm font-semibold">{value === null || value === undefined || value === '' ? '-' : String(value)}</dd></div>; }
function formatSize(value: unknown) { const bytes = Number(value || 0); return bytes ? `${(bytes / 1024).toFixed(1)} KB` : '-'; }
function formatDate(value: unknown) { if (!value) return '-'; const date = new Date(String(value)); return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString(); }
