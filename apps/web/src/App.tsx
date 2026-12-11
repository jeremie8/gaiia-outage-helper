import { useQuery } from '@tanstack/react-query';
import { getHealth } from './api/client.js';
import styles from './App.module.css';

export function App() {
  const health = useQuery({ queryKey: ['health'], queryFn: getHealth });

  return (
    <main className={styles.page}>
      <h1>Outage Credit Assistant</h1>
      <p className={styles.status}>
        Data source: {health.isPending && 'checking…'}
        {health.isError && <span className={styles.error}>API unreachable</span>}
        {health.isSuccess && <strong>{health.data.dataSource}</strong>}
      </p>
    </main>
  );
}
