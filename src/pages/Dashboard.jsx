import { Badge, Card, Empty, ErrorNote, Loading, ProgressBar, StatCard } from '../components/ui.jsx';
import { dueLabel, formatDate, formatDateTime, gradeLabel, percentTone } from '../utils.js';

export default function Dashboard({ overview }) {
  const { data, loading, error, reload } = overview;

  if (loading && !data) return <Loading label="جارٍ تحميل لوحة التحكم…" />;
  if (error && !data) return <ErrorNote message={error} onRetry={reload} />;
  if (!data) return null;

  const { student, today, stats, upcomingHomework, upcomingEvents, announcements } = data;
  const firstName = student?.name?.split(' ')[0] ?? '';

  return (
    <div className="stack">
      <section className="hero">
        <div className="hero-text">
          <p className="hero-eyebrow">{student?.school}</p>
          <h2>أهلاً بك، {firstName} 👋</h2>
          <p className="hero-sub">
            {student?.grade} · {student?.section} · المرشد الطلابي {student?.advisor}
          </p>
          <div className="hero-chips">
            <span className="chip">رقم الطالب: {student?.studentNumber}</span>
            <span className="chip">اليوم: {today.dayName} · {formatDate(today.date)}</span>
          </div>
        </div>
        <div className="hero-score">
          <span className="hero-score-value">{stats.average}%</span>
          <span className="hero-score-label">المعدل العام · {gradeLabel(stats.average)}</span>
        </div>
      </section>

      <div className="stats-grid">
        <StatCard
          icon="📚"
          label="واجبات متبقية"
          value={stats.homeworkPending}
          hint={`${stats.homeworkDone} واجب مكتمل`}
          tone="indigo"
        />
        <StatCard
          icon="✅"
          label="نسبة الحضور"
          value={`${stats.attendanceRate}%`}
          hint={`${stats.absent} غياب من ${stats.attendanceTotal} يوم`}
          tone="teal"
        />
        <StatCard
          icon="📈"
          label="المعدل العام"
          value={`${stats.average}%`}
          hint={`${stats.subjects} مواد دراسية`}
          tone="violet"
        />
        <StatCard
          icon="🎉"
          label="أحداث قادمة"
          value={stats.eventsUpcoming}
          hint="في التقويم المدرسي"
          tone="amber"
        />
      </div>

      <div className="two-col">
        <Card title="حصص اليوم" subtitle={`${today.dayName} · ${today.lessons.length} حصة`}>
          {today.lessons.length === 0 ? (
            <Empty icon="🌤️" text="لا توجد حصص اليوم، استمتع بيومك!" />
          ) : (
            <ul className="timeline">
              {today.lessons.map((lesson) => (
                <li key={lesson.id} className="timeline-item">
                  <span className="timeline-time">{lesson.start}</span>
                  <span className="timeline-dot" style={{ background: lesson.color }} aria-hidden="true" />
                  <div className="timeline-body">
                    <p className="timeline-title">{lesson.subjectName}</p>
                    <p className="timeline-meta">{lesson.teacher} · {lesson.room}</p>
                  </div>
                  <span className="timeline-end">{lesson.end}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title="واجبات قادمة"
          subtitle="الأقرب موعداً أولاً"
          action={
            <button type="button" className="btn btn-ghost btn-sm" onClick={reload}>
              تحديث
            </button>
          }
        >
          {upcomingHomework.length === 0 ? (
            <Empty icon="🎯" text="أنجزت كل واجباتك، عمل رائع!" />
          ) : (
            <ul className="task-list">
              {upcomingHomework.map((item) => {
                const due = dueLabel(item.dueDate);
                return (
                  <li key={item.id} className="task-item">
                    <span className="task-dot" style={{ background: item.color }} aria-hidden="true" />
                    <div className="task-body">
                      <p className="task-title">{item.title}</p>
                      <p className="task-meta">{item.subjectName}</p>
                    </div>
                    <Badge tone={due.tone}>{due.text}</Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <div className="two-col">
        <Card title="آخر الإعلانات" subtitle="من إدارة المدرسة والأنشطة">
          {announcements.length === 0 ? (
            <Empty icon="📣" text="لا توجد إعلانات جديدة" />
          ) : (
            <ul className="announce-list">
              {announcements.map((item) => (
                <li key={item.id} className="announce-item">
                  <div className="announce-head">
                    <h3>{item.title}</h3>
                    {item.pinned && <Badge tone="amber">مثبّت</Badge>}
                  </div>
                  <p className="announce-body">{item.body}</p>
                  <p className="announce-meta">{item.author} · {formatDateTime(item.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="أحداث قادمة" subtitle="اختبارات وأنشطة">
          {upcomingEvents.length === 0 ? (
            <Empty icon="🗓️" text="لا توجد أحداث قادمة" />
          ) : (
            <ul className="event-list">
              {upcomingEvents.map((event) => (
                <li key={event.id} className="event-item">
                  <div className="event-date">
                    <span className="event-day">{formatDate(event.date).split(' ')[0]}</span>
                    <span className="event-month">{formatDate(event.date).split(' ')[1]}</span>
                  </div>
                  <div className="event-body">
                    <p className="event-title">{event.title}</p>
                    <p className="event-meta">{event.type} · {event.place} · {event.time}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="مؤشرات سريعة" subtitle="نسبة إنجاز الواجبات والحضور">
        <div className="indicator">
          <div className="indicator-head">
            <span>إنجاز الواجبات</span>
            <span className="indicator-value">
              {stats.homeworkDone} / {stats.homeworkDone + stats.homeworkPending}
            </span>
          </div>
          <ProgressBar
            value={
              stats.homeworkDone + stats.homeworkPending
                ? Math.round((stats.homeworkDone / (stats.homeworkDone + stats.homeworkPending)) * 100)
                : 0
            }
            tone="indigo"
          />
        </div>
        <div className="indicator">
          <div className="indicator-head">
            <span>الحضور والانتظام</span>
            <span className="indicator-value">{stats.attendanceRate}%</span>
          </div>
          <ProgressBar value={stats.attendanceRate} tone={percentTone(stats.attendanceRate)} />
        </div>
        <div className="indicator">
          <div className="indicator-head">
            <span>المعدل الدراسي</span>
            <span className="indicator-value">{stats.average}%</span>
          </div>
          <ProgressBar value={stats.average} tone={percentTone(stats.average)} />
        </div>
      </Card>
    </div>
  );
}
