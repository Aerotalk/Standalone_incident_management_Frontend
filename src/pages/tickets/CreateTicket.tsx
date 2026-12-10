import { formStyles } from '@/components/ui/form-styles';
import { ArrowLeft } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import CustomSelect from '@/components/ui/CustomSelect';
import { useAuth } from '@/contexts/AuthContext';
import { useServiceCatalog } from '@/hooks/useServiceCatalog';
import { TicketService } from '@/services/ticket.service';
import { api } from '@/lib/api';
import { rolesService, type Role } from '@/services/roles.service';

interface CreateTicketProps {
  onCancel?: () => void;
  onSubmit?: (ticket: any) => void;
}

export default function CreateTicket({ onCancel, onSubmit }: CreateTicketProps) {
  const { selectedCompanyId, user } = useAuth();
  const navigate = useNavigate();
  const { services, loading: servicesLoading } = useServiceCatalog();

  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [assignmentGroup, setAssignmentGroup] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!selectedCompanyId) return;
    api.get('/admin/users').then((data: any) => {
      setUsers(Array.isArray(data) ? data : (data?.content || []));
    }).catch(() => {});
    rolesService.getAllRoles().then((data: any) => {
      setRoles(Array.isArray(data) ? data : (data?.content || []));
    }).catch(() => {});
  }, [selectedCompanyId]);

  const SERVICE_OPTIONS = [
    { label: '-- Select Affected Service (Optional) --', value: '' },
    ...services.map((s) => ({ label: `${s.serviceCode} - ${s.name}`, value: s.id })),
  ];

  const ROLE_OPTIONS = roles.map((r) => {
    const rawName = r.roleName || r.description || '';
    const cleanLabel = rawName.replace(/^ROLE_/, '').replace(/_/g, ' ');
    return { label: cleanLabel, value: rawName };
  });

  const ASSIGNMENT_GROUP_OPTIONS = ROLE_OPTIONS.length > 0 ? ROLE_OPTIONS : [
    { label: 'L1 Service Desk', value: 'L1 Service Desk' },
    { label: 'L2 Platform SRE', value: 'L2 Platform SRE' },
    { label: 'SecOps & IAM', value: 'SecOps & IAM' },
    { label: 'Database Engineering', value: 'Database Engineering' },
  ];

  const filteredUsers = users.filter((u) => {
    if (!assignmentGroup) return true;
    const userRoles = u.userRoles || u.roles || [];
    return userRoles.some((ur: any) => {
      const rName = typeof ur === 'string' ? ur : (ur.role?.roleName || ur.roleName || ur.name || '');
      const rId = typeof ur === 'object' ? (ur.role?.id || ur.id) : '';
      return rName === assignmentGroup ||
        rId === assignmentGroup ||
        rName.replace(/^ROLE_/, '') === assignmentGroup ||
        rName.replace(/^ROLE_/, '').replace(/_/g, ' ').toLowerCase() === assignmentGroup.toLowerCase();
    });
  });

  const targetUsers = (assignmentGroup && filteredUsers.length > 0) ? filteredUsers : users;
  const USER_OPTIONS = [{ label: '-- Unassigned --', value: '' }, ...targetUsers.map((u) => ({ label: u.username || u.email, value: u.username || u.email }))];

  const [customerCompany, setCustomerCompany] = useState('');
  const [serviceCatalogId, setServiceCatalogId] = useState('');
  const [location, setLocation] = useState('');
  const [shortDesc, setShortDesc] = useState('');
  const [description, setDescription] = useState('');
  const [workNotes, setWorkNotes] = useState('');
  const [priority, setPriority] = useState('P4');
  const [urgency, setUrgency] = useState('3 - Low');
  const [state, setState] = useState('New');
  const [assignedTo, setAssignedTo] = useState('');
  const [category, setCategory] = useState('Software');
  const [contactType, setContactType] = useState('Self-service');

  const handleSubmit = async () => {
    if (!shortDesc.trim()) {
      toast.error('Short description is required.');
      return;
    }

    if (onSubmit) {
      onSubmit({
        shortDescription: shortDesc.trim(),
        customerCompany: customerCompany.trim() || 'Internal Department',
        serviceCatalogId: serviceCatalogId || undefined,
        priority,
        urgency,
        state,
        assignedTo: assignedTo || undefined,
        assignmentGroup: assignmentGroup || undefined,
        category,
        source: contactType,
        location,
        description,
        workNotes,
      });
      return;
    }

    if (!selectedCompanyId) {
      toast.error('No company context selected.');
      return;
    }

    try {
      setIsSubmitting(true);
      await TicketService.create(selectedCompanyId, {
        shortDescription: shortDesc.trim(),
        customerCompany: customerCompany.trim() || 'Internal Department',
        serviceCatalogId: serviceCatalogId || undefined,
        priority,
        urgency,
        state,
        assignedTo: assignedTo || undefined,
        assignmentGroup: assignmentGroup || undefined,
        reportedBy: user?.username || user?.email || 'Portal User',
        contactEmail: user?.email || undefined,
        category,
        source: contactType,
        location: location || undefined,
        description: description || undefined,
        workNotes: workNotes || undefined,
      });
      toast.success('Incident submitted successfully');
      navigate(-1);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to submit incident');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto space-y-4 pb-12 text-sm">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-200 dark:border-white/10 pb-4">
        <div className="flex items-center gap-4">
          {onCancel && (
            <button onClick={onCancel} className="p-1.5 hover:bg-gray-100 dark:hover:bg-white/5 rounded-sm text-gray-500 transition-colors">
              <ArrowLeft size={18} />
            </button>
          )}
          <h1 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <span className="text-gray-500 font-normal">Incident</span>
            <span>Submit New Record</span>
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="px-4 py-1.5 bg-primary hover:bg-primary-dark text-white rounded-sm font-medium transition-colors text-xs disabled:opacity-60"
          >
            {isSubmitting ? 'Submitting...' : 'Submit Incident'}
          </button>
          {onCancel && (
            <button
              onClick={onCancel}
              className="px-4 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-white/5 dark:hover:bg-white/10 text-gray-800 dark:text-gray-200 rounded-sm font-medium transition-colors border border-gray-200 dark:border-white/10 text-xs"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* Form Container */}
      <div className="bg-white dark:bg-[#181a1f] p-6 rounded-sm shadow-sm border border-gray-200 dark:border-white/10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-4">
          {/* Left Column */}
          <div className="space-y-4">
            <div className="flex items-center">
              <label className={formStyles.label}>Customer / Department</label>
              <div className="flex-1">
                <input
                  type="text"
                  value={customerCompany}
                  onChange={(e) => setCustomerCompany(e.target.value)}
                  placeholder="e.g. Engineering, Enterprise Customer"
                  className="w-full border border-gray-300 dark:border-white/10 px-2.5 py-1.5 outline-none focus:border-primary bg-white dark:bg-[#181a1f] rounded-sm text-gray-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex items-center">
              <label className={formStyles.label}>Affected Service</label>
              <div className="flex-1">
                <CustomSelect
                  value={serviceCatalogId}
                  onChange={setServiceCatalogId}
                  options={SERVICE_OPTIONS}
                  isLoading={servicesLoading}
                  loadingText="Loading services..."
                />
              </div>
            </div>

            <div className="flex items-center">
              <label className={formStyles.label}>Location</label>
              <div className="flex-1">
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. EU-West, HQ, Remote"
                  className="w-full border border-gray-300 dark:border-white/10 px-2.5 py-1.5 outline-none focus:border-primary bg-white dark:bg-[#181a1f] rounded-sm text-gray-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex items-center">
              <label className={formStyles.label}><span className="text-red-500 mr-1">*</span>Category</label>
              <div className="flex-1">
                <CustomSelect
                  value={category}
                  onChange={setCategory}
                  options={[
                    { label: 'Software', value: 'Software' },
                    { label: 'Security', value: 'Security' },
                    { label: 'Network', value: 'Network' },
                    { label: 'Hardware', value: 'Hardware' },
                    { label: 'Database', value: 'Database' },
                  ]}
                />
              </div>
            </div>

            <div className="flex items-center">
              <label className={formStyles.label}>Priority</label>
              <div className="flex-1">
                <CustomSelect
                  value={priority}
                  onChange={setPriority}
                  options={[
                    { label: 'P1 - Critical', value: 'P1' },
                    { label: 'P2 - High', value: 'P2' },
                    { label: 'P3 - Moderate', value: 'P3' },
                    { label: 'P4 - Low', value: 'P4' },
                  ]}
                />
              </div>
            </div>

            <div className="flex items-center">
              <label className={formStyles.label}>Urgency</label>
              <div className="flex-1">
                <CustomSelect
                  value={urgency}
                  onChange={setUrgency}
                  options={[
                    { label: '1 - High', value: '1 - High' },
                    { label: '2 - Medium', value: '2 - Medium' },
                    { label: '3 - Low', value: '3 - Low' },
                  ]}
                />
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-4">
            <div className="flex items-center">
              <label className={formStyles.label}>Opened by</label>
              <div className="flex-1">
                <input
                  type="text"
                  readOnly
                  value={user?.username || user?.email || 'Portal User'}
                  className="w-full border border-gray-300 dark:border-white/10 bg-gray-50 dark:bg-black/20 px-2.5 py-1.5 outline-none rounded-sm text-gray-800 dark:text-gray-300"
                />
              </div>
            </div>

            <div className="flex items-center">
              <label className={formStyles.label}>Contact type</label>
              <div className="flex-1">
                <CustomSelect
                  value={contactType}
                  onChange={setContactType}
                  options={[
                    { label: 'Self-service', value: 'Self-service' },
                    { label: 'Email', value: 'Email' },
                    { label: 'Phone', value: 'Phone' },
                    { label: 'Monitoring Alert', value: 'Monitoring Alert' },
                  ]}
                />
              </div>
            </div>

            <div className="flex items-center">
              <label className={formStyles.label}>State</label>
              <div className="flex-1">
                <CustomSelect
                  value={state}
                  onChange={setState}
                  options={[
                    { label: 'New', value: 'New' },
                    { label: 'In Progress', value: 'In Progress' },
                    { label: 'On Hold', value: 'On Hold' },
                    { label: 'Resolved', value: 'Resolved' },
                    { label: 'Closed', value: 'Closed' },
                  ]}
                />
              </div>
            </div>

            <div className="flex items-center">
              <label className={formStyles.label}>Assignment group</label>
              <div className="flex-1">
                <CustomSelect
                  value={assignmentGroup}
                  onChange={setAssignmentGroup}
                  options={[{ label: '-- Select Role / Group --', value: '' }, ...ASSIGNMENT_GROUP_OPTIONS]}
                />
              </div>
            </div>

            <div className="flex items-center">
              <label className={formStyles.label}>Assigned to</label>
              <div className="flex-1">
                <CustomSelect value={assignedTo} onChange={setAssignedTo} options={USER_OPTIONS} />
              </div>
            </div>
          </div>
        </div>

        {/* Full Width Fields */}
        <div className="mt-6 space-y-4">
          <div className="flex items-center">
            <label className={formStyles.label}><span className="text-red-500 mr-1">*</span>Short description</label>
            <div className="flex-1">
              <input
                type="text"
                value={shortDesc}
                onChange={(e) => setShortDesc(e.target.value)}
                placeholder="Brief summary of the issue"
                className="w-full border border-gray-300 dark:border-white/10 px-2.5 py-1.5 outline-none focus:border-primary bg-white dark:bg-[#181a1f] rounded-sm text-gray-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex items-start">
            <label className="w-40 text-right pr-4 pt-1.5 text-gray-600 dark:text-gray-400 text-xs">
              Description
            </label>
            <div className="flex-1">
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe symptoms, timeline, and affected users..."
                className="w-full border border-gray-300 dark:border-white/10 px-2.5 py-1.5 outline-none focus:border-primary bg-white dark:bg-[#181a1f] rounded-sm resize-y text-gray-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex items-start">
            <label className="w-40 text-right pr-4 pt-1.5 text-gray-600 dark:text-gray-400 text-xs">Work notes</label>
            <div className="flex-1">
              <textarea
                rows={3}
                value={workNotes}
                onChange={(e) => setWorkNotes(e.target.value)}
                placeholder="Internal triage or diagnostic notes..."
                className="w-full border border-gray-300 dark:border-white/10 px-2.5 py-1.5 outline-none focus:border-primary bg-[#fffdef] dark:bg-yellow-900/10 rounded-sm resize-y text-gray-900 dark:text-white"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
