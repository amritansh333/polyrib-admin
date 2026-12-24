import { CheckCircle2, Download, Eye, UserPlus } from 'lucide-react';
import type { DataEntity } from '../../../types/admin';
import { cleanText, formatLeadDate } from '../leadUtils';
import '../styles/leads.css';

type TimelineEvent = {
  key: string;
  type: 'submission' | 'verification' | 'download' | 'view';
  date: string;
  title: string;
  detail: string;
};

export default function LeadTimeline({ lead }: { lead: DataEntity }) {
  const events: TimelineEvent[] = [];
  if (lead.createdAt)
    events.push({
      key: 'submission',
      type: 'submission',
      date: lead.createdAt,
      title: 'Lead submitted',
      detail: cleanText(lead.companyName)
        ? `Submitted by ${cleanText(lead.companyName)}`
        : 'Customer submitted contact details',
    });
  if (lead.verifiedAt)
    events.push({
      key: 'verification',
      type: 'verification',
      date: lead.verifiedAt,
      title: 'OTP verification completed',
      detail: 'Lead status changed to a verified state',
    });
  (lead.downloadHistory || []).forEach((event, index) => {
    if (!event.downloadedAt) return;
    events.push({
      key: `download-${event.eventId || index}`,
      type: 'download',
      date: event.downloadedAt,
      title: event.status === 'failed' ? 'Document download failed' : 'Document downloaded',
      detail:
        cleanText(event.brochureName) ||
        cleanText(event.productName) ||
        cleanText(event.brochureSlug) ||
        cleanText(event.productSlug) ||
        'Document',
    });
  });
  (lead.viewHistory || []).forEach((event, index) => {
    if (!event.viewedAt) return;
    events.push({
      key: `view-${event.eventId || index}`,
      type: 'view',
      date: event.viewedAt,
      title: 'Document viewed',
      detail:
        cleanText(event.brochureName) ||
        cleanText(event.productName) ||
        cleanText(event.brochureSlug) ||
        cleanText(event.productSlug) ||
        'Document',
    });
  });
  events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()).reverse();
  const icons = { submission: UserPlus, verification: CheckCircle2, download: Download, view: Eye };

  return (
    <section className="lead-detail-section">
      <header>
        <div className="lead-section-icon">
          <CheckCircle2 />
        </div>
        <div>
          <span>Customer journey</span>
          <strong>Chronological activity timeline</strong>
        </div>
      </header>
      {events.length === 0 ? (
        <div className="lead-history-empty">No dated activity is available.</div>
      ) : (
        <div className="lead-timeline">
          {events.map((event) => {
            const Icon = icons[event.type];
            return (
              <article className={`lead-timeline-item ${event.type}`} key={event.key}>
                <div className="lead-timeline-icon">
                  <Icon />
                </div>
                <div>
                  <span>{formatLeadDate(event.date)}</span>
                  <strong>{event.title}</strong>
                  <p>{event.detail}</p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
