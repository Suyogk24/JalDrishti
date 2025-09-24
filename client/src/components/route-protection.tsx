import { useEffect } from "react";
import { useRBAC, USER_ROLES, type UserRole } from "@/hooks/use-rbac";
import { useToast } from "@/hooks/use-toast";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: UserRole | UserRole[];
  fallbackPath?: string;
  showToast?: boolean;
}

export function ProtectedRoute({ 
  children, 
  requiredRole, 
  fallbackPath = "/api/login",
  showToast = true 
}: ProtectedRouteProps) {
  const { isLoading, isAuthenticated, canAccessRoute, user } = useRBAC();
  const { toast } = useToast();

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      if (showToast) {
        toast({
          title: "Authentication Required",
          description: "Please log in to access this page",
          variant: "destructive",
        });
      }
      setTimeout(() => {
        window.location.href = fallbackPath;
      }, 500);
      return;
    }

    if (requiredRole && !canAccessRoute(requiredRole)) {
      if (showToast) {
        toast({
          title: "Unauthorized Access",
          description: `This page requires ${Array.isArray(requiredRole) ? requiredRole.join(' or ') : requiredRole} role`,
          variant: "destructive",
        });
      }
      setTimeout(() => {
        window.location.href = "/"; // Redirect to landing page
      }, 500);
      return;
    }
  }, [isLoading, isAuthenticated, canAccessRoute, requiredRole, toast, fallbackPath, showToast]);

  // Show loading while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Don't render content if not authenticated or authorized
  if (!isAuthenticated || (requiredRole && !canAccessRoute(requiredRole))) {
    return null;
  }

  return <>{children}</>;
}

// Specific role-based protection components
export function AdminRoute({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute requiredRole={USER_ROLES.ADMIN}>
      {children}
    </ProtectedRoute>
  );
}

export function AgentRoute({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute requiredRole={[USER_ROLES.AGENT, USER_ROLES.ADMIN]}>
      {children}
    </ProtectedRoute>
  );
}

export function CommunityRoute({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute requiredRole={[USER_ROLES.COMMUNITY, USER_ROLES.AGENT, USER_ROLES.ADMIN]}>
      {children}
    </ProtectedRoute>
  );
}

// Permission-based component visibility
interface PermissionGateProps {
  children: React.ReactNode;
  permission?: keyof typeof import('@shared/rbac').PERMISSIONS;
  requiredRole?: UserRole | UserRole[];
  fallback?: React.ReactNode;
}

export function PermissionGate({ children, permission, requiredRole, fallback = null }: PermissionGateProps) {
  const { hasPermission, canAccessRoute } = useRBAC();

  const hasAccess = permission ? hasPermission(permission) : requiredRole ? canAccessRoute(requiredRole) : true;

  return hasAccess ? <>{children}</> : <>{fallback}</>;
}