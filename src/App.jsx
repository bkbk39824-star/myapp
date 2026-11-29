import { I18nProvider } from './i18n.js';
import { SessionProvider, useSession } from './session.jsx';
import { AppShell } from './components/Layout.jsx';
import { Loading } from './components/ui.jsx';
import { parsePath, useHashPath } from './router.js';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Clubs from './pages/Clubs.jsx';
import ClubDetail from './pages/ClubDetail.jsx';
import ClubForm from './pages/ClubForm.jsx';
import Activities from './pages/Activities.jsx';
import ActivityCalendar from './pages/ActivityCalendar.jsx';
import ActivitiesProgram from './pages/ActivitiesProgram.jsx';
import ActivityDetail from './pages/ActivityDetail.jsx';
import ActivityForm from './pages/ActivityForm.jsx';
import Reports from './pages/Reports.jsx';
import ReportDetail from './pages/ReportDetail.jsx';
import ReportForm from './pages/ReportForm.jsx';

function Routes({ path }) {
  const [first, second, third] = parsePath(path);
  let element;

  switch (first) {
    case undefined:
    case 'dashboard':
      element = <Dashboard />;
      break;
    case 'clubs':
      if (!second) element = <Clubs />;
      else if (second === 'new') element = <ClubForm />;
      else if (third === 'edit') element = <ClubForm id={second} />;
      else element = <ClubDetail id={second} />;
      break;
    case 'activities':
      if (!second) element = <Activities />;
      else if (second === 'calendar') element = <ActivityCalendar />;
      else if (second === 'program') element = <ActivitiesProgram />;
      else if (second === 'new') element = <ActivityForm />;
      else if (third === 'edit') element = <ActivityForm id={second} />;
      else element = <ActivityDetail id={second} />;
      break;
    case 'reports':
      if (!second) element = <Reports />;
      else if (second === 'new') element = <ReportForm activityId={third} />;
      else if (third === 'edit') element = <ReportForm id={second} />;
      else element = <ReportDetail id={second} />;
      break;
    default:
      element = <Dashboard />;
  }

  return <div key={path}>{element}</div>;
}

function Gate() {
  const path = useHashPath();
  const { user, loading } = useSession();
  const segments = parsePath(path);

  if (loading) {
    return (
      <div className="boot">
        <Loading />
      </div>
    );
  }

  if (!user) return <Login />;

  return (
    <AppShell path={`/${segments.join('/')}`}>
      <Routes path={path} />
    </AppShell>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <SessionProvider>
        <Gate />
      </SessionProvider>
    </I18nProvider>
  );
}
