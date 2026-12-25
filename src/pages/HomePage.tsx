import React from 'react';
import { Download, PackagePlus, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import PageContainer from '../components/PageContainer';
import { useRepository } from '../repositories/RepositoryProvider';
import { useToast } from '../providers/ToastProvider';
import { downloadCsv } from '../utils/csv';
import useDashboardData from '../hooks/useDashboardData';
import DashboardFilters from '../features/dashboard/components/DashboardFilters';
import DashboardKpiGrid from '../features/dashboard/components/DashboardKpiGrid';
import DashboardAnalytics from '../features/dashboard/components/DashboardAnalytics';
import RecentActivityFeed from '../features/dashboard/components/RecentActivityFeed';
import RecentLeadsTable from '../features/dashboard/components/RecentLeadsTable';
import RecentDownloadsTable from '../features/dashboard/components/RecentDownloadsTable';
import LatestProducts from '../features/dashboard/components/LatestProducts';
import '../features/dashboard/styles/dashboard.css';

export default function HomePage() {
  const navigate = useNavigate();
  const toast = useToast();
  const repository = useRepository();
  const [query, setQuery] = React.useState('');
  const [division, setDivision] = React.useState('all');
  const [period, setPeriod] = React.useState<'today' | '7d' | '30d' | 'all'>('30d');
  const [status, setStatus] = React.useState('all');
  const dashboard = useDashboardData({ division, period, query, status });

  const periodLabel =
    period === 'today'
      ? 'Today'
      : period === '7d'
        ? 'Last 7 days'
        : period === '30d'
          ? 'Last 30 days'
          : 'All time';

  const resetFilters = () => {
    setQuery('');
    setDivision('all');
    setPeriod('30d');
    setStatus('all');
  };

  const exportSnapshot = () => {
    const rows = [
      ...dashboard.latestLeads.map((lead) => ({
        section: 'Lead',
        name: [lead.firstName, lead.lastName].filter(Boolean).join(' ') || '',
        company: lead.companyName || '',
        email: lead.email || '',
        phone: lead.mobileNumber || '',
        interest: lead.productName || lead.brochureName || '',
        status: lead.status || '',
        downloadCount: lead.downloadCount || 0,
        createdAt: lead.createdAt || '',
      })),
      ...dashboard.latestDownloads.map((download) => ({
        section: 'Brochure Download',
        name: download.customerName || '',
        company: download.companyName || '',
        email: download.email || '',
        interest: download.productName || download.brochureName || '',
        status: download.status || 'completed',
        createdAt: download.downloadedAt || '',
      })),
      ...dashboard.latestProducts.map((product) => ({
        section: 'Product',
        name: product.name || '',
        interest: product.slug || '',
        status: product.isVisible === false ? 'Hidden' : 'Visible',
        createdAt: product.createdAt || '',
        updatedAt: product.updatedAt || '',
      })),
    ];
    downloadCsv('khanna-polyrib-dashboard-snapshot.csv', rows);
    toast.push('Dashboard snapshot exported.', 'success');
  };

  return (
    <>
      <PageHeader
        eyebrow="Executive dashboard"
        title="Operations overview"
        description="Catalog, commercial activity, brochure intelligence and system operations."
        breadcrumbs={[
          { to: '/dashboard', label: 'Admin' },
          { to: '/dashboard', label: 'Dashboard' },
        ]}
        action={
          <>
            <button
              type="button"
              className="dashboard-header-button dashboard-header-button--secondary"
              onClick={dashboard.refresh}
              disabled={dashboard.loading}
            >
              <RefreshCw className={dashboard.loading ? 'dashboard-refreshing' : ''} />
              {dashboard.loading ? 'Refreshing' : 'Refresh'}
            </button>
            <button
              type="button"
              className="dashboard-header-button dashboard-header-button--secondary"
              onClick={exportSnapshot}
            >
              <Download />
              Export snapshot
            </button>
            <button
              type="button"
              className="dashboard-header-button"
              onClick={() => navigate('/products/new')}
            >
              <PackagePlus />
              New product
            </button>
          </>
        }
        meta={
          <>
            <span className="dashboard-meta">
              <i /> API repository
            </span>
            <span className="dashboard-meta dashboard-meta--neutral">
              Source: {repository.source === 'api' ? 'MongoDB API' : 'Local repository'}
            </span>
          </>
        }
      />

      <PageContainer className="dashboard-page">
        {dashboard.error && (
          <div className="dashboard-api-error" role="alert">
            <strong>Dashboard data could not be loaded</strong>
            <span>{dashboard.error}</span>
          </div>
        )}
        <DashboardFilters
          query={query}
          division={division}
          period={period}
          status={status}
          onQueryChange={setQuery}
          onDivisionChange={setDivision}
          onPeriodChange={setPeriod}
          onStatusChange={setStatus}
          onReset={resetFilters}
        />

        <DashboardKpiGrid
          counts={dashboard.counts}
          loading={dashboard.loading}
          error={dashboard.error}
        />

        <DashboardAnalytics
          views={dashboard.counts['brochure-views'] || 0}
          downloads={dashboard.counts['brochure-downloads'] || 0}
          verified={dashboard.verifiedLeads?.verified || 0}
          unverified={dashboard.verifiedLeads?.unverified || 0}
          analytics={dashboard.brochureAnalytics}
          periodLabel={periodLabel}
          statusDistributions={dashboard.statusDistributions}
        />

        <div className="dashboard-main-grid">
          <RecentActivityFeed items={dashboard.recentActivity} loading={dashboard.loading} />
          <div className="dashboard-main-stack">
            <RecentLeadsTable rows={dashboard.latestLeads} loading={dashboard.loading} />
          </div>
        </div>

        <div className="dashboard-secondary-grid">
          <RecentDownloadsTable rows={dashboard.latestDownloads} loading={dashboard.loading} />
          <LatestProducts rows={dashboard.latestProducts} loading={dashboard.loading} />
        </div>
      </PageContainer>
    </>
  );
}
