// Critical resources that must load before showing the landing page
import { BRAND } from '@/branding';
import heartlinesLogo from "@/assets/heartlines-logo-white.svg";
import image2085 from "@/assets/hero-carousel/2085-portrait.jpg.asset.json";
import twoWomenCouch from "@/assets/hero-carousel/women-varied.jpg.asset.json";
import bedroom from "@/assets/hero-carousel/bedroom-varied.jpg.asset.json";
import twoMenCouch from "@/assets/hero-carousel/partners-varied.jpg.asset.json";

import womenLandscape from "@/assets/hero-carousel/women-varied-landscape.jpg.asset.json";
import bedroomLandscape from "@/assets/hero-carousel/bedroom-varied-landscape.jpg.asset.json";
import partnersLandscape from "@/assets/hero-carousel/partners-varied-landscape.jpg.asset.json";
import prideLandscape from "@/assets/hero-carousel/pride-landscape.jpg.asset.json";
import privacyLandscape from "@/assets/hero-carousel/privacy-varied-landscape.jpg.asset.json";

// Mobile: Load critical above-fold images + first 4 carousel slides
// Desktop: Load all resources for complete initial experience
export const CRITICAL_IMAGES_MOBILE = [
  heartlinesLogo,           // Logo is most critical - must appear instantly
  BRAND.coach.avatarSrc,
  BRAND.phoneLockupSrc,
  twoWomenCouch.url,        // First 4 carousel images for smooth start
  bedroom.url,
  twoMenCouch.url,
  image2085.url,
] as const;

// Desktop: Preload ALL carousel images for zero progressive loading
export const CRITICAL_IMAGES_DESKTOP = [
  heartlinesLogo,           // Logo is most critical - must appear instantly
  BRAND.coach.avatarSrc,
  BRAND.phoneLockupSrc,
  womenLandscape.url,        // All 5 carousel images
  bedroomLandscape.url,
  partnersLandscape.url,
  prideLandscape.url,
  privacyLandscape.url,
] as const;

// Use mobile-optimized list for faster initial load
export const CRITICAL_IMAGES = 
  typeof window !== 'undefined' && !window.matchMedia('(min-width: 768px), (orientation: landscape)').matches
    ? CRITICAL_IMAGES_MOBILE
    : CRITICAL_IMAGES_DESKTOP;

export type CriticalImage = typeof CRITICAL_IMAGES[number];
