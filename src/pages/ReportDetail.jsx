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
  StatusBadge,
} from '../components/ui.jsx';
import { formatBytes } from '../utils.js';

function Section({ title, value }) {
  const { localize } = useI18n();
  return (
    <section className="print-section">
      <h2>{title}</h2>
      <p>{localize(value) || '—'}</p>
    </section>
  );
}

export default function ReportDetail({ id }) {
  const { t, localize, formatDate } = useI18n();
  const { data, loading, error, reload } = useApi(`/api/reports/${id}`);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);

  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data) return null;

  async function submitReport() {
    setBusy(true);
    setActionError(null);
    try {
      await apiFetch(`/api/reports/${data.id}`, { method: 'PATCH', body: { status: 'submitted' } });
      await reload();
    } catch (err) {
      setActionError(err);
    } finally {
      setBusy(false);
    }
  }

  const missing = actionError?.payload?.missing ?? [];

  return (
    <div className="page">
      <div className="page-toolbar no-print">
        <a href="#/reports" className="back-link">
          ← {t('nav.reports')}
        </a>
        <div className="page-actions">
          {data.canManage ? (
            <LinkButton href={`#/reports/${data.id}/edit`} variant="ghost" icon="edit">
              {t('common.edit')}
            </LinkButton>
          ) : null}
          <Button variant="ghost" icon="print" onClick={() => window.print()}>
            {t('rep.print')}
          </Button>
          <Button variant="ghost" icon="download" onClick={() => window.print()}>
            {t('rep.pdf')}
          </Button>
          {data.canManage && data.status === 'draft' ? (
            <Button onClick={submitReport} disabled={busy}>
              {t('rep.submit')}
            </Button>
          ) : null}
        </div>
      </div>

      {actionError ? (
        <div className="no-print">
          <ErrorBox error={actionError}>
            {missing.length ? (
              <ul className="missing-list">
                {missing.map((field) => (
                  <li key={field}>{t(`rep.field.${field}`)}</li>
                ))}
              </ul>
            ) : null}
          </ErrorBox>
        </div>
      ) : null}

      <Card bodyClassName="print-doc" className="print-doc-card">
        <div className="print-doc-head">
          <div>
            <p className="eyebrow">{t('rep.official')}</p>
            <h1>{t('rep.reportOf')}</h1>
            <p>{localize(data.activityTitle) || '—'}</p>
          </div>
          <div className="print-doc-status">
            <StatusBadge status={data.status} />
            <p className="muted small">{data.submittedAt ? formatDate(data.submittedAt, { dateStyle: 'long' }) : ''}</p>
          </div>
        </div>

        <dl className="print-meta">
          <div>
            <dt>{t('common.club')}</dt>
            <dd>{localize(data.clubName) || '—'}</dd>
          </div>
          <div>
            <dt>{t('common.category')}</dt>
            <dd>{data.category ? t(`cat.${data.category}`) : '—'}</dd>
          </div>
          <div>
            <dt>{t('common.date')}</dt>
            <dd>{data.date ? formatDate(data.date, { dateStyle: 'long' }) : '—'}</dd>
          </div>
          <div>
            <dt>{t('common.location')}</dt>
            <dd>{localize(data.location) || '—'}</dd>
          </div>
          <div>
            <dt>{t('common.participants')}</dt>
            <dd>{data.participants ?? 0}</dd>
          </div>
          <div>
            <dt>{t('common.status')}</dt>
            <dd>{t(`status.${data.status}`)}</dd>
          </div>
        </dl>

        <Section title={t('rep.objectives')} value={data.objectives} />
        <Section title={t('rep.steps')} value={data.steps} />
        <Section title={t('rep.carriedOut')} value={data.carriedOut} />
        <Section title={t('rep.results')} value={data.results} />
        <Section title={t('rep.difficulties')} value={data.difficulties} />
        <Section title={t('rep.recommendations')} value={data.recommendations} />

        {data.photos?.length ? (
          <section className="print-section">
            <h2>{t('rep.photos')}</h2>
            <div className="print-gallery">
              {data.photos.map((photo) => (
                <figure key={photo.id}>
                  <img src={photo.url} alt={localize(photo.caption) || 'photo'} loading="lazy" />
                  {localize(photo.caption) ? <figcaption>{localize(photo.caption)}</figcaption> : null}
                </figure>
              ))}
            </div>
          </section>
        ) : null}

        {data.documents?.length ? (
          <section className="print-section">
            <h2>{t('rep.documents')}</h2>
            <ul className="doc-list">
              {data.documents.map((document) => (
                <li key={document.id} className="doc-item">
                  <span aria-hidden="true">📎</span>
                  <span className="doc-name">{document.name}</span>
                  <span className="muted small">{formatBytes(document.size)}</span>
                  <a href={document.url} target="_blank" rel="noreferrer" className="no-print">
                    {t('common.view')}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="sign-row">
          <div className="sign-box">{t('rep.signCoordinator')}</div>
          <div className="sign-box">{t('rep.signDirector')}</div>
        </div>
      </Card>

      <Card className="no-print" title={t('rep.linkedActivity')}>
        <div className="notice">
          <div>
            <strong>{localize(data.activityTitle) || '—'}</strong>
            <p className="muted">
              {data.activityDate ? formatDate(data.activityDate) : '—'} · {localize(data.clubName) || '—'}
            </p>
          </div>
          <div className="page-actions">
            {data.activityStatus ? <Badge tone="info">{t(`status.${data.activityStatus}`)}</Badge> : null}
            <LinkButton href={`#/activities/${data.activityId}`} variant="ghost" size="sm">
              {t('common.view')}
            </LinkButton>
          </div>
        </div>
      </Card>
    </div>
  );
}
