import { createBrowserRouter, RouterProvider, Navigate, Outlet } from 'react-router-dom';
import Login from './pages/Login';
import OrgDashboard from './pages/OrgDashboard';
import Profile from './pages/Profile';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import ProtectedRoute from './components/ProtectedRoute';
import CompanyDashboard from './pages/CompanyDashboard';
import EmployeeDashboard from './pages/EmployeeDashboard';
import AdminProfile from './pages/AdminProfile';
import { AuthProvider } from './contexts/AuthContext';
import RolesList from './pages/RolesList';
import SuperAdminLayout from './components/layout/SuperAdminLayout';
import PermissionGate from './components/PermissionGate';
import ErrorBoundary from './components/ErrorBoundary';
import { Toaster } from 'react-hot-toast';
import { BreadcrumbProvider } from './contexts/BreadcrumbContext';
import { UnsavedChangesProvider } from './contexts/UnsavedChangesContext';
import GlobalBlocker from './components/shared/GlobalBlocker';

const router = createBrowserRouter([
  {
    element: (
      <>
        <GlobalBlocker />
        <Outlet />
      </>
    ),
    children: [
      { path: '/login', element: <Login /> },
      {
        path: '/superadmin',
        element: (
          <ProtectedRoute allowedRoles={['ROLE_SUPER_ADMIN']}>
            <SuperAdminLayout />
          </ProtectedRoute>
        ),
        children: [
          { path: 'organizations', element: <SuperAdminDashboard /> },
          {
            path: 'roles',
            element: (
              <PermissionGate permission="role.view">
                <RolesList />
              </PermissionGate>
            ),
          },
        ],
      },
      { path: '/companydashboard/*', element: <ProtectedRoute><CompanyDashboard /></ProtectedRoute> },
      { path: '/employeedashboard/*', element: <ProtectedRoute><EmployeeDashboard /></ProtectedRoute> },
      { path: '/employeedashboard/profile', element: <ProtectedRoute><AdminProfile /></ProtectedRoute> },
      { path: '/orgdashboard/profile', element: <ProtectedRoute><Profile /></ProtectedRoute> },
      { path: '/orgdashboard/*', element: <ProtectedRoute><OrgDashboard /></ProtectedRoute> },
      { path: '*', element: <Navigate to="/login" replace /> },
    ],
  },
]);

function App() {
  return (
    <AuthProvider>
      <BreadcrumbProvider>
        <UnsavedChangesProvider>
          <Toaster position="top-right" />
          <ErrorBoundary>
            <RouterProvider router={router} />
          </ErrorBoundary>
        </UnsavedChangesProvider>
      </BreadcrumbProvider>
    </AuthProvider>
  );
}

export default App;
