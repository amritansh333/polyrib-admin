import {
  Archive,
  Box,
  Building2,
  CalendarDays,
  ClipboardList,
  Factory,
  FilePenLine,
  FolderTree,
  Layers3,
  Package,
  Eye,
  ShieldCheck,
  Tags,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { formatCount } from '../utils/dashboardFormat';
import React from 'react';

type Props = { counts: Record<string, number>; loading?: boolean; error?: string | null };

function AnimatedCounter({ value, loading }: { value: number; loading: boolean }) {
  const [display, setDisplay] = React.useState(0);
  const previousValue = React.useRef(0);

  React.useEffect(() => {
    if (loading) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(value);
      previousValue.current = value;
      return;
    }
    const startValue = previousValue.current;
    const start = performance.now();
    const duration = Math.min(900, 280 + Math.log10(Math.max(10, value + 1)) * 160);
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startValue + (value - startValue) * eased));
      if (progress < 1) frame = window.requestAnimationFrame(tick);
      else previousValue.current = value;
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [value, loading]);

  if (loading) {
    return (
      <span className="dashboard-kpi-skeleton" aria-label="Loading metric">
        <i />
      </span>
    );
  }
  return <strong>{formatCount(display)}</strong>;
}

export default function DashboardKpiGrid({ counts, loading }: Props) {
  const navigate = useNavigate();
  const cards: Array<{
    key: string;
    label: string;
    value: number;
    detail: string;
    icon: LucideIcon;
    to: string;
  }> = [
    {
      key: 'products',
      label: 'Products',
      value: counts.products || 0,
      detail: 'Active catalog records',
      icon: Package,
      to: '/products',
    },
    {
      key: 'brands',
      label: 'Brands',
      value: counts.brands || 0,
      detail: 'Registered brands',
      icon: Tags,
      to: '/brands',
    },
    {
      key: 'subcategories',
      label: 'Subcategories',
      value: counts.subcategories || 0,
      detail: 'Catalog subdivisions',
      icon: FolderTree,
      to: '/subcategories',
    },
    {
      key: 'categories',
      label: 'Categories',
      value: counts.categories || 0,
      detail: 'Product categories',
      icon: Layers3,
      to: '/categories',
    },
    {
      key: 'materials',
      label: 'Materials',
      value: counts.materials || 0,
      detail: 'Material specifications',
      icon: Archive,
      to: '/materials',
    },
    {
      key: 'industries',
      label: 'Industries',
      value: counts.industries || 0,
      detail: 'Industry applications',
      icon: Factory,
      to: '/industries',
    },
    {
      key: 'leads',
      label: 'Leads',
      value: counts.leads || 0,
      detail: 'Total customer leads',
      icon: Users,
      to: '/leads',
    },
    {
      key: 'enquiries',
      label: 'Enquiries',
      value: counts.enquiries || 0,
      detail: 'Commercial enquiries',
      icon: ClipboardList,
      to: '/enquiries',
    },
    {
      key: 'drawing-requests',
      label: 'Drawing Requests',
      value: counts['drawing-requests'] || 0,
      detail: 'Technical requests',
      icon: FilePenLine,
      to: '/drawing-requests',
    },
    {
      key: 'events',
      label: 'Events & Exhibitions',
      value: counts.events || 0,
      detail: `${counts['events-published'] || 0} published · ${counts['events-draft'] || 0} draft`,
      icon: CalendarDays,
      to: '/events',
    },
    {
      key: 'blog',
      label: 'Blog & Gallery',
      value: (counts.blog || 0) + (counts.content || 0),
      detail: `${counts['blogs-published'] || 0} published blogs`,
      icon: Box,
      to: '/blog',
    },
    {
      key: 'product-views',
      label: 'Product Views',
      value: counts['product-views'] || 0,
      detail: 'Recorded brochure and product views',
      icon: Eye,
      to: '/brochures',
    },
    {
      key: 'users',
      label: 'Users',
      value: counts.users || 0,
      detail: 'Administrators and staff',
      icon: Building2,
      to: '/users',
    },
    {
      key: 'roles',
      label: 'Roles & Permissions',
      value: counts.roles || 0,
      detail: 'Access roles configured',
      icon: ShieldCheck,
      to: '/roles',
    },
  ];

  return (
    <section className="dashboard-kpi-grid" aria-label="Executive metrics">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <button
            type="button"
            className={`dashboard-kpi-card ${card.key === 'leads' ? 'dashboard-kpi-card--primary dashboard-kpi-card--leads' : ''}${card.key === 'enquiries' ? 'dashboard-kpi-card--primary dashboard-kpi-card--enquiries' : ''}${card.key === 'drawing-requests' ? 'dashboard-kpi-card--primary dashboard-kpi-card--drawings' : ''}`}
            key={card.key}
            onClick={() => navigate(card.to)}
            disabled={loading}
          >
            <span className="dashboard-kpi-icon">
              <Icon aria-hidden="true" />
            </span>
            <span className="dashboard-kpi-content">
              <span className="dashboard-kpi-label">{card.label}</span>
              <AnimatedCounter value={card.value} loading={Boolean(loading)} />
              <small>{card.detail}</small>
              {!loading && (
                <span className="dashboard-kpi-progress" aria-hidden="true">
                  <i />
                </span>
              )}
            </span>
          </button>
        );
      })}
    </section>
  );
}
