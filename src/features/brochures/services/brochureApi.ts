import api from '../../../lib/api';

const getData = (response: any) => response?.data?.data ?? response?.data;

export const brochureApi = {
  async list(params: Record<string, string | number | boolean> = {}) {
    const response = await api.get('/admin/brochures', { params });
    return getData(response);
  },
  async create(name: string, description: string, file: File) {
    const form = new FormData();
    form.append('name', name);
    form.append('description', description);
    form.append('brochure', file);
    const response = await api.post('/admin/brochures', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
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
  async replace(id: string, file: File) {
    const form = new FormData();
    form.append('brochure', file);
    const response = await api.post(`/admin/brochures/${encodeURIComponent(id)}/replace`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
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
