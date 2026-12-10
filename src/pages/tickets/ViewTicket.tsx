import { ArrowLeft, Save, RefreshCw, MessageSquare, UserPlus, FileText } from 'lucide-react';
import { useState, useEffect } from 'react';
import CustomSelect from '@/components/ui/CustomSelect';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { rolesService, type Role } from '@/services/roles.service';

const STATES = ['Open', 'In Progress', 'Closed'];

interface ViewTicketProps {
  ticket: any;
  onClose: () => void;
  onSave: (updatedTicket: any) => void;
}

export default function ViewTicket({ ticket, onClose, onSave }: ViewTicketProps) {
  const [formData, setFormData] = useState(ticket);
  const [impact, setImpact] = useState('2 - Significant/Large');
  const [urgency, setUrgency] = useState('2 - High');
  const [method, setMethod] = useState('Automated Alerting');
  const [majorState, setMajorState] = useState('-- None --');
  const [gtoc, setGtoc] = useState('No');

  const { selectedCompanyId } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);

  useEffect(() => {
    if (!selectedCompanyId) return;
    api.get('/admin/users').then((data: any) => {
      setUsers(Array.isArray(data) ? data : (data?.content || []));
    }).catch(() => {});
    rolesService.getAllRoles().then((data: any) => {
      setRoles(Array.isArray(data) ? data : (data?.content || []));
    }).catch(() => {});
  }, [selectedCompanyId]);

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
    if (!formData.assignmentGroup) return true;
    const userRoles = u.userRoles || u.roles || [];
    return userRoles.some((ur: any) => {
      const rName = typeof ur === 'string' ? ur : (ur.role?.roleName || ur.roleName || ur.name || '');
      const rId = typeof ur === 'object' ? (ur.role?.id || ur.id) : '';
      return rName === formData.assignmentGroup ||
        rId === formData.assignmentGroup ||
        rName.replace(/^ROLE_/, '') === formData.assignmentGroup ||
        rName.replace(/^ROLE_/, '').replace(/_/g, ' ').toLowerCase() === formData.assignmentGroup.toLowerCase();
    });
  });

  const targetUsers = (formData.assignmentGroup && filteredUsers.length > 0) ? filteredUsers : users;
  const USER_OPTIONS = [{ label: '-- Unassigned --', value: '' }, ...targetUsers.map((u) => ({ label: u.username || u.email, value: u.username || u.email }))];

  const handleStateChange = (newState: string) => {
    setFormData({ ...formData, status: newState });
  };

  const activeIndex = STATES.indexOf(formData.status) === -1 ? 0 : STATES.indexOf(formData.status);

  return (
    <div className="max-w-[1400px] mx-auto space-y-6 pb-12">
      {/* Header Actions */}
      <div className="flex items-center justify-between bg-white dark:bg-[#181a1f] p-4 rounded-xl shadow-sm border border-gray-100 dark:border-white/5">
        <div className="flex items-center gap-4">
          <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full transition-colors">
            <ArrowLeft size={20} className="text-gray-500" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">Incident - {formData.ticketNo || 'Unknown Incident'}</h1>
            <p className="text-sm text-gray-500">View: Incident Record</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button className="px-4 py-2 bg-gray-100 dark:bg-white/5 text-gray-700 dark:text-gray-300 rounded-sm text-sm font-medium hover:bg-gray-200 dark:hover:bg-white/10 flex items-center gap-2 transition-colors">
            <MessageSquare size={14} /> Discuss
          </button>
          <button className="px-4 py-2 bg-gray-100 dark:bg-white/5 text-gray-700 dark:text-gray-300 rounded-sm text-sm font-medium hover:bg-gray-200 dark:hover:bg-white/10 flex items-center gap-2 transition-colors">
            <UserPlus size={14} /> Follow
          </button>
          {formData.status === 'Closed' ? (
            <button
              onClick={() => handleStateChange('Open')}
              className="px-4 py-2 bg-primary text-white rounded-sm text-sm font-medium hover:bg-primary-dark flex items-center gap-2 transition-colors"
            >
              <RefreshCw size={14} /> Reopen
            </button>
          ) : (
            <>
              <button
                onClick={() => onSave(formData)}
                className="px-4 py-2 bg-gray-100 dark:bg-white/5 text-gray-700 dark:text-gray-300 rounded-sm text-sm font-medium hover:bg-gray-200 dark:hover:bg-white/10 transition-colors"
              >
                Update
              </button>
              <button
                onClick={() => onSave(formData)}
                className="px-4 py-2 bg-primary text-white rounded-sm text-sm font-medium hover:bg-primary-dark flex items-center gap-2 shadow-sm transition-colors"
              >
                <Save size={14} /> Save
              </button>
            </>
          )}
        </div>
      </div>

      {/* Chevron Progress Bar */}
      <div className="bg-white dark:bg-[#181a1f] p-4 rounded-xl shadow-sm border border-gray-100 dark:border-white/5">
        <div className="flex w-full h-10 bg-gray-50 dark:bg-white/5 rounded-sm overflow-hidden relative border border-gray-200 dark:border-white/10">
          {STATES.map((state, index) => {
            const isActive = state === formData.status;
            const isPassed = index < activeIndex;
            return (
              <div
                key={state}
                onClick={() => handleStateChange(state)}
                className={`flex-1 flex items-center justify-center text-sm font-medium cursor-pointer transition-all duration-300 relative z-10 select-none
                  ${isActive ? 'bg-primary text-white shadow-inner scale-105 z-20' :
                    isPassed ? 'bg-gray-200 dark:bg-white/10 text-gray-700 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-white/20' :
                    'text-gray-500 hover:bg-gray-200 dark:hover:bg-white/10'}`}
                style={{
                  clipPath: index === 0 ? 'polygon(0% 0%, 92% 0%, 100% 50%, 92% 100%, 0% 100%)' :
                    index === STATES.length - 1 ? 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%, 8% 50%)' :
                    'polygon(0% 0%, 92% 0%, 100% 50%, 92% 100%, 0% 100%, 8% 50%)',
                  marginLeft: index > 0 ? '-2%' : '0',
                }}
              >
                {state} {isPassed && <span className="ml-2">✓</span>}
              </div>
            );
          })}
        </div>
      </div>

      {/* Form Details */}
      <div className="bg-white dark:bg-[#181a1f] p-6 rounded-xl shadow-sm border border-gray-100 dark:border-white/5">
        <h2 className="text-sm font-bold text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-white/5 py-3 px-4 rounded-sm mb-6 flex items-center gap-2 border border-gray-200 dark:border-white/10">
          <FileText size={16} className="text-primary dark:text-secondary" /> General Summary - descriptions, priorities and assignments
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
          {/* Left Column */}
          <div className="space-y-5 text-sm">
            <div className="flex items-center gap-4">
              <label className="w-40 text-right text-gray-600 dark:text-gray-400 font-medium shrink-0">Number</label>
              <input type="text" disabled value={formData.ticketNo || 'Unknown Incident'} className="flex-1 px-3 py-2 bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-sm text-gray-500 cursor-not-allowed" />
            </div>
            <div className="flex items-center gap-4">
              <label className="w-40 text-right text-primary dark:text-secondary font-medium shrink-0">* Impact</label>
              <div className="flex-1">
                <CustomSelect
                  value={impact}
                  onChange={setImpact}
                  options={['2 - Significant/Large', '1 - High', '3 - Moderate/Limited']}
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label className="w-40 text-right text-primary dark:text-secondary font-medium shrink-0">* Urgency</label>
              <div className="flex-1">
                <CustomSelect
                  value={urgency}
                  onChange={setUrgency}
                  options={['2 - High', '1 - Critical', '3 - Medium']}
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label className="w-40 text-right text-gray-600 dark:text-gray-400 font-medium shrink-0">Priority</label>
              <input type="text" disabled value={formData.priority} className="flex-1 px-3 py-2 bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-sm text-gray-500 cursor-not-allowed" />
            </div>
            <div className="flex items-center gap-4">
              <label className="w-40 text-right text-primary dark:text-secondary font-medium shrink-0">* Customer / Dept</label>
              <div className="flex-1">
                <input
                  type="text"
                  value={formData.customerCompany || ''}
                  onChange={(e) => setFormData({ ...formData, customerCompany: e.target.value })}
                  placeholder="Enter requester organization or department"
                  className="w-full px-3 py-2 bg-white dark:bg-[#1f2229] border border-gray-300 dark:border-white/20 rounded-sm text-gray-900 dark:text-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label className="w-40 text-right text-primary dark:text-secondary font-medium shrink-0">* Method of Awareness</label>
              <div className="flex-1">
                <CustomSelect
                  value={method}
                  onChange={setMethod}
                  options={['Automated Alerting', 'User Reported']}
                />
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-5 text-sm">
            <div className="flex items-center gap-4">
              <label className="w-40 text-right text-gray-600 dark:text-gray-400 font-medium shrink-0">State</label>
              <div className="flex-1">
                <CustomSelect
                  value={formData.status}
                  onChange={handleStateChange}
                  options={STATES}
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label className="w-40 text-right text-gray-600 dark:text-gray-400 font-medium shrink-0">Opened</label>
              <input type="text" disabled value={formData.updated} className="flex-1 px-3 py-2 bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-sm text-gray-500 cursor-not-allowed" />
            </div>
            <div className="flex items-center gap-4">
              <label className="w-40 text-right text-gray-600 dark:text-gray-400 font-medium shrink-0">Major incident state</label>
              <div className="flex-1 opacity-80 pointer-events-none">
                <CustomSelect
                  value={majorState}
                  onChange={setMajorState}
                  options={['-- None --']}
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label className="w-40 text-right text-primary dark:text-secondary font-medium shrink-0">* Assignment group</label>
              <div className="flex-1">
                <CustomSelect
                  value={formData.assignmentGroup || ''}
                  onChange={(val) => setFormData({ ...formData, assignmentGroup: val })}
                  options={[{ label: '-- Select Role / Group --', value: '' }, ...ASSIGNMENT_GROUP_OPTIONS]}
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label className="w-40 text-right text-primary dark:text-secondary font-medium shrink-0">* Assigned to</label>
              <div className="flex-1">
                <CustomSelect
                  value={formData.assigned}
                  onChange={(val) => setFormData({ ...formData, assigned: val })}
                  options={USER_OPTIONS}
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label className="w-40 text-right text-primary dark:text-secondary font-medium shrink-0">* Bridge Engaged?</label>
              <div className="flex-1">
                <CustomSelect
                  value={gtoc}
                  onChange={setGtoc}
                  options={['No', 'Yes']}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Full Width Fields */}
        <div className="mt-8 space-y-5 text-sm">
          <div className="flex items-start gap-4">
            <label className="w-40 text-right text-primary dark:text-secondary font-medium pt-2 shrink-0">* Short description</label>
            <input type="text" value={formData.subject} onChange={(e) => setFormData({ ...formData, subject: e.target.value })} className="flex-1 px-3 py-2 bg-white dark:bg-[#1f2229] border border-gray-300 dark:border-white/20 rounded-sm text-gray-900 dark:text-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary" />
          </div>
          <div className="flex items-start gap-4">
            <label className="w-40 text-right text-gray-600 dark:text-gray-400 font-medium pt-2 shrink-0">Detailed description</label>
            <textarea rows={6} value={formData.description || ''} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="flex-1 px-3 py-2 bg-white dark:bg-[#1f2229] border border-gray-300 dark:border-white/20 rounded-sm text-gray-900 dark:text-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"></textarea>
          </div>
        </div>
      </div>
    </div>
  );
}
