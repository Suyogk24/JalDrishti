import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Navigation } from "@/components/navigation";\nimport { ManagementTables } from "./admin-dashboard-tables";
import { MapComponent } from "@/components/map-component";
import { apiRequest } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { WaterAsset, ProblemReport, Prediction, Task, User, Hamlet } from "@shared/schema";

const taskFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  assignedTo: z.string().min(1, "Agent assignment is required"),
  type: z.enum(["inspection", "maintenance", "testing", "survey"]),
  priority: z.enum(["low", "medium", "high"]),
  dueDate: z.string().optional()
});

const userFormSchema = z.object({
  email: z.string().email("Valid email required"),
  firstName: z.string().min(1, "First name required"),
  lastName: z.string().min(1, "Last name required"),
  role: z.enum(["community", "field_agent", "admin"])
});

export default function AdminDashboard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showTaskDialog, setShowTaskDialog] = useState(false);
  const [showUserDialog, setShowUserDialog] = useState(false);
  const [showTasksTable, setShowTasksTable] = useState(false);
  const [showUsersTable, setShowUsersTable] = useState(false);
  const [editingTask, setEditingTask] = useState<any>(null);
  const [editingUser, setEditingUser] = useState<any>(null);

  // Fetch dashboard stats
  const { data: stats, isLoading: statsLoading } = useQuery<{
    totalHamlets: number;
    totalWaterAssets: number;
    pendingReports: number;
    activePredictions: number;
  }>({
    queryKey: ["/api/dashboard/stats"],
  });

  // Optimized data fetching with stale-while-revalidate strategy
  const { data: waterAssets = [] } = useQuery<WaterAsset[]>({
    queryKey: ["/api/water-assets"],
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });

  const { data: problemReports = [] } = useQuery<ProblemReport[]>({
    queryKey: ["/api/problem-reports"],
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  const { data: predictions = [] } = useQuery<Prediction[]>({
    queryKey: ["/api/predictions"],
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  const { data: tasks = [] } = useQuery<Task[]>({
    queryKey: ["/api/tasks"],
    staleTime: 1 * 60 * 1000, // 1 minute
  });

  const { data: users = [] } = useQuery<User[]>({
    queryKey: ["/api/users"],
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const { data: hamlets = [] } = useQuery<any[]>({
    queryKey: ["/api/hamlets"],
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  const recentReports = problemReports.slice(0, 5);
  const activePredictions = predictions.filter((p) => p.isActive).slice(0, 3);
  const fieldAgents = users.filter(u => u.role === "field_agent");

  // Forms
  const taskForm = useForm({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: "",
      description: "",
      assignedTo: "",
      type: "inspection" as const,
      priority: "medium" as const,
      dueDate: ""
    }
  });

  const userForm = useForm({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      email: "",
      firstName: "",
      lastName: "",
      role: "community" as const
    }
  });

  // Mutations
  const createTaskMutation = useMutation({
    mutationFn: (data: any) => apiRequest.post("/api/tasks", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({ title: "Success", description: "Task created successfully" });
      setShowTaskDialog(false);
      taskForm.reset();
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to create task", variant: "destructive" });
    }
  });

  const updateTaskMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => apiRequest.patch(`/api/tasks/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({ title: "Success", description: "Task updated successfully" });
      setEditingTask(null);
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to update task", variant: "destructive" });
    }
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (id: string) => apiRequest.delete(`/api/tasks/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({ title: "Success", description: "Task deleted successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to delete task", variant: "destructive" });
    }
  });

  const createUserMutation = useMutation({
    mutationFn: (data: any) => apiRequest.post("/api/admin/users", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({ title: "Success", description: "User created successfully" });
      setShowUserDialog(false);
      userForm.reset();
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to create user", variant: "destructive" });
    }
  });

  const updateUserMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => apiRequest.patch(`/api/admin/users/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({ title: "Success", description: "User updated successfully" });
      setEditingUser(null);
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to update user", variant: "destructive" });
    }
  });

  const deleteUserMutation = useMutation({
    mutationFn: (id: string) => apiRequest.delete(`/api/admin/users/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({ title: "Success", description: "User deleted successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to delete user", variant: "destructive" });
    }
  });

  // Export function
  const handleExport = async () => {
    try {
      const response = await fetch("/api/admin/export");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'water_management_report.json';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast({ title: "Success", description: "Report exported successfully" });
    } catch (error) {
      toast({ title: "Error", description: "Failed to export report", variant: "destructive" });
    }
  };

  const onTaskSubmit = (data: any) => {
    const taskData = {
      ...data,
      dueDate: data.dueDate ? new Date(data.dueDate).toISOString() : undefined
    };
    createTaskMutation.mutate(taskData);
  };

  const onUserSubmit = (data: any) => {
    createUserMutation.mutate(data);
  };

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
                  hamlets={hamlets}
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
                    onClick={handleExport}
                  >
                    <i className="fas fa-download text-primary mr-3"></i>
                    <span className="text-sm font-medium">Export Reports</span>
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    data-testid="button-manage-users"
                    onClick={() => setShowUsersTable(!showUsersTable)}
                  >
                    <i className="fas fa-users text-primary mr-3"></i>
                    <span className="text-sm font-medium">Manage Users</span>
                  </Button>
                  
                  <Dialog open={showUserDialog} onOpenChange={setShowUserDialog}>
                    <DialogTrigger asChild>
                      <Button 
                        variant="outline" 
                        className="w-full justify-start"
                        size="sm"
                      >
                        <i className="fas fa-plus text-primary mr-2"></i>
                        <span className="text-xs">Add User</span>
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Add New User</DialogTitle>
                      </DialogHeader>
                      <Form {...userForm}>
                        <form onSubmit={userForm.handleSubmit(onUserSubmit)} className="space-y-4">
                          <FormField
                            control={userForm.control}
                            name="email"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Email</FormLabel>
                                <FormControl>
                                  <Input {...field} data-testid="input-user-email" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <div className="grid grid-cols-2 gap-4">
                            <FormField
                              control={userForm.control}
                              name="firstName"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>First Name</FormLabel>
                                  <FormControl>
                                    <Input {...field} data-testid="input-user-firstname" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={userForm.control}
                              name="lastName"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Last Name</FormLabel>
                                  <FormControl>
                                    <Input {...field} data-testid="input-user-lastname" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                          <FormField
                            control={userForm.control}
                            name="role"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Role</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                  <FormControl>
                                    <SelectTrigger data-testid="select-user-role">
                                      <SelectValue placeholder="Select role" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="community">Community User</SelectItem>
                                    <SelectItem value="field_agent">Field Agent</SelectItem>
                                    <SelectItem value="admin">Admin</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <div className="flex justify-end space-x-2">
                            <Button type="button" variant="outline" onClick={() => setShowUserDialog(false)}>Cancel</Button>
                            <Button type="submit" data-testid="button-create-user" disabled={createUserMutation.isPending}>
                              {createUserMutation.isPending ? "Creating..." : "Create User"}
                            </Button>
                          </div>
                        </form>
                      </Form>
                    </DialogContent>
                  </Dialog>

                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    data-testid="button-assign-tasks"
                    onClick={() => setShowTasksTable(!showTasksTable)}
                  >
                    <i className="fas fa-tasks text-primary mr-3"></i>
                    <span className="text-sm font-medium">Manage Tasks</span>
                  </Button>
                  
                  <Dialog open={showTaskDialog} onOpenChange={setShowTaskDialog}>
                    <DialogTrigger asChild>
                      <Button 
                        variant="outline" 
                        className="w-full justify-start"
                        size="sm"
                      >
                        <i className="fas fa-plus text-primary mr-2"></i>
                        <span className="text-xs">Add Task</span>
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Create New Task</DialogTitle>
                      </DialogHeader>
                      <Form {...taskForm}>
                        <form onSubmit={taskForm.handleSubmit(onTaskSubmit)} className="space-y-4">
                          <FormField
                            control={taskForm.control}
                            name="title"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Task Title</FormLabel>
                                <FormControl>
                                  <Input {...field} data-testid="input-task-title" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={taskForm.control}
                            name="description"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Description</FormLabel>
                                <FormControl>
                                  <Input {...field} data-testid="input-task-description" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <div className="grid grid-cols-2 gap-4">
                            <FormField
                              control={taskForm.control}
                              name="type"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Type</FormLabel>
                                  <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl>
                                      <SelectTrigger data-testid="select-task-type">
                                        <SelectValue />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      <SelectItem value="inspection">Inspection</SelectItem>
                                      <SelectItem value="maintenance">Maintenance</SelectItem>
                                      <SelectItem value="testing">Testing</SelectItem>
                                      <SelectItem value="survey">Survey</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={taskForm.control}
                              name="priority"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Priority</FormLabel>
                                  <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl>
                                      <SelectTrigger data-testid="select-task-priority">
                                        <SelectValue />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      <SelectItem value="low">Low</SelectItem>
                                      <SelectItem value="medium">Medium</SelectItem>
                                      <SelectItem value="high">High</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                          <FormField
                            control={taskForm.control}
                            name="assignedTo"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Assign to Agent</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                  <FormControl>
                                    <SelectTrigger data-testid="select-task-agent">
                                      <SelectValue placeholder="Select field agent" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {fieldAgents.map((agent) => (
                                      <SelectItem key={agent.id} value={agent.id!}>
                                        {agent.firstName} {agent.lastName}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={taskForm.control}
                            name="dueDate"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Due Date</FormLabel>
                                <FormControl>
                                  <Input type="date" {...field} data-testid="input-task-due-date" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <div className="flex justify-end space-x-2">
                            <Button type="button" variant="outline" onClick={() => setShowTaskDialog(false)}>Cancel</Button>
                            <Button type="submit" data-testid="button-create-task" disabled={createTaskMutation.isPending}>
                              {createTaskMutation.isPending ? "Creating..." : "Create Task"}
                            </Button>
                          </div>
                        </form>
                      </Form>
                    </DialogContent>
                  </Dialog>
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
