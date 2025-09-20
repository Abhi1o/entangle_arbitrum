"use client";

import { useState, useEffect } from 'react';
import Image from 'next/image';

interface OptimizedLoadingProps {
  className?: string;
}

export function OptimizedLoading({ className = "w-24 h-24" }: OptimizedLoadingProps) {
  const [showVideo, setShowVideo] = useState(false);

  useEffect(() => {
    // Show video after a short delay to ensure the static image is the LCP
    const timer = setTimeout(() => {
      setShowVideo(true);
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className={`relative ${className}`}>
      {!showVideo ? (
        // Static image as LCP element - loads immediately
        <Image
          src="/assets/logos/hero_logo.svg"
          alt="Loading"
          width={96}
          height={96}
          priority
          fetchPriority="high"
          className="w-full h-full rounded-2xl object-contain animate-pulse"
        />
      ) : (
        // Video loads after static image is rendered
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          className="w-full h-full rounded-2xl object-contain"
        >
          <source src="/assets/logo_animation_loading.mp4" type="video/mp4" />
        </video>
      )}
    </div>
  );
}
