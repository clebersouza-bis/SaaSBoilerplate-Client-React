import {
  useAuthStore,
  hasPermission as hasPermissionState,
  hasAnyPermission as hasAnyPermissionState,
  hasAllPermissions as hasAllPermissionsState,
} from '../stores/auth.store';

export function usePermissions() {
  const permissions = useAuthStore((state) => state.user?.permissions || []);

  return {
    permissions,
    hasPermission: hasPermissionState,
    hasAnyPermission: hasAnyPermissionState,
    hasAllPermissions: hasAllPermissionsState,
  };
}
