import api from './api';

export type ManufacturingMediaPayload = {
  type: 'image' | 'video';
  originalFilename?: string;
  url: string;
  title?: string;
  caption?: string;
  altText?: string;
  description?: string;
  associatedName?: string;
  poster?: string;
  displayOrder?: number;
  featured?: boolean;
  category?: string;
  tags?: string[];
  width?: number;
  height?: number;
  duration?: number;
  fileSize?: number;
  mimeType?: string;
  aspectRatio?: string;
  focalPoint?: string;
  seoDescription?: string;
};

export type ManufacturingCapabilityPayload = {
  title: string;
  slug?: string;
  shortDescription?: string;
  detailedDescription?: string;
  category?: string;
  displayOrder?: number;
  status?: 'draft' | 'published' | 'archived';
  featured?: boolean;
  tags?: string[];
  media?: ManufacturingMediaPayload[];
  additionalInfo?: {
    manufacturingProcess?: string;
    machineName?: string;
    facilityName?: string;
    materialsHandled?: string[];
    productionCapability?: string;
    technicalDetails?: string;
    specifications?: string;
    applications?: string[];
    faqs?: Array<{ question: string; answer: string }>;
  };
  seo?: {
    title?: string;
    description?: string;
    keywords?: string[];
    canonicalUrl?: string;
    ogTitle?: string;
    ogDescription?: string;
    ogImage?: string;
  };
};

export async function listAdminManufacturingCapabilities(
  params: { page?: number; limit?: number; status?: string; search?: string } = {}
) {
  const response = await api.get('/admin/manufacturing-capabilities', { params });
  return response.data.data;
}

export async function getAdminManufacturingCapability(id: string) {
  const response = await api.get(`/admin/manufacturing-capabilities/${id}`);
  return response.data.data;
}

export async function createAdminManufacturingCapability(payload: ManufacturingCapabilityPayload) {
  const response = await api.post('/admin/manufacturing-capabilities', payload);
  return response.data.data;
}

export async function updateAdminManufacturingCapability(
  id: string,
  payload: ManufacturingCapabilityPayload
) {
  const response = await api.put(`/admin/manufacturing-capabilities/${id}`, payload);
  return response.data.data;
}

export async function publishAdminManufacturingCapability(id: string) {
  const response = await api.patch(`/admin/manufacturing-capabilities/${id}/publish`);
  return response.data.data;
}

export async function unpublishAdminManufacturingCapability(id: string) {
  const response = await api.patch(`/admin/manufacturing-capabilities/${id}/unpublish`);
  return response.data.data;
}

export async function reorderAdminManufacturingCapabilities(
  items: Array<{ id: string; displayOrder: number }>
) {
  const response = await api.patch('/admin/manufacturing-capabilities/reorder', { items });
  return response.data.data;
}

export async function deleteAdminManufacturingCapability(id: string) {
  const response = await api.delete(`/admin/manufacturing-capabilities/${id}`);
  return response.data.success;
}
