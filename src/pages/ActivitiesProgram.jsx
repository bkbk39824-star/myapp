import { useMemo, useState } from 'react';
import { useApi } from '../api.js';
import { useI18n } from '../i18n.js';
import { useSession } from '../session.jsx';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBox,
  LinkButton,
  Loading,
  PageHeader,
  Select,
  StatusBadge,
} from '../components/ui.jsx';
import { currentSchoolYear, schoolYearMonths } from '../utils.js';

export default function ActivitiesProgram() {
  const { t, localize, formatDate, formatMonth } = useI18n();
  const { meta } = useSession();
  const [year, setYear] = useState(currentSchoolYear());
  const [clubId, setClubId] = useState('');

  const params = new URLSearchParams({ year });
  if (clubId) params.set('clubId', clubId);
  const { data, loading, error, reload } = useApi(`/api/activities?${params.toString()}`);

  const months = useMemo(() => schoolYearMonths(year), [year]);
  const grouped = useMemo(() => {
    const map = new Map();
    for (const activity of data?.items ?? []) {
      const key = String(activity.date).slice(0, 7);
      const list = map.get(key) ?? [];
      list.push(activity);
      map.set(key, list);
    }
    return map;
  }, [data]);

  const summary = data?.summary;

  return (
    <div className="page">
      <PageHeader
        title={t('act.program')}
        subtitle={t('act.programHint')}
        actions={
          <div className="page-actions">
            <LinkButton href="#/activities" variant="ghost">
              {t('act.list')}
            </LinkButton>
            <LinkButton href="#/activities/calendar" variant="ghost">
              {t('act.calendar')}
            </LinkButton>
            <Button variant="ghost" icon="print" onClick={() => window.print()}>
              {t('act.printProgram')}
            </Button>
            <LinkButton href="#/activities/new" icon="plus">
              {t('act.new')}
            </LinkButton>
          </div>
        }
      />

      <Card bodyClassName="toolbar-card">
        <div className="toolbar">
          <Select value={year} onChange={(event) => setYear(event.target.value)} aria-label={t('common.year')}>
            {(meta?.years ?? [year]).map((value) => (
              <option key={value} value={value}>
                {t('app.schoolYear')} {value}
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
          <span className="chip">
            {t('act.annualTotal')}: <strong>{summary?.total ?? 0}</strong>
          </span>
          <span className="chip">
            {t('status.completed')}: <strong>{summary?.completed ?? 0}</strong>
          </span>
          <span className="chip chip-warn">
            {t('dash.awaitingReports')}: <strong>{summary?.awaitingReports ?? 0}</strong>
          </span>
        </div>
      </Card>

      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox error={error} onRetry={reload} /> : null}

      <div className="print-only print-head">
        <h1>{t('act.program')}</h1>
        <p>
          {localize(meta?.settings?.school)} · {t('app.schoolYear')} {year}
        </p>
      </div>

      {data && data.items.length === 0 ? (
        <Card>
          <EmptyState icon="activities" title={t('act.empty')} hint={t('act.emptyHint')} />
        </Card>
      ) : null}

      {months.map((monthKey) => {
        const items = grouped.get(monthKey) ?? [];
        return (
          <Card
            key={monthKey}
            title={formatMonth(monthKey, { month: 'long', year: 'numeric' })}
            subtitle={t('act.monthSummary', { count: items.length })}
          >
            {items.length ? (
              <div className="table-wrap">
                <table className="data-table program-table">
                  <thead>
                    <tr>
                      <th>{t('common.date')}</th>
                      <th>{t('act.title')}</th>
                      <th>{t('common.club')}</th>
                      <th>{t('common.category')}</th>
                      <th>{t('common.location')}</th>
                      <th>{t('common.status')}</th>
                      <th className="no-print">{t('act.report')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((activity) => (
                      <tr key={activity.id}>
                        <td>
                          {formatDate(activity.date, { day: '2-digit', month: '2-digit' })}
                          <div className="table-sub">{activity.time}</div>
                        </td>
                        <td>
                          <a href={`#/activities/${activity.id}`} className="table-title">
                            {localize(activity.title)}
                          </a>
                        </td>
                        <td>
                          <span className="club-chip">
                            <span className="club-dot" style={{ background: activity.clubColor }} />
                            {localize(activity.clubName) || '—'}
                          </span>
                        </td>
                        <td>{t(`cat.${activity.category}`)}</td>
                        <td>{localize(activity.location) || '—'}</td>
                        <td>
                          <StatusBadge status={activity.status} />
                        </td>
                        <td className="no-print">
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
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted empty-line">{t('act.noActivitiesInMonth')}</p>
            )}
          </Card>
        );
      })}

      {data?.items?.length ? (
        <Card title={t('act.timeline')}>
          <ul className="timeline">
            {data.items.map((activity) => (
              <li key={activity.id} className="timeline-item">
                <span className="timeline-dot" style={{ background: activity.clubColor }} />
                <div className="timeline-body">
                  <div className="timeline-head">
                    <a href={`#/activities/${activity.id}`} className="list-title">
                      {localize(activity.title)}
                    </a>
                    <StatusBadge status={activity.status} />
                  </div>
                  <p className="list-meta">
                    {formatDate(activity.date)} · {activity.time} · {localize(activity.location) || '—'}
                  </p>
                  <div className="timeline-tags">
                    <Badge tone="info">{t(`cat.${activity.category}`)}</Badge>
                    <Badge tone="muted">{localize(activity.clubName) || '—'}</Badge>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
