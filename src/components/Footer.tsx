import React from 'react';
import { Eye, Lock } from 'lucide-react';
import { Language, SiteConfig } from '../types/site';

interface FooterProps {
  config: SiteConfig;
  lang: Language;
  visitorCount: number | null;
  onUnlockRequest: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  config,
  lang,
  visitorCount,
  onUnlockRequest,
}) => {
  const credit =
    lang === 'ar'
      ? config.footerCreditAr || 'عمل الطالب عبدالرحمن مشعل حربي'
      : config.footerCreditEn || config.footerCreditAr;

  return (
    <footer className="bg-[#07101e] text-white border-t border-[#c6a15b]/20 py-10 px-6">
      <div className="max-w-6xl mx-auto flex flex-col items-center justify-center text-center gap-3">
        {visitorCount !== null && (
          <p className="inline-flex items-center gap-2 text-xs text-[#e2c891]/85 tabular-nums mb-1">
            <Eye size={13} strokeWidth={1.6} />
            <span>
              {lang === 'ar'
                ? `عدد الزوار: ${visitorCount.toLocaleString('en-US')}`
                : `Visitors: ${visitorCount.toLocaleString('en-US')}`}
            </span>
          </p>
        )}
        <p className="text-sm text-white/75">{credit}</p>
        <button
          type="button"
          onClick={onUnlockRequest}
          aria-label={lang === 'ar' ? 'رمز الوصول' : 'Access'}
          className="mt-1 p-2 text-[#c6a15b]/45 hover:text-[#e2c891] transition-colors cursor-pointer"
        >
          <Lock size={14} strokeWidth={1.6} />
        </button>
      </div>
    </footer>
  );
};
