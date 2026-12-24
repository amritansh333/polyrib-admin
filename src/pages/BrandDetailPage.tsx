import React from 'react';
import { ArrowLeft, Edit3, ExternalLink, Image as ImageIcon, Trash2, X } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import useResourceItem from '../hooks/useResourceItem';
import { useRepository } from '../repositories/RepositoryProvider';
import { useToast } from '../providers/ToastProvider';
import { resolveAdminAssetUrl } from '../lib/assetUrl';
import type { EntityImage } from '../types/admin';

export default function BrandDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const repository = useRepository();
  const toast = useToast();
  const { item, loading, error } = useResourceItem('brands', id);
  const [preview, setPreview] = React.useState<EntityImage | null>(null);
  const [deleting, setDeleting] = React.useState(false);
  const brand = item as any;

  const handleDelete = async () => {
    if (!id || !window.confirm(`Delete brand "${brand?.name || 'this brand'}"? This will remove the brand and its uploaded images.`)) return;
    setDeleting(true);
    try {
      await repository.delete('brands', [id]);
      toast.push('Brand deleted.', 'success');
      navigate('/brands');
    } catch (err: any) {
      toast.push(err?.message || 'Unable to delete brand.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <DetailState title="Loading brand..." />;
  if (error || !brand) return <DetailState title="Brand unavailable" detail={error || 'The requested brand could not be found.'} action={<button type="button" onClick={() => navigate('/brands')} className="brand-button-secondary"><ArrowLeft />Back to Brands</button>} />;

  const images = Array.isArray(brand.images) ? [...brand.images].sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0)) : [];
  const primaryImageId = brand.primaryImageId;
  const primaryImage = images.find((image) => String(image.id) === String(primaryImageId) || image.isPrimary) ?? images[0] ?? null;
  const subcategory = brand.subCategory && typeof brand.subCategory === 'object' ? brand.subCategory : null;
  const materials = Array.isArray(brand.materials) ? brand.materials : [];
  const descriptionEntries = Array.isArray(brand.descriptionArray) ? brand.descriptionArray : Array.isArray(brand.description) ? brand.description : brand.description ? [brand.description] : [];
  const formats = [...new Set(images.map((image) => String(image.format || image.mimeType || 'unknown').toLowerCase()).filter(Boolean))];
  const totalSize = images.reduce((sum, image) => sum + Number(image.size || 0), 0);

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
      <nav className="mb-3 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
        <button type="button" onClick={() => navigate('/dashboard')} className="hover:text-primary">Admin</button><span>/</span>
        <button type="button" onClick={() => navigate('/brands')} className="hover:text-primary">Brands</button><span>/</span>
        <span className="truncate text-primary">{brand.name}</span>
      </nav>
      <header className="mb-6 flex flex-col gap-4 border-b border-divider pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-primary">Brand Portfolio</p>
          <h1 className="mt-1 truncate text-3xl font-bold text-charcoal">{brand.name}</h1>
          <p className="mt-2 truncate font-mono text-xs text-primary">/{brand.slug}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => navigate('/brands')} className="brand-button-secondary"><ArrowLeft />Back to Brands</button>
          <button type="button" onClick={() => navigate(`/brands/${brand.id}/edit`)} className="brand-button-primary"><Edit3 />Edit Brand</button>
          <button type="button" disabled={deleting} onClick={() => void handleDelete()} className="brand-button-danger"><Trash2 />Delete</button>
        </div>
      </header>

      <div className="space-y-5">
        <section className="rounded-2xl border border-divider bg-white p-4 shadow-sm sm:p-5">
          <SectionHeading title="Brand Image Gallery" description={`${images.length} uploaded image${images.length === 1 ? '' : 's'}`} />
          {images.length ? (
            <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.8fr)]">
              <button type="button" onClick={() => setPreview(primaryImage)} className="relative h-[420px] overflow-hidden rounded-2xl border border-divider bg-surface-subtle text-left">
                <img src={resolveAdminAssetUrl(primaryImage.url)} alt={primaryImage.alt || brand.name} className="h-full w-full object-contain p-4" />
                {String(primaryImage.id) === String(primaryImageId) && <span className="absolute left-4 top-4 rounded-full bg-primary px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">Primary</span>}
              </button>
              <div className="grid max-h-[420px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 xl:grid-cols-2">
                {images.map((image) => {
                  const isPrimary = String(image.id) === String(primaryImageId) || image.isPrimary;
                  return (
                    <button key={image.id} type="button" onClick={() => setPreview(image)} className="group relative h-32 overflow-hidden rounded-xl border border-divider bg-surface-subtle text-left transition hover:border-primary/40">
                      <img src={resolveAdminAssetUrl(image.url)} alt={image.alt || image.filename} className="h-full w-full object-contain p-2" />
                      {isPrimary && <span className="absolute left-2 top-2 rounded-full bg-primary px-2 py-1 text-[9px] font-bold uppercase text-white">Primary</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-divider bg-surface-subtle">
              <div className="text-center text-muted-foreground"><ImageIcon className="mx-auto h-8 w-8" /><p className="mt-2 text-sm font-semibold">No brand images uploaded</p></div>
            </div>
          )}
        </section>

        <div className="grid gap-5 lg:grid-cols-2">
          <section className="rounded-2xl border border-divider bg-white p-4 shadow-sm sm:p-5">
            <SectionHeading title="General Information" />
            <dl className="grid gap-px overflow-hidden rounded-xl border border-divider bg-divider sm:grid-cols-2">
              <Info label="Brand Name" value={brand.name} wide />
              <Info label="Slug" value={brand.slug} mono />
              <Info label="Display Order" value={String(brand.order ?? 99)} />
              <Info label="Experience" value={brand.experience ? brand.experience.replace(/_/g, ' ') : 'Not specified'} />
            </dl>
            <div className="mt-4">
              <p className="text-[10px] font-bold uppercase tracking-widest text-primary">Description</p>
              {descriptionEntries.length ? (
                <div className="mt-2 space-y-2">{descriptionEntries.map((entry: string, index: number) => <p key={index} className="rounded-xl border border-divider bg-surface-subtle px-4 py-3 text-sm leading-6 text-charcoal-light">{entry}</p>)}</div>
              ) : <p className="mt-2 text-sm text-muted-foreground">No description available.</p>}
            </div>
          </section>

          <section className="rounded-2xl border border-divider bg-white p-4 shadow-sm sm:p-5">
            <SectionHeading title="Subcategory" />
            {subcategory ? (
              <button type="button" onClick={() => subcategory.id && navigate(`/subcategories/${subcategory.id}`)} className="flex w-full items-center justify-between rounded-xl border border-divider p-4 text-left transition hover:border-primary/40">
                <div><p className="font-bold text-charcoal">{subcategory.name || 'Unnamed subcategory'}</p><p className="mt-1 font-mono text-xs text-primary">/{subcategory.slug || '-'}</p></div>
                {subcategory.id && <ExternalLink className="h-4 w-4 text-primary" />}
              </button>
            ) : <p className="text-sm text-muted-foreground">No subcategory assigned.</p>}
          </section>
        </div>

        <section className="rounded-2xl border border-divider bg-white p-4 shadow-sm sm:p-5">
          <SectionHeading title="Associated Materials" description={`${materials.length} linked material${materials.length === 1 ? '' : 's'}`} />
          {materials.length ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {materials.map((material: any, index: number) => {
                const value = typeof material === 'object' ? material : { id: '', name: String(material), slug: '' };
                return (
                  <button key={String(value.id || value._id || index)} type="button" disabled={!value.id} onClick={() => value.id && navigate(`/materials/${value.id}`)} className="rounded-xl border border-divider p-4 text-left transition enabled:hover:border-primary/40 disabled:cursor-default">
                    <p className="font-bold text-charcoal">{value.name || 'Unnamed material'}</p>
                    {value.slug && <p className="mt-1 truncate font-mono text-xs text-primary">/{value.slug}</p>}
                  </button>
                );
              })}
            </div>
          ) : <p className="text-sm text-muted-foreground">No materials assigned.</p>}
        </section>

        <section className="rounded-2xl border border-divider bg-white p-4 shadow-sm sm:p-5">
          <SectionHeading title="Image Information" />
          <dl className="grid gap-px overflow-hidden rounded-xl border border-divider bg-divider sm:grid-cols-2 lg:grid-cols-4">
            <Info label="Total Images" value={String(images.length)} />
            <Info label="Primary Image" value={primaryImage?.filename || primaryImage?.alt || 'Not set'} />
            <Info label="Formats" value={formats.map((format) => format.toUpperCase()).join(', ') || 'None'} />
            <Info label="Total Storage" value={formatBytes(totalSize)} />
          </dl>
          {images.length > 0 && (
            <div className="mt-4 grid gap-3 lg:grid-cols-2">
              {images.map((image) => {
                const isPrimary = String(image.id) === String(primaryImageId) || image.isPrimary;
                return (
                  <article key={image.id} className="grid gap-3 rounded-xl border border-divider p-3 sm:grid-cols-[120px_minmax(0,1fr)]">
                    <button type="button" onClick={() => setPreview(image)} className="h-28 overflow-hidden rounded-lg bg-surface-subtle"><img src={resolveAdminAssetUrl(image.url)} alt={image.alt || image.filename} className="h-full w-full object-contain p-2" /></button>
                    <dl className="grid grid-cols-2 gap-2 text-xs">
                      <ImageMeta label="Filename" value={image.filename} />
                      <ImageMeta label="Alt Text" value={image.alt} />
                      <ImageMeta label="Format" value={image.format} />
                      <ImageMeta label="MIME" value={image.mimeType} />
                      <ImageMeta label="Size" value={formatBytes(image.size)} />
                      <ImageMeta label="Dimensions" value={image.width || image.height ? `${image.width || '-'} x ${image.height || '-'}` : '-'} />
                      <ImageMeta label="Order" value={String(image.order ?? image.sortOrder ?? 0)} />
                      <ImageMeta label="Primary" value={isPrimary ? 'Yes' : 'No'} />
                      <ImageMeta label="Created" value={formatDate(image.createdAt)} wide />
                    </dl>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-divider bg-white p-4 shadow-sm sm:p-5">
          <SectionHeading title="Metadata" />
          <dl className="grid gap-px overflow-hidden rounded-xl border border-divider bg-divider sm:grid-cols-2 lg:grid-cols-4">
            <Info label="Display Order" value={String(brand.order ?? 99)} />
            <Info label="MongoDB ID" value={String(brand.id || '-')} mono wide />
            <Info label="Created Date" value={formatDate(brand.createdAt)} />
            <Info label="Updated Date" value={formatDate(brand.updatedAt)} />
            {brand.__v !== undefined && <Info label="Document Version" value={String(brand.__v)} />}
          </dl>
        </section>
      </div>

      {preview && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-[100] flex items-center justify-center bg-charcoal/90 p-4" onClick={() => setPreview(null)}>
          <button type="button" aria-label="Close preview" onClick={() => setPreview(null)} className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white text-charcoal shadow-lg"><X /></button>
          <div className="max-h-[90vh] max-w-[90vw]" onClick={(event) => event.stopPropagation()}>
            <img src={resolveAdminAssetUrl(preview.url)} alt={preview.alt || preview.filename} className="max-h-[78vh] max-w-[90vw] object-contain" />
            <p className="mt-3 text-center text-sm font-semibold text-white">{preview.filename}</p>
          </div>
        </div>
      )}

      <DetailStyles />
    </div>
  );
}

function SectionHeading({ title, description }: { title: string; description?: string }) {
  return <div className="mb-4"><h2 className="text-lg font-bold text-charcoal">{title}</h2>{description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}</div>;
}
function Info({ label, value, mono, wide }: { label: string; value: unknown; mono?: boolean; wide?: boolean }) {
  return <div className={`bg-white p-4 ${wide ? 'sm:col-span-2' : ''}`}><dt className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{label}</dt><dd className={`mt-1 break-words text-sm font-semibold text-charcoal ${mono ? 'font-mono' : ''}`}>{value === null || value === undefined || value === '' ? '-' : String(value)}</dd></div>;
}
function ImageMeta({ label, value, wide }: { label: string; value: unknown; wide?: boolean }) {
  return <div className={wide ? 'col-span-2' : ''}><dt className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">{label}</dt><dd className="mt-0.5 break-words text-[11px] font-semibold text-charcoal">{value === null || value === undefined || value === '' ? '-' : String(value)}</dd></div>;
}
function DetailState({ title, detail, action }: { title: string; detail?: string; action?: React.ReactNode }) { return <div className="mx-auto max-w-lg px-4 py-16 text-center"><h1 className="text-xl font-bold text-charcoal">{title}</h1>{detail && <p className="mt-2 text-sm text-muted-foreground">{detail}</p>}{action && <div className="mt-4">{action}</div>}</div>; }
function formatBytes(value: unknown) { const bytes = Number(value || 0); if (!bytes) return '0 KB'; if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`; return `${(bytes / (1024 * 1024)).toFixed(2)} MB`; }
function formatDate(value: unknown) { if (!value) return '-'; const date = new Date(String(value)); return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString(); }
function DetailStyles() {
  return <style>{`
    .brand-button-primary,.brand-button-secondary,.brand-button-danger{display:inline-flex;height:2.5rem;align-items:center;justify-content:center;gap:.5rem;border-radius:.75rem;padding:0 1rem;font-size:.875rem;font-weight:700}
    .brand-button-primary{background:#279ECE;color:white}.brand-button-primary:hover{background:#218bb7}
    .brand-button-secondary{border:1px solid #dde5ea;color:#253746;background:white}.brand-button-secondary:hover{border-color:#279ECE66}
    .brand-button-danger{border:1px solid #fecaca;color:#dc2626;background:white}.brand-button-danger:hover{background:#fef2f2}
  `}</style>;
}
