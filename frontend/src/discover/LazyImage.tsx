import { type ImgHTMLAttributes, useState } from 'react';

interface LazyImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  alt: string;
}

// A shimmer sits behind the photo until it loads, and stays as a plain tile if the photo fails.
export function LazyImage({ alt, className = '', ...imageProps }: LazyImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);

  return (
    <span className="absolute inset-0 block overflow-hidden bg-line">
      {!isLoaded && <span aria-hidden="true" className="shimmer absolute inset-0" />}
      <img
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={() => setIsLoaded(true)}
        className={`h-full w-full object-cover transition-opacity duration-500 ${isLoaded ? 'opacity-100' : 'opacity-0'} ${className}`}
        {...imageProps}
      />
    </span>
  );
}

export function SkeletonRow({ cardClassName }: { cardClassName: string }) {
  return (
    <div aria-hidden="true" className="flex gap-4 overflow-hidden">
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className={`shrink-0 ${cardClassName}`}>
          <div className="shimmer aspect-[2/3] rounded-lg bg-line" />
          <div className="shimmer mt-2 h-4 w-3/4 rounded bg-line" />
          <div className="shimmer mt-1 h-3 w-1/2 rounded bg-line" />
        </div>
      ))}
    </div>
  );
}
