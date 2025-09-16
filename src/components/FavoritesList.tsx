import { useEffect, useState } from 'react';
import { Heart, Trash2, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface Favorite {
  id: string;
  place_id: string;
  place_name: string;
  place_type: string;
  address: string;
  latitude: number;
  longitude: number;
  phone?: string;
  website?: string;
  cuisine?: string;
  amenity?: string;
  image?: string;
  created_at: string;
}

interface FavoritesListProps {
  onPlaceSelect: (place: any) => void;
  refresh: number;
}

const FavoritesList = ({ onPlaceSelect, refresh }: FavoritesListProps) => {
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (user) {
      fetchFavorites();
    } else {
      setFavorites([]);
      setLoading(false);
    }
  }, [user, refresh]);

  const fetchFavorites = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('favorites')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setFavorites(data || []);
    } catch (error: any) {
      toast({
        title: "Error loading favorites",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const removeFavorite = async (favoriteId: string, placeName: string) => {
    try {
      const { error } = await supabase
        .from('favorites')
        .delete()
        .eq('id', favoriteId);

      if (error) throw error;

      setFavorites(favorites.filter(fav => fav.id !== favoriteId));
      
      toast({
        title: "💔 Removed from favorites",
        description: `${placeName} has been removed from your favorites`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handlePlaceClick = (favorite: Favorite) => {
    const place = {
      id: favorite.place_id,
      name: favorite.place_name,
      type: favorite.place_type,
      lat: favorite.latitude,
      lon: favorite.longitude,
      address: favorite.address,
      tags: {
        phone: favorite.phone,
        website: favorite.website,
      },
      cuisine: favorite.cuisine,
      amenity: favorite.amenity,
      image: favorite.image,
    };
    onPlaceSelect(place);
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-20 bg-gradient-to-r from-pink-100 to-purple-100 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  if (!user) {
    return (
      <Card className="border-2 border-pink-200/50 bg-gradient-to-br from-card to-secondary/20">
        <CardContent className="flex flex-col items-center justify-center py-8 text-center">
          <Heart className="h-12 w-12 text-pink-300 mb-4" />
          <p className="text-muted-foreground">
            Sign in to save your favorite places! 💕
          </p>
        </CardContent>
      </Card>
    );
  }

  if (favorites.length === 0) {
    return (
      <Card className="border-2 border-pink-200/50 bg-gradient-to-br from-card to-secondary/20">
        <CardContent className="flex flex-col items-center justify-center py-8 text-center">
          <Heart className="h-12 w-12 text-pink-300 mb-4 animate-pulse-soft" />
          <p className="text-muted-foreground mb-2">
            No favorites yet! ✨
          </p>
          <p className="text-sm text-muted-foreground">
            Start exploring and tap the 💖 to save places you love
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-4">
        <Heart className="h-5 w-5 text-primary fill-current animate-pulse-soft" />
        <h3 className="font-semibold text-primary">
          Your Favorites ({favorites.length})
        </h3>
      </div>

      {favorites.map((favorite, index) => (
        <Card 
          key={favorite.id} 
          className="border-2 border-pink-200/50 bg-gradient-to-br from-card to-pink-50/30 hover:shadow-lg transition-all duration-200 hover:scale-[1.02] cursor-pointer animate-fade-in group"
          style={{ animationDelay: `${index * 100}ms` }}
          onClick={() => handlePlaceClick(favorite)}
        >
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                {favorite.image && (
                  <img 
                    src={favorite.image} 
                    alt={favorite.place_name} 
                    className="w-full h-24 object-cover rounded-md mb-2" 
                  />
                )}
                <h4 className="font-semibold text-primary group-hover:text-purple-600 transition-colors">
                  {favorite.place_name}
                </h4>
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                  <span>{favorite.place_type}</span>
                  {favorite.cuisine && <span>• {favorite.cuisine}</span>}
                </div>
                {favorite.amenity && (
                  <p className="text-xs text-muted-foreground mb-1">{favorite.amenity}</p>
                )}
                {favorite.address && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {favorite.address}
                  </p>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  removeFavorite(favorite.id, favorite.place_name);
                }}
                className="h-8 w-8 p-0 text-pink-500 hover:text-red-500 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default FavoritesList;

