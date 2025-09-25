import { USER_ROLES, hasPermission, checkRole, type UserRole } from "@shared/rbac";
import { useQuery } from "@tanstack/react-query";

interface User {
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  role: UserRole;
}

export function useAuth() {
  // For Replit Auth, we use session-based authentication
  // No need for Firebase auth state management
  const { data: user, isLoading, error } = useQuery<User | null>({
    queryKey: ['/api/auth/user'],
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: false,
  });

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    error,
  };
}

export function useRBAC() {
  const { user, isLoading, isAuthenticated } = useAuth();

  const hasUserPermission = (permission: keyof typeof import('@shared/rbac').PERMISSIONS): boolean => {
    if (!user?.role) return false;
    return hasPermission(user.role, permission);
  };

  const hasUserRole = (allowedRoles: UserRole[]): boolean => {
    if (!user?.role) return false;
    return checkRole(user.role, allowedRoles);
  };

  const canAccessRoute = (requiredRole?: UserRole | UserRole[]): boolean => {
    if (!requiredRole) return isAuthenticated;
    if (!user?.role) return false;
    
    const allowedRoles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    return hasUserRole(allowedRoles);
  };

  return {
    user,
    isLoading,
    isAuthenticated,
    hasPermission: hasUserPermission,
    hasRole: hasUserRole,
    canAccessRoute,
    role: user?.role,
    isAdmin: user?.role === USER_ROLES.ADMIN,
    isAgent: user?.role === USER_ROLES.AGENT,
    isCommunity: user?.role === USER_ROLES.COMMUNITY,
  };
}

export { USER_ROLES };
export type { UserRole };