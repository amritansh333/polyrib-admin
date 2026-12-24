import React from 'react';
import { RefreshCw, Search } from 'lucide-react';
import '../styles/leads.css';

type Props = {
  query: string;
  onQueryChange: (value: string) => void;
  status: string;
  onStatusChange: (value: string) => void;
  sourceType: string;
  onSourceTypeChange: (value: string) => void;
  activity: string;
  onActivityChange: (value: string) => void;
  dateFrom: string;
  onDateFromChange: (value: string) => void;
  dateTo: string;
  onDateToChange: (value: string) => void;
  sort: string;
  onSortChange: (value: string) => void;
  onRefresh: () => void;
};

export default function LeadToolbar(props: Props) {
  return (
    <section className="lead-module-toolbar" aria-label="Lead search and filters">
      <label className="lead-module-field lead-module-search">
        <span>Search leads</span>
        <span className="lead-module-input-wrap">
          <Search aria-hidden="true" />
          <input
            value={props.query}
            onChange={(event) => props.onQueryChange(event.target.value)}
            placeholder="Name, email, mobile, company, product or brochure"
          />
        </span>
      </label>
      <label className="lead-module-field">
        <span>Status</span>
        <input
          value={props.status === 'all' ? '' : props.status}
          onChange={(event) => props.onStatusChange(event.target.value.trim() || 'all')}
          placeholder="All statuses"
        />
      </label>
      <label className="lead-module-field">
        <span>Lead source</span>
        <select
          value={props.sourceType}
          onChange={(event) => props.onSourceTypeChange(event.target.value)}
        >
          <option value="all">All sources</option>
          <option value="product">Product leads</option>
          <option value="resources">Resource leads</option>
          <option value="legacy">Legacy leads</option>
        </select>
      </label>
      <label className="lead-module-field">
        <span>Activity</span>
        <select
          value={props.activity}
          onChange={(event) => props.onActivityChange(event.target.value)}
        >
          <option value="all">All activity</option>
          <option value="viewed">Has views</option>
          <option value="downloaded">Has downloads</option>
        </select>
      </label>
      <label className="lead-module-field">
        <span>Created from</span>
        <input
          type="date"
          value={props.dateFrom}
          onChange={(event) => props.onDateFromChange(event.target.value)}
        />
      </label>
      <label className="lead-module-field">
        <span>Created to</span>
        <input
          type="date"
          value={props.dateTo}
          onChange={(event) => props.onDateToChange(event.target.value)}
        />
      </label>
      <label className="lead-module-field">
        <span>Sort</span>
        <select value={props.sort} onChange={(event) => props.onSortChange(event.target.value)}>
          <option value="createdAt:desc">Newest created</option>
          <option value="createdAt:asc">Oldest created</option>
          <option value="lastDownloadedAt:desc">Latest download</option>
          <option value="lastViewedAt:desc">Latest view</option>
          <option value="downloadCount:desc">Most downloads</option>
          <option value="viewCount:desc">Most views</option>
          <option value="updatedAt:desc">Recently updated</option>
        </select>
      </label>
      <button type="button" className="lead-module-refresh" onClick={props.onRefresh}>
        <RefreshCw aria-hidden="true" />
        Refresh
      </button>
    </section>
  );
}
