import React from 'react';
import { Lock } from 'lucide-react';
import { Language, SiteConfig } from '../types/site';

interface FooterProps {
  config: SiteConfig;
  lang: Language;
  onUnlockRequest: () => void;
}

export const Footer: React.FC<FooterProps> = ({ config, lang, onUnlockRequest }) => {
  const credit =
    lang === 'ar'
      ? config.footerCreditAr || 'عمل الطالب عبدالرحمن مشعل حربي'
      : config.footerCreditEn || config.footerCreditAr;

  return (
    <footer className="bg-[#07101e] text-white border-t border-[#c6a15b]/20 py-10 px-6">
      <div className="max-w-6xl mx-auto flex flex-col items-center justify-center text-center gap-3">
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
