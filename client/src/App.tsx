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
import RainfallDashboard from "@/pages/rainfall-dashboard";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      
      <Route path="/community">
        <CommunityDashboard />
      </Route>
      
      <Route path="/agent">
        <AgentDashboard />
      </Route>
      
      <Route path="/admin">
        <AdminDashboard />
      </Route>
      
      <Route path="/admin/map-hamlets">
        <HamletMapping />
      </Route>

      <Route path="/rainfall-dashboard">
        <RainfallDashboard />
      </Route>

      {/* Fallback route */}
      <Route component={NotFound} />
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
