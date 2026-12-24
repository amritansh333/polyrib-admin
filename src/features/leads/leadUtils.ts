import type { DataEntity } from '../../types/admin';

export type LeadSource = 'product' | 'resource' | 'legacy' | 'other';

export function cleanText(value?: string | null): string {
  return typeof value === 'string' && value.trim() ? value.trim() : '';
}

export function leadName(lead: DataEntity): string {
  return (
    [cleanText(lead.firstName), cleanText(lead.lastName)].filter(Boolean).join(' ') ||
    'Unknown lead'
  );
}

export function leadSource(lead: DataEntity): LeadSource {
  if (lead.sourceType === 'resources') return 'resource';
  if (lead.sourceType === 'product') return 'product';
  if (!lead.sourceType && lead._id) return 'legacy';
  return 'other';
}

export function leadInterest(lead: DataEntity): string {
  if (leadSource(lead) === 'resource') {
    return cleanText(lead.brochureName) || cleanText(lead.brochureSlug) || 'Resource brochure';
  }
  return cleanText(lead.productName) || cleanText(lead.productSlug) || 'Product not available';
}

export function formatLeadDate(value?: string | null): string {
  if (!value) return 'Not available';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatStatus(value?: string | null): string {
  return (
    cleanText(value)
      ?.replace(/[_-]+/g, ' ')
      .replace(/\b\w/g, (letter) => letter.toUpperCase()) || 'Not available'
  );
}
