import { useState, useEffect } from 'react';
import { Heart, Navigation, Star, Phone, Clock, Globe, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { getUnsplashImages } from '@/utils/unsplash';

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
  const [placeImages, setPlaceImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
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

  const fetchUnsplashImages = async () => {
    setLoading(true);
    try {
      // Create unique search queries for each place using multiple approaches
      const placeIdHash = place.id.toString();
      const nameHash = place.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      
      // Multiple query variations to ensure uniqueness
      const queryVariations = [
        `${place.type.toLowerCase()} interior design`,
        `${place.type.toLowerCase()} atmosphere cozy`,
        `${place.type.toLowerCase()} modern decor`,
        `${place.type.toLowerCase()} vintage style`,
        `${place.type.toLowerCase()} minimalist design`,
        `coffee shop aesthetic`,
        `restaurant ambiance lighting`,
        `cafe seating area`,
        `food service counter`,
        `dining room elegant`
      ];
      
      // Use both place ID and name to create unique index
      const combinedHash = (placeIdHash + nameHash).split('').reduce((a, b) => {
        a = ((a << 5) - a + b.charCodeAt(0)) & 0xffffffff;
        return a < 0 ? a * -2 : a;
      }, 0);
      
      const uniqueIndex = Math.abs(combinedHash) % queryVariations.length;
      const selectedQuery = queryVariations[uniqueIndex];
      
      const images = await getUnsplashImages(selectedQuery, 3);
      setPlaceImages(images);
    } catch (error) {
      console.error('Error fetching images:', error);
      setPlaceImages([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUnsplashImages();
  }, [place.id]);

  const handleShare = async () => {
    const shareText = `${place.name} - ${place.type}${place.address ? ` at ${place.address}` : ''}`;
    const shareUrl = `https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lon}`;
    const fullShareText = `${shareText}\n${shareUrl}`;
    
    // Check if Web Share API is supported and available
    if (navigator.share && navigator.canShare && navigator.canShare({ text: fullShareText })) {
      try {
        await navigator.share({
          title: `Check out ${place.name}!`,
          text: shareText,
          url: shareUrl,
        });
        toast({
          title: "✨ Shared successfully!",
          description: "Thanks for sharing this place",
        });
        return;
      } catch (error: any) {
        // If user cancelled, don't show error
        if (error.name === 'AbortError') {
          return;
        }
      }
    }
    
    // Fallback to clipboard
    try {
      await navigator.clipboard.writeText(fullShareText);
      toast({
        title: "📋 Copied to clipboard!",
        description: "Share text copied - you can paste it anywhere",
      });
    } catch (clipboardError) {
      // Final fallback - create a temporary text area
      const textArea = document.createElement('textarea');
      textArea.value = fullShareText;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      
      try {
        document.execCommand('copy');
        toast({
          title: "📋 Copied to clipboard!",
          description: "Share text copied - you can paste it anywhere",
        });
      } catch (execError) {
        toast({
          title: "❌ Share failed",
          description: "Unable to share or copy. Try selecting and copying manually.",
          variant: "destructive",
        });
      } finally {
        document.body.removeChild(textArea);
      }
    }
  };

  // Extract real data from OSM tags
  const businessHours = place.tags?.opening_hours || "Not available";
  const phoneNumber = place.tags?.phone || "Not available";
  const website = place.tags?.website || place.tags?.['contact:website'] || "Not available";
  const email = place.tags?.email || place.tags?.['contact:email'] || "Not available";
  const cuisine = place.tags?.cuisine || "Not specified";
  const takeaway = place.tags?.takeaway || "Not specified";
  const wifi = place.tags?.wifi || place.tags?.internet_access || "Not specified";
  const rating = place.tags?.['stars'] || "Not rated";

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
              {cuisine !== "Not specified" && (
                <Badge variant="outline" className="text-xs">
                  {cuisine}
                </Badge>
              )}
              {rating !== "Not rated" && (
                <div className="flex items-center gap-1">
                  <Star className="h-3 w-3 text-yellow-400 fill-current" />
                  <span className="text-xs text-muted-foreground">
                    {rating}
                  </span>
                </div>
              )}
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
        {placeImages.length > 0 && (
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
        )}
        {loading && (
          <div className="grid grid-cols-3 gap-2 mt-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="aspect-square rounded-lg bg-gray-200 animate-pulse" />
            ))}
          </div>
        )}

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
            {phoneNumber !== "Not available" && (
              <div className="flex items-center gap-2 text-sm">
                <Phone className="h-4 w-4 text-primary" />
                <span className="text-muted-foreground">{phoneNumber}</span>
              </div>
            )}
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-primary" />
              <span className="text-muted-foreground">{businessHours}</span>
            </div>
            {website !== "Not available" && (
              <div className="flex items-center gap-2 text-sm">
                <Globe className="h-4 w-4 text-primary" />
                <a 
                  href={website.startsWith('http') ? website : `https://${website}`} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  {website}
                </a>
              </div>
            )}
            {email !== "Not available" && (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-primary">@</span>
                <a 
                  href={`mailto:${email}`}
                  className="text-primary hover:underline"
                >
                  {email}
                </a>
              </div>
            )}
            {wifi !== "Not specified" && (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-primary">📶</span>
                <span className="text-muted-foreground">WiFi: {wifi}</span>
              </div>
            )}
            {takeaway !== "Not specified" && (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-primary">🥡</span>
                <span className="text-muted-foreground">Takeaway: {takeaway}</span>
              </div>
            )}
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