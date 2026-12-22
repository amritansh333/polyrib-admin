import React from 'react';
import { RefreshCw, Search } from 'lucide-react';
import Button from '../Button';
import './Leads.css';

type Props = {
  query: string;
  onQueryChange: (value: string) => void;
  status: string;
  onStatusChange: (value: string) => void;
  activity: string;
  onActivityChange: (value: string) => void;
  onRefresh: () => void;
};

export default function LeadsToolbar({
  query,
  onQueryChange,
  status,
  onStatusChange,
  activity,
  onActivityChange,
  onRefresh,
}: Props) {
  return (
    <section className="leads-toolbar" aria-label="Lead search and filters">
      <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
        Search
        <span className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Name, email, mobile, company or product"
            className="h-10 w-full rounded-2xl border border-divider bg-white pl-9 pr-3 text-sm text-charcoal outline-none focus:border-primary"
          />
        </span>
      </label>
      <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
        Verification status
        <select
          value={status}
          onChange={(event) => onStatusChange(event.target.value)}
          className="h-10 rounded-2xl border border-divider bg-white px-3 text-sm text-charcoal"
        >
          <option value="all">All statuses</option>
          <option value="otp_requested">OTP requested</option>
          <option value="download_authorized">Download authorized</option>
          <option value="verified">Verified</option>
        </select>
      </label>
      <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
        Brochure activity
        <select
          value={activity}
          onChange={(event) => onActivityChange(event.target.value)}
          className="h-10 rounded-2xl border border-divider bg-white px-3 text-sm text-charcoal"
        >
          <option value="all">All activity</option>
          <option value="viewed">Has viewed</option>
          <option value="downloaded">Has downloaded</option>
        </select>
      </label>
      <Button type="button" variant="outline" onClick={onRefresh}>
        <RefreshCw className="h-4 w-4" />
        Refresh
      </Button>
    </section>
  );
}
