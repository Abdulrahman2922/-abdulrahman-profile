import React from 'react';
import { Expand } from 'lucide-react';
import {
  GalleryCategory,
  GalleryPhoto,
  GALLERY_CATEGORIES,
  Language,
  SiteSection,
} from '../types/site';
import { Reveal } from './Reveal';
import { SmartImage } from './SmartImage';

interface GallerySectionProps {
  section: SiteSection;
  photos: GalleryPhoto[];
  selectedCategory: GalleryCategory | 'all';
  lang: Language;
  onSelectCategory: (cat: GalleryCategory | 'all') => void;
  onOpenPhoto: (photo: GalleryPhoto, list: GalleryPhoto[]) => void;
}

export const GallerySection: React.FC<GallerySectionProps> = ({
  section,
  photos,
  selectedCategory,
  lang,
  onSelectCategory,
  onOpenPhoto,
}) => {
  const isAr = lang === 'ar';
  const filtered =
    selectedCategory === 'all'
      ? photos
      : photos.filter((p) => p.category === selectedCategory);

  const selectedMeta =
    selectedCategory === 'all'
      ? null
      : GALLERY_CATEGORIES.find((c) => c.id === selectedCategory);

  return (
    <section id={section.id} className="py-20 md:py-28 bg-[#f2efe8] text-[#0f1b2d]">
      <div className="max-w-6xl mx-auto px-6">
        <Reveal className="max-w-3xl mb-10">
          <p className="text-xs md:text-sm font-medium text-[#8c6b2e] mb-3">
            {isAr ? section.kickerAr : section.kickerEn || section.kickerAr}
          </p>
          <h2 className="font-display font-bold text-3xl md:text-4xl lg:text-[2.65rem] text-[#0a1628] leading-[1.2] [text-wrap:balance]">
            {isAr ? section.titleAr : section.titleEn || section.titleAr}
          </h2>
          <p className="mt-4 text-base md:text-lg text-[#4d596b] leading-[1.75]">
            {isAr ? section.subtitleAr : section.subtitleEn || section.subtitleAr}
          </p>
        </Reveal>

        {/* Interactive Category Filter Bar */}
        <Reveal className="mb-10">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onSelectCategory('all')}
              className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#0a1628] text-[#e2c891]'
                  : 'bg-white text-[#243247] border border-[#0a1628]/10 hover:border-[#c6a15b]/60'
              }`}
            >
              {isAr ? `الكل (${photos.length})` : `All (${photos.length})`}
            </button>

            {GALLERY_CATEGORIES.map((cat) => {
              const count = photos.filter((p) => p.category === cat.id).length;
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#0a1628] text-[#e2c891]'
                      : 'bg-white text-[#243247] border border-[#0a1628]/10 hover:border-[#c6a15b]/60'
                  }`}
                >
                  {isAr ? cat.labelAr : cat.labelEn}
                  {count > 0 && (
                    <span className="ms-1.5 opacity-70 tabular-nums">({count})</span>
                  )}
                </button>
              );
            })}
          </div>
        </Reveal>

        {/* Gallery Grid or Dignified Empty Archive Frame */}
        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((photo, idx) => {
              const pTitle = isAr ? photo.titleAr : photo.titleEn || photo.titleAr;
              const pDate = isAr ? photo.dateLabelAr : photo.dateLabelEn || photo.dateLabelAr;
              const catMeta = GALLERY_CATEGORIES.find((c) => c.id === photo.category);
              const useContain =
                photo.category === 'certificates' ||
                photo.category === 'grades' ||
                photo.category === 'academy24' ||
                photo.category === 'personal' ||
                photo.category === 'childhood' ||
                photo.id === 'gal-football-club' ||
                photo.id === 'gal-judo-club-rk';
              return (
                <Reveal key={photo.id} delay={(idx % 3) as 0 | 1 | 2}>
                  <button
                    type="button"
                    onClick={() => onOpenPhoto(photo, filtered)}
                    className="group w-full text-start bg-white p-3 border border-[#0a1628]/10 shadow-sm overflow-hidden cursor-pointer hover:border-[#c6a15b]/60 transition-colors"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-white">
                      <SmartImage
                        assetId={photo.assetId}
                        imageUrl={photo.imageUrl}
                        alt={pTitle}
                        className={`w-full h-full transition-transform duration-500 group-hover:scale-105 ${
                          useContain ? 'object-contain' : 'object-cover'
                        }`}
                        fallbackTitle={pTitle}
                        dark={false}
                      />
                      <span
                        aria-hidden="true"
                        className="absolute bottom-2.5 end-2.5 w-8 h-8 flex items-center justify-center bg-[#0a1628]/75 text-[#e2c891] opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Expand size={15} />
                      </span>
                    </div>
                    <div className="pt-3.5 px-1 pb-1">
                      <p className="text-xs text-[#8c6b2e] mb-1">
                        {catMeta ? (isAr ? catMeta.labelAr : catMeta.labelEn) : ''}
                        {pDate ? ` · ${pDate}` : ''}
                      </p>
                      <h3 className="font-display text-lg text-[#0a1628] leading-snug">
                        {pTitle}
                      </h3>
                    </div>
                  </button>
                </Reveal>
              );
            })}
          </div>
        ) : (
          <Reveal>
            <div className="p-10 md:p-16 bg-white border border-[#0a1628]/10 text-center">
              <div className="w-16 h-16 border border-[#c6a15b]/45 flex items-center justify-center mx-auto mb-5 bg-monogram-lattice">
                <span className="font-display text-2xl text-[#c6a15b]">ع.م</span>
              </div>
              <h3 className="font-display text-2xl text-[#0a1628] mb-2">
                {selectedMeta
                  ? isAr
                    ? `أرشيف ${selectedMeta.labelAr}`
                    : `${selectedMeta.labelEn} Archive`
                  : isAr
                    ? 'الأرشيف جاهز لحفظ الذكريات الحقيقية'
                    : 'Archive Ready for Real Memories'}
              </h3>
              <p className="text-sm text-[#5b6678] max-w-md mx-auto leading-relaxed">
                {isAr
                  ? 'لم تُضف صور حقيقية في هذا القسم بعد. تُحفظ هنا فقط الصور الشخصية والمدرسية والرياضية الحقيقية.'
                  : 'No real photos have been added to this category yet. This archive is reserved strictly for authentic memories.'}
              </p>
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
};
