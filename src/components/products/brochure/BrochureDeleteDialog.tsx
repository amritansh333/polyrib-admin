import ConfirmationDialog from '../../ConfirmationDialog';

export default function BrochureDeleteDialog({
  open,
  productName,
  deleting,
  onConfirm,
  onClose,
}: {
  open: boolean;
  productName: string;
  deleting: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <ConfirmationDialog
      open={open}
      title="Remove brochure"
      description={`Remove the brochure from "${productName}"? This action cannot be undone.`}
      confirmLabel={deleting ? 'Removing...' : 'Remove Brochure'}
      cancelLabel="Cancel"
      danger
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}
