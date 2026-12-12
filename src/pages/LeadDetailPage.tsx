import React from 'react';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import PageContainer from '../components/PageContainer';
import Button from '../components/Button';
import EmptyState from '../components/EmptyState';
import LoadingSkeleton from '../components/LoadingSkeleton';
import useResourceItem from '../hooks/useResourceItem';
import api from '../lib/api';
import {
  LeadAdditionalInformation,
  LeadActivitySummary,
  LeadContactCard,
  LeadDownloadHistory,
  LeadProductCard,
  LeadVerificationCard,
  LeadViewHistory,
} from '../components/leads/LeadDetailSections';

type LeadProduct = {
  name?: string;
  slug?: string;
  image?: string;
  currentRoute?: string;
};

export default function LeadDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { item, loading, error, refresh } = useResourceItem('leads', id);
  const [product, setProduct] = React.useState<LeadProduct | null>(null);

  React.useEffect(() => {
    if (item?.sourceType === 'resources' || !item?.productId) {
      setProduct(null);
      return;
    }
    let active = true;
    api
      .get(`/admin/products/${item.productId}`)
      .then((response) => {
        if (!active) return;
        const payload = response.data?.data;
        const productData = payload?.product ?? payload;
        setProduct(
          productData
            ? {
                name: productData.name,
                slug: productData.slug,
                image: productData.image,
              }
            : null
        );
      })
      .catch(() => {
        if (active) setProduct(null);
      });
    return () => {
      active = false;
    };
  }, [item?.productId]);

  const fullName =
    [item?.firstName, item?.lastName].filter(Boolean).join(' ').trim() || 'Lead Details';

  return (
    <>
      <PageHeader
        eyebrow="Lead Intelligence"
        title={fullName}
        description={item?.companyName || 'Lead detail and brochure engagement'}
        breadcrumbs={[
          { to: '/dashboard', label: 'Admin' },
          { to: '/leads', label: 'Leads' },
          { to: `/leads/${id}`, label: 'Lead Details' },
        ]}
        action={
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => navigate('/leads')}>
              <ArrowLeft className="h-4 w-4" />
              Back to Leads
            </Button>
            {item && (
              <Button type="button" variant="outline" onClick={refresh}>
                <RefreshCw className="h-4 w-4" />
                Refresh
              </Button>
            )}
          </div>
        }
        meta={
          item?.status ? (
            <span className={`lead-status ${String(item.status).toLowerCase()}`}>
              {String(item.status).replace(/_/g, ' ')}
            </span>
          ) : undefined
        }
      />

      <PageContainer className="lead-detail-page">
        {loading && <LoadingSkeleton className="h-80 w-full" />}
        {error && <EmptyState title="Unable to load record" description={error} />}
        {!loading && !item && (
          <EmptyState title="Record not found" description="The requested lead is unavailable." />
        )}
        {item && (
          <div className="grid gap-4">
            <div className="lead-detail-grid">
              <div className="lead-detail-main grid gap-4">
                <LeadContactCard item={item} />
              </div>
              <aside className="lead-detail-side grid content-start gap-4">
                <LeadProductCard item={item} product={product} />
                <LeadVerificationCard item={item} />
              </aside>
            </div>
            <LeadActivitySummary item={item} />
            <LeadViewHistory item={item} />
            <LeadDownloadHistory item={item} />
            <LeadAdditionalInformation item={item} />
          </div>
        )}
      </PageContainer>
    </>
  );
}
