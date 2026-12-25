import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { INITIAL_SITE_DATA } from '../data/initialData';
import { auth, db, handleFirestoreError, isOwnerSession, OperationType } from './firebase';
import {
  Achievement,
  AmbitionPath,
  EducationStage,
  EnglishLevel,
  GalleryPhoto,
  GuestMessage,
  MediaAsset,
  SiteConfig,
  SiteDataBundle,
  SiteSection,
  SportsEntry,
} from '../types/site';
import { CompressedImageResult, makeSafeId } from './imageUtils';

const mediaCache = new Map<string, string>();

function requireUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل الدخول بحساب المالك أولًا.');
  return uid;
}

export async function fetchMediaAssetDataUrl(assetId: string): Promise<string | null> {
  if (!assetId) return null;
  if (mediaCache.has(assetId)) return mediaCache.get(assetId) || null;
  try {
    const snap = await getDoc(doc(db, 'media_assets', assetId));
    if (!snap.exists()) return null;
    const data = snap.data() as MediaAsset;
    if (typeof data.dataUrl === 'string' && data.dataUrl.startsWith('data:image/')) {
      mediaCache.set(assetId, data.dataUrl);
      return data.dataUrl;
    }
    return null;
  } catch (error) {
    console.warn('Could not load media asset:', assetId, error);
    return null;
  }
}

export function primeMediaCache(assetId: string, dataUrl: string) {
  if (assetId && dataUrl) {
    mediaCache.set(assetId, dataUrl);
  }
}

