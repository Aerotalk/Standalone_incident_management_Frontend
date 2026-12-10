import { formStyles } from '@/components/ui/form-styles';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useReturnNavigation } from '../../hooks/useReturnNavigation';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ticketSchema, type TicketFormValues, TicketService } from '../../services/ticket.service';
import type { ServiceCatalogItem } from '../../services/serviceCatalog.service';
import { useAuth } from '../../contexts/AuthContext';
import { useBreadcrumbs } from '../../hooks/useBreadcrumbs';
import { useServiceCatalog } from '../../hooks/useServiceCatalog';
import toast from 'react-hot-toast';
import { ArrowLeft, Save, Building2, Server, ShieldCheck, Layers } from 'lucide-react';
import { rolesService, type Role } from '../../services/roles.service';
import { api } from '../../lib/api';
import CustomSelect from '@/components/ui/CustomSelect';
import CustomDateTimePicker from '@/components/ui/CustomDateTimePicker';

export default function CreateIncident() {
  const { navigateBack } = useReturnNavigation();
  const navigate = useNavigate();
  const { selectedCompanyId: companyId, user } = useAuth();

  useBreadcrumbs([
    { label: 'Incident Management', path: '/companydashboard/tickets' },
    { label: 'New Incident' },
  ]);

  const { services, loading: servicesLoading } = useServiceCatalog();
  const [selectedServiceData, setSelectedServiceData] = useState<ServiceCatalogItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [roles, setRoles] = useState<Role[]>([]);
  const [users, setUsers] = useState<any[]>([]);

  const { register, handleSubmit, control, watch, setValue, formState: { errors } } = useForm<TicketFormValues>({
    resolver: zodResolver(ticketSchema),
    defaultValues: {
      serviceCatalogId: '',
      state: 'New',
      priority: 'P4',
      impact: 'Low',
      urgency: 'Low',
      reportedBy: user?.username || '',
      contactEmail: user?.email || '',
    },
  });

  const watchServiceCatalogId = watch('serviceCatalogId');
  const watchImpact = watch('impact');
  const watchUrgency = watch('urgency');
  const watchAssignmentGroup = watch('assignmentGroup');

  useEffect(() => {
    rolesService.getAllRoles().then((data: any) => {
      setRoles(Array.isArray(data) ? data : (data?.content || []));
    }).catch(() => {});
    api.get('/admin/users').then((data: any) => {
      setUsers(Array.isArray(data) ? data : (data?.content || []));
    }).catch(() => {});
  }, [companyId]);

  useEffect(() => {
    if (watchServiceCatalogId) {
      const svc = services.find((s) => s.id === watchServiceCatalogId) || null;
      setSelectedServiceData(svc);
      if (svc) {
        setValue('businessService', svc.name);
        if (svc.ownerTeam && !watchAssignmentGroup) {
          setValue('assignmentGroup', svc.ownerTeam);
        }
      }
    } else {
      setSelectedServiceData(null);
    }
  }, [watchServiceCatalogId, services, setValue, watchAssignmentGroup]);

  useEffect(() => {
    if (watchImpact === 'High' && watchUrgency === 'High') setValue('priority', 'P1');
    else if (watchImpact === 'High' || watchUrgency === 'High') setValue('priority', 'P2');
    else if (watchImpact === 'Medium' || watchUrgency === 'Medium') setValue('priority', 'P3');
    else setValue('priority', 'P4');
  }, [watchImpact, watchUrgency, setValue]);

  const onSubmit = async (data: TicketFormValues) => {
    try {
      setIsSubmitting(true);
      if (!companyId) throw new Error('No company ID');

      const payload: any = { ...data };
      if (!payload.serviceCatalogId) {
        delete payload.serviceCatalogId;
      }
      if (payload.dueDate) {
        try {
          payload.dueDate = new Date(payload.dueDate).toISOString();
        } catch {
          // keep original if unparseable
        }
      }

      const newTicket = await TicketService.create(companyId, payload);
      toast.success('Incident created successfully');
      navigate(`/companydashboard/tickets/${newTicket.id}`);
    } catch (err: any) {
      console.error('Incident creation failed:', err);
      toast.error(err?.message || 'Failed to create incident');
    } finally {
      setIsSubmitting(false);
    }
  };

  const serviceOptions = [
    { label: '-- General / No Specific Service --', value: '' },
    ...services.map((s) => ({ label: `${s.serviceCode} - ${s.name}`, value: s.id })),
  ];

  const roleOptions = roles.map((r) => {
    const rawName = r.roleName || r.description || '';
    const cleanLabel = rawName.replace(/^ROLE_/, '').replace(/_/g, ' ');
    return { label: cleanLabel, value: rawName };
  });

  const assignmentGroupOptions = roleOptions.length > 0 ? roleOptions : [
    { label: 'L1 Service Desk', value: 'L1 Service Desk' },
    { label: 'L2 Platform SRE', value: 'L2 Platform SRE' },
    { label: 'SecOps & IAM', value: 'SecOps & IAM' },
    { label: 'Database Engineering', value: 'Database Engineering' },
  ];

  const filteredUsers = users.filter((u) => {
    if (!watchAssignmentGroup) return true;
    const userRoles = u.userRoles || u.roles || [];
    return userRoles.some((ur: any) => {
      const rName = typeof ur === 'string' ? ur : (ur.role?.roleName || ur.roleName || ur.name || '');
      const rId = typeof ur === 'object' ? (ur.role?.id || ur.id) : '';
      return rName === watchAssignmentGroup ||
        rId === watchAssignmentGroup ||
        rName.replace(/^ROLE_/, '') === watchAssignmentGroup ||
        rName.replace(/^ROLE_/, '').replace(/_/g, ' ').toLowerCase() === watchAssignmentGroup.toLowerCase();
    });
  });

  const targetUsers = (watchAssignmentGroup && filteredUsers.length > 0) ? filteredUsers : users;
  const assignToOptions = targetUsers.map((u) => ({ label: u.username || u.email, value: u.username || u.id }));

  return (
    <div className="max-w-[1400px] mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigateBack('/companydashboard/tickets')}
            className="w-8 h-8 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-500 hover:bg-gray-50 transition-colors"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">Create Incident</h1>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => navigateBack('/companydashboard/tickets')}
            className="px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-sm text-sm font-medium hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit(onSubmit)}
            disabled={isSubmitting}
            className="px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-sm text-sm font-medium flex items-center gap-2 disabled:opacity-50"
          >
            {isSubmitting ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            ) : <Save size={16} />}
            Create Incident
          </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left Form Area */}
        <div className="flex-1 space-y-6">
          {/* Step 1: Affected Application / Service Selection */}
          <div className="bg-white dark:bg-[#181a1f] border border-gray-200 dark:border-white/10 rounded-sm shadow-sm">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-white/10 bg-[#F8F9FC] dark:bg-white/[0.02] rounded-t-sm">
              <h2 className="text-[15px] font-semibold text-gray-800 dark:text-white">
                1. Affected Application &amp; Organization
              </h2>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={formStyles.label}>Affected Application / Service (Optional)</label>
                <Controller
                  name="serviceCatalogId"
                  control={control}
                  render={({ field }) => (
                    <CustomSelect
                      options={serviceOptions}
                      value={field.value || ''}
                      onChange={field.onChange}
                      isLoading={servicesLoading}
                      loadingText="Loading service catalog..."
                    />
                  )}
                />
              </div>
              <div>
                <label className={formStyles.label}>Customer / Department Organization</label>
                <input
                  type="text"
                  {...register('customerCompany')}
                  placeholder="e.g. Platform Operations, Enterprise IT"
                  className="w-full px-3 py-2 bg-white dark:bg-black/20 border border-gray-300 dark:border-white/10 rounded-sm text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                />
              </div>
            </div>
          </div>

          {/* Step 2: Incident Information */}
          <div className="bg-white dark:bg-[#181a1f] border border-gray-200 dark:border-white/10 rounded-sm shadow-sm">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-white/10 bg-[#F8F9FC] dark:bg-white/[0.02] rounded-t-sm">
              <h2 className="text-[15px] font-semibold text-gray-800 dark:text-white">2. Incident Information</h2>
            </div>
            <div className="p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className={formStyles.label}>Category</label>
                  <Controller
                    name="category"
                    control={control}
                    render={({ field }) => (
                      <CustomSelect
                        options={[
                          { label: 'Software', value: 'Software' },
                          { label: 'Security', value: 'Security' },
                          { label: 'Network', value: 'Network' },
                          { label: 'Hardware', value: 'Hardware' },
                          { label: 'Database', value: 'Database' },
                        ]}
                        value={field.value || ''}
                        onChange={field.onChange}
                      />
                    )}
                  />
                </div>
                <div>
                  <label className={formStyles.label}>Subcategory</label>
                  <Controller
                    name="subCategory"
                    control={control}
                    render={({ field }) => (
                      <CustomSelect
                        options={[
                          { label: 'Authentication / SSO', value: 'Authentication / SSO' },
                          { label: 'Performance / Latency', value: 'Performance / Latency' },
                          { label: 'Service Outage', value: 'Service Outage' },
                          { label: 'Bug / Defect', value: 'Bug / Defect' },
                          { label: 'Access Request', value: 'Access Request' },
                        ]}
                        value={field.value || ''}
                        onChange={field.onChange}
                      />
                    )}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                  <label className={formStyles.label}>Impact</label>
                  <Controller
                    name="impact"
                    control={control}
                    render={({ field }) => (
                      <CustomSelect
                        options={[
                          { label: 'Low', value: 'Low' },
                          { label: 'Medium', value: 'Medium' },
                          { label: 'High', value: 'High' },
                        ]}
                        value={field.value || ''}
                        onChange={field.onChange}
                      />
                    )}
                  />
                </div>
                <div>
                  <label className={formStyles.label}>Urgency</label>
                  <Controller
                    name="urgency"
                    control={control}
                    render={({ field }) => (
                      <CustomSelect
                        options={[
                          { label: 'Low', value: 'Low' },
                          { label: 'Medium', value: 'Medium' },
                          { label: 'High', value: 'High' },
                        ]}
                        value={field.value || ''}
                        onChange={field.onChange}
                      />
                    )}
                  />
                </div>
                <div>
                  <label className={formStyles.label}>Priority (Auto-calculated)</label>
                  <Controller
                    name="priority"
                    control={control}
                    render={({ field }) => (
                      <CustomSelect
                        options={[
                          { label: 'P1 - Critical', value: 'P1' },
                          { label: 'P2 - High', value: 'P2' },
                          { label: 'P3 - Moderate', value: 'P3' },
                          { label: 'P4 - Low', value: 'P4' },
                        ]}
                        value={field.value || ''}
                        onChange={field.onChange}
                      />
                    )}
                  />
                </div>
              </div>

              <div>
                <label className={formStyles.label}>Short Description <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  {...register('shortDescription')}
                  placeholder="Brief summary of the incident"
                  className="w-full px-3 py-2 bg-white dark:bg-black/20 border border-gray-300 dark:border-white/10 rounded-sm text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                />
                {errors.shortDescription && (
                  <p className="text-red-500 text-xs mt-1">{errors.shortDescription.message}</p>
                )}
              </div>

              <div>
                <label className={formStyles.label}>Detailed Description</label>
                <textarea
                  {...register('description')}
                  rows={5}
                  placeholder="Provide steps to reproduce, error codes, or impacted endpoints..."
                  className="w-full px-3 py-2 bg-white dark:bg-black/20 border border-gray-300 dark:border-white/10 rounded-sm text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary resize-none"
                />
              </div>
            </div>
          </div>

          {/* Step 3: Assignment & SLA */}
          <div className="bg-white dark:bg-[#181a1f] border border-gray-200 dark:border-white/10 rounded-sm shadow-sm">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-white/10 bg-[#F8F9FC] dark:bg-white/[0.02] rounded-t-sm">
              <h2 className="text-[15px] font-semibold text-gray-800 dark:text-white">3. Assignment &amp; SLA</h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                  <label className={formStyles.label}>Assignment Group</label>
                  <Controller
                    name="assignmentGroup"
                    control={control}
                    render={({ field }) => (
                      <CustomSelect
                        options={[{ label: 'Select Group / Role', value: '' }, ...assignmentGroupOptions]}
                        value={field.value || ''}
                        onChange={field.onChange}
                      />
                    )}
                  />
                </div>
                <div>
                  <label className={formStyles.label}>Assign To</label>
                  <Controller
                    name="assignedTo"
                    control={control}
                    render={({ field }) => (
                      <CustomSelect
                        options={[{ label: 'Unassigned', value: '' }, ...assignToOptions]}
                        value={field.value || ''}
                        onChange={field.onChange}
                      />
                    )}
                  />
                </div>
                <div>
                  <label className={formStyles.label}>Due Date</label>
                  <CustomDateTimePicker
                    name="dueDate"
                    placeholder="Pick a date"
                    withTime
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Sidebar - Service Context */}
        <div className="w-full lg:w-[350px] shrink-0 space-y-4">
          {!selectedServiceData ? (
            <div className="bg-gray-50 dark:bg-[#181a1f] border border-gray-200 dark:border-white/10 border-dashed rounded-sm p-8 text-center text-gray-500 dark:text-gray-400">
              <Server className="w-8 h-8 mx-auto mb-3 text-gray-400" />
              <p className="text-sm">
                Optionally pick an Affected Application / Service from the Service Catalog to view criticality tier, owner team, and operational status.
              </p>
            </div>
          ) : (
            <div className="bg-white dark:bg-[#181a1f] border border-primary/20 rounded-sm shadow-sm overflow-hidden">
              <div className="bg-primary/5 px-4 py-3 border-b border-primary/10">
                <h3 className="font-semibold text-primary dark:text-secondary text-sm flex items-center gap-2">
                  <Server size={15} /> Service Catalog Details
                </h3>
              </div>
              <div className="p-4 space-y-3 text-sm">
                <div>
                  <span className="text-gray-500 block text-xs">Service</span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {selectedServiceData.serviceCode} — {selectedServiceData.name}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block text-xs">Category</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <Layers size={14} className="text-gray-400" />
                    <span className="font-medium text-gray-900 dark:text-white">
                      {selectedServiceData.category || 'General'}
                    </span>
                  </div>
                </div>
                <div>
                  <span className="text-gray-500 block text-xs">Owner Team</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <Building2 size={14} className="text-gray-400" />
                    <span className="text-gray-900 dark:text-white">
                      {selectedServiceData.ownerTeam || 'Unassigned'}
                    </span>
                  </div>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-gray-100 dark:border-white/10">
                  <span className="text-gray-500 text-xs">Tier / Status</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-sm text-primary bg-primary/10">
                    <ShieldCheck size={12} /> {selectedServiceData.tier} • {selectedServiceData.status}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
