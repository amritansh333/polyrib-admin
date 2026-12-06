import React from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import PageContainer from '../components/PageContainer';
import Button from '../components/Button';
import useResourceCollection from '../hooks/useResourceCollection';
import api from '../lib/api';
import LeadsSummary, { type LeadsSummaryData } from '../components/leads/LeadsSummary';
import LeadsToolbar from '../components/leads/LeadsToolbar';
import LeadsTable from '../components/leads/LeadsTable';
import type { DataEntity } from '../types/admin';

export default function LeadListPage() {
  const navigate = useNavigate();
  const collection = useResourceCollection('leads');
  const [summary, setSummary] = React.useState<LeadsSummaryData | null>(null);
  const [summaryError, setSummaryError] = React.useState(false);
  const [summaryRefresh, setSummaryRefresh] = React.useState(0);

  const refreshAll = React.useCallback(() => {
    setSummaryRefresh((current) => current + 1);
    void collection.refresh();
  }, [collection]);

  React.useEffect(() => {
    let active = true;
    const timeout = window.setTimeout(() => {
      api
        .get('/admin/leads/summary', {
          params: {
            search: collection.query || undefined,
            status: collection.status !== 'all' ? collection.status : undefined,
            activity: collection.activity !== 'all' ? collection.activity : undefined,
          },
        })
        .then((response) => {
          if (active) setSummary(response.data?.data ?? null);
        })
        .catch(() => {
          if (active) setSummaryError(true);
        });
    }, 300);
    return () => {
      window.clearTimeout(timeout);
      active = false;
    };
  }, [collection.query, collection.status, collection.activity, collection.page, summaryRefresh]);

  return (
    <>
      <PageHeader
        eyebrow="Lead Intelligence"
        title="Leads"
        description="Track verified document access and product interest signals."
        breadcrumbs={[
          { to: '/dashboard', label: 'Admin' },
          { to: '/leads', label: 'Leads' },
        ]}
        action={
          <Button type="button" variant="outline" onClick={refreshAll}>
            Refresh
          </Button>
        }
        meta={
          <span className="inline-flex rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-bold text-primary">
            {collection.total} records
          </span>
        }
      />

      <PageContainer className="leads-page space-y-6">
        {summaryError && (
          <p className="text-sm text-muted-foreground">Aggregate lead metrics are unavailable.</p>
        )}
        <LeadsSummary summary={summary} total={collection.total} />
        <LeadsToolbar
          query={collection.query}
          onQueryChange={collection.setQuery}
          status={collection.status}
          onStatusChange={collection.setStatus}
          activity={collection.activity}
          onActivityChange={collection.setActivity}
          onRefresh={refreshAll}
        />
        <LeadsTable
          rows={collection.rows}
          loading={collection.loading}
          error={collection.error}
          page={collection.page}
          totalPages={collection.totalPages}
          onPageChange={collection.setPage}
          onView={(row: DataEntity) => navigate(`/leads/${row.id}`)}
        />
      </PageContainer>
    </>
  );
}
