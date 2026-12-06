import React from 'react';
import { Upload } from 'lucide-react';
import Modal from '../../Modal';
import Button from '../../Button';

const MAX_FILE_SIZE = 25 * 1024 * 1024;

type Props = {
  open: boolean;
  replacing: boolean;
  uploading: boolean;
  progress: number;
  error: string;
  onClose: () => void;
  onUpload: (file: File) => void;
};

export default function BrochureUploadModal({
  open,
  replacing,
  uploading,
  progress,
  error,
  onClose,
  onUpload,
}: Props) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [file, setFile] = React.useState<File | null>(null);
  const [dragging, setDragging] = React.useState(false);
  const [validationError, setValidationError] = React.useState('');

  React.useEffect(() => {
    if (!open) {
      setFile(null);
      setValidationError('');
      setDragging(false);
    }
  }, [open]);

  const selectFile = (selected?: File) => {
    setValidationError('');
    if (!selected) return;
    const extension = selected.name.toLowerCase().endsWith('.pdf');
    if (!extension || (selected.type && selected.type !== 'application/pdf')) {
      setFile(null);
      setValidationError('Please select a PDF file.');
      return;
    }
    if (selected.size > MAX_FILE_SIZE) {
      setFile(null);
      setValidationError('The brochure must be 25 MB or smaller.');
      return;
    }
    setFile(selected);
  };

  return (
    <Modal
      open={open}
      title={replacing ? 'Replace Brochure' : 'Upload Brochure'}
      description={
        replacing
          ? 'The existing brochure remains available until the replacement is uploaded and saved successfully.'
          : 'Upload a PDF to make it available through the secure brochure flow.'
      }
      onClose={uploading ? () => {} : onClose}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={uploading}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => file && onUpload(file)}
            disabled={!file || uploading}
          >
            <Upload />
            {uploading ? `Uploading ${progress}%` : replacing ? 'Replace Brochure' : 'Upload Brochure'}
          </Button>
        </>
      }
    >
      <div
        className={`flex min-h-44 flex-col items-center justify-center border border-dashed p-6 text-center transition-colors ${
          dragging ? 'border-primary bg-primary/5' : 'border-divider bg-surface-subtle'
        }`}
        onDragEnter={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          selectFile(event.dataTransfer.files?.[0]);
        }}
      >
        <Upload className="mb-3 h-7 w-7 text-muted-foreground" />
        <p className="text-sm font-semibold text-charcoal">Drag and drop a PDF here</p>
        <p className="mt-1 text-xs text-muted-foreground">Maximum size: 25 MB</p>
        <Button type="button" variant="outline" className="mt-4" onClick={() => inputRef.current?.click()} disabled={uploading}>
          Browse Files
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(event) => selectFile(event.target.files?.[0])}
        />
      </div>

      {file && (
        <div className="mt-4 border border-divider px-4 py-3 text-sm">
          <p className="font-semibold text-charcoal">{file.name}</p>
          <p className="mt-1 text-muted-foreground">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
        </div>
      )}
      {uploading && (
        <div className="mt-4">
          <div className="h-2 overflow-hidden bg-surface-subtle">
            <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Upload status: {progress}%</p>
        </div>
      )}
      {(validationError || error) && (
        <p className="mt-4 text-sm font-semibold text-red-600">{validationError || error}</p>
      )}
    </Modal>
  );
}
