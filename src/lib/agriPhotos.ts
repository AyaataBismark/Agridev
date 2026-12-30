import type { CropKey } from "@/types/agridev";

export const AGRI_PHOTOS = {
  // Hero & Banners
  farmerHero: "/images/farmer-hero.jpg",
  buyerHero: "/images/buyer-hero.jpg",
  driverHero: "/images/driver-hero.jpg",
  farmerAdwoa: "/images/farmer-adwoa.jpg",
  farmFieldBanner:
    "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1000&q=80",
  harvestTruckBanner:
    "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=900&q=80",
  cratesStack:
    "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80",
  solarCooling:
    "https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=700&q=80",
  compostSoil:
    "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=700&q=80",
  marketStall:
    "https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=800&q=80",
  seaPort:
    "https://images.unsplash.com/photo-1494412574643-ff11b0a5c1c3?auto=format&fit=crop&w=800&q=80",
  airCargo:
    "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=800&q=80",
};

export const CROP_PHOTOS: Record<CropKey, string> = {
  tomatoes:
    "https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=600&q=80",
  garden_eggs:
    "https://upload.wikimedia.org/wikipedia/commons/a/a4/Garden_Egg%28Fresh%29.jpg",
  plantains:
    "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=600&q=80",
  mangoes:
    "https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=600&q=80",
  pineapples:
    "https://images.unsplash.com/photo-1550258987-190a2d41a8ba?auto=format&fit=crop&w=600&q=80",
  onions:
    "https://images.unsplash.com/photo-1508747703725-719777637510?auto=format&fit=crop&w=600&q=80",
  peppers:
    "https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?auto=format&fit=crop&w=600&q=80",
};

export function getCropPhoto(cropKey: CropKey, customUrl?: string): string {
  if (customUrl) return customUrl;
  return CROP_PHOTOS[cropKey] ?? CROP_PHOTOS.tomatoes;
}
