import { LayoutGrid, TableProperties } from 'lucide-react';
import '../styles/leads.css';

export type LeadViewMode = 'table' | 'cards';

export default function LeadViewToggle({
  value,
  onChange,
}: {
  value: LeadViewMode;
  onChange: (value: LeadViewMode) => void;
}) {
  return (
    <div className="lead-view-toggle" aria-label="Leads display">
      <button
        type="button"
        className={value === 'table' ? 'active' : ''}
        onClick={() => onChange('table')}
      >
        <TableProperties aria-hidden="true" />
        Table View
      </button>
      <button
        type="button"
        className={value === 'cards' ? 'active' : ''}
        onClick={() => onChange('cards')}
      >
        <LayoutGrid aria-hidden="true" />
        Card View
      </button>
    </div>
  );
}
