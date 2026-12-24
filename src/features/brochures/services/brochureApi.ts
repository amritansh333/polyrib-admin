import api from '../../../lib/api';
import type { Brochure, BrochureListMeta } from '../types/brochure';

const getData = (response: any) => response?.data?.data ?? response?.data;

export const brochureApi = {
  async list(params: Record<string, string | number | boolean> = {}): Promise<{ items: Brochure[]; meta: BrochureListMeta }> {
    const response = await api.get('/admin/brochures', { params });
    const items = getData(response);
    const pagination = response?.data?.pagination;
    return {
      items: Array.isArray(items) ? items : [],
      meta: {
        page: Number(pagination?.page) || 1,
        limit: Number(pagination?.limit) || 200,
        total: Number(pagination?.total) || (Array.isArray(items) ? items.length : 0),
        pages: Number(pagination?.pages) || 1,
      },
    };
  },
  async create(name: string, slug: string, description: string, file: File, onProgress?: (percent: number) => void) {
    const form = new FormData();
    form.append('name', name);
    if (slug.trim()) form.append('slug', slug.trim());
    form.append('description', description);
    form.append('brochure', file);
    const response = await api.post('/admin/brochures', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        if (event.total) onProgress?.(Math.round((event.loaded * 100) / event.total));
      },
    });
    return getData(response);
  },
  async update(id: string, payload: Record<string, unknown>) {
    const response = await api.put(`/admin/brochures/${encodeURIComponent(id)}`, payload);
    return getData(response);
  },
  async get(id: string) {
    const response = await api.get(`/admin/brochures/${encodeURIComponent(id)}`);
    return getData(response);
  },
  async getProducts(id: string) {
    const response = await api.get(`/admin/brochures/${encodeURIComponent(id)}/products`);
    return getData(response);
  },
  async replace(id: string, file: File, onProgress?: (percent: number) => void) {
    const form = new FormData();
    form.append('brochure', file);
    const response = await api.post(`/admin/brochures/${encodeURIComponent(id)}/replace`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        if (event.total) onProgress?.(Math.round((event.loaded * 100) / event.total));
      },
    });
    return getData(response);
  },
  async setStatus(id: string, isActive: boolean) {
    const response = await api.patch(`/admin/brochures/${encodeURIComponent(id)}/status`, {
      isActive,
    });
    return getData(response);
  },
  async remove(id: string) {
    const response = await api.delete(`/admin/brochures/${encodeURIComponent(id)}`);
    return getData(response);
  },
};
