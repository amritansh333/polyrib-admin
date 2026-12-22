import React from 'react';
import { ArrowLeft, Edit3, Trash2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import useResourceItem from '../hooks/useResourceItem';
import { useRepository } from '../repositories/RepositoryProvider';
import { useToast } from '../providers/ToastProvider';
import type { DataEntity } from '../types/admin';

export default function MaterialDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const repository = useRepository();
  const toast = useToast();
  const { item, loading, error } = useResourceItem('materials', id);
  const [deleting, setDeleting] = React.useState(false);

  const deleteMaterial = async () => {
    if (!item?.id || !window.confirm(`Delete "${item.name}"?`)) return;
    setDeleting(true);
    try {
      await repository.delete('materials', [item.id]);
      toast.push('Material deleted.', 'success');
      navigate('/materials');
    } catch {
      toast.push('Unable to delete material.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <main className="min-w-0 space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="border-b border-border pb-5">
        <button
          type="button"
          onClick={() => navigate('/materials')}
          className="mb-3 inline-flex h-9 items-center gap-2 text-sm font-semibold text-charcoal-light hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Materials
        </button>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
              Technical Library
            </p>
            <h1 className="mt-1 text-2xl font-bold text-charcoal sm:text-3xl">
              {item?.name || 'Material'}
            </h1>
            {item?.slug && <p className="mt-1 text-sm text-muted-foreground">/{item.slug}</p>}
          </div>
          {item && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => navigate(`/materials/${item.id}/edit`)}
                className="inline-flex h-10 items-center gap-2 rounded-2xl border border-primary bg-primary px-4 text-sm font-semibold text-white"
              >
                <Edit3 className="h-4 w-4" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => void deleteMaterial()}
                disabled={deleting}
                className="inline-flex h-10 items-center gap-2 rounded-2xl border border-red-200 px-4 text-sm font-semibold text-red-700 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            </div>
          )}
        </div>
      </header>

      {loading ? (
        <div className="grid gap-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-40 animate-pulse rounded-3xl border border-border bg-surface-subtle"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-3xl border border-red-200 bg-red-50 p-8">
          <p className="font-semibold text-red-800">Unable to load record</p>
          <p className="mt-1 text-sm text-red-700">{error}</p>
        </div>
      ) : !item ? (
        <div className="rounded-3xl border border-border p-8 text-center">
          <p className="font-semibold text-charcoal">Record not found</p>
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-3">
          <section className="rounded-3xl border border-border bg-surface-raised p-5 xl:col-span-2">
            <SectionTitle title="Basic Information" />
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <DetailRow label="Material Name" value={item.name} />
              <DetailRow label="Slug" value={item.slug} />
              <DetailRow label="Brand" value={item.brand} />
              <DetailRow label="Full Title" value={item.title} />
              <DetailRow label="Colour CSS Classes" value={item.colour} />
              <DetailRow label="Tagline" value={item.tagline} />
              <DetailRow label="Display Order" value={item.order} />
              <DetailRow label="Material Path" value={item.path} />
            </dl>
          </section>

          <section className="rounded-3xl border border-border bg-surface-raised p-5">
            <SectionTitle title="Metadata" />
            <dl className="mt-4 grid gap-4">
              <DetailRow label="Created At" value={formatDate(item.createdAt)} />
              <DetailRow label="Updated At" value={formatDate(item.updatedAt)} />
            </dl>
          </section>

          <section className="rounded-3xl border border-border bg-surface-raised p-5 xl:col-span-2">
            <SectionTitle title="Material Description" />
            <div className="mt-4">
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                Short Descriptions
              </p>
              {item.desc?.length ? (
                <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-6 text-charcoal-light">
                  {item.desc.map((description, index) => (
                    <li key={`${description}-${index}`}>{description}</li>
                  ))}
                </ul>
              ) : (
                <EmptyValue />
              )}
            </div>
            <div className="mt-6">
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                Full Description
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-charcoal-light">
                {item.description || 'Not configured'}
              </p>
            </div>
          </section>

          <section className="rounded-3xl border border-border bg-surface-raised p-5">
            <SectionTitle title="Technical Properties" />
            <div className="mt-4 grid grid-cols-2 gap-3">
              <TemperatureCard label="Minimum" value={item.minTemp} />
              <TemperatureCard label="Maximum" value={item.maxTemp} />
            </div>
            <div className="mt-5">
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                Key Properties
              </p>
              {item.keyProperties?.length ? (
                <ul className="mt-3 grid gap-2">
                  {item.keyProperties.map((property, index) => (
                    <li
                      key={`${property}-${index}`}
                      className="rounded-2xl border-l-2 border-primary bg-surface-subtle px-3 py-2 text-sm text-charcoal-light"
                    >
                      {property}
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyValue />
              )}
            </div>
          </section>

          <section className="rounded-3xl border border-border bg-surface-raised p-5 xl:col-span-3">
            <SectionTitle title="SEO Information" />
            <dl className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <DetailRow label="Meta Title" value={item.seo?.metaTitle} />
              <DetailRow label="Meta Description" value={item.seo?.metaDescription} />
              <DetailRow label="Canonical Path" value={item.seo?.canonicalPath} />
              <DetailRow label="OG Title" value={item.seo?.ogTitle} />
              <DetailRow label="OG Description" value={item.seo?.ogDescription} />
              <DetailRow label="OG Image" value={item.seo?.ogImage} />
              <DetailRow label="OG Type" value={item.seo?.ogType} />
              <DetailRow label="Twitter Card" value={item.seo?.twitterCard} />
              <DetailRow label="Twitter Title" value={item.seo?.twitterTitle} />
              <DetailRow label="Twitter Description" value={item.seo?.twitterDescription} />
              <DetailRow label="Twitter Image" value={item.seo?.twitterImage} />
              <div>
                <dt className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                  Keywords
                </dt>
                <dd className="mt-2 flex flex-wrap gap-2">
                  {item.seo?.keywords?.length ? (
                    item.seo.keywords.map((keyword, index) => (
                      <span
                        key={`${keyword}-${index}`}
                        className="rounded-full border border-primary/20 bg-primary/5 px-2 py-1 text-xs font-semibold text-primary"
                      >
                        {keyword}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-muted-foreground">Not configured</span>
                  )}
                </dd>
              </div>
            </dl>
          </section>

          <AdditionalInformation item={item} />
        </div>
      )}
    </main>
  );
}

function SectionTitle({ title }: { title: string }) {
  return (
    <h2 className="border-b border-divider pb-3 text-sm font-bold uppercase tracking-[0.12em] text-charcoal">
      {title}
    </h2>
  );
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode | string | number | null | undefined;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words text-sm font-semibold text-charcoal">
        {value === '' || value === null || value === undefined ? 'Not configured' : String(value)}
      </dd>
    </div>
  );
}

function TemperatureCard({ label, value }: { label: string; value?: string }) {
  return (
    <div className="rounded-2xl border border-primary/15 bg-primary/5 p-3">
      <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 text-lg font-bold text-primary">{value || 'Not configured'}</p>
    </div>
  );
}

function EmptyValue() {
  return <p className="mt-2 text-sm text-muted-foreground">Not configured</p>;
}

function AdditionalInformation({ item }: { item: DataEntity }) {
  const known = new Set([
    'id',
    '_id',
    'name',
    'title',
    'slug',
    'brand',
    'colour',
    'tagline',
    'desc',
    'keyProperties',
    'maxTemp',
    'minTemp',
    'order',
    'path',
    'description',
    'seo',
    'createdAt',
    'updatedAt',
    'status',
    'owner',
  ]);
  const additional = Object.entries(item).filter(
    ([key, value]) => !known.has(key) && value !== undefined && value !== null
  );

  if (additional.length === 0) return null;
  return (
    <section className="rounded-3xl border border-border bg-surface-raised p-5 xl:col-span-3">
      <SectionTitle title="Additional Information" />
      <dl className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {additional.map(([key, value]) => (
          <DetailRow
            key={key}
            label={key.replace(/([A-Z])/g, ' $1')}
            value={typeof value === 'object' ? JSON.stringify(value) : String(value)}
          />
        ))}
      </dl>
    </section>
  );
}

function formatDate(value?: string) {
  if (!value) return 'Not configured';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}
