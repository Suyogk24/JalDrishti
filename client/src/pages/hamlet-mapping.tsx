import { useEffect, useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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

// Preload Leaflet CSS immediately
if (typeof window !== 'undefined' && !document.querySelector('link[href*="leaflet.css"]')) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
  document.head.appendChild(link);
}

interface HamletFormData extends Omit<InsertHamlet, 'latitude' | 'longitude'> {
  latitude: string;
  longitude: string;
}

export default function HamletMapping() {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<any>(null);
  const tempMarkerRef = useRef<any>(null);
  const [showForm, setShowForm] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mapError, setMapError] = useState<string | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Form setup
  const form = useForm<HamletFormData>({
    resolver: zodResolver(insertHamletSchema),
    defaultValues: {
      name: "",
      nameHindi: "",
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
    enabled: true,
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
      // Remove temporary marker
      if (tempMarkerRef.current) {
        leafletMapRef.current?.removeLayer(tempMarkerRef.current);
        tempMarkerRef.current = null;
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create hamlet",
        variant: "destructive",
      });
    },
  });

  // Initialize map with Leaflet
  useEffect(() => {
    let isMounted = true;

    const initializeMap = async () => {
      try {
        setIsLoading(true);

        // Import Leaflet
        const L = await import('leaflet');

        if (!isMounted || !mapRef.current) return;

        // Clean up existing map
        if (leafletMapRef.current) {
          leafletMapRef.current.remove();
          leafletMapRef.current = null;
        }

        // Create map centered on India
        const map = L.map(mapRef.current).setView([23.0225, 72.5714], 6);
        leafletMapRef.current = map;

        // Add tile layer
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap contributors'
        }).addTo(map);

        // Add click handler for placing new hamlet markers
        map.on('click', (e: any) => {
          const { lat, lng } = e.latlng;
          
          // Remove previous temporary marker if exists
          if (tempMarkerRef.current) {
            map.removeLayer(tempMarkerRef.current);
          }

          // Create red temporary marker
          const redIcon = L.divIcon({
            className: 'custom-marker',
            html: '<div style="background-color: #DC2626; width: 20px; height: 20px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
            iconSize: [20, 20],
            iconAnchor: [10, 10]
          });

          const tempMarker = L.marker([lat, lng], { icon: redIcon }).addTo(map);
          tempMarkerRef.current = tempMarker;

          setSelectedLocation({ lat, lng });
          setShowForm(true);
          
          // Update form with coordinates
          form.setValue('latitude', lat.toString());
          form.setValue('longitude', lng.toString());
        });

        setIsLoading(false);
        setMapError(null);
      } catch (error) {
        console.error('Failed to initialize map:', error);
        setMapError('Failed to initialize map. Please try refreshing the page.');
        setIsLoading(false);
      }
    };

    initializeMap();

    return () => {
      isMounted = false;
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, [form]);

  // Add existing hamlet markers
  useEffect(() => {
    const L = import('leaflet');
    
    if (!leafletMapRef.current || !hamlets.length) return;

    L.then((leaflet) => {
      hamlets.forEach((hamlet: any) => {
        const lat = parseFloat(hamlet.latitude);
        const lng = parseFloat(hamlet.longitude);
        
        if (isNaN(lat) || isNaN(lng)) return;

        // Create green icon for existing hamlets
        const greenIcon = leaflet.divIcon({
          className: 'custom-marker',
          html: '<div style="background-color: #059669; width: 16px; height: 16px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
          iconSize: [16, 16],
          iconAnchor: [8, 8]
        });

        const marker = leaflet.marker([lat, lng], { icon: greenIcon }).addTo(leafletMapRef.current);

        // Add popup with hamlet info
        marker.bindPopup(`
          <div class="p-3 min-w-[200px]">
            <h3 class="font-semibold text-sm mb-2">${hamlet.name}</h3>
            ${hamlet.nameHindi ? `<p class="text-xs text-gray-600 mb-1">${hamlet.nameHindi}</p>` : ''}
            ${hamlet.population ? `<p class="text-xs mb-1">Population: ${hamlet.population}</p>` : ''}
            <p class="text-xs mb-1">Risk Level: <span class="capitalize">${hamlet.riskLevel}</span></p>
            ${hamlet.region ? `<p class="text-xs mb-1">Region: ${hamlet.region}</p>` : ''}
            ${hamlet.assignedAgentId ? '<p class="text-xs text-blue-600">Agent Assigned</p>' : '<p class="text-xs text-gray-500">No Agent Assigned</p>'}
          </div>
        `);
      });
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

    const submitData = {
      ...data,
      latitude: selectedLocation.lat.toString(),
      longitude: selectedLocation.lng.toString(),
    };

    createHamlet.mutate(submitData);
  };

  const handleCancel = () => {
    setShowForm(false);
    setSelectedLocation(null);
    form.reset();
    
    // Remove temporary marker
    if (tempMarkerRef.current && leafletMapRef.current) {
      leafletMapRef.current.removeLayer(tempMarkerRef.current);
      tempMarkerRef.current = null;
    }
  };

  if (mapError) {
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
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="text-red-500 text-4xl mb-4">⚠️</div>
            <h3 className="text-lg font-semibold text-gray-600 mb-2">Map Failed to Load</h3>
            <p className="text-gray-500 mb-4">{mapError}</p>
            <Button onClick={() => window.location.reload()}>
              Reload Page
            </Button>
          </div>
        </div>
      </div>
    );
  }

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
        <div className="w-full h-full">
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-50 z-10">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                <p className="text-gray-600">Loading map...</p>
              </div>
            </div>
          )}
          <div 
            ref={mapRef} 
            className={`w-full h-full transition-opacity duration-200 ${isLoading ? 'opacity-0' : 'opacity-100'}`}
            data-testid="map-container"
          />
        </div>

        {/* Instructions Overlay */}
        <div className="absolute top-4 left-4 bg-white p-4 rounded-lg shadow-lg max-w-sm z-20">
          <h3 className="font-semibold mb-2">Instructions</h3>
          <p className="text-sm text-gray-600 mb-3">
            Click anywhere on the map to place a new hamlet marker. A form will appear to enter hamlet details.
          </p>
          <div className="flex items-center space-x-4 mb-3">
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 bg-green-600 rounded-full"></div>
              <span className="text-xs">Existing Hamlets</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 bg-red-600 rounded-full"></div>
              <span className="text-xs">New Location</span>
            </div>
          </div>
          <p className="text-xs text-gray-500">
            Click on existing green markers to view hamlet details.
          </p>
        </div>

        {/* Hamlet Form Overlay */}
        {showForm && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-30">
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
                          <Select onValueChange={field.onChange} defaultValue={field.value || "low"}>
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