import { BadgeCheck, CalendarCheck } from 'lucide-react';
import type { DataEntity } from '../../../types/admin';
import { cleanText, formatLeadDate, formatStatus } from '../leadUtils';
import '../styles/leads.css';

export default function LeadVerification({ lead }: { lead: DataEntity }) {
  const status = cleanText(String(lead.status || ''));
  const verified = ['verified', 'otp_verified', 'download_authorized'].includes(status);
  return (
    <section className="lead-detail-section">
      <header>
        <div className="lead-section-icon">
          <BadgeCheck />
        </div>
        <div>
          <span>OTP and verification</span>
          <strong>{formatStatus(status)}</strong>
        </div>
      </header>
      <div className="lead-verification-grid">
        <div>
          <span>Current status</span>
          <strong className={`lead-status-badge ${status}`}>{formatStatus(status)}</strong>
        </div>
        <div>
          <span>Verification state</span>
          <strong className={verified ? 'lead-positive' : 'lead-neutral'}>
            {verified ? 'Verified' : 'Not verified'}
          </strong>
        </div>
        <div>
          <span>Verified date</span>
          <strong>{formatLeadDate(lead.verifiedAt)}</strong>
        </div>
        <div>
          <span>Submission ID</span>
          <strong className="lead-break">{cleanText(lead.submissionId) || 'Not available'}</strong>
        </div>
      </div>
    </section>
  );
}
