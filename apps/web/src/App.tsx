import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getHealth } from './api/client.js';
import { ReviewPage } from './features/review/ReviewPage.js';
import { IncidentList } from './features/incidents/IncidentList.js';
import styles from './App.module.css';

function navigate(id: string | null) {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set('incident', id);
  else url.searchParams.delete('incident');
  window.history.pushState(null, '', url);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

function Review({ id }: { id: string }) {
  return (
    <section>
      <p>
        <a
          href={window.location.pathname}
          onClick={(event) => {
            if (
              !event.metaKey &&
              !event.ctrlKey &&
              !event.shiftKey &&
              !event.altKey &&
              event.button === 0
            ) {
              event.preventDefault();
              navigate(null);
            }
          }}
        >
          ← Back to incidents
        </a>
      </p>
      <ReviewPage id={id} />
    </section>
  );
}

export function App() {
  const health = useQuery({ queryKey: ['health'], queryFn: getHealth });
  const [incidentId, setIncidentId] = useState(() =>
    new URLSearchParams(window.location.search).get('incident'),
  );
  useEffect(() => {
    const update = () => setIncidentId(new URLSearchParams(window.location.search).get('incident'));
    window.addEventListener('popstate', update);
    return () => window.removeEventListener('popstate', update);
  }, []);
  return (
    <main className={styles.page}>
      <h1>Outage Credit Assistant</h1>
      <p className={styles.status}>
        Data source: {health.isPending && 'checking…'}
        {health.isError && <span className={styles.error}>API unreachable</span>}
        {health.isSuccess && <strong>{health.data.dataSource}</strong>}
      </p>
      {incidentId ? (
        <Review id={incidentId} />
      ) : (
        <section>
          <h2>Incidents</h2>
          <IncidentList onSelect={navigate} />
        </section>
      )}
    </main>
  );
}
