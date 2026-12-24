import { useState } from 'react';
import { CakeSlice } from 'lucide-react';

interface SafeImageProps {
  src: string | null;
  alt: string;
  className?: string;
}

export function SafeImage({ src, alt, className = '' }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#ECECF0] text-[#5C5763] ${className}`}
        role="img"
        aria-label={alt}
      >
        <CakeSlice className="h-8 w-8 text-[#8B8694]" strokeWidth={1.5} aria-hidden="true" />
        <span className="mt-2 px-3 text-center text-xs text-[#5C5763] line-clamp-1">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
}
