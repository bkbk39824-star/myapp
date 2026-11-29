import { useEffect, useState } from 'react';
import { apiFetch, useApi } from '../api.js';
import { useI18n } from '../i18n.js';
import { navigate } from '../router.js';
import { useSession } from '../session.jsx';
import {
  Button,
  Card,
  ErrorBox,
  Field,
  Input,
  Loading,
  PageHeader,
  Select,
  Textarea,
} from '../components/ui.jsx';
import { parseValidation, todayISO } from '../utils.js';

const EMPTY = {
  title: { ar: '', fr: '' },
  description: { ar: '', fr: '' },
  objectives: { ar: '', fr: '' },
  audience: { ar: '', fr: '' },
  location: { ar: '', fr: '' },
  resources: { ar: '', fr: '' },
  coordinatorName: { ar: '', fr: '' },
  category: 'cultural',
  clubId: '',
  status: 'planned',
  date: todayISO(),
  time: '15:00',
};

const TEXT_FIELDS = ['title', 'description', 'objectives', 'audience', 'location', 'resources', 'coordinatorName'];

export default function ActivityForm({ id }) {
  const { t, lang, localize } = useI18n();
  const { meta } = useSession();
  const isEdit = Boolean(id);
  const { data, loading, error } = useApi(isEdit ? `/api/activities/${id}` : null);

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data) return;
    setForm({
      title: data.title ?? EMPTY.title,
      description: data.description ?? EMPTY.description,
      objectives: data.objectives ?? EMPTY.objectives,
      audience: data.audience ?? EMPTY.audience,
      location: data.location ?? EMPTY.location,
      resources: data.resources ?? EMPTY.resources,
      coordinatorName: data.coordinatorName ?? EMPTY.coordinatorName,
      category: data.category ?? 'cultural',
      clubId: data.clubId ?? '',
      status: data.status ?? 'planned',
      date: data.date ?? todayISO(),
      time: data.time ?? '15:00',
    });
  }, [data]);

  useEffect(() => {
    if (isEdit || form.clubId) return;
    const firstClub = meta?.clubs?.[0];
    if (firstClub) {
      setForm((prev) => ({
        ...prev,
        clubId: firstClub.id,
        coordinatorName: prev.coordinatorName?.ar || prev.coordinatorName?.fr
          ? prev.coordinatorName
          : firstClub.coordinatorName ?? EMPTY.coordinatorName,
      }));
    }
  }, [meta, isEdit, form.clubId]);

  function setContent(key, value) {
    setForm((prev) => ({ ...prev, [key]: { ...(prev[key] ?? {}), [lang]: value } }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    setSubmitError(null);
    try {
      const payload = { ...form };
      if (!payload.clubId) {
        setErrors({ clubId: 'required' });
        setSaving(false);
        return;
      }
      const saved = await apiFetch(isEdit ? `/api/activities/${id}` : '/api/activities', {
        method: isEdit ? 'PATCH' : 'POST',
        body: payload,
      });
      navigate(`/activities/${saved.id}`);
    } catch (err) {
      const fieldErrors = parseValidation(err);
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) setSubmitError(err);
    } finally {
      setSaving(false);
    }
  }

  if (isEdit && loading && !data) return <Loading />;
  if (isEdit && error) return <ErrorBox error={error} />;

  const selectedClub = (meta?.clubs ?? []).find((club) => club.id === form.clubId);

  return (
    <div className="page">
      <div className="page-toolbar">
        <a href={isEdit ? `#/activities/${id}` : '#/activities'} className="back-link">
          ← {t('common.back')}
        </a>
      </div>

      <PageHeader
        title={isEdit ? t('act.edit') : t('act.new')}
        subtitle={`${t('common.contentLang')}: ${t('common.contentLangHint')}`}
      />

      {submitError ? <ErrorBox error={submitError} /> : null}

      <form className="form-layout" onSubmit={submit} noValidate>
        <Card title={t('act.title')}>
          <div className="form-grid">
            <Field label={t('act.title')} required error={errors.title} className="span-2">
              <Input
                value={form.title[lang] ?? ''}
                onChange={(event) => setContent('title', event.target.value)}
                placeholder={lang === 'ar' ? 'معرض الكتاب والقراءة' : 'Salon du livre et de la lecture'}
              />
            </Field>

            <Field label={t('common.club')} required error={errors.clubId}>
              <Select value={form.clubId} onChange={(event) => setForm({ ...form, clubId: event.target.value })}>
                <option value="">{t('common.club')}…</option>
                {(meta?.clubs ?? []).map((club) => (
                  <option key={club.id} value={club.id}>
                    {localize(club.name)}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label={t('common.category')} required error={errors.category}>
              <Select
                value={form.category}
                onChange={(event) => setForm({ ...form, category: event.target.value })}
              >
                {(meta?.categories ?? []).map((value) => (
                  <option key={value} value={value}>
                    {t(`cat.${value}`)}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label={t('act.plannedDate')} required error={errors.date}>
              <Input
                type="date"
                value={form.date}
                onChange={(event) => setForm({ ...form, date: event.target.value })}
              />
            </Field>

            <Field label={t('common.time')} error={errors.time}>
              <Input
                type="time"
                value={form.time}
                onChange={(event) => setForm({ ...form, time: event.target.value })}
              />
            </Field>

            <Field label={t('common.location')}>
              <Input
                value={form.location[lang] ?? ''}
                onChange={(event) => setContent('location', event.target.value)}
              />
            </Field>

            <Field label={t('common.status')} error={errors.status}>
              <Select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                {(meta?.activityStatuses ?? ['planned', 'in_progress', 'completed', 'postponed', 'cancelled']).map(
                  (value) => (
                    <option key={value} value={value}>
                      {t(`status.${value}`)}
                    </option>
                  ),
                )}
              </Select>
            </Field>

            <Field label={t('act.description')} className="span-2">
              <Textarea
                rows={4}
                value={form.description[lang] ?? ''}
                onChange={(event) => setContent('description', event.target.value)}
              />
            </Field>

            <Field label={t('act.objectives')} className="span-2" hint={t('common.onePerLine')}>
              <Textarea
                rows={3}
                value={form.objectives[lang] ?? ''}
                onChange={(event) => setContent('objectives', event.target.value)}
              />
            </Field>

            <Field label={t('act.audience')}>
              <Input
                value={form.audience[lang] ?? ''}
                onChange={(event) => setContent('audience', event.target.value)}
                placeholder={lang === 'ar' ? 'تلاميذ الجذع المشترك' : 'Élèves du tronc commun'}
              />
            </Field>

            <Field label={t('common.coordinator')}>
              <Input
                value={form.coordinatorName[lang] ?? ''}
                onChange={(event) => setContent('coordinatorName', event.target.value)}
                placeholder={selectedClub ? localize(selectedClub.coordinatorName) : ''}
              />
            </Field>

            <Field label={t('act.resources')} className="span-2" hint={t('common.optional')}>
              <Textarea
                rows={3}
                value={form.resources[lang] ?? ''}
                onChange={(event) => setContent('resources', event.target.value)}
              />
            </Field>
          </div>
        </Card>

        <div className="form-actions">
          <Button type="submit" disabled={saving}>
            {saving ? t('common.saving') : t('common.save')}
          </Button>
          <Button type="button" variant="ghost" onClick={() => navigate(isEdit ? `/activities/${id}` : '/activities')}>
            {t('common.cancel')}
          </Button>
        </div>
      </form>
    </div>
  );
}
