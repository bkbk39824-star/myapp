import { useState } from 'react';
import { apiFetch, useApi } from '../api.js';
import { useI18n } from '../i18n.js';
import { navigate } from '../router.js';
import { useSession } from '../session.jsx';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBox,
  Field,
  Input,
  LinkButton,
  Loading,
  PageHeader,
  Select,
  StatusBadge,
  TagList,
} from '../components/ui.jsx';

export default function ClubDetail({ id }) {
  const { t, localize, formatDate } = useI18n();
  const { meta } = useSession();
  const { data, loading, error, reload } = useApi(`/api/clubs/${id}`);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [member, setMember] = useState({ name: '', level: '1AC', role: 'member' });

  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data) return null;

  async function toggleArchive() {
    setBusy(true);
    setActionError(null);
    try {
      await apiFetch(`/api/clubs/${data.id}`, {
        method: 'PATCH',
        body: { status: data.status === 'active' ? 'archived' : 'active' },
      });
      await reload();
    } catch (err) {
      setActionError(err);
    } finally {
      setBusy(false);
    }
  }

  async function addMember(event) {
    event.preventDefault();
    setBusy(true);
    setActionError(null);
    try {
      await apiFetch(`/api/clubs/${data.id}/members`, { method: 'POST', body: member });
      setMember({ name: '', level: '1AC', role: 'member' });
      await reload();
    } catch (err) {
      setActionError(err);
    } finally {
      setBusy(false);
    }
  }

  async function removeMember(memberId) {
    setBusy(true);
    setActionError(null);
    try {
      await apiFetch(`/api/clubs/${data.id}/members/${memberId}`, { method: 'DELETE' });
      await reload();
    } catch (err) {
      setActionError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <div className="page-toolbar">
        <a href="#/clubs" className="back-link">
          ← {t('common.back')}
        </a>
        <div className="page-actions">
          {data.canManage ? (
            <>
              <LinkButton href={`#/clubs/${data.id}/edit`} variant="ghost" icon="edit">
                {t('common.edit')}
              </LinkButton>
              <Button variant={data.status === 'active' ? 'danger' : 'primary'} onClick={toggleArchive} disabled={busy}>
                {data.status === 'active' ? t('common.archive') : t('common.restore')}
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {actionError ? <ErrorBox error={actionError} /> : null}

      <Card className="club-hero">
        <div className="club-hero-main">
          {data.image ? (
            <img className="club-hero-img" src={data.image} alt="" />
          ) : (
            <span className="club-hero-emoji" style={{ background: `${data.color}1f`, color: data.color }}>
              {data.emoji || '📘'}
            </span>
          )}
          <div>
            <div className="hero-badges">
              <Badge tone="info">{t(`cat.${data.category}`)}</Badge>
              <StatusBadge status={data.status} />
            </div>
            <h1 className="hero-title">{localize(data.name)}</h1>
            <p className="muted">
              {t('common.coordinator')}: {localize(data.coordinatorName) || '—'}
              {data.createdAt ? ` · ${t('clubs.createdAt')}: ${formatDate(data.createdAt)}` : ''}
            </p>
            <TagList items={data.levels} emptyLabel={t('common.none')} />
          </div>
        </div>

        <div className="hero-stats">
          <div>
            <strong>{data.memberCount}</strong>
            <span>{t('clubs.members')}</span>
          </div>
          <div>
            <strong>{data.activityCount}</strong>
            <span>{t('clubs.activities')}</span>
          </div>
          <div>
            <strong>{data.completedCount}</strong>
            <span>{t('status.completed')}</span>
          </div>
          <div>
            <strong>{data.reportCount}</strong>
            <span>{t('clubs.reports')}</span>
          </div>
        </div>
      </Card>

      <div className="grid grid-2">
        <Card title={t('clubs.overview')}>
          <div className="stack">
            <div>
              <h3 className="subhead">{t('clubs.description')}</h3>
              <p className="prose">{localize(data.description) || t('common.none')}</p>
            </div>
            <div>
              <h3 className="subhead">{t('clubs.objectives')}</h3>
              {data.objectives?.length ? (
                <ul className="bullet-list">
                  {data.objectives.map((objective, index) => (
                    <li key={index}>{localize(objective)}</li>
                  ))}
                </ul>
              ) : (
                <p className="muted">{t('common.none')}</p>
              )}
            </div>
            <dl className="info-grid">
              <div>
                <dt>{t('clubs.meetingDay')}</dt>
                <dd>{data.meetingDay ? t(`day.${data.meetingDay}`) : '—'}</dd>
              </div>
              <div>
                <dt>{t('clubs.meetingTime')}</dt>
                <dd>{data.meetingTime || '—'}</dd>
              </div>
              <div>
                <dt>{t('clubs.room')}</dt>
                <dd>{localize(data.room) || '—'}</dd>
              </div>
              <div>
                <dt>{t('clubs.levels')}</dt>
                <dd>{data.levels?.length ? data.levels.join(', ') : '—'}</dd>
              </div>
            </dl>
          </div>
        </Card>

        <Card title={t('clubs.memberList')} subtitle={`${data.memberCount} ${t('clubs.members')}`}>
          {data.members?.length ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('clubs.memberName')}</th>
                    <th>{t('clubs.memberLevel')}</th>
                    <th>{t('clubs.memberRole')}</th>
                    {data.canManage ? <th aria-label={t('common.actions')} /> : null}
                  </tr>
                </thead>
                <tbody>
                  {data.members.map((entry) => (
                    <tr key={entry.id}>
                      <td>{localize(entry.name)}</td>
                      <td>{entry.level}</td>
                      <td>
                        <Badge tone={entry.role === 'president' ? 'info' : 'muted'}>{t(`role.${entry.role}`)}</Badge>
                      </td>
                      {data.canManage ? (
                        <td className="cell-actions">
                          <button
                            type="button"
                            className="link-danger"
                            onClick={() => removeMember(entry.id)}
                            disabled={busy}
                          >
                            {t('common.remove')}
                          </button>
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon="users" title={t('clubs.noMembers')} />
          )}

          {data.canManage ? (
            <form className="inline-form" onSubmit={addMember}>
              <Field label={t('clubs.memberName')} required>
                <Input
                  value={member.name}
                  onChange={(event) => setMember({ ...member, name: event.target.value })}
                  required
                />
              </Field>
              <Field label={t('clubs.memberLevel')}>
                <Select value={member.level} onChange={(event) => setMember({ ...member, level: event.target.value })}>
                  {(meta?.levels ?? []).map((level) => (
                    <option key={level} value={level}>
                      {t(`level.${level}`)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t('clubs.memberRole')}>
                <Select value={member.role} onChange={(event) => setMember({ ...member, role: event.target.value })}>
                  {['member', 'president', 'secretary', 'treasurer'].map((role) => (
                    <option key={role} value={role}>
                      {t(`role.${role}`)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Button type="submit" icon="plus" disabled={busy}>
                {t('clubs.addMember')}
              </Button>
            </form>
          ) : null}
        </Card>
      </div>

      <Card
        title={t('clubs.clubActivities')}
        subtitle={`${data.activityCount} ${t('clubs.activities')}`}
        actions={
          <LinkButton href={`#/activities/new?clubId=${data.id}`} variant="ghost" size="sm" icon="plus">
            {t('act.new')}
          </LinkButton>
        }
      >
        {data.activities?.length ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('act.title')}</th>
                  <th>{t('common.date')}</th>
                  <th>{t('common.location')}</th>
                  <th>{t('common.status')}</th>
                  <th>{t('act.report')}</th>
                </tr>
              </thead>
              <tbody>
                {data.activities.map((activity) => (
                  <tr key={activity.id}>
                    <td>
                      <a href={`#/activities/${activity.id}`}>{localize(activity.title)}</a>
                    </td>
                    <td>{formatDate(activity.date)}</td>
                    <td>{localize(activity.location)}</td>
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
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon="activities" title={t('act.empty')} hint={t('act.emptyHint')} />
        )}
      </Card>

      <Card title={t('clubs.clubReports')} subtitle={`${data.reports?.length ?? 0}`}>
        {data.reports?.length ? (
          <ul className="list">
            {data.reports.map((report) => (
              <li key={report.id} className="list-item">
                <div className="list-main">
                  <a href={`#/reports/${report.id}`} className="list-title">
                    {localize(report.activityTitle)}
                  </a>
                  <p className="list-meta">
                    {formatDate(report.date)} · {report.participants} {t('common.participants')}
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

      <div className="page-toolbar">
        <Button
          variant="ghost"
          onClick={() => {
            navigate('/clubs');
          }}
        >
          {t('common.back')}
        </Button>
      </div>
    </div>
  );
}
