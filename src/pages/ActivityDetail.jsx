import { useState } from 'react';
import { apiFetch, useApi } from '../api.js';
import { useI18n } from '../i18n.js';
import { navigate } from '../router.js';
import {
  Badge,
  Button,
  Card,
  ErrorBox,
  LinkButton,
  Loading,
  PageHeader,
  Select,
  StatusBadge,
} from '../components/ui.jsx';
import { contentOf } from '../utils.js';

function Block({ label, value }) {
  const { localize } = useI18n();
  const text = Array.isArray(value) ? value.map((entry) => localize(entry)).join(' • ') : localize(value);
  return (
    <div className="detail-block">
      <h3 className="subhead">{label}</h3>
      <p className="prose">{text || '—'}</p>
    </div>
  );
}

export default function ActivityDetail({ id }) {
  const { t, localize, formatDate } = useI18n();
  const { data, loading, error, reload } = useApi(`/api/activities/${id}`);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);

  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data) return null;

  async function changeStatus(status) {
    setBusy(true);
    setActionError(null);
    try {
      await apiFetch(`/api/activities/${data.id}`, { method: 'PATCH', body: { status } });
      await reload();
    } catch (err) {
      setActionError(err);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(t('act.deleteConfirm'))) return;
    setBusy(true);
    setActionError(null);
    try {
      await apiFetch(`/api/activities/${data.id}`, { method: 'DELETE' });
      navigate('/activities');
    } catch (err) {
      setActionError(err);
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <div className="page-toolbar">
        <a href="#/activities" className="back-link">
          ← {t('common.back')}
        </a>
        <div className="page-actions">
          {data.canManage ? (
            <>
              <LinkButton href={`#/activities/${data.id}/edit`} variant="ghost" icon="edit">
                {t('common.edit')}
              </LinkButton>
              <Select
                value={data.status}
                onChange={(event) => changeStatus(event.target.value)}
                disabled={busy}
                aria-label={t('act.changeStatus')}
              >
                {['planned', 'in_progress', 'completed', 'postponed', 'cancelled'].map((status) => (
                  <option key={status} value={status}>
                    {t(`status.${status}`)}
                  </option>
                ))}
              </Select>
              <Button variant="danger" onClick={remove} disabled={busy}>
                {t('common.delete')}
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {actionError ? <ErrorBox error={actionError} /> : null}

      <Card className="activity-hero">
        <div className="activity-hero-main">
          <div className="hero-badges">
            <StatusBadge status={data.status} />
            <Badge tone="info">{t(`cat.${data.category}`)}</Badge>
            {data.awaitingReport ? <Badge tone="warning">{t('status.awaiting')}</Badge> : null}
          </div>
          <h1 className="hero-title">{localize(data.title)}</h1>
          <p className="muted">
            {formatDate(data.date, { dateStyle: 'full' })} · {data.time} · {localize(data.location) || '—'}
          </p>
          <div className="hero-tags">
            <a href={`#/clubs/${data.clubId}`} className="club-chip">
              <span className="club-dot" style={{ background: data.clubColor }} />
              {localize(data.clubName) || '—'}
            </a>
            <span className="muted">
              {t('common.coordinator')}: {localize(data.coordinatorName) || '—'}
            </span>
            <span className="muted">
              {t('common.year')}: {data.year}
            </span>
          </div>
        </div>

        <div className="hero-actions">
          {data.report ? (
            <LinkButton href={`#/reports/${data.report.id}`} icon="reports">
              {t('act.viewReport')}
            </LinkButton>
          ) : data.awaitingReport ? (
            <LinkButton href={`#/reports/new/${data.id}`} icon="plus">
              {t('act.createReport')}
            </LinkButton>
          ) : data.canManage ? (
            <Button variant="ghost" onClick={() => changeStatus('completed')} disabled={busy}>
              {t('act.markCompleted')}
            </Button>
          ) : null}
        </div>
      </Card>

      <div className="grid grid-2">
        <Card title={t('common.details')}>
          <div className="stack">
            <Block label={t('act.description')} value={data.description} />
            <Block label={t('act.objectives')} value={data.objectives} />
          </div>
        </Card>

        <Card title={t('act.activityInfo')}>
          <dl className="info-grid">
            <div>
              <dt>{t('act.plannedDate')}</dt>
              <dd>{formatDate(data.date)}</dd>
            </div>
            <div>
              <dt>{t('common.time')}</dt>
              <dd>{data.time}</dd>
            </div>
            <div>
              <dt>{t('common.location')}</dt>
              <dd>{localize(data.location) || '—'}</dd>
            </div>
            <div>
              <dt>{t('act.audience')}</dt>
              <dd>{localize(data.audience) || '—'}</dd>
            </div>
            <div className="span-2">
              <dt>{t('act.resources')}</dt>
              <dd>{localize(data.resources) || '—'}</dd>
            </div>
          </dl>
        </Card>
      </div>

      {data.awaitingReport ? (
        <Card className="notice-card">
          <div className="notice">
            <div>
              <strong>{t('status.awaiting')}</strong>
              <p className="muted">{t('rep.awaitingHint')}</p>
            </div>
            <LinkButton href={`#/reports/new/${data.id}`} size="sm" icon="plus">
              {t('dash.writeReport')}
            </LinkButton>
          </div>
        </Card>
      ) : null}

      {data.report ? (
        <Card
          title={t('rep.reportOf')}
          subtitle={`${t('common.status')}: ${t(`status.${data.report.status}`)}`}
          actions={
            <LinkButton href={`#/reports/${data.report.id}`} variant="ghost" size="sm">
              {t('common.view')}
            </LinkButton>
          }
        >
          <p className="prose">{localize(data.report.results) || '—'}</p>
          <p className="list-meta">
            {t('common.participants')}: {data.report.participants} · {t('rep.submittedAt')}:{' '}
            {data.report.submittedAt ? formatDate(data.report.submittedAt) : t('common.none')}
          </p>
        </Card>
      ) : null}

      <p className="muted small">
        {t('common.contentLangHint')}
        {contentOf(data.title) ? '' : ''}
      </p>
    </div>
  );
}
