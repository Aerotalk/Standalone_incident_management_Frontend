"use no memo";
import { useState, useEffect } from 'react';
import { useFormContext, Controller } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import CustomSelect from '@/components/ui/CustomSelect';
import { useServiceCatalog } from '@/hooks/useServiceCatalog';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';

import { rolesService, type Role } from '@/services/roles.service';

interface Props {
  readOnly?: boolean;
}

export default function TicketFormSection({ readOnly }: Props) {
  const { register, formState: { errors }, control, watch } = useFormContext();
  const [activeTab, setActiveTab] = useState('General');

  const { services, loading: servicesLoading } = useServiceCatalog();
  const { selectedCompanyId } = useAuth();

  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);

  const selectedAssignmentGroup = watch('assignmentGroup');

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
    { label: '-- Select Affected Service --', value: '' },
    ...services.map(s => ({ label: `${s.serviceCode} - ${s.name}`, value: s.id }))
  ];

  const ROLE_OPTIONS = roles.map(r => {
    const rawName = r.roleName || r.description || '';
    const cleanLabel = rawName.replace(/^ROLE_/, '').replace(/_/g, ' ');
    return { label: cleanLabel, value: rawName };
  });

  const ASSIGNMENT_GROUP_OPTIONS = ROLE_OPTIONS.length > 0 ? ROLE_OPTIONS : [
    { label: 'L1 Support', value: 'L1 Support' },
    { label: 'L2 Support', value: 'L2 Support' },
    { label: 'Development', value: 'Development' },
    { label: 'Database Admin', value: 'Database Admin' }
  ];

  const filteredUsers = users.filter(u => {
    if (!selectedAssignmentGroup) return true;
    const userRoles = u.userRoles || u.roles || [];
    return userRoles.some((ur: any) => {
      const rName = typeof ur === 'string' ? ur : (ur.role?.roleName || ur.roleName || ur.name || '');
      const rId = typeof ur === 'object' ? (ur.role?.id || ur.id) : '';
      return rName === selectedAssignmentGroup || 
             rId === selectedAssignmentGroup ||
             rName.replace(/^ROLE_/, '') === selectedAssignmentGroup ||
             rName.replace(/^ROLE_/, '').replace(/_/g, ' ').toLowerCase() === selectedAssignmentGroup.toLowerCase();
    });
  });

  const targetUsers = (selectedAssignmentGroup && filteredUsers.length > 0) ? filteredUsers : users;
  const USER_OPTIONS = targetUsers.map(u => ({ label: u.username || u.email, value: u.id || u.username }));

  const tabs = ['General', 'Categorization', 'Resolution', 'System Info'];

  const labelClass = 'block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1';
  const fieldClass = (hasError: boolean) => 
    `w-full px-3 py-2 bg-white dark:bg-[#0f1115] border rounded-sm text-sm text-gray-900 dark:text-white ` +
    `focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors appearance-none ` +
    `disabled:opacity-60 disabled:cursor-not-allowed ` +
    (hasError ? 'border-red-500' : 'border-gray-300 dark:border-white/10');

  return (
    <div className="space-y-6">
      
      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-white/10 gap-6">
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`pb-2 text-sm font-semibold uppercase tracking-wider transition-colors relative ${
              activeTab === tab ? 'text-primary dark:text-secondary' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
            }`}
          >
            {tab}
            {activeTab === tab && (
              <div className="absolute bottom-0 left-0 w-full h-0.5 bg-primary dark:bg-secondary" />
            )}
          </button>
        ))}
      </div>
      
      {/* Tab Contents */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        {activeTab === 'General' && (
          <>
            <div className="md:col-span-2">
              <label className={labelClass}>Short Description</label>
              <Input type="text" {...register('shortDescription')} disabled={readOnly} />
            </div>

            <div>
              <label className={labelClass}>Affected Service / Application</label>
              <div className={readOnly ? 'opacity-80 pointer-events-none' : ''}>
                <Controller
                  name="serviceCatalogId"
                  control={control}
                  render={({ field }) => (
                    <CustomSelect 
                      value={field.value || ''} 
                      onChange={field.onChange} 
                      options={SERVICE_OPTIONS} 
                      isLoading={servicesLoading}
                      loadingText="Loading services..."
                    />
                  )}
                />
              </div>
              {errors.serviceCatalogId && <p className="text-red-500 text-xs mt-1">{errors.serviceCatalogId.message as string}</p>}
            </div>

            <div>
              <label className={labelClass}>State</label>
              <Input type="text" {...register('state')} disabled={readOnly} placeholder="e.g. Open, In Progress" />
            </div>

            <div>
              <label className={labelClass}>Reported By</label>
              <div className={readOnly ? 'opacity-80 pointer-events-none' : ''}>
                <Controller
                  name="reportedBy"
                  control={control}
                  render={({ field }) => (
                    <CustomSelect value={field.value || ''} onChange={field.onChange} options={[{label: 'Select User', value: ''}, ...USER_OPTIONS]} />
                  )}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Contact Email</label>
              <Input type="email" {...register('contactEmail')} disabled={readOnly} />
            </div>

            <div>
              <label className={labelClass}>Contact Number</label>
              <Input type="text" {...register('contactNumber')} disabled={readOnly} />
            </div>

            <div>
              <label className={labelClass}>Customer / Department Organization</label>
              <Input type="text" {...register('customerCompany')} disabled={readOnly} placeholder="e.g. Platform Operations" />
            </div>

            <div className="md:col-span-2">
              <label className={labelClass}>Description</label>
              <textarea {...register('description')} disabled={readOnly} rows={4} className={fieldClass(!!errors.description)} />
            </div>
          </>
        )}

        {activeTab === 'Categorization' && (
          <>
            <div><label className={labelClass}>Module</label><Input type="text" {...register('module')} disabled={readOnly} /></div>
            <div><label className={labelClass}>Category</label><Input type="text" {...register('category')} disabled={readOnly} /></div>
            <div><label className={labelClass}>Sub Category</label><Input type="text" {...register('subCategory')} disabled={readOnly} /></div>
            <div>
              <label className={labelClass}>Assignment Group (Role)</label>
              <div className={readOnly ? 'opacity-80 pointer-events-none' : ''}>
                <Controller
                  name="assignmentGroup"
                  control={control}
                  render={({ field }) => (
                    <CustomSelect 
                      value={field.value || ''} 
                      onChange={field.onChange} 
                      options={[{label: 'Select Role / Group', value: ''}, ...ASSIGNMENT_GROUP_OPTIONS]} 
                    />
                  )}
                />
              </div>
            </div>
            <div>
              <label className={labelClass}>Assigned To</label>
              <div className={readOnly ? 'opacity-80 pointer-events-none' : ''}>
                <Controller
                  name="assignedTo"
                  control={control}
                  render={({ field }) => (
                    <CustomSelect value={field.value || ''} onChange={field.onChange} options={[{label: 'Unassigned', value: ''}, ...USER_OPTIONS]} />
                  )}
                />
              </div>
            </div>
            <div><label className={labelClass}>Impact</label><Input type="text" {...register('impact')} disabled={readOnly} /></div>
            <div><label className={labelClass}>Urgency</label><Input type="text" {...register('urgency')} disabled={readOnly} /></div>
            <div>
              <label className={labelClass}>Priority</label>
              <Controller
                name="priority"
                control={control}
                render={({ field }) => (
                  <CustomSelect 
                    value={field.value || ''} 
                    onChange={field.onChange} 
                    options={[
                      {label: 'P1 - Critical', value: 'P1'},
                      {label: 'P2', value: 'P2'},
                      {label: 'P3', value: 'P3'},
                      {label: 'P4', value: 'P4'}
                    ]} 
                  />
                )}
              />
            </div>
            <div><label className={labelClass}>Incident Type</label><Input type="text" {...register('incidentType')} disabled={readOnly} /></div>
            <div><label className={labelClass}>Severity</label><Input type="text" {...register('severity')} disabled={readOnly} /></div>
            <div><label className={labelClass}>Business Service</label><Input type="text" {...register('businessService')} disabled={readOnly} /></div>
            <div><label className={labelClass}>Configuration Item (CI)</label><Input type="text" {...register('configurationItem')} disabled={readOnly} /></div>
            <div className="flex items-center gap-2 mt-4">
              <input type="checkbox" {...register('isMajorIncident')} disabled={readOnly} id="major-incident" className="w-4 h-4 text-primary focus:ring-primary" />
              <label htmlFor="major-incident" className="text-sm font-medium text-gray-700 dark:text-gray-300">Is Major Incident</label>
            </div>
          </>
        )}

        {activeTab === 'Resolution' && (
          <>
            <div><label className={labelClass}>SLA Policy</label><Input type="text" {...register('slaPolicy')} disabled={readOnly} /></div>
            <div><label className={labelClass}>Resolution Code</label><Input type="text" {...register('resolutionCode')} disabled={readOnly} /></div>
            <div><label className={labelClass}>Escalation Level</label><Input type="text" {...register('escalationLevel')} disabled={readOnly} /></div>
            <div><label className={labelClass}>Duplicate Of</label><Input type="text" {...register('duplicateOf')} disabled={readOnly} /></div>
            
            <div className="md:col-span-2">
              <label className={labelClass}>Resolution Notes</label>
              <textarea {...register('resolutionNotes')} disabled={readOnly} rows={3} className={fieldClass(false)} />
            </div>
            <div className="md:col-span-2">
              <label className={labelClass}>Root Cause</label>
              <textarea {...register('rootCause')} disabled={readOnly} rows={3} className={fieldClass(false)} />
            </div>
            <div className="md:col-span-2">
              <label className={labelClass}>Work Notes (Internal)</label>
              <textarea {...register('workNotes')} disabled={readOnly} rows={3} className={fieldClass(false)} />
            </div>
            <div className="md:col-span-2">
              <label className={labelClass}>Customer Comments</label>
              <textarea {...register('customerComments')} disabled={readOnly} rows={3} className={fieldClass(false)} />
            </div>
          </>
        )}

        {activeTab === 'System Info' && (
          <>
            <div><label className={labelClass}>Browser</label><Input type="text" {...register('browser')} disabled={readOnly} /></div>
            <div><label className={labelClass}>Operating System</label><Input type="text" {...register('operatingSystem')} disabled={readOnly} /></div>
            <div><label className={labelClass}>Device Type</label><Input type="text" {...register('deviceType')} disabled={readOnly} /></div>
            <div><label className={labelClass}>IP Address</label><Input type="text" {...register('ipAddress')} disabled={readOnly} /></div>
            <div><label className={labelClass}>Environment</label><Input type="text" {...register('environment')} disabled={readOnly} /></div>
            <div><label className={labelClass}>Location</label><Input type="text" {...register('location')} disabled={readOnly} /></div>
          </>
        )}

      </div>
    </div>
  );
}

