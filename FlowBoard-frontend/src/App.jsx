import HomePage from './pages/HomePage';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import store from './store';
import ProtectedRoute from './components/layout/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import WorkspacePage from './pages/WorkspacePage';
import BoardPage from './pages/BoardPage';
import ProfilePage from './pages/ProfilePage';
import AdminPage from './pages/AdminPage';
import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { setCredentials } from './store/authSlice';
import { useNavigate } from 'react-router-dom';
import WelcomePage from './pages/WelcomePage';
import PublicWorkspacePage from './pages/PublicWorkspacePage';
import PublicBoardPage from './pages/PublicBoardPage';

const OAuthCallback = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token    = params.get('token');
    const userId   = params.get('userId');
    const email    = params.get('email');
    const username = params.get('username');
    const role     = params.get('role');

    if (token) {
      // Store in localStorage
      localStorage.setItem('token',    token);
      localStorage.setItem('userId',   userId);
      localStorage.setItem('email',    email);
      localStorage.setItem('role',     role);

      // Store in Redux
      dispatch(setCredentials({ token, userId: Number(userId), email, role }));

      navigate('/dashboard', { replace: true });
    } else {
      // Something went wrong
      navigate('/login', { replace: true });
    }
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-500 text-sm">Signing you in...</p>
    </div>
  );
};

function AppRoutes() {
  const isAuthenticated = !!localStorage.getItem('token');


  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/auth/callback" element={<OAuthCallback />} />
      <Route path="/workspace-preview/:workspaceId" element={<PublicWorkspacePage />} />
      <Route path="/board-preview/:boardId" element={<PublicBoardPage />} />
      <Route path="/welcome" element={
        <ProtectedRoute><WelcomePage /></ProtectedRoute>
      } />
      <Route path="/dashboard" element={
        <ProtectedRoute><DashboardPage /></ProtectedRoute>
      } />
      <Route path="/workspace/:workspaceId" element={
        <ProtectedRoute><WorkspacePage /></ProtectedRoute>
      } />
      <Route path="/board/:boardId" element={
        <ProtectedRoute><BoardPage /></ProtectedRoute>
      } />
      <Route path="/profile" element={
        <ProtectedRoute><ProfilePage /></ProtectedRoute>
      } />
      <Route path="/admin" element={
        <ProtectedRoute adminOnly><AdminPage /></ProtectedRoute>
      } />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </Provider>
  );
}

export default App;