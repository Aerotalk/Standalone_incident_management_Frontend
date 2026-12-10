import { Routes, Route } from 'react-router-dom';
import DashboardLayout from '../components/layout/DashboardLayout';
import TicketDashboard from './tickets/TicketDashboard';
import TicketList from './tickets/TicketList';
import CreateTicket from './tickets/CreateTicket';
import IncidentDetail from './tickets/IncidentDetail';
import KnowledgeBase from './tickets/KnowledgeBase';
import ServiceCatalog from './tickets/ServiceCatalog';
import PermissionGate from '../components/PermissionGate';

function DefaultView() {
  return (
    <div className="bg-white dark:bg-[#181a1f] p-8 rounded-xl shadow-sm border border-gray-100 dark:border-white/5 animate-in fade-in duration-300">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
        Incident Self-Service Portal
      </h2>
      <p className="text-gray-500 dark:text-gray-400">
        Submit new incidents, track active tickets, inspect service status, and browse Knowledge Base guides from the sidebar.
      </p>
    </div>
  );
}

export default function EmployeeDashboard() {
  return (
    <DashboardLayout role="employee">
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
          path="/tickets/create"
          element={
            <PermissionGate permission="ticket.create">
              <CreateTicket />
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
          path="/tickets/:id"
          element={
            <PermissionGate permission="ticket.view">
              <IncidentDetail />
            </PermissionGate>
          }
        />
        <Route path="*" element={<DefaultView />} />
      </Routes>
    </DashboardLayout>
  );
}
