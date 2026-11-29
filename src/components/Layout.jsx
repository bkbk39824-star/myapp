import { useEffect, useState } from 'react';
import { useI18n } from '../i18n.js';
import { navigate } from '../router.js';
import { useSession } from '../session.jsx';
import { cn } from '../utils.js';
import { Badge, Icon } from './ui.jsx';

const NAV_GROUPS = [
  {
    label: 'nav.section.main',
    items: [
      { key: 'dashboard', href: '/dashboard', label: 'nav.dashboard', icon: 'dashboard' },
      { key: 'clubs', href: '/clubs', label: 'nav.clubs', icon: 'clubs' },
    ],
  },
  {
    label: 'nav.section.planning',
    items: [
      { key: 'activities', href: '/activities', label: 'nav.activities', icon: 'activities' },
      { key: 'calendar', href: '/activities/calendar', label: 'nav.calendar', icon: 'calendar' },
      { key: 'program', href: '/activities/program', label: 'nav.program', icon: 'program' },
    ],
  },
  {
    label: 'nav.section.docs',
    items: [{ key: 'reports', href: '/reports', label: 'nav.reports', icon: 'reports' }],
  },
];

function isActive(path, href) {
  if (href === '/activities') return path === '/activities' || path.startsWith('/activities/') && !/\/activities\/(calendar|program|new)/.test(path) && !/^\/activities\/[^/]+$/.test(path.replace('/activities/', '/activities/'));
  return path === href || path.startsWith(`${href}/`);
}

function navItemActive(path, key) {
  const segments = path.replace(/^\/+/, '').split('/');
  const [first, second] = segments;
  if (key === 'dashboard') return first === 'dashboard' || !first;
  if (key === 'clubs') return first === 'clubs';
  if (key === 'reports') return first === 'reports';
  if (key === 'calendar') return first === 'activities' && second === 'calendar';
  if (key === 'program') return first === 'activities' && second === 'program';
  if (key === 'activities') {
    if (first !== 'activities') return false;
    return second !== 'calendar' && second !== 'program';
  }
  return false;
}

export function AppShell({ path, children }) {
  const { t, lang, setLang, localize } = useI18n();
  const { user, meta, logout } = useSession();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [path]);

  const school = meta?.settings?.school ? localize(meta.settings.school) : '';
  const year = meta?.settings?.year ?? '';

  return (
    <div className={cn('shell', open && 'shell-open')}>
      <aside className={cn('sidebar', open && 'sidebar-open')} aria-label={t('nav.menu')}>
        <a className="brand" href="#/dashboard">
          <span className="brand-mark">EC</span>
          <span className="brand-text">
            <strong>{t('app.name')}</strong>
            <small>{school}</small>
          </span>
        </a>

        <nav className="nav">
          {NAV_GROUPS.map((group) => (
            <div className="nav-group" key={group.label}>
              <p className="nav-group-label">{t(group.label)}</p>
              <ul>
                {group.items.map((item) => (
                  <li key={item.key}>
                    <a
                      href={`#${item.href}`}
                      className={cn('nav-link', navItemActive(path, item.key) && 'active')}
                    >
                      <Icon name={item.icon} size={18} />
                      <span>{t(item.label)}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="sidebar-foot">
          {year ? (
            <div className="year-chip">
              <span>{t('app.schoolYear')}</span>
              <strong>{year}</strong>
            </div>
          ) : null}
          <div className="user-card">
            <span className="avatar">{(localize(user?.name) || 'U').slice(0, 1)}</span>
            <div>
              <strong>{localize(user?.name)}</strong>
              <small>{t(user?.role === 'admin' ? 'auth.adminRole' : 'auth.coordinatorRole')}</small>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm sidebar-logout"
            onClick={async () => {
              await logout();
              navigate('/login');
            }}
          >
            <Icon name="logout" size={16} />
            <span>{t('nav.logout')}</span>
          </button>
        </div>
      </aside>

      {open ? <button type="button" className="scrim" aria-label={t('nav.close')} onClick={() => setOpen(false)} /> : null}

      <div className="main">
        <header className="topbar">
          <button
            type="button"
            className="icon-btn menu-btn"
            aria-label={t('nav.menu')}
            onClick={() => setOpen((value) => !value)}
          >
            <Icon name={open ? 'close' : 'menu'} size={20} />
          </button>
          <div className="topbar-school">
            <span className="topbar-school-name">{school}</span>
            {meta?.settings?.academy ? <small>{localize(meta.settings.academy)}</small> : null}
          </div>
          <div className="topbar-actions">
            <Badge tone="muted">{year}</Badge>
            <div className="segmented lang-switch" role="group" aria-label={t('nav.language')}>
              <button type="button" className={cn(lang === 'ar' && 'active')} onClick={() => setLang('ar')}>
                العربية
              </button>
              <button type="button" className={cn(lang === 'fr' && 'active')} onClick={() => setLang('fr')}>
                FR
              </button>
            </div>
          </div>
        </header>

        <main className="content">{children}</main>

        <footer className="app-footer">
          <span>{t('app.name')} · {t('app.tagline')}</span>
          <span>{school}</span>
        </footer>
      </div>
    </div>
  );
}
