import React from 'react';
import { ArrowLeft, Edit3, ExternalLink, Image as ImageIcon, Trash2, X } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import useResourceItem from '../hooks/useResourceItem';
import { useRepository } from '../repositories/RepositoryProvider';
import { useToast } from '../providers/ToastProvider';
import { resolveAdminAssetUrl } from '../lib/assetUrl';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const repository = useRepository();
  const toast = useToast();
  const { item, loading, error } = useResourceItem('products', id);
  const [lightbox, setLightbox] = React.useState<string | null>(null);

  if (loading) return <DetailSkeleton />;
  if (error) return <DetailState title="Unable to load product" description={error} />;
  if (!item) return <DetailState title="Product not found" description="The requested product is unavailable." />;

  const product = item as any;
  const images = Array.isArray(product.images) ? [...product.images].sort((a, b) => Number(a.order ?? a.sortOrder ?? 0) - Number(b.order ?? b.sortOrder ?? 0)) : [];
  const primary = images.find((image: any) => image.id === product.primaryImageId) || images.find((image: any) => image.isPrimary) || images[0];
  const seo = product.seo && typeof product.seo === 'object' ? product.seo : {};
  const machine = product.machineComponentData && typeof product.machineComponentData === 'object' ? product.machineComponentData : {};

  const remove = async () => {
    if (!window.confirm(`Delete product "${product.name}"? This cannot be undone.`)) return;
    try {
      await repository.delete('products', [String(product.id)]);
      toast.push('Product deleted.', 'success');
      navigate('/products');
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'Unable to delete product.', 'error');
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
      <header className="mb-6 flex flex-col gap-4 border-b border-divider pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <button type="button" onClick={() => navigate('/products')} className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary"><ArrowLeft className="h-4 w-4" /> Back to Products</button>
          <div className="flex flex-wrap items-center gap-3"><h1 className="truncate text-3xl font-bold tracking-tight text-charcoal">{product.name}</h1><ExperienceBadge value={product.experience} /></div>
          <p className="mt-1 text-sm text-primary">/{product.slug}</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={remove} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-red-200 px-4 text-sm font-bold text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /> Delete</button>
          <button type="button" onClick={() => navigate(`/products/${product.id}/edit`)} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-white hover:bg-primary/90"><Edit3 className="h-4 w-4" /> Edit Product</button>
        </div>
      </header>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,.45fr)]">
        <Section title="Product Overview" accent="01">
          <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
            <div>
              {primary?.url ? <button type="button" onClick={() => setLightbox(resolveAdminAssetUrl(primary.url))} className="block h-72 w-full overflow-hidden rounded-2xl border border-divider bg-surface-subtle"><img src={resolveAdminAssetUrl(primary.url)} alt={primary.alt || product.name} className="h-full w-full object-contain p-2" /></button> : <div className="flex h-72 items-center justify-center rounded-2xl border border-divider bg-surface-subtle"><ImageIcon className="h-10 w-10 text-muted-foreground" /></div>}
            </div>
            <dl className="grid content-start gap-px overflow-hidden rounded-2xl border border-divider bg-divider sm:grid-cols-2">
              <DetailRow label="Product ID" value={<span className="break-all font-mono text-xs">{String(product.id ?? '-')}</span>} />
              <DetailRow label="Experience" value={experienceName(product.experience)} />
              <DetailRow label="Category" value={referenceName(product.category)} />
              <DetailRow label="Subcategory" value={referenceName(product.subCategory)} />
              <DetailRow label="Brand" value={referenceName(product.brand)} />
              <DetailRow label="Visibility" value={product.isVisible === false ? 'Hidden' : 'Visible'} />
              <DetailRow label="Display order" value={String(product.order ?? '-')} />
              <DetailRow label="Product path" value={<span className="break-all">{product.path || '-'}</span>} />
              <DetailRow label="Created" value={formatDate(product.createdAt)} />
              <DetailRow label="Updated" value={formatDate(product.updatedAt)} />
              <DetailRow label="Brochure" value={product.brochureInfo?.name || (product.brochureId ? String(product.brochureId) : '-')} />
              <DetailRow label="Primary image" value={primary?.filename || '-'} />
            </dl>
          </div>
        </Section>

        <Section title="Relationships" accent="02">
          <Relationship label="Category" value={product.category} />
          <Relationship label="Subcategory" value={product.subCategory} />
          <Relationship label="Brand" value={product.brand} />
          <RelationshipList label="Materials" values={product.materials} />
          <RelationshipList label="Industries" values={product.industries} />
        </Section>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Section title="Product Description" accent="03">
          <TextList values={arrayValue(product.description)} empty="No description entries." paragraph />
        </Section>
        <Section title="Key Features" accent="04">
          <TextList values={arrayValue(product.keyFeatures)} empty="No key features." numbered />
        </Section>
        <Section title="Applications" accent="05">
          <TextList values={arrayValue(product.applications)} empty="No applications." numbered />
        </Section>
        <Section title="Downloads & Brochure" accent="06">
          <BrochureBlock brochureId={product.brochureId} brochureInfo={product.brochureInfo} />
          <Downloads label="Product downloads" values={arrayValue(product.downloadRecords || product.downloads)} />
        </Section>
      </div>

      <div className="mt-5">
        <Section title="Technical Specifications" accent="07">
          <DynamicObject values={isObject(product.specifications) ? product.specifications : {}} empty="No specifications have been added." />
        </Section>
      </div>

      {Object.keys(machine).length > 0 && (
        <div className="mt-5">
          <Section title="Machine Component Data" accent="08">
            <dl className="grid gap-px overflow-hidden rounded-2xl border border-divider bg-divider sm:grid-cols-3">
              <DetailRow label="Visibility" value={machine.isVisible === false ? 'Hidden' : 'Visible'} />
              <DetailRow label="Display order" value={machine.order !== undefined ? String(machine.order) : '-'} />
              <DetailRow label="Object fields" value={String(Object.keys(machine).length)} />
            </dl>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <div><h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Description</h3><TextList values={arrayValue(machine.description)} empty="No machine component descriptions." paragraph /></div>
              <div><h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Applications</h3><TextList values={arrayValue(machine.applications)} empty="No machine component applications." numbered /></div>
            </div>
            <div className="mt-4"><h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Downloads</h3><Downloads values={arrayValue(machine.downloads)} /></div>
            <div className="mt-4"><h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Specifications</h3><DynamicObject values={isObject(machine.specifications) ? machine.specifications : {}} empty="No machine component specifications." /></div>
          </Section>
        </div>
      )}

      <div className="mt-5">
        <Section title="SEO Information" accent="09">
          {Object.keys(seo).length > 0 ? (
            <DynamicObject values={seo} empty="No SEO values." />
          ) : <EmptyText text="No SEO information has been added." />}
        </Section>
      </div>

      <div className="mt-5">
        <Section title="Product Image Gallery" accent="10">
          {images.length === 0 ? <EmptyText text="No product images uploaded." /> : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {images.map((image: any) => (
                <article key={image.id} className="overflow-hidden rounded-2xl border border-divider bg-white">
                  <button type="button" onClick={() => setLightbox(resolveAdminAssetUrl(image.url))} className="relative h-44 w-full bg-surface-subtle"><img src={resolveAdminAssetUrl(image.url)} alt={image.alt || product.name} className="h-full w-full object-contain p-2" />{image.id === product.primaryImageId && <span className="absolute left-2 top-2 rounded-full bg-primary px-2 py-1 text-[10px] font-bold text-white">Primary</span>}</button>
                  <div className="space-y-1 p-3 text-xs">
                    <p className="truncate font-bold text-charcoal" title={image.filename}>{image.filename || '-'}</p>
                    <ImageMeta label="Alt" value={image.alt} />
                    <ImageMeta label="Format" value={image.format} />
                    <ImageMeta label="MIME" value={image.mimeType} />
                    <ImageMeta label="Size" value={image.size ? `${(Number(image.size) / 1024).toFixed(1)} KB` : '-'} />
                    <ImageMeta label="Dimensions" value={image.width || image.height ? `${image.width || 0} x ${image.height || 0}` : '-'} />
                    <ImageMeta label="Sort" value={String(image.order ?? image.sortOrder ?? '-')} />
                    <ImageMeta label="Created" value={formatDate(image.createdAt)} />
                  </div>
                </article>
              ))}
            </div>
          )}
        </Section>
      </div>

      {lightbox && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-6" role="dialog" aria-modal="true" onClick={() => setLightbox(null)}><button type="button" onClick={() => setLightbox(null)} className="absolute right-5 top-5 rounded-full bg-white p-2 text-charcoal"><X className="h-5 w-5" /></button><img src={lightbox} alt="Product preview" className="max-h-[88vh] max-w-[92vw] rounded-2xl object-contain" /></div>}
    </div>
  );
}

