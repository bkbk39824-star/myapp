import { useState } from 'react';
import { apiFetch, useApi } from '../api.js';
import { Badge, Card, Empty, ErrorNote, Loading } from '../components/ui.jsx';
import { formatDateTime } from '../utils.js';

export default function Announcements({ onChanged }) {
  const announcements = useApi('/announcements');
  const [form, setForm] = useState({ title: '', body: '', author: '', pinned: false });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);

  const items = announcements.data ?? [];

  async function refresh() {
    await announcements.reload();
    onChanged?.();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      await apiFetch('/announcements', { method: 'POST', body: JSON.stringify(form) });
      setForm({ title: '', body: '', author: '', pinned: false });
      await refresh();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(item) {
    await apiFetch(`/announcements/${item.id}`, { method: 'DELETE' });
    await refresh();
  }

  return (
    <div className="stack">
      <Card title="نشر إعلان" subtitle="أضف تعميماً أو خبراً ليظهر في لوحة التحكم">
        <form className="form-grid" onSubmit={handleSubmit}>
          <label className="field field-wide">
            <span>عنوان الإعلان</span>
            <input
              type="text"
              required
              placeholder="مثال: جدول الاختبارات النهائية"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
            />
          </label>
          <label className="field field-wide">
            <span>نص الإعلان</span>
            <textarea
              rows={3}
              required
              placeholder="اكتب تفاصيل الإعلان هنا…"
              value={form.body}
              onChange={(event) => setForm({ ...form, body: event.target.value })}
            />
          </label>
          <label className="field">
            <span>الجهة الناشرة (اختياري)</span>
            <input
              type="text"
              placeholder="إدارة المدرسة"
              value={form.author}
              onChange={(event) => setForm({ ...form, author: event.target.value })}
            />
          </label>
          <label className="field field-inline">
            <input
              type="checkbox"
              checked={form.pinned}
              onChange={(event) => setForm({ ...form, pinned: event.target.checked })}
            />
            <span>تثبيت الإعلان في الأعلى</span>
          </label>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'جارٍ النشر…' : 'نشر الإعلان'}
            </button>
            {formError && <span className="form-error">{formError}</span>}
          </div>
        </form>
      </Card>

      <Card title="لوحة الإعلانات" subtitle={`${items.length} إعلاناً`}>
        {announcements.loading && !announcements.data && <Loading />}
        {announcements.error && !announcements.data && (
          <ErrorNote message={announcements.error} onRetry={announcements.reload} />
        )}
        {announcements.data && items.length === 0 && <Empty icon="📣" text="لا توجد إعلانات منشورة" />}
        <ul className="announce-list">
          {items.map((item) => (
            <li key={item.id} className={`announce-item ${item.pinned ? 'is-pinned' : ''}`}>
              <div className="announce-head">
                <h3>{item.title}</h3>
                <div className="announce-tags">
                  {item.pinned && <Badge tone="amber">مثبّت</Badge>}
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(item)}>
                    حذف
                  </button>
                </div>
              </div>
              <p className="announce-body">{item.body}</p>
              <p className="announce-meta">{item.author} · {formatDateTime(item.createdAt)}</p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
