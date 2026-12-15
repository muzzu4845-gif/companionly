import { useState } from 'react';
import { imageUrl } from '../services/api.js';

const SIZES = {
  xs: 'h-8 w-8 text-[10px]',
  sm: 'h-10 w-10 text-xs',
  md: 'h-14 w-14 text-sm',
  lg: 'h-20 w-20 text-lg',
  xl: 'h-28 w-28 text-2xl',
  hero: 'h-full w-full text-5xl',
};

const initialsOf = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase() || '?';

export default function Avatar({ src, name, size = 'md', online, ring = false, className = '' }) {
  // Remember which URL failed rather than a boolean, so changing `src` retries.
  const [failedSrc, setFailedSrc] = useState(null);
  const showImage = Boolean(src) && failedSrc !== src;

  return (
    <span className={`relative inline-flex shrink-0 ${className}`}>
      <span
        className={`${SIZES[size] || SIZES.md} ${
          ring ? 'ring-2 ring-white' : ''
        } grid place-items-center overflow-hidden rounded-full bg-brand-gradient font-display font-bold text-white`}
      >
        {showImage ? (
          <img
            src={imageUrl(src)}
            alt={name || 'Profile'}
            onError={() => setFailedSrc(src)}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <span aria-hidden>{initialsOf(name)}</span>
        )}
      </span>
      {online !== undefined && (
        <span
          className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white ${
            online ? 'bg-emerald-500' : 'bg-navy-300 bg-navy-500/40'
          }`}
          title={online ? 'Online' : 'Offline'}
        />
      )}
    </span>
  );
}
