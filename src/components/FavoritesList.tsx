import { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import PlaceCard from './PlaceCard';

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
      }
    };
    onPlaceSelect(place);
  };

  const handleFavoriteChange = () => {
    fetchFavorites();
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
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Heart className="h-5 w-5 text-primary fill-current animate-pulse-soft" />
        <h3 className="font-semibold text-primary">
          Your Favorites ({favorites.length})
        </h3>
      </div>

      <div className="space-y-3">
        {favorites.map((favorite, index) => {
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
            }
          };
          
          return (
            <div 
              key={favorite.id} 
              style={{ animationDelay: `${index * 100}ms` }} 
              className="animate-fade-in"
            >
              <PlaceCard
                place={place}
                onDirections={(place) => onPlaceSelect(place)}
                isFavorited={true}
                onFavoriteChange={handleFavoriteChange}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default FavoritesList;