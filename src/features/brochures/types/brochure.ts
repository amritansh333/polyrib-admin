export type Brochure = {
  id: string;
  name: string;
  slug: string;
  description?: string;
  originalFilename?: string;
  bytes?: number;
  isActive: boolean;
  associatedProductCount?: number;
  updatedAt?: string;
  products?: Array<{ _id: string; name: string; slug: string; isVisible?: boolean }>;
};
