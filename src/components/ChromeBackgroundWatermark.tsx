import React from 'react';
import { useStore } from '../context/StoreContext';
import { ChromeDe3bsMark } from './BrandLogo';

/**
 * Animated drifting chrome De3bs watermark sitting subtly behind page content.
 */
export const ChromeBackgroundWatermark: React.FC = () => {
  const { data } = useStore();
  const brand = data.settings.brandName || 'De3bs';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Center monumental drifting chrome watermark */}
      <div className="flex h-full w-full items-center justify-center">
        <div className="animate-chrome-drift opacity-[0.055]">
          <ChromeDe3bsMark
            text={brand}
            widthClass="w-[125vw] max-w-[1400px]"
            animated={false}
            idSuffix="bg-main"
          />
        </div>
      </div>

      {/* Subtle top diagonal repeating ribbon */}
      <div className="absolute top-[16%] left-0 right-0 -rotate-6 opacity-[0.032]" dir="ltr">
        <div className="animate-chrome-marquee gap-16">
          {Array.from({ length: 8 }).map((_, i) => (
            <span
              key={i}
              className="chrome-wordmark whitespace-nowrap px-8 text-6xl sm:text-8xl text-[#c8d6e5]"
            >
              {brand}
            </span>
          ))}
        </div>
      </div>

      {/* Subtle bottom diagonal repeating ribbon */}
      <div className="absolute bottom-[14%] left-0 right-0 -rotate-6 opacity-[0.032]" dir="ltr">
        <div
          className="animate-chrome-marquee gap-16"
          style={{ animationDirection: 'reverse' }}
        >
          {Array.from({ length: 8 }).map((_, i) => (
            <span
              key={i}
              className="chrome-wordmark whitespace-nowrap px-8 text-6xl sm:text-8xl text-[#c8d6e5]"
            >
              {brand}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
