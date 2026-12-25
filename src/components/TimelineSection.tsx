import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Compass,
  GraduationCap,
  MapPin,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { Language, SiteSection } from '../types/site';
import { Reveal } from './Reveal';

interface TimelineSectionProps {
  section: SiteSection;
  lang: Language;
  onJumpToSection?: (sectionId: string) => void;
}

interface TimelineMilestone {
  id: string;
  eraAr: string;
  eraEn: string;
  titleAr: string;
  titleEn: string;
  locationAr: string;
  locationEn: string;
  detailAr: string;
  detailEn: string;
  targetSectionId: string;
  icon: React.ReactNode;
}

export const TimelineSection: React.FC<TimelineSectionProps> = ({
  section,
  lang,
  onJumpToSection,
}) => {
  const isAr = lang === 'ar';

  const milestones: TimelineMilestone[] = [
    {
      id: 'birth',
      eraAr: '2011م · 1432هـ',
      eraEn: '2011 · 1432 AH',
      titleAr: 'الميلاد في الرياض',
      titleEn: 'Born in Riyadh',
      locationAr: 'الرياض',
      locationEn: 'Riyadh',
      detailAr:
        'ولدت في العاصمة الرياض يوم 11 أغسطس 2011م الموافق 11 رمضان 1432هـ، وعشت فيها قرابة سنة بسبب عمل والدي.',
      detailEn:
        'Born in Riyadh on August 11, 2011 (11 Ramadan 1432 AH), spending my first year there due to my father’s work.',
      targetSectionId: 'childhood',
      icon: <Sparkles size={18} />,
    },
    {
      id: 'qassim',
      eraAr: 'عمر 2–3 سنوات',
      eraEn: 'Age 2–3',
      titleAr: 'الانتقال إلى القصيم',
      titleEn: 'Move to Al-Qassim',
      locationAr: 'رياض الخبراء · اليرموك ثم القدس',
      locationEn: 'Riyad Al-Khabra',
      detailAr:
        'استقرت عائلتي في محافظة رياض الخبراء، حيث بدأت طفولتي في حي اليرموك ثم انتقلنا إلى حي القدس.',
      detailEn:
        'My family settled in Riyad Al-Khabra, starting in Al-Yarmouk before moving to the Al-Quds neighborhood.',
      targetSectionId: 'childhood',
      icon: <MapPin size={18} />,
    },
    {
      id: 'elementary',
      eraAr: 'المرحلة الابتدائية',
      eraEn: 'Elementary',
      titleAr: 'مدرسة سفيان الثوري',
      titleEn: 'Sufyan Al-Thawri School',
      locationAr: 'حي القادسية · رياض الخبراء',
      locationEn: 'Al-Qadisiyah, Riyad Al-Khabra',
      detailAr:
        'بداية التعليم الرسمي ثم الانتقال لتحفيظ القرآن، وتكوين صداقات مستمرة وتحقيق تفوق موثّق بمعدل 97.42% في الصف الخامس وتقدير ممتاز في السادس.',
      detailEn:
        'Started formal schooling, earned a documented 97.42% GPA in 5th grade and Excellent standing in 6th grade.',
      targetSectionId: 'education',
      icon: <BookOpen size={18} />,
    },
    {
      id: 'football',
      eraAr: 'مواليد 2011',
      eraEn: '2011 Cohort',
      titleAr: 'كرة القدم وأكاديمية 24',
      titleEn: 'Football & Academy 24',
      locationAr: 'أكاديمية 24 / نادي الجواء',
      locationEn: 'Academy 24 / Al-Jiwa Club',
      detailAr:
        'شاركت حارس مرمى في نحو خمس مباريات، وتوّجت التجربة بميدالية دوري البراعم تحت 14 سنة مع نادي الجواء (رياض الخبراء حاليًا).',
      detailEn:
        'Played goalkeeper in roughly five matches and earned the SAFF U14 League Medal with Al-Jiwa Club.',
      targetSectionId: 'sports',
      icon: <Award size={18} />,
    },
    {
      id: 'middle',
      eraAr: 'ثلاث سنوات كاملة',
      eraEn: '3 Full Years',
      titleAr: 'المرحلة المتوسطة',
      titleEn: 'Middle School',
      locationAr: 'مدارس محمد بن إبراهيم الخضير (بنين)',
      locationEn: 'Al-Khudair Schools (Boys)',
      detailAr:
        'ثلاث سنوات مليئة بالذكريات والصداقات المتجددة والتكريم الدراسي في الصف الأول المتوسط (1445هـ).',
      detailEn:
        'Three memorable years marked by lasting friendships and an honor certificate in 1st grade middle school.',
      targetSectionId: 'education',
      icon: <GraduationCap size={18} />,
    },
    {
      id: 'judo',
      eraAr: 'مستمر حتى اليوم',
      eraEn: 'Ongoing',
      titleAr: 'الجودو وبطولة حائل',
      titleEn: 'Judo & Hail Championship',
      locationAr: 'نادي رياض الخبراء',
      locationEn: 'Riyad Al-Khabra Club',
      detailAr:
        'أطول تجربة رياضية مستمرة قرابة سنة كاملة، وأول تجربة سفر للمشاركة في بطولة، وتحقيق المركز السابع في بطولة حائل.',
      detailEn:
        'My longest continuous athletic journey, earning 7th place at the Hail Championship in my first away tournament.',
      targetSectionId: 'sports',
      icon: <Trophy size={18} />,
    },
    {
      id: 'high_school',
      eraAr: 'الحاضر',
      eraEn: 'Present',
      titleAr: 'الثانوية للموهوبين وإنترلينك',
      titleEn: 'High School (Gifted) & Interlink',
      locationAr: 'مدارس محمد بن إبراهيم الخضير للموهوبين',
      locationEn: 'Al-Khudair Schools for the Gifted',
      detailAr:
        'الصف الأول الثانوي حاليًا، مع اجتياز المستويين الأول والثاني في برنامج إنترلينك للغة الإنجليزية، والتطلع للمسارات الجامعية وبطولات الجودو القادمة.',
      detailEn:
        'Currently in 1st year high school, having completed Levels 1 & 2 of Interlink English while preparing for future championships.',
      targetSectionId: 'ambitions',
      icon: <Compass size={18} />,
    },
  ];

  const [activeId, setActiveId] = useState<string>(milestones[milestones.length - 1].id);
  const activeMilestone = milestones.find((m) => m.id === activeId) || milestones[0];

  return (
    <section
      id={section.id}
      className="py-20 md:py-24 bg-[#0a1628] text-white bg-pattern-geometric"
    >
      <div className="max-w-6xl mx-auto px-6">
        <Reveal className="max-w-3xl mb-12">
          <p className="text-xs md:text-sm font-medium tracking-wide text-[#e2c891] mb-3">
            {isAr ? section.kickerAr : section.kickerEn || section.kickerAr}
          </p>
          <h2 className="font-display font-bold text-3xl md:text-4xl lg:text-[2.6rem] text-white leading-[1.2] [text-wrap:balance]">
            {isAr ? section.titleAr : section.titleEn || section.titleAr}
          </h2>
          {section.subtitleAr && (
            <p className="mt-4 text-base md:text-lg text-white/70 leading-[1.75]">
              {isAr ? section.subtitleAr : section.subtitleEn || section.subtitleAr}
            </p>
          )}
        </Reveal>

        {/* Horizontal Interactive Timeline Selector */}
        <Reveal delay={1}>
          <div className="relative">
            {/* Subtle connecting hairline */}
            <div
              aria-hidden="true"
              className="hidden md:block absolute top-6 inset-x-0 h-px bg-[#c6a15b]/25"
            />
            <div className="flex md:grid md:grid-cols-7 gap-3 overflow-x-auto pb-4 md:pb-0">
              {milestones.map((item, idx) => {
                const isActive = item.id === activeId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveId(item.id)}
                    className="group relative flex flex-col items-start md:items-center text-start md:text-center min-w-[140px] md:min-w-0 cursor-pointer focus:outline-none"
                  >
                    <span
                      className={`relative z-10 w-12 h-12 flex items-center justify-center border transition-colors mb-3 ${
                        isActive
                          ? 'bg-[#c6a15b] text-[#0a1628] border-[#c6a15b]'
                          : 'bg-[#0e1d33] text-[#e2c891] border-[#c6a15b]/35 group-hover:border-[#e2c891]'
                      }`}
                    >
                      {item.icon}
                    </span>
                    <span
                      className={`font-mono-num text-[11px] mb-1 transition-colors ${
                        isActive ? 'text-[#e2c891]' : 'text-white/50 group-hover:text-white/75'
                      }`}
                    >
                      {String(idx + 1).padStart(2, '0')} · {isAr ? item.eraAr : item.eraEn}
                    </span>
                    <span
                      className={`text-xs font-medium leading-snug transition-colors ${
                        isActive ? 'text-white' : 'text-white/70 group-hover:text-white'
                      }`}
                    >
                      {isAr ? item.titleAr : item.titleEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </Reveal>

        {/* Active Milestone Editorial Detail Panel */}
        <Reveal delay={2} className="mt-10">
          <div className="p-7 md:p-10 bg-[#101f36] border border-[#c6a15b]/35 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <p className="text-xs text-[#e2c891]">
                {isAr ? activeMilestone.eraAr : activeMilestone.eraEn}
                {' · '}
                {isAr ? activeMilestone.locationAr : activeMilestone.locationEn}
              </p>
              <h3 className="font-display text-2xl md:text-3xl font-bold text-white">
                {isAr ? activeMilestone.titleAr : activeMilestone.titleEn}
              </h3>
              <p className="text-sm md:text-base text-white/80 leading-[1.9]">
                {isAr ? activeMilestone.detailAr : activeMilestone.detailEn}
              </p>
            </div>

            {onJumpToSection && (
              <button
                type="button"
                onClick={() => onJumpToSection(activeMilestone.targetSectionId)}
                className="self-start md:self-center shrink-0 px-6 py-3 text-xs font-semibold text-[#0a1628] bg-[#c6a15b] hover:bg-[#e2c891] transition-colors whitespace-nowrap cursor-pointer"
              >
                {isAr ? 'الانتقال إلى القسم ←' : 'Go to chapter →'}
              </button>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
};
