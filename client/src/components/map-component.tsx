import { useEffect, useRef, useState, useMemo } from "react";

interface MapComponentProps {
  waterAssets: any[];
  hamlets?: any[];
  userRole: 'community' | 'agent' | 'admin';
  height?: string;
  onAssetSelect?: (asset: any) => void;
}

// Preload Leaflet CSS immediately
if (typeof window !== 'undefined' && !document.querySelector('link[href*="leaflet.css"]')) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
  document.head.appendChild(link);
}

export function MapComponent({ waterAssets = [], hamlets = [], userRole, height = "400px", onAssetSelect }: MapComponentProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Memoize color function - MUST be defined before processedAssets
  const getAssetColor = useMemo(() => (status: string) => {
    switch (status) {
      case 'functional': return '#388E3C';
      case 'needs-maintenance': return '#F57C00';
      case 'non-functional': return '#D32F2F';
      default: return '#757575';
    }
  }, []);

  // Memoize processed data to prevent unnecessary re-calculations
  const processedAssets = useMemo(() => {
    return waterAssets.map(asset => ({
      ...asset,
      lat: parseFloat(asset.latitude) || 23.0225,
      lng: parseFloat(asset.longitude) || 72.5714,
      color: getAssetColor(asset.status)
    }));
  }, [waterAssets, getAssetColor]);

  const processedHamlets = useMemo(() => {
    return hamlets.map(hamlet => ({
      ...hamlet,
      lat: parseFloat(hamlet.latitude),
      lng: parseFloat(hamlet.longitude),
      riskColor: hamlet.riskLevel === 'high' ? '#D32F2F' : 
                hamlet.riskLevel === 'medium' ? '#F57C00' : '#388E3C'
    }));
  }, [hamlets]);

  useEffect(() => {
    let isMounted = true;

    const initializeMap = async () => {
      try {
        setIsLoading(true);

        // Import Leaflet - this is the main delay, so do it immediately
        const L = await import('leaflet');

        if (!isMounted || !mapRef.current) return;

        // Clean up existing map
        if (leafletMapRef.current) {
          leafletMapRef.current.remove();
          leafletMapRef.current = null;
        }

        // Create map immediately
        const map = L.map(mapRef.current).setView([23.0225, 72.5714], 10);
        leafletMapRef.current = map;

        // Add tile layer
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap contributors'
        }).addTo(map);

        // Add water assets efficiently using processed data
        processedAssets.forEach(asset => {
          const marker = L.circleMarker([asset.lat, asset.lng], {
            color: asset.color,
            fillColor: asset.color,
            fillOpacity: 0.7,
            radius: userRole === 'admin' ? 8 : 10,
            weight: 2
          }).addTo(map);

          marker.bindPopup(`
            <div class="p-2">
              <h4 class="font-semibold text-sm mb-1">${asset.name || 'Unnamed Asset'}</h4>
              <p class="text-xs text-gray-600 mb-1">Type: ${asset.type || 'Unknown'}</p>
              <p class="text-xs text-gray-600 mb-1">Status: ${asset.status || 'Unknown'}</p>
              ${userRole !== 'community' ? `<p class="text-xs text-gray-600">Condition: ${asset.condition || 'Unknown'}</p>` : ''}
            </div>
          `);
          
          if (onAssetSelect && userRole !== 'community') {
            marker.on('click', () => onAssetSelect(asset));
          }
        });

        // Add hamlet boundaries efficiently for admin view
        if (userRole === 'admin') {
          processedHamlets.forEach(hamlet => {
            L.circle([hamlet.lat, hamlet.lng], {
              color: hamlet.riskColor,
              fillColor: hamlet.riskColor,
              fillOpacity: 0.2,
              radius: 2000,
              weight: 2
            }).addTo(map).bindPopup(`
              <div class="p-2">
                <h4 class="font-semibold text-sm">${hamlet.name || 'Unnamed Hamlet'} ${hamlet.nameHindi ? '| ' + hamlet.nameHindi : ''}</h4>
                <p class="text-xs text-gray-600">Population: ${hamlet.population || 'Unknown'}</p>
                <p class="text-xs text-gray-600">Risk Level: ${hamlet.riskLevel || 'low'}</p>
              </div>
            `);
          });
        }

        setIsLoading(false);
        setError(null);
      } catch (error) {
        setError('Failed to load map');
        setIsLoading(false);
      }
    };

    // Start immediately, no artificial delays
    initializeMap();

    return () => {
      isMounted = false;
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, [processedAssets, processedHamlets, userRole, onAssetSelect]);

  if (error) {
    return (
      <div className="relative" style={{ height }}>
        <div className="absolute inset-0 flex items-center justify-center bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
          <div className="text-center">
            <i className="fas fa-exclamation-triangle text-4xl text-red-500 mb-2"></i>
            <p className="text-sm text-gray-600">Map failed to load</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative" style={{ height }}>
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-50 rounded-lg z-10">
          <div className="text-center">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
            <p className="text-sm text-gray-600">Loading map...</p>
          </div>
        </div>
      )}
      <div 
        ref={mapRef} 
        className={`w-full h-full rounded-lg transition-opacity duration-200 ${isLoading ? 'opacity-0' : 'opacity-100'}`}
        data-testid="map-container"
        style={{ minHeight: '300px' }}
      />
      
      {/* Optimized Map Legend */}
      {!isLoading && !error && (
        <div className="absolute top-4 right-4 bg-white rounded-lg shadow-md p-3 text-xs z-20">
          <h4 className="font-semibold mb-2">Status</h4>
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-green-600"></div>
              <span>Functional</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-orange-500"></div>
              <span>Maintenance</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-red-600"></div>
              <span>Non-functional</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}