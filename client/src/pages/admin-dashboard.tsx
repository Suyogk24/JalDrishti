import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { Navigation } from "@/components/navigation";
import { MapComponent } from "@/components/map-component";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { WaterAsset, ProblemReport, Prediction } from "@shared/schema";

export default function AdminDashboard() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Redirect if not authenticated or insufficient permissions
  useEffect(() => {
    if (!isLoading && (!isAuthenticated || (user && user.role !== 'admin'))) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, user, toast]);

  // Fetch dashboard stats
  const { data: stats, isLoading: statsLoading } = useQuery<{
    totalHamlets: number;
    totalWaterAssets: number;
    pendingReports: number;
    activePredictions: number;
  }>({
    queryKey: ["/api/dashboard/stats"],
    enabled: !!user && user.role === 'admin',
  });

  // Fetch all data for admin
  const { data: waterAssets = [] } = useQuery<WaterAsset[]>({
    queryKey: ["/api/water-assets"],
    enabled: !!user,
  });

  const { data: problemReports = [] } = useQuery<ProblemReport[]>({
    queryKey: ["/api/problem-reports"],
    enabled: !!user,
  });

  const { data: predictions = [] } = useQuery<Prediction[]>({
    queryKey: ["/api/predictions"],
    enabled: !!user,
  });

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const recentReports = problemReports.slice(0, 5);
  const activePredictions = predictions.filter((p) => p.isActive).slice(0, 3);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "bg-error text-white";
      case "medium": return "bg-warning text-white";
      case "low": return "bg-secondary text-white";
      default: return "bg-gray-500 text-white";
    }
  };

  const getAlertLevelColor = (level: string) => {
    switch (level) {
      case "critical": return "border-red-500 bg-red-50";
      case "high": return "border-red-400 bg-red-50";
      case "medium": return "border-yellow-400 bg-yellow-50";
      case "low": return "border-blue-400 bg-blue-50";
      default: return "border-gray-400 bg-gray-50";
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation currentRole="admin" />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Dashboard Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="card-elevated">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <i className="fas fa-map-marked-alt text-primary text-xl"></i>
              </div>
              <h3 className="text-2xl font-bold text-gray-900" data-testid="text-total-hamlets">
                {statsLoading ? "..." : stats?.totalHamlets || 0}
              </h3>
              <p className="text-sm text-gray-600">गांव | Hamlets</p>
            </CardContent>
          </Card>

          <Card className="card-elevated">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <i className="fas fa-tint text-secondary text-xl"></i>
              </div>
              <h3 className="text-2xl font-bold text-gray-900" data-testid="text-total-assets">
                {statsLoading ? "..." : stats?.totalWaterAssets || 0}
              </h3>
              <p className="text-sm text-gray-600">जल स्रोत | Water Assets</p>
            </CardContent>
          </Card>

          <Card className="card-elevated">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <i className="fas fa-exclamation-triangle text-warning text-xl"></i>
              </div>
              <h3 className="text-2xl font-bold text-gray-900" data-testid="text-pending-issues">
                {statsLoading ? "..." : stats?.pendingReports || 0}
              </h3>
              <p className="text-sm text-gray-600">लंबित मुद्दे | Pending Issues</p>
            </CardContent>
          </Card>

          <Card className="card-elevated">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <i className="fas fa-chart-line text-error text-xl"></i>
              </div>
              <h3 className="text-2xl font-bold text-gray-900" data-testid="text-ai-alerts">
                {statsLoading ? "..." : stats?.activePredictions || 0}
              </h3>
              <p className="text-sm text-gray-600">AI अलर्ट | AI Alerts</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Regional Map */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="card-elevated">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">
                    क्षेत्रीय मानचित्र | Regional Map
                  </h3>
                  <div className="flex items-center space-x-4">
                    <Button
                      onClick={() => window.location.href = '/admin/map-hamlets'}
                      variant="outline"
                      size="sm"
                      data-testid="button-map-hamlet"
                    >
                      <i className="fas fa-map-marker-alt mr-2"></i>
                      Map Hamlet
                    </Button>
                    <Tabs defaultValue="assets" className="w-auto">
                      <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="assets">Assets</TabsTrigger>
                        <TabsTrigger value="predictions">Predictions</TabsTrigger>
                        <TabsTrigger value="equity">Equity</TabsTrigger>
                      </TabsList>
                    </Tabs>
                  </div>
                </div>
                <MapComponent 
                  waterAssets={waterAssets}
                  userRole="admin"
                  height="400px"
                />
              </CardContent>
            </Card>

            {/* AI Predictions Panel */}
            <Card className="card-elevated">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold mb-4">
                  AI भविष्यवाणी | AI Predictions
                </h3>
                {activePredictions.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <i className="fas fa-robot text-4xl mb-4 text-gray-300"></i>
                    <p>कोई सक्रिय भविष्यवाणी नहीं | No active predictions</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {activePredictions.map((prediction) => (
                      <div 
                        key={prediction.id} 
                        className={`p-4 border rounded-lg ${getAlertLevelColor(prediction.alertLevel)}`}
                        data-testid={`prediction-item-${prediction.id}`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-2">
                            <i className={`fas ${
                              prediction.type === 'water-shortage' ? 'fa-exclamation-triangle' :
                              prediction.type === 'contamination' ? 'fa-flask' :
                              'fa-tools'
                            } text-${prediction.alertLevel === 'critical' ? 'red' : prediction.alertLevel === 'high' ? 'red' : prediction.alertLevel === 'medium' ? 'yellow' : 'blue'}-600`}></i>
                            <span className="font-medium">
                              {prediction.type === 'water-shortage' && 'जल संकट चेतावनी | Water Crisis Alert'}
                              {prediction.type === 'contamination' && 'गुणवत्ता चेतावनी | Quality Alert'}
                              {prediction.type === 'equipment-failure' && 'उपकरण विफलता | Equipment Failure'}
                            </span>
                          </div>
                          <span className="text-xs text-gray-600">
                            {prediction.confidence}% confidence
                          </span>
                        </div>
                        <p className="text-sm text-gray-700 mb-3">
                          {prediction.prediction}
                        </p>
                        <div className="flex space-x-2">
                          <Badge className="text-xs bg-error text-white">
                            Alert Level: {prediction.alertLevel}
                          </Badge>
                          <Button variant="outline" size="sm" data-testid={`button-view-prediction-${prediction.id}`}>
                            View Details
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Sidebar */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <Card className="card-elevated">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold mb-4">
                  त्वरित कार्य | Quick Actions
                </h3>
                <div className="space-y-3">
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    data-testid="button-export-reports"
                  >
                    <i className="fas fa-download text-primary mr-3"></i>
                    <span className="text-sm font-medium">Export Reports</span>
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    data-testid="button-manage-users"
                  >
                    <i className="fas fa-users text-primary mr-3"></i>
                    <span className="text-sm font-medium">Manage Users</span>
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    data-testid="button-assign-tasks"
                  >
                    <i className="fas fa-tasks text-primary mr-3"></i>
                    <span className="text-sm font-medium">Assign Tasks</span>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Recent Reports */}
            <Card className="card-elevated">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold mb-4">
                  हाल की रिपोर्ट्स | Recent Reports
                </h3>
                {recentReports.length === 0 ? (
                  <div className="text-center py-4 text-gray-500">
                    <i className="fas fa-inbox text-2xl mb-2 text-gray-300"></i>
                    <p className="text-sm">कोई रिपोर्ट नहीं | No recent reports</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {recentReports.map((report: any) => (
                      <div 
                        key={report.id} 
                        className="p-3 bg-gray-50 rounded-lg"
                        data-testid={`recent-report-${report.id}`}
                      >
                        <div className="flex items-center space-x-2 mb-1">
                          <span className={`status-indicator ${
                            report.status === 'resolved' ? 'bg-secondary' :
                            report.status === 'in-progress' ? 'bg-warning' :
                            'bg-error'
                          }`}></span>
                          <span className="font-medium text-sm">
                            {report.title}
                          </span>
                        </div>
                        <p className="text-xs text-gray-600">
                          {new Date(report.createdAt).toLocaleDateString('hi-IN')}
                        </p>
                        <div className="mt-1">
                          <Badge className={`text-xs ${getPriorityColor(report.priority)}`}>
                            {report.priority}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Equity Analysis */}
            <Card className="card-elevated">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold mb-4">
                  इक्विटी विश्लेषण | Equity Analysis
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">High Priority Areas</span>
                    <span className="font-semibold text-error" data-testid="text-equity-high">
                      0
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Medium Priority</span>
                    <span className="font-semibold text-warning" data-testid="text-equity-medium">
                      0
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Well Served</span>
                    <span className="font-semibold text-secondary" data-testid="text-equity-good">
                      {stats?.totalHamlets || 0}
                    </span>
                  </div>
                  <Button 
                    className="w-full bg-primary hover:bg-blue-700 text-white mt-4"
                    data-testid="button-view-heatmap"
                  >
                    View Heatmap
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
