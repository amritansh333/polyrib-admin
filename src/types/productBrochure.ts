export type ProductBrochureMetadata = {
  provider: 'cloudinary';
  publicId: string;
  resourceType: 'raw';
  deliveryType: 'authenticated';
  originalFilename?: string;
  format?: string;
  bytes?: number;
  uploadedAt?: string | null;
};

export type ProductBrochureDetails = {
  product: {
    id: string;
    name: string;
    slug: string;
  };
  brochure: ProductBrochureMetadata | null;
};
