import React from 'react';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../lib/api';
import type { ApiErrorPayload } from '../lib/apiClient';
import type { BackendEntityDto } from '../repositories/dto';
import { toLeadEntity } from '../repositories/transformers';
import type { DataEntity } from '../types/admin';
import LeadProfile from '../features/leads/components/LeadProfile';
import LeadContext from '../features/leads/components/LeadContext';
import LeadVerification from '../features/leads/components/LeadVerification';
import LeadActivityStats from '../features/leads/components/LeadActivityStats';
import LeadDownloadHistory from '../features/leads/components/LeadDownloadHistory';
import LeadViewHistory from '../features/leads/components/LeadViewHistory';
import LeadTimeline from '../features/leads/components/LeadTimeline';
import { leadName } from '../features/leads/leadUtils';
import '../features/leads/styles/leads.css';

type LeadLoadError =
  | { kind: 'invalid' }
  | { kind: 'notFound' }
  | { kind: 'server'; message: string }
  | { kind: 'network'; message: string };

function isMongoObjectId(value?: string): value is string {
  return Boolean(value && /^[a-f\d]{24}$/i.test(value));
}

export default function LeadDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = React.useState<DataEntity | null>(null);
  const [loading, setLoading] = React.useState(isMongoObjectId(id));
  const [error, setError] = React.useState<LeadLoadError | null>(null);
  const [refreshVersion, setRefreshVersion] = React.useState(0);
  const [product, setProduct] = React.useState<DataEntity | null>(null);

  React.useEffect(() => {
    let active = true;
    setItem(null);
    setError(null);
    if (!isMongoObjectId(id)) {
      setLoading(false);
      setError({ kind: 'invalid' });
      return () => {
        active = false;
      };
    }

    setLoading(true);
    api
      .get<{ data: BackendEntityDto }>(`/admin/leads/${id}`)
      .then((response) => {
        if (active) setItem(toLeadEntity(response.data.data));
      })
      .catch((requestError: ApiErrorPayload) => {
        if (!active) return;
        if (requestError?.status === 404) {
          setError({ kind: 'notFound' });
        } else if (requestError?.status === 400) {
          setError({ kind: 'invalid' });
        } else if (requestError?.status && requestError.status >= 500) {
          setError({ kind: 'server', message: requestError.message });
        } else {
          setError({
            kind: 'network',
            message: requestError?.message || 'Check your network connection and try again.',
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, refreshVersion]);

  React.useEffect(() => {
    if (!item?.productId || item.sourceType === 'resources') {
      setProduct(null);
      return;
    }
    let active = true;
    api
      .get(`/admin/products/${item.productId}`)
      .then((response) => {
        if (!active) return;
        const payload = response.data?.data;
        setProduct(payload?.product ?? payload ?? null);
      })
      .catch(() => {
        if (active) setProduct(null);
      });
    return () => {
      active = false;
    };
  }, [item?.productId, item?.sourceType]);

  const refresh = React.useCallback(() => {
    setRefreshVersion((version) => version + 1);
  }, []);
  const leadNameText = item ? leadName(item) : 'Lead details';

  return (
    <main className="lead-detail-module">
      <header className="lead-module-header">
        <div>
          <span className="lead-module-eyebrow">Lead intelligence</span>
          <h1>{leadNameText}</h1>
          <p>{item?.companyName || 'Complete customer engagement journey'}</p>
        </div>
        <div className="lead-module-actions">
          <button type="button" className="lead-module-button" onClick={() => navigate('/leads')}>
            <ArrowLeft />
            Back to leads
          </button>
          {item && (
            <button type="button" className="lead-module-button" onClick={refresh}>
              <RefreshCw />
              Refresh
            </button>
          )}
        </div>
      </header>
      {loading && <div className="lead-loading">Loading lead details…</div>}
      {error?.kind === 'invalid' && (
        <div className="lead-empty-state">
          <strong>Invalid lead link</strong>
          <span>This URL does not contain a valid MongoDB lead ID.</span>
        </div>
      )}
      {error?.kind === 'notFound' && (
        <div className="lead-empty-state">
          <strong>Lead not found</strong>
          <span>No lead exists for this MongoDB ID.</span>
        </div>
      )}
      {error?.kind === 'server' && (
        <div className="lead-empty-state">
          <strong>Unable to load lead details</strong>
          <span>{error.message}</span>
        </div>
      )}
      {error?.kind === 'network' && (
        <div className="lead-empty-state">
          <strong>Connection problem</strong>
          <span>{error.message}</span>
        </div>
      )}
      {item && (
        <>
          <div className="lead-detail-grid">
            <div className="lead-detail-column">
              <LeadProfile lead={item} />
              <LeadVerification lead={item} />
            </div>
            <div className="lead-detail-column">
              <LeadContext lead={item} product={product} />
            </div>
          </div>
          <LeadActivityStats lead={item} />
          <LeadDownloadHistory lead={item} />
          <LeadViewHistory lead={item} />
          <LeadTimeline lead={item} />
        </>
      )}
    </main>
  );
}
