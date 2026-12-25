import React from 'react';
import {
  Award,
  Compass,
  Globe,
  GraduationCap,
  Heart,
  Shield,
  Star,
  Trophy,
} from 'lucide-react';
import {
  Achievement,
  AmbitionIcon,
  AmbitionPath,
  EducationStage,
  EnglishLevel,
  GalleryPhoto,
  Language,
  SiteConfig,
  SiteSection,
  SportsEntry,
} from '../types/site';
import { Reveal } from './Reveal';
import { SmartImage } from './SmartImage';

interface SectionRendererProps {
  section: SiteSection;
  config: SiteConfig;
  education: EducationStage[];
  sports: SportsEntry[];
  achievements: Achievement[];
  englishLevels: EnglishLevel[];
  ambitions: AmbitionPath[];
  gallery: GalleryPhoto[];
  lang: Language;
  onOpenGalleryCategory?: (cat: GalleryPhoto['category']) => void;
  onOpenPhoto?: (photo: GalleryPhoto, list: GalleryPhoto[]) => void;
}

function getSectionToneClasses(accentStyle: SiteSection['accentStyle']) {
  if (accentStyle === 'navy') {
    return {
      wrapper: 'bg-[#0a1628] text-white',
      kicker: 'text-[#e2c891]',
      title: 'text-white',
      subtitle: 'text-white/70',
      body: 'text-white/80',
      muted: 'text-white/55',
      border: 'border-white/10',
      surface: 'bg-[#101f36] border border-[#c6a15b]/20',
      dark: true,
    };
  }
  if (accentStyle === 'soft') {
    return {
      wrapper: 'bg-[#f2efe8] text-[#0f1b2d]',
      kicker: 'text-[#8c6b2e]',
      title: 'text-[#0a1628]',
      subtitle: 'text-[#4d596b]',
      body: 'text-[#243247]',
      muted: 'text-[#5b6678]',
      border: 'border-[#0a1628]/10',
      surface: 'bg-white border border-[#0a1628]/8',
      dark: false,
    };
  }
  return {
    wrapper: 'bg-[#faf9f6] text-[#0f1b2d]',
    kicker: 'text-[#8c6b2e]',
    title: 'text-[#0a1628]',
    subtitle: 'text-[#4d596b]',
    body: 'text-[#243247]',
    muted: 'text-[#5b6678]',
    border: 'border-[#0a1628]/10',
    surface: 'bg-white border border-[#0a1628]/8',
    dark: false,
  };
}

function renderAmbitionIcon(icon: AmbitionIcon) {
  const props = { size: 22, className: 'text-[#c6a15b]' };
  switch (icon) {
    case 'shield':
      return <Shield {...props} />;
    case 'compass':
      return <Compass {...props} />;
    case 'heart':
      return <Heart {...props} />;
    case 'graduation':
      return <GraduationCap {...props} />;
    case 'globe':
      return <Globe {...props} />;
    case 'trophy':
      return <Trophy {...props} />;
    default:
      return <Star {...props} />;
  }
}

