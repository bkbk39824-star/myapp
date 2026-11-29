import { useState } from 'react';
import { useApi } from '../api.js';
import { useI18n } from '../i18n.js';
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

export default function Reports() {
  const { t, localize, formatDate } = useI18n();
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');

  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (search.trim()) params.set('search', search.trim());
  const { data, loading, error, reload } = useApi(`/api/reports?${params.toString()}`);

  const summary = data?.summary;

  return (
    <div className="page">
      <PageHeader
        title={t('nav.reports')}
        subtitle={t('rep.hint')}
        actions={
          <LinkButton href="#/activities?scope=awaiting" variant="ghost">
            {t('dash.awaitingReports')}
          </LinkButton>
        }
      />

      <div className="stat-grid stat-grid-4">
        <div className="stat-card">
          <span className="stat-label">{t('rep.total')}</span>
          <strong className="stat-value">{summary?.total ?? 0}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">{t('status.submitted')}</span>
          <strong className="stat-value">{summary?.submitted ?? 0}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">{t('status.draft')}</span>
          <strong className="stat-value">{summary?.drafts ?? 0}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">{t('dash.participants')}</span>
          <strong className="stat-value">{summary?.participants ?? 0}</strong>
        </div>
      </div>

      <Card bodyClassName="toolbar-card">
        <div className="toolbar">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('rep.searchPlaceholder')}
            aria-label={t('common.search')}
          />
          <Select value={status} onChange={(event) => setStatus(event.target.value)} aria-label={t('common.status')}>
            <option value="">{t('common.status')}: {t('common.all')}</option>
            <option value="draft">{t('status.draft')}</option>
            <option value="submitted">{t('status.submitted')}</option>
          </Select>
          <span className="chip">
            {t('rep.total')}: <strong>{data?.items?.length ?? 0}</strong>
          </span>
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
                    <th>{t('common.date')}</th>
                    <th>{t('common.participants')}</th>
                    <th>{t('common.status')}</th>
                    <th>{t('rep.documents')}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((report) => (
                    <tr key={report.id}>
                      <td>
                        <a href={`#/reports/${report.id}`} className="table-title">
                          {localize(report.activityTitle) || localize(report.title) || '—'}
                        </a>
                      </td>
                      <td>
                        <span className="club-chip">
                          <span className="club-dot" style={{ background: report.clubColor }} />
                          {localize(report.clubName) || '—'}
                        </span>
                      </td>
                      <td>{report.date ? formatDate(report.date) : '—'}</td>
                      <td>{report.participants ?? 0}</td>
                      <td>
                        <StatusBadge status={report.status} />
                      </td>
                      <td>
                        <div className="mini-tags">
                          <Badge tone="muted">{report.photos?.length ?? 0} 📷</Badge>
                          <Badge tone="muted">{report.documents?.length ?? 0} 📎</Badge>
                        </div>
                      </td>
                      <td className="cell-actions">
                        <a href={`#/reports/${report.id}`}>{t('common.view')}</a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        ) : (
          <Card>
            <EmptyState icon="reports" title={t('rep.empty')} hint={t('rep.emptyHint')} />
          </Card>
        )
      ) : null}
    </div>
  );
}
