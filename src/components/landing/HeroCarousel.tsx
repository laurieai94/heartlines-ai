import React, { useState, useEffect, useRef } from "react";
import { preloadCriticalImages } from '@/utils/imageOptimizer';
import image2085 from "@/assets/hero-carousel/2085-portrait.jpg.asset.json";
import twoWomenCouch from "@/assets/hero-carousel/women-varied.jpg.asset.json";
import bedroom from "@/assets/hero-carousel/bedroom-varied.jpg.asset.json";
import twoMenCouch from "@/assets/hero-carousel/partners-varied.jpg.asset.json";
import privacyCouch from "@/assets/hero-carousel/privacy-varied.jpg.asset.json";

import womenLandscape from "@/assets/hero-carousel/women-varied-landscape.jpg.asset.json";
import bedroomLandscape from "@/assets/hero-carousel/bedroom-varied-landscape.jpg.asset.json";
import partnersLandscape from "@/assets/hero-carousel/partners-varied-landscape.jpg.asset.json";
import prideLandscape from "@/assets/hero-carousel/pride-landscape.jpg.asset.json";
import privacyLandscape from "@/assets/hero-carousel/privacy-varied-landscape.jpg.asset.json";

interface Slide {
  year: string;
  image: string;
  landscape: string;
  tagline: string;
  imageStyle?: React.CSSProperties;
}

const slides: Slide[] = [
  { year: "2065", image: twoWomenCouch.url, landscape: womenLandscape.url, tagline: "what it's all for" },
  { year: "2072", image: bedroom.url, landscape: bedroomLandscape.url, tagline: "what it's all for" },
  { year: "2078", image: twoMenCouch.url, landscape: partnersLandscape.url, tagline: "what it's all for" },
  { year: "2085", image: image2085.url, landscape: prideLandscape.url, tagline: "what it's all for" },
  { year: "2091", image: privacyCouch.url, landscape: privacyLandscape.url, tagline: "what it's all for" },
];

export const HeroCarousel: React.FC = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReducedMotion(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Preload all carousel images on mount
  useEffect(() => {
    const useLandscape = window.matchMedia("(min-width: 768px), (orientation: landscape)").matches;
    const allImages = slides.map(slide => useLandscape ? slide.landscape : slide.image);
    preloadCriticalImages(allImages);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion) return;
    // Check if splash screen has already completed
    const splashComplete = sessionStorage.getItem('homepage_visited') === 'true' ||
                           sessionStorage.getItem('resources_loaded') === 'true';
    
    // Delay timer start if splash is still showing
    const startDelay = splashComplete ? 0 : 3500;
    
    const startTimer = setTimeout(() => {
      intervalRef.current = setInterval(() => {
        setCurrentSlide((prev) => (prev + 1) % slides.length);
      }, 4000);
    }, startDelay);

    return () => {
      clearTimeout(startTimer);
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [paused, reducedMotion]);

  return (
    <div className="relative grid w-full h-[min(125vw,calc(100svh-70px))] md:h-[min(56.25vw,calc(100svh-70px))] [@media(orientation:landscape)]:h-[min(56.25vw,calc(100svh-70px))] overflow-hidden bg-burgundy-800" data-testid="homepage-carousel">
      <button type="button" aria-pressed={paused || reducedMotion}
        onClick={() => setPaused(p => !p)} disabled={reducedMotion}
        className="absolute bottom-4 right-4 z-20 rounded-full bg-burgundy-900/80 px-4 py-2 text-xs text-white border border-white/30">
        {reducedMotion ? 'motion off' : paused ? 'play photos' : 'pause photos'}
      </button>
      {/* SVG filter for film grain noise */}
      <svg className="hidden">
        <filter id="film-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.95" numOctaves="4" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
      </svg>

      {slides.map((slide, index) => (
        <div
          key={slide.year}
          aria-hidden={index !== currentSlide}
          className={`relative col-start-1 row-start-1 h-full min-h-0 min-w-0 motion-safe:transition-opacity motion-safe:duration-[1400ms] ease-[cubic-bezier(0.4,0,0.2,1)] ${
            index === currentSlide ? "opacity-100 z-[2]" : "opacity-0 z-[1]"
          }`}
        >
          {/* Art-directed photos fit the first screen; shared grid space prevents rotation shifts. */}
          <div className="relative w-full h-full">
          <picture>
          <source media="(min-width: 768px), (orientation: landscape)" srcSet={slide.landscape} />
          <img
            src={slide.image}
            alt={`Year ${slide.year}`}
            className="block w-full h-full object-cover object-center [@media(max-height:500px)_and_(orientation:landscape)]:object-[50%_65%]"
            width={slide.year === '2085' ? 960 : 1152}
            height={slide.year === '2085' ? 1200 : 1440}
            style={{ filter: 'sepia(0.12) saturate(0.9) contrast(1.02) brightness(0.98)', ...slide.imageStyle }}
            loading={index < 8 ? "eager" : "lazy"}
            {...({ fetchpriority: index < 4 ? "high" : undefined } as any)}
          />
          </picture>

          {/* Film grain overlay */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              filter: 'url(#film-grain)',
              mixBlendMode: 'soft-light',
              opacity: 0.62,
            }}
          />

          {/* Secondary grain layer for dust/scratches in shadows */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              filter: 'url(#film-grain)',
              mixBlendMode: 'multiply',
              opacity: 0.2,
            }}
          />

          {/* Vignette overlay */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: 'radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.45) 100%)',
            }}
          />
          <div className="absolute inset-x-0 bottom-0 h-1/4 pointer-events-none bg-gradient-to-t from-black/50 to-transparent" />
          {/* Year Number - Bottom Left */}
          <div className="absolute bottom-3 left-4 md:bottom-8 md:left-12 z-10" data-testid={`photo-caption-${slide.year}`}>
            <h2 
                className="text-4xl md:text-6xl font-brand leading-none mb-2"
              style={{
                background: 'linear-gradient(135deg, #ff8a50 0%, #ff7a70 50%, #ff6b9d 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}
            >
              {slide.year}
            </h2>
            
            {/* Tagline */}
            <p className="text-white text-sm md:text-2xl font-sans tracking-wide drop-shadow-lg">
              {slide.tagline}
            </p>
          </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default HeroCarousel;