export async function uploadMediaAsset(
  compressed: CompressedImageResult,
  label: string
): Promise<string> {
  const uid = requireUid();
  const assetId = makeSafeId('img');
  const path = `media_assets/${assetId}`;
  try {
    await setDoc(doc(db, 'media_assets', assetId), {
      id: assetId,
      dataUrl: compressed.dataUrl,
      mimeType: compressed.mimeType,
      width: compressed.width,
      height: compressed.height,
      byteSize: compressed.byteSize,
      label: label.slice(0, 160),
      createdAt: serverTimestamp(),
      uploadedBy: uid,
    });
    mediaCache.set(assetId, compressed.dataUrl);
    return assetId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteMediaAsset(assetId: string): Promise<void> {
  if (!assetId) return;
  const path = `media_assets/${assetId}`;
  try {
    await deleteDoc(doc(db, 'media_assets', assetId));
    mediaCache.delete(assetId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Loads all public site content for visitors, or full content (including hidden sections) for authenticated admin.
 * Falls back smoothly to INITIAL_SITE_DATA when Firestore hasn't been seeded yet.
 */
export async function loadSiteData(includeHidden = false): Promise<{
  bundle: SiteDataBundle;
  isSeeded: boolean;
}> {
  const adminMode = includeHidden && isOwnerSession();
  try {
    const configSnap = await getDoc(doc(db, 'site_config', 'main'));
    if (!configSnap.exists()) {
      return { bundle: INITIAL_SITE_DATA, isSeeded: false };
    }

    const config = {
      ...INITIAL_SITE_DATA.config,
      ...(configSnap.data() as Partial<SiteConfig>),
    };

    const sectionQuery = adminMode
      ? query(collection(db, 'site_sections'), limit(40))
      : query(collection(db, 'site_sections'), where('isVisible', '==', true), limit(40));

    const eduQuery = adminMode
      ? query(collection(db, 'education_stages'), limit(30))
      : query(collection(db, 'education_stages'), where('isPublic', '==', true), limit(30));

    const sportsQuery = adminMode
      ? query(collection(db, 'sports_entries'), limit(30))
      : query(collection(db, 'sports_entries'), where('isPublic', '==', true), limit(30));

    const achQuery = adminMode
      ? query(collection(db, 'achievements'), limit(60))
      : query(collection(db, 'achievements'), where('isPublic', '==', true), limit(60));

    const engQuery = adminMode
      ? query(collection(db, 'english_levels'), limit(30))
      : query(collection(db, 'english_levels'), where('isPublic', '==', true), limit(30));

    const ambQuery = adminMode
      ? query(collection(db, 'ambition_paths'), limit(30))
      : query(collection(db, 'ambition_paths'), where('isPublic', '==', true), limit(30));

    const galQuery = adminMode
      ? query(collection(db, 'gallery_photos'), limit(150))
      : query(collection(db, 'gallery_photos'), where('isPublic', '==', true), limit(150));

    const [
      secSnap,
      eduSnap,
      sportsSnap,
      achSnap,
      engSnap,
      ambSnap,
      galSnap,
    ] = await Promise.all([
      getDocs(sectionQuery),
      getDocs(eduQuery),
      getDocs(sportsQuery),
      getDocs(achQuery),
      getDocs(engQuery),
      getDocs(ambQuery),
      getDocs(galQuery),
    ]);

    const byOrder = <T extends { order: number }>(arr: T[]) =>
      arr.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

    const sections = byOrder(secSnap.docs.map((d) => d.data() as SiteSection));
    const education = byOrder(eduSnap.docs.map((d) => d.data() as EducationStage));
    const sports = byOrder(sportsSnap.docs.map((d) => d.data() as SportsEntry));
    const achievements = byOrder(achSnap.docs.map((d) => d.data() as Achievement));
    const englishLevels = byOrder(engSnap.docs.map((d) => d.data() as EnglishLevel));
    const ambitions = byOrder(ambSnap.docs.map((d) => d.data() as AmbitionPath));
    const gallery = byOrder(galSnap.docs.map((d) => d.data() as GalleryPhoto));

    return {
      isSeeded: true,
      bundle: {
        config,
        sections: sections.length > 0 || adminMode ? sections : INITIAL_SITE_DATA.sections,
        education: education.length > 0 || adminMode ? education : INITIAL_SITE_DATA.education,
        sports: sports.length > 0 || adminMode ? sports : INITIAL_SITE_DATA.sports,
        achievements:
          achievements.length > 0 || adminMode ? achievements : INITIAL_SITE_DATA.achievements,
        englishLevels:
          englishLevels.length > 0 || adminMode ? englishLevels : INITIAL_SITE_DATA.englishLevels,
        ambitions: ambitions.length > 0 || adminMode ? ambitions : INITIAL_SITE_DATA.ambitions,
        gallery: gallery.length > 0 || adminMode ? gallery : INITIAL_SITE_DATA.gallery,
      },
    };
  } catch (error) {
    console.warn('Firestore read fallback to initial data:', error);
    return { bundle: INITIAL_SITE_DATA, isSeeded: false };
  }
}

/**
 * Seeds the authentic biography data into Firestore once (only callable by verified owner admin).
 */
export async function seedInitialSiteData(): Promise<void> {
  const uid = requireUid();
  try {
    const existing = await getDoc(doc(db, 'site_config', 'main'));
    if (existing.exists()) return;

    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.set(doc(db, 'site_config', 'main'), {
      ...INITIAL_SITE_DATA.config,
      updatedAt: now,
      updatedBy: uid,
    });

    INITIAL_SITE_DATA.sections.forEach((s) => {
      batch.set(doc(db, 'site_sections', s.id), { ...s, updatedAt: now, updatedBy: uid });
    });
    INITIAL_SITE_DATA.education.forEach((e) => {
      batch.set(doc(db, 'education_stages', e.id), { ...e, updatedAt: now, updatedBy: uid });
    });
    INITIAL_SITE_DATA.sports.forEach((s) => {
      batch.set(doc(db, 'sports_entries', s.id), { ...s, updatedAt: now, updatedBy: uid });
    });
    INITIAL_SITE_DATA.achievements.forEach((a) => {
      batch.set(doc(db, 'achievements', a.id), { ...a, updatedAt: now, updatedBy: uid });
    });
    INITIAL_SITE_DATA.englishLevels.forEach((l) => {
      batch.set(doc(db, 'english_levels', l.id), { ...l, updatedAt: now, updatedBy: uid });
    });
    INITIAL_SITE_DATA.ambitions.forEach((a) => {
      batch.set(doc(db, 'ambition_paths', a.id), { ...a, updatedAt: now, updatedBy: uid });
    });
    INITIAL_SITE_DATA.gallery.forEach((g) => {
      batch.set(doc(db, 'gallery_photos', g.id), { ...g, updatedAt: now, updatedBy: uid });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_config/main');
  }
}

export async function saveSiteConfig(config: SiteConfig): Promise<void> {
  const uid = requireUid();
  const payload: SiteConfig = {
    ownerNameAr: config.ownerNameAr.slice(0, 120),
    ownerNameEn: (config.ownerNameEn || '').slice(0, 120),
    taglineAr: (config.taglineAr || '').slice(0, 200),
    taglineEn: (config.taglineEn || '').slice(0, 200),
    shortBioAr: (config.shortBioAr || '').slice(0, 600),
    shortBioEn: (config.shortBioEn || '').slice(0, 600),
    ctaLabelAr: (config.ctaLabelAr || '').slice(0, 80),
    ctaLabelEn: (config.ctaLabelEn || '').slice(0, 80),
    heroPhotoAssetId: (config.heroPhotoAssetId || '').slice(0, 128),
    heroPhotoUrl: (config.heroPhotoUrl || '').slice(0, 1500),
    defaultLanguage: config.defaultLanguage === 'en' ? 'en' : 'ar',
    footerCreditAr: (config.footerCreditAr || '').slice(0, 160),
    footerCreditEn: (config.footerCreditEn || '').slice(0, 160),
    navyColor: config.navyColor || '#0a1628',
    navySurfaceColor: config.navySurfaceColor || '#11223d',
    goldColor: config.goldColor || '#c6a15b',
    goldLightColor: config.goldLightColor || '#e2c891',
    canvasColor: config.canvasColor || '#faf9f6',
    bgStyle: config.bgStyle || 'geometric',
    sectionOrder: (config.sectionOrder || []).slice(0, 30),
    birthPlaceAr: (config.birthPlaceAr || '').slice(0, 120),
    birthPlaceEn: (config.birthPlaceEn || '').slice(0, 120),
    birthDateGregorianAr: (config.birthDateGregorianAr || '').slice(0, 80),
    birthDateGregorianEn: (config.birthDateGregorianEn || '').slice(0, 80),
    birthDateHijriAr: (config.birthDateHijriAr || '').slice(0, 80),
    birthDateHijriEn: (config.birthDateHijriEn || '').slice(0, 80),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };
  try {
    await setDoc(doc(db, 'site_config', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_config/main');
  }
}

export async function saveSection(section: SiteSection): Promise<void> {
  const uid = requireUid();
  try {
    await setDoc(doc(db, 'site_sections', section.id), {
      id: section.id,
      type: section.type,
      titleAr: section.titleAr.slice(0, 160),
      titleEn: (section.titleEn || '').slice(0, 160),
      subtitleAr: (section.subtitleAr || '').slice(0, 400),
      subtitleEn: (section.subtitleEn || '').slice(0, 400),
      kickerAr: (section.kickerAr || '').slice(0, 100),
      kickerEn: (section.kickerEn || '').slice(0, 100),
      contentAr: (section.contentAr || '').slice(0, 10000),
      contentEn: (section.contentEn || '').slice(0, 10000),
      highlightQuoteAr: (section.highlightQuoteAr || '').slice(0, 400),
      highlightQuoteEn: (section.highlightQuoteEn || '').slice(0, 400),
      isVisible: Boolean(section.isVisible),
      order: Number(section.order || 0),
      accentStyle: section.accentStyle || 'white',
      bgImageUrl: (section.bgImageUrl || '').slice(0, 1500),
      bgAssetId: (section.bgAssetId || '').slice(0, 128),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `site_sections/${section.id}`);
  }
}

export async function deleteSection(id: string): Promise<void> {
  requireUid();
  try {
    await deleteDoc(doc(db, 'site_sections', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `site_sections/${id}`);
  }
}

export async function saveEducationStage(stage: EducationStage): Promise<void> {
  const uid = requireUid();
  try {
    await setDoc(doc(db, 'education_stages', stage.id), {
      id: stage.id,
      titleAr: stage.titleAr.slice(0, 140),
      titleEn: (stage.titleEn || '').slice(0, 140),
      periodAr: (stage.periodAr || '').slice(0, 120),
      periodEn: (stage.periodEn || '').slice(0, 120),
      schoolAr: (stage.schoolAr || '').slice(0, 240),
      schoolEn: (stage.schoolEn || '').slice(0, 240),
      locationAr: (stage.locationAr || '').slice(0, 160),
      locationEn: (stage.locationEn || '').slice(0, 160),
      summaryAr: (stage.summaryAr || '').slice(0, 2500),
      summaryEn: (stage.summaryEn || '').slice(0, 2500),
      highlightsAr: (stage.highlightsAr || []).filter(Boolean).slice(0, 20),
      highlightsEn: (stage.highlightsEn || []).filter(Boolean).slice(0, 20),
      isCurrent: Boolean(stage.isCurrent),
      isPublic: Boolean(stage.isPublic),
      order: Number(stage.order || 0),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `education_stages/${stage.id}`);
  }
}

export async function deleteEducationStage(id: string): Promise<void> {
  requireUid();
  try {
    await deleteDoc(doc(db, 'education_stages', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `education_stages/${id}`);
  }
}

export async function saveSportsEntry(entry: SportsEntry): Promise<void> {
  const uid = requireUid();
  try {
    await setDoc(doc(db, 'sports_entries', entry.id), {
      id: entry.id,
      sportType: entry.sportType,
      titleAr: entry.titleAr.slice(0, 160),
      titleEn: (entry.titleEn || '').slice(0, 160),
      clubAr: (entry.clubAr || '').slice(0, 200),
      clubEn: (entry.clubEn || '').slice(0, 200),
      roleOrCategoryAr: (entry.roleOrCategoryAr || '').slice(0, 160),
      roleOrCategoryEn: (entry.roleOrCategoryEn || '').slice(0, 160),
      periodAr: (entry.periodAr || '').slice(0, 120),
      periodEn: (entry.periodEn || '').slice(0, 120),
      descriptionAr: (entry.descriptionAr || '').slice(0, 3000),
      descriptionEn: (entry.descriptionEn || '').slice(0, 3000),
      resultAr: (entry.resultAr || '').slice(0, 200),
      resultEn: (entry.resultEn || '').slice(0, 200),
      isAchievement: Boolean(entry.isAchievement),
      isFeatured: Boolean(entry.isFeatured),
      isPublic: Boolean(entry.isPublic),
      order: Number(entry.order || 0),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `sports_entries/${entry.id}`);
  }
}

export async function deleteSportsEntry(id: string): Promise<void> {
  requireUid();
  try {
    await deleteDoc(doc(db, 'sports_entries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `sports_entries/${id}`);
  }
}

export async function saveAchievement(ach: Achievement): Promise<void> {
  const uid = requireUid();
  try {
    await setDoc(doc(db, 'achievements', ach.id), {
      id: ach.id,
      category: ach.category,
      titleAr: ach.titleAr.slice(0, 180),
      titleEn: (ach.titleEn || '').slice(0, 180),
      issuerAr: (ach.issuerAr || '').slice(0, 200),
      issuerEn: (ach.issuerEn || '').slice(0, 200),
      dateLabelAr: (ach.dateLabelAr || '').slice(0, 100),
      dateLabelEn: (ach.dateLabelEn || '').slice(0, 100),
      descriptionAr: (ach.descriptionAr || '').slice(0, 1500),
      descriptionEn: (ach.descriptionEn || '').slice(0, 1500),
      gradeValue: (ach.gradeValue || '').slice(0, 60),
      photoAssetId: (ach.photoAssetId || '').slice(0, 128),
      photoUrl: (ach.photoUrl || '').slice(0, 1500),
      isPublic: Boolean(ach.isPublic),
      isFeatured: Boolean(ach.isFeatured),
      order: Number(ach.order || 0),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `achievements/${ach.id}`);
  }
}

export async function deleteAchievement(id: string): Promise<void> {
  requireUid();
  try {
    await deleteDoc(doc(db, 'achievements', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `achievements/${id}`);
  }
}

export async function saveEnglishLevel(lvl: EnglishLevel): Promise<void> {
  const uid = requireUid();
  try {
    await setDoc(doc(db, 'english_levels', lvl.id), {
      id: lvl.id,
      levelNameAr: lvl.levelNameAr.slice(0, 140),
      levelNameEn: (lvl.levelNameEn || '').slice(0, 140),
      programAr: (lvl.programAr || '').slice(0, 140),
      programEn: (lvl.programEn || '').slice(0, 140),
      status: lvl.status,
      notesAr: (lvl.notesAr || '').slice(0, 800),
      notesEn: (lvl.notesEn || '').slice(0, 800),
      isPublic: Boolean(lvl.isPublic),
      order: Number(lvl.order || 0),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `english_levels/${lvl.id}`);
  }
}

export async function deleteEnglishLevel(id: string): Promise<void> {
  requireUid();
  try {
    await deleteDoc(doc(db, 'english_levels', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `english_levels/${id}`);
  }
}

export async function saveAmbitionPath(pathItem: AmbitionPath): Promise<void> {
  const uid = requireUid();
  try {
    await setDoc(doc(db, 'ambition_paths', pathItem.id), {
      id: pathItem.id,
      titleAr: pathItem.titleAr.slice(0, 140),
      titleEn: (pathItem.titleEn || '').slice(0, 140),
      descriptionAr: (pathItem.descriptionAr || '').slice(0, 1000),
      descriptionEn: (pathItem.descriptionEn || '').slice(0, 1000),
      iconName: pathItem.iconName,
      isPublic: Boolean(pathItem.isPublic),
      order: Number(pathItem.order || 0),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `ambition_paths/${pathItem.id}`);
  }
}

export async function deleteAmbitionPath(id: string): Promise<void> {
  requireUid();
  try {
    await deleteDoc(doc(db, 'ambition_paths', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `ambition_paths/${id}`);
  }
}

export async function saveGalleryPhoto(photo: GalleryPhoto): Promise<void> {
  const uid = requireUid();
  try {
    await setDoc(doc(db, 'gallery_photos', photo.id), {
      id: photo.id,
      category: photo.category,
      titleAr: photo.titleAr.slice(0, 160),
      titleEn: (photo.titleEn || '').slice(0, 160),
      captionAr: (photo.captionAr || '').slice(0, 600),
      captionEn: (photo.captionEn || '').slice(0, 600),
      dateLabelAr: (photo.dateLabelAr || '').slice(0, 80),
      dateLabelEn: (photo.dateLabelEn || '').slice(0, 80),
      imageUrl: (photo.imageUrl || '').slice(0, 1500),
      assetId: (photo.assetId || '').slice(0, 128),
      isPublic: Boolean(photo.isPublic),
      order: Number(photo.order || 0),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `gallery_photos/${photo.id}`);
  }
}

export async function deleteGalleryPhoto(photo: GalleryPhoto): Promise<void> {
  requireUid();
  try {
    await deleteDoc(doc(db, 'gallery_photos', photo.id));
    if (photo.assetId) {
      await deleteMediaAsset(photo.assetId).catch(() => undefined);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `gallery_photos/${photo.id}`);
  }
}

export async function getPinConfig(): Promise<{
  pinHash: string;
  pinSalt: string;
  iterations: number;
  algorithm: string;
} | null> {
  requireUid();
  try {
    const snap = await getDoc(doc(db, 'private_admin', 'pin_config'));
    if (!snap.exists()) return null;
    return snap.data() as {
      pinHash: string;
      pinSalt: string;
      iterations: number;
      algorithm: string;
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'private_admin/pin_config');
  }
}

export async function savePinConfig(payload: {
  pinHash: string;
  pinSalt: string;
  iterations: number;
}): Promise<void> {
  const uid = requireUid();
  try {
    await setDoc(doc(db, 'private_admin', 'pin_config'), {
      pinHash: payload.pinHash,
      pinSalt: payload.pinSalt,
      iterations: payload.iterations,
      algorithm: 'PBKDF2-SHA256',
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'private_admin/pin_config');
  }
}

// ---- Guest Messages (public submit, private until owner approves) ----

export async function submitGuestMessage(input: {
  senderName: string;
  relationship?: string;
  message: string;
}): Promise<string> {
  const senderName = input.senderName.trim().slice(0, 80);
  const relationship = (input.relationship || '').trim().slice(0, 60);
  const message = input.message.trim().slice(0, 800);
  if (senderName.length < 1) throw new Error('يُرجى كتابة اسمك.');
  if (message.length < 3) throw new Error('يُرجى كتابة رسالة واضحة لا تقل عن 3 أحرف.');

  const msgId = makeSafeId('msg');
  const path = `guest_messages/${msgId}`;
  try {
    await setDoc(doc(db, 'guest_messages', msgId), {
      id: msgId,
      senderName,
      relationship,
      message,
      isApproved: false,
      isRead: false,
      createdAt: serverTimestamp(),
    });
    return msgId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function getCreatedAtMs(val: unknown): number {
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  if (val instanceof Date) return val.getTime();
  return 0;
}

export async function loadApprovedGuestMessages(): Promise<GuestMessage[]> {
  try {
    const q = query(
      collection(db, 'guest_messages'),
      where('isApproved', '==', true),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as GuestMessage)
      .sort((a, b) => getCreatedAtMs(b.createdAt) - getCreatedAtMs(a.createdAt));
  } catch (error) {
    console.warn('Could not load approved messages:', error);
    return [];
  }
}

export async function loadAllGuestMessages(): Promise<GuestMessage[]> {
  requireUid();
  try {
    const q = query(collection(db, 'guest_messages'), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as GuestMessage)
      .sort((a, b) => getCreatedAtMs(b.createdAt) - getCreatedAtMs(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'guest_messages');
  }
}

export async function updateGuestMessageStatus(
  id: string,
  status: { isApproved: boolean; isRead: boolean }
): Promise<void> {
  requireUid();
  const path = `guest_messages/${id}`;
  try {
    await updateDoc(doc(db, 'guest_messages', id), {
      isApproved: Boolean(status.isApproved),
      isRead: Boolean(status.isRead),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteGuestMessage(id: string): Promise<void> {
  requireUid();
  const path = `guest_messages/${id}`;
  try {
    await deleteDoc(doc(db, 'guest_messages', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Real Visitor Counter (strictly excluding owner device) ----

const OWNER_DEVICE_KEY = 'amh_is_owner_device';
const VISITOR_COUNTED_KEY = 'amh_visitor_counted_v1';

export function markThisDeviceAsOwner(): void {
  try {
    localStorage.setItem(OWNER_DEVICE_KEY, '1');
  } catch {
    // Ignore storage errors
  }
}

export function isThisDeviceOwner(): boolean {
  try {
    return localStorage.getItem(OWNER_DEVICE_KEY) === '1';
  } catch {
    return false;
  }
}

export async function fetchVisitorCount(): Promise<number> {
  try {
    const snap = await getDoc(doc(db, 'site_stats', 'visitors'));
    if (!snap.exists()) return 0;
    const raw = (snap.data() as { count?: unknown }).count;
    return typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 ? Math.floor(raw) : 0;
  } catch {
    return 0;
  }
}

export async function recordRealVisitAndGetCount(): Promise<number> {
  // Never count the owner (signed-in owner session or remembered owner device)
  if (isOwnerSession()) {
    markThisDeviceAsOwner();
    return fetchVisitorCount();
  }
  if (isThisDeviceOwner()) {
    return fetchVisitorCount();
  }

  let alreadyCounted = false;
  try {
    alreadyCounted = localStorage.getItem(VISITOR_COUNTED_KEY) === '1';
  } catch {
    alreadyCounted = false;
  }

  if (alreadyCounted) {
    return fetchVisitorCount();
  }

  const ref = doc(db, 'site_stats', 'visitors');
  try {
    const nextCount = await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        tx.set(ref, { count: 1, updatedAt: serverTimestamp() });
        return 1;
      }
      const current = (snap.data() as { count?: unknown }).count;
      const base =
        typeof current === 'number' && Number.isFinite(current) && current >= 0
          ? Math.floor(current)
          : 0;
      const updated = base + 1;
      tx.update(ref, { count: updated, updatedAt: serverTimestamp() });
      return updated;
    });
    try {
      localStorage.setItem(VISITOR_COUNTED_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    return nextCount;
  } catch {
    return fetchVisitorCount();
  }
}

export async function resetVisitorCount(): Promise<void> {
  requireUid();
  try {
    await deleteDoc(doc(db, 'site_stats', 'visitors'));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'site_stats/visitors');
  }
}


