import { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './Pages/Auth/LoginPage';
import ForgotPasswordPage from './Pages/Auth/ForgotPasswordPage';
import Dashboard from './Components/Admin/Dashboard';
import UserPage from './Pages/Admin/UserPage';
import ProfilePage from './Pages/SharePage/ProfilePage';
import SheePage from './Pages/SharePage/SheePage';
import DashboardBerger from './Components/Berger/Dashboard';
import { authService } from './Services/AuthService';
import GoalBergerPage from './Pages/SharePage/GoalBergerPage';
import SundaysPage from './Pages/Admin/SundaysPage';
import AvailabilitiesBergerPage from './Pages/SharePage/AvailabilitiesBergerPage';
import FeedbackBergerPage from './Pages/Berger/FeedbackBergerPage';
import NotificationAdminPage from './Pages/Admin/NotificationAdminPage';
import NotificationBergerPage from './Pages/Berger/NotificationBergerPage';
import StatBergerPage from './Pages/SharePage/StatBergerPage';
import Service_Attendance_Admin_Page from './Pages/Admin/Service_Attendance_Admin_Page';
import Goal_Sunday_Service_Admin_Page from './Pages/Admin/Goal_Sunday_Service_Admin_Page';
import SheepGlobalAdminPage from './Pages/Admin/SheepGlobalAdminPage';
import Home_Admin_Page from './Pages/Admin/Home_Admin_Page';
import Home_Berger_Page from './Pages/Berger/Home_Berger_Page';
import Ranking_Berger_Admin_Page from './Pages/Admin/Ranking_Berger_Admin_Page';
import Department_Admin_Page from './Pages/Admin/Department_Admin_Page';
import Department_Member_Admin_Page from './Pages/Admin/Department_Member_Admin_Page';
import Feedback_Admin_Page from './Pages/Admin/Feedback_Admin_Page';
import Stat_Global_Admin_Page from './Pages/Admin/Stat_Global_Admin_Page';
import {
  SESSION_EXPIRED_EVENT,
  SESSION_EXPIRED_KEY,
  TOKEN_EXPIRED_MESSAGE,
} from './Services/api';

function Protege({ role, children }: { role: 'admin' | 'berger'; children: React.ReactElement }) {
  const user = authService.getStoredUser();
  if (!authService.isAuthenticated() || !user) return <Navigate to="/" replace />;
  if (user.role !== role) return <Navigate to={`/${user.role}/profile`} replace />;
  return children;
}

function App() {
  const [expiredMessage, setExpiredMessage] = useState<string | null>(() =>
    sessionStorage.getItem(SESSION_EXPIRED_KEY)
  );

  useEffect(() => {
    const handleExpired = (event: Event) => {
      const custom = event as CustomEvent<{ message?: string }>;
      setExpiredMessage(custom.detail?.message || TOKEN_EXPIRED_MESSAGE);
    };

    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired);
  }, []);

  const handleReconnect = () => {
    sessionStorage.removeItem(SESSION_EXPIRED_KEY);
    setExpiredMessage(null);
    window.location.replace('/');
  };

  return (
    <Router>
      {expiredMessage && (
        <div
          role="dialog"
          aria-modal="true"
          className="d-flex align-items-center justify-content-center p-3"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 3000,
            backgroundColor: 'rgba(23, 37, 84, 0.72)',
          }}
        >
          <div
            className="card border-0 shadow-lg w-100 p-4 text-center"
            style={{ maxWidth: 420, borderRadius: 16 }}
          >
            <h5 className="fw-bold mb-2" style={{ color: '#172554' }}>
              Session expirée
            </h5>
            <p className="text-muted mb-4">{expiredMessage}</p>
            <button
              type="button"
              className="btn w-100 fw-semibold text-white"
              style={{ backgroundColor: '#6D28D9' }}
              onClick={handleReconnect}
            >
              Se reconnecter
            </button>
          </div>
        </div>
      )}

      <main>
        <Routes>
          {/* Routes publiques */}
          <Route path="/" element={<LoginPage />} />
          <Route path="/login" element={<Navigate to="/" replace />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* Routes Admin */}
          <Route path="/admin" element={<Protege role="admin"><Dashboard /></Protege>}>
            <Route index element={<Navigate to="users" replace />} />
            <Route path="users" element={<UserPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="sundays" element={<SundaysPage />} />
            <Route path="notifications" element={<NotificationAdminPage />} />
            <Route path="stats" element={<StatBergerPage />} />
            <Route path="brebis" element={<SheePage />} />
            <Route path="availabilities" element={<AvailabilitiesBergerPage />} />
            <Route path="goals" element={<GoalBergerPage />} />
            <Route path="service-attendance" element={<Service_Attendance_Admin_Page />} />
            <Route path="sheep-global" element={<SheepGlobalAdminPage />} />
            <Route path="goal-sunday" element={<Goal_Sunday_Service_Admin_Page />} />
            <Route path="home" element={<Home_Admin_Page />} />
            <Route path="departments" element={<Department_Admin_Page />} />
            <Route path="ranking-berger" element={<Ranking_Berger_Admin_Page />} />
            <Route path="departments-members" element={<Department_Member_Admin_Page />} />
            <Route path="feedbacks" element={<Feedback_Admin_Page />} />
            <Route path="stats-global" element={<Stat_Global_Admin_Page />} />
          </Route>

          {/* Routes Berger */}
          <Route path="/berger" element={<Protege role="berger"><DashboardBerger /></Protege>}>
            <Route index element={<Navigate to="brebis" replace />} />
            <Route path="brebis" element={<SheePage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="availabilities" element={<AvailabilitiesBergerPage />} />
            <Route path="goals" element={<GoalBergerPage />} />
            <Route path="feedback" element={<FeedbackBergerPage />} />
            <Route path="notifications" element={<NotificationBergerPage />} />
            <Route path="stats" element={<StatBergerPage />} />
            <Route path="home" element={<Home_Berger_Page />} />
          </Route>
        </Routes>
      </main>
    </Router>
  );
}

export default App;