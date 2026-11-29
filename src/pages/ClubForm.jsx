import { useEffect, useMemo, useState } from 'react';
import { apiFetch, useApi } from '../api.js';
import { useI18n } from '../i18n.js';
import { navigate } from '../router.js';
import { useSession } from '../session.jsx';
import { Button, Card, ErrorBox, Field, Input, PageHeader, Select, Textarea } from '../components/ui.jsx';
import { parseValidation, splitLines } from '../utils.js';

const EMPTY = {
  name: { ar: '', fr: '' },
  description: { ar: '', fr: '' },
  coordinatorName: { ar: '', fr: '' },
  room: { ar: '', fr: '' },
  category: 'culture',
  emoji: '📘',
  color: '#2f6df0',
  status: 'active',
  meetingDay: 'monday',
  meetingTime: '16:00',
  levels: [],
  image: '',
};

const EMOJIS = ['📘', '📖', '🎭', '🔬', '⚽', '🎨', '🌍', '💻', '🎼', '🌱', '♟️', '📷'];
const COLORS = ['#2f6df0', '#0f9d8f', '#7c5cf0', '#e59a2b', '#e04a63', '#1f9d55'];

export default function ClubForm({ id }) {
  const { t, lang } = useI18n();
  const { meta } = useSession();
  const isEdit = Boolean(id);
  const { data, loading, error } = useApi(isEdit ? `/api/clubs/${id}` : null);

  const [form, setForm] = useState(EMPTY);
  const [objectives, setObjectives] = useState({ ar: '', fr: '' });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data) return;
    setForm({
      name: data.name ?? EMPTY.name,
      description: data.description ?? EMPTY.description,
      coordinatorName: data.coordinatorName ?? EMPTY.coordinatorName,
      room: data.room ?? EMPTY.room,
      category: data.category ?? 'culture',
      emoji: data.emoji ?? '📘',
      color: data.color ?? '#2f6df0',
      status: data.status ?? 'active',
      meetingDay: data.meetingDay ?? 'monday',
      meetingTime: data.meetingTime ?? '16:00',
      levels: data.levels ?? [],
      image: data.image ?? '',
    });
    setObjectives({
      ar: (data.objectives ?? []).map((entry) => entry?.ar ?? '').filter(Boolean).join('\n'),
      fr: (data.objectives ?? []).map((entry) => entry?.fr ?? '').filter(Boolean).join('\n'),
    });
  }, [data]);

  const objectiveLines = useMemo(
    () => ({ ar: splitLines(objectives.ar), fr: splitLines(objectives.fr) }),
    [objectives],
  );

  function setContent(key, value) {
    setForm((prev) => ({ ...prev, [key]: { ...prev[key], [lang]: value } }));
  }

  function toggleLevel(level) {
    setForm((prev) => ({
      ...prev,
      levels: prev.levels.includes(level) ? prev.levels.filter((item) => item !== level) : [...prev.levels, level],
    }));
  }

  async function handleImage(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    setSaving(true);
    try {
      const uploaded = await apiFetch('/api/uploads', {
        method: 'POST',
        body: { name: file.name, mime: file.type, data: dataUrl },
      });
      setForm((prev) => ({ ...prev, image: uploaded.url }));
    } catch (err) {
      setSubmitError(err);
    } finally {
      setSaving(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setSubmitError(null);
    setErrors({});

    const count = Math.max(objectiveLines.ar.length, objectiveLines.fr.length);
    const objectivesPayload = Array.from({ length: count }, (_, index) => ({
      ar: objectiveLines.ar[index] ?? '',
      fr: objectiveLines.fr[index] ?? '',
    })).filter((entry) => entry.ar || entry.fr);

    try {
      const saved = await apiFetch(isEdit ? `/api/clubs/${id}` : '/api/clubs', {
        method: isEdit ? 'PATCH' : 'POST',
        body: { ...form, objectives: objectivesPayload },
      });
      navigate(`/clubs/${saved.id}`);
    } catch (err) {
      const fieldErrors = parseValidation(err);
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) setSubmitError(err);
    } finally {
      setSaving(false);
    }
  }

  if (isEdit && loading && !data) return <Card>{t('common.loading')}</Card>;
  if (isEdit && error) return <ErrorBox error={error} />;

  return (
    <div className="page">
      <div className="page-toolbar">
        <a href={isEdit ? `#/clubs/${id}` : '#/clubs'} className="back-link">
          ← {t('common.back')}
        </a>
      </div>

      <PageHeader title={isEdit ? t('clubs.edit') : t('clubs.new')} subtitle={t('clubs.formHint')} />

      {submitError ? <ErrorBox error={submitError} /> : null}

      <form className="form-layout" onSubmit={submit} noValidate>
        <Card title={t('clubs.identity')}>
          <div className="form-grid">
            <Field label={t('clubs.name')} required error={errors.name}>
              <Input
                value={form.name[lang]}
                onChange={(event) => setContent('name', event.target.value)}
                placeholder={lang === 'ar' ? 'نادي القراءة والمعرفة' : 'Club de lecture'}
              />
            </Field>

            <Field label={t('clubs.category')} required error={errors.category}>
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

            <Field label={t('clubs.coordinator')} className="span-2" error={errors.coordinatorName}>
              <Input
                value={form.coordinatorName[lang]}
                onChange={(event) => setContent('coordinatorName', event.target.value)}
                placeholder={lang === 'ar' ? 'الأستاذة سعاد بناني' : 'Mme Souad Bennani'}
              />
            </Field>

            <Field label={t('clubs.description')} className="span-2">
              <Textarea
                rows={4}
                value={form.description[lang]}
                onChange={(event) => setContent('description', event.target.value)}
              />
            </Field>

            <Field
              label={t('clubs.objectives')}
              hint={t('common.onePerLine')}
              className="span-2"
            >
              <Textarea
                rows={4}
                value={objectives[lang]}
                onChange={(event) => setObjectives({ ...objectives, [lang]: event.target.value })}
              />
            </Field>
          </div>
        </Card>

        <Card title={t('clubs.settings')}>
          <div className="form-grid">
            <Field label={t('clubs.levels')} className="span-2">
              <div className="check-row">
                {(meta?.levels ?? []).map((level) => (
                  <label key={level} className="check-pill">
                    <input
                      type="checkbox"
                      checked={form.levels.includes(level)}
                      onChange={() => toggleLevel(level)}
                    />
                    <span>{t(`level.${level}`)}</span>
                  </label>
                ))}
              </div>
            </Field>

            <Field label={t('clubs.meetingDay')}>
              <Select
                value={form.meetingDay}
                onChange={(event) => setForm({ ...form, meetingDay: event.target.value })}
              >
                {(meta?.meetingDays ?? []).map((day) => (
                  <option key={day} value={day}>
                    {t(`day.${day}`)}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label={t('clubs.meetingTime')}>
              <Input
                type="time"
                value={form.meetingTime}
                onChange={(event) => setForm({ ...form, meetingTime: event.target.value })}
              />
            </Field>

            <Field label={t('clubs.room')}>
              <Input value={form.room[lang]} onChange={(event) => setContent('room', event.target.value)} />
            </Field>

            <Field label={t('common.status')}>
              <Select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                <option value="active">{t('status.active')}</option>
                <option value="archived">{t('status.archived')}</option>
              </Select>
            </Field>

            <Field label={t('clubs.emoji')}>
              <div className="emoji-row">
                {EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    className={form.emoji === emoji ? 'emoji active' : 'emoji'}
                    onClick={() => setForm({ ...form, emoji })}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </Field>

            <Field label={t('clubs.color')}>
              <div className="color-row">
                {COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={color}
                    className={form.color === color ? 'color-dot active' : 'color-dot'}
                    style={{ background: color }}
                    onClick={() => setForm({ ...form, color })}
                  />
                ))}
              </div>
            </Field>

            <Field label={t('clubs.image')} className="span-2" hint={t('clubs.imageHint')}>
              <div className="upload-row">
                <input type="file" accept="image/*" onChange={handleImage} />
                {form.image ? (
                  <span className="upload-preview">
                    <img src={form.image} alt="" />
                    <button type="button" className="link-danger" onClick={() => setForm({ ...form, image: '' })}>
                      {t('common.remove')}
                    </button>
                  </span>
                ) : null}
              </div>
            </Field>
          </div>
        </Card>

        <div className="form-actions">
          <Button type="submit" disabled={saving}>
            {saving ? t('common.saving') : t('common.save')}
          </Button>
          <Button type="button" variant="ghost" onClick={() => navigate(isEdit ? `/clubs/${id}` : '/clubs')}>
            {t('common.cancel')}
          </Button>
        </div>
      </form>
    </div>
  );
}
