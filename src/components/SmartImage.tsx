import React, { useState } from 'react';
import { useResolvedImage } from '../hooks/useMediaAsset';

interface SmartImageProps {
  assetId?: string;
  imageUrl?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  fallbackSubtitle?: string;
  dark?: boolean;
  frameless?: boolean;
}

export const SmartImage: React.FC<SmartImageProps> = ({
  assetId,
  imageUrl,
  alt,
  className = '',
  fallbackTitle,
  fallbackSubtitle,
  dark = true,
  frameless = false,
}) => {
  const resolved = useResolvedImage(assetId, imageUrl);
  const [failed, setFailed] = useState(false);

  if (resolved && !failed) {
    return (
      <img
        src={resolved}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={className}
      />
    );
  }

  if (frameless) {
    return (
      <div
        className={`flex flex-col items-center justify-center text-center p-6 ${
          dark ? 'text-[#e2c891]' : 'text-[#0a1628]'
        } ${className}`}
      >
        <div className="w-24 h-24 rounded-full bg-[#c6a15b]/8 flex items-center justify-center mb-5 ring-1 ring-[#c6a15b]/25">
          <span className="font-display text-4xl text-[#c6a15b] tracking-normal">ع.م</span>
        </div>
        {fallbackTitle && (
          <p className={`font-display text-xl leading-snug ${dark ? 'text-white/90' : 'text-[#0a1628]'}`}>
            {fallbackTitle}
          </p>
        )}
        {fallbackSubtitle && (
          <p className={`text-xs mt-2 leading-relaxed max-w-[24ch] ${dark ? 'text-white/50' : 'text-[#556173]'}`}>
            {fallbackSubtitle}
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center text-center p-6 bg-monogram-lattice ${
        dark
          ? 'bg-[#101f36] text-[#e2c891] border border-[#c6a15b]/25'
          : 'bg-[#f4f2ec] text-[#0a1628] border border-[#0a1628]/10'
      } ${className}`}
    >
      <div className="w-16 h-16 border border-[#c6a15b]/45 flex items-center justify-center mb-4">
        <span className="font-display text-2xl text-[#c6a15b] tracking-normal">ع.م</span>
      </div>
      {fallbackTitle && (
        <p className={`font-display text-lg leading-snug ${dark ? 'text-white/90' : 'text-[#0a1628]'}`}>
          {fallbackTitle}
        </p>
      )}
      {fallbackSubtitle && (
        <p className={`text-xs mt-1.5 leading-relaxed max-w-[22ch] ${dark ? 'text-white/55' : 'text-[#556173]'}`}>
          {fallbackSubtitle}
        </p>
      )}
    </div>
  );
};
