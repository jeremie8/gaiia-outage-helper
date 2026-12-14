import type { ButtonHTMLAttributes, ReactNode } from 'react';

const buttonStyles = {
  primary: 'bg-accent text-accent-foreground hover:opacity-90',
  secondary: 'border border-border bg-surface text-text hover:bg-surface-muted',
  ghost: 'text-text-muted hover:bg-surface-muted hover:text-text',
};
export function Button({
  variant = 'secondary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof buttonStyles }) {
  return (
    <button
      className={`rounded-lg px-3 py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50 ${buttonStyles[variant]} ${className}`}
      {...props}
    />
  );
}
const badgeStyles = {
  neutral: 'bg-surface-muted text-text',
  success: 'bg-success text-success-foreground',
  warning: 'bg-warning text-warning-foreground',
  danger: 'bg-danger text-danger-foreground',
  info: 'bg-accent/15 text-accent',
};
export function Badge({
  children,
  variant = 'neutral',
}: {
  children: ReactNode;
  variant?: keyof typeof badgeStyles;
}) {
  return (
    <span
      className={`inline-flex rounded-md px-2.5 py-1 text-xs font-semibold ${badgeStyles[variant]}`}
    >
      {children}
    </span>
  );
}
export function Card({
  children,
  title,
  actions,
}: {
  children: ReactNode;
  title?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="min-w-0 overflow-hidden rounded-card border border-border bg-surface shadow-sm">
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <h3 className="font-semibold">{title}</h3>
          {actions}
        </div>
      )}
      {children}
    </div>
  );
}
export function Alert({
  children,
  variant = 'info',
}: {
  children: ReactNode;
  variant?: 'info' | 'warning' | 'danger';
}) {
  const styles = {
    info: 'bg-surface-muted text-text',
    warning: 'bg-warning text-warning-foreground',
    danger: 'bg-danger text-danger-foreground',
  };
  return (
    <div
      role={variant === 'danger' ? 'alert' : undefined}
      className={`rounded-lg px-4 py-3 text-sm ${styles[variant]}`}
    >
      {children}
    </div>
  );
}
export function Spinner({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="flex items-center gap-2 text-sm text-text-muted">
      <span
        aria-hidden="true"
        className="size-4 animate-spin rounded-full border-2 border-border border-t-accent"
      />
      {children}
    </p>
  );
}
export const table = {
  head: 'whitespace-nowrap bg-surface-muted text-left text-xs font-semibold uppercase tracking-wide text-text-muted',
  cell: 'whitespace-nowrap px-5 py-4',
  wrapCell: 'px-5 py-4',
  row: 'border-t border-border hover:bg-surface-muted/60',
  numeric: 'text-right tabular-nums',
};
