// Critical resources that must load before showing the landing page
import { BRAND } from '@/branding';
import heartlinesLogo from "@/assets/heartlines-logo-white.svg";
import image2085 from "@/assets/hero-carousel/cheesy/pride-couple.jpg";
import twoWomenCouch from "@/assets/studio/two-women-couch.jpg.asset.json";
import bedroom from "@/assets/studio/bedroom.jpg.asset.json";
import twoMenCouch from "@/assets/studio/two-men-couch.jpg.asset.json";
import privacyCouch from "@/assets/studio/privacy-couch.jpg.asset.json";

// Mobile: Load critical above-fold images + first 4 carousel slides
// Desktop: Load all resources for complete initial experience
export const CRITICAL_IMAGES_MOBILE = [
  heartlinesLogo,           // Logo is most critical - must appear instantly
  BRAND.coach.avatarSrc,
  BRAND.phoneLockupSrc,
  twoWomenCouch.url,        // First 4 carousel images for smooth start
  bedroom.url,
  twoMenCouch.url,
  image2085,
] as const;

// Desktop: Preload ALL carousel images for zero progressive loading
export const CRITICAL_IMAGES_DESKTOP = [
  heartlinesLogo,           // Logo is most critical - must appear instantly
  BRAND.coach.avatarSrc,
  BRAND.phoneLockupSrc,
  twoWomenCouch.url,        // All 5 carousel images
  bedroom.url,
  twoMenCouch.url,
  image2085,
  privacyCouch.url,
] as const;

// Use mobile-optimized list for faster initial load
export const CRITICAL_IMAGES = 
  typeof window !== 'undefined' && window.innerWidth < 768
    ? CRITICAL_IMAGES_MOBILE
    : CRITICAL_IMAGES_DESKTOP;

export type CriticalImage = typeof CRITICAL_IMAGES[number];
