import React from 'react';
import { Eye } from 'lucide-react';
import type { DataEntity } from '../../../types/admin';
import { cleanText, formatLeadDate } from '../leadUtils';
import '../styles/leads.css';

export default function LeadViewHistory({ lead }: { lead: DataEntity }) {
  const [query, setQuery] = React.useState('');
  const history = Array.isArray(lead.viewHistory)
    ? [...lead.viewHistory].sort((a, b) =>
        String(b.viewedAt || '').localeCompare(String(a.viewedAt || ''))
      )
    : [];
  const filtered = history.filter((event) =>
    [
      event.brochureName,
      event.brochureSlug,
      event.productName,
      event.productSlug,
      event.sessionId,
      event.eventId,
      event.ip,
    ]
      .map((value) => cleanText(value))
      .join(' ')
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  );

  return (
    <section className="lead-detail-section">
      <header>
        <div className="lead-section-icon">
          <Eye />
        </div>
        <div>
          <span>View history</span>
          <strong>
            {typeof lead.viewCount === 'number'
              ? `${lead.viewCount} stored views`
              : 'Unavailable on legacy lead'}
          </strong>
        </div>
      </header>
      {history.length > 0 && (
        <div className="lead-history-controls">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search view history"
          />
        </div>
      )}
      {history.length === 0 ? (
        <div className="lead-history-empty">No view history is available for this lead.</div>
      ) : filtered.length === 0 ? (
        <div className="lead-history-empty">No view events match your search.</div>
      ) : (
        <div className="lead-history-table-scroll">
          <table className="lead-history-table">
            <thead>
              <tr>
                <th>Viewed document / product</th>
                <th>Identifier</th>
                <th>Viewed</th>
                <th>Session</th>
                <th>Technical details</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((event, index) => {
                const name =
                  cleanText(event.brochureName) ||
                  cleanText(event.productName) ||
                  cleanText(event.brochureSlug) ||
                  cleanText(event.productSlug) ||
                  'Unnamed document';
                const identifier =
                  cleanText(event.brochureSlug) || cleanText(event.productSlug) || 'Not available';
                return (
                  <tr key={`${event.eventId || event.sessionId || 'view'}-${index}`}>
                    <td>
                      <strong>{name}</strong>
                    </td>
                    <td>
                      <span className="lead-break">{identifier}</span>
                    </td>
                    <td>{formatLeadDate(event.viewedAt)}</td>
                    <td>
                      <span className="lead-break">
                        {cleanText(event.sessionId) || 'Not available'}
                      </span>
                    </td>
                    <td>
                      <details>
                        <summary>View details</summary>
                        <div>
                          <b>IP:</b> {cleanText(event.ip) || 'Not available'}
                          <br />
                          <b>Event ID:</b>{' '}
                          <span className="lead-break">
                            {cleanText(event.eventId) || 'Not available'}
                          </span>
                          <br />
                          <b>Device:</b>{' '}
                          <span className="lead-wrap">
                            {cleanText(event.userAgent) || 'Not available'}
                          </span>
                          <br />
                          <b>Brochure ID:</b> {cleanText(event.brochureId) || 'Not available'}
                          <br />
                          <b>Product ID:</b> {cleanText(event.productId) || 'Not available'}
                        </div>
                      </details>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
