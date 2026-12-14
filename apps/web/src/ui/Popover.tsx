import { createPortal } from 'react-dom';
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

export function Popover({ children, details }: { children: ReactNode; details: ReactNode }) {
  const id = useId();
  const [position, setPosition] = useState({ left: 8, top: 8 });
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const tooltip = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLSpanElement>(null);
  const place = (element: HTMLElement) => {
    const rect = element.getBoundingClientRect();
    setAnchor(rect);
  };
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const open = (hovered || focused) && !dismissed;
  useLayoutEffect(() => {
    if (!open || !anchor || !tooltip.current) return;
    const { width, height } = tooltip.current.getBoundingClientRect();
    setPosition({
      left: Math.max(8, Math.min(anchor.left, window.innerWidth - width - 8)),
      top: Math.max(
        8,
        Math.min(
          anchor.top >= height + 12 ? anchor.top - height - 4 : anchor.bottom + 4,
          window.innerHeight - height - 8,
        ),
      ),
    });
  }, [open, anchor]);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDismissed(true);
    };
    const reposition = () => {
      if (trigger.current) place(trigger.current);
    };
    document.addEventListener('keydown', dismiss);
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    return () => {
      document.removeEventListener('keydown', dismiss);
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
    };
  }, [open]);
  return (
    <span
      ref={trigger}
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
            ref={tooltip}
            role="tooltip"
            style={{
              position: 'fixed',
              maxWidth: 'calc(100vw - 16px)',
              maxHeight: 'calc(100vh - 16px)',
              overflowY: 'auto',
              ...position,
            }}
            className="z-50 w-72 rounded border border-border bg-surface p-3 text-xs text-text shadow-lg"
          >
            {details}
          </div>,
          document.body,
        )}
    </span>
  );
}
