import React from 'react';
import { ArrowLeft, Edit3, ExternalLink, Trash2, X } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import useResourceItem from '../hooks/useResourceItem';
import { useRepository } from '../repositories/RepositoryProvider';
import { useToast } from '../providers/ToastProvider';
import { resolveAdminAssetUrl } from '../lib/assetUrl';

const experienceLabel = (value: unknown) =>
  value === 'machine_components' ? 'Machine Components' : value === 'semi_finished' ? 'Semi Finished' : 'Not configured';

function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return 'Not configured';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value);
  return '';
}

function formatDate(value: unknown) {
  if (!value) return 'Not configured';
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? 'Not configured' : date.toLocaleString();
}

function formatSize(value: unknown) {
  const bytes = Number(value || 0);
  if (!bytes) return 'Not configured';
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(2)} MB` : `${(bytes / 1024).toFixed(1)} KB`;
}

function ValueRow({ label, value }: { label: string; value: unknown }) {
  const text = displayValue(value);
  return (
    <div className="rounded-2xl bg-surface-subtle p-3">
      <dt className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words text-sm font-semibold text-charcoal">{text || 'Not configured'}</dd>
    </div>
  );
}

function NestedValue({ value }: { value: unknown }) {
  if (Array.isArray(value)) {
    return <div className="space-y-2">{value.length ? value.map((entry, index) => <div key={index} className="rounded-xl border border-divider bg-white p-3"><NestedValue value={entry} /></div>) : <p className="text-sm text-muted-foreground">Empty array</p>}</div>;
  }
  if (value && typeof value === 'object') {
    return <dl className="grid gap-2 sm:grid-cols-2">{Object.entries(value as Record<string, unknown>).map(([key, entry]) => <div key={key} className="rounded-xl border border-divider bg-white p-3"><dt className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{key}</dt><dd className="mt-1 break-words text-sm text-charcoal"><NestedValue value={entry} /></dd></div>)}</dl>;
  }
  return <>{displayValue(value)}</>;
}

export default function SubcategoryDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const repository = useRepository();
  const toast = useToast();
  const { item, loading, error } = useResourceItem('subcategories', id);
  const [lightbox, setLightbox] = React.useState<any>(null);
  const subcategory = item as any;

  const remove = async () => {
    if (!subcategory || !window.confirm(`Delete subcategory "${subcategory.name}"?`)) return;
    try {
      await repository.delete('subcategories', [subcategory.id]);
      toast.push('Subcategory deleted.', 'success');
      navigate('/subcategories');
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'Unable to delete subcategory.', 'error');
    }
  };

  if (loading) return <div className="p-6"><div className="h-64 animate-pulse rounded-[28px] border border-divider bg-white" /></div>;
  if (error) return <div className="m-6 rounded-[28px] border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error}</div>;
  if (!subcategory) return <div className="m-6 rounded-[28px] border border-divider bg-white p-10 text-center text-sm">Subcategory not found.</div>;

  const categoryObject = subcategory.category && typeof subcategory.category === 'object' ? subcategory.category : null;
  const categoryName = subcategory.categoryName || categoryObject?.name || (typeof subcategory.category === 'string' ? subcategory.category : 'Not configured');
  const categoryId = subcategory.categoryId || categoryObject?.id || categoryObject?._id || (typeof subcategory.category === 'string' ? subcategory.category : '');
  const images = Array.isArray(subcategory.images) ? [...subcategory.images].sort((a: any, b: any) => Number(a.order ?? a.sortOrder ?? 0) - Number(b.order ?? b.sortOrder ?? 0)) : [];
  const descriptions = Array.isArray(subcategory.descriptionArray)
    ? subcategory.descriptionArray
    : Array.isArray(subcategory.description)
      ? subcategory.description
      : subcategory.description ? [String(subcategory.description)] : [];
  const materials = Array.isArray(subcategory.materials) ? subcategory.materials : [];
  const applications = Array.isArray(subcategory.applications) ? subcategory.applications : [];
  const downloads = subcategory.downloadRecords ? subcategory.downloadRecords : (Array.isArray(subcategory.downloads) ? subcategory.downloads : []);
  const technical = Array.isArray(subcategory.technicalCharacteristics) ? subcategory.technicalCharacteristics : [];
  const specs = subcategory.specifications && typeof subcategory.specifications === 'object' ? subcategory.specifications : {};
  const seo = subcategory.seo && typeof subcategory.seo === 'object' ? subcategory.seo : {};

  const knownKeys = new Set([
    'id', '_id', 'name', 'slug', 'category', 'categoryName', 'categoryId', 'experience', 'order',
    'description', 'descriptionArray', 'heroTitle', 'heroSubtitle', 'images', 'primaryImageId',
    'materials', 'applications', 'downloads', 'downloadRecords', 'technicalCharacteristics',
    'specifications', 'seo', 'createdAt', 'updatedAt', '__v',
  ]);
  const additionalEntries = Object.entries(subcategory).filter(([key]) => !knownKeys.has(key));

  return (
    <div className="min-w-0 space-y-5 p-4 md:p-6">
      <nav className="flex flex-wrap items-center gap-2 text-xs font-semibold text-muted-foreground">
        <button type="button" onClick={() => navigate('/dashboard')} className="hover:text-primary">Admin</button>
        <span>/</span>
        <button type="button" onClick={() => navigate('/subcategories')} className="hover:text-primary">Subcategories</button>
        <span>/</span>
        <span className="text-charcoal">{subcategory.name}</span>
      </nav>

      <header className="flex flex-col gap-4 rounded-[28px] border border-divider bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,0.04)] md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary">Subcategory Record</p>
          <h1 className="mt-1 break-words text-3xl font-bold tracking-tight text-charcoal">{subcategory.name}</h1>
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-surface-subtle px-3 py-1 font-bold text-charcoal">/{subcategory.slug || '-'}</span>
            <span className="rounded-full bg-cyan-50 px-3 py-1 font-bold text-cyan-800">{categoryName}</span>
            <span className="rounded-full bg-slate-100 px-3 py-1 font-bold text-slate-700">{experienceLabel(subcategory.experience)}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => navigate('/subcategories')} className="inline-flex h-10 items-center gap-2 rounded-2xl border border-divider px-3 text-sm font-semibold hover:bg-surface-subtle"><ArrowLeft className="h-4 w-4" /> Back</button>
          <button type="button" onClick={() => navigate(`/subcategories/${subcategory.id}/edit`)} className="inline-flex h-10 items-center gap-2 rounded-2xl bg-primary px-4 text-sm font-bold text-white"><Edit3 className="h-4 w-4" /> Edit</button>
          <button type="button" onClick={() => void remove()} className="inline-flex h-10 items-center gap-2 rounded-2xl border border-red-200 px-3 text-sm font-bold text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /> Delete</button>
        </div>
      </header>

      <div className="grid gap-5 xl:grid-cols-[1.45fr_0.55fr]">
        <section className="rounded-[28px] border border-divider bg-white p-5">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-charcoal">Overview</h2>
          <dl className="grid gap-px overflow-hidden rounded-2xl bg-divider sm:grid-cols-2">
            <ValueRow label="Name" value={subcategory.name} />
            <ValueRow label="Slug" value={`/${subcategory.slug}`} />
            <ValueRow label="Parent category" value={categoryName} />
            <ValueRow label="Category ID" value={categoryId} />
            <ValueRow label="Experience" value={experienceLabel(subcategory.experience)} />
            <ValueRow label="Display order" value={subcategory.order} />
          </dl>
          <h3 className="mt-5 text-xs font-bold uppercase tracking-widest text-muted-foreground">Description</h3>
          {descriptions.length ? <div className="mt-2 space-y-2">{descriptions.map((entry: string, index: number) => <p key={index} className="rounded-2xl bg-surface-subtle p-3 text-sm leading-6 text-charcoal-light">{entry}</p>)}</div> : <p className="mt-2 rounded-2xl bg-surface-subtle p-3 text-sm text-muted-foreground">Not configured</p>}
        </section>

        <section className="rounded-[28px] border border-divider bg-white p-5">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-charcoal">Hero Section</h2>
          <dl className="space-y-3">
            <ValueRow label="Hero title" value={subcategory.heroTitle} />
            <ValueRow label="Hero subtitle" value={subcategory.heroSubtitle} />
          </dl>
        </section>
      </div>

      <section className="rounded-[28px] border border-divider bg-white p-5">
        <div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-bold uppercase tracking-widest text-charcoal">Image Gallery</h2><span className="rounded-full bg-surface-subtle px-3 py-1 text-xs font-bold">{images.length} images</span></div>
        {images.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {images.map((image: any) => {
              const primary = image.id === subcategory.primaryImageId || image.isPrimary;
              return (
                <article key={image.id} className={`overflow-hidden rounded-[24px] border ${primary ? 'border-primary ring-2 ring-primary/10' : 'border-divider'}`}>
                  <button type="button" onClick={() => setLightbox(image)} className="block h-52 w-full bg-surface-subtle p-2"><img src={resolveAdminAssetUrl(image.url)} alt={image.alt || subcategory.name} className="h-full w-full object-contain" /></button>
                  <div className="p-3">
                    {primary && <span className="mb-2 inline-flex rounded-full bg-primary px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">Primary image</span>}
                    <dl className="grid gap-2 text-xs sm:grid-cols-2">
                      <ValueRow label="Filename" value={image.filename} /><ValueRow label="Alt text" value={image.alt} />
                      <ValueRow label="Format" value={image.format} /><ValueRow label="MIME type" value={image.mimeType} />
                      <ValueRow label="File size" value={formatSize(image.size)} /><ValueRow label="Dimensions" value={image.width || image.height ? `${image.width || '-'} x ${image.height || '-'}` : 'Not configured'} />
                      <ValueRow label="Order" value={image.order} /><ValueRow label="Sort order" value={image.sortOrder} />
                      <ValueRow label="Primary" value={primary ? 'Yes' : 'No'} /><ValueRow label="Created" value={formatDate(image.createdAt)} />
                    </dl>
                  </div>
                </article>
              );
            })}
          </div>
        ) : <div className="rounded-2xl border border-dashed border-divider py-14 text-center text-sm text-muted-foreground">No images available</div>}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-[28px] border border-divider bg-white p-5">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-charcoal">Materials</h2>
          {materials.length ? <div className="space-y-2">{materials.map((material: any, index: number) => <div key={material.id || material._id || index} className="rounded-2xl border border-divider p-3">{typeof material === 'object' ? <><p className="font-bold text-charcoal">{material.name || 'Unnamed material'}</p><p className="mt-1 text-xs text-muted-foreground">/{material.slug || '-'} · Brand: {material.brand?.name || material.brand || 'Not configured'}</p>{material.path && <p className="mt-1 text-xs text-primary">{material.path}</p>}</> : <p className="text-sm">{String(material)}</p>}</div>)}</div> : <p className="rounded-2xl bg-surface-subtle p-4 text-sm text-muted-foreground">No materials associated.</p>}
        </section>
        <section className="rounded-[28px] border border-divider bg-white p-5">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-charcoal">Applications</h2>
          {applications.length ? <div className="grid gap-2 sm:grid-cols-2">{applications.map((application: any, index: number) => <div key={index} className="rounded-2xl bg-surface-subtle p-3 text-sm font-semibold text-charcoal"><NestedValue value={application} /></div>)}</div> : <p className="rounded-2xl bg-surface-subtle p-4 text-sm text-muted-foreground">No applications configured.</p>}
        </section>
      </div>

      <section className="rounded-[28px] border border-divider bg-white p-5">
        <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-charcoal">Downloads</h2>
        {downloads.length ? <div className="grid gap-3 md:grid-cols-2">{downloads.map((download: any, index: number) => <div key={index} className="rounded-2xl border border-divider p-4"><p className="font-bold text-charcoal">{download.title || download.name || download.label || `Download ${index + 1}`}</p><NestedValue value={download.description} /><p className="mt-2 break-all text-xs text-muted-foreground">{download.url || download.file || 'No URL configured'}</p>{(download.url || download.file) && <a href={resolveAdminAssetUrl(download.url || download.file)} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-primary"><ExternalLink className="h-3.5 w-3.5" /> Open download</a>}</div>)}</div> : <p className="rounded-2xl bg-surface-subtle p-4 text-sm text-muted-foreground">No downloads configured.</p>}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-[28px] border border-divider bg-white p-5">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-charcoal">Technical Characteristics</h2>
          {technical.length ? <div className="space-y-2">{technical.map((entry: any, index: number) => <div key={index} className="rounded-2xl bg-surface-subtle p-3 text-sm text-charcoal"><NestedValue value={entry} /></div>)}</div> : <p className="rounded-2xl bg-surface-subtle p-4 text-sm text-muted-foreground">No technical characteristics configured.</p>}
        </section>
        <section className="rounded-[28px] border border-divider bg-white p-5">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-charcoal">Specifications</h2>
          {Object.keys(specs).length ? <NestedValue value={specs} /> : <p className="rounded-2xl bg-surface-subtle p-4 text-sm text-muted-foreground">No specifications configured.</p>}
        </section>
      </div>

      <section className="rounded-[28px] border border-divider bg-white p-5">
        <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-charcoal">SEO Information</h2>
        <dl className="grid gap-3 sm:grid-cols-2"><ValueRow label="Meta title" value={seo.metaTitle} /><ValueRow label="Meta description" value={seo.metaDescription} /><ValueRow label="Canonical path" value={seo.canonicalPath} /></dl>
        <div className="mt-3"><p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Keywords</p><div className="mt-2 flex flex-wrap gap-2">{Array.isArray(seo.keywords) && seo.keywords.length ? seo.keywords.map((keyword: string, index: number) => <span key={index} className="rounded-full bg-cyan-50 px-3 py-1 text-xs font-bold text-cyan-800">{keyword}</span>) : <span className="text-sm text-muted-foreground">Not configured</span>}</div></div>
      </section>

      <section className="rounded-[28px] border border-divider bg-white p-5">
        <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-charcoal">Metadata</h2>
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><ValueRow label="MongoDB ID" value={subcategory.id || subcategory._id} /><ValueRow label="Created date" value={formatDate(subcategory.createdAt)} /><ValueRow label="Updated date" value={formatDate(subcategory.updatedAt)} /><ValueRow label="Version" value={subcategory.__v} /></dl>
        {additionalEntries.length > 0 && <div className="mt-5"><h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-muted-foreground">Additional returned fields</h3><dl className="grid gap-3 sm:grid-cols-2"><NestedAdditional entries={additionalEntries} /></dl></div>}
      </section>

      {lightbox && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4" role="dialog" aria-modal="true" onClick={() => setLightbox(null)}><button type="button" onClick={() => setLightbox(null)} className="absolute right-5 top-5 rounded-full bg-white p-2 text-charcoal" aria-label="Close preview"><X className="h-5 w-5" /></button><img src={resolveAdminAssetUrl(lightbox.url)} alt={lightbox.alt || subcategory.name} className="max-h-[85vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl" /></div>}
    </div>
  );
}

function NestedAdditional({ entries }: { entries: Array<[string, unknown]> }) {
  return <>{entries.map(([key, value]) => <div key={key} className="rounded-2xl bg-surface-subtle p-3"><dt className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{key}</dt><dd className="mt-1 break-words text-sm text-charcoal"><NestedValue value={value} /></dd></div>)}</>;
}
