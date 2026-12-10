import { api } from '../lib/api';

export type ServiceTier = 'TIER_1' | 'TIER_2' | 'TIER_3';
export type ServiceStatus = 'ACTIVE' | 'DEGRADED' | 'MAINTENANCE' | 'RETIRED';

export interface ServiceCatalogItem {
  id: string;
  companyId?: string;
  serviceCode: string;
  name: string;
  category?: string;
  ownerTeam?: string;
  tier: ServiceTier;
  status: ServiceStatus;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type ServiceCatalogPayload = Omit<ServiceCatalogItem, 'id' | 'companyId' | 'createdAt' | 'updatedAt'>;

export const ServiceCatalogService = {
  getAll: async (companyId: string): Promise<ServiceCatalogItem[]> => {
    if (!companyId) return [];
    return await api.get(`/admin/service-catalog?companyId=${companyId}`);
  },

  getById: async (id: string): Promise<ServiceCatalogItem> => {
    return await api.get(`/admin/service-catalog/${id}`);
  },

  create: async (companyId: string, data: Partial<ServiceCatalogPayload>): Promise<ServiceCatalogItem> => {
    return await api.post(`/admin/service-catalog?companyId=${companyId}`, data);
  },

  update: async (id: string, data: Partial<ServiceCatalogPayload>): Promise<ServiceCatalogItem> => {
    return await api.put(`/admin/service-catalog/${id}`, data);
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/admin/service-catalog/${id}`);
  },
};
