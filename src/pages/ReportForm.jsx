import { useEffect, useMemo, useState } from 'react';
import { apiFetch, useApi } from '../api.js';
import { useI18n } from '../i18n.js';
import { navigate } from '../router.js';
import {
  Button,
  Card,
  ContentLangTabs,
  ErrorBox,
  Field,
  Input,
  Loading,
  LocalizedField,
  PageHeader,
} from '../components/ui.jsx';
import { fileToBase64, formatBytes, parseValidation, todayISO } from '../utils.js';

const EMPTY = {
  date: todayISO(),
  location: { ar: '', fr: '' },
  participants: '',
  objectives: { ar: '', fr: '' },
  steps: { ar: '', fr: '' },
  carriedOut: { ar: '', fr: '' },
  results: { ar: '', fr: '' },
  difficulties: { ar: '', fr: '' },
  recommendations: { ar: '', fr: '' },
};

const TEXT_FIELDS = ['location', 'objectives', 'steps', 'carriedOut', 'results', 'difficulties', 'recommendations'];

export default function ReportForm({ id, activityId }) {
  const { t, lang, localize } = useI18n();
  const isEdit = Boolean(id);
  const report = useApi(isEdit ? `/api/reports/${id}` : null);
  const linkedActivityId = isEdit ? report.data?.activityId : activityId;
  const activity = useApi(linkedActivityId ? `/api/activities/${linkedActivityId}` : null);

  const [form, setForm] = useState(EMPTY);
  const [photos, setPhotos] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [contentLang, setContentLang] = useState(lang);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [saving, setSaving] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);

  useEffect(() => {
    const source = report.data;
    if (!source) return;
    setForm({
      date: source.date ?? todayISO(),
      location: source.location ?? EMPTY.location,
      participants: source.participants ? String(source.participants) : '',
      objectives: source.objectives ?? EMPTY.objectives,
      steps: source.steps ?? EMPTY.steps,
      carriedOut: source.carriedOut ?? EMPTY.carriedOut,
      results: source.results ?? EMPTY.results,
      difficulties: source.difficulties ?? EMPTY.difficulties,
      recommendations: source.recommendations ?? EMPTY.recommendations,
    });
    setPhotos(Array.isArray(source.photos) ? source.photos : []);
    setDocuments(Array.isArray(source.documents) ? source.documents : []);
  }, [report.data]);

  const activityInfo = activity.data;
  const loading = (isEdit && report.loading && !report.data) || (activity.loading && !activity.data);
  const loadError = report.error ?? activity.error;

  const heading = isEdit ? t('rep.edit') : t('rep.new');

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  function updateText(field, value) {
    setForm((prev) => ({ ...prev, [field]: { ...prev[field], [contentLang]: value } }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  async function uploadFiles(fileList, kind) {
    const files = Array.from(fileList ?? []);
    if (files.length === 0) return;
    setUploading(true);
    setUploadError(null);
    try {
      for (const file of files) {
        const data = await fileToBase64(file);
        const uploaded = await apiFetch('/api/uploads', {
          method: 'POST',
          body: { name: file.name, mime: file.type || 'application/octet-stream', data },
        });
        if (kind === 'photo') {
          setPhotos((prev) => [
            ...prev,
            { id: uploaded.id ?? uploaded.url, url: uploaded.url, caption: { ar: '', fr: '' } },
          ]);
        } else {
          setDocuments((prev) => [
            ...prev,
            { id: uploaded.id ?? uploaded.url, url: uploaded.url, name: uploaded.name ?? file.name, size: uploaded.size ?? file.size },
          ]);
        }
      }
    } catch (err) {
      setUploadError(err);
    } finally {
      setUploading(false);
    }
  }

  async function save(status) {
    setSaving(status);
    setSubmitError(null);
    setErrors({});
    const payload = {
      ...form,
      participants: Number(form.participants || 0),
      photos,
      documents,
      status,
    };
    try {
      if (isEdit) {
        await apiFetch(`/api/reports/${id}`, { method: 'PATCH', body: payload });
        navigate(`/reports/${id}`);
      } else {
        const created = await apiFetch('/api/reports', {
          method: 'POST',
          body: { ...payload, activityId: linkedActivityId },
        });
        navigate(`/reports/${created.id}`);
      }
    } catch (err) {
      const fieldErrors = parseValidation(err);
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors);
      setSubmitError(err);
    } finally {
      setSaving(null);
    }
  }

  const photoCount = useMemo(() => photos.length, [photos]);

  if (loading) return <Loading />;
  if (loadError) return <ErrorBox error={loadError} onRetry={() => { report.reload(); activity.reload(); }} />;
  if (!linkedActivityId || !activityInfo) {
    return (
      <div className="page">
        <PageHeader title={t('rep.new')} subtitle={t('rep.subtitle')} />
        <Card>
          <p className="muted">{t('rep.noEligibleActivity')}</p>
          <Button onClick={() => navigate('/activities?scope=awaiting')} variant="ghost">
            {t('act.awaitingReport')}
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow={t('rep.title')}
        title={heading}
        subtitle={`${t('rep.forActivity')}: ${localize(activityInfo.title)}`}
        actions={
          <a href={`#/activities/${activityInfo.id}`} className="back-link">
            ← {t('common.back')}
          </a>
        }
      />

      {submitError ? (
        <ErrorBox error={submitError}>
          {submitError.code === 'report_incomplete' && submitError.payload?.missing?.length ? (
            <ul className="missing-list">
              {submitError.payload.missing.map((field) => (
                <li key={field}>{t(`rep.field.${field}`)}</li>
              ))}
            </ul>
          ) : null}
        </ErrorBox>
      ) : null}
      {uploadError ? <ErrorBox error={uploadError} /> : null}

      <div className="form-layout">
        <div className="form-main">
          <Card title={t('rep.activityInfo')} subtitle={t('rep.draftHint')}>
            <div className="notice">
              <div>
                <strong>{localize(activityInfo.title) || '—'}</strong>
                <p className="muted">
                  {localize(activityInfo.clubName) || '—'} · {t(`cat.${activityInfo.category}`)} ·{' '}
                  {localize(activityInfo.location) || '—'}
                </p>
              </div>
            </div>
            <div className="grid-2">
              <Field label={t('common.date')} required error={errors.date && t('common.required')} htmlFor="rep-date">
                <Input id="rep-date" type="date" value={form.date} onChange={(event) => update('date', event.target.value)} />
              </Field>
              <Field
                label={t('common.participants')}
                required
                error={errors.participants && t('common.required')}
                htmlFor="rep-participants"
              >
                <Input
                  id="rep-participants"
                  type="number"
                  min="0"
                  value={form.participants}
                  onChange={(event) => update('participants', event.target.value)}
                />
              </Field>
            </div>
          </Card>

          <Card
            title={t('rep.summary')}
            actions={<ContentLangTabs value={contentLang} onChange={setContentLang} />}
          >
            <LocalizedField
              label={t('common.location')}
              value={form.location}
              onChange={(value) => update('location', value)}
              lang={contentLang}
            />
            <LocalizedField
              label={t('rep.objectives')}
              value={form.objectives}
              onChange={(value) => updateText('objectives', value)}
              lang={contentLang}
              multiline
              rows={4}
              required
              error={errors.objectives && t('common.required')}
            />
            <LocalizedField
              label={t('rep.steps')}
              value={form.steps}
              onChange={(value) => updateText('steps', value)}
              lang={contentLang}
              multiline
              rows={5}
              required
              hint={t('common.onePerLine')}
              error={errors.steps && t('common.required')}
            />
            <LocalizedField
              label={t('rep.carriedOut')}
              value={form.carriedOut}
              onChange={(value) => updateText('carriedOut', value)}
              lang={contentLang}
              multiline
              rows={4}
              required
              error={errors.carriedOut && t('common.required')}
            />
            <LocalizedField
              label={t('rep.results')}
              value={form.results}
              onChange={(value) => updateText('results', value)}
              lang={contentLang}
              multiline
              rows={4}
              required
              error={errors.results && t('common.required')}
            />
            <LocalizedField
              label={t('rep.difficulties')}
              value={form.difficulties}
              onChange={(value) => updateText('difficulties', value)}
              lang={contentLang}
              multiline
              rows={3}
            />
            <LocalizedField
              label={t('rep.recommendations')}
              value={form.recommendations}
              onChange={(value) => updateText('recommendations', value)}
              lang={contentLang}
              multiline
              rows={3}
            />
          </Card>

          <Card title={t('rep.photos')} subtitle={t('rep.uploading')}>
            <label className="upload-box">
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(event) => {
                  uploadFiles(event.target.files, 'photo');
                  event.target.value = '';
                }}
                disabled={uploading}
              />
              <span className="upload-icon" aria-hidden="true">🖼️</span>
              <span>{uploading ? t('common.saving') : t('rep.addPhoto')}</span>
            </label>
            {photos.length === 0 ? (
              <p className="muted">{t('rep.noPhotos')}</p>
            ) : (
              <div className="photo-grid">
                {photos.map((photo, index) => (
                  <figure key={photo.id} className="photo-item">
                    <img src={photo.url} alt={localize(photo.caption) || 'photo'} loading="lazy" />
                    <Input
                      value={photo.caption?.[contentLang] ?? ''}
                      placeholder={t('rep.caption')}
                      onChange={(event) => {
                        const value = event.target.value;
                        setPhotos((prev) =>
                          prev.map((entry, entryIndex) =>
                            entryIndex === index
                              ? { ...entry, caption: { ...entry.caption, [contentLang]: value } }
                              : entry,
                          ),
                        );
                      }}
                    />
                    <button
                      type="button"
                      className="link-danger"
                      onClick={() => setPhotos((prev) => prev.filter((_, entryIndex) => entryIndex !== index))}
                    >
                      {t('common.remove')}
                    </button>
                  </figure>
                ))}
              </div>
            )}
            <p className="muted small">{photoCount} / {t('rep.photos')}</p>
          </Card>

          <Card title={t('rep.documents')}>
            <label className="upload-box">
              <input
                type="file"
                multiple
                onChange={(event) => {
                  uploadFiles(event.target.files, 'document');
                  event.target.value = '';
                }}
                disabled={uploading}
              />
              <span className="upload-icon" aria-hidden="true">📎</span>
              <span>{uploading ? t('common.saving') : t('rep.addDocument')}</span>
            </label>
            {documents.length === 0 ? (
              <p className="muted">{t('rep.noDocuments')}</p>
            ) : (
              <ul className="doc-list">
                {documents.map((document, index) => (
                  <li key={document.id} className="doc-item">
                    <span aria-hidden="true">📄</span>
                    <span className="doc-name">{document.name}</span>
                    <span className="muted small">{formatBytes(document.size)}</span>
                    <button
                      type="button"
                      className="link-danger"
                      onClick={() => setDocuments((prev) => prev.filter((_, entryIndex) => entryIndex !== index))}
                    >
                      {t('common.remove')}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <aside className="form-side">
          <Card title={t('common.actions')}>
            <div className="side-actions">
              <Button onClick={() => save('submitted')} disabled={Boolean(saving)}>
                {saving === 'submitted' ? t('common.saving') : t('common.submit')}
              </Button>
              <Button variant="ghost" onClick={() => save('draft')} disabled={Boolean(saving)}>
                {saving === 'draft' ? t('common.saving') : t('common.saveDraft')}
              </Button>
              <Button variant="ghost" onClick={() => navigate(`/activities/${linkedActivityId}`)} disabled={Boolean(saving)}>
                {t('common.cancel')}
              </Button>
            </div>
            <p className="muted small">{t('rep.submitConfirm')}</p>
          </Card>
          <Card title={t('rep.activityInfo')}>
            <dl className="mini-meta">
              <div>
                <dt>{t('common.club')}</dt>
                <dd>{localize(activityInfo.clubName) || '—'}</dd>
              </div>
              <div>
                <dt>{t('common.date')}</dt>
                <dd>{activityInfo.date ?? '—'}</dd>
              </div>
              <div>
                <dt>{t('common.time')}</dt>
                <dd>{activityInfo.time ?? '—'}</dd>
              </div>
              <div>
                <dt>{t('common.location')}</dt>
                <dd>{localize(activityInfo.location) || '—'}</dd>
              </div>
            </dl>
          </Card>
        </aside>
      </div>
    </div>
  );
}
