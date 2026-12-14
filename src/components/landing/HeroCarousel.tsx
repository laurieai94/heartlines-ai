import React, { useState, useEffect, useRef } from "react";
import { preloadCriticalImages } from '@/utils/imageOptimizer';
import image2085 from "@/assets/hero-carousel/2085-portrait.jpg.asset.json";
import twoWomenCouch from "@/assets/hero-carousel/women-wide.jpg.asset.json";
import bedroom from "@/assets/hero-carousel/bedroom-wide.jpg.asset.json";
import twoMenCouch from "@/assets/hero-carousel/partners-wide.jpg.asset.json";
import privacyCouch from "@/assets/hero-carousel/privacy-wide.jpg.asset.json";


interface Slide {
  year: string;
  image: string;
  tagline: string;
  imageStyle?: React.CSSProperties;
}

const slides: Slide[] = [
  { year: "2065", image: twoWomenCouch.url, tagline: "what it's all for" },
  { year: "2072", image: bedroom.url, tagline: "what it's all for" },
  { year: "2078", image: twoMenCouch.url, tagline: "what it's all for" },
  { year: "2085", image: image2085.url, tagline: "what it's all for" },
  { year: "2091", image: privacyCouch.url, tagline: "what it's all for" },
];

export const HeroCarousel: React.FC = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Preload all carousel images on mount
  useEffect(() => {
    const allImages = slides.map(slide => slide.image);
    preloadCriticalImages(allImages);
  }, []);

  useEffect(() => {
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
  }, []);

  return (
    <div className="relative grid w-full overflow-hidden bg-burgundy-800" data-testid="homepage-carousel">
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
          className={`relative col-start-1 row-start-1 self-start min-w-0 transition-opacity duration-[1400ms] ease-[cubic-bezier(0.4,0,0.2,1)] ${
            index === currentSlide ? "opacity-100 z-[2]" : "opacity-0 z-[1]"
          }`}
        >
          {/* Full-width natural-height photos; shared grid space prevents rotation layout shifts. */}
          <div className="relative w-full">
          <img
            src={slide.image}
            alt={`Year ${slide.year}`}
            className="block w-full h-auto"
            width={slide.year === '2085' ? 960 : 1152}
            height={slide.year === '2085' ? 1200 : 1440}
            style={{ objectPosition: 'center', filter: 'sepia(0.12) saturate(0.9) contrast(1.02) brightness(0.98)', ...slide.imageStyle }}
            loading={index < 8 ? "eager" : "lazy"}
            {...({ fetchpriority: index < 4 ? "high" : undefined } as any)}
          />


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
