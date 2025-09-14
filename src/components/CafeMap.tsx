import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Button } from '@/components/ui/button';
import { MapPin, Navigation } from 'lucide-react';

// Fix for default markers in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface Place {
  id: string | number;
  name: string;
  type: string;
  lat: number;
  lon: number;
  address?: string;
  distance?: string;
  tags?: any;
}

interface CafeMapProps {
  places: Place[];
  center: { lat: number; lon: number } | null;
  onPlaceSelect: (place: Place) => void;
  userLocation: { lat: number; lon: number } | null;
  selectedPlace: Place | null;
}

const CafeMap = ({ places, center, onPlaceSelect, userLocation, selectedPlace }: CafeMapProps) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const [showingRoute, setShowingRoute] = useState<string | null>(null);

  useEffect(() => {
    if (!mapRef.current) return;

    // Initialize map
    if (!mapInstanceRef.current) {
      mapInstanceRef.current = L.map(mapRef.current).setView([20.5937, 78.9629], 5);
      
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(mapInstanceRef.current);

      markersLayerRef.current = L.layerGroup().addTo(mapInstanceRef.current);
      routeLayerRef.current = L.layerGroup().addTo(mapInstanceRef.current);
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapInstanceRef.current || !center) return;

    mapInstanceRef.current.setView([center.lat, center.lon], 15);
  }, [center]);

  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current) return;

    markersLayerRef.current.clearLayers();

    places.forEach((place) => {
      const marker = L.marker([place.lat, place.lon]).addTo(markersLayerRef.current!);
      
      const popupContent = `
        <div class="p-2">
          <h3 class="font-bold text-primary">${place.name}</h3>
          <p class="text-sm text-muted-foreground">${place.type}</p>
          ${place.address ? `<p class="text-xs mt-1">${place.address}</p>` : ''}
          ${place.distance ? `<p class="text-xs text-purple-600 font-medium">${place.distance}</p>` : ''}
        </div>
      `;
      
      marker.bindPopup(popupContent);
      marker.on('click', () => {
        onPlaceSelect(place);
        marker.openPopup();
      });
    });
  }, [places, onPlaceSelect]);

  const showDirections = async (place: Place) => {
    if (!userLocation || !routeLayerRef.current) return;

    try {
      setShowingRoute(place.id.toString());
      routeLayerRef.current.clearLayers();

      const url = `https://router.project-osrm.org/route/v1/driving/${userLocation.lon},${userLocation.lat};${place.lon},${place.lat}?overview=full&geometries=geojson`;
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error('Failed to fetch route');
      }

      const data = await response.json();
      
      if (data.routes && data.routes.length > 0) {
        const route = data.routes[0].geometry;
        const coords = route.coordinates.map((c: [number, number]) => [c[1], c[0]]);
        
        const polyline = L.polyline(coords, {
          color: '#e91e63',
          weight: 4,
          opacity: 0.8
        }).addTo(routeLayerRef.current!);
        
        if (mapInstanceRef.current) {
          mapInstanceRef.current.fitBounds(polyline.getBounds(), { padding: [20, 20] });
        }
      }
    } catch (error) {
      console.error('Error fetching directions:', error);
    } finally {
      setShowingRoute(null);
    }
  };

  // Show directions when selectedPlace changes
  useEffect(() => {
    if (selectedPlace && userLocation) {
      showDirections(selectedPlace);
    }
  }, [selectedPlace, userLocation]);

  const clearRoute = () => {
    if (routeLayerRef.current) {
      routeLayerRef.current.clearLayers();
    }
  };

  return (
    <div className="relative h-full">
      <div ref={mapRef} className="h-full w-full rounded-lg shadow-lg" />
      
      {userLocation && places.length > 0 && (
        <div className="absolute top-4 right-4 z-10 space-y-2">
          <Button
            onClick={clearRoute}
            variant="secondary"
            size="sm"
            className="bg-white/90 hover:bg-white shadow-lg"
          >
            <MapPin className="h-4 w-4 mr-1" />
            Clear Route
          </Button>
        </div>
      )}
    </div>
  );
};

export default CafeMap;