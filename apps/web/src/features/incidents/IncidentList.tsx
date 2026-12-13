import { useQuery } from '@tanstack/react-query';
import { getIncidents } from '../../api/client.js';
import { Alert, Badge, Card, Spinner, table } from '../../ui/index.js';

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
  if (incidents.isPending)
    return (
      <Card>
        <div className="p-5">
          <Spinner>Loading incidents…</Spinner>
        </div>
      </Card>
    );
  if (incidents.isError)
    return <Alert variant="danger">Could not load incidents. Please reload the page.</Alert>;
  if (!incidents.data.length)
    return (
      <Card>
        <p className="p-6 text-sm text-text-muted">No incidents found.</p>
      </Card>
    );

  return (
    <Card
      title="All incidents"
      actions={<span className="text-sm text-text-muted">{incidents.data.length} total</span>}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className={table.head}>
            <tr>
              <th className={table.cell}>Name</th>
              <th className={table.cell}>Status</th>
              <th className={table.cell}>Severity</th>
              <th className={table.cell}>Start</th>
              <th className={table.cell}>End</th>
              <th className={table.cell}>Duration</th>
              <th className={`${table.cell} ${table.numeric}`}>Impacted accounts</th>
            </tr>
          </thead>
          <tbody>
            {incidents.data.map((incident) => (
              <tr key={incident.id} className={table.row}>
                <td className={table.cell}>
                  <a
                    className="font-semibold text-accent hover:underline"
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
                <td className={table.cell}>
                  <Badge
                    variant={
                      incident.status === 'RESOLVED'
                        ? 'success'
                        : incident.status === 'ONGOING'
                          ? 'warning'
                          : 'neutral'
                    }
                  >
                    {incident.status}
                  </Badge>
                </td>
                <td className={table.cell}>
                  <Badge
                    variant={
                      incident.severity === 'CRITICAL'
                        ? 'danger'
                        : incident.severity === 'HIGH'
                          ? 'warning'
                          : 'neutral'
                    }
                  >
                    {incident.severity}
                  </Badge>
                </td>
                <td className={table.cell}>{date(incident.startedAt)}</td>
                <td className={table.cell}>
                  {incident.resolvedAt ? date(incident.resolvedAt) : '—'}
                </td>
                <td className={table.cell}>{duration(incident.startedAt, incident.resolvedAt)}</td>
                <td className={`${table.cell} ${table.numeric}`}>
                  {incident.impactedAccountCount}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
