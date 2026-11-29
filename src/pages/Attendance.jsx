import { useState } from 'react';
import { apiFetch, useApi } from '../api.js';
import { Badge, Card, Empty, ErrorNote, Loading, ProgressBar, StatCard } from '../components/ui.jsx';
import { ATTENDANCE_LABELS, dayNameOf, formatDate, todayISO } from '../utils.js';

const STATUS_TONES = {
  present: 'excellent',
  late: 'warn',
  absent: 'danger',
  excused: 'neutral',
};

export default function Attendance({ onChanged }) {
  const attendance = useApi('/attendance');
  const [form, setForm] = useState({ date: todayISO(), status: 'present', note: '' });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);

  const data = attendance.data;
  const summary = data?.summary;
  const records = data?.records ?? [];

  async function refresh() {
    await attendance.reload();
    onChanged?.();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      await apiFetch('/attendance', { method: 'POST', body: JSON.stringify(form) });
      setForm({ date: todayISO(), status: 'present', note: '' });
      await refresh();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(record) {
    await apiFetch(`/attendance/${record.id}`, { method: 'DELETE' });
    await refresh();
  }

  if (attendance.loading && !data) return <Loading label="جارٍ تحميل سجل الحضور…" />;
  if (attendance.error && !data) return <ErrorNote message={attendance.error} onRetry={attendance.reload} />;

  return (
    <div className="stack">
      <div className="stats-grid">
        <StatCard icon="✅" label="أيام الحضور" value={summary.present} hint="حضور كامل" tone="teal" />
        <StatCard icon="⏰" label="أيام التأخر" value={summary.late} hint="تأخر صباحي" tone="amber" />
        <StatCard icon="❌" label="أيام الغياب" value={summary.absent} hint="بدون عذر" tone="rose" />
        <StatCard icon="📄" label="غياب بعذر" value={summary.excused} hint="مقبول إدارياً" tone="indigo" />
      </div>

      <Card title="نسبة الانتظام" subtitle={`${summary.total} يوماً دراسياً مسجلاً`}>
        <div className="indicator">
          <div className="indicator-head">
            <span>الحضور والانتظام</span>
            <span className="indicator-value">{summary.rate}%</span>
          </div>
          <ProgressBar value={summary.rate} tone={summary.rate >= 90 ? 'excellent' : summary.rate >= 75 ? 'good' : 'danger'} />
        </div>
        <p className="hint-line">
          النسبة تُحسب من مجموع أيام الحضور والتأخر مقابل إجمالي الأيام المسجلة.
        </p>
      </Card>

      <Card title="تسجيل حالة اليوم" subtitle="اختر التاريخ والحالة ثم احفظ">
        <form className="form-grid" onSubmit={handleSubmit}>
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
            <span>الحالة</span>
            <select
              value={form.status}
              onChange={(event) => setForm({ ...form, status: event.target.value })}
            >
              {Object.entries(ATTENDANCE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>ملاحظة (اختياري)</span>
            <input
              type="text"
              placeholder="مثال: موعد طبي"
              value={form.note}
              onChange={(event) => setForm({ ...form, note: event.target.value })}
            />
          </label>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'جارٍ الحفظ…' : 'حفظ الحالة'}
            </button>
            {formError && <span className="form-error">{formError}</span>}
          </div>
        </form>
      </Card>

      <Card title="سجل الحضور" subtitle="الأحدث أولاً">
        {records.length === 0 ? (
          <Empty icon="🗓️" text="لا توجد سجلات حضور بعد" />
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>التاريخ</th>
                  <th>اليوم</th>
                  <th>الحالة</th>
                  <th>ملاحظة</th>
                  <th aria-label="إجراءات" />
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.id}>
                    <td>{formatDate(record.date)}</td>
                    <td className="muted">{dayNameOf(record.date)}</td>
                    <td>
                      <Badge tone={STATUS_TONES[record.status] ?? 'neutral'}>
                        {ATTENDANCE_LABELS[record.status] ?? record.status}
                      </Badge>
                    </td>
                    <td className="muted">{record.note || '—'}</td>
                    <td>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(record)}>
                        حذف
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
