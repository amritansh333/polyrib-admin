import React from 'react';
import { Eye } from 'lucide-react';
import Button from '../Button';
import EmptyState from '../EmptyState';
import LoadingSkeleton from '../LoadingSkeleton';
import Pagination from '../Pagination';
import type { DataEntity } from '../../types/admin';
import './Leads.css';

const value = (input?: string | null) => input?.trim() || '-';

export function formatLeadDate(input?: string) {
  if (!input) return '-';
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function leadName(row: DataEntity) {
  return [row.firstName, row.lastName].filter(Boolean).join(' ').trim() || '-';
}

function leadInterest(row: DataEntity) {
  if (row.sourceType === 'resources') {
    return row.brochureName || 'Resources / Brochure';
  }
  return value(row.productName);
}

export default function LeadsTable({
  rows,
  loading,
  error,
  page,
  totalPages,
  onPageChange,
  onView,
}: {
  rows: DataEntity[];
  loading: boolean;
  error: string | null;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onView: (row: DataEntity) => void;
}) {
  if (loading) return <LoadingSkeleton className="h-64 w-full" />;
  if (error) return <EmptyState title="Unable to load leads" description={error} />;
  if (rows.length === 0)
    return (
      <EmptyState
        title="No leads found"
        description="Adjust the search or filters and try again."
      />
    );

  return (
    <>
      <div className="leads-table-wrap">
        <table className="leads-table">
          <thead>
            <tr>
              <th style={{ width: 170 }}>Lead</th>
              <th style={{ width: 150 }}>Company</th>
              <th style={{ width: 210 }}>Contact</th>
              <th style={{ width: 180 }}>Interest</th>
              <th style={{ width: 70 }}>Views</th>
              <th style={{ width: 80 }}>Downloads</th>
              <th style={{ width: 140 }}>Last viewed</th>
              <th style={{ width: 140 }}>Last downloaded</th>
              <th style={{ width: 120 }}>Status</th>
              <th style={{ width: 140 }}>Created</th>
              <th style={{ width: 90 }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} onClick={() => onView(row)}>
                <td>
                  <strong className="text-charcoal">{leadName(row)}</strong>
                </td>
                <td>{value(row.companyName)}</td>
                <td>
                  <div className="break-words">{value(row.email)}</div>
                  <div className="text-xs text-muted-foreground">{value(row.mobileNumber)}</div>
                </td>
                <td>{leadInterest(row)}</td>
                <td>{row.viewCount ?? 0}</td>
                <td>{row.downloadCount ?? 0}</td>
                <td>{formatLeadDate(row.lastViewedAt)}</td>
                <td>{formatLeadDate(row.lastDownloadedAt)}</td>
                <td>
                  <span className={`lead-status ${String(row.status || '').toLowerCase()}`}>
                    {value(String(row.status || '').replace(/_/g, ' '))}
                  </span>
                </td>
                <td>{formatLeadDate(row.createdAt)}</td>
                <td onClick={(event) => event.stopPropagation()}>
                  <Button type="button" variant="outline" size="sm" onClick={() => onView(row)}>
                    <Eye className="h-4 w-4" />
                    View
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination page={page} totalPages={totalPages} onPageChange={onPageChange} />
      </div>

      <div className="lead-card-list">
        {rows.map((row) => (
          <article className="lead-card" key={row.id}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <strong className="block break-words text-charcoal">{leadName(row)}</strong>
                <span className="text-sm text-muted-foreground">{value(row.companyName)}</span>
              </div>
              <span className={`lead-status ${String(row.status || '').toLowerCase()}`}>
                {value(String(row.status || '').replace(/_/g, ' '))}
              </span>
            </div>
            <div className="lead-card-grid mt-3">
              <div>
                <span className="text-xs text-muted-foreground">Interest</span>
                <div>{leadInterest(row)}</div>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Views / Downloads</span>
                <div>
                  {row.viewCount ?? 0} / {row.downloadCount ?? 0}
                </div>
              </div>
              <div className="break-words">
                <span className="text-xs text-muted-foreground">Email</span>
                <div>{value(row.email)}</div>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Mobile</span>
                <div>{value(row.mobileNumber)}</div>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3 w-full"
              onClick={() => onView(row)}
            >
              <Eye className="h-4 w-4" />
              View details
            </Button>
          </article>
        ))}
        <Pagination page={page} totalPages={totalPages} onPageChange={onPageChange} />
      </div>
    </>
  );
}
