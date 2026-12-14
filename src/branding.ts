import kaiPortrait from "./assets/brand/kai-portrait-mature.png.asset.json";

export const BRAND = {
  // Wordmark logo for UI headers and navigation
  wordmarkSrc: "/lovable-uploads/heartlines-logo.png",
  // Heart app icon for favicons and PWA
  iconSrc: "/heartlines-icon.png",
  // Backward compatibility - defaults to icon
  logoSrc: "/heartlines-icon.png",
  // Phone + wordmark + tagline lockup
  phoneLockupSrc: "/lovable-uploads/heartlines-phone-lockup-fresh.png",
  // Sign-up specific logo
  signUpLogoSrc: "/lovable-uploads/heartlines-signup-logo-new.png",
  name: "heartlines",
  alt: "heartlines logo",
  tagline: "powered by laurie ai",
  coach: {
    name: "kai",
    avatarSrc: kaiPortrait.url
  }
};
