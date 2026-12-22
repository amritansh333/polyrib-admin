import React from 'react';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import useResourceItem from '../hooks/useResourceItem';
import { useToast } from '../providers/ToastProvider';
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

export default function MaterialFormPage({ mode }: { mode?: 'create' | 'edit' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { item, loading, error, save } = useResourceItem(
    'materials',
    mode === 'edit' ? id : undefined
  );
  const [slugManuallyEdited, setSlugManuallyEdited] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [formError, setFormError] = React.useState('');
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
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
    seo: emptySeo,
  });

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
      desc: [...(item.desc ?? [])],
      description: item.description ?? '',
      minTemp: item.minTemp ?? '',
      maxTemp: item.maxTemp ?? '',
      keyProperties: [...(item.keyProperties ?? [])],
      seo: {
        metaTitle: item.seo?.metaTitle ?? '',
        metaDescription: item.seo?.metaDescription ?? '',
        keywords: [...(item.seo?.keywords ?? [])],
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

  const updateField = <K extends keyof MaterialFormState>(key: K, value: MaterialFormState[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  const updateName = (name: string) => {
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
    const normalized = toSlug(slug);
    setValues((current) => ({
      ...current,
      slug: normalized,
      path: normalized ? `/materials/${normalized}` : '',
    }));
  };

  const updateSeo = (key: keyof MaterialSeoForm, value: string | string[]) => {
    setValues((current) => ({
      ...current,
      seo: { ...current.seo, [key]: value },
    }));
  };

  const submitForm = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!values.name.trim()) nextErrors.name = 'Name is required.';
    if (!values.brand.trim()) nextErrors.brand = 'Brand is required.';
    if (!values.slug.trim()) nextErrors.slug = 'Slug is required.';
    setFieldErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length > 0) return;

    const slug = toSlug(values.slug);
    const payload: DataEntity = {
      id: mode === 'edit' ? (item?.id ?? '') : '',
      name: values.name.trim(),
      title: values.title.trim(),
      brand: values.brand.trim(),
      colour: values.colour.trim(),
      tagline: values.tagline.trim(),
      slug,
      path: `/materials/${slug}`,
      order: values.order === '' ? 0 : Number(values.order),
      desc: values.desc.map((entry) => entry.trim()).filter(Boolean),
      description: values.description,
      minTemp: values.minTemp.trim(),
      maxTemp: values.maxTemp.trim(),
      keyProperties: values.keyProperties.map((entry) => entry.trim()).filter(Boolean),
      seo: {
        metaTitle: values.seo.metaTitle.trim(),
        metaDescription: values.seo.metaDescription.trim(),
        keywords: values.seo.keywords.map((entry) => entry.trim()).filter(Boolean),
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
      toast.push('Material saved successfully.', 'success');
      navigate('/materials');
    } catch (error) {
      const message = getErrorMessage(error);
      setFormError(message);
      toast.push(message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <main className="p-4 sm:p-6 lg:p-8">
        <div className="h-96 animate-pulse rounded-3xl border border-border bg-surface-subtle" />
      </main>
    );
  }

  if (mode === 'edit' && (error || !item)) {
    return (
      <main className="p-4 sm:p-6 lg:p-8">
        <div className="rounded-3xl border border-red-200 bg-red-50 p-8">
          <p className="font-semibold text-red-800">Record unavailable</p>
          <p className="mt-1 text-sm text-red-700">
            {error ?? 'The selected material is unavailable for editing.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/materials')}
            className="mt-4 rounded-2xl border border-border bg-surface px-4 py-2 text-sm"
          >
            Back to Materials
          </button>
        </div>
      </main>
    );
  }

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
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
          Technical Library
        </p>
        <h1 className="mt-1 text-2xl font-bold text-charcoal sm:text-3xl">
          {mode === 'create' ? 'New Material' : `Edit ${item?.name ?? 'Material'}`}
        </h1>
      </header>

      {formError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {formError}
        </div>
      )}

      <form onSubmit={submitForm} className="space-y-5">
        <FormSection title="Basic Information">
          <div className="grid gap-5 md:grid-cols-2">
            <TextField
              label="Brand"
              value={values.brand}
              onChange={(value) => updateField('brand', value)}
              required
              error={fieldErrors.brand}
              placeholder="POLYRIB A"
              disabled={saving}
            />
            <TextField
              label="Name"
              value={values.name}
              onChange={updateName}
              required
              error={fieldErrors.name}
              placeholder="ABS / ASA"
              disabled={saving}
            />
            <TextField
              label="Title"
              value={values.title}
              onChange={(value) => updateField('title', value)}
              placeholder="Full material title"
              disabled={saving}
              className="md:col-span-2"
            />
            <TextField
              label="Slug"
              value={values.slug}
              onChange={updateSlug}
              required
              error={fieldErrors.slug}
              placeholder="abs"
              disabled={saving}
              help="Lowercase, URL-friendly unique identifier."
            />
            <TextField
              label="Colour"
              value={values.colour}
              onChange={(value) => updateField('colour', value)}
              placeholder="bg-yellow-50 text-yellow-700 border-yellow-200"
              disabled={saving}
            />
            <TextField
              label="Tagline"
              value={values.tagline}
              onChange={(value) => updateField('tagline', value)}
              placeholder="Short material tagline"
              disabled={saving}
              className="md:col-span-2"
            />
            <TextField
              label="Display Order"
              value={values.order}
              onChange={(value) => updateField('order', value)}
              type="number"
              disabled={saving}
            />
            <TextField
              label="Path"
              value={values.path}
              onChange={(value) => updateField('path', value)}
              placeholder="/materials/abs"
              disabled
              help="Generated automatically from the slug."
            />
          </div>
        </FormSection>

        <FormSection title="Short Descriptions">
          <DynamicStringList
            values={values.desc}
            onChange={(values) => updateField('desc', values)}
            label="Description"
            addLabel="Add description"
            placeholder="Add a short material description"
            disabled={saving}
          />
        </FormSection>

        <FormSection title="Full Description">
          <label className="grid gap-2">
            <span className="text-sm font-bold text-charcoal">Description</span>
            <textarea
              value={values.description}
              onChange={(event) => updateField('description', event.target.value)}
              rows={8}
              disabled={saving}
              placeholder="Enter the complete material description..."
              className="w-full resize-y rounded-2xl border border-border bg-surface px-3 py-3 text-sm leading-6 text-charcoal outline-none transition-colors focus:border-primary"
            />
          </label>
        </FormSection>

        <FormSection title="Technical Information">
          <div className="grid gap-5 md:grid-cols-2">
            <TextField
              label="Minimum Temperature"
              value={values.minTemp}
              onChange={(value) => updateField('minTemp', value)}
              placeholder="−20°C"
              disabled={saving}
            />
            <TextField
              label="Maximum Temperature"
              value={values.maxTemp}
              onChange={(value) => updateField('maxTemp', value)}
              placeholder="+80°C"
              disabled={saving}
            />
          </div>
          <div className="mt-5">
            <DynamicStringList
              values={values.keyProperties}
              onChange={(values) => updateField('keyProperties', values)}
              label="Key Property"
              addLabel="Add Property"
              placeholder="Excellent surface finish"
              disabled={saving}
            />
          </div>
        </FormSection>

        <FormSection title="SEO Settings">
          <div className="grid gap-5 md:grid-cols-2">
            <CountedTextField
              label="Meta Title"
              value={values.seo.metaTitle}
              onChange={(value) => updateSeo('metaTitle', value)}
              maxLength={60}
              placeholder="ABS & ASA Plastic Sheets | POLYRIB"
              disabled={saving}
            />
            <CountedTextField
              label="Meta Description"
              value={values.seo.metaDescription}
              onChange={(value) => updateSeo('metaDescription', value)}
              maxLength={160}
              textarea
              placeholder="Explore durable ABS and weather-resistant ASA sheets."
              disabled={saving}
            />
            <TextField
              label="Canonical Path"
              value={values.seo.canonicalPath}
              onChange={(value) => updateSeo('canonicalPath', value)}
              placeholder="/materials/abs"
              disabled={saving}
            />
            <TextField
              label="OG Title"
              value={values.seo.ogTitle}
              onChange={(value) => updateSeo('ogTitle', value)}
              placeholder="POLYRIB A ABS & ASA Sheets"
              disabled={saving}
            />
            <TextField
              label="OG Description"
              value={values.seo.ogDescription}
              onChange={(value) => updateSeo('ogDescription', value)}
              placeholder="Discover ABS and ASA engineering plastic sheets."
              disabled={saving}
              className="md:col-span-2"
            />
            <TextField
              label="OG Image"
              value={values.seo.ogImage}
              onChange={(value) => updateSeo('ogImage', value)}
              placeholder="https://..."
              disabled={saving}
            />
            <SelectField
              label="OG Type"
              value={values.seo.ogType}
              onChange={(value) => updateSeo('ogType', value)}
              disabled={saving}
              options={[
                { label: 'website', value: 'website' },
                { label: 'article', value: 'article' },
                { label: 'product', value: 'product' },
              ]}
            />
            <TextField
              label="Twitter Title"
              value={values.seo.twitterTitle}
              onChange={(value) => updateSeo('twitterTitle', value)}
              placeholder="ABS & ASA Engineering Plastic Sheets"
              disabled={saving}
            />
            <SelectField
              label="Twitter Card"
              value={values.seo.twitterCard}
              onChange={(value) => updateSeo('twitterCard', value)}
              disabled={saving}
              options={[
                { label: 'summary', value: 'summary' },
                { label: 'summary_large_image', value: 'summary_large_image' },
              ]}
            />
            <TextField
              label="Twitter Description"
              value={values.seo.twitterDescription}
              onChange={(value) => updateSeo('twitterDescription', value)}
              placeholder="Explore durable and weather-resistant sheets."
              disabled={saving}
              className="md:col-span-2"
            />
            <TextField
              label="Twitter Image"
              value={values.seo.twitterImage}
              onChange={(value) => updateSeo('twitterImage', value)}
              placeholder="https://..."
              disabled={saving}
            />
          </div>
          <div className="mt-5">
            <DynamicStringList
              values={values.seo.keywords}
              onChange={(values) => updateSeo('keywords', values)}
              label="Keyword"
              addLabel="Add Keyword"
              placeholder="ABS sheets"
              disabled={saving}
            />
          </div>
        </FormSection>

        <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => navigate('/materials')}
            disabled={saving}
            className="h-10 rounded-2xl border border-border px-5 text-sm font-semibold text-charcoal-light"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="h-10 rounded-2xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Material'}
          </button>
        </div>
      </form>
    </main>
  );
}

