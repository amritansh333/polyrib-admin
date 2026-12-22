import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import PageContainer from '../components/PageContainer';
import PageHeader from '../components/PageHeader';
import Input from '../components/Input';
import Textarea from '../components/Textarea';
import Select from '../components/Select';
import Button from '../components/Button';
import { uploadService } from '../services/uploadService';
import { useToast } from '../providers/ToastProvider';
import {
  createAdminManufacturingCapability,
  getAdminManufacturingCapability,
  updateAdminManufacturingCapability,
  type ManufacturingCapabilityPayload,
  type ManufacturingMediaPayload,
} from '../lib/adminManufacturingCapabilitiesApi';

const normalizeSlug = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export default function ManufacturingCapabilityFormPage({ mode }: { mode: 'create' | 'edit' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [loading, setLoading] = React.useState(mode === 'edit');
  const [saving, setSaving] = React.useState(false);
  const [title, setTitle] = React.useState('');
  const [slug, setSlug] = React.useState('');
  const [slugTouched, setSlugTouched] = React.useState(false);
  const [category, setCategory] = React.useState('');
  const [shortDescription, setShortDescription] = React.useState('');
  const [detailedDescription, setDetailedDescription] = React.useState('');
  const [status, setStatus] = React.useState<'draft' | 'published' | 'archived'>('draft');
  const [displayOrder, setDisplayOrder] = React.useState('0');
  const [featured, setFeatured] = React.useState(false);
  const [machineName, setMachineName] = React.useState('');
  const [facilityName, setFacilityName] = React.useState('');
  const [manufacturingProcess, setManufacturingProcess] = React.useState('');
  const [technicalDetails, setTechnicalDetails] = React.useState('');
  const [specifications, setSpecifications] = React.useState('');
  const [media, setMedia] = React.useState<ManufacturingMediaPayload[]>([]);
  const [seoTitle, setSeoTitle] = React.useState('');
  const [seoDescription, setSeoDescription] = React.useState('');

  React.useEffect(() => {
    if (!slugTouched) setSlug(normalizeSlug(title));
  }, [title, slugTouched]);

  React.useEffect(() => {
    if (mode !== 'edit' || !id) return;
    getAdminManufacturingCapability(id)
      .then((item) => {
        setTitle(item.title || '');
        setSlug(item.slug || '');
        setSlugTouched(true);
        setCategory(item.category || '');
        setShortDescription(item.shortDescription || '');
        setDetailedDescription(item.detailedDescription || '');
        setStatus(item.status || 'draft');
        setDisplayOrder(String(item.displayOrder ?? 0));
        setFeatured(Boolean(item.featured));
        setMachineName(item.additionalInfo?.machineName || '');
        setFacilityName(item.additionalInfo?.facilityName || '');
        setManufacturingProcess(item.additionalInfo?.manufacturingProcess || '');
        setTechnicalDetails(item.additionalInfo?.technicalDetails || '');
        setSpecifications(item.additionalInfo?.specifications || '');
        setMedia(item.media || []);
        setSeoTitle(item.seo?.title || '');
        setSeoDescription(item.seo?.description || '');
      })
      .catch((error) => {
        console.error(error);
        toast.push('Unable to load capability', 'error');
      })
      .finally(() => setLoading(false));
  }, [id, mode]);

  const uploadMedia = async (files: FileList | null) => {
    if (!files?.length) return;
    const uploaded = await Promise.all(
      Array.from(files).map(async (file) => {
        const asset = await uploadService.uploadImage(file, {
          resourceKey: 'manufacturing-capabilities',
        });
        const isVideo = file.type.startsWith('video/');
        return {
          type: isVideo ? 'video' : 'image',
          originalFilename: asset.name,
          url: asset.url,
          mimeType: asset.mimeType,
          fileSize: asset.size,
          displayOrder: media.length,
        } as ManufacturingMediaPayload;
      })
    );
    setMedia((current) => [...current, ...uploaded]);
  };

  const save = async () => {
    if (!title.trim() || !slug.trim()) {
      toast.push('Title and slug are required', 'error');
      return;
    }
    setSaving(true);
    const payload: ManufacturingCapabilityPayload = {
      title: title.trim(),
      slug,
      category,
      shortDescription,
      detailedDescription,
      status,
      displayOrder: Number(displayOrder) || 0,
      featured,
      media: media.map((item, index) => ({ ...item, displayOrder: index })),
      additionalInfo: {
        machineName,
        facilityName,
        manufacturingProcess,
        technicalDetails,
        specifications,
      },
      seo: { title: seoTitle, description: seoDescription },
    };
    try {
      if (mode === 'edit' && id) await updateAdminManufacturingCapability(id, payload);
      else await createAdminManufacturingCapability(payload);
      toast.push('Manufacturing capability saved', 'success');
      navigate('/manufacturing-capabilities');
    } catch (error) {
      console.error(error);
      toast.push('Unable to save manufacturing capability', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageContainer>Loading...</PageContainer>;

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Website Content"
        title={mode === 'edit' ? 'Edit Manufacturing Capability' : 'New Manufacturing Capability'}
      />
      <div className="grid gap-5 max-w-4xl">
        <div className="grid md:grid-cols-2 gap-4">
          <Input label="Title" value={title} onChange={(event) => setTitle(event.target.value)} />
          <Input
            label="Slug"
            value={slug}
            onChange={(event) => {
              setSlugTouched(true);
              setSlug(normalizeSlug(event.target.value));
            }}
          />
          <Input
            label="Category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          />
          <Input
            label="Display order"
            type="number"
            value={displayOrder}
            onChange={(event) => setDisplayOrder(event.target.value)}
          />
          <Select
            label="Status"
            value={status}
            options={[
              { label: 'Draft', value: 'draft' },
              { label: 'Published', value: 'published' },
              { label: 'Archived', value: 'archived' },
            ]}
            onChange={(event) => setStatus(event.target.value as typeof status)}
          />
        </div>
        <Textarea
          label="Short description"
          value={shortDescription}
          onChange={(event) => setShortDescription(event.target.value)}
          rows={4}
        />
        <Textarea
          label="Detailed description"
          value={detailedDescription}
          onChange={(event) => setDetailedDescription(event.target.value)}
          rows={8}
        />
        <div className="grid md:grid-cols-2 gap-4">
          <Input
            label="Machine / process name"
            value={machineName}
            onChange={(event) => setMachineName(event.target.value)}
          />
          <Input
            label="Facility / production area"
            value={facilityName}
            onChange={(event) => setFacilityName(event.target.value)}
          />
          <Textarea
            label="Manufacturing process"
            value={manufacturingProcess}
            onChange={(event) => setManufacturingProcess(event.target.value)}
            rows={4}
          />
          <Textarea
            label="Technical details"
            value={technicalDetails}
            onChange={(event) => setTechnicalDetails(event.target.value)}
            rows={4}
          />
          <Textarea
            label="Specifications"
            value={specifications}
            onChange={(event) => setSpecifications(event.target.value)}
            rows={4}
          />
        </div>
        <section className="rounded-3xl border border-border p-4">
          <h3 className="font-semibold mb-3">Media</h3>
          <input
            type="file"
            accept="image/*,video/*"
            multiple
            onChange={(event) => void uploadMedia(event.target.files)}
            className="rounded-2xl border border-border bg-surface px-3 py-2"
          />
          <div className="mt-4 grid gap-3">
            {media.map((item, index) => (
              <div
                key={`${item.url}-${index}`}
                className="grid items-end gap-3 rounded-2xl border border-border p-3 md:grid-cols-[1fr_1fr_auto]"
              >
                <Input
                  label="Original filename"
                  value={item.originalFilename || ''}
                  onChange={(event) =>
                    setMedia((current) =>
                      current.map((row, rowIndex) =>
                        rowIndex === index ? { ...row, originalFilename: event.target.value } : row
                      )
                    )
                  }
                />
                <Input
                  label="Media title"
                  value={item.title || ''}
                  onChange={(event) =>
                    setMedia((current) =>
                      current.map((row, rowIndex) =>
                        rowIndex === index ? { ...row, title: event.target.value } : row
                      )
                    )
                  }
                />
                <Button
                  variant="danger"
                  onClick={() =>
                    setMedia((current) => current.filter((_, rowIndex) => rowIndex !== index))
                  }
                >
                  Remove
                </Button>
                <Textarea
                  label="Caption"
                  value={item.caption || ''}
                  onChange={(event) =>
                    setMedia((current) =>
                      current.map((row, rowIndex) =>
                        rowIndex === index ? { ...row, caption: event.target.value } : row
                      )
                    )
                  }
                  rows={2}
                />
                <Input
                  label="Alt text"
                  value={item.altText || ''}
                  onChange={(event) =>
                    setMedia((current) =>
                      current.map((row, rowIndex) =>
                        rowIndex === index ? { ...row, altText: event.target.value } : row
                      )
                    )
                  }
                />
                <Input
                  label="Associated name"
                  value={item.associatedName || ''}
                  onChange={(event) =>
                    setMedia((current) =>
                      current.map((row, rowIndex) =>
                        rowIndex === index ? { ...row, associatedName: event.target.value } : row
                      )
                    )
                  }
                />
              </div>
            ))}
          </div>
        </section>
        <div className="grid md:grid-cols-2 gap-4">
          <Input
            label="SEO title"
            value={seoTitle}
            onChange={(event) => setSeoTitle(event.target.value)}
          />
          <Textarea
            label="SEO description"
            value={seoDescription}
            onChange={(event) => setSeoDescription(event.target.value)}
            rows={4}
          />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={featured}
            onChange={(event) => setFeatured(event.target.checked)}
          />{' '}
          Featured
        </label>
        <div className="flex gap-3">
          <Button onClick={() => void save()} disabled={saving}>
            {saving ? 'Saving...' : 'Save Capability'}
          </Button>
        </div>
      </div>
    </PageContainer>
  );
}
