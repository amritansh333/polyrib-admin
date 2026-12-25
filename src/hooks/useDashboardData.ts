import React from 'react';
import api from '../lib/api';
import type { DashboardPayload } from '../features/dashboard/types/dashboard';

const EMPTY_PAYLOAD: DashboardPayload = {
  counts: {},
  latestProducts: [],
  latestEnquiries: [],
  latestDrawingRequests: [],
  latestLeads: [],
  latestDownloads: [],
  latestViews: [],
  recentActivity: [],
  brochureAnalytics: { granularity: 'day', views: [], downloads: [] },
  verifiedLeads: { verified: 0, unverified: 0 },
};

export default function useDashboardData({
  division,
  period,
  query,
  status,
}: {
  division: string;
  period: string;
  query: string;
  status: string;
}) {
  const [loading, setLoading] = React.useState(true);
  const [payload, setPayload] = React.useState<DashboardPayload>(EMPTY_PAYLOAD);
  const [error, setError] = React.useState<string | null>(null);
  const [debouncedQuery, setDebouncedQuery] = React.useState(query);
  const [refreshVersion, setRefreshVersion] = React.useState(0);
  const refresh = React.useCallback(() => setRefreshVersion((version) => version + 1), []);

  React.useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedQuery(query), 300);
    return () => window.clearTimeout(timeout);
  }, [query]);

  React.useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const apiPeriod =
          period === 'today' ? 'today' : period === '7d' ? '7d' : period === '30d' ? '30d' : 'all';
        const response = await api.get<{ data: DashboardPayload }>('/admin/dashboard', {
          params: {
            search: debouncedQuery || undefined,
            period: apiPeriod,
            status: status !== 'all' ? status : undefined,
          },
        });
        if (!active) return;
        setPayload(response.data?.data || EMPTY_PAYLOAD);
      } catch (requestError: any) {
        if (!active) return;
        setPayload(EMPTY_PAYLOAD);
        setError(requestError?.message || 'Unable to load dashboard data.');
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [division, period, debouncedQuery, status, refreshVersion]);

  React.useEffect(() => {
    const interval = window.setInterval(() => setRefreshVersion((version) => version + 1), 60000);
    return () => window.clearInterval(interval);
  }, []);

  return { loading, error, refresh, ...payload };
}
