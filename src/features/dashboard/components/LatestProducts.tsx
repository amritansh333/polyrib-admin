import { ArrowRight, PackagePlus, Package } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { resolveAdminAssetUrl } from '../../../lib/assetUrl';
import type { DashboardProduct } from '../types/dashboard';
import { formatDate, referenceName } from '../utils/dashboardFormat';

export default function LatestProducts({
  rows,
  loading,
}: {
  rows: DashboardProduct[];
  loading: boolean;
}) {
  const navigate = useNavigate();
  return (
    <section className="dashboard-panel dashboard-products-panel">
      <header className="dashboard-panel-header">
        <div>
          <small>Catalog management</small>
          <h2>Latest products</h2>
        </div>
        <div className="dashboard-panel-actions">
          <button type="button" onClick={() => navigate('/products')}>
            View all <ArrowRight />
          </button>
          <button
            type="button"
            className="dashboard-primary-action"
            onClick={() => navigate('/products/new')}
          >
            <PackagePlus />
            New product
          </button>
        </div>
      </header>
      {loading ? (
        <div className="dashboard-panel-loading">Loading products…</div>
      ) : rows.length === 0 ? (
        <div className="dashboard-empty">
          <Package />
          <strong>No matching products</strong>
          <span>Try resetting the active filters.</span>
        </div>
      ) : (
        <div className="dashboard-product-grid">
          {rows.slice(0, 6).map((product) => {
            const id = product._id || product.id;
            const primary =
              product.images?.find(
                (image) => image.id === product.primaryImageId || image.isPrimary
              ) || product.images?.[0];
            return (
              <button
                type="button"
                className="dashboard-product-card"
                key={id || product.slug}
                onClick={() => id && navigate(`/products/${id}`)}
                disabled={!id}
              >
                <span className="dashboard-product-image">
                  {primary?.url ? (
                    <img
                      src={resolveAdminAssetUrl(primary.url)}
                      alt={primary.alt || product.name || 'Product'}
                    />
                  ) : (
                    <span>
                      <Package />
                    </span>
                  )}
                </span>
                <span className="dashboard-product-copy">
                  <strong>{product.name || 'Unnamed product'}</strong>
                  <small>{product.slug || 'No slug'}</small>
                  <span>
                    {referenceName(product.category)} · {referenceName(product.subCategory)}
                  </span>
                  <span className="dashboard-product-footer">
                    <i
                      className={
                        product.isVisible === false
                          ? 'dashboard-badge dashboard-badge--neutral'
                          : 'dashboard-badge dashboard-badge--success'
                      }
                    >
                      {product.isVisible === false ? 'Hidden' : 'Visible'}
                    </i>
                    <time>{formatDate(product.updatedAt || product.createdAt)}</time>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
