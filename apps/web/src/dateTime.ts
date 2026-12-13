const utcDate = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function formatDateWithoutTimezone(value: string) {
  return utcDate.format(new Date(value));
}

export function formatDate(value: string) {
  return `${formatDateWithoutTimezone(value)} UTC`;
}

export function formatDuration(start: string, end: string | null, now = Date.now()) {
  const minutes = Math.max(
    0,
    Math.floor(((end ? Date.parse(end) : now) - Date.parse(start)) / 60000),
  );
  const hours = Math.floor(minutes / 60);
  const duration =
    minutes > 48 * 60 ? `${Math.floor(hours / 24)}d ${hours % 24}h` : `${hours}h ${minutes % 60}m`;
  return `${duration}${end ? '' : ' (ongoing)'}`;
}
