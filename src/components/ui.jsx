import { useId } from 'react';
import { useI18n } from '../i18n.js';
import { STATUS_TONES, cn } from '../utils.js';

const ICONS = {
  dashboard: 'M3 12h7V3H3v9Zm0 9h7v-6H3v6Zm11 0h7V12h-7v9Zm0-18v6h7V3h-7Z',
  clubs: 'M12 3 4 7v5c0 5 3.4 8 8 9 4.6-1 8-4 8-9V7l-8-4Zm0 4.2 4.5 2.2v2.8c0 3.3-1.9 5.4-4.5 6.3-2.6-.9-4.5-3-4.5-6.3V9.4L12 7.2Z',
  activities: 'M4 5h16v3H4V5Zm0 5h16v3H4v-3Zm0 5h10v3H4v-3Z',
  calendar: 'M7 2v2h10V2h2v2h2v18H3V4h2V2h2Zm12 8H5v10h14V10Z',
  program: 'M5 3h14a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm1 3v3h12V6H6Zm0 5v2h5v-2H6Zm7 0v2h5v-2h-5Zm-7 4v2h5v-2H6Zm7 0v2h5v-2h-5Z',
  reports: 'M6 2h8l5 5v15H6V2Zm7 2v4h4l-4-4ZM8 12h8v2H8v-2Zm0 4h8v2H8v-2Z',
  plus: 'M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5Z',
  search: 'M10 3a7 7 0 1 1-4.9 12L2 18.1 3.4 19.5l3.1-3.1A7 7 0 0 1 10 3Zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z',
  print: 'M7 3h10v4H7V3Zm-3 6h16v8h-3v4H7v-4H4V9Zm5 6h6v4H9v-4Z',
  logout: 'M10 3v2H5v14h5v2H3V3h7Zm4.6 3.6L19.4 12l-4.8 5.4-1.4-1.4L15.6 13H8v-2h7.6l-2.4-3L14.6 6.6Z',
  menu: 'M3 6h18v2H3V6Zm0 5h18v2H3v-2Zm0 5h18v2H3v-2Z',
  close: 'M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4 6.4 5Z',
  image: 'M4 4h16v16H4V4Zm2 2v9.6l3.4-3.4 2.8 2.8 3-3L18 14V6H6Zm9 2.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Z',
  document: 'M6 2h8l5 5v15H6V2Zm7 2v4h4l-4-4ZM8 12h8v2H8v-2Zm0 4h8v2H8v-2Z',
  arrow: 'M12 5l7 7-1.4 1.4L13 8.8V20h-2V8.8L6.4 13.4 5 12l7-7Z',
  check: 'M9.5 17.6 4.4 12.5l1.4-1.4 3.7 3.7 8.7-8.7 1.4 1.4-10.1 10.1Z',
  edit: 'M4 16.5V20h3.5L19 8.5 15.5 5 4 16.5Zm13.7-11.7 1.5-1.5 2 2-1.5 1.5-2-2Z',
  users: 'M9 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm7 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM2 20c0-3.3 3.1-6 7-6s7 2.7 7 6H2Zm14.5 0c0-2.1-.9-4-2.4-5.3 1-.4 2-.7 2.9-.7 3.9 0 7 2.7 7 6h-7.5Z',
};

export function Icon({ name, size = 20, className = '' }) {
  const path = ICONS[name] ?? ICONS.dashboard;
  return (
    <svg
      className={cn('icon', className)}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d={path} fill="currentColor" />
    </svg>
  );
}

export function Button({ variant = 'primary', size = 'md', icon, children, className, ...props }) {
  return (
    <button type="button" className={cn('btn', `btn-${variant}`, `btn-${size}`, className)} {...props}>
      {icon ? <Icon name={icon} size={17} /> : null}
      {children ? <span>{children}</span> : null}
    </button>
  );
}

export function LinkButton({ href, variant = 'primary', size = 'md', icon, children, className, ...props }) {
  return (
    <a href={href} className={cn('btn', `btn-${variant}`, `btn-${size}`, className)} {...props}>
      {icon ? <Icon name={icon} size={17} /> : null}
      {children ? <span>{children}</span> : null}
    </a>
  );
}

export function Card({ title, subtitle, actions, children, className, bodyClassName }) {
  return (
    <section className={cn('card', className)}>
      {title || actions ? (
        <header className="card-head">
          <div>
            {title ? <h2 className="card-title">{title}</h2> : null}
            {subtitle ? <p className="card-subtitle">{subtitle}</p> : null}
          </div>
          {actions ? <div className="card-actions">{actions}</div> : null}
        </header>
      ) : null}
      <div className={cn('card-body', bodyClassName)}>{children}</div>
    </section>
  );
}

export function PageHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <header className="page-head">
      <div>
        {eyebrow ? <p className="page-eyebrow">{eyebrow}</p> : null}
        <h1 className="page-title">{title}</h1>
        {subtitle ? <p className="page-subtitle">{subtitle}</p> : null}
      </div>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </header>
  );
}

