import React from 'react';
import { Download } from 'lucide-react';
import type { DataEntity } from '../../../types/admin';
import { cleanText, formatLeadDate, formatStatus } from '../leadUtils';
import '../styles/leads.css';

export default function LeadDownloadHistory({ lead }: { lead: DataEntity }) {
  const [query, setQuery] = React.useState('');
  const [status, setStatus] = React.useState('all');
  const history = Array.isArray(lead.downloadHistory)
    ? [...lead.downloadHistory].sort((a, b) =>
        String(b.downloadedAt || '').localeCompare(String(a.downloadedAt || ''))
      )
    : [];
  const filtered = history.filter((event) => {
    const matchesStatus = status === 'all' || (event.status || 'completed') === status;
    const searchable = [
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
      .toLowerCase();
    return matchesStatus && searchable.includes(query.trim().toLowerCase());
  });

  return (
    <section className="lead-detail-section">
      <header>
        <div className="lead-section-icon">
          <Download />
        </div>
        <div>
          <span>Download history</span>
          <strong>{history.length} recorded events</strong>
        </div>
      </header>
      {history.length > 0 && (
        <div className="lead-history-controls">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search download history"
          />
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">All results</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
            <option value="initiated">Initiated</option>
          </select>
        </div>
      )}
      {history.length === 0 ? (
        <div className="lead-history-empty">No download history is available.</div>
      ) : filtered.length === 0 ? (
        <div className="lead-history-empty">No download events match these controls.</div>
      ) : (
        <div className="lead-history-table-scroll">
          <table className="lead-history-table">
            <thead>
              <tr>
                <th>Document / product</th>
                <th>Identifier</th>
                <th>Downloaded</th>
                <th>Result</th>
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
                const eventStatus = cleanText(event.status) || 'completed';
                return (
                  <tr key={`${event.eventId || event.sessionId || 'download'}-${index}`}>
                    <td>
                      <strong>{name}</strong>
                      <span>
                        {cleanText(event.brochureName) && cleanText(event.productName)
                          ? `Brochure: ${cleanText(event.brochureName)} · Product: ${cleanText(event.productName)}`
                          : 'Document activity'}
                      </span>
                    </td>
                    <td>
                      <span className="lead-break">{identifier}</span>
                    </td>
                    <td>{formatLeadDate(event.downloadedAt)}</td>
                    <td>
                      <span className={`lead-status-badge ${eventStatus}`}>
                        {formatStatus(eventStatus)}
                      </span>
                    </td>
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