export const BiographySection: React.FC<SectionRendererProps> = ({
  section,
  config,
  education,
  sports,
  achievements,
  englishLevels,
  ambitions,
  gallery,
  lang,
  onOpenGalleryCategory,
  onOpenPhoto,
}) => {
  const isAr = lang === 'ar';
  const tone = getSectionToneClasses(section.accentStyle);
  const kicker = isAr ? section.kickerAr : section.kickerEn || section.kickerAr;
  const title = isAr ? section.titleAr : section.titleEn || section.titleAr;
  const subtitle = isAr ? section.subtitleAr : section.subtitleEn || section.subtitleAr;
  const content = isAr ? section.contentAr : section.contentEn || section.contentAr;
  const quote = isAr ? section.highlightQuoteAr : section.highlightQuoteEn || section.highlightQuoteAr;
  const paragraphs = content.split(/\n\s*\n/).filter((p) => p.trim().length > 0);

  const sectionHeader = (
    <Reveal className="max-w-3xl mb-14">
      {kicker && (
        <p className={`text-xs md:text-sm font-medium tracking-wide mb-3 ${tone.kicker}`}>
          {kicker}
        </p>
      )}
      <h2 className={`font-display font-bold text-3xl md:text-4xl lg:text-[2.65rem] leading-[1.2] [text-wrap:balance] ${tone.title}`}>
        {title}
      </h2>
      {subtitle && (
        <p className={`mt-4 text-base md:text-lg leading-[1.75] ${tone.subtitle}`}>
          {subtitle}
        </p>
      )}
    </Reveal>
  );

  // ---- CHILDHOOD ----
  if (section.type === 'childhood') {
    const childhoodPhotos = gallery.filter((g) => g.category === 'childhood');
    const milestones = [
      {
        label: isAr ? 'مكان الميلاد' : 'Place of Birth',
        value: isAr ? config.birthPlaceAr : config.birthPlaceEn,
      },
      {
        label: isAr ? 'تاريخ الميلاد' : 'Gregorian Date',
        value: isAr ? config.birthDateGregorianAr : config.birthDateGregorianEn,
      },
      {
        label: isAr ? 'الموافق هجريًا' : 'Hijri Date',
        value: isAr ? config.birthDateHijriAr : config.birthDateHijriEn,
      },
      {
        label: isAr ? 'الانتقال إلى القصيم' : 'Move to Al-Qassim',
        value: isAr ? 'رياض الخبراء · حي اليرموك ثم حي القدس' : 'Riyad Al-Khabra · Al-Yarmouk, then Al-Quds',
      },
    ];

    return (
      <section id={section.id} className={`py-20 md:py-28 ${tone.wrapper}`}>
        <div className="max-w-6xl mx-auto px-6">
          {sectionHeader}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <Reveal className="lg:col-span-7 space-y-6">
              {paragraphs.map((p, idx) => (
                <p key={idx} className={`text-base md:text-[1.08rem] leading-[1.95] ${tone.body}`}>
                  {p}
                </p>
              ))}

              <div className="pt-6 border-t border-[#0a1628]/10 grid grid-cols-1 sm:grid-cols-2 gap-6">
                {milestones.map((m) => (
                  <div key={m.label}>
                    <p className={`text-xs mb-1 ${tone.kicker}`}>{m.label}</p>
                    <p className={`text-sm md:text-base font-medium tabular-nums ${tone.title}`}>
                      {m.value}
                    </p>
                  </div>
                ))}
              </div>
            </Reveal>

            <Reveal delay={1} className="lg:col-span-5">
              {childhoodPhotos.length > 0 ? (
                <div className="space-y-3">
                  {childhoodPhotos.length === 1 ? (
                    <button
                      key={childhoodPhotos[0].id}
                      type="button"
                      onClick={() => onOpenPhoto?.(childhoodPhotos[0], childhoodPhotos)}
                      className="group w-full max-w-[340px] mx-auto block p-3.5 bg-white border border-[#0a1628]/10 shadow-sm hover:border-[#c6a15b]/60 transition-colors cursor-pointer"
                    >
                      <div className="aspect-[3/4] w-full overflow-hidden bg-white">
                        <SmartImage
                          assetId={childhoodPhotos[0].assetId}
                          imageUrl={childhoodPhotos[0].imageUrl}
                          alt={isAr ? childhoodPhotos[0].titleAr : childhoodPhotos[0].titleEn || childhoodPhotos[0].titleAr}
                          className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
                          fallbackTitle={childhoodPhotos[0].titleAr}
                          dark={false}
                        />
                      </div>
                      <p className="text-xs text-[#5b6678] text-center mt-3">
                        {isAr ? childhoodPhotos[0].titleAr : childhoodPhotos[0].titleEn}
                      </p>
                    </button>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      {childhoodPhotos.slice(0, 4).map((photo) => (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() => onOpenPhoto?.(photo, childhoodPhotos)}
                          className="group p-2.5 bg-white border border-[#0a1628]/10 shadow-sm cursor-pointer text-start"
                        >
                          <div className="aspect-[3/4] overflow-hidden bg-white">
                            <SmartImage
                              assetId={photo.assetId}
                              imageUrl={photo.imageUrl}
                              alt={isAr ? photo.titleAr : photo.titleEn || photo.titleAr}
                              className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
                              fallbackTitle={photo.titleAr}
                              dark={false}
                            />
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-3 border border-[#c6a15b]/30 bg-white">
                  <div className="aspect-[4/3] w-full">
                    <SmartImage
                      alt={isAr ? 'صور الطفولة' : 'Childhood Photos'}
                      className="w-full h-full"
                      fallbackTitle={isAr ? 'ألبوم الطفولة' : 'Childhood Album'}
                      fallbackSubtitle={
                        isAr
                          ? 'مساحة مخصصة لحفظ الصور القديمة من الرياض ورياض الخبراء'
                          : 'Reserved for real childhood memories from Riyadh & Riyad Al-Khabra'
                      }
                      dark={false}
                    />
                  </div>
                </div>
              )}

              {onOpenGalleryCategory && (
                <button
                  type="button"
                  onClick={() => onOpenGalleryCategory('childhood')}
                  className="mt-4 text-xs font-medium text-[#8c6b2e] hover:text-[#0a1628] transition-colors cursor-pointer"
                >
                  {isAr ? 'عرض قسم صور الطفولة في المعرض ←' : 'View childhood photos in gallery →'}
                </button>
              )}
            </Reveal>
          </div>
        </div>
      </section>
    );
  }

  // ---- EDUCATION ----
  if (section.type === 'education') {
    const academicAwards = achievements.filter(
      (a) => a.category === 'certificate' || a.category === 'grade'
    );

    return (
      <section id={section.id} className={`py-20 md:py-28 ${tone.wrapper}`}>
        <div className="max-w-6xl mx-auto px-6">
          {sectionHeader}

          {paragraphs.length > 0 && (
            <Reveal className="max-w-3xl mb-12 -mt-6">
              <p className={`text-base leading-[1.9] ${tone.body}`}>{paragraphs[0]}</p>
            </Reveal>
          )}

          {/* Editorial Vertical Timeline with Real School & Certificate Photos */}
          <div className="space-y-8">
            {education.map((stage, idx) => {
              const sTitle = isAr ? stage.titleAr : stage.titleEn || stage.titleAr;
              const sPeriod = isAr ? stage.periodAr : stage.periodEn || stage.periodAr;
              const sSchool = isAr ? stage.schoolAr : stage.schoolEn || stage.schoolAr;
              const sLoc = isAr ? stage.locationAr : stage.locationEn || stage.locationAr;
              const sSummary = isAr ? stage.summaryAr : stage.summaryEn || stage.summaryAr;
              const sHighlights = isAr
                ? stage.highlightsAr || []
                : stage.highlightsEn?.length
                  ? stage.highlightsEn
                  : stage.highlightsAr || [];

              // Match authentic real photos to each educational stage
              const stagePhotos: GalleryPhoto[] =
                stage.id === 'edu-elementary'
                  ? gallery.filter(
                      (g) =>
                        g.id === 'gal-elem-school' ||
                        g.id === 'gal-cert-elem-5' ||
                        g.id === 'gal-cert-elem-6'
                    )
                  : stage.id === 'edu-middle'
                    ? gallery.filter(
                        (g) =>
                          g.id === 'gal-mid-school' ||
                          g.id === 'gal-mid-ceremony' ||
                          g.id === 'gal-cert-mid-1'
                      )
                    : stage.id === 'edu-high'
                      ? gallery.filter((g) => g.id === 'gal-high-gifted')
                      : [];

              return (
                <Reveal key={stage.id} delay={idx < 3 ? (idx as 0 | 1 | 2) : 0}>
                  <article
                    className={`p-7 md:p-10 transition-colors ${
                      stage.isCurrent
                        ? 'bg-[#0a1628] text-white border border-[#c6a15b]/40'
                        : 'bg-white text-[#0f1b2d] border border-[#0a1628]/10'
                    }`}
                  >
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                      {/* Right Column (RTL start): Details & Story */}
                      <div className="lg:col-span-7">
                        <p
                          className={`font-mono-num text-xs mb-2 ${
                            stage.isCurrent ? 'text-[#e2c891]' : 'text-[#8c6b2e]'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                          {stage.isCurrent ? (isAr ? ' · المرحلة الحالية' : ' · Current Chapter') : ''}
                          {sPeriod ? ` · ${sPeriod}` : ''}
                        </p>
                        <h3 className="font-display text-2xl md:text-3xl font-bold leading-snug mb-2">
                          {sTitle}
                        </h3>
                        {sSchool && (
                          <p
                            className={`text-sm md:text-base font-semibold mb-1 ${
                              stage.isCurrent ? 'text-[#e2c891]' : 'text-[#0a1628]'
                            }`}
                          >
                            {sSchool}
                          </p>
                        )}
                        {sLoc && (
                          <p className={`text-xs mb-4 ${stage.isCurrent ? 'text-white/60' : 'text-[#5b6678]'}`}>
                            {sLoc}
                          </p>
                        )}
                        <p
                          className={`text-sm md:text-base leading-[1.85] mb-5 ${
                            stage.isCurrent ? 'text-white/80' : 'text-[#243247]'
                          }`}
                        >
                          {sSummary}
                        </p>

                        {sHighlights.length > 0 && (
                          <ul
                            className={`space-y-2 pt-4 border-t ${
                              stage.isCurrent ? 'border-white/10' : 'border-[#0a1628]/8'
                            }`}
                          >
                            {sHighlights.map((h, i) => (
                              <li
                                key={i}
                                className={`text-sm leading-relaxed flex items-start gap-2.5 ${
                                  stage.isCurrent ? 'text-white/80' : 'text-[#39465a]'
                                }`}
                              >
                                <span aria-hidden="true" className="text-[#c6a15b] mt-1">
                                  •
                                </span>
                                <span>{h}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      {/* Left Column (RTL end): School & Certificate Photos in pure white matted frames */}
                      <div className="lg:col-span-5">
                        {stagePhotos.length > 0 ? (
                          <div className="space-y-3">
                            <button
                              type="button"
                              onClick={() => onOpenPhoto?.(stagePhotos[0], stagePhotos)}
                              className="group relative w-full p-2 bg-white border border-[#0a1628]/10 shadow-sm cursor-pointer block"
                            >
                              <div className="aspect-[16/10] overflow-hidden bg-white">
                                <SmartImage
                                  assetId={stagePhotos[0].assetId}
                                  imageUrl={stagePhotos[0].imageUrl}
                                  alt={isAr ? stagePhotos[0].titleAr : stagePhotos[0].titleEn}
                                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                  dark={false}
                                />
                              </div>
                            </button>
                            {stagePhotos.length > 1 && (
                              <div className="grid grid-cols-2 gap-3">
                                {stagePhotos.slice(1, 3).map((ph) => {
                                  const isCert = ph.category === 'certificates' || ph.category === 'grades';
                                  return (
                                    <button
                                      key={ph.id}
                                      type="button"
                                      onClick={() => onOpenPhoto?.(ph, stagePhotos)}
                                      className="group relative p-2 bg-white border border-[#0a1628]/10 shadow-sm cursor-pointer block"
                                    >
                                      <div className="aspect-[4/3] overflow-hidden bg-white">
                                        <SmartImage
                                          assetId={ph.assetId}
                                          imageUrl={ph.imageUrl}
                                          alt={isAr ? ph.titleAr : ph.titleEn}
                                          className={`w-full h-full transition-transform duration-500 group-hover:scale-105 ${
                                            isCert ? 'object-contain' : 'object-cover'
                                          }`}
                                          dark={false}
                                        />
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="aspect-[16/10] w-full overflow-hidden">
                            <SmartImage
                              alt={sSchool}
                              className="w-full h-full"
                              fallbackTitle={
                                isAr ? 'فرع الموهوبين' : 'Gifted Campus'
                              }
                              fallbackSubtitle={
                                isAr
                                  ? 'مساحة مخصصة لإضافة صورة مدارس محمد بن إبراهيم الخضير للموهوبين'
                                  : 'Reserved for photo of the Gifted Schools campus'
                              }
                              dark={stage.isCurrent}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>

          {/* Academic Certificates & Recorded Grades */}
          {academicAwards.length > 0 && (
            <Reveal className="mt-14 pt-12 border-t border-[#0a1628]/10">
              <div className="flex flex-wrap items-baseline justify-between gap-4 mb-8">
                <h3 className="font-display text-2xl text-[#0a1628]">
                  {isAr ? 'شهادات التكريم والسجل الدراسي' : 'Honor Certificates & Academic Record'}
                </h3>
                {onOpenGalleryCategory && (
                  <button
                    type="button"
                    onClick={() => onOpenGalleryCategory('certificates')}
                    className="text-xs font-medium text-[#8c6b2e] hover:text-[#0a1628] cursor-pointer"
                  >
                    {isAr ? 'استعراض صور الشهادات ←' : 'Browse certificate scans →'}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {academicAwards.map((item) => {
                  const matchedPhoto = gallery.find(
                    (g) => g.imageUrl && g.imageUrl === item.photoUrl
                  );
                  return (
                    <div
                      key={item.id}
                      className="bg-white border border-[#0a1628]/10 flex flex-col justify-between overflow-hidden"
                    >
                      {(item.photoAssetId || item.photoUrl) && (
                        <button
                          type="button"
                          onClick={() =>
                            matchedPhoto && onOpenPhoto?.(matchedPhoto, gallery.filter((g) => g.category === 'certificates' || g.category === 'grades'))
                          }
                          className="group w-full p-3.5 bg-white border-b border-[#0a1628]/8 cursor-pointer block"
                        >
                          <div className="aspect-[4/3] w-full overflow-hidden bg-white">
                            <SmartImage
                              assetId={item.photoAssetId}
                              imageUrl={item.photoUrl}
                              alt={isAr ? item.titleAr : item.titleEn || item.titleAr}
                              className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
                              dark={false}
                            />
                          </div>
                        </button>
                      )}
                      <div className="p-6 flex-1 flex flex-col justify-between">
                        <div>
                          <p className="text-xs text-[#8c6b2e] mb-2">
                            {item.category === 'grade'
                              ? isAr
                                ? 'نتيجة دراسية موثقة'
                                : 'Documented Result'
                              : isAr
                                ? 'شهادة تكريم'
                                : 'Honor Certificate'}
                            {(isAr ? item.dateLabelAr : item.dateLabelEn || item.dateLabelAr) && (
                              <>
                                {' · '}
                                {isAr ? item.dateLabelAr : item.dateLabelEn || item.dateLabelAr}
                              </>
                            )}
                          </p>
                          <h4 className="font-display text-xl text-[#0a1628] mb-2">
                            {isAr ? item.titleAr : item.titleEn || item.titleAr}
                          </h4>
                          {item.gradeValue && (
                            <p className="text-lg font-bold text-[#8c6b2e] tabular-nums mb-2">
                              {item.gradeValue}
                            </p>
                          )}
                          <p className="text-sm text-[#4d596b] leading-relaxed">
                            {isAr ? item.descriptionAr : item.descriptionEn || item.descriptionAr}
                          </p>
                        </div>
                        {(isAr ? item.issuerAr : item.issuerEn || item.issuerAr) && (
                          <p className="text-xs text-[#5b6678] mt-4 pt-3 border-t border-[#0a1628]/8">
                            {isAr ? item.issuerAr : item.issuerEn || item.issuerAr}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Reveal>
          )}
        </div>
      </section>
    );
  }

  // ---- SPORTS ----
  if (section.type === 'sports') {
    const completed = sports.filter((s) => s.isAchievement);
    const featured = completed.find((s) => s.isFeatured) || completed.find((s) => s.sportType === 'judo');
    const others = completed.filter((s) => s.id !== featured?.id);
    const upcoming = sports.filter((s) => !s.isAchievement);
    const sportsNewsAndMedals = achievements.filter(
      (a) => a.category === 'medal' || a.category === 'tournament' || a.category === 'news' || a.category === 'award'
    );

    const judoTeamPhoto = gallery.find((g) => g.id === 'gal-judo-team');
    const hailArenaPhoto = gallery.find((g) => g.id === 'gal-hail-arena');
    const judoPhotos = [judoTeamPhoto, hailArenaPhoto].filter((p): p is GalleryPhoto => Boolean(p));

    const leagueMedalPhoto = gallery.find((g) => g.id === 'gal-league-medal');
    const academy24Photo = gallery.find((g) => g.id === 'gal-academy-24');
    const clubPortraitPhoto = gallery.find((g) => g.id === 'gal-football-club');
    const footballPhotos = [leagueMedalPhoto, clubPortraitPhoto, academy24Photo].filter(
      (p): p is GalleryPhoto => Boolean(p)
    );

    const rkClubPhoto = gallery.find((g) => g.id === 'gal-judo-club-rk');

    return (
      <section
        id={section.id}
        className={`py-20 md:py-28 bg-pattern-geometric ${tone.wrapper}`}
      >
        <div className="max-w-6xl mx-auto px-6">
          {sectionHeader}

          {/* 1. Featured Spotlight: Judo & Hail Championship (Right: Text | Left: Team & Arena Photos) */}
          {featured && (
            <Reveal className="mb-10">
              <div className="p-7 md:p-10 bg-[#101f36] border border-[#c6a15b]/45">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                  {/* Right side in RTL: Text */}
                  <div className="lg:col-span-6 space-y-4">
                    <p className="text-xs text-[#e2c891]">
                      {isAr ? 'إنجاز رياضي بارز' : 'Featured Athletic Achievement'}
                      {' · '}
                      {isAr ? featured.clubAr : featured.clubEn || featured.clubAr}
                    </p>
                    <h3 className="font-display text-3xl md:text-4xl font-bold text-white leading-tight">
                      {isAr ? featured.titleAr : featured.titleEn || featured.titleAr}
                    </h3>
                    <p className="text-sm md:text-base text-white/80 leading-[1.9]">
                      {isAr ? featured.descriptionAr : featured.descriptionEn || featured.descriptionAr}
                    </p>

                    <div className="pt-4 border-t border-white/10 flex flex-wrap items-center gap-6">
                      <div className="flex items-center gap-3">
                        <Trophy size={26} className="text-[#c6a15b] shrink-0" strokeWidth={1.6} />
                        <div>
                          <p className="font-display text-2xl font-bold text-[#e2c891] leading-none">
                            {isAr ? 'المركز السابع' : '7th Place'}
                          </p>
                          <p className="text-xs text-white/60 mt-1">
                            {isAr ? 'بطولة حائل للجودو · 3 أيام سفر' : 'Hail Judo Championship · 3-day trip'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Left side in RTL: Team Group Photo + Hail Arena */}
                  <div className="lg:col-span-6 space-y-3">
                    {judoTeamPhoto && (
                      <button
                        type="button"
                        onClick={() => onOpenPhoto?.(judoTeamPhoto, judoPhotos)}
                        className="group relative w-full aspect-[4/3] overflow-hidden bg-[#0a1628] border border-[#c6a15b]/30 cursor-pointer block"
                      >
                        <SmartImage
                          imageUrl={judoTeamPhoto.imageUrl}
                          alt={isAr ? judoTeamPhoto.titleAr : judoTeamPhoto.titleEn}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          dark
                        />
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0a1628]/90 via-[#0a1628]/35 to-transparent p-3 text-start">
                          <p className="text-xs text-[#e2c891]">
                            {isAr ? 'فريق نادي الجواء في بطولة الجودو' : 'Al-Jiwa Club Judo Team'}
                          </p>
                        </div>
                      </button>
                    )}

                    {hailArenaPhoto && (
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onOpenPhoto?.(hailArenaPhoto, judoPhotos)}
                          className="group w-28 h-20 shrink-0 overflow-hidden border border-white/15 cursor-pointer"
                        >
                          <SmartImage
                            imageUrl={hailArenaPhoto.imageUrl}
                            alt={isAr ? hailArenaPhoto.titleAr : hailArenaPhoto.titleEn}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            dark
                          />
                        </button>
                        <p className="text-xs text-white/70 leading-relaxed">
                          {isAr
                            ? 'من داخل صالة ومنافسات بطولة حائل للجودو — أطول تجربة رياضية مستمرة حتى اليوم.'
                            : 'Inside the Hail Judo Championship arena — my longest continuous sport so far.'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Reveal>
          )}

          {/* 2. Football / Other Sports (Right: Text | Left: Photos) */}
          {others.length > 0 && (
            <div className="space-y-8 mb-12">
              {others.map((entry) => (
                <Reveal key={entry.id}>
                  <article className="p-7 md:p-10 bg-[#101f36] border border-white/12">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                      {/* Right side in RTL: Text */}
                      <div className="lg:col-span-6 space-y-4">
                        <p className="text-xs text-[#e2c891]">
                          {isAr ? entry.roleOrCategoryAr : entry.roleOrCategoryEn || entry.roleOrCategoryAr}
                        </p>
                        <h3 className="font-display text-2xl md:text-3xl font-bold text-white leading-tight">
                          {isAr ? entry.titleAr : entry.titleEn || entry.titleAr}
                        </h3>
                        <p className="text-sm md:text-base text-white/80 leading-[1.9]">
                          {isAr ? entry.descriptionAr : entry.descriptionEn || entry.descriptionAr}
                        </p>
                        <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-white/65">
                          <span>{isAr ? entry.clubAr : entry.clubEn || entry.clubAr}</span>
                          {(isAr ? entry.resultAr : entry.resultEn || entry.resultAr) && (
                            <span className="text-[#e2c891] font-semibold">
                              {isAr ? entry.resultAr : entry.resultEn || entry.resultAr}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Left side in RTL: Football Visual Showcase inside pure white gallery plates */}
                      {entry.sportType === 'football' && footballPhotos.length > 0 && (
                        <div className="lg:col-span-6 grid grid-cols-12 gap-3 items-stretch">
                          {leagueMedalPhoto && (
                            <button
                              type="button"
                              onClick={() => onOpenPhoto?.(leagueMedalPhoto, footballPhotos)}
                              className="col-span-7 group bg-white p-2.5 border border-white/20 shadow-sm cursor-pointer flex items-center justify-center"
                            >
                              <div className="w-full aspect-[3/4] overflow-hidden bg-white">
                                <SmartImage
                                  imageUrl={leagueMedalPhoto.imageUrl}
                                  alt={isAr ? leagueMedalPhoto.titleAr : leagueMedalPhoto.titleEn}
                                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                  dark={false}
                                />
                              </div>
                            </button>
                          )}
                          <div className="col-span-5 flex flex-col gap-3">
                            {clubPortraitPhoto && (
                              <button
                                type="button"
                                onClick={() => onOpenPhoto?.(clubPortraitPhoto, footballPhotos)}
                                className="flex-1 group bg-white p-2 border border-white/20 shadow-sm cursor-pointer flex items-center justify-center min-h-[140px]"
                              >
                                <div className="w-full h-full overflow-hidden bg-white">
                                  <SmartImage
                                    imageUrl={clubPortraitPhoto.imageUrl}
                                    alt={isAr ? clubPortraitPhoto.titleAr : clubPortraitPhoto.titleEn}
                                    className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
                                    dark={false}
                                  />
                                </div>
                              </button>
                            )}
                            {academy24Photo && (
                              <button
                                type="button"
                                onClick={() => onOpenPhoto?.(academy24Photo, footballPhotos)}
                                className="h-32 group bg-white p-3 border border-white/20 shadow-sm cursor-pointer flex items-center justify-center overflow-hidden"
                              >
                                <SmartImage
                                  imageUrl={academy24Photo.imageUrl}
                                  alt={isAr ? academy24Photo.titleAr : academy24Photo.titleEn}
                                  className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
                                  dark={false}
                                />
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          )}

          {/* 3. Upcoming Championships — Right: Text | Left: Club Visual (Future Ambitions) */}
          {upcoming.length > 0 && (
            <Reveal className="pt-10 border-t border-white/10">
              <div className="mb-6">
                <p className="text-xs text-[#e2c891] mb-2">
                  {isAr ? 'طموحات مستقبلية — لم تتحقق بعد' : 'Future Ambitions — Not Yet Achieved'}
                </p>
                <h3 className="font-display text-2xl md:text-3xl text-white">
                  {isAr ? 'البطولات القادمة والأهداف الرياضية' : 'Upcoming Tournaments & Goals'}
                </h3>
              </div>

              <div className="space-y-6">
                {upcoming.map((item) => (
                  <div
                    key={item.id}
                    className="p-7 md:p-9 bg-[#0d1b30] border border-dashed border-[#c6a15b]/45"
                  >
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                      {/* Right side in RTL: Text */}
                      <div className="lg:col-span-7 space-y-3">
                        <p className="text-xs text-[#e2c891]/85">
                          {isAr ? 'هدف قادم بإذن الله' : 'Upcoming Goal, God willing'}
                          {' · '}
                          {isAr ? item.roleOrCategoryAr : item.roleOrCategoryEn || item.roleOrCategoryAr}
                        </p>
                        <h4 className="font-display text-2xl font-bold text-white">
                          {isAr ? item.titleAr : item.titleEn || item.titleAr}
                        </h4>
                        <p className="text-sm md:text-base text-white/78 leading-[1.9]">
                          {isAr ? item.descriptionAr : item.descriptionEn || item.descriptionAr}
                        </p>
                        <p className="text-sm font-semibold text-[#e2c891] pt-2">
                          {isAr ? item.resultAr : item.resultEn || item.resultAr}
                        </p>
                      </div>

                      {/* Left side in RTL: Club Photo */}
                      <div className="lg:col-span-5">
                        {rkClubPhoto ? (
                          <button
                            type="button"
                            onClick={() => onOpenPhoto?.(rkClubPhoto, [rkClubPhoto])}
                            className="group relative w-full aspect-[4/3] overflow-hidden bg-[#0a1628] border border-[#c6a15b]/25 cursor-pointer block"
                          >
                            <SmartImage
                              imageUrl={rkClubPhoto.imageUrl}
                              alt={isAr ? rkClubPhoto.titleAr : rkClubPhoto.titleEn}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                              dark
                            />
                            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0a1628]/90 via-[#0a1628]/30 to-transparent p-3 text-start">
                              <p className="text-xs text-[#e2c891]">
                                {isAr ? 'نادي رياض الخبراء (نادي الجواء سابقًا)' : 'Riyad Al-Khabra Club'}
                              </p>
                            </div>
                          </button>
                        ) : (
                          <div className="aspect-[4/3] w-full flex flex-col items-center justify-center bg-[#0a1628] border border-[#c6a15b]/25 text-center p-6">
                            <Trophy size={32} className="text-[#c6a15b] mb-3" strokeWidth={1.5} />
                            <p className="text-xs text-white/60">
                              {isAr ? 'بطولات الشباب والناشئين القادمة' : 'Upcoming Youth & Junior Events'}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Reveal>
          )}

          {/* Extra sports news / medals if added */}
          {sportsNewsAndMedals.length > 0 && (
            <Reveal className="mt-12 pt-8 border-t border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <h3 className="font-display text-xl text-white">
                  {isAr ? 'سجل الميداليات والبطولات والأخبار' : 'Medals, Tournaments & News'}
                </h3>
                {onOpenGalleryCategory && (
                  <button
                    type="button"
                    onClick={() => onOpenGalleryCategory('hail_championship')}
                    className="text-xs text-[#e2c891] hover:text-white transition-colors cursor-pointer"
                  >
                    {isAr ? 'عرض صور البطولات والميداليات ←' : 'View championship photos →'}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sportsNewsAndMedals.map((ach) => (
                  <div key={ach.id} className="p-5 bg-[#101f36]/75 border border-white/10">
                    <div className="flex items-center gap-2 text-xs text-[#e2c891] mb-1.5">
                      <Award size={14} />
                      <span>{isAr ? ach.dateLabelAr : ach.dateLabelEn || ach.dateLabelAr}</span>
                    </div>
                    <h4 className="font-medium text-white text-sm mb-1">
                      {isAr ? ach.titleAr : ach.titleEn || ach.titleAr}
                    </h4>
                    <p className="text-xs text-white/65 leading-relaxed">
                      {isAr ? ach.issuerAr : ach.issuerEn || ach.issuerAr}
                    </p>
                  </div>
                ))}
              </div>
            </Reveal>
          )}
        </div>
      </section>
    );
  }

  // ---- FRIENDS ----
  if (section.type === 'friends') {
    return (
      <section id={section.id} className={`py-20 md:py-28 ${tone.wrapper}`}>
        <div className="max-w-5xl mx-auto px-6">
          {sectionHeader}

          <Reveal className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
            <div className="md:col-span-7 space-y-5">
              {paragraphs.map((p, idx) => (
                <p key={idx} className={`text-base md:text-[1.08rem] leading-[1.95] ${tone.body}`}>
                  {p}
                </p>
              ))}
            </div>
            <div className="md:col-span-5 pt-6 md:pt-0 border-t md:border-t-0 md:border-s border-[#0a1628]/10 md:ps-8">
              <p className="font-display text-2xl md:text-[1.65rem] leading-[1.65] text-[#0a1628]">
                «{quote}»
              </p>
              <p className="text-xs text-[#8c6b2e] mt-5">
                {isAr ? 'الابتدائية · المتوسطة · تواصل مستمر حتى اليوم' : 'Elementary · Middle School · Lasting bonds'}
              </p>
            </div>
          </Reveal>
        </div>
      </section>
    );
  }

  // ---- ENGLISH ----
  if (section.type === 'english') {
    return (
      <section id={section.id} className={`py-20 md:py-28 ${tone.wrapper}`}>
        <div className="max-w-6xl mx-auto px-6">
          {sectionHeader}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <Reveal className="lg:col-span-5 space-y-5">
              {paragraphs.map((p, idx) => (
                <p key={idx} className={`text-base leading-[1.9] ${tone.body}`}>
                  {p}
                </p>
              ))}
            </Reveal>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
              {englishLevels.map((lvl, idx) => {
                const statusLabel =
                  lvl.status === 'completed'
                    ? isAr
                      ? 'تم الاجتياز'
                      : 'Completed'
                    : lvl.status === 'in_progress'
                      ? isAr
                        ? 'قيد الدراسة'
                        : 'In Progress'
                      : isAr
                        ? 'الهدف القادم'
                        : 'Upcoming Goal';
                return (
                  <Reveal key={lvl.id} delay={idx < 3 ? (idx as 0 | 1 | 2) : 0}>
                    <div
                      className={`p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border ${
                        lvl.status === 'completed'
                          ? 'bg-white border-[#c6a15b]/40'
                          : 'bg-white/60 border-dashed border-[#0a1628]/20'
                      }`}
                    >
                      <div>
                        <p className="text-xs text-[#8c6b2e] mb-1">
                          {isAr ? lvl.programAr : lvl.programEn || lvl.programAr}
                          {' · '}
                          {statusLabel}
                        </p>
                        <h3 className="font-display text-xl font-bold text-[#0a1628]">
                          {isAr ? lvl.levelNameAr : lvl.levelNameEn || lvl.levelNameAr}
                        </h3>
                        <p className="text-sm text-[#4d596b] mt-1 leading-relaxed">
                          {isAr ? lvl.notesAr : lvl.notesEn || lvl.notesAr}
                        </p>
                      </div>
                      <span className="font-mono-num text-2xl text-[#c6a15b] shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ---- AMBITIONS ----
  if (section.type === 'ambitions') {
    return (
      <section id={section.id} className={`py-20 md:py-28 ${tone.wrapper}`}>
        <div className="max-w-6xl mx-auto px-6">
          {sectionHeader}

          <Reveal className="max-w-3xl space-y-4 mb-12 -mt-6">
            {paragraphs.map((p, idx) => (
              <p key={idx} className={`text-base leading-[1.9] ${tone.body}`}>
                {p}
              </p>
            ))}
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ambitions.map((pathItem, idx) => (
              <Reveal key={pathItem.id} delay={idx < 3 ? (idx as 0 | 1 | 2) : 0}>
                <div className="h-full p-8 bg-white border border-[#0a1628]/10 hover:border-[#c6a15b]/60 transition-colors">
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-12 h-12 flex items-center justify-center bg-[#0a1628]">
                      {renderAmbitionIcon(pathItem.iconName)}
                    </div>
                    <span className="font-mono-num text-sm text-[#8c6b2e]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-bold text-[#0a1628] mb-3">
                    {isAr ? pathItem.titleAr : pathItem.titleEn || pathItem.titleAr}
                  </h3>
                  <p className="text-sm md:text-base text-[#4d596b] leading-[1.8]">
                    {isAr ? pathItem.descriptionAr : pathItem.descriptionEn || pathItem.descriptionAr}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // ---- FUTURE LETTER ----
  if (section.type === 'letter') {
    return (
      <section
        id={section.id}
        className="py-24 md:py-32 bg-[#0a1628] text-white bg-pattern-radial relative overflow-hidden"
      >
        <div className="max-w-3xl mx-auto px-6">
          <Reveal className="text-center mb-12">
            {kicker && <p className="text-xs md:text-sm text-[#e2c891] mb-3">{kicker}</p>}
            <h2 className="font-display font-bold text-3xl md:text-5xl text-white [text-wrap:balance]">
              {title}
            </h2>
            <div className="gold-rule max-w-[180px] mx-auto mt-6" aria-hidden="true" />
          </Reveal>

          <Reveal delay={1}>
            <div className="p-8 md:p-14 bg-[#0e1d33]/85 border border-[#c6a15b]/30 space-y-6">
              {paragraphs.map((p, idx) => (
                <p
                  key={idx}
                  className="font-display text-lg md:text-[1.35rem] leading-[2] text-white/90"
                >
                  {p}
                </p>
              ))}
            </div>
          </Reveal>

          {quote && (
            <Reveal delay={2} className="mt-14 text-center">
              <p className="font-display font-bold text-2xl md:text-4xl text-[#e2c891] leading-[1.55] [text-wrap:balance]">
                «{quote}»
              </p>
            </Reveal>
          )}
        </div>
      </section>
    );
  }

  // ---- CUSTOM SECTION ----
  return (
    <section id={section.id} className={`py-20 md:py-28 ${tone.wrapper}`}>
      <div className="max-w-5xl mx-auto px-6">
        {sectionHeader}
        <Reveal className="space-y-5 max-w-3xl">
          {paragraphs.map((p, idx) => (
            <p key={idx} className={`text-base md:text-lg leading-[1.9] ${tone.body}`}>
              {p}
            </p>
          ))}
          {quote && (
            <p className={`pt-6 font-display text-2xl leading-relaxed ${tone.kicker}`}>
              «{quote}»
            </p>
          )}
        </Reveal>
      </div>
    </section>
  );
};
