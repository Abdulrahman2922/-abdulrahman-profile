import React from 'react';
import { Calendar, Newspaper, Trophy } from 'lucide-react';
import { Achievement, Language, SiteSection, SportsEntry } from '../types/site';
import { Reveal } from './Reveal';
import { SmartImage } from './SmartImage';

interface NewsSectionProps {
  section: SiteSection;
  achievements: Achievement[];
  sports: SportsEntry[];
  lang: Language;
}

export const NewsSection: React.FC<NewsSectionProps> = ({
  section,
  achievements,
  sports,
  lang,
}) => {
  const isAr = lang === 'ar';
  const newsItems = achievements.filter((a) => a.category === 'news');
  const upcomingSports = sports.filter((s) => !s.isAchievement);

  return (
    <section id={section.id} className="py-20 md:py-24 bg-[#faf9f6] text-[#0f1b2d]">
      <div className="max-w-6xl mx-auto px-6">
        <Reveal className="max-w-3xl mb-12">
          <p className="text-xs md:text-sm font-medium tracking-wide text-[#8c6b2e] mb-3">
            {isAr ? section.kickerAr : section.kickerEn || section.kickerAr}
          </p>
          <h2 className="font-display font-bold text-3xl md:text-4xl lg:text-[2.6rem] text-[#0a1628] leading-[1.2] [text-wrap:balance]">
            {isAr ? section.titleAr : section.titleEn || section.titleAr}
          </h2>
          {section.subtitleAr && (
            <p className="mt-4 text-base md:text-lg text-[#4d596b] leading-[1.75]">
              {isAr ? section.subtitleAr : section.subtitleEn || section.subtitleAr}
            </p>
          )}
        </Reveal>

        {newsItems.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {newsItems.map((item, idx) => (
              <Reveal key={item.id} delay={(idx % 3) as 0 | 1 | 2}>
                <article className="h-full bg-white border border-[#0a1628]/10 overflow-hidden flex flex-col">
                  {(item.photoAssetId || item.photoUrl) && (
                    <div className="p-2.5 bg-white border-b border-[#0a1628]/8">
                      <div className="aspect-[16/10] overflow-hidden bg-white">
                        <SmartImage
                          assetId={item.photoAssetId}
                          imageUrl={item.photoUrl}
                          alt={isAr ? item.titleAr : item.titleEn || item.titleAr}
                          className="w-full h-full object-cover"
                          dark={false}
                        />
                      </div>
                    </div>
                  )}
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="flex items-center gap-2 text-xs text-[#8c6b2e] mb-2">
                        <Calendar size={13} />
                        <span>{isAr ? item.dateLabelAr : item.dateLabelEn || item.dateLabelAr}</span>
                      </p>
                      <h3 className="font-display text-xl font-bold text-[#0a1628] mb-2">
                        {isAr ? item.titleAr : item.titleEn || item.titleAr}
                      </h3>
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
                </article>
              </Reveal>
            ))}
          </div>
        ) : (
          <Reveal>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Dignified upcoming log card */}
              <div className="lg:col-span-7 p-8 bg-white border border-[#0a1628]/10 flex flex-col justify-center">
                <div className="w-11 h-11 flex items-center justify-center bg-[#0a1628] text-[#e2c891] mb-5">
                  <Newspaper size={20} strokeWidth={1.6} />
                </div>
                <h3 className="font-display text-2xl font-bold text-[#0a1628] mb-3">
                  {isAr ? 'سجل جاهز للمحطات القادمة' : 'Log Ready for Upcoming Milestones'}
                </h3>
                <p className="text-sm md:text-base text-[#4d596b] leading-[1.9]">
                  {isAr
                    ? 'خُصصت هذه المساحة لتوثيق كل خبر وإنجاز جديد أولًا بأول؛ سواءً كانت مشاركة في بطولة جودو قادمة، أو اجتياز مستوى جديد في برنامج إنترلينك، أو شهادة تفوق في المرحلة الثانوية.'
                    : 'This space is dedicated to documenting every new milestone as it happens—upcoming Judo tournaments, new Interlink English levels, and high school honors.'}
                </p>
              </div>

              {/* Next real goal card */}
              <div className="lg:col-span-5 p-8 bg-[#0a1628] text-white border border-[#c6a15b]/35 flex flex-col justify-between">
                <div>
                  <p className="flex items-center gap-2 text-xs text-[#e2c891] mb-3">
                    <Trophy size={14} />
                    <span>{isAr ? 'الحدث القادم المنتظر' : 'Next Upcoming Goal'}</span>
                  </p>
                  <h4 className="font-display text-xl font-bold text-white mb-2">
                    {upcomingSports[0]
                      ? isAr
                        ? upcomingSports[0].titleAr
                        : upcomingSports[0].titleEn || upcomingSports[0].titleAr
                      : isAr
                        ? 'بطولات الجودو القادمة'
                        : 'Upcoming Judo Championships'}
                  </h4>
                  <p className="text-sm text-white/75 leading-[1.85]">
                    {upcomingSports[0]
                      ? isAr
                        ? upcomingSports[0].resultAr
                        : upcomingSports[0].resultEn || upcomingSports[0].resultAr
                      : isAr
                        ? 'السعي لتحقيق أحد المراكز الثلاثة الأولى بإذن الله'
                        : 'Working toward a top-3 podium finish'}
                  </p>
                </div>
                <p className="text-xs text-[#e2c891]/80 mt-6 pt-4 border-t border-white/10">
                  {isAr ? 'طموح مستقبلي قيد الاستعداد والتدريب' : 'Future ambition in active preparation'}
                </p>
              </div>
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
};
