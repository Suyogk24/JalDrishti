import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useRBAC, USER_ROLES } from "@/hooks/use-rbac";
import { AdminRoute, AgentRoute, CommunityRoute } from "@/components/route-protection";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import CommunityDashboard from "@/pages/community-dashboard";
import AgentDashboard from "@/pages/agent-dashboard";
import AdminDashboard from "@/pages/admin-dashboard";
import HamletMapping from "@/pages/hamlet-mapping";

function Router() {
  const { isAuthenticated, isLoading, user } = useRBAC();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <Switch>
      {isAuthenticated ? (
        <>
          <Route path="/" component={() => {
            // Redirect based on user role
            if (user?.role === USER_ROLES.ADMIN) {
              window.location.href = '/admin';
            } else if (user?.role === USER_ROLES.AGENT) {
              window.location.href = '/agent';
            } else {
              window.location.href = '/community';
            }
            return null;
          }} />
          <Route path="/community">
            <CommunityRoute>
              <CommunityDashboard />
            </CommunityRoute>
          </Route>
          <Route path="/agent">
            <AgentRoute>
              <AgentDashboard />
            </AgentRoute>
          </Route>
          <Route path="/admin">
            <AdminRoute>
              <AdminDashboard />
            </AdminRoute>
          </Route>
          <Route path="/admin/map-hamlets">
            <AdminRoute>
              <HamletMapping />
            </AdminRoute>
          </Route>
        </>
      ) : (
        <>
          <Route path="/" component={Landing} />
          <Route component={NotFound} />
        </>
      )}
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
