import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { ServiceCatalogService, type ServiceCatalogItem } from '../services/serviceCatalog.service';

export function useServiceCatalog(overrideCompanyId?: string | null) {
  const { selectedCompanyId } = useAuth();
  const companyId = overrideCompanyId ?? selectedCompanyId;

  const [services, setServices] = useState<ServiceCatalogItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!companyId) {
      setServices([]);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const data = await ServiceCatalogService.getAll(companyId);
      setServices(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load service catalog');
      setServices([]);
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { services, loading, error, refresh };
}
