import { useAuth } from '../contexts/AuthContext';

export function usePermissions() {
  const { user } = useAuth();

  const can = (permissionString: string): boolean => {
    if (!user) return false;
    if (user.roles?.includes('ROLE_SUPER_ADMIN') || user.roles?.includes('ROLE_ORG_ADMIN')) {
      return true;
    }
    if (user.roles?.includes('ROLE_COMPANY_ADMIN')) {
      if (
        permissionString.startsWith('ticket.') ||
        permissionString.startsWith('audit.') ||
        permissionString.startsWith('role.') ||
        permissionString.startsWith('user.')
      ) {
        return true;
      }
    }
    return user.effectivePermissions?.includes(permissionString) || false;
  };

  const hasRole = (roleName: string): boolean => {
    return !!user?.roles?.includes(roleName);
  };

  return { can, hasRole };
}
