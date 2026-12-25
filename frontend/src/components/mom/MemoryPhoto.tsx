import { useState } from 'react';
import type { CSSProperties } from 'react';
import type { Memory } from '../../types/memory.ts';
import { getMemoryUrl } from '../../api/mom.ts';

interface MemoryPhotoProps {
  memory: Memory;
  alt: string;
  lazy?: boolean;
  onSettled?: () => void; // loaded or failed
}

// A photo mounted on the page. The frame takes the photo's own shape, so nothing is cropped.
function MemoryPhoto({ memory, alt, lazy = false, onSettled }: MemoryPhotoProps) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>('loading');

  const settle = (next: 'loaded' | 'failed') => {
    setStatus(next);
    onSettled?.();
  };

  return (
    <span
      className={`mom-photo is-${status}`}
      style={{ '--ratio': memory.width / memory.height } as CSSProperties}
    >
      <img
        src={getMemoryUrl(memory.id)}
        alt={alt}
        loading={lazy ? 'lazy' : 'eager'}
        width={memory.width}
        height={memory.height}
        draggable={false}
        onLoad={() => settle('loaded')}
        onError={() => settle('failed')}
      />
      {status === 'failed' && <span className="mom-photo-error">This photo didn’t load</span>}
    </span>
  );
}

export default MemoryPhoto;
