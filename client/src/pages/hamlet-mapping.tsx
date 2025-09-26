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
// You'll need to set your Mapbox access token
// Add this to your environment variables: VITE_MAPBOX_ACCESS_TOKEN
const MAPBOX_ACCESS_TOKEN = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN || 'pk.eyJ1IjoibWFwYm94IiwiYSI6ImNpejY4NXVycTA2emYycXBndHRqcmZ3N3gifQ.rJcFIG214AriISLbB6B5aw';

interface HamletFormData extends Omit<InsertHamlet, 'latitude' | 'longitude'> {
  latitude: string;
  longitude: string;
}

export default function HamletMapping() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [useManualEntry, setUseManualEntry] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Form setup
  const form = useForm<HamletFormData>({
    resolver: zodResolver(insertHamletSchema),
    defaultValues: {
      name: "",
      nameHindi: "",
      city: "",
      population: undefined,
      riskLevel: "low",
      region: "",
      notes: "",
      latitude: "",
      longitude: "",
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
    enabled: true, // Enable agent fetching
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
    if (!mapContainer.current || useManualEntry) return;

    try {
      mapboxgl.accessToken = MAPBOX_ACCESS_TOKEN;

      // Check WebGL support
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      
      if (!gl) {
        console.warn('WebGL not supported, falling back to manual entry');
        setMapError('WebGL not supported in this environment');
        setUseManualEntry(true);
        return;
      }

      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/satellite-streets-v12',
        center: [77.5946, 12.9716], // Bangalore, India as default center
        zoom: 8,
        // Add error handling
        failIfMajorPerformanceCaveat: false
      });

      map.current.on('error', (e) => {
        console.error('Mapbox error:', e);
        setMapError('Map failed to load. Using manual entry mode.');
        setUseManualEntry(true);
      });

      map.current.on('load', () => {
        setMapError(null);
      });

      // Add click handler for placing new hamlet markers
      map.current.on('click', (e) => {
        const { lng, lat } = e.lngLat;
        setSelectedLocation({ lat, lng });
        setShowForm(true);
        
        // Update form with coordinates
        form.setValue('latitude', lat.toString());
        form.setValue('longitude', lng.toString());

        // Add temporary marker
        new mapboxgl.Marker({ color: 'red' })
          .setLngLat([lng, lat])
          .addTo(map.current!);
      });

      return () => map.current?.remove();
    } catch (error) {
      console.error('Failed to initialize map:', error);
      setMapError('Failed to initialize map. Using manual entry mode.');
      setUseManualEntry(true);
    }
  }, [form, useManualEntry]);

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
          ${hamlet.city ? `<p class="text-sm"><strong>City:</strong> ${hamlet.city}</p>` : ''}
          ${hamlet.region ? `<p class="text-sm"><strong>Region:</strong> ${hamlet.region}</p>` : ''}
          ${hamlet.population ? `<p class="text-sm"><strong>Population:</strong> ${hamlet.population}</p>` : ''}
          <p class="text-sm"><strong>Risk Level:</strong> ${hamlet.riskLevel}</p>
          ${hamlet.assignedAgentId ? `<p class="text-sm text-blue-600">Agent Assigned</p>` : ''}
        </div>
      `);

      marker.setPopup(popup);
    });
  }, [hamlets]);

  const onSubmit = (data: HamletFormData) => {
    if (useManualEntry) {
      // For manual entry, validate coordinates are provided
      if (!data.latitude || !data.longitude) {
        toast({
          title: "Error",
          description: "Please provide latitude and longitude coordinates",
          variant: "destructive",
        });
        return;
      }
    } else if (!selectedLocation) {
      toast({
        title: "Error",
        description: "Please select a location on the map",
        variant: "destructive",
      });
      return;
    }

    const submitData = useManualEntry 
      ? data 
      : {
          ...data,
          latitude: selectedLocation!.lat.toString(),
          longitude: selectedLocation!.lng.toString(),
        };

    createHamlet.mutate(submitData);
  };

  const handleCancel = () => {
    setShowForm(false);
    setSelectedLocation(null);
    form.reset();
    
    // Remove temporary markers
    if (map.current) {
      const markers = document.querySelectorAll('.mapboxgl-marker');
      markers.forEach(marker => {
        const anchor = marker.querySelector('.mapboxgl-marker-anchor') as HTMLElement | null;
        if (anchor?.style.backgroundColor === 'red') {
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
        {useManualEntry ? (
          <div className="w-full h-full flex items-center justify-center bg-gray-100">
            <div className="text-center">
              <MapPin className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-600 mb-2">Manual Entry Mode</h3>
              <p className="text-gray-500 mb-4">Click "Add Hamlet Manually" to create a new hamlet</p>
              <Button 
                onClick={() => setShowForm(true)}
                data-testid="button-manual-hamlet-entry-main"
              >
                Add Hamlet Manually
              </Button>
            </div>
          </div>
        ) : (
          <div 
            ref={mapContainer} 
            className="w-full h-full"
            data-testid="map-container"
          />
        )}

        {/* Instructions Overlay */}
        <div className="absolute top-4 left-4 bg-white p-4 rounded-lg shadow-lg max-w-sm">
          <h3 className="font-semibold mb-2">Instructions</h3>
          {useManualEntry ? (
            <div>
              <p className="text-sm text-gray-600 mb-2">
                Map unavailable. Use manual entry mode below.
              </p>
              <Button 
                onClick={() => setShowForm(true)}
                className="w-full"
                data-testid="button-manual-hamlet-entry"
              >
                Add Hamlet Manually
              </Button>
            </div>
          ) : (
            <div>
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
              <Button 
                onClick={() => setUseManualEntry(true)}
                variant="outline"
                size="sm"
                className="w-full mt-2"
                data-testid="button-switch-manual-entry"
              >
                Use Manual Entry Instead
              </Button>
            </div>
          )}
        </div>

        {/* Map Error Overlay */}
        {mapError && (
          <div className="absolute top-4 right-4 bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded max-w-sm">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm">{mapError}</p>
              </div>
            </div>
          </div>
        )}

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
                      name="city"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>City</FormLabel>
                          <FormControl>
                            <Input {...field} value={field.value || ''} placeholder="Enter city name" data-testid="input-hamlet-city" />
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
                          <FormLabel>Region/District/State</FormLabel>
                          <FormControl>
                            <Input {...field} value={field.value || ''} placeholder="Enter region/district/state" data-testid="input-hamlet-region" />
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
                          <Select onValueChange={field.onChange} defaultValue={field.value ?? undefined}>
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
                          <Select onValueChange={(value) => field.onChange(value === "unassigned" ? null : value)} value={field.value ?? "unassigned"}>
                            <FormControl>
                              <SelectTrigger data-testid="select-assigned-agent">
                                <SelectValue placeholder="Select field agent" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="unassigned">No agent assigned</SelectItem>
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

                    {/* Manual coordinate entry for fallback mode */}
                    {useManualEntry && (
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="latitude"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Latitude</FormLabel>
                              <FormControl>
                                <Input 
                                  type="text" 
                                  {...field} 
                                  placeholder="e.g., 12.9716"
                                  data-testid="input-hamlet-latitude"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="longitude"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Longitude</FormLabel>
                              <FormControl>
                                <Input 
                                  type="text" 
                                  {...field} 
                                  placeholder="e.g., 77.5946"
                                  data-testid="input-hamlet-longitude"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    )}

                    {selectedLocation && !useManualEntry && (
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