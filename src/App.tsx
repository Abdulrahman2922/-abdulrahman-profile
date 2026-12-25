/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { INITIAL_SITE_DATA } from './data/initialData';
import { auth, testConnection } from './lib/firebase';
import {
  loadSiteData,
  markThisDeviceAsOwner,
  recordRealVisitAndGetCount,
} from './lib/siteRepository';
import { GalleryCategory, GalleryPhoto, Language, SiteDataBundle } from './types/site';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { TimelineSection } from './components/TimelineSection';
import { BiographySection } from './components/BiographySections';
import { NewsSection } from './components/NewsSection';
import { GallerySection } from './components/GallerySection';
import { GuestMessagesSection } from './components/GuestMessagesSection';
import { ShareCardModal } from './components/ShareCardModal';
import { Footer } from './components/Footer';
import { LightboxModal } from './components/LightboxModal';
import { AdminAuthModal } from './components/AdminAuthModal';
import { AdminPanel } from './components/AdminPanel';

function PersonalBiographyApp() {
  const [data, setData] = useState<SiteDataBundle>(INITIAL_SITE_DATA);
  const [isSeeded, setIsSeeded] = useState(false);
  const [lang, setLang] = useState<Language>('ar');
  const [galleryCategory, setGalleryCategory] = useState<GalleryCategory | 'all'>('all');

  // Lightbox state
  const [lightboxList, setLightboxList] = useState<GalleryPhoto[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number>(-1);

  // Share QR modal state
  const [showShareModal, setShowShareModal] = useState(false);

  // Real visitor count (excludes owner)
  const [visitorCount, setVisitorCount] = useState<number | null>(null);
  const visitRecordedRef = useRef(false);

  // Hidden owner access state (never exposed in navigation or public UI)
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [envSessionToken, setEnvSessionToken] = useState<string | null>(null);
  const showAdminPanelRef = useRef(false);
  showAdminPanelRef.current = showAdminPanel;

  const refreshData = useCallback(async (includeHidden = false) => {
    const result = await loadSiteData(includeHidden);
    setData(result.bundle);
    setIsSeeded(result.isSeeded);
  }, []);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, () => {
      // Reload data with appropriate visibility whenever auth state settles
      refreshData(showAdminPanelRef.current);
      // Record real visit once after auth status is known (excludes owner automatically)
      if (!visitRecordedRef.current) {
        visitRecordedRef.current = true;
        recordRealVisitAndGetCount().then((count) => setVisitorCount(count));
      }
    });
    return () => unsub();
  }, [refreshData]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  // Hidden keyboard shortcut (Ctrl+Shift+L / Cmd+Shift+L) opens the PIN verification modal
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'l') {
        event.preventDefault();
        if (!showAdminPanelRef.current) {
          setShowAuthModal(true);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (data.config.navyColor) root.style.setProperty('--site-navy', data.config.navyColor);
    if (data.config.navySurfaceColor) {
      root.style.setProperty('--site-navy-surface', data.config.navySurfaceColor);
    }
    if (data.config.goldColor) root.style.setProperty('--site-gold', data.config.goldColor);
    if (data.config.goldLightColor) {
      root.style.setProperty('--site-gold-light', data.config.goldLightColor);
    }
    if (data.config.canvasColor) root.style.setProperty('--site-canvas', data.config.canvasColor);
  }, [data.config]);

  const handleOpenGalleryCategory = (cat: GalleryCategory) => {
    setGalleryCategory(cat);
    const el = document.getElementById('gallery');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleOpenPhoto = (photo: GalleryPhoto, list: GalleryPhoto[]) => {
    const idx = list.findIndex((p) => p.id === photo.id);
    if (idx >= 0) {
      setLightboxList(list);
      setLightboxIndex(idx);
    }
  };

  const visibleSections = [...data.sections]
    .filter((s) => s.isVisible)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  return (
    <div className="min-h-screen flex flex-col bg-[#faf9f6] text-[#0f1b2d]">
      <Navbar
        config={data.config}
        sections={visibleSections}
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
      />

      <main className="flex-1">
        <HeroSection
          config={data.config}
          lang={lang}
          onOpenShare={() => setShowShareModal(true)}
        />

        {visibleSections.map((section) => {
          if (section.type === 'timeline') {
            return (
              <TimelineSection
                key={section.id}
                section={section}
                lang={lang}
                onJumpToSection={(targetId) => {
                  const el = document.getElementById(targetId);
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
              />
            );
          }

          if (section.type === 'news') {
            return (
              <NewsSection
                key={section.id}
                section={section}
                achievements={data.achievements}
                sports={data.sports}
                lang={lang}
              />
            );
          }

          if (section.type === 'gallery') {
            return (
              <GallerySection
                key={section.id}
                section={section}
                photos={data.gallery}
                selectedCategory={galleryCategory}
                lang={lang}
                onSelectCategory={setGalleryCategory}
                onOpenPhoto={handleOpenPhoto}
              />
            );
          }

          if (section.type === 'messages') {
            return (
              <GuestMessagesSection
                key={section.id}
                section={section}
                lang={lang}
              />
            );
          }

          return (
            <BiographySection
              key={section.id}
              section={section}
              config={data.config}
              education={data.education}
              sports={data.sports}
              achievements={data.achievements}
              englishLevels={data.englishLevels}
              ambitions={data.ambitions}
              gallery={data.gallery}
              lang={lang}
              onOpenGalleryCategory={handleOpenGalleryCategory}
              onOpenPhoto={handleOpenPhoto}
            />
          );
        })}

        {/* Ensure "Write Me a Message" appears at the very end even on previously seeded databases */}
        {!data.sections.some((s) => s.type === 'messages') && (() => {
          const fallbackMsgSection = INITIAL_SITE_DATA.sections.find((s) => s.type === 'messages');
          return fallbackMsgSection ? (
            <GuestMessagesSection section={fallbackMsgSection} lang={lang} />
          ) : null;
        })()}
      </main>

      <Footer
        config={data.config}
        lang={lang}
        visitorCount={visitorCount}
        onUnlockRequest={() => setShowAuthModal(true)}
      />

      {showShareModal && (
        <ShareCardModal
          config={data.config}
          lang={lang}
          onClose={() => setShowShareModal(false)}
        />
      )}

      {lightboxIndex >= 0 && lightboxList.length > 0 && (
        <LightboxModal
          photos={lightboxList}
          currentIndex={lightboxIndex}
          lang={lang}
          onClose={() => setLightboxIndex(-1)}
          onSelectIndex={setLightboxIndex}
        />
      )}

      {showAuthModal && (
        <AdminAuthModal
          onClose={() => setShowAuthModal(false)}
          onAuthenticated={async (token) => {
            markThisDeviceAsOwner();
            setEnvSessionToken(token);
            setShowAuthModal(false);
            await refreshData(true);
            setShowAdminPanel(true);
          }}
        />
      )}

      {showAdminPanel && (
        <AdminPanel
          data={data}
          isSeeded={isSeeded}
          envSessionToken={envSessionToken}
          visitorCount={visitorCount}
          onVisitorCountChange={setVisitorCount}
          onRefresh={() => refreshData(true)}
          onClose={async () => {
            setShowAdminPanel(false);
            await refreshData(false);
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PersonalBiographyApp />
    </ErrorBoundary>
  );
}
