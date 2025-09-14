// Unsplash API utility
// To use Unsplash images, you need to:
// 1. Create an account at https://unsplash.com/developers
// 2. Create a new application to get your access key
// 3. Add your access key to your environment variables or replace the placeholder below

const UNSPLASH_ACCESS_KEY = import.meta.env.VITE_UNSPLASH_ACCESS_KEY || 'demo-key';

export const getUnsplashImages = async (query: string, count: number = 3) => {
  // For demo purposes, return placeholder images if no API key is provided
  if (UNSPLASH_ACCESS_KEY === 'demo-key') {
    const placeholderImages = [
      `https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=400&h=300&fit=crop&auto=format`,
      `https://images.unsplash.com/photo-1559329007-40df8a9345d8?w=400&h=300&fit=crop&auto=format`,
      `https://images.unsplash.com/photo-1521017432531-fbd92d768814?w=400&h=300&fit=crop&auto=format`,
      `https://images.unsplash.com/photo-1445116572660-236099ec97a0?w=400&h=300&fit=crop&auto=format`,
      `https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=400&h=300&fit=crop&auto=format`,
      `https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=300&fit=crop&auto=format`
    ];
    
    // Return random images from the placeholder set
    const shuffled = placeholderImages.sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
  }

  try {
    const response = await fetch(`https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=${count}&client_id=${UNSPLASH_ACCESS_KEY}`);
    
    if (!response.ok) {
      throw new Error('Failed to fetch from Unsplash');
    }
    
    const data = await response.json();
    return data.results.map((img: any) => img.urls.small);
  } catch (error) {
    console.warn('Failed to fetch Unsplash images, using fallback:', error);
    // Fallback to placeholder images
    const placeholderImages = [
      `https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=400&h=300&fit=crop&auto=format`,
      `https://images.unsplash.com/photo-1559329007-40df8a9345d8?w=400&h=300&fit=crop&auto=format`,
      `https://images.unsplash.com/photo-1521017432531-fbd92d768814?w=400&h=300&fit=crop&auto=format`
    ];
    return placeholderImages.slice(0, count);
  }
};