function Section({ title, accent, children }: { title: string; accent: string; children: React.ReactNode }) {
  return <section className="rounded-2xl border border-divider bg-white shadow-sm"><header className="flex items-center gap-3 border-b border-divider px-5 py-4"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-xs font-black text-primary">{accent}</span><h2 className="text-sm font-bold uppercase tracking-wider text-charcoal">{title}</h2></header><div className="p-5">{children}</div></section>;
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="bg-surface-raised p-4"><dt className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</dt><dd className="mt-1 text-sm font-semibold text-charcoal">{value}</dd></div>;
}

function ExperienceBadge({ value }: { value: unknown }) {
  const machine = value === 'machine_components';
  return <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wide ${machine ? 'bg-violet-100 text-violet-800' : 'bg-cyan-100 text-cyan-800'}`}>{machine ? 'Machine Components' : 'Semi-Finished'}</span>;
}

function Relationship({ label, value }: { label: string; value: unknown }) {
  return <div className="mb-3 rounded-xl border border-divider bg-surface-raised p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p><p className="mt-1 text-sm font-bold text-charcoal">{referenceName(value)}</p>{isObject(value) && <p className="mt-1 font-mono text-[10px] text-muted-foreground">{String((value as any).id || (value as any)._id || '-')}</p>}</div>;
}

function RelationshipList({ label, values }: { label: string; values: unknown }) {
  const list = Array.isArray(values) ? values : [];
  return <div className="mb-3 rounded-xl border border-divider bg-surface-raised p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p>{list.length ? <div className="mt-2 flex flex-wrap gap-2">{list.map((value, index) => <span key={index} className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-charcoal ring-1 ring-divider">{referenceName(value)}</span>)}</div> : <p className="mt-2 text-sm text-muted-foreground">None</p>}</div>;
}

function TextList({ values, empty, numbered = false, paragraph = false }: { values: string[]; empty: string; numbered?: boolean; paragraph?: boolean }) {
  if (!values.length) return <EmptyText text={empty} />;
  return <ul className={paragraph ? 'space-y-3' : 'space-y-2'}>{values.map((value, index) => <li key={index} className={paragraph ? 'text-sm leading-6 text-charcoal-light' : 'flex gap-3 text-sm leading-6 text-charcoal-light'}>{!paragraph && <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">{numbered ? index + 1 : '•'}</span>}<span>{value}</span></li>)}</ul>;
}

function Downloads({ label, values }: { label?: string; values: unknown[] }) {
  const downloads = values.filter((value) => isObject(value) || typeof value === 'string');
  return <div className={label ? 'mt-4' : ''}>{label && <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</h3>}<DownloadsList downloads={downloads} /></div>;
}

function DownloadsList({ downloads }: { downloads: unknown[] }) {
  if (!downloads.length) return <EmptyText text="No download records." />;
  return <div className="space-y-2">{downloads.map((download, index) => {
    if (typeof download === 'string') return <a key={index} href={download} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl border border-divider p-3 text-sm text-primary"><span className="truncate">{download}</span><ExternalLink className="h-4 w-4 shrink-0" /></a>;
    const item = download as Record<string, unknown>;
    const url = typeof item.url === 'string' ? item.url : '';
    return <div key={index} className="grid gap-2 rounded-xl border border-divider p-3 sm:grid-cols-2">{Object.entries(item).map(([key, value]) => <div key={key}><p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{humanize(key)}</p><p className="mt-0.5 break-all text-xs text-charcoal">{formatValue(value)}</p></div>)}{url && <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-primary"><ExternalLink className="h-3 w-3" /> Open download</a>}</div>;
  })}</div>;
}

function BrochureBlock({ brochureId, brochureInfo }: { brochureId?: unknown; brochureInfo?: any }) {
  if (!brochureId) return <EmptyText text="No brochure is associated." />;
  const previewUrl = brochureInfo?.previewUrl ? resolveAdminAssetUrl(brochureInfo.previewUrl) : '';
  return <div className="mb-3 rounded-xl border border-divider bg-surface-raised p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Associated Brochure</p><p className="mt-1 font-bold text-charcoal">{brochureInfo?.name || 'Brochure'}</p><p className="mt-1 break-all font-mono text-[10px] text-muted-foreground">ID: {String(brochureId)}</p>{brochureInfo && <div className="mt-2 grid gap-2 text-xs sm:grid-cols-2">{Object.entries(brochureInfo).filter(([key]) => key !== 'previewUrl').map(([key, value]) => <div key={key}><span className="text-muted-foreground">{humanize(key)}: </span><span className="font-semibold text-charcoal">{formatValue(value)}</span></div>)}</div>}{previewUrl && <a href={previewUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-primary"><ExternalLink className="h-4 w-4" /> Preview brochure</a>}</div>;
}

function DynamicObject({ values, empty }: { values: Record<string, unknown>; empty: string }) {
  const entries = Object.entries(values);
  if (!entries.length) return <EmptyText text={empty} />;
  return <div className="grid gap-3 md:grid-cols-2">{entries.map(([key, value]) => <div key={key} className="rounded-xl border border-divider bg-surface-raised p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{humanize(key)}</p><div className="mt-2 text-sm font-semibold text-charcoal">{renderDynamicValue(value)}</div></div>)}</div>;
}

function renderDynamicValue(value: unknown): React.ReactNode {
  if (Array.isArray(value)) return <div className="flex flex-wrap gap-2">{value.map((entry, index) => <span key={index} className="rounded-full bg-white px-2.5 py-1 text-xs ring-1 ring-divider">{formatValue(entry)}</span>)}</div>;
  if (isObject(value)) return <DynamicObject values={value as Record<string, unknown>} empty="Empty object." />;
  if (value === null || value === undefined || value === '') return <span className="text-muted-foreground">Empty</span>;
  return <span>{String(value)}</span>;
}

function ImageMeta({ label, value }: { label: string; value: unknown }) {
  return <p className="flex justify-between gap-3"><span className="text-muted-foreground">{label}</span><span className="max-w-[70%] truncate text-right font-semibold text-charcoal" title={value == null ? '' : String(value)}>{value == null || value === '' ? '-' : String(value)}</span></p>;
}

function EmptyText({ text }: { text: string }) { return <p className="rounded-xl border border-dashed border-divider px-4 py-6 text-center text-sm text-muted-foreground">{text}</p>; }
function DetailSkeleton() { return <div className="mx-auto max-w-[1500px] px-6 py-8"><div className="h-14 animate-pulse rounded-2xl bg-surface-subtle" /><div className="mt-5 h-96 animate-pulse rounded-2xl border border-divider bg-white" /></div>; }
function DetailState({ title, description }: { title: string; description: string }) { return <div className="mx-auto max-w-xl px-6 py-16 text-center"><h1 className="text-xl font-bold text-charcoal">{title}</h1><p className="mt-2 text-sm text-muted-foreground">{description}</p></div>; }

function arrayValue(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((entry) => entry !== null && entry !== undefined).map(String);
  if (typeof value === 'string' && value.trim()) return [value];
  return [];
}
function isObject(value: unknown): value is Record<string, unknown> { return Boolean(value) && typeof value === 'object' && !Array.isArray(value); }
function referenceName(value: unknown) {
  if (!value) return '-';
  if (typeof value === 'string') return value;
  if (isObject(value)) return String((value as any).name || (value as any).title || (value as any).slug || (value as any).id || (value as any)._id || '-');
  return String(value);
}
function humanize(value: string) { return value.replace(/([A-Z])/g, ' $1').replace(/^./, (entry) => entry.toUpperCase()).replace(/_/g, ' '); }
function formatValue(value: unknown) { if (value === null || value === undefined) return '-'; if (typeof value === 'object') return JSON.stringify(value); return String(value); }
function experienceName(value: unknown) { return value === 'machine_components' ? 'Machine Components' : 'Semi-Finished'; }
function formatDate(value?: string) { if (!value) return '-'; const date = new Date(value); return Number.isNaN(date.getTime()) ? '-' : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); }
