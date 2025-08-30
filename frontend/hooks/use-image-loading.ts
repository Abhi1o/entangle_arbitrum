import { useState, useEffect } from 'react';

interface UseImageLoadingProps {
  src: string;
  fallbackSrc?: string;
}

export const useImageLoading = ({ src, fallbackSrc }: UseImageLoadingProps) => {
  const [imageSrc, setImageSrc] = useState(src);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setIsLoading(true);
    setHasError(false);
    setImageSrc(src);

    const img = new Image();
    
    img.onload = () => {
      setIsLoading(false);
      setHasError(false);
    };

    img.onerror = () => {
      setIsLoading(false);
      setHasError(true);
      
      // Try fallback if available
      if (fallbackSrc && fallbackSrc !== src) {
        setImageSrc(fallbackSrc);
        const fallbackImg = new Image();
        fallbackImg.onload = () => {
          setIsLoading(false);
          setHasError(false);
        };
        fallbackImg.onerror = () => {
          setIsLoading(false);
          setHasError(true);
        };
        fallbackImg.src = fallbackSrc;
      }
    };

    img.src = src;

    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [src, fallbackSrc]);

  return {
    imageSrc,
    isLoading,
    hasError,
  };
};
