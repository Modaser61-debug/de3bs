import React, { useEffect, useState } from 'react';
import { loadImageFromDB } from '../lib/storage';

interface SmartImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  srcRef?: string;
}

function normalizeAssetPath(ref: string): string {
  if (!ref) return '';
  if (ref.startsWith('/images/')) {
    const base = import.meta.env.BASE_URL || './';
    return `${base.endsWith('/') ? base : `${base}/`}${ref.slice(1)}`;
  }
  return ref;
}

export const SmartImage: React.FC<SmartImageProps> = ({ srcRef, src, alt, className, ...rest }) => {
  const rawSource = srcRef ?? src ?? '';
  const source = normalizeAssetPath(rawSource);
  const [resolved, setResolved] = useState<string>(() =>
    source.startsWith('idb:') ? '' : source
  );

  useEffect(() => {
    let active = true;
    if (!source) {
      setResolved('');
      return;
    }
    if (source.startsWith('idb:')) {
      loadImageFromDB(source).then((val) => {
        if (active) setResolved(val);
      });
    } else {
      setResolved(source);
    }
    return () => {
      active = false;
    };
  }, [source]);

  if (!resolved) {
    return (
      <div
        className={`flex items-center justify-center bg-[var(--bg-elevated)] text-[var(--text-secondary)] ${className || ''}`}
      >
        <span className="font-display text-sm tracking-[0.25em] opacity-40">DE3BS</span>
      </div>
    );
  }

  return <img src={resolved} alt={alt || 'De3bs'} className={className} {...rest} />;
};
