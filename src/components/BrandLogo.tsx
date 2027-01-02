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

interface ChromeSvgFaceProps {
  text: string;
  faceId: string;
  showSheen: boolean;
}

const ChromeSvgFace: React.FC<ChromeSvgFaceProps> = ({ text, faceId, showSheen }) => {
  const faceGradId = `de3bs-face-${faceId}`;
  const bevelOuterId = `de3bs-bevel-out-${faceId}`;
  const bevelInnerId = `de3bs-bevel-in-${faceId}`;
  const depthGradId = `de3bs-depth-${faceId}`;
  const sheenId = `de3bs-sheen-${faceId}`;
  const clipId = `de3bs-clip-${faceId}`;

  const textTransform = 'skewX(-9) translate(16, 0)';
  const fontFamily = "'Metal Mania', 'Unbounded', sans-serif";

  return (
    <svg
      viewBox="0 0 420 132"
      className="block w-full h-auto overflow-visible"
      shapeRendering="geometricPrecision"
      textRendering="geometricPrecision"
      role="img"
      aria-label={text}
    >
      <defs>
        {/* High-contrast liquid-chrome horizon gradient */}
        <linearGradient id={faceGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="16%" stopColor="#e8f1fb" />
          <stop offset="30%" stopColor="#b2c5db" />
          <stop offset="44%" stopColor="#7287a1" />
          <stop offset="50%" stopColor="#f8fbff" />
          <stop offset="54%" stopColor="#ffffff" />
          <stop offset="59%" stopColor="#324154" />
          <stop offset="68%" stopColor="#6f859e" />
          <stop offset="82%" stopColor="#c5d4e5" />
          <stop offset="93%" stopColor="#eaf2fb" />
          <stop offset="100%" stopColor="#46586e" />
        </linearGradient>

        {/* Crisp outer metallic rim */}
        <linearGradient id={bevelOuterId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#090d13" />
          <stop offset="22%" stopColor="#263344" />
          <stop offset="44%" stopColor="#dbe8f7" />
          <stop offset="58%" stopColor="#1c2633" />
          <stop offset="78%" stopColor="#8ba2bc" />
          <stop offset="100%" stopColor="#070a0f" />
        </linearGradient>

        {/* Razor-thin bright inner edge bevel */}
        <linearGradient id={bevelInnerId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
          <stop offset="48%" stopColor="#a7bed6" stopOpacity="0.7" />
          <stop offset="56%" stopColor="#0d141d" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#e6f0fb" stopOpacity="0.92" />
        </linearGradient>

        {/* Deep 3D steel extrusion */}
        <linearGradient id={depthGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1b2430" />
          <stop offset="50%" stopColor="#0c1118" />
          <stop offset="100%" stopColor="#05070a" />
        </linearGradient>

        {/* Specular light sweep */}
        <linearGradient id={sheenId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="38%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0.92" />
          <stop offset="62%" stopColor="#cfe5ff" stopOpacity="0" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>

        <clipPath id={clipId}>
          <text
            x="210"
            y="95"
            textAnchor="middle"
            fontFamily={fontFamily}
            fontSize="94"
            letterSpacing="2"
            transform={textTransform}
          >
            {text}
          </text>
        </clipPath>
      </defs>

      {/* Layer 1: Hard contact extrusion shadow (sharp, no blurry SVG filter) */}
      <text
        x="210"
        y="102"
        textAnchor="middle"
        fontFamily={fontFamily}
        fontSize="94"
        letterSpacing="2"
        fill="#030406"
        stroke="#030406"
        strokeWidth="15"
        strokeLinejoin="round"
        paintOrder="stroke fill"
        opacity="0.72"
        transform={textTransform}
      >
        {text}
      </text>

      {/* Layer 2: Solid titanium 3D extrusion step */}
      <text
        x="210"
        y="99"
        textAnchor="middle"
        fontFamily={fontFamily}
        fontSize="94"
        letterSpacing="2"
        fill={`url(#${depthGradId})`}
        stroke="#0a0f16"
        strokeWidth="13"
        strokeLinejoin="round"
        paintOrder="stroke fill"
        transform={textTransform}
      >
        {text}
      </text>

      {/* Layer 3: Sculpted metallic outer bevel */}
      <text
        x="210"
        y="96"
        textAnchor="middle"
        fontFamily={fontFamily}
        fontSize="94"
        letterSpacing="2"
        fill="#0e141c"
        stroke={`url(#${bevelOuterId})`}
        strokeWidth="9.5"
        strokeLinejoin="round"
        paintOrder="stroke fill"
        transform={textTransform}
      >
        {text}
      </text>

      {/* Layer 4: Thin dark recess outline for razor contrast */}
      <text
        x="210"
        y="95"
        textAnchor="middle"
        fontFamily={fontFamily}
        fontSize="94"
        letterSpacing="2"
        fill="none"
        stroke="#070a0f"
        strokeWidth="4.2"
        strokeLinejoin="round"
        transform={textTransform}
      >
        {text}
      </text>

      {/* Layer 5: Primary liquid-chrome face with bright rim bevel */}
      <text
        x="210"
        y="95"
        textAnchor="middle"
        fontFamily={fontFamily}
        fontSize="94"
        letterSpacing="2"
        fill={`url(#${faceGradId})`}
        stroke={`url(#${bevelInnerId})`}
        strokeWidth="1.5"
        strokeLinejoin="round"
        paintOrder="stroke fill"
        transform={textTransform}
      >
        {text}
      </text>

      {/* Layer 6: Ultra-crisp top hairline specular highlight */}
      <text
        x="210"
        y="94.2"
        textAnchor="middle"
        fontFamily={fontFamily}
        fontSize="94"
        letterSpacing="2"
        fill="none"
        stroke="#ffffff"
        strokeWidth="0.65"
        strokeLinejoin="round"
        opacity="0.72"
        transform={textTransform}
      >
        {text}
      </text>

      {/* Layer 7: Sweeping specular sheen */}
      {showSheen && (
        <g clipPath={`url(#${clipId})`}>
          <rect
            x="-130"
            y="0"
            width="160"
            height="132"
            fill={`url(#${sheenId})`}
            className="animate-chrome-sheen"
          />
        </g>
      )}
    </svg>
  );
};

/**
 * Studio-grade double-sided liquid-chrome 3D De3bs wordmark.
 * Back face is pre-rotated 180° with backface-visibility: hidden so
 * De3bs ALWAYS reads forward correctly during full 360° rotation.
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
  const effectiveMode: LogoSpinMode = spinMode ?? (animated ? 'spin-header' : 'none');
  const isSpinning =
    effectiveMode === 'spin-hero' ||
    effectiveMode === 'spin-header' ||
    effectiveMode === 'spin-bg';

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

  const showSheen = effectiveMode !== 'none' && effectiveMode !== 'spin-bg';
  const stageGlowCls =
    effectiveMode === 'spin-hero'
      ? 'chrome-3d-stage-hero'
      : effectiveMode === 'spin-header'
        ? 'chrome-3d-stage-header'
        : '';

  return (
    <span
      className={`chrome-3d-stage ${stageGlowCls} relative inline-flex items-center justify-center select-none ${widthClass} ${opacityClass}`}
      dir="ltr"
    >
      <span className={`chrome-3d-flipper relative block w-full ${animClass}`}>
        {/* Front face */}
        <span className="chrome-3d-face chrome-3d-front block w-full">
          <ChromeSvgFace text={text} faceId={`${idSuffix}-f`} showSheen={showSheen} />
        </span>

        {/* Back face (only needed when doing full 360° Y-rotation) */}
        {isSpinning && (
          <>
            <span
              aria-hidden="true"
              className="chrome-3d-core pointer-events-none absolute inset-0 block w-full opacity-95"
            >
              <svg
                viewBox="0 0 420 132"
                className="block w-full h-auto overflow-visible"
                shapeRendering="geometricPrecision"
              >
                <text
                  x="210"
                  y="96"
                  textAnchor="middle"
                  fontFamily="'Metal Mania', 'Unbounded', sans-serif"
                  fontSize="94"
                  letterSpacing="2"
                  fill="#0b1017"
                  stroke="#324154"
                  strokeWidth="10"
                  strokeLinejoin="round"
                  paintOrder="stroke fill"
                  transform="skewX(-9) translate(16, 0)"
                >
                  {text}
                </text>
              </svg>
            </span>

            <span
              aria-hidden="true"
              className="chrome-3d-face chrome-3d-back pointer-events-none absolute inset-0 block w-full"
            >
              <ChromeSvgFace text={text} faceId={`${idSuffix}-b`} showSheen={showSheen} />
            </span>
          </>
        )}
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
    size === 'sm' ? 'h-8' : size === 'lg' ? 'h-14' : size === 'xl' ? 'h-20' : 'h-11';
  const widthCls =
    size === 'sm'
      ? 'w-24 sm:w-28'
      : size === 'lg'
        ? 'w-48 sm:w-56'
        : size === 'xl'
          ? 'w-64 sm:w-80'
          : 'w-32 sm:w-40';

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
