import { useState } from 'react';
import { Server, Plus, Search, Edit2, Trash2, X, ShieldAlert, CheckCircle2, Wrench } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { usePermissions } from '../../hooks/usePermissions';
import { useServiceCatalog } from '../../hooks/useServiceCatalog';
import {
  ServiceCatalogService,
  type ServiceCatalogItem,
  type ServiceStatus,
  type ServiceTier,
} from '../../services/serviceCatalog.service';
import CustomSelect from '@/components/ui/CustomSelect';
import FunkyLoader from '@/components/ui/FunkyLoader';

interface FormState {
  serviceCode: string;
  name: string;
  category: string;
  ownerTeam: string;
  tier: ServiceTier;
  status: ServiceStatus;
  description: string;
}

const EMPTY_FORM: FormState = {
  serviceCode: '',
  name: '',
  category: 'Core Infrastructure',
  ownerTeam: '',
  tier: 'TIER_2',
  status: 'ACTIVE',
  description: '',
};

export default function ServiceCatalog() {
  const { selectedCompanyId: companyId } = useAuth();
  const { can } = usePermissions();
  const canManage = can('ticket.catalog.manage');
  const { services, loading, refresh } = useServiceCatalog();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterTier, setFilterTier] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ServiceCatalogItem | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);

  const openCreateModal = () => {
    setEditingItem(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (item: ServiceCatalogItem) => {
    setEditingItem(item);
    setForm({
      serviceCode: item.serviceCode || '',
      name: item.name || '',
      category: item.category || 'Core Infrastructure',
      ownerTeam: item.ownerTeam || '',
      tier: item.tier || 'TIER_2',
      status: item.status || 'ACTIVE',
      description: item.description || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) {
      toast.error('No company selected.');
      return;
    }
    if (!form.name.trim()) {
      toast.error('Service name is required.');
      return;
    }

    try {
      setIsSaving(true);
      const payload = {
        serviceCode: form.serviceCode.trim() || undefined,
        name: form.name.trim(),
        category: form.category.trim(),
        ownerTeam: form.ownerTeam.trim(),
        tier: form.tier,
        status: form.status,
        description: form.description.trim(),
      };

      if (editingItem) {
        await ServiceCatalogService.update(editingItem.id, payload);
        toast.success('Service updated successfully');
      } else {
        await ServiceCatalogService.create(companyId, payload);
        toast.success('Service added to catalog');
      }
      setModalOpen(false);
      await refresh();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save service');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (item: ServiceCatalogItem) => {
    if (!window.confirm(`Remove "${item.name}" (${item.serviceCode}) from the service catalog?`)) {
      return;
    }
    try {
      await ServiceCatalogService.delete(item.id);
      toast.success('Service removed');
      await refresh();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete service');
    }
  };

  const filtered = services.filter((s) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.serviceCode.toLowerCase().includes(q) ||
      (s.ownerTeam || '').toLowerCase().includes(q) ||
      (s.category || '').toLowerCase().includes(q);
    const matchesTier = filterTier === 'ALL' || s.tier === filterTier;
    const matchesStatus = filterStatus === 'ALL' || s.status === filterStatus;
    return matchesSearch && matchesTier && matchesStatus;
  });

  const renderTierBadge = (tier: ServiceTier) => {
    switch (tier) {
      case 'TIER_1':
        return <span className="inline-flex px-2 py-0.5 text-[11px] font-semibold rounded-sm text-red-700 bg-red-50 border border-red-200">Tier 1 — Mission Critical</span>;
      case 'TIER_2':
        return <span className="inline-flex px-2 py-0.5 text-[11px] font-semibold rounded-sm text-amber-700 bg-amber-50 border border-amber-200">Tier 2 — Business Important</span>;
      default:
        return <span className="inline-flex px-2 py-0.5 text-[11px] font-semibold rounded-sm text-blue-700 bg-blue-50 border border-blue-200">Tier 3 — Standard</span>;
    }
  };

  const renderStatusBadge = (status: ServiceStatus) => {
    switch (status) {
      case 'ACTIVE':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-sm text-emerald-700 bg-emerald-50 border border-emerald-200">
            <CheckCircle2 size={12} /> Active
          </span>
        );
      case 'DEGRADED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-sm text-red-700 bg-red-50 border border-red-200">
            <ShieldAlert size={12} /> Degraded
          </span>
        );
      case 'MAINTENANCE':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-sm text-amber-700 bg-amber-50 border border-amber-200">
            <Wrench size={12} /> Maintenance
          </span>
        );
      default:
        return <span className="inline-flex px-2 py-0.5 text-[11px] font-semibold rounded-sm text-gray-600 bg-gray-100 border border-gray-300">Retired</span>;
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
            <Server size={24} className="text-primary dark:text-secondary" />
            Service Catalog &amp; Affected Applications
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Register monitored business applications, infrastructure tiers, and owning response teams.
          </p>
        </div>
        {canManage && (
          <button
            onClick={openCreateModal}
            className="shrink-0 px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-sm text-sm font-medium transition-colors shadow-sm flex items-center gap-2"
          >
            <Plus size={16} /> Add Service
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-[#181a1f] border border-gray-200 dark:border-white/10 rounded-sm shadow-sm flex flex-col sm:flex-row items-center gap-4 p-4">
        <div className="relative flex-1 min-w-[240px] w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
          <input
            type="text"
            placeholder="Search by service name, code, category, or owner team..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-sm text-sm focus:outline-none focus:ring-1 focus:ring-primary text-gray-900 dark:text-white"
          />
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="w-44">
            <CustomSelect
              value={filterTier}
              onChange={setFilterTier}
              options={[
                { label: 'All Tiers', value: 'ALL' },
                { label: 'Tier 1 (Critical)', value: 'TIER_1' },
                { label: 'Tier 2 (Important)', value: 'TIER_2' },
                { label: 'Tier 3 (Standard)', value: 'TIER_3' },
              ]}
            />
          </div>
          <div className="w-44">
            <CustomSelect
              value={filterStatus}
              onChange={setFilterStatus}
              options={[
                { label: 'All Statuses', value: 'ALL' },
                { label: 'Active', value: 'ACTIVE' },
                { label: 'Degraded', value: 'DEGRADED' },
                { label: 'Maintenance', value: 'MAINTENANCE' },
                { label: 'Retired', value: 'RETIRED' },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <FunkyLoader variant="section" message="Loading Service Catalog..." />
      ) : (
        <div className="bg-white dark:bg-[#181a1f] border border-gray-200 dark:border-white/10 rounded-sm shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8F9FC] dark:bg-black/20 border-b border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-400 font-semibold text-[12px] uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3">Code</th>
                  <th className="px-6 py-3">Application / Service</th>
                  <th className="px-6 py-3">Category</th>
                  <th className="px-6 py-3">Owner Team</th>
                  <th className="px-6 py-3">Tier</th>
                  <th className="px-6 py-3">Status</th>
                  {canManage && <th className="px-6 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={canManage ? 7 : 6} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
                      No catalog services match your filter criteria.
                    </td>
                  </tr>
                ) : (
                  filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50/70 dark:hover:bg-white/5 transition-colors">
                      <td className="px-6 py-3.5 font-mono text-xs font-semibold text-primary dark:text-secondary whitespace-nowrap">
                        {item.serviceCode}
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="font-semibold text-gray-900 dark:text-white">{item.name}</div>
                        {item.description && (
                          <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-1 max-w-md">
                            {item.description}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-gray-600 dark:text-gray-300 whitespace-nowrap">
                        {item.category || 'General'}
                      </td>
                      <td className="px-6 py-3.5 text-gray-600 dark:text-gray-300 whitespace-nowrap">
                        {item.ownerTeam || 'Unassigned'}
                      </td>
                      <td className="px-6 py-3.5 whitespace-nowrap">{renderTierBadge(item.tier)}</td>
                      <td className="px-6 py-3.5 whitespace-nowrap">{renderStatusBadge(item.status)}</td>
                      {canManage && (
                        <td className="px-6 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => openEditModal(item)}
                              className="p-1.5 text-gray-500 hover:text-primary hover:bg-primary/10 rounded-sm transition-colors"
                              title="Edit Service"
                            >
                              <Edit2 size={15} />
                            </button>
                            <button
                              onClick={() => handleDelete(item)}
                              className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-sm transition-colors"
                              title="Delete Service"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#181a1f] border border-gray-200 dark:border-white/10 rounded-lg shadow-xl w-full max-w-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-white/10 flex items-center justify-between bg-gray-50/70 dark:bg-white/[0.02]">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                {editingItem ? 'Edit Service Catalog Item' : 'Add Service Catalog Item'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-full"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase mb-1">
                    Service Code
                  </label>
                  <input
                    type="text"
                    value={form.serviceCode}
                    onChange={(e) => setForm({ ...form, serviceCode: e.target.value })}
                    placeholder="Auto-generated if blank (e.g. SVC-IAM-01)"
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-sm text-sm text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase mb-1">
                    Service Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Customer API Gateway"
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-sm text-sm text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="e.g. Core Infrastructure"
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-sm text-sm text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase mb-1">
                    Owner Team
                  </label>
                  <input
                    type="text"
                    value={form.ownerTeam}
                    onChange={(e) => setForm({ ...form, ownerTeam: e.target.value })}
                    placeholder="e.g. Platform SRE"
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-sm text-sm text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase mb-1">
                    Criticality Tier
                  </label>
                  <CustomSelect
                    value={form.tier}
                    onChange={(val) => setForm({ ...form, tier: val as ServiceTier })}
                    options={[
                      { label: 'Tier 1 — Mission Critical', value: 'TIER_1' },
                      { label: 'Tier 2 — Business Important', value: 'TIER_2' },
                      { label: 'Tier 3 — Standard', value: 'TIER_3' },
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase mb-1">
                    Status
                  </label>
                  <CustomSelect
                    value={form.status}
                    onChange={(val) => setForm({ ...form, status: val as ServiceStatus })}
                    options={[
                      { label: 'Active', value: 'ACTIVE' },
                      { label: 'Degraded', value: 'DEGRADED' },
                      { label: 'Maintenance', value: 'MAINTENANCE' },
                      { label: 'Retired', value: 'RETIRED' },
                    ]}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe service scope, SLA targets, and dependencies..."
                  className="w-full px-3 py-2 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-sm text-sm text-gray-900 dark:text-white resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5 rounded-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 bg-primary hover:bg-primary-dark text-white text-sm font-medium rounded-sm disabled:opacity-60"
                >
                  {isSaving ? 'Saving...' : editingItem ? 'Save Changes' : 'Create Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
