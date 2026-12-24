import { Building2, Mail, Phone, UserRound } from 'lucide-react';
import type { DataEntity } from '../../../types/admin';
import { cleanText, leadName } from '../leadUtils';
import '../styles/leads.css';

export default function LeadProfile({ lead }: { lead: DataEntity }) {
  return (
    <section className="lead-detail-section">
      <header>
        <div className="lead-section-icon">
          <UserRound />
        </div>
        <div>
          <span>Customer profile</span>
          <strong>{leadName(lead)}</strong>
        </div>
      </header>
      <div className="lead-profile-grid">
        <div>
          <span>First name</span>
          <strong>{cleanText(lead.firstName) || 'Not available'}</strong>
        </div>
        <div>
          <span>Last name</span>
          <strong>{cleanText(lead.lastName) || 'Not available'}</strong>
        </div>
        <div>
          <span>Full name</span>
          <strong>{leadName(lead)}</strong>
        </div>
        <div>
          <span>Company</span>
          <strong>
            <Building2 />
            {cleanText(lead.companyName) || 'Not available'}
          </strong>
        </div>
        <div>
          <span>Email</span>
          {lead.email ? (
            <a href={`mailto:${lead.email}`}>
              <Mail />
              {lead.email}
            </a>
          ) : (
            <strong>Not available</strong>
          )}
        </div>
        <div>
          <span>Mobile</span>
          {lead.mobileNumber ? (
            <a href={`tel:${lead.mobileNumber}`}>
              <Phone />
              {lead.mobileNumber}
            </a>
          ) : (
            <strong>Not available</strong>
          )}
        </div>
      </div>
    </section>
  );
}
