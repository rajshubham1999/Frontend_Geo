import { categoryMeta } from '../utils/format';

export const Spinner = ({ small }) => <span className={`spinner ${small ? 'spinner-sm' : ''}`} aria-label="Loading" />;

export function Card({ title, subtitle, actions, children, className = '' }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <header className="card-head">
          <div>
            {title && <h2>{title}</h2>}
            {subtitle && <p className="muted">{subtitle}</p>}
          </div>
          {actions && <div className="card-actions">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

export function CategoryBadge({ category }) {
  const meta = categoryMeta(category);
  return (
    <span className="badge" style={{ '--c': meta.color }}>
      <span className="dot" /> {meta.label}
    </span>
  );
}

export const EventBadge = ({ type }) => (
  <span className={`badge badge-${type}`}>{type === 'entry' ? '↘ Entry' : type === 'exit' ? '↗ Exit' : '⇄ Both'}</span>
);

export function EmptyState({ icon = '🗺️', title, children }) {
  return (
    <div className="empty">
      <div className="empty-icon">{icon}</div>
      <div className="empty-title">{title}</div>
      {children && <div className="muted">{children}</div>}
    </div>
  );
}

export function ErrorBanner({ error, onRetry }) {
  if (!error) return null;
  return (
    <div className="error-banner">
      <span>⚠️ {error.message}</span>
      {onRetry && <button className="btn btn-ghost btn-sm" onClick={onRetry}>Retry</button>}
    </div>
  );
}

export function Field({ label, hint, children }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

export function Button({ loading, children, variant = 'primary', className = '', ...props }) {
  return (
    <button className={`btn btn-${variant} ${className}`} disabled={loading || props.disabled} {...props}>
      {loading && <Spinner small />} {children}
    </button>
  );
}

export function StatCard({ icon, label, value, accent }) {
  return (
    <div className="stat" style={{ '--accent': accent }}>
      <div className="stat-icon">{icon}</div>
      <div>
        <div className="stat-value">{value ?? '—'}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
}
