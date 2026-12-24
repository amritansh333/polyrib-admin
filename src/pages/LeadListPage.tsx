import React from 'react';
import { RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';
import type { DataEntity } from '../types/admin';
import LeadToolbar from '../features/leads/components/LeadToolbar';
import LeadViewToggle, { type LeadViewMode } from '../features/leads/components/LeadViewToggle';
import LeadMetricCards, {
  type LeadSummaryData,
} from '../features/leads/components/LeadMetricCards';
import LeadCollection from '../features/leads/components/LeadCollection';
import { toLeadEntity } from '../repositories/transformers';
import type { BackendEntityDto } from '../repositories/dto';
import '../features/leads/styles/leads.css';

type AdminListResponse = {
  data?: BackendEntityDto[];
  pagination?: { page: number; limit: number; total: number; pages: number };
};

export default function LeadListPage() {
  const navigate = useNavigate();
  const [query, setQuery] = React.useState('');
  const [debouncedQuery, setDebouncedQuery] = React.useState('');
  const [status, setStatus] = React.useState('all');
  const [sourceType, setSourceType] = React.useState('all');
  const [activity, setActivity] = React.useState('all');
  const [dateFrom, setDateFrom] = React.useState('');
  const [dateTo, setDateTo] = React.useState('');
  const [sort, setSort] = React.useState('createdAt:desc');
  const [viewMode, setViewMode] = React.useState<LeadViewMode>('table');
  const [rows, setRows] = React.useState<DataEntity[]>([]);
  const [summary, setSummary] = React.useState<LeadSummaryData | null>(null);
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [refreshVersion, setRefreshVersion] = React.useState(0);

  React.useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedQuery(query), 300);
    return () => window.clearTimeout(timeout);
  }, [query]);

  React.useEffect(
    () => setPage(1),
    [debouncedQuery, status, sourceType, activity, dateFrom, dateTo, sort]
  );

  React.useEffect(() => {
    let active = true;
    const params = {
      search: debouncedQuery || undefined,
      status: status !== 'all' ? status : undefined,
      sourceType: sourceType !== 'all' ? sourceType : undefined,
      activity: activity !== 'all' ? activity : undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      sort,
      page,
      limit: 10,
    };
    setLoading(true);
    setError(null);
    Promise.all([
      api.get<AdminListResponse>('/admin/leads', { params }),
      api.get<{ data: LeadSummaryData }>('/admin/leads/summary', { params }),
    ])
      .then(([listResponse, summaryResponse]) => {
        if (!active) return;
        setRows((listResponse.data?.data || []).map(toLeadEntity));
        const pagination = listResponse.data?.pagination;
        setPage(pagination?.page || 1);
        setTotalPages(pagination?.pages || 1);
        setTotal(pagination?.total || 0);
        setSummary(summaryResponse.data?.data || null);
      })
      .catch((requestError: any) => {
        if (active) setError(requestError?.message || 'Unable to load leads.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debouncedQuery, status, sourceType, activity, dateFrom, dateTo, sort, page, refreshVersion]);

  return (
    <main className="lead-module-page">
      <header className="lead-module-header">
        <div>
          <span className="lead-module-eyebrow">Lead intelligence</span>
          <h1>Leads</h1>
          <p>Customer submissions and brochure engagement</p>
        </div>
        <div className="lead-module-actions">
          <button
            type="button"
            className="lead-module-button"
            onClick={() => setRefreshVersion((value) => value + 1)}
          >
            <RefreshCw />
            Refresh
          </button>
        </div>
      </header>
      <LeadMetricCards summary={summary} total={total} />
      <LeadToolbar
        query={query}
        onQueryChange={setQuery}
        status={status}
        onStatusChange={setStatus}
        sourceType={sourceType}
        onSourceTypeChange={setSourceType}
        activity={activity}
        onActivityChange={setActivity}
        dateFrom={dateFrom}
        onDateFromChange={setDateFrom}
        dateTo={dateTo}
        onDateToChange={setDateTo}
        sort={sort}
        onSortChange={setSort}
        onRefresh={() => setRefreshVersion((value) => value + 1)}
      />
      <LeadViewToggle value={viewMode} onChange={setViewMode} />
      <LeadCollection
        rows={rows}
        loading={loading}
        error={error}
        viewMode={viewMode}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        onView={(lead) => navigate(`/leads/${lead.id}`)}
      />
    </main>
  );
}
