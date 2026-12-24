import React from 'react';
import { ArrowLeft, Edit, ExternalLink, Trash2, X, Building2, Image as ImageIcon } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import useResourceItem from '../hooks/useResourceItem';
import { useRepository } from '../repositories/RepositoryProvider';
import { useToast } from '../providers/ToastProvider';
import { resolveAdminAssetUrl } from '../lib/assetUrl';
import type { DataEntity, EntityImage } from '../types/admin';

type Industry = Omit<DataEntity, 'materials' | 'industries'> & {
  subtitle?: string;
  intro?: string;
  capabilities?: string[];
  standards?: string[];
  details?: Array<{ product?: { name?: string; use?: string[]; path?: string } }>;
  materials?: Array<{ name?: string; path?: string }>;
};

export default function IndustryDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const repository = useRepository();
  const toast = useToast();
  const { item, loading, error } = useResourceItem('industries', id);
  const industry = item as Industry | null;
  const [preview, setPreview] = React.useState<EntityImage | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const handleDelete = async () => {
    if (!id || !window.confirm(`Delete ${industry?.name || 'this industry'}?`)) return;
    setDeleting(true);
    try {
      await repository.delete('industries', [id]);
      toast.push('Industry deleted.', 'success');
      navigate('/industries');
    } catch (error: any) {
      toast.push(error?.message || 'This industry cannot be deleted while associated with products.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <PageState title="Loading industry..." />;
  }
  if (error || !industry) {
    return (
      <PageState
        title="Industry unavailable"
        detail={error || 'The requested industry could not be found.'}
        action={<button type="button" onClick={() => navigate('/industries')} className="industry-button">Back to Industries</button>}
      />
    );
  }

  const seo = industry.seo ?? {};
  const images = industry.images ?? [];

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
      <nav className="mb-3 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
        <button type="button" onClick={() => navigate('/dashboard')} className="hover:text-primary">Admin</button>
        <span>/</span>
        <button type="button" onClick={() => navigate('/industries')} className="hover:text-primary">Industries</button>
        <span>/</span>
        <span className="truncate text-primary">{industry.name}</span>
      </nav>

      <header className="mb-6 flex flex-col gap-4 border-b border-divider pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-3xl font-bold text-charcoal">{industry.name}</h1>
              {industry.subtitle && <p className="mt-1 text-sm font-semibold text-charcoal-light">{industry.subtitle}</p>}
            </div>
          </div>
          <p className="mt-3 font-mono text-xs text-primary">/{industry.slug}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => navigate('/industries')} className="industry-button-secondary"><ArrowLeft />Back</button>
          <button type="button" onClick={() => navigate(`/industries/${industry.id}/edit`)} className="industry-button"><Edit />Edit Industry</button>
          <button type="button" disabled={deleting} onClick={() => void handleDelete()} className="industry-button-danger"><Trash2 />Delete</button>
        </div>
      </header>

      <div className="space-y-5">
        <Section title="Industry Overview" description="Core industry content and publication information">
          <dl className="grid gap-px overflow-hidden rounded-xl border border-divider bg-divider sm:grid-cols-2 lg:grid-cols-4">
            <Info label="Name" value={industry.name} wide />
            <Info label="Title" value={industry.title} />
            <Info label="Slug" value={industry.slug} mono />
            <Info label="Subtitle" value={industry.subtitle} wide />
            <Info label="Display Order" value={String(industry.order ?? 0)} />
            <Info label="Canonical Path" value={industry.path} mono />
            <Info label="Created" value={formatDate(industry.createdAt)} />
            <Info label="Last Updated" value={formatDate(industry.updatedAt)} />
            <Info label="Intro" value={industry.intro} wide />
            <Info label="Description" value={industry.description} wide />
          </dl>
        </Section>

        <Section title="Image Gallery" description={`${images.length} image${images.length === 1 ? '' : 's'} in this industry`}>
          {images.length ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {[...images].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).map((image) => (
                <button
                  key={image.id}
                  type="button"
                  onClick={() => setPreview(image)}
                  className="overflow-hidden rounded-xl border border-divider bg-white text-left transition hover:border-primary/40"
                >
                  <div className="relative h-44 bg-surface-subtle">
                    <img
                      src={resolveAdminAssetUrl(image.url)}
                      alt={image.alt || image.filename}
                      className="h-full w-full object-cover"
                      onError={(event) => { event.currentTarget.style.display = 'none'; }}
                    />
                    {String(industry.primaryImageId) === String(image.id) && (
                      <span className="absolute left-3 top-3 rounded-full bg-primary px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">Primary</span>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="truncate text-sm font-bold text-charcoal" title={image.filename}>{image.filename || 'Untitled image'}</p>
                    <p className="mt-1 truncate text-xs text-muted-foreground">Alt: {image.alt || 'No alt text'}</p>
                    <div className="mt-2 flex flex-wrap gap-x-3 text-[11px] text-muted-foreground">
                      <span>{image.width || 0} × {image.height || 0}</span>
                      <span>{image.format?.toUpperCase() || 'IMAGE'}</span>
                      <span>{formatBytes(image.size)}</span>
                      <span>Order {Number(image.order ?? 0)}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : <Empty label="No industry images uploaded" />}
        </Section>

        <div className="grid gap-5 lg:grid-cols-2">
          <Section title="Capabilities" description="Manufacturing and application capabilities">
            {industry.capabilities?.length ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {industry.capabilities.map((capability, index) => (
                  <div key={`${capability}-${index}`} className="flex items-center gap-3 rounded-xl border border-divider px-3 py-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">{index + 1}</span>
                    <span className="text-sm font-semibold text-charcoal">{capability}</span>
                  </div>
                ))}
              </div>
            ) : <Empty label="No capabilities" />}
          </Section>
          <Section title="Industry Standards" description="Quality and compliance standards">
            {industry.standards?.length ? (
              <div className="flex flex-wrap gap-2">
                {industry.standards.map((standard, index) => (
                  <span key={`${standard}-${index}`} className="rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-bold text-primary">{standard}</span>
                ))}
              </div>
            ) : <Empty label="No standards" />}
          </Section>
        </div>

        <Section title="Associated Products" description="Products and applications linked to this industry">
          {industry.details?.length ? (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {industry.details.map((detail, index) => {
                const product = detail.product ?? {};
                return (
                  <article key={`${product.name}-${index}`} className="rounded-xl border border-divider p-4">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-base font-bold text-charcoal">{product.name || 'Unnamed product'}</h3>
                      {product.path && (
                        <a href={product.path} className="shrink-0 text-primary" title="Open product path">
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}
                    </div>
                    {product.path && <p className="mt-1 break-all font-mono text-xs text-muted-foreground">{product.path}</p>}
                    <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-primary">Applications</p>
                    {product.use?.length ? (
                      <ul className="mt-2 space-y-1.5">{product.use.map((use, useIndex) => <li key={useIndex} className="flex gap-2 text-sm text-charcoal-light"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" /><span>{use}</span></li>)}</ul>
                    ) : <p className="mt-2 text-sm text-muted-foreground">No applications listed</p>}
                  </article>
                );
              })}
            </div>
          ) : <Empty label="No associated products" />}
        </Section>

        <Section title="Associated Materials" description="Materials configured for this industry">
          {industry.materials?.length ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {industry.materials.map((material, index) => (
                <div key={`${material.name}-${index}`} className="rounded-xl border border-divider p-4">
                  <p className="font-bold text-charcoal">{material.name || 'Unnamed material'}</p>
                  {material.path ? <a href={material.path} className="mt-2 block break-all text-xs text-primary hover:underline">{material.path}</a> : <p className="mt-2 text-xs text-muted-foreground">No path</p>}
                </div>
              ))}
            </div>
          ) : <Empty label="No associated materials" />}
        </Section>

        <div className="grid gap-5 xl:grid-cols-3">
          <Section title="SEO Metadata" description="Search engine information" className="xl:col-span-1">
            <InfoBox label="Meta Title" value={seo.metaTitle} />
            <InfoBox label="Meta Description" value={seo.metaDescription} />
            <InfoBox label="Canonical Path" value={seo.canonicalPath} mono />
            <p className="mt-4 text-[10px] font-bold uppercase tracking-wider text-primary">Keywords</p>
            {seo.keywords?.length ? <div className="mt-2 flex flex-wrap gap-2">{seo.keywords.map((keyword, index) => <span key={`${keyword}-${index}`} className="rounded-full bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-charcoal-light">{keyword}</span>)}</div> : <p className="mt-2 text-sm text-muted-foreground">No keywords</p>}
          </Section>

          <SocialSection title="Open Graph" image={seo.ogImage} data={{ 'OG Title': seo.ogTitle, 'OG Description': seo.ogDescription, 'OG Type': seo.ogType }} />
          <SocialSection title="Twitter Card" image={seo.twitterImage} data={{ 'Card Type': seo.twitterCard, 'Twitter Title': seo.twitterTitle, 'Twitter Description': seo.twitterDescription }} />
        </div>
      </div>

      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4" role="dialog" aria-modal="true" onClick={() => setPreview(null)}>
          <div className="max-h-[92vh] w-full max-w-5xl overflow-auto rounded-2xl bg-white p-3" onClick={(event) => event.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="min-w-0"><p className="truncate font-bold text-charcoal">{preview.filename}</p><p className="text-xs text-muted-foreground">{preview.width} × {preview.height} · {formatBytes(preview.size)}</p></div>
              <button type="button" onClick={() => setPreview(null)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-divider"><X className="h-4 w-4" /></button>
            </div>
            <img src={resolveAdminAssetUrl(preview.url)} alt={preview.alt || preview.filename} className="max-h-[75vh] w-full rounded-xl bg-surface-subtle object-contain" />
          </div>
        </div>
      )}

      <style>{`
        .industry-button,.industry-button-secondary,.industry-button-danger{display:inline-flex;height:44px;align-items:center;justify-content:center;gap:.5rem;border-radius:.75rem;padding:0 1rem;font-size:.875rem;font-weight:700}
        .industry-button svg,.industry-button-secondary svg,.industry-button-danger svg{width:1rem;height:1rem}
        .industry-button{background:hsl(var(--primary));color:white}
        .industry-button-secondary{border:1px solid hsl(var(--divider));background:white;color:hsl(var(--charcoal))}
        .industry-button-danger{border:1px solid hsl(var(--danger)/.25);background:hsl(var(--danger)/.08);color:hsl(var(--danger))}
      `}</style>
    </div>
  );
}

function Section({ title, description, children, className = '' }: { title: string; description?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-divider bg-white p-4 shadow-sm sm:p-5 ${className}`}>
      <div className="mb-4"><h2 className="text-xl font-bold text-charcoal">{title}</h2>{description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}</div>
      {children}
    </section>
  );
}

function Info({ label, value, wide, mono }: { label: string; value?: string | null; wide?: boolean; mono?: boolean }) {
  return <div className={`min-h-24 bg-white p-4 ${wide ? 'sm:col-span-2' : ''}`}><dt className="section-label">{label}</dt><dd className={`mt-2 whitespace-pre-wrap text-sm leading-6 text-charcoal-light ${mono ? 'break-all font-mono text-xs' : ''}`}>{value || '-'}</dd></div>;
}

function InfoBox({ label, value, mono }: { label: string; value?: string | null; mono?: boolean }) {
  return <div className="mt-3"><p className="text-[10px] font-bold uppercase tracking-wider text-primary">{label}</p><p className={`mt-1 whitespace-pre-wrap text-sm leading-6 text-charcoal-light ${mono ? 'break-all font-mono text-xs' : ''}`}>{value || '-'}</p></div>;
}

function SocialSection({ title, image, data }: { title: string; image?: string; data: Record<string, string | undefined> }) {
  const [failed, setFailed] = React.useState(false);
  return (
    <Section title={title} description="Social sharing preview">
      <div className="mb-4 h-44 overflow-hidden rounded-xl border border-divider bg-surface-subtle">
        {image && !failed ? (
          <img src={resolveAdminAssetUrl(image)} alt={`${title} preview`} className="h-full w-full object-cover" onError={() => setFailed(true)} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center text-muted-foreground"><ImageIcon className="h-8 w-8" /><span className="mt-2 text-xs font-bold">Image unavailable</span></div>
        )}
      </div>
      {Object.entries(data).map(([label, value]) => <InfoBox key={label} label={label} value={value} />)}
      {image && <InfoBox label="Image Path" value={image} mono />}
    </Section>
  );
}

function Empty({ label }: { label: string }) {
  return <div className="rounded-xl border border-dashed border-divider px-4 py-8 text-center text-sm text-muted-foreground">{label}</div>;
}

function PageState({ title, detail, action }: { title: string; detail?: string; action?: React.ReactNode }) {
  return <div className="mx-auto max-w-lg px-6 py-24 text-center"><h1 className="text-2xl font-bold text-charcoal">{title}</h1>{detail && <p className="mt-2 text-sm text-muted-foreground">{detail}</p>}{action && <div className="mt-5">{action}</div>}</div>;
}

function formatDate(value?: string) {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString();
}

function formatBytes(value?: number) {
  if (!value) return '0 KB';
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}
