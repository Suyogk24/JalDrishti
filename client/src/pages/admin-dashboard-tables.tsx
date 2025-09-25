import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Task, User } from "@shared/schema";

interface ManagementTablesProps {
  showTasksTable: boolean;
  setShowTasksTable: (show: boolean) => void;
  showUsersTable: boolean;
  setShowUsersTable: (show: boolean) => void;
}

export function ManagementTables({
  showTasksTable,
  setShowTasksTable,
  showUsersTable,
  setShowUsersTable
}: ManagementTablesProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch data
  const { data: tasks = [] } = useQuery<Task[]>({
    queryKey: ["/api/tasks"],
    staleTime: 1 * 60 * 1000,
  });

  const { data: users = [] } = useQuery<User[]>({
    queryKey: ["/api/users"],
    staleTime: 5 * 60 * 1000,
  });

  const fieldAgents = users.filter(u => u.role === "field_agent");

  // Task mutations
  const updateTaskMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => apiRequest.patch(`/api/tasks/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({ title: "Success", description: "Task updated successfully" });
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

  // User mutations
  const updateUserMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => apiRequest.patch(`/api/admin/users/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({ title: "Success", description: "User updated successfully" });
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

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-500 text-white';
      case 'medium': return 'bg-yellow-500 text-white';
      case 'low': return 'bg-green-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  return (
    <>
      {/* Tasks Management Table */}
      {showTasksTable && (
        <Card className="mt-6">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Tasks Management</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowTasksTable(false)}
                data-testid="button-close-tasks-table"
              >
                <i className="fas fa-times mr-2"></i>
                Close
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-gray-300">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="border border-gray-300 p-3 text-left">Title</th>
                    <th className="border border-gray-300 p-3 text-left">Assigned To</th>
                    <th className="border border-gray-300 p-3 text-left">Status</th>
                    <th className="border border-gray-300 p-3 text-left">Priority</th>
                    <th className="border border-gray-300 p-3 text-left">Due Date</th>
                    <th className="border border-gray-300 p-3 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="border border-gray-300 p-6 text-center text-gray-500">
                        <i className="fas fa-tasks text-4xl mb-2 text-gray-300"></i>
                        <p>No tasks found. Create your first task above.</p>
                      </td>
                    </tr>
                  ) : (
                    tasks.map((task: any) => (
                      <tr key={task.id} className="hover:bg-gray-50">
                        <td className="border border-gray-300 p-3">
                          <div>
                            <div className="font-medium">{task.title}</div>
                            {task.description && (
                              <div className="text-sm text-gray-600 mt-1">{task.description}</div>
                            )}
                          </div>
                        </td>
                        <td className="border border-gray-300 p-3">
                          {fieldAgents.find(agent => agent.id === task.assignedTo)?.firstName} {fieldAgents.find(agent => agent.id === task.assignedTo)?.lastName}
                        </td>
                        <td className="border border-gray-300 p-3">
                          <Badge className={task.status === 'completed' ? 'bg-green-500 text-white' : task.status === 'in-progress' ? 'bg-yellow-500 text-white' : 'bg-gray-500 text-white'}>
                            {task.status}
                          </Badge>
                        </td>
                        <td className="border border-gray-300 p-3">
                          <Badge className={getPriorityColor(task.priority)}>{task.priority}</Badge>
                        </td>
                        <td className="border border-gray-300 p-3">
                          {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No due date'}
                        </td>
                        <td className="border border-gray-300 p-3">
                          <div className="flex space-x-2">
                            <Button 
                              size="sm" 
                              variant="outline" 
                              onClick={() => updateTaskMutation.mutate({ 
                                id: task.id, 
                                data: { 
                                  status: task.status === 'pending' ? 'in-progress' : 
                                          task.status === 'in-progress' ? 'completed' : 'pending'
                                } 
                              })}
                              disabled={updateTaskMutation.isPending}
                              data-testid={`button-update-task-${task.id}`}
                            >
                              {task.status === 'pending' ? 'Start' : 
                               task.status === 'in-progress' ? 'Complete' : 'Restart'}
                            </Button>
                            <Button 
                              size="sm" 
                              variant="destructive" 
                              onClick={() => deleteTaskMutation.mutate(task.id)}
                              disabled={deleteTaskMutation.isPending}
                              data-testid={`button-delete-task-${task.id}`}
                            >
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Users Management Table */}
      {showUsersTable && (
        <Card className="mt-6">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Users Management</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowUsersTable(false)}
                data-testid="button-close-users-table"
              >
                <i className="fas fa-times mr-2"></i>
                Close
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-gray-300">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="border border-gray-300 p-3 text-left">Name</th>
                    <th className="border border-gray-300 p-3 text-left">Email</th>
                    <th className="border border-gray-300 p-3 text-left">Role</th>
                    <th className="border border-gray-300 p-3 text-left">Created</th>
                    <th className="border border-gray-300 p-3 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="border border-gray-300 p-6 text-center text-gray-500">
                        <i className="fas fa-users text-4xl mb-2 text-gray-300"></i>
                        <p>No users found. Add your first user above.</p>
                      </td>
                    </tr>
                  ) : (
                    users.map((user: any) => (
                      <tr key={user.id} className="hover:bg-gray-50">
                        <td className="border border-gray-300 p-3">
                          <div className="font-medium">{user.firstName} {user.lastName}</div>
                        </td>
                        <td className="border border-gray-300 p-3">{user.email}</td>
                        <td className="border border-gray-300 p-3">
                          <Badge className={user.role === 'admin' ? 'bg-red-500 text-white' : 
                                          user.role === 'field_agent' ? 'bg-blue-500 text-white' : 
                                          'bg-gray-500 text-white'}>
                            {user.role.replace('_', ' ')}
                          </Badge>
                        </td>
                        <td className="border border-gray-300 p-3">
                          {new Date(user.createdAt).toLocaleDateString()}
                        </td>
                        <td className="border border-gray-300 p-3">
                          <div className="flex space-x-2">
                            <Button 
                              size="sm" 
                              variant="outline" 
                              onClick={() => {
                                const newRole = user.role === 'community' ? 'field_agent' : 
                                              user.role === 'field_agent' ? 'admin' : 'community';
                                updateUserMutation.mutate({ id: user.id, data: { role: newRole } });
                              }}
                              disabled={updateUserMutation.isPending}
                              data-testid={`button-change-role-${user.id}`}
                            >
                              Change Role
                            </Button>
                            <Button 
                              size="sm" 
                              variant="destructive" 
                              onClick={() => deleteUserMutation.mutate(user.id)}
                              disabled={deleteUserMutation.isPending}
                              data-testid={`button-delete-user-${user.id}`}
                            >
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </>
  );
}