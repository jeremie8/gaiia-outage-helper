import { useEffect, useState } from 'react';
import { matchesSearch, nextSort, sortRows, SortHeader, type Sort } from '../../ui/sort.js';
import { useQuery } from '@tanstack/react-query';
import { getIncidents } from '../../api/client.js';
import { Alert, Badge, Card, Loading, Skeleton, table } from '../../ui/index.js';
import { SearchInput, SegmentedControl } from '../../ui/toolbar.js';

import { formatDateWithoutTimezone, formatDuration } from '../../dateTime.js';

export function IncidentList({ onSelect }: { onSelect: (id: string) => void }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [sort, setSort] = useState<Sort<'name' | 'status' | 'start' | 'duration' | 'count'>>(null);
  const incidents = useQuery({
    queryKey: ['incidents'],
    queryFn: getIncidents,
    refetchInterval: (query) =>
      query.state.data?.some((incident) => incident.status === 'ONGOING') ? 60_000 : false,
  });
  if (incidents.isPending)
    return (
      <Loading label="Loading incidents…">
        <Card>
          <div className="flex items-center justify-between gap-4 p-5">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-9 w-72" />
          </div>
          <div className="h-12 bg-surface-muted" />
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex items-center gap-6 border-t border-border px-5 py-5">
              <Skeleton className="h-4 flex-[3]" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="h-4 flex-[1.5]" />
              <Skeleton className="h-4 flex-[1.5]" />
              <Skeleton className="h-4 flex-1" />
            </div>
          ))}
        </Card>
      </Loading>
    );
  if (incidents.isError && !incidents.data)
    return <Alert variant="danger">Could not load incidents. Please reload the page.</Alert>;
  if (!incidents.data.length)
    return (
      <Card>
        <p className="p-6 text-sm text-text-muted">No incidents found.</p>
      </Card>
    );

  const visible = sortRows(
    incidents.data.filter(
      (incident) =>
        matchesSearch(search, incident.name) && (status === 'ALL' || incident.status === status),
    ),
    sort,
    (incident, key) => {
      switch (key) {
        case 'name':
          return incident.name;
        case 'status':
          return incident.status;
        case 'start':
          return Date.parse(incident.startedAt);
        case 'duration':
          return (
            (incident.resolvedAt ? Date.parse(incident.resolvedAt) : now) -
            Date.parse(incident.startedAt)
          );
        case 'count':
          return incident.impactedAccountCount;
      }
    },
  );
  return (
    <Card
      title="All incidents"
      actions={
        <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
          <SearchInput label="Search incidents" value={search} onChange={setSearch} />
          <SegmentedControl
            label="Incident status"
            value={status}
            onChange={setStatus}
            options={[
              { value: 'ALL', label: 'All', count: incidents.data.length },
              {
                value: 'RESOLVED',
                label: 'Resolved',
                count: incidents.data.filter((incident) => incident.status === 'RESOLVED').length,
              },
              {
                value: 'ONGOING',
                label: 'Ongoing',
                count: incidents.data.filter((incident) => incident.status === 'ONGOING').length,
              },
            ]}
          />
        </div>
      }
    >
      {visible.length === 0 && (
        <p className="px-5 pb-4 text-sm text-text-muted">No matching incidents.</p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-sm [&_th]:px-3 [&_td]:px-3">
          <thead className={table.head}>
            <tr>
              <SortHeader
                label="Name"
                sortKey="name"
                sort={sort}
                onSort={(key) => setSort(nextSort(sort, key))}
              />
              <SortHeader
                label="Status"
                sortKey="status"
                sort={sort}
                onSort={(key) => setSort(nextSort(sort, key))}
              />
              <th className={table.cell}>Severity</th>
              <SortHeader
                label="Start (UTC)"
                sortKey="start"
                sort={sort}
                onSort={(key) => setSort(nextSort(sort, key))}
              />
              <th className={table.cell}>End (UTC)</th>
              <SortHeader
                label="Duration"
                sortKey="duration"
                sort={sort}
                onSort={(key) => setSort(nextSort(sort, key))}
              />
              <SortHeader
                label="Impacted accounts"
                sortKey="count"
                sort={sort}
                onSort={(key) => setSort(nextSort(sort, key))}
                numeric
              />
            </tr>
          </thead>
          <tbody>
            {visible.map((incident) => (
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
                <td className={table.cell}>{formatDateWithoutTimezone(incident.startedAt)}</td>
                <td className={table.cell}>
                  {incident.resolvedAt ? formatDateWithoutTimezone(incident.resolvedAt) : '—'}
                </td>
                <td className={table.cell}>
                  {formatDuration(incident.startedAt, incident.resolvedAt, now)}
                </td>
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
