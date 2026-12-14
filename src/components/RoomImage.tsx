import { useState } from 'react';

interface RoomImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackIcon?: string;
  fallbackLabel?: string;
}

export function RoomImage({
  src,
  alt,
  className = '',
  fallbackIcon = 'home',
  fallbackLabel,
}: RoomImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-dark-surface-container-low via-dark-surface-container to-dark-surface-container-high text-dark-on-surface-variant ${className}`}
      >
        <span className="material-symbols-outlined text-3xl text-dark-primary" aria-hidden="true">
          {fallbackIcon}
        </span>
        <span className="font-label text-xs tracking-wide">{fallbackLabel ?? alt}</span>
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
    />
  );
}
