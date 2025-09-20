"use client";

import { useEffect } from 'react';

export function OptimizedFontLoader() {
  useEffect(() => {
    // Load fonts asynchronously after initial render
    const loadFonts = () => {
      const link = document.createElement('link');
      link.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@400..700&family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&display=swap';
      link.rel = 'stylesheet';
      link.media = 'print';
      link.onload = () => {
        link.media = 'all';
      };
      document.head.appendChild(link);
    };

    // Load fonts after a short delay to not block initial render
    const timer = setTimeout(loadFonts, 100);
    
    return () => clearTimeout(timer);
  }, []);

  return null;
}
