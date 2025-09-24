// Role-Based Access Control (RBAC) System
export const USER_ROLES = {
  COMMUNITY: 'community',
  AGENT: 'agent', 
  ADMIN: 'admin'
} as const;

export type UserRole = typeof USER_ROLES[keyof typeof USER_ROLES];

// Define permissions for each role  
export const PERMISSIONS: Record<string, UserRole[]> = {
  // Hamlet permissions
  CREATE_HAMLET: [USER_ROLES.ADMIN],
  VIEW_HAMLET: [USER_ROLES.COMMUNITY, USER_ROLES.AGENT, USER_ROLES.ADMIN],
  
  // Water Asset permissions  
  CREATE_WATER_ASSET: [USER_ROLES.AGENT, USER_ROLES.ADMIN],
  UPDATE_WATER_ASSET: [USER_ROLES.AGENT, USER_ROLES.ADMIN],
  VIEW_WATER_ASSET: [USER_ROLES.COMMUNITY, USER_ROLES.AGENT, USER_ROLES.ADMIN],
  
  // Problem Report permissions
  CREATE_PROBLEM_REPORT: [USER_ROLES.COMMUNITY, USER_ROLES.AGENT, USER_ROLES.ADMIN],
  UPDATE_PROBLEM_REPORT: [USER_ROLES.AGENT, USER_ROLES.ADMIN],
  VIEW_ALL_PROBLEM_REPORTS: [USER_ROLES.ADMIN],
  VIEW_OWN_PROBLEM_REPORTS: [USER_ROLES.COMMUNITY, USER_ROLES.AGENT, USER_ROLES.ADMIN],
  
  // Water Quality Test permissions
  CREATE_WATER_QUALITY_TEST: [USER_ROLES.AGENT, USER_ROLES.ADMIN],
  VIEW_WATER_QUALITY_TEST: [USER_ROLES.COMMUNITY, USER_ROLES.AGENT, USER_ROLES.ADMIN],
  
  // Prediction permissions
  CREATE_PREDICTION: [USER_ROLES.ADMIN],
  VIEW_PREDICTION: [USER_ROLES.COMMUNITY, USER_ROLES.AGENT, USER_ROLES.ADMIN],
  
  // Task permissions
  CREATE_TASK: [USER_ROLES.ADMIN],
  UPDATE_TASK: [USER_ROLES.AGENT, USER_ROLES.ADMIN],
  VIEW_ALL_TASKS: [USER_ROLES.ADMIN],
  VIEW_ASSIGNED_TASKS: [USER_ROLES.AGENT, USER_ROLES.ADMIN],
  
  // Dashboard permissions
  ACCESS_COMMUNITY_DASHBOARD: [USER_ROLES.COMMUNITY, USER_ROLES.AGENT, USER_ROLES.ADMIN],
  ACCESS_AGENT_DASHBOARD: [USER_ROLES.AGENT, USER_ROLES.ADMIN],
  ACCESS_ADMIN_DASHBOARD: [USER_ROLES.ADMIN],
  
  // Management permissions
  MANAGE_USERS: [USER_ROLES.ADMIN],
  VIEW_ANALYTICS: [USER_ROLES.ADMIN],
} as const;

// Utility functions for permission checking
export function hasPermission(userRole: UserRole, permission: keyof typeof PERMISSIONS): boolean {
  return PERMISSIONS[permission].includes(userRole);
}

export function requirePermission(userRole: UserRole, permission: keyof typeof PERMISSIONS): void {
  if (!hasPermission(userRole, permission)) {
    throw new Error(`Access denied: ${userRole} role does not have ${permission} permission`);
  }
}

export function checkRole(userRole: UserRole, allowedRoles: UserRole[]): boolean {
  return allowedRoles.includes(userRole);
}

export function requireRole(userRole: UserRole, allowedRoles: UserRole[]): void {
  if (!checkRole(userRole, allowedRoles)) {
    throw new Error(`Access denied: ${userRole} role is not authorized`);
  }
}

// Role hierarchy utilities
export function getRoleLevel(role: UserRole): number {
  switch (role) {
    case USER_ROLES.COMMUNITY: return 1;
    case USER_ROLES.AGENT: return 2; 
    case USER_ROLES.ADMIN: return 3;
    default: return 0;
  }
}

export function hasMinimumRole(userRole: UserRole, minimumRole: UserRole): boolean {
  return getRoleLevel(userRole) >= getRoleLevel(minimumRole);
}