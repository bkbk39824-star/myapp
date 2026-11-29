import { useState } from 'react';
import { apiFetch, useApi } from '../api.js';
import { Badge, Card, Empty, ErrorNote, Loading, ProgressBar, StatCard } from '../components/ui.jsx';

const CATEGORIES = ['علمي', 'ثقافي', 'تقني', 'فني', 'رياضي', 'اجتماعي', 'عام'];
const DAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

const CATEGORY_TONE = {
  علمي: 'teal',
  ثقافي: 'rose',
  تقني: 'violet',
  فني: 'amber',
  رياضي: 'danger',
  اجتماعي: 'excellent',
  عام: 'indigo',
};

const EMPTY_FORM = {
  name: '',
  category: 'علمي',
  supervisor: '',
  day: 1,
  time: '12:15',
  room: '',
  capacity: 30,
  description: '',
};

export default function Clubs({ onChanged }) {
  const clubs = useApi('/clubs');
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const items = clubs.data?.items ?? [];
  const summary = clubs.data?.summary;

  async function refresh() {
    await clubs.reload();
    onChanged?.();
  }

  async function toggleJoin(club) {
    setBusyId(club.id);
    try {
      await apiFetch(`/clubs/${club.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ joined: !club.joined }),
      });
      await refresh();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function remove(club) {
    setBusyId(club.id);
    try {
      await apiFetch(`/clubs/${club.id}`, { method: 'DELETE' });
      await refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      await apiFetch('/clubs', {
        method: 'POST',
        body: JSON.stringify({ ...form, capacity: Number(form.capacity) || 30, day: Number(form.day) }),
      });
      setForm(EMPTY_FORM);
      await refresh();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="stack">
      {summary && (
        <div className="stats-grid">
          <StatCard icon="🤝" label="الأندية التربوية" value={summary.total} hint="نادٍ متاح في المدرسة" tone="indigo" />
          <StatCard icon="✅" label="أنديتي" value={summary.joined} hint="عضوياتك الحالية" tone="teal" />
          <StatCard icon="👥" label="إجمالي الأعضاء" value={summary.members} hint="طالباً في جميع الأندية" tone="violet" />
          <StatCard icon="🏷️" label="التصنيفات" value={summary.categories?.length ?? 0} hint={(summary.categories ?? []).join(' · ')} tone="amber" />
        </div>
      )}

      <Card title="إنشاء نادٍ تربوي" subtitle="أضف نادياً جديداً بموعده ومشرفه ومقاعده">
        <form className="form-grid" onSubmit={handleSubmit}>
          <label className="field field-wide">
            <span>اسم النادي</span>
            <input
              type="text"
              required
              placeholder="مثال: نادي الإعلام المدرسي"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          </label>
          <label className="field">
            <span>التصنيف</span>
            <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>المشرف</span>
            <input
              type="text"
              placeholder="أ. اسم المشرف"
              value={form.supervisor}
              onChange={(event) => setForm({ ...form, supervisor: event.target.value })}
            />
          </label>
          <label className="field">
            <span>يوم اللقاء</span>
            <select value={form.day} onChange={(event) => setForm({ ...form, day: Number(event.target.value) })}>
              {DAY_NAMES.map((day, index) => (
                <option key={day} value={index}>
                  {day}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>وقت اللقاء</span>
            <input
              type="time"
              value={form.time}
              onChange={(event) => setForm({ ...form, time: event.target.value })}
            />
          </label>
          <label className="field">
            <span>المكان</span>
            <input
              type="text"
              placeholder="قاعة الأنشطة"
              value={form.room}
              onChange={(event) => setForm({ ...form, room: event.target.value })}
            />
          </label>
          <label className="field">
            <span>عدد المقاعد</span>
            <input
              type="number"
              min="1"
              value={form.capacity}
              onChange={(event) => setForm({ ...form, capacity: event.target.value })}
            />
          </label>
          <label className="field field-wide">
            <span>وصف النادي (اختياري)</span>
            <textarea
              rows={2}
              placeholder="أنشطة النادي وأهدافه"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
            />
          </label>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'جارٍ الحفظ…' : 'إنشاء النادي'}
            </button>
            {formError && <span className="form-error">{formError}</span>}
          </div>
        </form>
      </Card>

      {clubs.loading && !clubs.data && <Loading />}
      {clubs.error && !clubs.data && <ErrorNote message={clubs.error} onRetry={clubs.reload} />}

      {clubs.data && (
        <Card title="الأندية التربوية" subtitle={`${summary?.joined ?? 0} عضوية من ${summary?.total ?? 0} نادٍ`}>
          {items.length === 0 ? (
            <Empty icon="🤝" text="لا توجد أندية بعد، أنشئ نادياً جديداً" />
          ) : (
            <div className="club-grid">
              {items.map((club) => (
                <article
                  key={club.id}
                  className="club-card"
                  style={{ borderTopColor: club.color }}
                >
                  <div className="club-head">
                    <p className="club-name">{club.name}</p>
                    <Badge tone={CATEGORY_TONE[club.category] ?? 'indigo'}>{club.category}</Badge>
                  </div>
                  {club.description && <p className="club-desc">{club.description}</p>}
                  <p className="club-meta">
                    <span>👤 {club.supervisor || 'بدون مشرف'}</span>
                    <span>📅 {club.dayName || DAY_NAMES[club.day]} · {club.time}</span>
                    <span>📍 {club.room || 'المدرسة'}</span>
                  </p>
                  <div className="club-members">
                    <div className="club-members-head">
                      <span>الأعضاء</span>
                      <span>
                        {club.members} / {club.capacity}
                      </span>
                    </div>
                    <ProgressBar value={club.fillRate} tone={club.joined ? 'excellent' : 'indigo'} />
                  </div>
                  <div className="club-foot">
                    <button
                      type="button"
                      className={`btn btn-sm ${club.joined ? 'btn-ghost' : 'btn-primary'}`}
                      onClick={() => toggleJoin(club)}
                      disabled={busyId === club.id}
                    >
                      {club.joined ? '✓ عضو — مغادرة' : 'انضم إلى النادي'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => remove(club)}
                      disabled={busyId === club.id}
                    >
                      حذف
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
