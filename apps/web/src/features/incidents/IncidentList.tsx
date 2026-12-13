import { useQuery } from '@tanstack/react-query';
import { getIncidents } from '../../api/client.js';
import styles from './IncidentList.module.css';

function date(value: string) {
  return new Date(value).toLocaleString(undefined, { timeZone: 'UTC', timeZoneName: 'short' });
}

function duration(start: string, end: string | null) {
  const minutes = Math.max(
    0,
    Math.floor(((end ? Date.parse(end) : Date.now()) - Date.parse(start)) / 60000),
  );
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m${end ? '' : ' (ongoing)'}`;
}

export function IncidentList({ onSelect }: { onSelect: (id: string) => void }) {
  const incidents = useQuery({ queryKey: ['incidents'], queryFn: getIncidents });
  if (incidents.isPending) return <p>Loading incidents…</p>;
  if (incidents.isError)
    return <p role="alert">Could not load incidents. Please reload the page.</p>;
  if (!incidents.data.length) return <p>No incidents found.</p>;

  return (
    <div className={styles.scroll}>
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Status</th>
            <th>Severity</th>
            <th>Start</th>
            <th>End</th>
            <th>Duration</th>
            <th>Impacted accounts</th>
          </tr>
        </thead>
        <tbody>
          {incidents.data.map((incident) => (
            <tr key={incident.id}>
              <td>
                <a
                  href={`?incident=${encodeURIComponent(incident.id)}`}
                  onClick={(event) => {
                    if (
                      !event.metaKey &&
                      !event.ctrlKey &&
                      !event.shiftKey &&
                      !event.altKey &&
                      event.button === 0
                    ) {
                      event.preventDefault();
                      onSelect(incident.id);
                    }
                  }}
                >
                  {incident.name}
                </a>
              </td>
              <td>
                <span className={styles.badge}>{incident.status}</span>
              </td>
              <td>{incident.severity}</td>
              <td>{date(incident.startedAt)}</td>
              <td>{incident.resolvedAt ? date(incident.resolvedAt) : '—'}</td>
              <td>{duration(incident.startedAt, incident.resolvedAt)}</td>
              <td>{incident.impactedAccountCount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
