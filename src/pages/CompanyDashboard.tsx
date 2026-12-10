import DashboardLayout from '../components/layout/DashboardLayout';
import { LayoutGrid } from 'lucide-react';
import { Routes, Route } from 'react-router-dom';
import CompanyProfile from './CompanyProfile';
import AdminProfile from './AdminProfile';
import RolesList from './RolesList';
import CompanyUsersList from './CompanyUsersList';
import AuditLogsPage from './AuditLogsPage';
import PermissionGate from '../components/PermissionGate';
import TicketDashboard from './tickets/TicketDashboard';
import TicketList from './tickets/TicketList';
import KnowledgeBase from './tickets/KnowledgeBase';
import ServiceCatalog from './tickets/ServiceCatalog';
import CreateIncident from './tickets/CreateIncident';
import IncidentDetail from './tickets/IncidentDetail';
import TicketReport from './tickets/TicketReport';
import TicketAdmin from './tickets/TicketAdmin';

function DefaultView() {
  return (
    <div className="w-full h-[calc(100vh-8rem)] bg-white dark:bg-[#181a1f] border border-gray-200 dark:border-white/5 rounded-sm shadow-sm flex flex-col items-center justify-center p-8 text-center">
      <div className="w-16 h-16 bg-gray-50 dark:bg-white/5 rounded-full flex items-center justify-center mb-6">
        <LayoutGrid size={28} className="text-primary dark:text-secondary" />
      </div>
      <h2 className="text-xl font-semibold text-gray-900 dark:text-white tracking-tight mb-2">
        Incident Management Dashboard
      </h2>
      <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto text-sm leading-relaxed">
        Select an Incident Management section from the sidebar to triage tickets, manage the Service Catalog, browse Knowledge Base runbooks, or review Audit Logs.
      </p>
    </div>
  );
}

export default function CompanyDashboard() {
  return (
    <DashboardLayout role="company">
      <Routes>
        <Route
          path="/"
          element={
            <PermissionGate permission="ticket.view">
              <TicketDashboard />
            </PermissionGate>
          }
        />
        <Route
          path="/tickets"
          element={
            <PermissionGate permission="ticket.view">
              <TicketList />
            </PermissionGate>
          }
        />
        <Route
          path="/tickets/kb"
          element={
            <PermissionGate permission="ticket.kb.view">
              <KnowledgeBase />
            </PermissionGate>
          }
        />
        <Route
          path="/tickets/catalog"
          element={
            <PermissionGate permission="ticket.catalog.view">
              <ServiceCatalog />
            </PermissionGate>
          }
        />
        <Route
          path="/tickets/create"
          element={
            <PermissionGate permission="ticket.create">
              <CreateIncident />
            </PermissionGate>
          }
        />
        <Route
          path="/tickets/:id"
          element={
            <PermissionGate permission="ticket.view">
              <IncidentDetail />
            </PermissionGate>
          }
        />
        <Route
          path="/tickets/:id/report"
          element={
            <PermissionGate permission="ticket.view">
              <TicketReport />
            </PermissionGate>
          }
        />
        <Route
          path="/admin"
          element={
            <PermissionGate permission="ticket.catalog.manage">
              <TicketAdmin />
            </PermissionGate>
          }
        />
        <Route path="/account" element={<CompanyProfile />} />
        <Route path="/profile" element={<AdminProfile />} />
        <Route
          path="/roles"
          element={
            <PermissionGate permission="role.view">
              <RolesList />
            </PermissionGate>
          }
        />
        <Route
          path="/users"
          element={
            <PermissionGate permission="user.view">
              <CompanyUsersList />
            </PermissionGate>
          }
        />
        <Route
          path="/audit-logs"
          element={
            <PermissionGate permission="audit.view">
              <AuditLogsPage />
            </PermissionGate>
          }
        />
        <Route path="*" element={<DefaultView />} />
      </Routes>
    </DashboardLayout>
  );
}
