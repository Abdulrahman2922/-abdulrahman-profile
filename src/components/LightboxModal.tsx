import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';
import { GalleryPhoto, GALLERY_CATEGORIES, Language } from '../types/site';
import { useResolvedImage } from '../hooks/useMediaAsset';

interface LightboxModalProps {
  photos: GalleryPhoto[];
  currentIndex: number;
  lang: Language;
  onClose: () => void;
  onSelectIndex: (index: number) => void;
}

export const LightboxModal: React.FC<LightboxModalProps> = ({
  photos,
  currentIndex,
  lang,
  onClose,
  onSelectIndex,
}) => {
  const [zoomed, setZoomed] = useState(false);
  const photo = photos[currentIndex];
  const src = useResolvedImage(photo?.assetId, photo?.imageUrl);
  const isAr = lang === 'ar';

  useEffect(() => {
    setZoomed(false);
  }, [currentIndex]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        onSelectIndex(isAr ? (currentIndex - 1 + photos.length) % photos.length : (currentIndex + 1) % photos.length);
      }
      if (e.key === 'ArrowLeft') {
        onSelectIndex(isAr ? (currentIndex + 1) % photos.length : (currentIndex - 1 + photos.length) % photos.length);
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [currentIndex, isAr, onClose, onSelectIndex, photos.length]);

  if (!photo) return null;

  const catMeta = GALLERY_CATEGORIES.find((c) => c.id === photo.category);
  const title = isAr ? photo.titleAr : photo.titleEn || photo.titleAr;
  const caption = isAr ? photo.captionAr : photo.captionEn || photo.captionAr;
  const dateLabel = isAr ? photo.dateLabelAr : photo.dateLabelEn || photo.dateLabelAr;

  const goPrev = () => onSelectIndex((currentIndex - 1 + photos.length) % photos.length);
  const goNext = () => onSelectIndex((currentIndex + 1) % photos.length);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-[#050b14]/95 backdrop-blur-sm flex flex-col"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
        <div className="flex items-center gap-3 text-xs text-white/70 tabular-nums">
          <span>{currentIndex + 1} / {photos.length}</span>
          {catMeta && (
            <>
              <span aria-hidden="true">·</span>
              <span>{isAr ? catMeta.labelAr : catMeta.labelEn}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            aria-label={zoomed ? (isAr ? 'تصغير' : 'Zoom out') : (isAr ? 'تكبير' : 'Zoom in')}
            className="w-10 h-10 flex items-center justify-center text-white/80 hover:text-[#e2c891] transition-colors cursor-pointer"
          >
            {zoomed ? <ZoomOut size={19} /> : <ZoomIn size={19} />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="w-10 h-10 flex items-center justify-center text-white/80 hover:text-[#e2c891] transition-colors cursor-pointer"
          >
            <X size={22} />
          </button>
        </div>
      </div>

      {/* Main Viewport */}
      <div className="flex-1 relative flex items-center justify-center overflow-auto p-6">
        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label={isAr ? 'السابقة' : 'Previous'}
              className="absolute start-4 top-1/2 -translate-y-1/2 z-10 w-11 h-11 flex items-center justify-center bg-[#0a1628]/80 border border-[#c6a15b]/30 text-white hover:text-[#e2c891] cursor-pointer"
            >
              {isAr ? <ChevronRight size={22} /> : <ChevronLeft size={22} />}
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label={isAr ? 'التالية' : 'Next'}
              className="absolute end-4 top-1/2 -translate-y-1/2 z-10 w-11 h-11 flex items-center justify-center bg-[#0a1628]/80 border border-[#c6a15b]/30 text-white hover:text-[#e2c891] cursor-pointer"
            >
              {isAr ? <ChevronLeft size={22} /> : <ChevronRight size={22} />}
            </button>
          </>
        )}

        {src ? (
          <img
            src={src}
            alt={title}
            referrerPolicy="no-referrer"
            onClick={() => setZoomed((z) => !z)}
            className={`max-h-[72vh] max-w-[90vw] object-contain transition-transform duration-300 cursor-zoom-in ${
              zoomed ? 'scale-150 cursor-zoom-out' : 'scale-100'
            }`}
          />
        ) : (
          <p className="text-white/60 text-sm">{isAr ? 'جارٍ تحميل الصورة...' : 'Loading photo...'}</p>
        )}
      </div>

      {/* Caption Bar */}
      <div className="px-6 py-4 border-t border-white/10 text-center max-w-2xl mx-auto">
        <h3 className="font-display text-lg text-[#e2c891]">{title}</h3>
        {(caption || dateLabel) && (
          <p className="text-sm text-white/75 mt-1">
            {caption}
            {caption && dateLabel ? ' · ' : ''}
            {dateLabel}
          </p>
        )}
      </div>
    </div>
  );
};
