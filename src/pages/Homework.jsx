import { useState } from 'react';
import { apiFetch, useApi } from '../api.js';
import { Badge, Card, Empty, ErrorNote, Loading, ProgressBar } from '../components/ui.jsx';
import { dueLabel, formatDate, todayISO } from '../utils.js';

export default function Homework({ onChanged }) {
  const homework = useApi('/homework');
  const subjects = useApi('/subjects');
  const [filter, setFilter] = useState('pending');
  const [form, setForm] = useState({ title: '', subjectId: '', dueDate: todayISO(), description: '' });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);

  const items = homework.data ?? [];
  const pending = items.filter((item) => !item.done);
  const done = items.filter((item) => item.done);
  const visible = filter === 'all' ? items : filter === 'done' ? done : pending;
  const progress = items.length ? Math.round((done.length / items.length) * 100) : 0;

  async function refresh() {
    await homework.reload();
    onChanged?.();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      await apiFetch('/homework', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          subjectId: form.subjectId || subjects.data?.[0]?.id,
        }),
      });
      setForm({ title: '', subjectId: '', dueDate: todayISO(), description: '' });
      await refresh();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggle(item) {
    await apiFetch(`/homework/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ done: !item.done }),
    });
    await refresh();
  }

  async function remove(item) {
    await apiFetch(`/homework/${item.id}`, { method: 'DELETE' });
    await refresh();
  }

  return (
    <div className="stack">
      <Card title="أضف واجباً جديداً" subtitle="سيظهر مباشرة في قائمتك ولوحة التحكم">
        <form className="form-grid" onSubmit={handleSubmit}>
          <label className="field field-wide">
            <span>عنوان الواجب</span>
            <input
              type="text"
              required
              placeholder="مثال: حل تمارين صفحة ٤٥"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
            />
          </label>
          <label className="field">
            <span>المادة</span>
            <select
              value={form.subjectId}
              onChange={(event) => setForm({ ...form, subjectId: event.target.value })}
              required
            >
              <option value="">اختر المادة</option>
              {(subjects.data ?? []).map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>تاريخ التسليم</span>
            <input
              type="date"
              required
              value={form.dueDate}
              onChange={(event) => setForm({ ...form, dueDate: event.target.value })}
            />
          </label>
          <label className="field field-wide">
            <span>تفاصيل إضافية (اختياري)</span>
            <textarea
              rows={2}
              placeholder="الصفحات، المتطلبات، أو ملاحظات المعلم"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
            />
          </label>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'جارٍ الحفظ…' : 'إضافة الواجب'}
            </button>
            {formError && <span className="form-error">{formError}</span>}
          </div>
        </form>
      </Card>

      <Card
        title="قائمة الواجبات"
        subtitle={`${pending.length} واجب متبقٍ من ${items.length}`}
        action={
          <div className="segmented">
            {[
              { id: 'pending', label: `المتبقية (${pending.length})` },
              { id: 'done', label: `المكتملة (${done.length})` },
              { id: 'all', label: 'الكل' },
            ].map((entry) => (
              <button
                key={entry.id}
                type="button"
                className={filter === entry.id ? 'is-active' : ''}
                onClick={() => setFilter(entry.id)}
              >
                {entry.label}
              </button>
            ))}
          </div>
        }
      >
        <div className="indicator">
          <div className="indicator-head">
            <span>نسبة الإنجاز</span>
            <span className="indicator-value">{progress}%</span>
          </div>
          <ProgressBar value={progress} tone="indigo" />
        </div>

        {homework.loading && !homework.data && <Loading />}
        {homework.error && !homework.data && <ErrorNote message={homework.error} onRetry={homework.reload} />}

        {homework.data && visible.length === 0 && (
          <Empty icon="🎯" text={filter === 'done' ? 'لم تُكمل أي واجب بعد' : 'لا توجد واجبات في هذه القائمة'} />
        )}

        <ul className="homework-list">
          {visible.map((item) => {
            const due = dueLabel(item.dueDate);
            return (
              <li key={item.id} className={`homework-item ${item.done ? 'is-done' : ''}`}>
                <button
                  type="button"
                  className="check"
                  onClick={() => toggle(item)}
                  aria-label={item.done ? 'إرجاع كواجب غير مكتمل' : 'تحديد كمكتمل'}
                  aria-pressed={item.done}
                >
                  {item.done ? '✓' : ''}
                </button>
                <div className="homework-body">
                  <div className="homework-head">
                    <p className="homework-title">{item.title}</p>
                    {!item.done && <Badge tone={due.tone}>{due.text}</Badge>}
                  </div>
                  {item.description && <p className="homework-desc">{item.description}</p>}
                  <p className="homework-meta">
                    <span className="subject-dot" style={{ background: item.color }} aria-hidden="true" />
                    {item.subjectName} · {item.teacher} · تسليم {formatDate(item.dueDate)}
                  </p>
                </div>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(item)}>
                  حذف
                </button>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}
