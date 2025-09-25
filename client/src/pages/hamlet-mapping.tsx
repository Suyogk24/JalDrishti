import { useEffect, useState, useRef } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { insertHamletSchema, type InsertHamlet } from "@shared/schema";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { MapPin, Save, X } from "lucide-react";
import { useAuth } from "@/hooks/use-rbac";

// You'll need to set your Mapbox access token
// Add this to your environment variables: VITE_MAPBOX_ACCESS_TOKEN
const MAPBOX_ACCESS_TOKEN = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN || 'pk.eyJ1IjoibWFwYm94IiwiYSI6ImNpejY4NXVycTA2emYycXBndHRqcmZ3N3gifQ.rJcFIG214AriISLbB6B5aw';

interface HamletFormData extends Omit<InsertHamlet, 'latitude' | 'longitude'> {
  latitude: number;
  longitude: number;
}

export default function HamletMapping() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number } | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  // Form setup
  const form = useForm<HamletFormData>({
    resolver: zodResolver(insertHamletSchema.extend({
      latitude: insertHamletSchema.shape.latitude.transform(Number),
      longitude: insertHamletSchema.shape.longitude.transform(Number),
    })),
    defaultValues: {
      name: "",
      nameHindi: "",
      population: undefined,
      riskLevel: "low",
      region: "",
      notes: "",
    },
  });

  // Fetch existing hamlets
  const { data: hamlets = [] } = useQuery<any[]>({
    queryKey: ['/api/hamlets'],
  });

  // Fetch users for field agent assignment
  const { data: agents = [] } = useQuery<any[]>({
    queryKey: ['/api/users'],
    select: (data: any[]) => data.filter(u => u.role === 'agent'),
    enabled: false, // Disable for now, will implement later
  });

  // Create hamlet mutation
  const createHamlet = useMutation({
    mutationFn: async (data: HamletFormData) => {
      const response = await apiRequest.post('/api/hamlets', data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Hamlet created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/hamlets'] });
      setShowForm(false);
      setSelectedLocation(null);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create hamlet",
        variant: "destructive",
      });
    },
  });

  // Initialize map
  useEffect(() => {
    if (!mapContainer.current) return;

    mapboxgl.accessToken = MAPBOX_ACCESS_TOKEN;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/satellite-streets-v12',
      center: [77.5946, 12.9716], // Bangalore, India as default center
      zoom: 8
    });

    // Add click handler for placing new hamlet markers
    map.current.on('click', (e) => {
      const { lng, lat } = e.lngLat;
      setSelectedLocation({ lat, lng });
      setShowForm(true);
      
      // Update form with coordinates
      form.setValue('latitude', lat);
      form.setValue('longitude', lng);

      // Add temporary marker
      new mapboxgl.Marker({ color: 'red' })
        .setLngLat([lng, lat])
        .addTo(map.current!);
    });

    return () => map.current?.remove();
  }, [form]);

  // Add existing hamlet markers
  useEffect(() => {
    if (!map.current || !hamlets.length) return;

    hamlets.forEach((hamlet: any) => {
      // Create marker for existing hamlet
      const marker = new mapboxgl.Marker({ color: 'green' })
        .setLngLat([parseFloat(hamlet.longitude), parseFloat(hamlet.latitude)])
        .addTo(map.current!);

      // Add popup with hamlet info
      const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(`
        <div class="p-2">
          <h3 class="font-semibold">${hamlet.name}</h3>
          ${hamlet.nameHindi ? `<p class="text-sm text-gray-600">${hamlet.nameHindi}</p>` : ''}
          ${hamlet.population ? `<p class="text-sm">Population: ${hamlet.population}</p>` : ''}
          <p class="text-sm">Risk Level: ${hamlet.riskLevel}</p>
          ${hamlet.assignedAgentId ? `<p class="text-sm text-blue-600">Agent Assigned</p>` : ''}
        </div>
      `);

      marker.setPopup(popup);
    });
  }, [hamlets]);

  const onSubmit = (data: HamletFormData) => {
    if (!selectedLocation) {
      toast({
        title: "Error",
        description: "Please select a location on the map",
        variant: "destructive",
      });
      return;
    }

    createHamlet.mutate({
      ...data,
      latitude: selectedLocation.lat,
      longitude: selectedLocation.lng,
    });
  };

  const handleCancel = () => {
    setShowForm(false);
    setSelectedLocation(null);
    form.reset();
    
    // Remove temporary markers
    if (map.current) {
      const markers = document.querySelectorAll('.mapboxgl-marker');
      markers.forEach(marker => {
        if (marker.querySelector('.mapboxgl-marker-anchor')?.style.backgroundColor === 'red') {
          marker.remove();
        }
      });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <MapPin className="h-6 w-6 text-primary" />
              <h1 className="text-2xl font-bold text-gray-900">Hamlet Mapping</h1>
            </div>
            <Button
              onClick={() => window.history.back()}
              variant="outline"
              data-testid="button-back"
            >
              Back to Admin
            </Button>
          </div>
        </div>
      </div>

      <div className="relative h-[calc(100vh-120px)]">
        {/* Map Container */}
        <div 
          ref={mapContainer} 
          className="w-full h-full"
          data-testid="map-container"
        />

        {/* Instructions Overlay */}
        <div className="absolute top-4 left-4 bg-white p-4 rounded-lg shadow-lg max-w-sm">
          <h3 className="font-semibold mb-2">Instructions</h3>
          <p className="text-sm text-gray-600">
            Click on the map to place a new hamlet marker. A form will appear to enter hamlet details.
          </p>
          <div className="flex items-center mt-2 space-x-4">
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span className="text-xs">Existing Hamlets</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <span className="text-xs">New Location</span>
            </div>
          </div>
        </div>

        {/* Hamlet Form Overlay */}
        {showForm && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
            <Card className="w-full max-w-md max-h-[90vh] overflow-y-auto">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Add New Hamlet
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={handleCancel}
                    data-testid="button-cancel-hamlet"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Hamlet Name *</FormLabel>
                          <FormControl>
                            <Input {...field} data-testid="input-hamlet-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="nameHindi"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Name in Hindi</FormLabel>
                          <FormControl>
                            <Input {...field} value={field.value || ''} data-testid="input-hamlet-hindi-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="region"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Region/District</FormLabel>
                          <FormControl>
                            <Input {...field} value={field.value || ''} data-testid="input-hamlet-region" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="population"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Population</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              {...field} 
                              value={field.value || ''}
                              onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                              data-testid="input-hamlet-population"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="riskLevel"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Risk Level</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-risk-level">
                                <SelectValue placeholder="Select risk level" />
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

                    <FormField
                      control={form.control}
                      name="assignedAgentId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Assigned Field Agent</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value || undefined}>
                            <FormControl>
                              <SelectTrigger data-testid="select-assigned-agent">
                                <SelectValue placeholder="Select field agent" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="">No agent assigned</SelectItem>
                              {agents.map((agent: any) => (
                                <SelectItem key={agent.id} value={agent.id}>
                                  {agent.firstName} {agent.lastName} ({agent.email})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="notes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Notes</FormLabel>
                          <FormControl>
                            <Textarea 
                              {...field} 
                              value={field.value || ''}
                              rows={3}
                              data-testid="textarea-hamlet-notes"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {selectedLocation && (
                      <div className="bg-gray-50 p-3 rounded">
                        <p className="text-sm font-medium">Selected Location:</p>
                        <p className="text-sm text-gray-600">
                          Lat: {selectedLocation.lat.toFixed(6)}, Lng: {selectedLocation.lng.toFixed(6)}
                        </p>
                      </div>
                    )}

                    <div className="flex space-x-2">
                      <Button 
                        type="submit" 
                        disabled={createHamlet.isPending}
                        className="flex-1"
                        data-testid="button-save-hamlet"
                      >
                        <Save className="h-4 w-4 mr-2" />
                        {createHamlet.isPending ? 'Saving...' : 'Save Hamlet'}
                      </Button>
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={handleCancel}
                        data-testid="button-cancel-hamlet-form"
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}