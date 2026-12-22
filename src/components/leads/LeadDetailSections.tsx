import React from 'react';
import type { DataEntity } from '../../types/admin';
import './Leads.css';

export function formatLeadDate(value?: string) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function display(value?: string | null) {
  return value?.trim() || '-';
}

export function LeadContactCard({ item }: { item: DataEntity }) {
  return (
    <section className="lead-detail-card">
      <header className="lead-detail-card-header">Contact information</header>
      <div className="lead-detail-card-body grid gap-3 sm:grid-cols-2">
        <DetailField label="First name" value={display(item.firstName)} />
        <DetailField label="Last name" value={display(item.lastName)} />
        <DetailField
          label="Email"
          value={
            item.email ? (
              <a className="break-all text-primary hover:underline" href={`mailto:${item.email}`}>
                {item.email}
              </a>
            ) : (
              '-'
            )
          }
        />
        <DetailField
          label="Mobile number"
          value={
            item.mobileNumber ? (
              <a className="text-primary hover:underline" href={`tel:${item.mobileNumber}`}>
                {item.mobileNumber}
              </a>
            ) : (
              '-'
            )
          }
        />
        <DetailField label="Company" value={display(item.companyName)} />
      </div>
    </section>
  );
}

export function LeadProductCard({
  item,
  product,
}: {
  item: DataEntity;
  product: { name?: string; slug?: string; image?: string; currentRoute?: string } | null;
}) {
  const route = item.currentRoute || (item.productSlug ? `/${item.productSlug}` : '');
  const isResourcesLead = item.sourceType === 'resources';
  return (
    <section className="lead-detail-card">
      <header className="lead-detail-card-header">
        {isResourcesLead ? 'Brochure interest' : 'Product interest'}
      </header>
      <div className="lead-detail-card-body grid gap-3">
        {isResourcesLead ? (
          <>
            <DetailField label="Initial brochure" value={display(item.brochureName)} />
            <DetailField label="Brochure slug" value={display(item.brochureSlug)} />
            <DetailField label="Source page" value={display(item.sourcePage || '/resources')} />
            <details className="lead-technical">
              <summary>Technical information</summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <DetailField label="Brochure ID" value={display(item.brochureId)} />
                <DetailField label="Lead ID" value={display(item.id)} />
                <DetailField label="Submission ID" value={display((item as any).submissionId)} />
              </div>
            </details>
          </>
        ) : (
          <>
            {product?.image && (
              <img
                src={product.image}
                alt={display(product.name || item.productName)}
                className="h-36 w-full rounded-2xl border border-divider object-cover"
              />
            )}
            <DetailField label="Product name" value={display(product?.name || item.productName)} />
            <DetailField label="Product slug" value={display(product?.slug || item.productSlug)} />
            <DetailField
              label="Current route"
              value={
                route ? (
                  <a className="break-all text-primary hover:underline" href={route}>
                    {route}
                  </a>
                ) : (
                  '-'
                )
              }
            />
            <details className="lead-technical">
              <summary>Technical information</summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <DetailField label="Product ID" value={display(item.productId)} />
                <DetailField label="Lead ID" value={display(item.id)} />
                <DetailField label="Submission ID" value={display((item as any).submissionId)} />
              </div>
            </details>
          </>
        )}
      </div>
    </section>
  );
}

export function LeadVerificationCard({ item }: { item: DataEntity }) {
  return (
    <section className="lead-detail-card">
      <header className="lead-detail-card-header">Verification and activity</header>
      <div className="lead-detail-card-body grid gap-3 sm:grid-cols-2">
        <DetailField
          label="Lead status"
          value={display(String(item.status || '').replace(/_/g, ' ') || '-')}
        />
        <DetailField label="Verified at" value={formatLeadDate(item.verifiedAt)} />
        <DetailField label="Last viewed" value={formatLeadDate(item.lastViewedAt)} />
        <DetailField label="Last downloaded" value={formatLeadDate(item.lastDownloadedAt)} />
      </div>
    </section>
  );
}

