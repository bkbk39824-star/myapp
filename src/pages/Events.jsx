import { useState } from 'react';
import { apiFetch, useApi } from '../api.js';
import { Badge, Card, Empty, ErrorNote, Loading } from '../components/ui.jsx';
import { dayNameOf, formatDate, todayISO } from '../utils.js';

const TYPES = ['اختبار', 'نشاط', 'اجتماع', 'رياضة', 'معرض', 'رحلة'];

export default function Events({ onChanged }) {
  const events = useApi('/events');
  const [form, setForm] = useState({ title: '', date: todayISO(), time: '08:00', place: '', type: 'نشاط' });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);

  const items = events.data ?? [];
  const today = todayISO();
  const upcoming = items.filter((item) => item.date >= today);
  const past = items.filter((item) => item.date < today).reverse();

  async function refresh() {
    await events.reload();
    onChanged?.();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      await apiFetch('/events', { method: 'POST', body: JSON.stringify(form) });
      setForm({ title: '', date: todayISO(), time: '08:00', place: '', type: 'نشاط' });
      await refresh();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(item) {
    await apiFetch(`/events/${item.id}`, { method: 'DELETE' });
    await refresh();
  }

  function renderList(list, emptyText) {
    if (list.length === 0) return <Empty icon="🗓️" text={emptyText} />;
    return (
      <ul className="event-list">
        {list.map((event) => (
          <li key={event.id} className="event-item">
            <div className="event-date">
              <span className="event-day">{formatDate(event.date).split(' ')[0]}</span>
              <span className="event-month">{formatDate(event.date).split(' ')[1]}</span>
            </div>
            <div className="event-body">
              <div className="event-head">
                <p className="event-title">{event.title}</p>
                <Badge tone="indigo">{event.type}</Badge>
              </div>
              <p className="event-meta">
                {dayNameOf(event.date)} · {event.time} · {event.place || 'المدرسة'}
              </p>
            </div>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(event)}>
              حذف
            </button>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="stack">
      <Card title="إضافة حدث" subtitle="اختبار، نشاط، اجتماع أو رحلة">
        <form className="form-grid" onSubmit={handleSubmit}>
          <label className="field field-wide">
            <span>عنوان الحدث</span>
            <input
              type="text"
              required
              placeholder="مثال: اختبار العلوم"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
            />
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
              placeholder="قاعة ١٠١"
              value={form.place}
              onChange={(event) => setForm({ ...form, place: event.target.value })}
            />
          </label>
          <label className="field">
            <span>النوع</span>
            <select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
              {TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'جارٍ الحفظ…' : 'إضافة الحدث'}
            </button>
            {formError && <span className="form-error">{formError}</span>}
          </div>
        </form>
      </Card>

      {events.loading && !events.data && <Loading />}
      {events.error && !events.data && <ErrorNote message={events.error} onRetry={events.reload} />}

      {events.data && (
        <>
          <Card title="أحداث قادمة" subtitle={`${upcoming.length} حدثاً`}>
            {renderList(upcoming, 'لا توجد أحداث قادمة، أضف حدثاً جديداً')}
          </Card>
          <Card title="أحداث منتهية" subtitle={`${past.length} حدثاً`}>
            {renderList(past, 'لا توجد أحداث منتهية')}
          </Card>
        </>
      )}
    </div>
  );
}
