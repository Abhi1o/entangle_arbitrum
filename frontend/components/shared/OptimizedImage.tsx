'use client';
import Image from "next/image";
import { useState } from "react";
import { useImageLoading } from "@/hooks/use-image-loading";

interface OptimizedImageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
  priority?: boolean;
  fallbackSrc?: string;
  placeholder?: React.ReactNode;
}

export const OptimizedImage = ({
  src,
  alt,
  width,
  height,
  className = "",
  priority = false,
  fallbackSrc,
  placeholder,
}: OptimizedImageProps) => {
  const [hasError, setHasError] = useState(false);
  const { imageSrc, isLoading, hasError: hookError } = useImageLoading({
    src,
    fallbackSrc,
  });

  const handleError = () => {
    setHasError(true);
  };

  // Show placeholder while loading
  if (isLoading && placeholder) {
    return <>{placeholder}</>;
  }

  // Show fallback or error state
  if (hasError || hookError) {
    if (fallbackSrc) {
      return (
        <Image
          src={fallbackSrc}
          alt={alt}
          width={width}
          height={height}
          className={className}
          priority={priority}
          onError={handleError}
        />
      );
    }
    
    // Return a placeholder div if no fallback
    return (
      <div
        className={`bg-gray-700 flex items-center justify-center ${className}`}
        style={{ width, height }}
      >
        <span className="text-gray-400 text-sm">Image not available</span>
      </div>
    );
  }

  return (
    <Image
      src={imageSrc}
      alt={alt}
      width={width}
      height={height}
      className={className}
      priority={priority}
      onError={handleError}
    />
  );
};