export function LeadActivitySummary({ item }: { item: DataEntity }) {
  const downloads = Array.isArray(item.downloadHistory) ? item.downloadHistory : [];
  const views = Array.isArray(item.viewHistory) ? item.viewHistory : [];
  const completedDownloads = downloads.filter(
    (event) => !event.status || event.status === 'completed'
  );
  const sessions = new Set([...views, ...downloads].map((event) => event.sessionId).filter(Boolean))
    .size;
  const isResourcesLead = item.sourceType === 'resources';
  const items = [
    ['Total Views', item.viewCount ?? views.length],
    ['Total Downloads', item.downloadCount ?? completedDownloads.length],
    [
      isResourcesLead ? 'Unique Brochures Viewed' : 'Unique Products Viewed',
      new Set(
        views
          .map((event) => (isResourcesLead ? event.brochureSlug : event.productSlug))
          .filter(Boolean)
      ).size,
    ],
    [
      isResourcesLead ? 'Unique Brochures Downloaded' : 'Unique Products Downloaded',
      new Set(
        completedDownloads
          .map((event) => (isResourcesLead ? event.brochureSlug : event.productSlug))
          .filter(Boolean)
      ).size,
    ],
    ['Authorization Sessions', sessions],
  ] as const;

  return (
    <section className="lead-detail-card">
      <header className="lead-detail-card-header">Brochure activity summary</header>
      <div className="lead-detail-card-body grid grid-cols-2 gap-3 lg:grid-cols-5">
        {items.map(([label, count]) => (
          <div key={label} className="min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {label}
            </span>
            <strong className="mt-1 block text-xl text-charcoal">{count}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

export function LeadViewHistory({ item }: { item: DataEntity }) {
  const isResourcesLead = item.sourceType === 'resources';
  const history = [...(item.viewHistory || [])].sort((a, b) =>
    String(b.viewedAt || '').localeCompare(String(a.viewedAt || ''))
  );
  return (
    <section className="lead-detail-card lead-history-section">
      <header className="lead-detail-card-header">
        {isResourcesLead ? 'Brochure view history' : 'Product view history'}
      </header>
      {history.length === 0 ? (
        <div className="lead-detail-card-body text-sm text-muted-foreground">
          No brochure views recorded.
        </div>
      ) : (
        history.map((event, index) => (
          <div
            className="lead-history-row"
            key={`${event.eventId || event.productSlug || 'view'}-${index}`}
          >
            <div className="min-w-0">
              <strong className="block break-words text-charcoal">
                {display(
                  isResourcesLead
                    ? event.brochureName || event.brochureSlug
                    : event.productName || event.productSlug
                )}
              </strong>
              <span className="text-xs text-muted-foreground">
                {display(isResourcesLead ? event.brochureSlug : event.productSlug)}
              </span>
            </div>
            <span className="text-charcoal-light">{formatLeadDate(event.viewedAt)}</span>
            <details className="lead-technical">
              <summary>Session</summary>
              <span className="mt-1 block break-all text-xs">{display(event.sessionId)}</span>
            </details>
          </div>
        ))
      )}
    </section>
  );
}

export function LeadDownloadHistory({ item }: { item: DataEntity }) {
  const isResourcesLead = item.sourceType === 'resources';
  const history = [...(item.downloadHistory || [])].sort((a, b) =>
    String(b.downloadedAt || '').localeCompare(String(a.downloadedAt || ''))
  );
  return (
    <section className="lead-detail-card lead-history-section">
      <header className="lead-detail-card-header">Brochure download history</header>
      {history.length === 0 ? (
        <div className="lead-detail-card-body text-sm text-muted-foreground">
          No brochure downloads recorded.
        </div>
      ) : (
        history.map((event, index) => {
          const status = event.status || 'completed';
          return (
            <div
              className="lead-history-row"
              key={`${event.eventId || event.productSlug || 'download'}-${index}`}
            >
              <div className="min-w-0">
                <strong className="block break-words text-charcoal">
                  {display(
                    isResourcesLead
                      ? event.brochureName || event.brochureSlug
                      : event.productName || event.productSlug
                  )}
                </strong>
                <span className="text-xs text-muted-foreground">
                  {display(isResourcesLead ? event.brochureSlug : event.productSlug)}
                </span>
              </div>
              <span className="text-charcoal-light">{formatLeadDate(event.downloadedAt)}</span>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`lead-status ${status}`}>{status}</span>
                <details className="lead-technical">
                  <summary>Session</summary>
                  <span className="mt-1 block break-all text-xs">{display(event.sessionId)}</span>
                </details>
              </div>
            </div>
          );
        })
      )}
    </section>
  );
}

export function LeadAdditionalInformation({ item }: { item: DataEntity }) {
  const known = new Set([
    'id',
    '_id',
    'submissionId',
    'firstName',
    'lastName',
    'email',
    'mobileNumber',
    'companyName',
    'productId',
    'productName',
    'productSlug',
    'currentRoute',
    'sourceType',
    'sourcePage',
    'brochureId',
    'brochureSlug',
    'brochureName',
    'status',
    'verifiedAt',
    'lastViewedAt',
    'lastDownloadedAt',
    'viewCount',
    'downloadCount',
    'viewHistory',
    'downloadHistory',
    'brochureDownloads',
    'createdAt',
    'updatedAt',
    '__v',
  ]);
  const entries = Object.entries(item).filter(
    ([key, value]) => !known.has(key) && value !== undefined && value !== null && value !== ''
  );
  if (item.sourceType === 'resources') {
    return (
      <section className="lead-detail-card">
        <header className="lead-detail-card-header">Additional information</header>
        <div className="lead-detail-card-body grid gap-3 sm:grid-cols-2">
          <DetailField label="Lead source" value="Resources Page" />
          <DetailField label="Source route" value={display(item.sourcePage || '/resources')} />
          <DetailField label="Initial brochure" value={display(item.brochureName)} />
          <DetailField label="Total downloads" value={String(item.downloadCount ?? 0)} />
          <DetailField label="Contact email" value={display(item.email)} />
          <DetailField label="Mobile number" value={display(item.mobileNumber)} />
          <DetailField label="Verification status" value={display(item.status)} />
        </div>
      </section>
    );
  }
  if (entries.length === 0) return null;
  return (
    <section className="lead-detail-card">
      <header className="lead-detail-card-header">Additional information</header>
      <div className="lead-detail-card-body grid gap-3 sm:grid-cols-2">
        {entries.map(([key, value]) => (
          <DetailField
            key={key}
            label={key.replace(/([A-Z])/g, ' $1').replace(/^./, (letter) => letter.toUpperCase())}
            value={typeof value === 'object' ? JSON.stringify(value) : String(value)}
          />
        ))}
      </div>
    </section>
  );
}

function DetailField({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 break-words text-sm font-semibold text-charcoal">{value}</dd>
    </div>
  );
}
