import { RotateCcw, Search } from 'lucide-react';

type Props = {
  query: string;
  division: string;
  period: 'today' | '7d' | '30d' | 'all';
  status: string;
  onQueryChange: (value: string) => void;
  onDivisionChange: (value: string) => void;
  onPeriodChange: (value: 'today' | '7d' | '30d' | 'all') => void;
  onStatusChange: (value: string) => void;
  onReset: () => void;
};

export default function DashboardFilters(props: Props) {
  return (
    <section className="dashboard-filters" aria-label="Dashboard filters">
      <label className="dashboard-search">
        <Search aria-hidden="true" />
        <span className="sr-only">Search dashboard records</span>
        <input
          value={props.query}
          onChange={(event) => props.onQueryChange(event.target.value)}
          placeholder="Search dashboard records"
        />
      </label>
      <label>
        <span>Division</span>
        <select
          value={props.division}
          onChange={(event) => props.onDivisionChange(event.target.value)}
        >
          <option value="all">All divisions</option>
        </select>
      </label>
      <label>
        <span>Period</span>
        <select
          value={props.period}
          onChange={(event) => props.onPeriodChange(event.target.value as Props['period'])}
        >
          <option value="today">Today</option>
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
          <option value="all">All time</option>
        </select>
      </label>
      <label>
        <span>Status</span>
        <select value={props.status} onChange={(event) => props.onStatusChange(event.target.value)}>
          <option value="all">All status</option>
          <option value="verified">Verified leads</option>
          <option value="unverified">Unverified leads</option>
        </select>
      </label>
      <button
        type="button"
        className="dashboard-reset"
        onClick={props.onReset}
        title="Reset filters"
      >
        <RotateCcw aria-hidden="true" />
        <span>Reset</span>
      </button>
    </section>
  );
}
