import React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Beaker,
  Image as ImageIcon,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import useResourceItem from '../hooks/useResourceItem';
import { useToast } from '../providers/ToastProvider';
import { resolveAdminAssetUrl } from '../lib/assetUrl';
import type { DataEntity } from '../types/admin';

type MaterialSeoForm = {
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  canonicalPath: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogType: string;
  twitterCard: string;
  twitterTitle: string;
  twitterDescription: string;
  twitterImage: string;
};

type MaterialFormState = {
  brand: string;
  name: string;
  title: string;
  slug: string;
  colour: string;
  tagline: string;
  order: string;
  path: string;
  desc: string[];
  description: string;
  minTemp: string;
  maxTemp: string;
  keyProperties: string[];
  seo: MaterialSeoForm;
};

const emptySeo: MaterialSeoForm = {
  metaTitle: '',
  metaDescription: '',
  keywords: [],
  canonicalPath: '',
  ogTitle: '',
  ogDescription: '',
  ogImage: '',
  ogType: 'website',
  twitterCard: 'summary_large_image',
  twitterTitle: '',
  twitterDescription: '',
  twitterImage: '',
};

export default function MaterialFormPage({ mode }: { mode: 'create' | 'edit' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { item, loading, error, save } = useResourceItem(
    'materials',
    mode === 'edit' ? id : undefined,
  );
  const [values, setValues] = React.useState<MaterialFormState>({
    brand: '',
    name: '',
    title: '',
    slug: '',
    colour: '',
    tagline: '',
    order: '0',
    path: '',
    desc: [],
    description: '',
    minTemp: '',
    maxTemp: '',
    keyProperties: [],
    seo: { ...emptySeo },
  });
  const [slugManuallyEdited, setSlugManuallyEdited] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [dirty, setDirty] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [submitError, setSubmitError] = React.useState('');

  React.useEffect(() => {
    if (!item || mode !== 'edit') return;
    setValues({
      brand: item.brand ?? '',
      name: item.name ?? '',
      title: item.title ?? '',
      slug: item.slug ?? '',
      colour: item.colour ?? '',
      tagline: item.tagline ?? '',
      order: String(item.order ?? 0),
      path: item.path ?? (item.slug ? `/materials/${item.slug}` : ''),
      desc: Array.isArray(item.desc) ? [...item.desc] : [],
      description: item.description ?? '',
      minTemp: item.minTemp ?? '',
      maxTemp: item.maxTemp ?? '',
      keyProperties: Array.isArray(item.keyProperties) ? [...item.keyProperties] : [],
      seo: {
        metaTitle: item.seo?.metaTitle ?? '',
        metaDescription: item.seo?.metaDescription ?? '',
        keywords: Array.isArray(item.seo?.keywords) ? [...item.seo.keywords] : [],
        canonicalPath: item.seo?.canonicalPath ?? '',
        ogTitle: item.seo?.ogTitle ?? '',
        ogDescription: item.seo?.ogDescription ?? '',
        ogImage: item.seo?.ogImage ?? '',
        ogType: item.seo?.ogType ?? 'website',
        twitterCard: item.seo?.twitterCard ?? 'summary_large_image',
        twitterTitle: item.seo?.twitterTitle ?? '',
        twitterDescription: item.seo?.twitterDescription ?? '',
        twitterImage: item.seo?.twitterImage ?? '',
      },
    });
  }, [item, mode]);

  React.useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const markDirty = () => setDirty(true);

  const updateField = <K extends keyof MaterialFormState>(key: K, value: MaterialFormState[K]) => {
    markDirty();
    setValues((current) => ({ ...current, [key]: value }));
  };

  const updateName = (name: string) => {
    markDirty();
    setValues((current) => {
      if (mode === 'create' && !slugManuallyEdited) {
        const slug = toSlug(name);
        return { ...current, name, slug, path: slug ? `/materials/${slug}` : '' };
      }
      return { ...current, name };
    });
  };

  const updateSlug = (slug: string) => {
    setSlugManuallyEdited(true);
    markDirty();
    const normalized = toSlug(slug);
    setValues((current) => ({
      ...current,
      slug: normalized,
      path: normalized ? `/materials/${normalized}` : '',
    }));
  };

  const updateSeo = (key: keyof MaterialSeoForm, value: string | string[]) => {
    markDirty();
    setValues((current) => ({
      ...current,
      seo: { ...current.seo, [key]: value },
    }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const errors: Record<string, string> = {};
    const name = values.name.trim();
    const brand = values.brand.trim();
    const slug = toSlug(values.slug);
    if (!name) errors.name = 'Material name is required.';
    if (!brand) errors.brand = 'Brand is required.';
    if (!slug) errors.slug = 'Slug is required.';
    else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      errors.slug = 'Use lowercase letters, numbers, and hyphen separators.';
    }
    setFieldErrors(errors);
    setSubmitError('');
    if (Object.keys(errors).length) return;

    const payload: DataEntity = {
      id: mode === 'edit' ? (item?.id ?? '') : '',
      name,
      title: values.title.trim() || name,
      brand,
      colour: values.colour.trim(),
      tagline: values.tagline.trim(),
      slug,
      path: `/materials/${slug}`,
      order: values.order.trim() === '' ? 0 : Number(values.order),
      desc: values.desc.map((value) => value.trim()).filter(Boolean),
      description: values.description.trim(),
      minTemp: values.minTemp.trim(),
      maxTemp: values.maxTemp.trim(),
      keyProperties: values.keyProperties.map((value) => value.trim()).filter(Boolean),
      seo: {
        metaTitle: values.seo.metaTitle.trim(),
        metaDescription: values.seo.metaDescription.trim(),
        keywords: values.seo.keywords.map((value) => value.trim()).filter(Boolean),
        canonicalPath: values.seo.canonicalPath.trim(),
        ogTitle: values.seo.ogTitle.trim(),
        ogDescription: values.seo.ogDescription.trim(),
        ogImage: values.seo.ogImage.trim(),
        ogType: values.seo.ogType,
        twitterCard: values.seo.twitterCard,
        twitterTitle: values.seo.twitterTitle.trim(),
        twitterDescription: values.seo.twitterDescription.trim(),
        twitterImage: values.seo.twitterImage.trim(),
      },
      status: item?.status ?? 'Published',
      owner: item?.owner ?? 'Admin',
      updatedAt: item?.updatedAt ?? '',
      createdAt: item?.createdAt ?? '',
    };

    setSaving(true);
    try {
      await save(payload);
      toast.push(mode === 'create' ? 'Material created successfully.' : 'Material updated successfully.', 'success');
      setDirty(false);
      navigate('/materials');
    } catch (error: any) {
      const message = getErrorMessage(error);
      setSubmitError(message);
      toast.push(message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <FormState title={mode === 'create' ? 'New Material' : 'Edit Material'} detail="Loading material..." />;
  if (mode === 'edit' && (error || !item)) {
    return (
      <FormState
        title="Material unavailable"
        detail={error || 'This material cannot be edited.'}
        action={<button type="button" onClick={() => navigate('/materials')} className="rounded-xl border border-divider px-4 py-2 text-sm font-bold">Back to Materials</button>}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
      <nav className="mb-3 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
        <span>Admin</span><span>/</span>
        <button type="button" onClick={() => navigate('/materials')} className="hover:text-primary">Materials</button>
        <span>/</span>
        <span className="text-primary">{mode === 'create' ? 'New Material' : 'Edit Material'}</span>
      </nav>
      <header className="mb-6 flex flex-col gap-4 border-b border-divider pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-white">
            <Beaker className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-charcoal">{mode === 'create' ? 'Create Material' : `Edit ${item?.name || 'Material'}`}</h1>
            <p className="mt-1 text-sm text-muted-foreground">Manage complete material identity, specifications, and metadata.</p>
          </div>
        </div>
        <button type="button" onClick={() => navigate('/materials')} disabled={saving} className="inline-flex h-10 items-center gap-2 self-start rounded-xl border border-divider px-4 text-sm font-bold lg:self-auto">
          <ArrowLeft className="h-4 w-4" />Back
        </button>
      </header>

      <form onSubmit={submit} className="space-y-5 pb-28">
        <FormSection title="Basic Material Information" description="Identity, brand, URL, and display configuration">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Brand *" error={fieldErrors.brand}>
              <input value={values.brand} onChange={(event) => updateField('brand', event.target.value)} placeholder="POLYRIB V" className="material-input" disabled={saving} />
            </Field>
            <Field label="Material Name *" error={fieldErrors.name}>
              <input value={values.name} onChange={(event) => updateName(event.target.value)} placeholder="UHMW PE" className="material-input" disabled={saving} />
            </Field>
            <Field label="Title" wide>
              <input value={values.title} onChange={(event) => updateField('title', event.target.value)} placeholder="UHMW PE - POLYRIB V" className="material-input" disabled={saving} />
            </Field>
            <Field label="Slug *" error={fieldErrors.slug} help="Lowercase letters, numbers, and hyphens only">
              <input value={values.slug} onChange={(event) => updateSlug(event.target.value)} placeholder="uhmwpe" className="material-input font-mono" disabled={saving} />
            </Field>
            <Field label="Colour / Badge Classes" help="Preserve Tailwind badge classes such as bg-blue-50 text-blue-700 border-blue-200">
              <input value={values.colour} onChange={(event) => updateField('colour', event.target.value)} placeholder="bg-blue-50 text-blue-700 border-blue-200" className="material-input font-mono" disabled={saving} />
            </Field>
            <Field label="Display Order">
              <input type="number" value={values.order} onChange={(event) => updateField('order', event.target.value)} className="material-input" disabled={saving} />
            </Field>
            <Field label="Tagline" wide>
              <input value={values.tagline} onChange={(event) => updateField('tagline', event.target.value)} placeholder="Ultra-High Molecular Weight Polyethylene" className="material-input" disabled={saving} />
            </Field>
            <Field label="Generated Path" help="Generated automatically from the slug">
              <input value={values.path} readOnly placeholder="/materials/uhmwpe" className="material-input bg-surface-subtle font-mono" />
            </Field>
          </div>
        </FormSection>

        <div className="grid gap-5 lg:grid-cols-2">
          <FormSection title="Overview Descriptions" description="One short summary entry per block">
            <DynamicList
              values={values.desc}
              placeholder="Add a short material description"
              textarea
              onAdd={() => updateField('desc', [...values.desc, ''])}
              onChange={(index, value) => updateField('desc', values.desc.map((entry, entryIndex) => entryIndex === index ? value : entry))}
              onRemove={(index) => updateField('desc', values.desc.filter((_, entryIndex) => entryIndex !== index))}
              onMove={(index, direction) => moveList(values.desc, index, direction, (next) => updateField('desc', next))}
            />
          </FormSection>
          <FormSection title="Complete Description" description="Long-form material description">
            <textarea
              rows={8}
              value={values.description}
              onChange={(event) => updateField('description', event.target.value)}
              placeholder="Enter the complete material description..."
              className="material-input h-auto resize-y py-3 leading-6"
              disabled={saving}
            />
          </FormSection>
        </div>

        <FormSection title="Technical Specifications" description="Temperature ranges and engineering properties">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Minimum Temperature" help="Use the existing string format, for example −200°C">
              <input value={values.minTemp} onChange={(event) => updateField('minTemp', event.target.value)} placeholder="−200°C" className="material-input" disabled={saving} />
            </Field>
            <Field label="Maximum Temperature" help="Use the existing string format, for example +80°C">
              <input value={values.maxTemp} onChange={(event) => updateField('maxTemp', event.target.value)} placeholder="+80°C" className="material-input" disabled={saving} />
            </Field>
          </div>
          <div className="mt-5">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-primary">Key Properties</p>
            <DynamicList
              values={values.keyProperties}
              placeholder="Excellent abrasion resistance"
              onAdd={() => updateField('keyProperties', [...values.keyProperties, ''])}
              onChange={(index, value) => updateField('keyProperties', values.keyProperties.map((entry, entryIndex) => entryIndex === index ? value : entry))}
              onRemove={(index) => updateField('keyProperties', values.keyProperties.filter((_, entryIndex) => entryIndex !== index))}
              onMove={(index, direction) => moveList(values.keyProperties, index, direction, (next) => updateField('keyProperties', next))}
            />
          </div>
        </FormSection>

        <FormSection title="SEO Metadata" description="Search result and keyword information">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Meta Title">
              <input value={values.seo.metaTitle} onChange={(event) => updateSeo('metaTitle', event.target.value)} className="material-input" disabled={saving} />
            </Field>
            <Field label="Canonical Path">
              <input value={values.seo.canonicalPath} onChange={(event) => updateSeo('canonicalPath', event.target.value)} placeholder="/materials/uhmwpe" className="material-input font-mono" disabled={saving} />
            </Field>
            <Field label="Meta Description" wide>
              <textarea rows={4} value={values.seo.metaDescription} onChange={(event) => updateSeo('metaDescription', event.target.value)} className="material-input h-auto resize-y py-3" disabled={saving} />
            </Field>
            <div className="md:col-span-2">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-primary">SEO Keywords</p>
              <DynamicList
                values={values.seo.keywords}
                placeholder="UHMWPE material"
                onAdd={() => updateSeo('keywords', [...values.seo.keywords, ''])}
                onChange={(index, value) => updateSeo('keywords', values.seo.keywords.map((entry, entryIndex) => entryIndex === index ? value : entry))}
                onRemove={(index) => updateSeo('keywords', values.seo.keywords.filter((_, entryIndex) => entryIndex !== index))}
                onMove={(index, direction) => moveList(values.seo.keywords, index, direction, (next) => updateSeo('keywords', next))}
              />
            </div>
          </div>
        </FormSection>

        <div className="grid gap-5 xl:grid-cols-2">
          <SocialForm
            title="Open Graph Metadata"
            image={values.seo.ogImage}
            imageLabel="OG Image"
            fields={[
              { key: 'ogTitle', label: 'OG Title' },
              { key: 'ogDescription', label: 'OG Description', textarea: true },
              { key: 'ogType', label: 'OG Type', select: ['website', 'article', 'product'] },
              { key: 'ogImage', label: 'OG Image URL' },
            ]}
            values={values.seo}
            onUpdate={updateSeo}
            disabled={saving}
          />
          <SocialForm
            title="Twitter Card Metadata"
            image={values.seo.twitterImage}
            imageLabel="Twitter Image"
            fields={[
              { key: 'twitterCard', label: 'Twitter Card Type', select: ['summary', 'summary_large_image'] },
              { key: 'twitterTitle', label: 'Twitter Title' },
              { key: 'twitterDescription', label: 'Twitter Description', textarea: true },
              { key: 'twitterImage', label: 'Twitter Image URL' },
            ]}
            values={values.seo}
            onUpdate={updateSeo}
            disabled={saving}
          />
        </div>

        {submitError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{submitError}</div>
        )}

        <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-divider bg-white/95 px-4 py-3 backdrop-blur sm:left-[var(--sidebar-width,0px)]">
          <div className="mx-auto flex max-w-[1500px] justify-end gap-3">
            <button type="button" disabled={saving} onClick={() => navigate('/materials')} className="h-11 rounded-xl border border-divider px-5 text-sm font-bold text-charcoal">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white disabled:opacity-50">
              <Save className="h-4 w-4" />{saving ? 'Saving...' : 'Save Material'}
            </button>
          </div>
        </div>
      </form>
      <MaterialFormStyles />
    </div>
  );
}

function FormSection({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-divider bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 border-b border-divider pb-3">
        <h2 className="text-lg font-bold text-charcoal">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function Field({ label, help, error, wide, children }: { label: string; help?: string; error?: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <label className={wide ? 'block md:col-span-2' : 'block'}>
      <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-primary">{label}</span>
      {children}
      {help && <span className="mt-1.5 block text-xs text-muted-foreground">{help}</span>}
      {error && <span className="mt-1.5 block text-xs font-semibold text-red-600">{error}</span>}
    </label>
  );
}

function DynamicList({
  values,
  placeholder,
  textarea = false,
  onAdd,
  onChange,
  onRemove,
  onMove,
}: {
  values: string[];
  placeholder: string;
  textarea?: boolean;
  onAdd: () => void;
  onChange: (index: number, value: string) => void;
  onRemove: (index: number) => void;
  onMove: (index: number, direction: -1 | 1) => void;
}) {
  return (
    <div className="space-y-2">
      {values.map((value, index) => (
        <div key={index} className="grid gap-2 rounded-xl border border-divider p-2 sm:grid-cols-[36px_minmax(0,1fr)_36px_36px_36px]">
          <button type="button" title="Move up" disabled={index === 0} onClick={() => onMove(index, -1)} className="flex h-9 items-center justify-center rounded-lg border border-divider disabled:opacity-30">
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          {textarea ? (
            <textarea rows={2} value={value} onChange={(event) => onChange(index, event.target.value)} placeholder={placeholder} className="material-input h-auto resize-y py-2" />
          ) : (
            <input value={value} onChange={(event) => onChange(index, event.target.value)} placeholder={placeholder} className="material-input h-9" />
          )}
          <button type="button" title="Move down" disabled={index === values.length - 1} onClick={() => onMove(index, 1)} className="flex h-9 items-center justify-center rounded-lg border border-divider disabled:opacity-30">
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button type="button" title="Remove" onClick={() => onRemove(index)} className="flex h-9 items-center justify-center rounded-lg border border-red-200 text-red-600">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
      {values.length === 0 && <p className="rounded-xl border border-dashed border-divider px-4 py-6 text-center text-xs text-muted-foreground">No entries configured</p>}
      <button type="button" onClick={onAdd} className="inline-flex h-9 items-center gap-2 rounded-lg border border-divider px-3 text-xs font-bold text-charcoal">
        <Plus className="h-3.5 w-3.5" /> Add entry
      </button>
    </div>
  );
}

function SocialForm({
  title,
  image,
  fields,
  values,
  onUpdate,
  disabled,
}: {
  title: string;
  image: string;
  imageLabel: string;
  fields: Array<{ key: string; label: string; textarea?: boolean; select?: string[] }>;
  values: MaterialSeoForm;
  onUpdate: (key: keyof MaterialSeoForm, value: string) => void;
  disabled: boolean;
}) {
  const [failed, setFailed] = React.useState(false);
  React.useEffect(() => setFailed(false), [image]);
  return (
    <FormSection title={title} description="Social preview and sharing metadata">
      <div className="mb-4 h-44 overflow-hidden rounded-xl border border-divider bg-surface-subtle">
        {image && !failed ? (
          <img src={resolveAdminAssetUrl(image)} alt={title} className="h-full w-full object-cover" onError={() => setFailed(true)} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center text-muted-foreground">
            <ImageIcon className="h-8 w-8" />
            <span className="mt-2 text-xs font-bold">No social image configured</span>
          </div>
        )}
      </div>
      <div className="space-y-3">
        {fields.map((field) => (
          <label key={field.key} className="block">
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-primary">{field.label}</span>
            {field.textarea ? (
              <textarea rows={3} value={String((values as any)[field.key] || '')} onChange={(event) => onUpdate(field.key as keyof MaterialSeoForm, event.target.value)} className="material-input h-auto resize-y py-3" disabled={disabled} />
            ) : field.select ? (
              <select value={String((values as any)[field.key] || '')} onChange={(event) => onUpdate(field.key as keyof MaterialSeoForm, event.target.value)} className="material-input" disabled={disabled}>
                {field.select.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            ) : (
              <input value={String((values as any)[field.key] || '')} onChange={(event) => onUpdate(field.key as keyof MaterialSeoForm, event.target.value)} className="material-input" disabled={disabled} />
            )}
          </label>
        ))}
      </div>
    </FormSection>
  );
}

function moveList(values: string[], index: number, direction: -1 | 1, onChange: (next: string[]) => void) {
  const target = index + direction;
  if (target < 0 || target >= values.length) return;
  const next = [...values];
  [next[index], next[target]] = [next[target], next[index]];
  onChange(next);
}

function FormState({ title, detail, action }: { title: string; detail: string; action?: React.ReactNode }) {
  return (
    <div className="px-6 py-24 text-center">
      <Beaker className="mx-auto h-10 w-10 text-primary" />
      <h1 className="mt-3 text-2xl font-bold text-charcoal">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{detail}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

function toSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getErrorMessage(error: any) {
  if (typeof error?.response?.data?.message === 'string') return error.response.data.message;
  if (typeof error?.message === 'string') return error.message;
  return 'Unable to save material.';
}

function MaterialFormStyles() {
  return (
    <style>{`
      .material-input {
        display: block;
        width: 100%;
        height: 44px;
        border: 1px solid hsl(var(--divider));
        border-radius: 0.75rem;
        background: white;
        padding: 0.5rem 0.75rem;
        font-size: 0.875rem;
        color: hsl(var(--charcoal));
        outline: none;
      }
      .material-input:focus {
        border-color: hsl(var(--primary));
        box-shadow: 0 0 0 3px hsl(var(--primary) / 0.1);
      }
      .material-input:disabled {
        opacity: 0.6;
      }
    `}</style>
  );
}
