// src/lib/unsplash.ts

const UNSPLASH_ACCESS_KEY = import.meta.env.VITE_UNSPLASH_ACCESS_KEY;

/**
 * Fetch up to 3 unique Unsplash images for a given cafe.
 * If no images are found, use random Unsplash images.
 * If Unsplash fails, return a few generic cafe images.
 */
export async function getUnsplashImagesForCafe(cafe: any): Promise<string[]> {
  if (!UNSPLASH_ACCESS_KEY) {
    console.error("Unsplash access key is missing.");
    return [];
  }

  const GENERIC_CAFE_IMAGES = [
    "https://images.unsplash.com/photo-1514933651103-005eec06c04b?q=80&w=1974&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    "https://images.unsplash.com/photo-1509042239860-f550ce710b93?crop=entropy&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?crop=entropy&fit=crop&w=400&q=80"
  ];

  try {
    const queryParts: string[] = ["cafe", "coffee"];
    if (cafe?.name) queryParts.push(cafe.name);
    if (cafe?.cuisine) queryParts.push(cafe.cuisine);
    if (cafe?.amenity) queryParts.push(cafe.amenity);

    const query = queryParts.join(" ");

    // 1️⃣ Try search query
    let res = await fetch(
      `https://api.unsplash.com/search/photos?query=${encodeURIComponent(
        query
      )}&per_page=10&client_id=${UNSPLASH_ACCESS_KEY}`
    );

    if (!res.ok) throw new Error("Unsplash search failed");

    let data = await res.json();
    let results = data.results || [];

    // 2️⃣ If no results, use random images
    if (results.length === 0) {
      res = await fetch(
        `https://api.unsplash.com/photos/random?query=cafe&count=3&client_id=${UNSPLASH_ACCESS_KEY}`
      );
      if (res.ok) {
        const randomData = await res.json();
        results = Array.isArray(randomData) ? randomData : [randomData];
      }
    }

    // 3️⃣ Extract unique URLs
    const urlsSet = new Set<string>(
      results.map((img: any) => img.urls?.small).filter(Boolean)
    );
    const uniqueImages: string[] = Array.from(urlsSet).slice(0, 3);

    // 4️⃣ If still empty, use generic images
    return uniqueImages.length > 0 ? uniqueImages : GENERIC_CAFE_IMAGES;
  } catch (error) {
    console.error("Error fetching Unsplash images:", error);
    return GENERIC_CAFE_IMAGES;
  }
}



