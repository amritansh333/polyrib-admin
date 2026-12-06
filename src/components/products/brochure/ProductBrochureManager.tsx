import React from 'react';
import { useToast } from '../../../providers/ToastProvider';
import { productBrochureApi } from '../../../services/productBrochureApi';
import type { ProductBrochureDetails } from '../../../types/productBrochure';
import BrochureStatusCard from './BrochureStatusCard';
import BrochureUploadModal from './BrochureUploadModal';
import BrochureReplaceDialog from './BrochureReplaceDialog';
import BrochureDeleteDialog from './BrochureDeleteDialog';

export default function ProductBrochureManager({
  productId,
  productName,
  productSlug,
}: {
  productId: string;
  productName: string;
  productSlug: string;
}) {
  const toast = useToast();
  const [details, setDetails] = React.useState<ProductBrochureDetails | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [uploadOpen, setUploadOpen] = React.useState(false);
  const [replaceOpen, setReplaceOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [error, setError] = React.useState('');

  const refresh = React.useCallback(async () => {
    setLoading(true);
    try {
      const result = await productBrochureApi.get(productId);
      setDetails(result);
    } catch (err: any) {
      toast.push(err?.message || err?.details?.message || 'Unable to load brochure details.', 'error');
    } finally {
      setLoading(false);
    }
  }, [productId, toast]);

  React.useEffect(() => {
    void refresh();
  }, [refresh]);

  const upload = async (file: File) => {
    if (uploading) return;
    setUploading(true);
    setProgress(0);
    setError('');
    try {
      const result = await productBrochureApi.upload(productId, file, setProgress);
      setDetails(result);
      setUploadOpen(false);
      toast.push(details?.brochure ? 'Brochure replaced successfully.' : 'Brochure uploaded successfully.', 'success');
    } catch (err: any) {
      const message =
        err?.details?.message ||
        err?.message ||
        'Unable to upload brochure.';
      setError(message);
      toast.push(message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const remove = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      const result = await productBrochureApi.remove(productId);
      setDetails(result);
      setDeleteOpen(false);
      toast.push('Brochure removed successfully.', 'success');
    } catch (err: any) {
      toast.push(err?.details?.message || err?.message || 'Unable to remove brochure.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (!details && loading) {
    return <p className="text-sm text-muted-foreground">Loading brochure details...</p>;
  }

  const fallbackDetails: ProductBrochureDetails = {
    product: { id: productId, name: productName, slug: productSlug },
    brochure: null,
  };

  return (
    <>
      <BrochureStatusCard
        details={details ?? fallbackDetails}
        loading={loading}
        onUpload={() => {
          setError('');
          setUploadOpen(true);
        }}
        onReplace={() => setReplaceOpen(true)}
        onRemove={() => setDeleteOpen(true)}
      />
      <BrochureReplaceDialog
        open={replaceOpen}
        productName={productName}
        onConfirm={() => {
          setReplaceOpen(false);
          setError('');
          setUploadOpen(true);
        }}
        onClose={() => setReplaceOpen(false)}
      />
      <BrochureUploadModal
        open={uploadOpen}
        replacing={Boolean(details?.brochure)}
        uploading={uploading}
        progress={progress}
        error={error}
        onClose={() => setUploadOpen(false)}
        onUpload={upload}
      />
      <BrochureDeleteDialog
        open={deleteOpen}
        productName={productName}
        deleting={deleting}
        onConfirm={remove}
        onClose={() => setDeleteOpen(false)}
      />
    </>
  );
}
