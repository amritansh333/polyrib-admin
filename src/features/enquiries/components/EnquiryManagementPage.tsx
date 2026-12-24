import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../../../lib/api';
import type { EnquiryRecord } from '../enquiryTypes';
import EnquiryManagement from './EnquiryManagement';

export default function EnquiryManagementPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [record, setRecord] = React.useState<EnquiryRecord | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    if (!id) return;
    api
      .get<{ data: EnquiryRecord }>(`/admin/enquiries/${id}`)
      .then((response) => setRecord(response.data.data))
      .catch((caught) => setError(caught?.message || 'Unable to load this enquiry.'))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <main className="enquiry-management-page">
      <header className="enquiry-management-page__header">
        <nav className="enquiry-breadcrumb" aria-label="Breadcrumb">
          <Link to="/dashboard">Admin</Link>
          <span>/</span>
          <Link to="/enquiries">Enquiries</Link>
          <span>/</span>
          <span>Manage</span>
        </nav>
        <button
          type="button"
          className="enquiry-back-button"
          onClick={() => navigate(`/enquiries/${id}`)}
        >
          <ArrowLeft size={16} /> Back to enquiry
        </button>
        <p className="enquiry-section-kicker">Sales workflow</p>
        <h1>Manage Enquiry</h1>
        <p>
          Update the existing enquiry workflow. Customer-submitted information cannot be edited.
        </p>
      </header>
      {loading && <div className="enquiry-detail__loading">Loading enquiry...</div>}
      {error && <div className="enquiry-detail__error">{error}</div>}
      {record && (
        <div className="enquiry-management-page__layout">
          <div className="enquiry-management-page__summary">
            <p className="enquiry-section-kicker">Enquiry #{record._id || record.id}</p>
            <h2>{record.fullName || 'Not provided'}</h2>
            <p>
              {record.company || 'Company not provided'} · {record.email || 'Email not provided'}
            </p>
          </div>
          <EnquiryManagement enquiry={record} onUpdated={setRecord} />
        </div>
      )}
    </main>
  );
}
