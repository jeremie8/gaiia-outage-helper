import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { DataSourceKind } from '@oca/shared';
import { HttpError, resetTestData } from '../../api/client.js';
import { Button } from '../../ui/index.js';

export function ResetTestData({ dataSource }: { dataSource?: DataSourceKind }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const backdrop = useRef(false);
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: resetTestData,
    onSuccess: () => setOpen(false),
    onSettled: async () => {
      await queryClient.invalidateQueries();
    },
  });
  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);
  return (
    <>
      <Button
        disabled={!dataSource}
        onClick={() => {
          mutation.reset();
          setOpen(true);
        }}
      >
        Reset test data
      </Button>
      {mutation.isSuccess && !open && (
        <span role="status" className="text-sm">
          Deleted {mutation.data.deletedNotes} notes · cleared {mutation.data.clearedRuns} runs
        </span>
      )}
      {open && (
        <dialog
          ref={dialog}
          aria-labelledby="reset-title"
          onCancel={(event) => {
            event.preventDefault();
            if (!mutation.isPending) setOpen(false);
          }}
          onMouseDown={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            backdrop.current =
              event.target === event.currentTarget &&
              (event.clientX < rect.left ||
                event.clientX > rect.right ||
                event.clientY < rect.top ||
                event.clientY > rect.bottom);
          }}
          onClick={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            if (
              backdrop.current &&
              !mutation.isPending &&
              (event.clientX < rect.left ||
                event.clientX > rect.right ||
                event.clientY < rect.top ||
                event.clientY > rect.bottom)
            )
              setOpen(false);
            backdrop.current = false;
          }}
          className="approval-dialog fixed inset-0 z-40 m-auto w-[calc(100%-2rem)] max-w-lg rounded-card border border-border bg-surface p-6 text-text shadow-xl backdrop:bg-black/60"
        >
          <h2 id="reset-title" className="text-xl font-bold">
            Reset test data
          </h2>
          <p className="mt-3 text-sm">
            {dataSource === 'live'
              ? "Deletes this app's approval notes on [JV-POC] incidents in gaiia, clears run history and per-incident policies. The default policy is kept."
              : 'Clears run history and per-incident policies. The default policy is kept.'}
          </p>
          {mutation.isError && (
            <p role="alert" className="mt-3">
              {mutation.error instanceof HttpError &&
              mutation.error.body?.error === 'RESET_INCOMPLETE'
                ? 'Reset failed. Nothing local was cleared. It is safe to try again.'
                : 'Reset could not be completed. Some data may have been cleared; check the data and try again.'}
            </p>
          )}
          <div className="mt-5 flex justify-end gap-2">
            <Button disabled={mutation.isPending} onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={mutation.isPending}
              onClick={() => mutation.mutate()}
            >
              {mutation.isPending ? 'Resetting…' : 'Reset test data'}
            </Button>
          </div>
        </dialog>
      )}
    </>
  );
}
