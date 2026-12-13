import { draftNotices } from '@oca/core';
import type { CreditResult, IncidentContextResponse } from '@oca/shared';
import { useState } from 'react';
import { Alert, Badge, Button, Card, table } from '../../ui/index.js';

export function NoticesPanel({
  context,
  result,
  excludedAccountIds,
}: {
  context: IncidentContextResponse;
  result: CreditResult;
  excludedAccountIds: string[];
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const excluded = new Set(excludedAccountIds);
  const notices = draftNotices(context, result).filter((notice) => !excluded.has(notice.accountId));
  if (notices.length === 0) return null;
  const names = new Map(context.accounts.map((account) => [account.id, account.displayName]));
  const count = (channel: 'email' | 'sms' | 'skipped') =>
    notices.filter((notice) => notice.channel === channel).length;

  return (
    <Card title="Customer notices (preview — nothing is sent)">
      <div className="flex flex-wrap gap-2 px-5 py-4" aria-label="Notice counts">
        <Badge variant="info">Email: {count('email')}</Badge>
        <Badge variant="success">SMS: {count('sms')}</Badge>
        <Badge variant="warning">Skipped: {count('skipped')}</Badge>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className={table.head}>
            <tr>
              <th className={table.cell}>Customer</th>
              <th className={table.cell}>Channel</th>
              <th className={table.cell}>Message</th>
            </tr>
          </thead>
          <tbody>
            {notices.map((notice) => (
              <tr key={notice.accountId} className={table.row}>
                <td className={table.cell}>{names.get(notice.accountId) || notice.accountId}</td>
                <td className={table.cell}>
                  {notice.channel === 'skipped' ? (
                    <Badge variant="warning">
                      Skipped:{' '}
                      {notice.skipReason === 'opted-out' ? 'Opted out' : 'No contact point'}
                    </Badge>
                  ) : (
                    <Badge variant={notice.channel === 'email' ? 'info' : 'success'}>
                      {notice.channel === 'email' ? 'Email' : 'SMS'}
                    </Badge>
                  )}
                </td>
                <td className="px-5 py-4">
                  {notice.channel !== 'skipped' && (
                    <>
                      <Button
                        aria-expanded={expanded === notice.accountId}
                        onClick={() =>
                          setExpanded(expanded === notice.accountId ? null : notice.accountId)
                        }
                      >
                        {expanded === notice.accountId ? 'Hide preview' : 'Preview'}
                      </Button>
                      {expanded === notice.accountId && (
                        <div className="mt-3 min-w-64 whitespace-pre-wrap">
                          <Alert>
                            {notice.channel === 'email' && (
                              <p className="mb-2 font-semibold">Subject: {notice.subject}</p>
                            )}
                            <p>{notice.body}</p>
                          </Alert>
                        </div>
                      )}
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
