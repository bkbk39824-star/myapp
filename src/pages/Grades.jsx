import { useState } from 'react';
import { apiFetch, useApi } from '../api.js';
import { Badge, Card, Empty, ErrorNote, Loading, ProgressBar } from '../components/ui.jsx';
import { formatDate, gradeLabel, percentTone, todayISO } from '../utils.js';

export default function Grades({ onChanged }) {
  const grades = useApi('/grades');
  const subjects = useApi('/subjects');
  const [form, setForm] = useState({ subjectId: '', title: '', score: '', max: '20', date: todayISO() });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);

  const data = grades.data;
  const items = data?.items ?? [];

  async function refresh() {
    await grades.reload();
    onChanged?.();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      await apiFetch('/grades', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          subjectId: form.subjectId || subjects.data?.[0]?.id,
          score: Number(form.score),
          max: Number(form.max),
        }),
      });
      setForm({ subjectId: '', title: '', score: '', max: '20', date: todayISO() });
      await refresh();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(item) {
    await apiFetch(`/grades/${item.id}`, { method: 'DELETE' });
    await refresh();
  }

  if (grades.loading && !data) return <Loading label="جارٍ تحميل الدرجات…" />;
  if (grades.error && !data) return <ErrorNote message={grades.error} onRetry={grades.reload} />;

  return (
    <div className="stack">
      <div className="two-col">
        <Card title="المعدل العام" subtitle={`${data.totalScore} من ${data.totalMax} درجة`}>
          <div className="average-box">
            <div className="average-ring" style={{ '--ring-value': `${data.overall}%` }}>
              <span>{data.overall}%</span>
            </div>
            <div>
              <p className="average-label">{gradeLabel(data.overall)}</p>
              <p className="average-hint">
                محسوب من {items.length} تقييماً في {data.bySubject.length} مادة
              </p>
              <Badge tone={percentTone(data.overall)}>{data.overall >= 75 ? 'أداء جيد' : 'يحتاج متابعة'}</Badge>
            </div>
          </div>
        </Card>

        <Card title="المعدل حسب المادة" subtitle="مرتب من الأعلى إلى الأدنى">
          {data.bySubject.length === 0 ? (
            <Empty icon="📊" text="لا توجد درجات مسجلة بعد" />
          ) : (
            <ul className="subject-bars">
              {data.bySubject.map((entry) => (
                <li key={entry.subjectId}>
                  <div className="subject-bar-head">
                    <span className="subject-bar-name">
                      <span className="subject-dot" style={{ background: entry.color }} aria-hidden="true" />
                      {entry.subjectName}
                    </span>
                    <span className="subject-bar-value">{entry.average}%</span>
                  </div>
                  <ProgressBar value={entry.average} tone={percentTone(entry.average)} />
                  <p className="subject-bar-meta">{entry.teacher} · {entry.count} تقييم</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="إضافة تقييم جديد" subtitle="سجّل درجة اختبار أو واجب">
        <form className="form-grid" onSubmit={handleSubmit}>
          <label className="field">
            <span>المادة</span>
            <select
              required
              value={form.subjectId}
              onChange={(event) => setForm({ ...form, subjectId: event.target.value })}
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
            <span>اسم التقييم</span>
            <input
              type="text"
              required
              placeholder="مثال: اختبار الوحدة الثالثة"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
            />
          </label>
          <label className="field">
            <span>الدرجة</span>
            <input
              type="number"
              min="0"
              step="0.5"
              required
              value={form.score}
              onChange={(event) => setForm({ ...form, score: event.target.value })}
            />
          </label>
          <label className="field">
            <span>الدرجة العظمى</span>
            <input
              type="number"
              min="1"
              step="0.5"
              required
              value={form.max}
              onChange={(event) => setForm({ ...form, max: event.target.value })}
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
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'جارٍ الحفظ…' : 'إضافة التقييم'}
            </button>
            {formError && <span className="form-error">{formError}</span>}
          </div>
        </form>
      </Card>

      <Card title="سجل التقييمات" subtitle={`${items.length} تقييماً`}>
        {items.length === 0 ? (
          <Empty icon="📝" text="لا توجد تقييمات مسجلة" />
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>التقييم</th>
                  <th>المادة</th>
                  <th>الدرجة</th>
                  <th>النسبة</th>
                  <th>التاريخ</th>
                  <th aria-label="إجراءات" />
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.title}</td>
                    <td>
                      <span className="subject-dot" style={{ background: item.color }} aria-hidden="true" />
                      {item.subjectName}
                    </td>
                    <td className="num">
                      {item.score} / {item.max}
                    </td>
                    <td>
                      <Badge tone={percentTone(item.percent)}>{item.percent}%</Badge>
                    </td>
                    <td className="muted">{formatDate(item.date)}</td>
                    <td>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(item)}>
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
