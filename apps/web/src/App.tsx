import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getHealth } from './api/client.js';
import { ReviewPage } from './features/review/ReviewPage.js';
import { IncidentList } from './features/incidents/IncidentList.js';
import { Badge } from './ui/index.js';
import { PolicySettings } from './features/policy-editor/PolicyEditorPanel.js';
import { ResetTestData } from './features/test-data/ResetTestData.js';
import { ThemeToggle } from './ui/ThemeToggle.js';

function navigate(id: string | null) {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set('incident', id);
  else url.searchParams.delete('incident');
  window.history.pushState(null, '', url);
  window.dispatchEvent(new PopStateEvent('popstate'));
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
    <>
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <h1 className="text-lg font-bold tracking-tight">Outage Credit Assistant</h1>
          <div className="flex items-center gap-3">
            <span className="text-sm text-text-muted">
              Data source: {health.isPending && 'checking…'}
              {health.isError && <Badge variant="danger">API unreachable</Badge>}
              {health.isSuccess && (
                <Badge variant={health.data.dataSource === 'live' ? 'success' : 'info'}>
                  {health.data.dataSource}
                </Badge>
              )}
            </span>
            <ResetTestData dataSource={health.data?.dataSource} />
            <PolicySettings />
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="mx-auto min-w-0 max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {incidentId ? (
          <ReviewPage id={incidentId} onBack={() => navigate(null)} />
        ) : (
          <section>
            <h2 className="mb-1 text-2xl font-bold tracking-tight">Incidents</h2>
            <p className="mb-6 text-sm text-text-muted">
              Select an incident to review outage credits.
            </p>
            <IncidentList onSelect={navigate} />
          </section>
        )}
      </main>
    </>
  );
}
