import React from 'react';
import './Leads.css';

export type LeadsSummaryData = {
  totalLeads: number;
  verifiedLeads: number;
  totalBrochureViews: number;
  totalDownloads: number;
  uniqueProductsViewed: number;
  uniqueProductsDownloaded: number;
};

export default function LeadsSummary({
  summary,
  total,
}: {
  summary: LeadsSummaryData | null;
  total: number;
}) {
  const items = [
    ['Total Leads', total],
    ['Verified Leads', summary?.verifiedLeads ?? 0],
    ['Brochure Views', summary?.totalBrochureViews ?? 0],
    ['Downloads', summary?.totalDownloads ?? 0],
    ['Products Viewed', summary?.uniqueProductsViewed ?? 0],
    ['Products Downloaded', summary?.uniqueProductsDownloaded ?? 0],
  ] as const;

  return (
    <section className="leads-summary-grid" aria-label="Lead summary">
      {items.map(([label, value]) => (
        <article className="leads-summary-card" key={label}>
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {label}
          </span>
          <strong>{value}</strong>
        </article>
      ))}
    </section>
  );
}
