import { useApi } from '../api.js';
import { Badge, Card, ErrorNote, Loading } from '../components/ui.jsx';

export default function Timetable() {
  const { data, loading, error, reload } = useApi('/schedule');

  if (loading && !data) return <Loading label="جارٍ تحميل الجدول الدراسي…" />;
  if (error && !data) return <ErrorNote message={error} onRetry={reload} />;
  if (!data) return null;

  const { days, periods, todayIndex } = data;
  const lessonAt = (dayIndex, period) => day?.lessons.find((lesson) => lesson.period === period);
  const day = null;

  return (
    <div className="stack">
      <Card
        title="الجدول الأسبوعي"
        subtitle="من الأحد إلى الخميس"
        action={
          <div className="legend">
            <Badge tone="indigo">اليوم</Badge>
            <Badge tone="neutral">الفسحة 10:00 – 10:25</Badge>
          </div>
        }
      >
        <div className="table-scroll">
          <table className="timetable">
            <thead>
              <tr>
                <th className="period-col">الحصة</th>
                {days.map((entry) => (
                  <th key={entry.index} className={entry.index === todayIndex ? 'is-today' : ''}>
                    {entry.name}
                    {entry.index === todayIndex && <span className="today-tag">اليوم</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {periods.map((period) =>
                period.isBreak ? (
                  <tr key={period.period} className="break-row">
                    <td className="period-col">
                      <span className="period-label">{period.label}</span>
                      <span className="period-time">{period.start} – {period.end}</span>
                    </td>
                    <td colSpan={days.length}>استراحة وفطور — تجديد النشاط ☕</td>
                  </tr>
                ) : (
                  <tr key={period.period}>
                    <td className="period-col">
                      <span className="period-label">{period.label}</span>
                      <span className="period-time">{period.start} – {period.end}</span>
                    </td>
                    {days.map((entry) => {
                      const lesson = entry.lessons.find((item) => item.period === period.period);
                      return (
                        <td key={entry.index} className={entry.index === todayIndex ? 'is-today' : ''}>
                          {lesson ? (
                            <div className="lesson" style={{ borderInlineStartColor: lesson.color }}>
                              <p className="lesson-subject">{lesson.subjectName}</p>
                              <p className="lesson-teacher">{lesson.teacher}</p>
                              <p className="lesson-room">{lesson.room}</p>
                            </div>
                          ) : (
                            <span className="lesson-empty">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="حصص اليوم" subtitle="بالترتيب الزمني">
        <div className="day-cards">
          {days.map((entry) => (
            <div key={entry.index} className={`day-card ${entry.index === todayIndex ? 'is-today' : ''}`}>
              <div className="day-card-head">
                <h3>{entry.name}</h3>
                <span>{entry.lessons.length} حصص</span>
              </div>
              <ul>
                {entry.lessons.map((lesson) => (
                  <li key={lesson.id}>
                    <span className="day-card-dot" style={{ background: lesson.color }} aria-hidden="true" />
                    <span className="day-card-subject">{lesson.subjectName}</span>
                    <span className="day-card-room">{lesson.room}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
