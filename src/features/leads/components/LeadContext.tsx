import { Box, ExternalLink, FileText } from 'lucide-react';
import type { DataEntity } from '../../../types/admin';
import { cleanText, formatLeadDate, leadSource } from '../leadUtils';
import '../styles/leads.css';

function Field({ label, value, link }: { label: string; value: React.ReactNode; link?: string }) {
  return (
    <div className="lead-context-field">
      <span>{label}</span>
      {link ? (
        <a href={link}>
          {value}
          <ExternalLink />
        </a>
      ) : (
        <strong>{value || 'Not available'}</strong>
      )}
    </div>
  );
}

export default function LeadContext({
  lead,
  product,
}: {
  lead: DataEntity;
  product: DataEntity | null;
}) {
  const source = leadSource(lead);
  const sourceLabel =
    source === 'resource'
      ? 'Resource Page'
      : source === 'product'
        ? 'Product Brochure'
        : source === 'legacy'
          ? 'Legacy Lead'
          : cleanText(lead.sourceType) || 'Other Source';
  const productName =
    cleanText(product?.name) ||
    cleanText(lead.productName) ||
    cleanText(lead.productSlug) ||
    'Not available';
  const brochureName =
    cleanText(lead.brochureName) || cleanText(lead.brochureSlug) || 'Not available';
  const route = cleanText(lead.currentRoute);

  return (
    <section className="lead-detail-section">
      <header>
        <div className="lead-section-icon">{source === 'resource' ? <FileText /> : <Box />}</div>
        <div>
          <span>Lead source and context</span>
          <strong>{sourceLabel}</strong>
        </div>
      </header>
      <div className="lead-context-grid">
        <Field label="Lead source type" value={sourceLabel} />
        <Field label="Source page" value={cleanText(lead.sourcePage) || 'Not available'} />
        <Field
          label="Current route"
          value={route || 'Not available'}
          link={route && route.startsWith('/') ? route : undefined}
        />
        <Field label="Associated product" value={productName} />
        <Field label="Associated brochure" value={brochureName} />
        <Field label="Product slug" value={cleanText(lead.productSlug) || 'Not available'} />
        <Field label="Brochure slug" value={cleanText(lead.brochureSlug) || 'Not available'} />
      </div>
      <details className="lead-technical-panel">
        <summary>Technical identifiers</summary>
        <div className="lead-context-grid">
          <Field label="MongoDB document ID" value={cleanText(lead.id) || 'Not available'} />
          <Field label="Submission ID" value={cleanText(lead.submissionId) || 'Not available'} />
          <Field label="Product ID" value={cleanText(lead.productId) || 'Not available'} />
          <Field label="Brochure ID" value={cleanText(lead.brochureId) || 'Not available'} />
          <Field
            label="Document version"
            value={typeof lead.__v === 'number' ? String(lead.__v) : 'Not available'}
          />
        </div>
      </details>
    </section>
  );
}
