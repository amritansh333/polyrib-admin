import React from 'react';
import {
  ArrowLeft,
  Beaker,
  Edit3,
  ExternalLink,
  Image as ImageIcon,
  Trash2,
  ThermometerSnowflake,
  ThermometerSun,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import useResourceItem from '../hooks/useResourceItem';
import { useRepository } from '../repositories/RepositoryProvider';
import { useToast } from '../providers/ToastProvider';
import { resolveAdminAssetUrl } from '../lib/assetUrl';
import type { DataEntity } from '../types/admin';

type MaterialEntity = DataEntity & {
  desc?: string[];
  keyProperties?: string[];
  minTemp?: string;
  maxTemp?: string;
  brand?: string;
  linkedProducts?: Array<{ name?: string; path?: string; slug?: string; brochureId?: unknown }>;
  grades?: Array<{ name?: string; path?: string }>;
  industries?: Array<{ name?: string; slug?: string }>;
};

export default function MaterialDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const repository = useRepository();
  const toast = useToast();
  const { item, loading, error } = useResourceItem('materials', id);
  const material = item as MaterialEntity | null;
  const [deleting, setDeleting] = React.useState(false);

  const handleDelete = async () => {
    if (!id || !material || !window.confirm(`Delete "${material.name}"?`)) return;
    setDeleting(true);
    try {
      await repository.delete('materials', [id]);
      toast.push('Material deleted.', 'success');
      navigate('/materials');
    } catch (error: any) {
      toast.push(error?.message || 'Unable to delete material.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <PageState title="Loading material..." />;
  if (error || !material) {
    return (
      <PageState
        title="Material unavailable"
        detail={error || 'The requested material could not be found.'}
        action={
          <button type="button" onClick={() => navigate('/materials')} className="rounded-xl border border-divider px-4 py-2 text-sm font-bold">
            Back to Materials
          </button>
        }
      />
    );
  }

  const seo = material.seo ?? {};
  const known = new Set([
    'id', '_id', 'name', 'title', 'slug', 'brand', 'colour', 'tagline', 'desc',
    'keyProperties', 'maxTemp', 'minTemp', 'order', 'path', 'description', 'seo',
    'createdAt', 'updatedAt', 'status', 'owner', 'linkedProducts', 'grades', 'industries',
  ]);
  const additional = Object.entries(material).filter(
    ([key, value]) => !known.has(key) && value !== undefined && value !== null && value !== '',
  );

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
      <nav className="mb-3 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
        <button type="button" onClick={() => navigate('/dashboard')} className="hover:text-primary">Admin</button>
        <span>/</span>
        <button type="button" onClick={() => navigate('/materials')} className="hover:text-primary">Materials</button>
        <span>/</span>
        <span className="truncate text-primary">{material.name}</span>
      </nav>

      <header className="mb-6 flex flex-col gap-4 border-b border-divider pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-white">
              <Beaker className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-3xl font-bold text-charcoal">{material.name}</h1>
              {material.tagline && <p className="mt-1 text-sm font-semibold text-charcoal-light">{material.tagline}</p>}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {material.brand && <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">{material.brand}</span>}
            {material.slug && <span className="font-mono text-xs text-muted-foreground">/{material.slug}</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => navigate('/materials')} className="inline-flex h-10 items-center gap-2 rounded-xl border border-divider bg-white px-4 text-sm font-bold">
            <ArrowLeft className="h-4 w-4" />Back
          </button>
          <button type="button" onClick={() => navigate(`/materials/${material.id}/edit`)} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-white">
            <Edit3 className="h-4 w-4" />Edit Material
          </button>
          <button type="button" disabled={deleting} onClick={() => void handleDelete()} className="inline-flex h-10 items-center gap-2 rounded-xl border border-red-200 px-4 text-sm font-bold text-red-600 disabled:opacity-50">
            <Trash2 className="h-4 w-4" />Delete
          </button>
        </div>
      </header>

      <div className="space-y-5">
        <Section title="General Information" description="Identity, routing, styling, and publication data">
          <dl className="grid gap-px overflow-hidden rounded-xl border border-divider bg-divider sm:grid-cols-2 lg:grid-cols-4">
            <Info label="Material Name" value={material.name} />
            <Info label="Title" value={material.title} wide />
            <Info label="Brand" value={material.brand} />
            <Info label="Slug" value={material.slug} mono />
            <Info label="Tagline" value={material.tagline} wide />
            <Info label="Colour Configuration" value={material.colour} mono wide />
            <Info label="Display Order" value={String(material.order ?? 0)} />
            <Info label="Path" value={material.path} mono />
            <Info label="Created" value={formatDate(material.createdAt)} />
            <Info label="Last Updated" value={formatDate(material.updatedAt)} />
          </dl>
        </Section>

        <Section title="Material Overview" description="Short and complete descriptive information">
          <p className="mb-3 text-[10px] font-bold uppercase tracking-wider text-primary">Short descriptions</p>
          {material.desc?.length ? (
            <div className="grid gap-3 md:grid-cols-2">
              {material.desc.map((description, index) => (
                <div key={`${description}-${index}`} className="flex gap-3 rounded-xl border border-divider bg-surface-subtle p-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">{index + 1}</span>
                  <p className="text-sm leading-6 text-charcoal-light">{description}</p>
                </div>
              ))}
            </div>
          ) : <Empty label="No short descriptions" />}
          <div className="mt-5 rounded-xl border border-divider p-5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Complete description</p>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-charcoal-light">
              {material.description || 'Not configured'}
            </p>
          </div>
        </Section>

        <Section title="Key Properties" description="Engineering characteristics configured for this material">
          {material.keyProperties?.length ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {material.keyProperties.map((property, index) => (
                <div key={`${property}-${index}`} className="flex items-center gap-3 rounded-xl border border-primary/15 bg-primary/[0.035] p-4">
                  <Beaker className="h-4 w-4 shrink-0 text-primary" />
                  <span className="text-sm font-semibold text-charcoal">{property}</span>
                </div>
              ))}
            </div>
          ) : <Empty label="No key properties" />}
        </Section>

        <Section title="Temperature Specifications" description="Declared operating temperature limits">
          <div className="grid gap-4 sm:grid-cols-2">
            <TemperatureCard
              label="Minimum operating temperature"
              value={material.minTemp}
              icon={<ThermometerSnowflake className="h-6 w-6" />}
            />
            <TemperatureCard
              label="Maximum operating temperature"
              value={material.maxTemp}
              icon={<ThermometerSun className="h-6 w-6" />}
            />
          </div>
        </Section>

        {(material.linkedProducts?.length || material.industries?.length || material.grades?.length) ? (
          <div className="grid gap-5 xl:grid-cols-2">
            {material.linkedProducts?.length ? (
              <Section title="Linked Products" description="Products associated with this material">
                <div className="grid gap-2">
                  {material.linkedProducts.map((product, index) => (
                    <div key={`${product.name}-${index}`} className="flex items-center justify-between rounded-xl border border-divider p-3">
                      <span className="text-sm font-bold text-charcoal">{product.name || 'Unnamed product'}</span>
                      {product.path && <a href={product.path} className="text-primary"><ExternalLink className="h-4 w-4" /></a>}
                    </div>
                  ))}
                </div>
              </Section>
            ) : null}
            {material.industries?.length ? (
              <Section title="Industries" description="Industries associated through linked products">
                <div className="flex flex-wrap gap-2">
                  {material.industries.map((industry, index) => {
                    if (typeof industry === 'string') {
                      return (
                        <span key={`${industry}-${index}`} className="rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-bold text-primary">
                          {industry}
                        </span>
                      );
                    }
                    return (
                      <span key={`${industry.slug}-${index}`} className="rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-bold text-primary">
                        {industry.name || 'Unnamed industry'}
                      </span>
                    );
                  })}
                </div>
              </Section>
            ) : null}
          </div>
        ) : null}

        {additional.length > 0 && (
          <Section title="Additional Backend Data" description="Other meaningful fields returned by the API">
            <dl className="grid gap-px overflow-hidden rounded-xl border border-divider bg-divider sm:grid-cols-2 lg:grid-cols-3">
              {additional.map(([key, value]) => (
                <Info
                  key={key}
                  label={key.replace(/([A-Z])/g, ' $1')}
                  value={formatAdditionalValue(value)}
                  wide={key === 'description' || key === 'intro'}
                />
              ))}
            </dl>
          </Section>
        )}

        <div className="grid gap-5 xl:grid-cols-3">
          <Section title="SEO Metadata" description="Search engine information" className="xl:col-span-1">
            <InfoBox label="Meta Title" value={seo.metaTitle} />
            <InfoBox label="Meta Description" value={seo.metaDescription} />
            <InfoBox label="Canonical Path" value={seo.canonicalPath} mono />
            <p className="mt-4 text-[10px] font-bold uppercase tracking-wider text-primary">Keywords</p>
            {seo.keywords?.length ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {seo.keywords.map((keyword, index) => (
                  <span key={`${keyword}-${index}`} className="rounded-full bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-charcoal-light">{keyword}</span>
                ))}
              </div>
            ) : <p className="mt-2 text-sm text-muted-foreground">No keywords</p>}
          </Section>
          <SocialPreview
            title="Open Graph"
            image={seo.ogImage}
            rows={[
              ['OG Title', seo.ogTitle],
              ['OG Description', seo.ogDescription],
              ['OG Type', seo.ogType],
            ]}
          />
          <SocialPreview
            title="Twitter Card"
            image={seo.twitterImage}
            rows={[
              ['Card Type', seo.twitterCard],
              ['Twitter Title', seo.twitterTitle],
              ['Twitter Description', seo.twitterDescription],
            ]}
          />
        </div>
      </div>
    </div>
  );
}

function Section({ title, description, className = '', children }: { title: string; description?: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={`rounded-2xl border border-divider bg-white p-4 shadow-sm sm:p-5 ${className}`}>
      <div className="mb-4 border-b border-divider pb-3">
        <h2 className="text-lg font-bold text-charcoal">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function Info({ label, value, mono = false, wide = false }: { label: string; value?: React.ReactNode; mono?: boolean; wide?: boolean }) {
  const display = value === undefined || value === null || value === '' ? 'Not configured' : value;
  return (
    <div className={`bg-white p-4 ${wide ? 'sm:col-span-2' : ''}`}>
      <dt className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd className={`mt-1 break-words text-sm font-semibold text-charcoal ${mono ? 'font-mono text-xs' : ''}`}>{display}</dd>
    </div>
  );
}

function InfoBox({ label, value, mono = false }: { label: string; value?: string; mono?: boolean }) {
  return (
    <div className="mb-3">
      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={`mt-1 break-words text-sm font-semibold text-charcoal ${mono ? 'font-mono' : ''}`}>{value || 'Not configured'}</p>
    </div>
  );
}

function TemperatureCard({ label, value, icon }: { label: string; value?: string; icon: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-primary/15 bg-gradient-to-r from-primary/[0.06] to-cyan-50 p-5">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-primary shadow-sm">{icon}</div>
      <div>
        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className="mt-1 text-2xl font-black text-charcoal">{value || 'Not configured'}</p>
      </div>
    </div>
  );
}

function SocialPreview({ title, image, rows }: { title: string; image?: string; rows: Array<[string, string | undefined]> }) {
  const [failed, setFailed] = React.useState(false);
  React.useEffect(() => setFailed(false), [image]);
  return (
    <Section title={title} description="Social sharing metadata">
      <div className="mb-4 h-44 overflow-hidden rounded-xl border border-divider bg-surface-subtle">
        {image && !failed ? (
          <img src={resolveAdminAssetUrl(image)} alt={`${title} preview`} className="h-full w-full object-cover" onError={() => setFailed(true)} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center text-muted-foreground">
            <ImageIcon className="h-8 w-8" />
            <span className="mt-2 text-xs font-bold">No {title.toLowerCase()} image configured</span>
          </div>
        )}
      </div>
      {rows.map(([label, value]) => <InfoBox key={label} label={label} value={value} />)}
    </Section>
  );
}

function Empty({ label }: { label: string }) {
  return <div className="rounded-xl border border-dashed border-divider px-4 py-8 text-center text-sm text-muted-foreground">{label}</div>;
}

function PageState({ title, detail, action }: { title: string; detail?: string; action?: React.ReactNode }) {
  return (
    <div className="px-6 py-24 text-center">
      <Beaker className="mx-auto h-10 w-10 text-primary" />
      <h1 className="mt-3 text-2xl font-bold text-charcoal">{title}</h1>
      {detail && <p className="mt-2 text-sm text-muted-foreground">{detail}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

function formatAdditionalValue(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) {
    return value
      .map((entry) => typeof entry === 'object' && entry !== null
        ? formatAdditionalObject(entry)
        : String(entry))
      .filter(Boolean)
      .join(', ');
  }
  if (typeof value === 'object' && value !== null) return formatAdditionalObject(value);
  return 'Not configured';
}

function formatAdditionalObject(value: object): string {
  const record = value as Record<string, unknown>;
  if (typeof record.name === 'string') return record.name;
  if (typeof record.title === 'string') return record.title;
  if (typeof record.slug === 'string') return record.slug;
  return '';
}

function formatDate(value?: string) {
  if (!value) return 'Not configured';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}
