import React from 'react';
import { useStore } from '../context/StoreContext';
import { SmartImage } from './SmartImage';

export type LogoSpinMode = 'none' | 'float' | 'spin-header' | 'spin-hero' | 'spin-bg';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  animated?: boolean;
  spinMode?: LogoSpinMode;
  className?: string;
}

/**
 * Custom liquid-chrome Y2K/streetwear De3bs logo with smooth 3D 360° orbit rotation
 * and moving specular metallic sheen.
 */
export const ChromeDe3bsMark: React.FC<{
  text?: string;
  widthClass?: string;
  animated?: boolean;
  spinMode?: LogoSpinMode;
  opacityClass?: string;
  idSuffix?: string;
}> = ({
  text = 'De3bs',
  widthClass = 'w-32 sm:w-40',
  animated = true,
  spinMode,
  opacityClass = 'opacity-100',
  idSuffix = 'hdr',
}) => {
  const gradId = `de3bs-chrome-grad-${idSuffix}`;
  const strokeId = `de3bs-chrome-stroke-${idSuffix}`;
  const sheenId = `de3bs-chrome-sheen-${idSuffix}`;
  const clipId = `de3bs-chrome-clip-${idSuffix}`;
  const shadowId = `de3bs-chrome-shadow-${idSuffix}`;

  const effectiveMode: LogoSpinMode = spinMode ?? (animated ? 'spin-header' : 'none');
  const animClass =
    effectiveMode === 'spin-hero'
      ? 'animate-chrome-spin-360'
      : effectiveMode === 'spin-header'
        ? 'animate-chrome-spin-header'
        : effectiveMode === 'spin-bg'
          ? 'animate-chrome-spin-bg'
          : effectiveMode === 'float'
            ? 'animate-chrome-float'
            : '';

  return (
    <span className={`chrome-3d-stage relative inline-flex items-center justify-center select-none ${widthClass} ${opacityClass}`} dir="ltr">
      <span className={`inline-flex w-full items-center justify-center ${animClass}`}>
        <svg
          viewBox="0 0 360 116"
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label={text}
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="18%" stopColor="#dde7f3" />
              <stop offset="36%" stopColor="#94a5b8" />
              <stop offset="50%" stopColor="#f4f8fc" />
              <stop offset="62%" stopColor="#5c6c80" />
              <stop offset="78%" stopColor="#a7b7ca" />
              <stop offset="92%" stopColor="#dce5f0" />
              <stop offset="100%" stopColor="#4c5a6b" />
            </linearGradient>

            <linearGradient id={strokeId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0f141c" />
              <stop offset="35%" stopColor="#3c4959" />
              <stop offset="50%" stopColor="#cfdbe8" />
              <stop offset="70%" stopColor="#1b232e" />
              <stop offset="100%" stopColor="#0a0e14" />
            </linearGradient>

            <linearGradient id={sheenId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="44%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="0.98" />
              <stop offset="56%" stopColor="#d8e9ff" stopOpacity="0" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>

            <filter id={shadowId} x="-15%" y="-20%" width="130%" height="150%">
              <feDropShadow dx="0" dy="4" stdDeviation="3.5" floodColor="#000000" floodOpacity="0.72" />
              <feDropShadow dx="0" dy="0" stdDeviation="7" floodColor="#b7cce6" floodOpacity="0.28" />
            </filter>

            <clipPath id={clipId}>
              <text
                x="180"
                y="84"
                textAnchor="middle"
                fontFamily="'Metal Mania', 'Unbounded', sans-serif"
                fontSize="82"
                letterSpacing="1"
                transform="skewX(-8) translate(12, 0)"
              >
                {text}
              </text>
            </clipPath>
          </defs>

          <g filter={`url(#${shadowId})`}>
            <text
              x="180"
              y="88"
              textAnchor="middle"
              fontFamily="'Metal Mania', 'Unbounded', sans-serif"
              fontSize="82"
              letterSpacing="1"
              fill="#141a23"
              stroke="#06080c"
              strokeWidth="12"
              strokeLinejoin="round"
              transform="skewX(-8) translate(12, 0)"
            >
              {text}
            </text>

            <text
              x="180"
              y="84"
              textAnchor="middle"
              fontFamily="'Metal Mania', 'Unbounded', sans-serif"
              fontSize="82"
              letterSpacing="1"
              fill="none"
              stroke={`url(#${strokeId})`}
              strokeWidth="9"
              strokeLinejoin="round"
              transform="skewX(-8) translate(12, 0)"
            >
              {text}
            </text>

            <text
              x="180"
              y="84"
              textAnchor="middle"
              fontFamily="'Metal Mania', 'Unbounded', sans-serif"
              fontSize="82"
              letterSpacing="1"
              fill={`url(#${gradId})`}
              stroke="#e8f1fa"
              strokeWidth="0.9"
              transform="skewX(-8) translate(12, 0)"
            >
              {text}
            </text>

            {effectiveMode !== 'none' && (
              <g clipPath={`url(#${clipId})`}>
                <rect
                  x="-120"
                  y="0"
                  width="140"
                  height="116"
                  fill={`url(#${sheenId})`}
                  className="animate-chrome-sheen"
                />
              </g>
            )}
          </g>
        </svg>
      </span>
    </span>
  );
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  animated = true,
  spinMode,
  className = '',
}) => {
  const { data } = useStore();
  const { brandName, logoImage } = data.settings;

  const heightCls =
    size === 'sm' ? 'h-8' : size === 'lg' ? 'h-14' : size === 'xl' ? 'h-20' : 'h-10';
  const widthCls =
    size === 'sm'
      ? 'w-24 sm:w-28'
      : size === 'lg'
        ? 'w-44 sm:w-52'
        : size === 'xl'
          ? 'w-60 sm:w-72'
          : 'w-28 sm:w-36';

  if (logoImage) {
    return (
      <span className={`chrome-3d-stage inline-flex items-center ${className}`}>
        <SmartImage
          srcRef={logoImage}
          alt={brandName}
          className={`${heightCls} w-auto object-contain ${
            animated ? 'animate-chrome-spin-header' : ''
          }`}
        />
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center ${className}`}>
      <ChromeDe3bsMark
        text={brandName || 'De3bs'}
        widthClass={widthCls}
        animated={animated}
        spinMode={spinMode}
        idSuffix={`logo-${size}`}
      />
    </span>
  );
};
