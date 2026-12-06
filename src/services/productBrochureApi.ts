import api from '../lib/api';
import type { ProductBrochureDetails } from '../types/productBrochure';

const getData = (response: any) => response?.data?.data ?? response?.data;

export const productBrochureApi = {
  async get(productId: string): Promise<ProductBrochureDetails> {
    const response = await api.get(`/admin/products/${encodeURIComponent(productId)}/brochure`);
    return getData(response);
  },

  async upload(
    productId: string,
    file: File,
    onUploadProgress?: (progress: number) => void,
  ): Promise<ProductBrochureDetails> {
    const formData = new FormData();
    formData.append('brochure', file);
    const response = await api.post(
      `/admin/products/${encodeURIComponent(productId)}/brochure`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress(event) {
          if (onUploadProgress && event.total) {
            onUploadProgress(Math.round((event.loaded / event.total) * 100));
          }
        },
      },
    );
    return getData(response);
  },

  async remove(productId: string): Promise<ProductBrochureDetails> {
    const response = await api.delete(
      `/admin/products/${encodeURIComponent(productId)}/brochure`,
    );
    return getData(response);
  },
};
