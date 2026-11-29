import { useState } from 'react';
import { useApi } from './api.js';
import { formatDate, todayISO } from './utils.js';
import Dashboard from './pages/Dashboard.jsx';
import Timetable from './pages/Timetable.jsx';
import Homework from './pages/Homework.jsx';
import Grades from './pages/Grades.jsx';
import Attendance from './pages/Attendance.jsx';
import Announcements from './pages/Announcements.jsx';
import Events from './pages/Events.jsx';
import Clubs from './pages/Clubs.jsx';
import Activities from './pages/Activities.jsx';

const TABS = [
  { id: 'dashboard', label: 'لوحة التحكم', icon: '🏠', title: 'لوحة التحكم', subtitle: 'ملخص يومك الدراسي في نظرة واحدة' },
  { id: 'timetable', label: 'الجدول الدراسي', icon: '🗓️', title: 'الجدول الدراسي', subtitle: 'حصصك الأسبوعية والقاعات وأسماء المعلمين' },
  { id: 'homework', label: 'الواجبات', icon: '📚', title: 'الواجبات', subtitle: 'تابع واجباتك ومواعيد التسليم' },
  { id: 'grades', label: 'الدرجات', icon: '📊', title: 'الدرجات', subtitle: 'نتائجك ومعدلك في كل مادة' },
  { id: 'attendance', label: 'الحضور', icon: '✅', title: 'الحضور والغياب', subtitle: 'سجل حضورك اليومي ونسبتك' },
  { id: 'announcements', label: 'الإعلانات', icon: '📣', title: 'إعلانات المدرسة', subtitle: 'أحدث التعميمات والأخبار المدرسية' },
  { id: 'events', label: 'الأحداث', icon: '🎉', title: 'الأحداث والمناسبات', subtitle: 'الاختبارات والأنشطة القادمة' },
  { id: 'clubs', label: 'الأندية التربوية', icon: '🤝', title: 'الأندية التربوية', subtitle: 'انضم إلى أندية المدرسة وتابع مشرفيها ومواعيد لقاءاتها' },
  { id: 'activities', label: 'الأنشطة الموازية', icon: '🎭', title: 'برنامج الأنشطة الموازية', subtitle: 'الأنشطة والمسابقات والرحلات وسجّل مشاركتك' },
];

export default function App() {
  const [tab, setTab] = useState('dashboard');
  const overview = useApi('/overview');
  const student = overview.data?.student;
  const active = TABS.find((entry) => entry.id === tab) ?? TABS[0];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon" aria-hidden="true">🎓</span>
          <div>
            <p className="brand-title">الحياة المدرسية</p>
            <p className="brand-sub">رفيقك طوال العام الدراسي</p>
          </div>
        </div>

        <nav className="nav" aria-label="التنقل الرئيسي">
          {TABS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className={`nav-item ${tab === entry.id ? 'is-active' : ''}`}
              onClick={() => setTab(entry.id)}
              aria-current={tab === entry.id ? 'page' : undefined}
            >
              <span className="nav-icon" aria-hidden="true">{entry.icon}</span>
              <span>{entry.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="mini-student">
            <span className="avatar" aria-hidden="true">{student?.name?.slice(0, 1) ?? 'ط'}</span>
            <div>
              <p className="mini-name">{student?.name ?? 'طالب'}</p>
              <p className="mini-sub">{student?.grade ?? '—'} · {student?.section ?? ''}</p>
            </div>
          </div>
          <p className="school-line">{student?.school ?? 'مدرستي'}</p>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div>
            <h1>{active.title}</h1>
            <p>{active.subtitle}</p>
          </div>
          <div className="topbar-date">
            <span className="topbar-date-label">اليوم</span>
            <span className="topbar-date-value">{formatDate(todayISO())}</span>
          </div>
        </header>

        <main className="content">
          {tab === 'dashboard' && <Dashboard overview={overview} />}
          {tab === 'timetable' && <Timetable />}
          {tab === 'homework' && <Homework onChanged={overview.reload} />}
          {tab === 'grades' && <Grades onChanged={overview.reload} />}
          {tab === 'attendance' && <Attendance onChanged={overview.reload} />}
          {tab === 'announcements' && <Announcements onChanged={overview.reload} />}
          {tab === 'events' && <Events onChanged={overview.reload} />}
          {tab === 'clubs' && <Clubs onChanged={overview.reload} />}
          {tab === 'activities' && <Activities onChanged={overview.reload} />}
        </main>

        <footer className="footer">
          <p>الحياة المدرسية · بياناتك محفوظة داخل التطبيق ويمكنك تعديلها في أي وقت</p>
        </footer>
      </div>
    </div>
  );
}
