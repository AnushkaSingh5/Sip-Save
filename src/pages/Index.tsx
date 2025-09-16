import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Coffee, MapPin, Search, LogOut, User, Moon, Sun, Heart, Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import CafeMap from '@/components/CafeMap';
import PlaceCard from '@/components/PlaceCard';
import FavoritesList from '@/components/FavoritesList';
import { supabase } from '@/integrations/supabase/client';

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

const Index = () => {
  const [places, setPlaces] = useState<Place[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [radius, setRadius] = useState('1000');
  const [loading, setLoading] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [searchCenter, setSearchCenter] = useState<{ lat: number; lon: number } | null>(null);
  const [darkMode, setDarkMode] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [favoritesRefresh, setFavoritesRefresh] = useState(0);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  
  const { user, loading: authLoading, signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    if (user) {
      fetchUserFavorites();
    }
  }, [user]);

  const fetchUserFavorites = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('favorites')
        .select('place_id')
        .eq('user_id', user.id);

      if (error) throw error;

      setFavorites(data?.map(f => f.place_id) || []);
    } catch (error: any) {
      console.error('Error fetching favorites:', error);
    }
  };

  const getUserLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Geolocation not supported",
        description: "Your browser doesn't support location services",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const location = {
          lat: position.coords.latitude,
          lon: position.coords.longitude,
        };
        setUserLocation(location);
        setSearchCenter(location);
        setLoading(false);
        toast({
          title: "📍 Location found!",
          description: "Using your current location to find nearby places",
        });
      },
      (error) => {
        setLoading(false);
        toast({
          title: "Location error",
          description: "Could not get your location. Please enter a city name.",
          variant: "destructive",
        });
      }
    );
  };

  const geocodePlace = async (query: string) => {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`;
    
    try {
      const response = await fetch(url, {
        headers: { Accept: 'application/json' }
      });
      const data = await response.json();
      
      if (data && data.length > 0) {
        return {
          lat: parseFloat(data[0].lat),
          lon: parseFloat(data[0].lon),
          display_name: data[0].display_name
        };
      }
      throw new Error('Location not found');
    } catch (error) {
      throw error;
    }
  };

  const buildOverpassQuery = (lat: number, lon: number, radiusMeters: number) => {
    return `
      [out:json][timeout:25];
      (
        node(around:${radiusMeters},${lat},${lon})[amenity~"cafe|restaurant|fast_food"];
        way(around:${radiusMeters},${lat},${lon})[amenity~"cafe|restaurant|fast_food"];
        relation(around:${radiusMeters},${lat},${lon})[amenity~"cafe|restaurant|fast_food"];

        node(around:${radiusMeters},${lat},${lon})[shop=coffee];
        way(around:${radiusMeters},${lat},${lon})[shop=coffee];
        relation(around:${radiusMeters},${lat},${lon})[shop=coffee];
      );
      out center;
    `;
  };

  const fetchPlaces = async (lat: number, lon: number, radius: number) => {
    const query = buildOverpassQuery(lat, lon, radius);
    const url = 'https://overpass-api.de/api/interpreter';
    
    try {
      const response = await fetch(url, {
        method: 'POST',
        body: query,
        headers: { 'Content-Type': 'text/plain' }
      });
      
      if (!response.ok) {
        throw new Error(`Overpass API error: ${response.status}`);
      }
      
      const data = await response.json();
      return data.elements;
    } catch (error) {
      throw error;
    }
  };

  const haversineDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const toRad = (x: number) => x * Math.PI / 180;
    const R = 6371e3; // Earth's radius in meters
    const φ1 = toRad(lat1), φ2 = toRad(lat2);
    const Δφ = toRad(lat2 - lat1), Δλ = toRad(lon2 - lon1);
    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c; // distance in meters
  };

  const searchPlaces = async () => {
    setLoading(true);
    
    try {
      let center = searchCenter;
      
      if (searchQuery.trim()) {
        const geocoded = await geocodePlace(searchQuery.trim());
        center = { lat: geocoded.lat, lon: geocoded.lon };
        setSearchCenter(center);
      } else if (userLocation) {
        center = userLocation;
        setSearchCenter(center);
      } else {
        toast({
          title: "No location specified",
          description: "Please enter a city name or use your current location",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      const radiusNum = Number(radius);
      const elements = await fetchPlaces(center.lat, center.lon, radiusNum);
      
      const processedPlaces: Place[] = elements
        .filter((el: any) => {
          const lat = el.lat !== undefined ? el.lat : (el.center && el.center.lat);
          const lon = el.lon !== undefined ? el.lon : (el.center && el.center.lon);
          return lat && lon;
        })
        .map((el: any) => {
          const lat = el.lat !== undefined ? el.lat : el.center.lat;
          const lon = el.lon !== undefined ? el.lon : el.center.lon;
          
          let type = '';
          if (el.tags) {
            if (el.tags.amenity === 'cafe') type = 'Cafe';
            else if (el.tags.amenity === 'restaurant') type = 'Restaurant';
            else if (el.tags.amenity === 'fast_food') type = 'Fast Food';
            else if (el.tags.shop === 'coffee') type = 'Coffee Shop';
          }
          
          const rawName = (el.tags && (el.tags.name || el.tags['name:en'])) || null;
          const name = rawName ? rawName : `Unnamed ${type || 'Place'}`;
          
          const address = (el.tags && (
            el.tags['addr:street'] 
              ? (el.tags['addr:street'] + (el.tags['addr:housenumber'] ? ' ' + el.tags['addr:housenumber'] : '')) 
              : (el.tags['addr:full'] || '')
          )) || '';
          
          const distance = center ? (haversineDistance(center.lat, center.lon, lat, lon) / 1000).toFixed(2) + ' km' : '';
          
          return {
            id: el.id,
            name,
            type,
            lat,
            lon,
            address,
            distance,
            tags: el.tags
          };
        });

      setPlaces(processedPlaces);
      
      if (processedPlaces.length === 0) {
        toast({
          title: "No places found",
          description: "Try searching in a different area or increasing the radius",
        });
      } else {
        toast({
          title: `✨ Found ${processedPlaces.length} places!`,
          description: "Discover amazing cafes and restaurants near you",
        });
      }
    } catch (error: any) {
      toast({
        title: "Search failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDirections = async (place: Place) => {
    setSelectedPlace(place);
    // The map component will handle showing directions
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  const handleFavoriteChange = () => {
    fetchUserFavorites();
    setFavoritesRefresh(prev => prev + 1);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-accent/30 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-bounce-gentle mb-4">
            <Coffee className="h-16 w-16 text-primary mx-auto" />
          </div>
          <p className="text-lg text-muted-foreground">Loading your cafe adventure...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect to auth
  }

  return (
    <div className="h-screen flex bg-gradient-to-br from-background via-secondary/20 to-accent/30">
      {/* Sidebar */}
      <div className="w-96 p-6 overflow-auto border-r-2 border-pink-200/50 bg-card/95 backdrop-blur-sm">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-full bg-gradient-to-r from-primary to-purple-500 animate-pulse-soft">
                <Coffee className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-purple-500 bg-clip-text text-transparent">
                  Pink Cafe Crawl
                </h1>
                <p className="text-xs text-muted-foreground">
                  Hey {user.email?.split('@')[0]}! ✨
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDarkMode(!darkMode)}
                className="h-8 w-8 p-0"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                className="h-8 w-8 p-0 hover:text-red-500"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Search Controls */}
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input
                placeholder="Enter city or area..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 border-2 border-pink-200/50 focus:border-primary"
                onKeyDown={(e) => e.key === 'Enter' && searchPlaces()}
              />
              <Select value={radius} onValueChange={setRadius}>
                <SelectTrigger className="w-24 border-2 border-pink-200/50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="500">500m</SelectItem>
                  <SelectItem value="1000">1km</SelectItem>
                  <SelectItem value="2000">2km</SelectItem>
                  <SelectItem value="5000">5km</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex gap-2">
              <Button
                onClick={getUserLocation}
                variant="outline"
                className="flex-1 border-2 border-pink-200/50 hover:bg-pink-50"
                disabled={loading}
              >
                <MapPin className="h-4 w-4 mr-2" />
                Use My Location
              </Button>
              <Button
                onClick={searchPlaces}
                className="flex-1 bg-gradient-to-r from-primary to-purple-500 hover:from-primary/90 hover:to-purple-500/90"
                disabled={loading}
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                ) : (
                  <Search className="h-4 w-4 mr-2" />
                )}
                Find Places
              </Button>
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="space-y-4">
          {places.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="h-5 w-5 text-primary" />
                <h2 className="font-semibold text-primary">
                  Found {places.length} Places
                </h2>
              </div>
              <div className="space-y-3 max-h-96 overflow-auto">
                {places.map((place, index) => (
                  <div key={place.id} style={{ animationDelay: `${index * 100}ms` }}>
                    <PlaceCard
                      place={place}
                      onDirections={handleDirections}
                      isFavorited={favorites.includes(place.id.toString())}
                      onFavoriteChange={handleFavoriteChange}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Favorites */}
          <div>
            <FavoritesList 
              onPlaceSelect={(place) => setSelectedPlace(place)}
              refresh={favoritesRefresh}
            />
          </div>

          {/* Footer */}
          <div className="pt-4 text-xs text-muted-foreground border-t border-pink-200/30">
            <p>✨ Built with Leaflet + OpenStreetMap + Overpass API</p>
            <p>🌸 For demo use - please be gentle with requests</p>
          </div>
        </div>
      </div>

      {/* Map */}
      <div className="flex-1 relative">
        <CafeMap
          places={places}
          center={searchCenter}
          onPlaceSelect={setSelectedPlace}
          userLocation={userLocation}
          selectedPlace={selectedPlace}
        />
      </div>
    </div>
  );
};

export default Index;