function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-border bg-surface-raised p-4 sm:p-5">
      <h2 className="mb-5 border-b border-divider pb-3 text-sm font-bold uppercase tracking-[0.12em] text-charcoal">
        {title}
      </h2>
      {children}
    </section>
  );
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
  required,
  error,
  help,
  type = 'text',
  disabled,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  error?: string;
  help?: string;
  type?: 'text' | 'number';
  disabled?: boolean;
  className?: string;
}) {
  return (
    <label className={`grid gap-2 ${className ?? ''}`}>
      <span className="text-sm font-bold text-charcoal">
        {label} {required && <span className="text-red-600">*</span>}
      </span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        className="h-10 rounded-2xl border border-border bg-surface px-3 text-sm text-charcoal outline-none transition-colors placeholder:text-muted-foreground focus:border-primary disabled:bg-surface-subtle"
      />
      {error && <span className="text-xs font-semibold text-red-600">{error}</span>}
      {help && <span className="text-xs text-muted-foreground">{help}</span>}
    </label>
  );
}

function CountedTextField({
  label,
  value,
  onChange,
  maxLength,
  placeholder,
  textarea = false,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  placeholder: string;
  textarea?: boolean;
  disabled: boolean;
}) {
  return (
    <label className="grid gap-2">
      <span className="flex items-center justify-between text-sm font-bold text-charcoal">
        <span>{label}</span>
        <span className="text-xs font-normal text-muted-foreground">
          {value.length}/{maxLength}
        </span>
      </span>
      {textarea ? (
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          maxLength={maxLength}
          rows={4}
          disabled={disabled}
          placeholder={placeholder}
          className="resize-y rounded-2xl border border-border bg-surface px-3 py-3 text-sm text-charcoal outline-none focus:border-primary"
        />
      ) : (
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          maxLength={maxLength}
          disabled={disabled}
          placeholder={placeholder}
          className="h-10 rounded-2xl border border-border bg-surface px-3 text-sm text-charcoal outline-none focus:border-primary"
        />
      )}
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ label: string; value: string }>;
  disabled: boolean;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-bold text-charcoal">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className="h-10 rounded-2xl border border-border bg-surface px-3 text-sm text-charcoal outline-none focus:border-primary"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function DynamicStringList({
  values,
  onChange,
  label,
  addLabel,
  placeholder,
  disabled,
}: {
  values: string[];
  onChange: (values: string[]) => void;
  label: string;
  addLabel: string;
  placeholder: string;
  disabled: boolean;
}) {
  const update = (index: number, value: string) => {
    onChange(values.map((entry, entryIndex) => (entryIndex === index ? value : entry)));
  };
  const remove = (index: number) => {
    onChange(values.filter((_, entryIndex) => entryIndex !== index));
  };

  return (
    <div className="grid gap-3">
      {values.map((value, index) => (
        <div key={index} className="flex items-center gap-2">
          <label className="sr-only" htmlFor={`dynamic-${label}-${index}`}>
            {label} {index + 1}
          </label>
          <input
            id={`dynamic-${label}-${index}`}
            value={value}
            onChange={(event) => update(index, event.target.value)}
            placeholder={placeholder}
            disabled={disabled}
            className="h-10 min-w-0 flex-1 rounded-2xl border border-border bg-surface px-3 text-sm text-charcoal outline-none focus:border-primary"
          />
          <button
            type="button"
            onClick={() => remove(index)}
            disabled={disabled}
            title={`Remove ${label}`}
            aria-label={`Remove ${label}`}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-red-200 text-red-700"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...values, ''])}
        disabled={disabled}
        className="inline-flex h-10 w-fit items-center gap-2 rounded-2xl border border-primary/30 px-4 text-sm font-semibold text-primary"
      >
        <Plus className="h-4 w-4" />
        {addLabel}
      </button>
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

function getErrorMessage(error: unknown) {
  if (typeof error === 'object' && error !== null) {
    const candidate = error as {
      message?: string;
      response?: { data?: { message?: string } };
    };
    return candidate.response?.data?.message ?? candidate.message ?? 'Unable to save material.';
  }
  return 'Unable to save material.';
}
