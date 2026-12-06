import { FileText } from 'lucide-react';
import Button from '../../Button';
import type { ProductBrochureDetails } from '../../../types/productBrochure';

type Props = {
  details: ProductBrochureDetails;
  loading?: boolean;
  onUpload: () => void;
  onReplace: () => void;
  onRemove: () => void;
};

const formatBytes = (bytes?: number) => {
  if (!bytes) return 'Not available';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export default function BrochureStatusCard({
  details,
  loading,
  onUpload,
  onReplace,
  onRemove,
}: Props) {
  const brochure = details.brochure;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 text-sm md:grid-cols-2">
        <div><span className="font-semibold text-charcoal">Product:</span> {details.product.name}</div>
        <div><span className="font-semibold text-charcoal">Slug:</span> {details.product.slug}</div>
      </div>

      {!brochure ? (
        <div className="flex flex-col items-center border border-dashed border-divider bg-surface-subtle px-5 py-8 text-center">
          <FileText className="mb-3 h-8 w-8 text-muted-foreground" />
          <p className="font-semibold text-charcoal">No brochure uploaded</p>
          <p className="mt-1 text-sm text-muted-foreground">Upload a secure PDF for this product.</p>
          <Button type="button" className="mt-4" onClick={onUpload} disabled={loading}>
            Upload Brochure
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 rounded border border-divider bg-surface-subtle p-4 text-sm md:grid-cols-2">
            <div><span className="font-semibold text-charcoal">Status:</span> Available</div>
            <div><span className="font-semibold text-charcoal">Filename:</span> {brochure.originalFilename || 'Not available'}</div>
            <div className="break-all"><span className="font-semibold text-charcoal">Public ID:</span> {brochure.publicId}</div>
            <div><span className="font-semibold text-charcoal">Resource type:</span> {brochure.resourceType}</div>
            <div><span className="font-semibold text-charcoal">Delivery type:</span> {brochure.deliveryType}</div>
            <div><span className="font-semibold text-charcoal">Upload date:</span> {brochure.uploadedAt ? new Date(brochure.uploadedAt).toLocaleString() : 'Not available'}</div>
            <div><span className="font-semibold text-charcoal">File size:</span> {formatBytes(brochure.bytes)}</div>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={onReplace} disabled={loading}>
              Replace Brochure
            </Button>
            <Button type="button" variant="danger" onClick={onRemove} disabled={loading}>
              Remove Brochure
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
