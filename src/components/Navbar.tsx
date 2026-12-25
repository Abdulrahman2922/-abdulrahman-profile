import React, { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Language, SiteConfig, SiteSection } from '../types/site';

interface NavbarProps {
  config: SiteConfig;
  sections: SiteSection[];
  lang: Language;
  onToggleLang: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ config, sections, lang, onToggleLang }) => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navOrder = ['childhood', 'education', 'sports', 'ambitions', 'gallery'];
  const navLinks = navOrder
    .map((id) => sections.find((s) => s.id === id && s.isVisible))
    .filter((s): s is SiteSection => Boolean(s))
    .slice(0, 5)
    .map((sec) => ({
      id: sec.id,
      label:
        lang === 'ar'
          ? sec.id === 'childhood'
            ? 'الطفولة'
            : sec.id === 'education'
              ? 'التعليم'
              : sec.id === 'sports'
                ? 'الرياضة'
                : sec.id === 'ambitions'
                  ? 'الطموحات'
                  : 'المعرض'
          : sec.id === 'childhood'
            ? 'Childhood'
            : sec.id === 'education'
              ? 'Education'
              : sec.id === 'sports'
                ? 'Sports'
                : sec.id === 'ambitions'
                  ? 'Ambitions'
                  : 'Gallery',
    }));

  const brandName = lang === 'ar' ? config.ownerNameAr : config.ownerNameEn || config.ownerNameAr;

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-colors duration-300 ${
        scrolled
          ? 'bg-[#0a1628]/95 backdrop-blur-md border-b border-[#c6a15b]/20'
          : 'bg-[#0a1628]/70 backdrop-blur-sm border-b border-white/5'
      }`}
    >
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="#top"
          className="font-display text-lg md:text-xl text-white hover:text-[#e2c891] transition-colors whitespace-nowrap shrink-0"
        >
          {brandName}
        </a>

        {/* Zone 2: 5 clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm text-white/80">
          {navLinks.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              className="nav-link hover:text-[#e2c891] transition-colors whitespace-nowrap shrink-0 py-1"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single primary control (language toggle) + mobile menu trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleLang}
            className="px-3.5 py-1.5 text-xs font-medium text-[#0a1628] bg-[#c6a15b] hover:bg-[#e2c891] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {lang === 'ar' ? 'EN' : 'العربية'}
          </button>

          <button
            type="button"
            aria-label={lang === 'ar' ? 'القائمة' : 'Menu'}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden w-10 h-10 flex items-center justify-center text-white/90 hover:text-[#e2c891] cursor-pointer"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div className="md:hidden bg-[#0a1628] border-t border-[#c6a15b]/20 px-6 py-4">
          <nav className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={() => setMenuOpen(false)}
                className="py-3 text-sm text-white/85 hover:text-[#e2c891] border-b border-white/5 last:border-b-0"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
};
