import { useState } from 'react';
import { apiFetch, useApi } from '../api.js';
import { Badge, Card, Empty, ErrorNote, Loading, StatCard } from '../components/ui.jsx';
import { dayNameOf, formatDate, todayISO } from '../utils.js';

const CATEGORIES = ['نشاط', 'علمي', 'ثقافي', 'رياضي', 'اجتماعي', 'فني', 'تقني', 'مسابقة', 'رحلة'];

const EMPTY_FORM = {
  title: '',
  clubId: '',
  category: 'نشاط',
  date: todayISO(),
  time: '09:00',
  place: '',
  audience: 'جميع الطلاب',
  description: '',
};

export default function Activities({ onChanged }) {
  const activities = useApi('/activities');
  const clubs = useApi('/clubs');
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const items = activities.data?.items ?? [];
  const summary = activities.data?.summary;
  const today = todayISO();
  const upcoming = items.filter((item) => item.date >= today);
  const past = items.filter((item) => item.date < today);

  async function refresh() {
    await activities.reload();
    onChanged?.();
  }

  async function toggleRegister(activity) {
    setBusyId(activity.id);
    try {
      await apiFetch(`/activities/${activity.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ registered: !activity.registered }),
      });
      await refresh();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function remove(activity) {
    setBusyId(activity.id);
    try {
      await apiFetch(`/activities/${activity.id}`, { method: 'DELETE' });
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
      await apiFetch('/activities', { method: 'POST', body: JSON.stringify(form) });
      setForm({ ...EMPTY_FORM, date: todayISO() });
      await refresh();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function renderList(list, emptyText) {
    if (list.length === 0) return <Empty icon="🎭" text={emptyText} />;
    return (
      <ul className="activity-list">
        {list.map((activity) => {
          const parts = formatDate(activity.date).split(' ');
          return (
            <li
              key={activity.id}
              className="activity-item"
              style={{ borderInlineStartColor: activity.color }}
            >
              <div className="activity-date">
                <span className="activity-day">{parts[0]}</span>
                <span className="activity-month">{parts[1]}</span>
              </div>
              <div className="activity-body">
                <div className="activity-head">
                  <p className="activity-title">{activity.title}</p>
                  <Badge tone="indigo">{activity.category}</Badge>
                  {activity.registered && <Badge tone="excellent">مسجّل</Badge>}
                </div>
                {activity.description && <p className="club-desc">{activity.description}</p>}
                <p className="activity-meta">
                  <span>🎪 {activity.clubName}</span>
                  <span>📅 {dayNameOf(activity.date)} · {activity.time}</span>
                  <span>📍 {activity.place || 'المدرسة'}</span>
                  <span>👥 {activity.audience}</span>
                </p>
              </div>
              <div className="activity-actions">
                <button
                  type="button"
                  className={`btn btn-sm ${activity.registered ? 'btn-ghost' : 'btn-primary'}`}
                  onClick={() => toggleRegister(activity)}
                  disabled={busyId === activity.id}
                >
                  {activity.registered ? 'إلغاء التسجيل' : 'تسجيل المشاركة'}
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => remove(activity)}
                  disabled={busyId === activity.id}
                >
                  حذف
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="stack">
      {summary && (
        <div className="stats-grid">
          <StatCard icon="🎭" label="أنشطة البرنامج" value={summary.total} hint="نشاطاً موازياً" tone="violet" />
          <StatCard icon="✅" label="مشاركاتي" value={summary.registered} hint="أنشطة مسجّلة باسمك" tone="teal" />
          <StatCard icon="📅" label="قادمة" value={summary.upcoming} hint="نشاطاً لم ينتهِ بعد" tone="amber" />
          <StatCard icon="🤝" label="أندية مشاركة" value={summary.clubs} hint="نادٍ ينظّم الأنشطة" tone="indigo" />
        </div>
      )}

      <Card title="إضافة نشاط موازٍ" subtitle="نشاط أو مسابقة أو رحلة ضمن البرنامج">
        <form className="form-grid" onSubmit={handleSubmit}>
          <label className="field field-wide">
            <span>عنوان النشاط</span>
            <input
              type="text"
              required
              placeholder="مثال: مسابقة الإلقاء الشعري"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
            />
          </label>
          <label className="field">
            <span>النادي المنظّم</span>
            <select value={form.clubId} onChange={(event) => setForm({ ...form, clubId: event.target.value })}>
              <option value="">نشاط مدرسي عام</option>
              {(clubs.data?.items ?? []).map((club) => (
                <option key={club.id} value={club.id}>
                  {club.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>النوع</span>
            <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>التاريخ</span>
            <input
              type="date"
              required
              value={form.date}
              onChange={(event) => setForm({ ...form, date: event.target.value })}
            />
          </label>
          <label className="field">
            <span>الوقت</span>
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
              value={form.place}
              onChange={(event) => setForm({ ...form, place: event.target.value })}
            />
          </label>
          <label className="field">
            <span>الفئة المستهدفة</span>
            <input
              type="text"
              placeholder="جميع الطلاب"
              value={form.audience}
              onChange={(event) => setForm({ ...form, audience: event.target.value })}
            />
          </label>
          <label className="field field-wide">
            <span>وصف النشاط (اختياري)</span>
            <textarea
              rows={2}
              placeholder="تفاصيل البرنامج والمشاركة"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
            />
          </label>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'جارٍ الحفظ…' : 'إضافة النشاط'}
            </button>
            {formError && <span className="form-error">{formError}</span>}
          </div>
        </form>
      </Card>

      {activities.loading && !activities.data && <Loading />}
      {activities.error && !activities.data && <ErrorNote message={activities.error} onRetry={activities.reload} />}

      {activities.data && (
        <>
          <Card title="الأنشطة القادمة" subtitle={`${upcoming.length} نشاطاً في البرنامج`}>
            {renderList(upcoming, 'لا توجد أنشطة قادمة، أضف نشاطاً جديداً')}
          </Card>
          {past.length > 0 && (
            <Card title="أنشطة منتهية" subtitle={`${past.length} نشاطاً`}>
              {renderList(past, 'لا توجد أنشطة منتهية')}
            </Card>
          )}
        </>
      )}
    </div>
  );
}
