import { useState } from 'react';
import { Heart, Navigation, Star, Phone, Clock, Globe, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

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

interface PlaceCardProps {
  place: Place;
  onDirections: (place: Place) => void;
  isFavorited?: boolean;
  onFavoriteChange?: () => void;
}

const PlaceCard = ({ place, onDirections, isFavorited, onFavoriteChange }: PlaceCardProps) => {
  const [favoriting, setFavoriting] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  const handleFavorite = async () => {
    if (!user) {
      toast({
        title: "Please sign in",
        description: "You need to be signed in to save favorites",
        variant: "destructive",
      });
      return;
    }

    setFavoriting(true);
    
    try {
      if (isFavorited) {
        // Remove from favorites
        const { error } = await supabase
          .from('favorites')
          .delete()
          .eq('user_id', user.id)
          .eq('place_id', place.id.toString());

        if (error) throw error;

        toast({
          title: "💔 Removed from favorites",
          description: `${place.name} has been removed from your favorites`,
        });
      } else {
        // Add to favorites
        const { error } = await supabase
          .from('favorites')
          .insert({
            user_id: user.id,
            place_id: place.id.toString(),
            place_name: place.name,
            place_type: place.type,
            address: place.address || '',
            latitude: place.lat,
            longitude: place.lon,
            phone: place.tags?.phone || '',
            website: place.tags?.website || '',
          });

        if (error) throw error;

        toast({
          title: "💖 Added to favorites!",
          description: `${place.name} has been saved to your favorites`,
          className: "border-pink-200 bg-pink-50",
        });
      }

      onFavoriteChange?.();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setFavoriting(false);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Check out ${place.name}!`,
          text: `I found this amazing ${place.type.toLowerCase()} on Pink Cafe Crawl: ${place.name}`,
          url: window.location.href,
        });
      } catch (error) {
        // Fallback to clipboard
        navigator.clipboard.writeText(`Check out ${place.name} - ${place.address || 'Amazing place!'}`);
        toast({
          title: "Copied to clipboard!",
          description: "Share link copied to your clipboard",
        });
      }
    } else {
      navigator.clipboard.writeText(`Check out ${place.name} - ${place.address || 'Amazing place!'}`);
      toast({
        title: "Copied to clipboard!",
        description: "Share text copied to your clipboard",
      });
    }
  };

  // Mock data for enhanced details
  const placeImages = [
    "https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=400&h=300&fit=crop",
    "https://images.unsplash.com/photo-1559329007-40df8a9345d8?w=400&h=300&fit=crop",
    "https://images.unsplash.com/photo-1521017432531-fbd92d768814?w=400&h=300&fit=crop"
  ];

  const businessHours = place.tags?.opening_hours || "Mon-Sun: 8:00 AM - 10:00 PM";
  const phoneNumber = place.tags?.phone || "+1 (555) 123-4567";
  const website = place.tags?.website || "www.example.com";
  const rating = Math.floor(Math.random() * 2) + 4; // Random rating between 4-5

  return (
    <Card className="w-full hover:shadow-xl transition-all duration-300 border-2 border-pink-200/50 bg-gradient-to-br from-card to-card/80 animate-fade-in group">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="font-bold text-lg text-primary group-hover:text-purple-600 transition-colors">
              {place.name}
            </h3>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="secondary" className="bg-gradient-to-r from-primary/10 to-purple-500/10 text-primary">
                {place.type}
              </Badge>
              <div className="flex items-center gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`h-3 w-3 ${
                      i < rating 
                        ? 'text-yellow-400 fill-current' 
                        : 'text-gray-300'
                    }`}
                  />
                ))}
                <span className="text-xs text-muted-foreground ml-1">
                  {rating}.{Math.floor(Math.random() * 10)}
                </span>
              </div>
            </div>
          </div>
          
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleShare}
              className="h-8 w-8 p-0 hover:bg-purple-100 hover:text-purple-600"
            >
              <Share2 className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleFavorite}
              disabled={favoriting}
              className={`h-8 w-8 p-0 transition-all duration-200 ${
                isFavorited 
                  ? 'text-pink-500 hover:text-pink-600 hover:bg-pink-100' 
                  : 'hover:text-pink-500 hover:bg-pink-100'
              }`}
            >
              <Heart 
                className={`h-4 w-4 transition-all duration-200 ${
                  isFavorited ? 'fill-current animate-pulse-soft' : ''
                } ${favoriting ? 'animate-bounce-gentle' : ''}`} 
              />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {place.address && (
          <p className="text-sm text-muted-foreground flex items-start gap-1">
            <span>📍</span>
            {place.address}
          </p>
        )}
        
        {place.distance && (
          <p className="text-sm font-medium text-purple-600">
            📏 {place.distance}
          </p>
        )}

        {/* Image Gallery */}
        <div className="grid grid-cols-3 gap-2 mt-3">
          {placeImages.map((img, index) => (
            <div 
              key={index} 
              className="relative aspect-square rounded-lg overflow-hidden bg-gray-100 hover:scale-105 transition-transform duration-200 cursor-pointer"
            >
              <img 
                src={img} 
                alt={`${place.name} ${index + 1}`}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </div>
          ))}
        </div>

        {/* Enhanced Details Toggle */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowDetails(!showDetails)}
          className="w-full text-xs hover:bg-pink-50 hover:text-primary"
        >
          {showDetails ? 'Hide Details' : 'Show Details'} ✨
        </Button>

        {showDetails && (
          <div className="space-y-2 p-3 bg-gradient-to-r from-pink-50/50 to-purple-50/50 rounded-lg border border-pink-200/30 animate-fade-in">
            <div className="flex items-center gap-2 text-sm">
              <Phone className="h-4 w-4 text-primary" />
              <span className="text-muted-foreground">{phoneNumber}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-primary" />
              <span className="text-muted-foreground">{businessHours}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Globe className="h-4 w-4 text-primary" />
              <span className="text-muted-foreground">{website}</span>
            </div>
          </div>
        )}

        <div className="flex gap-2 pt-2">
          <Button
            onClick={() => onDirections(place)}
            size="sm"
            className="flex-1 bg-gradient-to-r from-primary to-purple-500 hover:from-primary/90 hover:to-purple-500/90 shadow-lg transition-all duration-200 hover:scale-105"
          >
            <Navigation className="h-4 w-4 mr-1" />
            Directions
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default PlaceCard;