import { USER_ROLES, hasPermission, checkRole, type UserRole } from "@shared/rbac";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { onAuthStateChange } from "@/lib/firebase";
import { apiRequest } from "@/lib/queryClient";

interface User {
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  role: UserRole;
}

export function useAuth() {
  const [firebaseUser, setFirebaseUser] = useState<any>(null);
  const [isFirebaseLoading, setIsFirebaseLoading] = useState(true);
  const queryClient = useQueryClient();

  useEffect(() => {
    const unsubscribe = onAuthStateChange(async (user) => {
      setFirebaseUser(user);
      setIsFirebaseLoading(false);
      
      if (user) {
        try {
          const token = await user.getIdToken();
          apiRequest.defaults.headers.common['Authorization'] = `Bearer ${token}`;
          // Force refresh of any cached queries to use new auth
          queryClient.invalidateQueries();
        } catch (error) {
          console.error('Error getting ID token:', error);
          delete apiRequest.defaults.headers.common['Authorization'];
        }
      } else {
        delete apiRequest.defaults.headers.common['Authorization'];
        queryClient.clear();
      }
    });

    return () => unsubscribe();
  }, [queryClient]);

  const { data: user, isLoading: isUserLoading, error } = useQuery<User | null>({
    queryKey: ['/api/auth/user'],
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: false,
    enabled: !!firebaseUser, // Only fetch user data if Firebase user exists
  });

  const isLoading = isFirebaseLoading || (firebaseUser && isUserLoading);

  return {
    user,
    isLoading,
    isAuthenticated: !!firebaseUser && !!user,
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