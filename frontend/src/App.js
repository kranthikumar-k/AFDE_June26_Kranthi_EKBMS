import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import './styles/global.css';

// Layout
import AppLayout from './components/layout/AppLayout';

// Auth pages
import LoginPage    from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';

// Main pages
import DashboardPage   from './pages/dashboard/DashboardPage';
import ArticlesPage    from './pages/articles/ArticlesPage';
import ArticleDetail   from './pages/articles/ArticleDetail';
import ArticleEditor   from './pages/articles/ArticleEditor';
import SearchPage      from './pages/search/SearchPage';
import CategoriesPage  from './pages/categories/CategoriesPage';
import ApprovalPage    from './pages/admin/ApprovalPage';
import UsersPage       from './pages/admin/UsersPage';
import ReportsDashboard from './pages/admin/ReportsDashboard';

import ProfilePage     from './pages/profile/ProfilePage';

// Route guards
const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-center"><div className="spinner"/></div>;
  return user ? children : <Navigate to="/login" replace />;
};

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-center"><div className="spinner"/></div>;
  return user ? <Navigate to="/dashboard" replace /> : children;
};

const RoleRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-center"><div className="spinner"/></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user?.role?.name)) return <Navigate to="/dashboard" replace />;
  return children;
};

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login"           element={<PublicRoute><LoginPage/></PublicRoute>}/>
      <Route path="/register"        element={<PublicRoute><RegisterPage/></PublicRoute>}/>
      <Route path="/forgot-password" element={<PublicRoute><ForgotPasswordPage/></PublicRoute>}/>

      {/* Protected */}
      <Route path="/" element={<PrivateRoute><AppLayout/></PrivateRoute>}>
        <Route index element={<Navigate to="/dashboard" replace/>}/>
        <Route path="dashboard"   element={<DashboardPage/>}/>
        <Route path="articles"    element={<ArticlesPage/>}/>
        <Route path="articles/new" element={<RoleRoute roles={['admin','author','hr','support']}><ArticleEditor/></RoleRoute>}/>
        <Route path="articles/:id" element={<ArticleDetail/>}/>
        <Route path="articles/:id/edit" element={<RoleRoute roles={['admin','author','hr','support']}><ArticleEditor/></RoleRoute>}/>
        <Route path="search"      element={<SearchPage/>}/>
        <Route path="categories"  element={<CategoriesPage/>}/>
        <Route path="approvals"   element={<RoleRoute roles={['admin','reviewer']}><ApprovalPage/></RoleRoute>}/>
        <Route path="users"       element={<RoleRoute roles={['admin']}><UsersPage/></RoleRoute>}/>
        <Route path="etl-reports" element={<RoleRoute roles={['admin']}><ReportsDashboard/></RoleRoute>}/>
        <Route path="profile"     element={<ProfilePage/>}/>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace/>}/>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes/>
        <Toaster position="top-right" toastOptions={{
          duration: 3500,
          style: { fontFamily: "'DM Sans', sans-serif", fontSize: '0.875rem' },
          success: { iconTheme: { primary: '#217346', secondary: '#fff' } },
          error:   { iconTheme: { primary: '#C00000', secondary: '#fff' } },
        }}/>
      </AuthProvider>
    </BrowserRouter>
  );
}