export function StatCard({ label, value, hint, icon, tone = 'indigo', footer }) {
  return (
    <article className={cn('stat', `stat-${tone}`)}>
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        {icon ? (
          <span className="stat-icon">
            <Icon name={icon} size={18} />
          </span>
        ) : null}
      </div>
      <p className="stat-value">{value}</p>
      {hint ? <p className="stat-hint">{hint}</p> : null}
      {footer}
    </article>
  );
}

export function Badge({ children, tone = 'muted', className }) {
  return <span className={cn('badge', `badge-${tone}`, className)}>{children}</span>;
}

export function StatusBadge({ status, label }) {
  const { t } = useI18n();
  return <Badge tone={STATUS_TONES[status] ?? 'muted'}>{label ?? t(`status.${status}`)}</Badge>;
}

export function Loading({ label }) {
  const { t } = useI18n();
  return (
    <div className="loading" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{label ?? t('common.loading')}</span>
    </div>
  );
}

export function ErrorBox({ error, onRetry }) {
  const { t } = useI18n();
  const message = error?.code ? t(`err.${error.code}`) : error?.message;
  const known = error?.code && t(`err.${error.code}`) !== `err.${error.code}`;
  return (
    <div className="alert alert-danger" role="alert">
      <div>
        <strong>{t('common.error')}</strong>
        <p>{known ? message : error?.message ?? t('common.error')}</p>
      </div>
      {onRetry ? (
        <Button variant="ghost" size="sm" onClick={onRetry}>
          {t('common.retry')}
        </Button>
      ) : null}
    </div>
  );
}

export function EmptyState({ icon = 'reports', title, hint, action }) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Icon name={icon} size={26} />
      </span>
      <p className="empty-title">{title}</p>
      {hint ? <p className="empty-hint">{hint}</p> : null}
      {action}
    </div>
  );
}

export function Field({ label, required, error, hint, children, htmlFor }) {
  const { t } = useI18n();
  return (
    <div className={cn('field', error && 'field-error')}>
      {label ? (
        <label className="field-label" htmlFor={htmlFor}>
          {label}
          {required ? <span className="req" aria-hidden="true"> *</span> : null}
        </label>
      ) : null}
      {children}
      {error ? <p className="field-message">{error}</p> : null}
      {hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
}

export function Input({ className, ...props }) {
  return <input className={cn('input', className)} {...props} />;
}

export function Textarea({ className, rows = 4, ...props }) {
  return <textarea className={cn('textarea', className)} rows={rows} {...props} />;
}

export function Select({ className, children, ...props }) {
  return (
    <select className={cn('select', className)} {...props}>
      {children}
    </select>
  );
}

export function ContentLangTabs({ value, onChange }) {
  const { t } = useI18n();
  return (
    <div className="content-lang">
      <span className="content-lang-label">{t('common.contentLang')}</span>
      <div className="segmented">
        <button
          type="button"
          className={cn(value === 'ar' && 'active')}
          onClick={() => onChange('ar')}
        >
          العربية
        </button>
        <button
          type="button"
          className={cn(value === 'fr' && 'active')}
          onClick={() => onChange('fr')}
        >
          Français
        </button>
      </div>
    </div>
  );
}

/** حقل نصي لمحتوى ثنائي اللغة: يُحرَّر في اللغة المختارة ويُحفظ بالنسختين */
export function LocalizedField({
  label,
  value,
  onChange,
  lang,
  required,
  error,
  hint,
  multiline = false,
  rows = 4,
  placeholder,
  type = 'text',
}) {
  const id = useId();
  const otherLang = lang === 'ar' ? 'fr' : 'ar';
  const otherValue = value && typeof value === 'object' ? value[otherLang] ?? '' : '';
  const current = value && typeof value === 'object' ? value[lang] ?? '' : value ?? '';
  return (
    <Field label={label} required={required} error={error} htmlFor={id} hint={hint}>
      {multiline ? (
        <Textarea
          id={id}
          value={current}
          rows={rows}
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <Input
          id={id}
          type={type}
          value={current}
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {otherValue ? <p className="field-hint">✓ {otherLang === 'ar' ? 'العربية' : 'Français'}</p> : null}
    </Field>
  );
}

export function Progress({ value = 0, tone = 'indigo', label }) {
  const safe = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="progress-wrap">
      <div className="progress" role="progressbar" aria-valuenow={safe} aria-valuemin={0} aria-valuemax={100}>
        <span className={cn('progress-bar', `progress-${tone}`)} style={{ width: `${safe}%` }} />
      </div>
      {label ? <span className="progress-label">{label}</span> : null}
    </div>
  );
}

export function TagList({ items, emptyLabel }) {
  const { localize } = useI18n();
  if (!items || items.length === 0) return <span className="muted">{emptyLabel ?? '—'}</span>;
  return (
    <ul className="tags">
      {items.map((item, index) => (
        <li key={`${localize(item)}-${index}`} className="tag">
          {localize(item)}
        </li>
      ))}
    </ul>
  );
}
