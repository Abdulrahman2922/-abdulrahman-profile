import React from 'react';
import { ArrowDown, Share2 } from 'lucide-react';
import { Language, SiteConfig } from '../types/site';
import { SmartImage } from './SmartImage';

interface HeroSectionProps {
  config: SiteConfig;
  lang: Language;
  onOpenShare?: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ config, lang, onOpenShare }) => {
  const isAr = lang === 'ar';
  const name = isAr ? config.ownerNameAr : config.ownerNameEn || config.ownerNameAr;
  const tagline = isAr ? config.taglineAr : config.taglineEn || config.taglineAr;
  const bio = isAr ? config.shortBioAr : config.shortBioEn || config.shortBioAr;
  const cta = isAr ? config.ctaLabelAr : config.ctaLabelEn || config.ctaLabelAr;

  const bgPatternClass =
    config.bgStyle === 'geometric'
      ? 'bg-pattern-geometric'
      : config.bgStyle === 'radial'
        ? 'bg-pattern-radial'
        : '';

  const facts = [
    {
      label: isAr ? 'الميلاد' : 'Birth Date',
      value: isAr ? config.birthDateGregorianAr : config.birthDateGregorianEn,
    },
    {
      label: isAr ? 'التاريخ الهجري' : 'Hijri Date',
      value: isAr ? config.birthDateHijriAr : config.birthDateHijriEn,
    },
    {
      label: isAr ? 'النشأة' : 'Raised In',
      value: isAr ? 'رياض الخبراء — القصيم' : 'Riyad Al-Khabra, Al-Qassim',
    },
    {
      label: isAr ? 'المرحلة الحالية' : 'Current Stage',
      value: isAr ? 'الأول الثانوي — للموهوبين' : '1st Year High School — Gifted',
    },
  ];

  const highlights = [
    {
      value: '97.42%',
      label: isAr ? 'معدل الصف الخامس الموثّق' : 'Verified 5th Grade GPA',
    },
    {
      value: isAr ? 'المركز 7' : '7th Place',
      label: isAr ? 'بطولة حائل للجودو' : 'Hail Judo Championship',
    },
    {
      value: isAr ? 'ميدالية الدوري' : 'League Medal',
      label: isAr ? 'دوري البراعم تحت 14 سنة' : 'SAFF U14 Football League',
    },
    {
      value: isAr ? 'مستويان' : '2 Levels',
      label: isAr ? 'اجتياز برنامج إنترلينك للإنجليزية' : 'Completed in Interlink English',
    },
  ];

  return (
    <section
      id="top"
      style={{ backgroundColor: config.navyColor || '#0a1628' }}
      className={`relative pt-20 pb-14 md:pt-24 md:pb-16 text-white overflow-hidden ${bgPatternClass}`}
    >
      {/* Subtle radial gold ambience */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 65% 55% at 24% 32%, rgba(198,161,91,0.14) 0%, transparent 68%)',
        }}
      />

      <div className="relative max-w-6xl mx-auto px-6">
        {/* Balanced 2-Column Hero Split with Commanding Portrait */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Typography Column */}
          <div className="lg:col-span-6 flex flex-col justify-center py-6 lg:py-10">
            <p className="text-xs md:text-sm tracking-wide text-[#e2c891] mb-4">
              {isAr ? 'سيرة ذاتية تفاعلية' : 'Interactive Personal Biography'}
            </p>

            <h1 className="font-display font-bold text-white leading-[1.16] text-[clamp(2.5rem,5vw,4.1rem)] [text-wrap:balance] mb-5">
              {name}
            </h1>

            <p className="font-display text-xl md:text-2xl text-[#e2c891] mb-5 leading-relaxed">
              {tagline}
            </p>

            <div className="w-20 h-px bg-[#c6a15b]/60 mb-5" aria-hidden="true" />

            <p className="text-base md:text-lg text-white/80 leading-[1.8] max-w-[52ch] mb-9">
              {bio}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href="#childhood"
                className="inline-flex items-center gap-3 px-8 py-3.5 text-sm font-semibold text-[#0a1628] bg-[#c6a15b] hover:bg-[#e2c891] transition-colors whitespace-nowrap"
              >
                <span>{cta}</span>
                <ArrowDown size={16} />
              </a>

              {onOpenShare && (
                <button
                  type="button"
                  onClick={onOpenShare}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-medium text-[#e2c891] border border-[#c6a15b]/45 hover:border-[#e2c891] hover:bg-white/5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Share2 size={15} />
                  <span>{isAr ? 'مشاركة السيرة' : 'Share Card'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Frameless Large Portrait Column — fills upper hero canvas harmoniously */}
          <div className="lg:col-span-6 relative flex items-end justify-center lg:justify-end -mt-2 lg:-mt-6">
            <div className="relative w-full max-w-[460px] lg:max-w-[590px] flex items-end justify-center">
              {/* Soft warm gold backlight sized to frame the larger portrait */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 rounded-full"
                style={{
                  background:
                    'radial-gradient(circle at 50% 48%, rgba(198,161,91,0.24) 0%, rgba(198,161,91,0.08) 46%, transparent 72%)',
                }}
              />
              <SmartImage
                assetId={config.heroPhotoAssetId}
                imageUrl={config.heroPhotoUrl}
                alt={name}
                className="relative z-10 w-full h-auto max-h-[460px] lg:max-h-[540px] object-contain object-bottom drop-shadow-[0_20px_42px_rgba(0,0,0,0.48)]"
                fallbackTitle={name}
                fallbackSubtitle={
                  isAr
                    ? 'مساحة الصورة الشخصية'
                    : 'Personal portrait space'
                }
                dark
                frameless
              />
              {/* Soft bottom fade blending shoulders seamlessly into the navy hero canvas */}
              <div
                aria-hidden="true"
                className="pointer-events-none z-20 absolute inset-x-0 bottom-0 h-20"
                style={{
                  background: `linear-gradient(to top, ${config.navyColor || '#0a1628'} 0%, rgba(10,22,40,0.55) 42%, transparent 100%)`,
                }}
              />
            </div>
          </div>
        </div>

        {/* Full-width quiet metadata strip below the split */}
        <div className="mt-12 pt-8 border-t border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-8">
          {facts.map((item) => (
            <div key={item.label}>
              <p className="text-xs text-[#e2c891]/85 mb-1.5">{item.label}</p>
              <p className="text-sm md:text-base text-white font-medium tabular-nums">
                {item.value}
              </p>
            </div>
          ))}
        </div>

        {/* Quiet Quick Verified Numbers Strip */}
        <div className="mt-10 pt-8 border-t border-[#c6a15b]/20 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {highlights.map((stat) => (
            <div key={stat.label} className="text-start">
              <p className="font-display text-2xl md:text-3xl font-bold text-[#e2c891] tabular-nums leading-tight">
                {stat.value}
              </p>
              <p className="text-xs text-white/65 mt-1.5 leading-relaxed">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
