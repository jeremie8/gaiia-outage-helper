import type { ReactNode } from 'react';

export function Tabs({
  labels,
  selected,
  onChange,
}: {
  labels: ReactNode[];
  selected: number;
  onChange: (index: number) => void;
}) {
  return (
    <div role="tablist" aria-label="Review steps" className="flex gap-2 border-b border-border">
      {labels.map((label, index) => (
        <button
          key={index}
          role="tab"
          id={`review-tab-${index}`}
          aria-controls={`review-panel-${index}`}
          aria-selected={selected === index}
          tabIndex={selected === index ? 0 : -1}
          className={`border-b-2 px-4 py-3 text-sm font-semibold ${selected === index ? 'border-accent text-accent' : 'border-transparent text-text-muted'}`}
          onClick={() => onChange(index)}
          onKeyDown={(event) => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault();
            const next =
              event.key === 'Home'
                ? 0
                : event.key === 'End'
                  ? labels.length - 1
                  : (index + (event.key === 'ArrowRight' ? 1 : -1) + labels.length) % labels.length;
            onChange(next);
            document.getElementById(`review-tab-${next}`)?.focus();
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
