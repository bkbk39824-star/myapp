import { useEffect, useState } from 'react';
import { useApi } from '../api.js';
import { useI18n } from '../i18n.js';
import { useSession } from '../session.jsx';
import {
  Badge,
  Card,
  EmptyState,
  ErrorBox,
  Icon,
  Input,
  LinkButton,
  Loading,
  PageHeader,
  Select,
  StatusBadge,
} from '../components/ui.jsx';
import { cn } from '../utils.js';

export function ActivityRow({ activity }) {
  const { t, localize, formatDate } = useI18n();
  return (
    <tr>
      <td>
        <a href={`#/activities/${activity.id}`} className="table-title">
          {localize(activity.title)}
        </a>
        <div className="table-sub">{t(`cat.${activity.category}`)}</div>
      </td>
      <td>
        <span className="club-chip">
          <span className="club-dot" style={{ background: activity.clubColor }} />
          {localize(activity.clubName) || '—'}
        </span>
      </td>
      <td>
        {formatDate(activity.date)}
        <div className="table-sub">{activity.time}</div>
      </td>
      <td>{localize(activity.location) || '—'}</td>
      <td>
        <StatusBadge status={activity.status} />
      </td>
      <td>
        {activity.reportId ? (
          <a href={`#/reports/${activity.reportId}`}>{t('act.viewReport')}</a>
        ) : activity.awaitingReport ? (
          <a href={`#/reports/new/${activity.id}`} className="link-warn">
            {t('act.createReport')}
          </a>
        ) : (
          <span className="muted">—</span>
        )}
      </td>
    </tr>
  );
}

export default function Activities() {
  const { t, localize, formatDate } = useI18n();
  const { meta } = useSession();
  const [scope, setScope] = useState('all');
  const [status, setStatus] = useState('');
  const [clubId, setClubId] = useState('');
  const [category, setCategory] = useState('');
  const [year, setYear] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const params = new URLSearchParams();
  if (scope !== 'all') params.set('scope', scope);
  if (status) params.set('status', status);
  if (clubId) params.set('clubId', clubId);
  if (category) params.set('category', category);
  if (year) params.set('year', year);
  if (query) params.set('search', query);

  const { data, loading, error, reload } = useApi(`/api/activities?${params.toString()}`);

  function reset() {
    setScope('all');
    setStatus('');
    setClubId('');
    setCategory('');
    setYear('');
    setSearch('');
  }

  return (
    <div className="page">
      <PageHeader
        title={t('act.title')}
        subtitle={t('act.subtitle')}
        actions={
          <div className="page-actions">
            <LinkButton href="#/activities/calendar" variant="ghost" icon="calendar">
              {t('act.calendar')}
            </LinkButton>
            <LinkButton href="#/activities/program" variant="ghost" icon="program">
              {t('act.program')}
            </LinkButton>
            <LinkButton href="#/activities/new" icon="plus">
              {t('act.new')}
            </LinkButton>
          </div>
        }
      />

      <div className="chip-row">
        <span className="chip">
          {t('common.all')}: <strong>{data?.summary?.total ?? 0}</strong>
        </span>
        <span className="chip">
          {t('status.planned')}: <strong>{data?.summary?.planned ?? 0}</strong>
        </span>
        <span className="chip">
          {t('status.completed')}: <strong>{data?.summary?.completed ?? 0}</strong>
        </span>
        <span className="chip">
          {t('dash.upcoming')}: <strong>{data?.summary?.upcoming ?? 0}</strong>
        </span>
        <span className="chip chip-warn">
          {t('dash.awaitingReports')}: <strong>{data?.summary?.awaitingReports ?? 0}</strong>
        </span>
      </div>

      <Card bodyClassName="toolbar-card">
        <div className="toolbar">
          <div className="segmented">
            {[
              ['all', 'act.scope.all'],
              ['upcoming', 'act.scope.upcoming'],
              ['past', 'act.scope.past'],
              ['awaiting', 'act.scope.awaiting'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={cn(scope === value && 'active')}
                onClick={() => setScope(value)}
              >
                {t(label)}
              </button>
            ))}
          </div>
          <Select value={status} onChange={(event) => setStatus(event.target.value)} aria-label={t('common.status')}>
            <option value="">{t('common.status')}: {t('common.all')}</option>
            {(meta?.activityStatuses ?? []).map((value) => (
              <option key={value} value={value}>
                {t(`status.${value}`)}
              </option>
            ))}
          </Select>
          <Select value={clubId} onChange={(event) => setClubId(event.target.value)} aria-label={t('common.club')}>
            <option value="">{t('common.club')}: {t('common.all')}</option>
            {(meta?.clubs ?? []).map((club) => (
              <option key={club.id} value={club.id}>
                {localize(club.name)}
              </option>
            ))}
          </Select>
          <Select value={category} onChange={(event) => setCategory(event.target.value)} aria-label={t('common.category')}>
            <option value="">{t('common.category')}: {t('common.all')}</option>
            {(meta?.categories ?? []).map((value) => (
              <option key={value} value={value}>
                {t(`cat.${value}`)}
              </option>
            ))}
          </Select>
          <Select value={year} onChange={(event) => setYear(event.target.value)} aria-label={t('common.year')}>
            <option value="">{t('common.year')}: {t('common.all')}</option>
            {(data?.years ?? meta?.years ?? []).map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </Select>
          <Input
            type="search"
            className="search-input"
            placeholder={t('act.searchPlaceholder')}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <button type="button" className="link-plain" onClick={reset}>
            {t('common.reset')}
          </button>
        </div>
      </Card>

      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox error={error} onRetry={reload} /> : null}

      {data ? (
        data.items.length ? (
          <Card bodyClassName="table-card">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('act.title')}</th>
                    <th>{t('common.club')}</th>
                    <th>{t('act.plannedDate')}</th>
                    <th>{t('common.location')}</th>
                    <th>{t('common.status')}</th>
                    <th>{t('act.report')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((activity) => (
                    <ActivityRow key={activity.id} activity={activity} />
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        ) : (
          <Card>
            <EmptyState
              icon="activities"
              title={t('act.empty')}
              hint={t('act.emptyHint')}
              action={
                <LinkButton href="#/activities/new" icon="plus" size="sm">
                  {t('act.new')}
                </LinkButton>
              }
            />
          </Card>
        )
      ) : null}

      {data?.summary?.awaitingReports ? (
        <Card title={t('dash.awaitingList')} subtitle={t('rep.awaitingHint')}>
          <ul className="list">
            {data.items
              .filter((activity) => activity.awaitingReport)
              .map((activity) => (
                <li key={activity.id} className="list-item">
                  <div className="list-main">
                    <a href={`#/activities/${activity.id}`} className="list-title">
                      {localize(activity.title)}
                    </a>
                    <p className="list-meta">
                      {formatDate(activity.date)} · {localize(activity.clubName)}
                    </p>
                  </div>
                  <LinkButton href={`#/reports/new/${activity.id}`} size="sm" variant="ghost">
                    {t('dash.writeReport')}
                  </LinkButton>
                </li>
              ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
