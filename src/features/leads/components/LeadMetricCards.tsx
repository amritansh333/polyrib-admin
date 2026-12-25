import { Activity, Download, Eye, ShieldCheck, Users } from 'lucide-react';
import '../styles/leads.css';

export type LeadSummaryData = {
  totalLeads: number;
  verifiedLeads: number;
  unverifiedLeads?: number;
  totalBrochureViews: number;
  totalDownloads: number;
  uniqueProductsViewed: number;
  uniqueProductsDownloaded: number;
};

export default function LeadMetricCards({
  summary,
  total,
}: {
  summary: LeadSummaryData | null;
  total: number;
}) {
  const cards = [
    { label: 'Total leads', value: total, icon: Users },
    { label: 'Verified leads', value: summary?.verifiedLeads ?? 0, icon: ShieldCheck },
    {
      label: 'Unverified leads',
      value: summary?.unverifiedLeads ?? Math.max(0, total - (summary?.verifiedLeads ?? 0)),
      icon: Users,
    },
    { label: 'Document views', value: summary?.totalBrochureViews ?? 0, icon: Eye },
    { label: 'Downloads', value: summary?.totalDownloads ?? 0, icon: Download },
    { label: 'Products viewed', value: summary?.uniqueProductsViewed ?? 0, icon: Activity },
  ];
  return (
    <section className="lead-metric-grid" aria-label="Lead summary">
      {cards.map(({ label, value, icon: Icon }) => (
        <article className="lead-metric-card" key={label}>
          <span className="lead-metric-icon">
            <Icon aria-hidden="true" />
          </span>
          <div>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        </article>
      ))}
    </section>
  );
}
