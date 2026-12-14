import { createPortal } from 'react-dom';
import { useEffect, useId, useState, type ReactNode } from 'react';

export function Popover({ children, details }: { children: ReactNode; details: ReactNode }) {
  const id = useId();
  const [position, setPosition] = useState({ left: 0, bottom: 0 });
  const place = (element: HTMLElement) => {
    const rect = element.getBoundingClientRect();
    setPosition({
      left: Math.max(0, Math.min(rect.left, window.innerWidth - 300)),
      bottom: Math.max(8, window.innerHeight - rect.top + 4),
    });
  };
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const open = (hovered || focused) && !dismissed;
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDismissed(true);
    };
    document.addEventListener('keydown', dismiss);
    return () => document.removeEventListener('keydown', dismiss);
  }, [open]);
  return (
    <span
      className="relative inline-block"
      onMouseEnter={(event) => {
        place(event.currentTarget);
        setHovered(true);
        setDismissed(false);
      }}
      onMouseLeave={() => setHovered(false)}
      onFocus={(event) => {
        place(event.currentTarget);
        setFocused(true);
        setDismissed(false);
      }}
      onBlur={() => setFocused(false)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setDismissed(true);
      }}
    >
      <span
        tabIndex={0}
        aria-describedby={open ? id : undefined}
        className="rounded focus-visible:outline-2 focus-visible:outline-accent"
      >
        {children}
      </span>
      {open &&
        createPortal(
          <div
            id={id}
            role="tooltip"
            style={{ position: 'fixed', ...position }}
            className="z-50 w-72 rounded border border-border bg-surface p-3 text-xs text-text shadow-lg"
          >
            {details}
          </div>,
          document.body,
        )}
    </span>
  );
}
