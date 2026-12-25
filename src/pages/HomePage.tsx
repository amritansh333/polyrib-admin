import React from 'react';
import { Download, PackagePlus, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import PageContainer from '../components/PageContainer';
import { useToast } from '../providers/ToastProvider';
import { downloadCsv } from '../utils/csv';
import useDashboardData from '../hooks/useDashboardData';
import DashboardFilters from '../features/dashboard/components/DashboardFilters';
import DashboardKpiGrid from '../features/dashboard/components/DashboardKpiGrid';
import DashboardAnalytics from '../features/dashboard/components/DashboardAnalytics';
import RecentActivityFeed from '../features/dashboard/components/RecentActivityFeed';
import RecentEnquiriesTable from '../features/dashboard/components/RecentEnquiriesTable';
import RecentDrawingRequestsTable from '../features/dashboard/components/RecentDrawingRequestsTable';
import '../features/dashboard/styles/dashboard.css';

export default function HomePage() {
  const navigate = useNavigate();
  const toast = useToast();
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
      ...dashboard.latestEnquiries.map((enquiry) => ({
        section: 'Enquiry',
        name: enquiry.fullName || enquiry.name || '',
        company: enquiry.company || '',
        email: enquiry.email || '',
        phone: enquiry.phone || '',
        interest: enquiry.requirement || enquiry.selectedProducts?.join(', ') || '',
        status: enquiry.status || 'New',
        createdAt: enquiry.createdAt || '',
      })),
      ...dashboard.latestDrawingRequests.map((request) => ({
        section: 'Drawing Request',
        name: request.fullName || request.name || '',
        company: request.company || '',
        email: request.email || '',
        phone: request.phone || '',
        interest: request.notes || '',
        status: request.status || 'New',
        createdAt: request.createdAt || '',
        followUpDate: request.followUpDate || '',
      })),
    ];
    downloadCsv('khanna-polyrib-dashboard-snapshot.csv', rows);
    toast.push('Dashboard snapshot exported.', 'success');
  };

  return (
    <>
      <PageHeader
        title="Polyrib Dashboard"
        className="dashboard-page-header"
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
          latestDownloads={dashboard.latestDownloads}
          brochureProductActivity={dashboard.brochureProductActivity}
        />

        <RecentActivityFeed items={dashboard.recentActivity} loading={dashboard.loading} />
        <RecentEnquiriesTable rows={dashboard.latestEnquiries} loading={dashboard.loading} />
        <RecentDrawingRequestsTable
          rows={dashboard.latestDrawingRequests}
          loading={dashboard.loading}
        />
      </PageContainer>
    </>
  );
}
