import { useMemo, useState } from 'react';
import { useApi } from '../api.js';
import { useI18n } from '../i18n.js';
import { useSession } from '../session.jsx';
import {
  Badge,
  Card,
  ErrorBox,
  LinkButton,
  Loading,
  PageHeader,
  Select,
  StatusBadge,
} from '../components/ui.jsx';
import { cn, currentMonthKey, monthDays } from '../utils.js';

export default function ActivityCalendar() {
  const { t, localize, formatMonth, formatDate, lang } = useI18n();
  const { meta } = useSession();
  const [month, setMonth] = useState(currentMonthKey());
  const [clubId, setClubId] = useState('');

  const params = new URLSearchParams({ month });
  if (clubId) params.set('clubId', clubId);
  const { data, loading, error, reload } = useApi(`/api/activities?${params.toString()}`);

  const grid = useMemo(() => {
    const { total, firstWeekday } = monthDays(month);
    const cells = [];
    for (let index = 0; index < firstWeekday; index += 1) cells.push({ key: `lead-${index}`, inMonth: false });
    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
      today.getDate(),
    ).padStart(2, '0')}`;
    for (let day = 1; day <= total; day += 1) {
      const date = `${month}-${String(day).padStart(2, '0')}`;
      cells.push({ key: date, date, day, inMonth: true, isToday: date === todayKey });
    }
    while (cells.length % 7 !== 0) cells.push({ key: `tail-${cells.length}`, inMonth: false });
    return cells;
  }, [month]);
  const byDay = useMemo(() => {
    const map = new Map();
    for (const activity of data?.items ?? []) {
      const list = map.get(activity.date) ?? [];
      list.push(activity);
      map.set(activity.date, list);
    }
    return map;
  }, [data]);

  const monthLabel = formatMonth(month, { month: 'long', year: 'numeric' });
  const dayNames = lang === 'ar'
    ? ['إث', 'ثل', 'أر', 'خم', 'جم', 'سب', 'أح']
    : ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

  function shiftMonth(delta) {
    const [yearText, monthText] = month.split('-');
    const date = new Date(Number(yearText), Number(monthText) - 1 + delta, 1);
    setMonth(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`);
  }

  return (
    <div className="page">
      <PageHeader
        title={t('act.calendar')}
        subtitle={t('act.subtitle')}
        actions={
          <div className="page-actions">
            <LinkButton href="#/activities" variant="ghost">
              {t('act.list')}
            </LinkButton>
            <LinkButton href="#/activities/program" variant="ghost">
              {t('act.program')}
            </LinkButton>
            <LinkButton href="#/activities/new" icon="plus">
              {t('act.new')}
            </LinkButton>
          </div>
        }
      />

      <Card bodyClassName="toolbar-card">
        <div className="toolbar">
          <div className="month-nav">
            <button type="button" className="icon-btn" onClick={() => shiftMonth(-1)} aria-label="previous">
              ‹
            </button>
            <strong className="month-label">{monthLabel}</strong>
            <button type="button" className="icon-btn" onClick={() => shiftMonth(1)} aria-label="next">
              ›
            </button>
            <button type="button" className="link-plain" onClick={() => setMonth(currentMonthKey())}>
              {t('common.today')}
            </button>
          </div>
          <Select value={clubId} onChange={(event) => setClubId(event.target.value)} aria-label={t('common.club')}>
            <option value="">{t('common.club')}: {t('common.all')}</option>
            {(meta?.clubs ?? []).map((club) => (
              <option key={club.id} value={club.id}>
                {localize(club.name)}
              </option>
            ))}
          </Select>
          <span className="muted">
            {t('act.monthSummary', { count: data?.items?.length ?? 0 })}
          </span>
        </div>
      </Card>

      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox error={error} onRetry={reload} /> : null}

      <Card bodyClassName="calendar-card">
        <div className="calendar-head">
          {dayNames.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>
        <div className="calendar-grid">
          {grid.map((cell) => (
            <div
              key={cell.key}
              className={cn('calendar-cell', !cell.inMonth && 'is-outside', cell.isToday && 'is-today')}
            >
              <span className="calendar-day">{cell.day}</span>
              <div className="calendar-events">
                {(cell.date ? byDay.get(cell.date) ?? [] : []).map((activity) => (
                  <a
                    key={activity.id}
                    href={`#/activities/${activity.id}`}
                    className="calendar-event"
                    style={{ borderColor: activity.clubColor, color: activity.clubColor }}
                    title={`${localize(activity.title)} · ${activity.time}`}
                  >
                    <span className="calendar-event-time">{activity.time}</span>
                    <span className="calendar-event-title">{localize(activity.title)}</span>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {data?.items?.length ? (
        <Card title={t('act.monthSummary', { count: data.items.length })}>
          <ul className="agenda">
            {data.items.map((activity) => (
              <li key={activity.id} className="agenda-item">
                <div className="agenda-date">
                  <strong>{activity.date.slice(8, 10)}</strong>
                  <span>{formatDate(activity.date, { month: 'short' })}</span>
                </div>
                <div className="agenda-body">
                  <a href={`#/activities/${activity.id}`} className="list-title">
                    {localize(activity.title)}
                  </a>
                  <p className="list-meta">
                    {activity.time} · {localize(activity.location) || '—'} · {localize(activity.clubName)}
                  </p>
                </div>
                <div className="agenda-status">
                  <StatusBadge status={activity.status} />
                  {activity.awaitingReport ? <Badge tone="warning">{t('status.awaiting')}</Badge> : null}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
