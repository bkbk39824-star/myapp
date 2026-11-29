import { useEffect, useState } from 'react';
import { useApi } from '../api.js';
import { useI18n } from '../i18n.js';
import { useSession } from '../session.jsx';
import {
  Badge,
  Card,
  EmptyState,
  ErrorBox,
  Input,
  LinkButton,
  Loading,
  PageHeader,
  Select,
  StatusBadge,
} from '../components/ui.jsx';
import { cn } from '../utils.js';

export default function Clubs() {
  const { t, localize, formatDate } = useI18n();
  const { meta } = useSession();
  const [status, setStatus] = useState('all');
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const params = new URLSearchParams();
  if (status !== 'all') params.set('status', status);
  if (category) params.set('category', category);
  if (query) params.set('search', query);
  const { data, loading, error, reload } = useApi(`/api/clubs?${params.toString()}`);

  const summary = data?.summary;

  return (
    <div className="page">
      <PageHeader
        title={t('clubs.title')}
        subtitle={t('clubs.subtitle')}
        actions={
          meta?.canCreateClubs ? (
            <LinkButton href="#/clubs/new" icon="plus">
              {t('clubs.new')}
            </LinkButton>
          ) : null
        }
      />

      <div className="chip-row">
        <span className="chip">
          {t('common.all')}: <strong>{summary?.total ?? 0}</strong>
        </span>
        <span className="chip">
          {t('status.active')}: <strong>{summary?.active ?? 0}</strong>
        </span>
        <span className="chip">
          {t('status.archived')}: <strong>{summary?.archived ?? 0}</strong>
        </span>
        <span className="chip">
          {t('clubs.members')}: <strong>{summary?.members ?? 0}</strong>
        </span>
        <span className="chip">
          {t('clubs.activities')}: <strong>{summary?.activities ?? 0}</strong>
        </span>
      </div>

      <Card bodyClassName="toolbar-card">
        <div className="toolbar">
          <div className="segmented">
            {['all', 'active', 'archived'].map((value) => (
              <button
                key={value}
                type="button"
                className={cn(status === value && 'active')}
                onClick={() => setStatus(value)}
              >
                {value === 'all' ? t('common.all') : t(`status.${value}`)}
              </button>
            ))}
          </div>
          <Select value={category} onChange={(event) => setCategory(event.target.value)} aria-label={t('common.category')}>
            <option value="">{t('common.all')} · {t('common.category')}</option>
            {(meta?.categories ?? []).map((value) => (
              <option key={value} value={value}>
                {t(`cat.${value}`)}
              </option>
            ))}
          </Select>
          <Input
            type="search"
            className="search-input"
            placeholder={t('clubs.searchPlaceholder')}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label={t('common.search')}
          />
        </div>
      </Card>

      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox error={error} onRetry={reload} /> : null}

      {data && data.items.length === 0 ? (
        <Card>
          <EmptyState
            icon="clubs"
            title={t('clubs.empty')}
            hint={t('clubs.emptyHint')}
            action={
              meta?.canCreateClubs ? (
                <LinkButton href="#/clubs/new" icon="plus" size="sm">
                  {t('clubs.new')}
                </LinkButton>
              ) : null
            }
          />
        </Card>
      ) : null}

      <div className="club-grid">
        {(data?.items ?? []).map((club) => (
          <article className="club-card" key={club.id}>
            <a className="club-card-link" href={`#/clubs/${club.id}`}>
              <div className="club-card-head">
                {club.image ? (
                  <img className="club-avatar-img" src={club.image} alt="" />
                ) : (
                  <span className="club-avatar" style={{ background: `${club.color}1f`, color: club.color }}>
                    {club.emoji || '📘'}
                  </span>
                )}
                <div className="club-card-title">
                  <h3>{localize(club.name)}</h3>
                  <p>{t(`cat.${club.category}`)}</p>
                </div>
                <StatusBadge status={club.status} />
              </div>

              <p className="club-card-desc">{localize(club.description)}</p>

              <div className="club-card-meta">
                <span>
                  <strong>{club.memberCount}</strong> {t('clubs.members')}
                </span>
                <span>
                  <strong>{club.activityCount}</strong> {t('clubs.activities')}
                </span>
                <span>
                  <strong>{club.reportCount}</strong> {t('clubs.reports')}
                </span>
              </div>

              <div className="club-card-foot">
                <span className="muted">
                  {t('common.coordinator')}: {localize(club.coordinatorName) || '—'}
                </span>
                {club.nextActivity ? (
                  <Badge tone="info">
                    {formatDate(club.nextActivity.date)} · {localize(club.nextActivity.title)}
                  </Badge>
                ) : (
                  <Badge tone="muted">{t('clubs.noNextActivity')}</Badge>
                )}
              </div>
            </a>
          </article>
        ))}
      </div>
    </div>
  );
}
