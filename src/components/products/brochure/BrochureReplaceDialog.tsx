import React from 'react';
import ConfirmationDialog from '../../ConfirmationDialog';

export default function BrochureReplaceDialog({
  open,
  productName,
  onConfirm,
  onClose,
}: {
  open: boolean;
  productName: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <ConfirmationDialog
      open={open}
      title="Replace brochure"
      description={`Replace the brochure associated with "${productName}"? The current brochure remains available until the new PDF is uploaded and saved successfully.`}
      confirmLabel="Choose New PDF"
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}
