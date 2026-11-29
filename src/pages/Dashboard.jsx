import { useApi } from '../api.js';
import { useI18n } from '../i18n.js';
import { BarChart, DonutChart, HBars } from '../components/charts.jsx';
import {
  Badge,
  Card,
  EmptyState,
  ErrorBox,
  Icon,
  LinkButton,
  Loading,
  PageHeader,
  Progress,
  StatCard,
  StatusBadge,
} from '../components/ui.jsx';

const STATUS_TONE = {
  planned: 'indigo',
  in_progress: 'violet',
  completed: 'green',
  postponed: 'amber',
  cancelled: 'rose',
};

export default function Dashboard() {
  const { t, localize, formatDate, formatMonth } = useI18n();
  const { data, loading, error, reload } = useApi('/api/dashboard');

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorBox error={error} onRetry={reload} />;
  if (!data) return null;

  const { stats, monthly, statusBreakdown, categoryBreakdown, clubStats, awaiting, upcoming, recentReports } = data;

  const monthlyData = monthly.map((entry) => ({
    key: entry.month,
    label: formatMonth(entry.month, { month: 'short' }),
    value: entry.total,
    secondary: entry.completed,
  }));

  const statusSlices = (statusBreakdown ?? []).map((entry) => ({
    key: entry.status,
    label: t(`status.${entry.status}`),
    value: entry.count,
    tone: STATUS_TONE[entry.status] ?? 'indigo',
  }));

  const categoryData = (categoryBreakdown ?? []).map((entry) => ({
    key: entry.category,
    label: t(`cat.${entry.category}`),
    value: entry.count,
  }));

  return (
    <div className="page">
      <PageHeader
        eyebrow={`${t('app.schoolYear')} ${data.year}`}
        title={t('dash.title')}
        subtitle={t('dash.subtitle')}
        actions={
          <>
            <LinkButton href="#/activities/new" icon="plus">
              {t('act.new')}
            </LinkButton>
            <LinkButton href="#/reports" variant="ghost" icon="reports">
              {t('nav.reports')}
            </LinkButton>
          </>
        }
      />

      <div className="kpi-grid">
        <StatCard
          label={t('dash.activeClubs')}
          value={stats.activeClubs}
          icon="clubs"
          tone="indigo"
          hint={`${stats.members} ${t('dash.members')}`}
        />
        <StatCard
          label={t('dash.plannedActivities')}
          value={stats.planned}
          icon="program"
          tone="violet"
          hint={`${stats.totalActivities} ${t('dash.total')}`}
        />
        <StatCard
          label={t('dash.completedActivities')}
          value={stats.completed}
          icon="check"
          tone="green"
          hint={`${stats.inProgress} ${t('status.in_progress')}`}
        />
        <StatCard
          label={t('dash.upcoming')}
          value={stats.upcoming}
          icon="calendar"
          tone="teal"
          hint={t('act.scope.upcoming')}
        />
        <StatCard
          label={t('dash.awaitingReports')}
          value={stats.awaitingReports}
          icon="reports"
          tone="amber"
          hint={t('rep.awaitingHint')}
        />
        <StatCard
          label={t('dash.participants')}
          value={stats.participants}
          icon="users"
          tone="slate"
          hint={`${stats.reportsSubmitted} ${t('rep.submitted')}`}
        />
      </div>

      <div className="grid grid-2-1">
        <Card title={t('dash.monthlyStats')} subtitle={t('dash.completedVsPlanned')}>
          <BarChart data={monthlyData} />
        </Card>

        <Card title={t('dash.statusBreakdown')} subtitle={t('dash.annualStats')}>
          <DonutChart
            slices={statusSlices}
            centerLabel={t('dash.total')}
            centerValue={stats.totalActivities}
          />
        </Card>
      </div>

      <div className="grid grid-2">
        <Card title={t('dash.byCategory')} subtitle={t('dash.annualStats')}>
          {categoryData.length ? (
            <HBars data={categoryData} tone="teal" />
          ) : (
            <EmptyState icon="activities" title={t('common.empty')} />
          )}
        </Card>

        <Card title={t('dash.reportRate')} subtitle={`${stats.reportsSubmitted} / ${stats.completed}`}>
          <div className="report-rate">
            <p className="report-rate-value">{stats.reportRate}%</p>
            <Progress value={stats.reportRate} tone="green" label={t('dash.completion')} />
            <div className="rate-split">
              <div>
                <span>{t('status.draft')}</span>
                <strong>{stats.reportsDraft}</strong>
              </div>
              <div>
                <span>{t('status.submitted')}</span>
                <strong>{stats.reportsSubmitted}</strong>
              </div>
              <div>
                <span>{t('dash.awaitingReports')}</span>
                <strong>{stats.awaitingReports}</strong>
              </div>
            </div>
            <LinkButton href="#/reports" variant="ghost" size="sm" icon="arrow">
              {t('dash.viewAll')}
            </LinkButton>
          </div>
        </Card>
      </div>

      <div className="grid grid-2">
        <Card
          title={t('dash.awaitingList')}
          subtitle={t('rep.awaitingHint')}
          actions={
            <LinkButton href="#/reports" variant="ghost" size="sm">
              {t('dash.viewAll')}
            </LinkButton>
          }
        >
          {awaiting.length ? (
            <ul className="list">
              {awaiting.slice(0, 5).map((activity) => (
                <li key={activity.id} className="list-item">
                  <span className="list-dot" style={{ background: activity.clubColor }} />
                  <div className="list-main">
                    <a href={`#/activities/${activity.id}`} className="list-title">
                      {localize(activity.title)}
                    </a>
                    <p className="list-meta">
                      {localize(activity.clubName)} · {formatDate(activity.date)}
                    </p>
                  </div>
                  <LinkButton
                    href={activity.reportId ? `#/reports/${activity.reportId}/edit` : `#/reports/new/${activity.id}`}
                    size="sm"
                    variant="ghost"
                  >
                    {activity.reportId ? t('common.edit') : t('dash.writeReport')}
                  </LinkButton>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon="check" title={t('dash.noAwaiting')} />
          )}
        </Card>

        <Card
          title={t('dash.upcomingActivities')}
          subtitle={t('act.timeline')}
          actions={
            <LinkButton href="#/activities" variant="ghost" size="sm">
              {t('dash.viewAll')}
            </LinkButton>
          }
        >
          {upcoming.length ? (
            <ul className="list">
              {upcoming.map((activity) => (
                <li key={activity.id} className="list-item">
                  <span className="date-chip">
                    <strong>{String(activity.date).slice(8, 10)}</strong>
                    <small>{formatMonth(String(activity.date).slice(0, 7), { month: 'short' })}</small>
                  </span>
                  <div className="list-main">
                    <a href={`#/activities/${activity.id}`} className="list-title">
                      {localize(activity.title)}
                    </a>
                    <p className="list-meta">
                      {activity.time} · {localize(activity.location)} · {localize(activity.clubName)}
                    </p>
                  </div>
                  <StatusBadge status={activity.status} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon="calendar" title={t('dash.noUpcoming')} />
          )}
        </Card>
      </div>

      <div className="grid grid-2">
        <Card title={t('dash.recentReports')} subtitle={t('rep.allReports')}>
          {recentReports.length ? (
            <ul className="list">
              {recentReports.map((report) => (
                <li key={report.id} className="list-item">
                  <span className="list-icon">
                    <Icon name="document" size={17} />
                  </span>
                  <div className="list-main">
                    <a href={`#/reports/${report.id}`} className="list-title">
                      {localize(report.activityTitle)}
                    </a>
                    <p className="list-meta">
                      {localize(report.clubName)} · {formatDate(report.date)} · {report.participants}{' '}
                      {t('common.participants')}
                    </p>
                  </div>
                  <StatusBadge status={report.status} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon="reports" title={t('dash.noReports')} />
          )}
        </Card>

        <Card title={t('dash.byClub')} subtitle={t('clubs.activities')}>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('common.club')}</th>
                  <th>{t('clubs.members')}</th>
                  <th>{t('clubs.activities')}</th>
                  <th>{t('status.completed')}</th>
                  <th>{t('clubs.reports')}</th>
                </tr>
              </thead>
              <tbody>
                {clubStats.map((club) => (
                  <tr key={club.id}>
                    <td>
                      <a href={`#/clubs/${club.id}`} className="club-name-cell">
                        <span className="club-dot" style={{ background: club.color }} />
                        {localize(club.name)}
                        {club.status === 'archived' ? <Badge tone="muted">{t('status.archived')}</Badge> : null}
                      </a>
                    </td>
                    <td>{club.members}</td>
                    <td>{club.activities}</td>
                    <td>{club.completed}</td>
                    <td>{club.reports}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
