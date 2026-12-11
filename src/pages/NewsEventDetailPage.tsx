import React from 'react';
import { useParams, Link } from 'react-router-dom';
import PageContainer from '../components/PageContainer';
import PageHeader from '../components/PageHeader';
import { getAdminNewsEvent } from '../lib/adminNewsEventsApi';

export default function NewsEventDetailPage() {
  const { id } = useParams();
  const [item, setItem] = React.useState<any | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let mounted = true;
    async function load() {
      if (!id) return;
      try {
        const data = await getAdminNewsEvent(id);
        if (!mounted) return;
        setItem(data);
      } catch (err) {
        console.error(err);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void load();
    return () => {
      mounted = false;
    };
  }, [id]);

  if (loading) return <PageContainer>Loading...</PageContainer>;
  if (!item) return <PageContainer>Not found</PageContainer>;

  return (
    <PageContainer>
      <PageHeader eyebrow="Website Content" title={item.title || item.name} />

      <div className="mb-4">
        <Link to={`/news-events/${item._id || item.id}/edit`} className="btn">
          Edit
        </Link>
      </div>

      <article className="prose max-w-none">
        <p className="text-sm text-muted-foreground">
          {item.type} • {item.status}
        </p>
        <h1>{item.title}</h1>
        {item.coverImage && (
          <img
            src={item.coverImage}
            alt={item.coverAlt || item.title}
            className="w-full h-auto object-cover"
          />
        )}
        <div dangerouslySetInnerHTML={{ __html: item.body || '' }} />

        {item.event && (
          <section className="mt-8">
            <h2>Event</h2>
            <dl>
              {item.event.startDate && (
                <div>
                  <dt>Start</dt>
                  <dd>{new Date(item.event.startDate).toLocaleDateString()}</dd>
                </div>
              )}
              {item.event.endDate && (
                <div>
                  <dt>End</dt>
                  <dd>{new Date(item.event.endDate).toLocaleDateString()}</dd>
                </div>
              )}
              {item.event.venue && (
                <div>
                  <dt>Venue</dt>
                  <dd>{item.event.venue}</dd>
                </div>
              )}
              {item.event.city && (
                <div>
                  <dt>City</dt>
                  <dd>{item.event.city}</dd>
                </div>
              )}
              {item.event.booth && (
                <div>
                  <dt>Booth</dt>
                  <dd>{item.event.booth}</dd>
                </div>
              )}
            </dl>
          </section>
        )}
      </article>
    </PageContainer>
  );
}
