import React, { useState } from 'react';
import { signInWithPopup, signOut } from 'firebase/auth';
import {
  ArrowDown,
  ArrowUp,
  Award,
  BookOpen,
  Check,
  Compass,
  Eye,
  EyeOff,
  Globe,
  Images,
  KeyRound,
  LayoutList,
  LogOut,
  MessageSquare,
  Palette,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Trophy,
  Upload,
  User,
  X,
} from 'lucide-react';
import { auth, googleProvider, isOwnerSession } from '../lib/firebase';
import { compressImageFile, formatSafeHttpsUrl, makeSafeId } from '../lib/imageUtils';
import {
  generateSaltHex,
  hashPinPbkdf2,
  PIN_PBKDF2_ITERATIONS,
} from '../lib/pinCrypto';
import {
  deleteAchievement,
  deleteAmbitionPath,
  deleteEducationStage,
  deleteEnglishLevel,
  deleteGalleryPhoto,
  deleteGuestMessage,
  deleteMediaAsset,
  deleteSection,
  deleteSportsEntry,
  fetchVisitorCount,
  loadAllGuestMessages,
  resetVisitorCount,
  saveAchievement,
  saveAmbitionPath,
  saveEducationStage,
  saveEnglishLevel,
  saveGalleryPhoto,
  savePinConfig,
  saveSection,
  saveSiteConfig,
  saveSportsEntry,
  seedInitialSiteData,
  updateGuestMessageStatus,
  uploadMediaAsset,
} from '../lib/siteRepository';
import {
  Achievement,
  AchievementCategory,
  AmbitionIcon,
  AmbitionPath,
  EducationStage,
  EnglishLevel,
  EnglishStatus,
  GALLERY_CATEGORIES,
  GalleryCategory,
  GalleryPhoto,
  GuestMessage,
  SiteConfig,
  SiteDataBundle,
  SiteSection,
  SportsEntry,
  SportType,
} from '../types/site';
import { SmartImage } from './SmartImage';

interface AdminPanelProps {
  data: SiteDataBundle;
  isSeeded: boolean;
  envSessionToken: string | null;
  visitorCount: number | null;
  onVisitorCountChange: (count: number) => void;
  onRefresh: () => Promise<void>;
  onClose: () => void;
}

type AdminTab =
  | 'identity'
  | 'sections'
  | 'education'
  | 'sports'
  | 'achievements'
  | 'english'
  | 'ambitions'
  | 'gallery'
  | 'messages'
  | 'theme'
  | 'security';

const inputCls =
  'w-full px-3.5 py-2.5 text-sm bg-[#0a1628] border border-white/15 text-white placeholder-white/35 focus:border-[#c6a15b] focus:outline-none';
const labelCls = 'block text-xs text-[#e2c891] mb-1.5';
const btnPrimary =
  'inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#c6a15b] text-[#0a1628] hover:bg-[#e2c891] transition-colors disabled:opacity-50 cursor-pointer';
const btnGhost =
  'inline-flex items-center gap-1.5 px-3 py-2 text-xs text-white/80 bg-white/5 border border-white/10 hover:border-[#c6a15b]/50 hover:text-white transition-colors cursor-pointer';

export const AdminPanel: React.FC<AdminPanelProps> = ({
  data,
  isSeeded,
  envSessionToken,
  visitorCount,
  onVisitorCountChange,
  onRefresh,
  onClose,
}) => {
  const [tab, setTab] = useState<AdminTab>('identity');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  // Local editable drafts
  const [configDraft, setConfigDraft] = useState<SiteConfig>(data.config);
  const [editingSection, setEditingSection] = useState<SiteSection | null>(null);
  const [editingEdu, setEditingEdu] = useState<EducationStage | null>(null);
  const [eduHighlightsTextAr, setEduHighlightsTextAr] = useState('');
  const [eduHighlightsTextEn, setEduHighlightsTextEn] = useState('');
  const [editingSport, setEditingSport] = useState<SportsEntry | null>(null);
  const [editingAch, setEditingAch] = useState<Achievement | null>(null);
  const [editingEng, setEditingEng] = useState<EnglishLevel | null>(null);
  const [editingAmb, setEditingAmb] = useState<AmbitionPath | null>(null);

  // Gallery upload form
  const [newPhotoCat, setNewPhotoCat] = useState<GalleryCategory>('personal');
  const [newPhotoTitleAr, setNewPhotoTitleAr] = useState('');
  const [newPhotoTitleEn, setNewPhotoTitleEn] = useState('');
  const [newPhotoCaptionAr, setNewPhotoCaptionAr] = useState('');
  const [newPhotoDateAr, setNewPhotoDateAr] = useState('');
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Security PIN change
  const [newPin, setNewPin] = useState('');
  const [confirmNewPin, setConfirmNewPin] = useState('');

  // Guest messages inbox
  const [inboxMessages, setInboxMessages] = useState<GuestMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [cloudLinked, setCloudLinked] = useState<boolean>(() => isOwnerSession());

  const handleLinkCloudSync = async () => {
    setSaving(true);
    try {
      await signInWithPopup(auth, googleProvider);
      const linked = isOwnerSession();
      setCloudLinked(linked);
      if (linked) {
        await onRefresh();
        const list = await loadAllGuestMessages();
        setInboxMessages(list);
        notify('تم ربط المزامنة السحابية بنجاح.');
      } else {
        fail(new Error('الحساب المختار غير مخوّل لمزامنة الموقع السحابية.'));
      }
    } catch {
      fail(new Error('لم يكتمل ربط المزامنة السحابية.'));
    } finally {
      setSaving(false);
    }
  };

  const fetchInbox = React.useCallback(async () => {
    if (!isOwnerSession()) {
      setCloudLinked(false);
      return;
    }
    setCloudLinked(true);
    setLoadingMessages(true);
    try {
      const list = await loadAllGuestMessages();
      setInboxMessages(list);
    } catch {
      // Quietly ignore if auth token still settling
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  React.useEffect(() => {
    fetchInbox();
  }, [fetchInbox]);

  const unreadCount = inboxMessages.filter((m) => !m.isRead).length;

  const notify = (msg: string) => {
    setErrorMsg('');
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 3500);
  };

  const fail = (err: unknown) => {
    setStatusMsg('');
    setErrorMsg(err instanceof Error ? err.message : 'حدث خطأ أثناء الحفظ.');
  };

  const ensureSeeded = async () => {
    if (!isSeeded) {
      await seedInitialSiteData();
    }
  };

  const handleSaveConfig = async () => {
    setSaving(true);
    try {
      await ensureSeeded();
      await saveSiteConfig(configDraft);
      await onRefresh();
      notify('تم حفظ البيانات الشخصية والإعدادات بنجاح.');
    } catch (err) {
      fail(err);
    } finally {
      setSaving(false);
    }
  };

  const handleHeroPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      await ensureSeeded();
      const compressed = await compressImageFile(file, 1080);
      const oldAssetId = configDraft.heroPhotoAssetId;
      const assetId = await uploadMediaAsset(compressed, 'hero-portrait');
      const next = { ...configDraft, heroPhotoAssetId: assetId, heroPhotoUrl: '' };
      setConfigDraft(next);
      await saveSiteConfig(next);
      if (oldAssetId) {
        await deleteMediaAsset(oldAssetId).catch(() => undefined);
      }
      await onRefresh();
      notify('تم رفع الصورة الشخصية وتحديث الصفحة الرئيسية.');
    } catch (err) {
      fail(err);
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleRemoveHeroPhoto = async () => {
    setSaving(true);
    try {
      const oldAssetId = configDraft.heroPhotoAssetId;
      const next = { ...configDraft, heroPhotoAssetId: '', heroPhotoUrl: '' };
      setConfigDraft(next);
      await saveSiteConfig(next);
      if (oldAssetId) await deleteMediaAsset(oldAssetId).catch(() => undefined);
      await onRefresh();
      notify('تمت إزالة الصورة الشخصية.');
    } catch (err) {
      fail(err);
    } finally {
      setSaving(false);
    }
  };

  // Sections helpers
  const handleSaveSection = async (sec: SiteSection) => {
    setSaving(true);
    try {
      await ensureSeeded();
      await saveSection(sec);
      await onRefresh();
      setEditingSection(null);
      notify('تم حفظ القسم بنجاح.');
    } catch (err) {
      fail(err);
    } finally {
      setSaving(false);
    }
  };

  const handleMoveSection = async (index: number, delta: number) => {
    const sorted = [...data.sections].sort((a, b) => a.order - b.order);
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;
    setSaving(true);
    try {
      await ensureSeeded();
      const swapped = [...sorted];
      const [moved] = swapped.splice(index, 1);
      swapped.splice(targetIdx, 0, moved);
      await Promise.all(swapped.map((s, idx) => saveSection({ ...s, order: idx + 1 })));
      await saveSiteConfig({
        ...configDraft,
        sectionOrder: swapped.map((s) => s.id),
      });
      await onRefresh();
      notify('تم تحديث ترتيب الأقسام.');
    } catch (err) {
      fail(err);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSectionVisibility = async (sec: SiteSection) => {
    setSaving(true);
    try {
      await ensureSeeded();
      await saveSection({ ...sec, isVisible: !sec.isVisible });
      await onRefresh();
      notify(sec.isVisible ? 'تم إخفاء القسم عن الزوار.' : 'تم إظهار القسم للزوار.');
    } catch (err) {
      fail(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSection = async (id: string) => {
    setSaving(true);
    try {
      await ensureSeeded();
      await deleteSection(id);
      await onRefresh();
      notify('تم حذف القسم.');
    } catch (err) {
      fail(err);
    } finally {
      setSaving(false);
    }
  };

  // Gallery upload handler
  const handleGalleryUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      await ensureSeeded();
      const compressed = await compressImageFile(file, 1280);
      const assetId = await uploadMediaAsset(
        compressed,
        newPhotoTitleAr || file.name
      );
      const catMeta = GALLERY_CATEGORIES.find((c) => c.id === newPhotoCat);
      const photo: GalleryPhoto = {
        id: makeSafeId('photo'),
        category: newPhotoCat,
        titleAr: newPhotoTitleAr.trim() || catMeta?.labelAr || 'صورة من الأرشيف',
        titleEn: newPhotoTitleEn.trim() || catMeta?.labelEn || '',
        captionAr: newPhotoCaptionAr.trim(),
        captionEn: '',
        dateLabelAr: newPhotoDateAr.trim(),
        dateLabelEn: '',
        imageUrl: '',
        assetId,
        isPublic: true,
        order: data.gallery.length + 1,
      };
      await saveGalleryPhoto(photo);
      setNewPhotoTitleAr('');
      setNewPhotoTitleEn('');
      setNewPhotoCaptionAr('');
      setNewPhotoDateAr('');
      await onRefresh();
      notify('تم رفع الصورة وحفظها في المعرض.');
    } catch (err) {
      fail(err);
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleGalleryAddByUrl = async () => {
    const safeUrl = formatSafeHttpsUrl(newPhotoUrl);
    if (!safeUrl) {
      fail(new Error('يُرجى إدخال رابط صورة آمن يبدأ بـ https://'));
      return;
    }
    setSaving(true);
    try {
      await ensureSeeded();
      const catMeta = GALLERY_CATEGORIES.find((c) => c.id === newPhotoCat);
      await saveGalleryPhoto({
        id: makeSafeId('photo'),
        category: newPhotoCat,
        titleAr: newPhotoTitleAr.trim() || catMeta?.labelAr || 'صورة من الأرشيف',
        titleEn: newPhotoTitleEn.trim(),
        captionAr: newPhotoCaptionAr.trim(),
        captionEn: '',
        dateLabelAr: newPhotoDateAr.trim(),
        dateLabelEn: '',
        imageUrl: safeUrl,
        assetId: '',
        isPublic: true,
        order: data.gallery.length + 1,
      });
      setNewPhotoUrl('');
      setNewPhotoTitleAr('');
      setNewPhotoTitleEn('');
      setNewPhotoCaptionAr('');
      setNewPhotoDateAr('');
      await onRefresh();
      notify('تمت إضافة الصورة بالرابط.');
    } catch (err) {
      fail(err);
    } finally {
      setSaving(false);
    }
  };

  const handleMoveGalleryPhoto = async (index: number, delta: number) => {
    const sorted = [...data.gallery].sort((a, b) => a.order - b.order);
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;
    setSaving(true);
    try {
      const [moved] = sorted.splice(index, 1);
      sorted.splice(targetIdx, 0, moved);
      await Promise.all(sorted.map((p, idx) => saveGalleryPhoto({ ...p, order: idx + 1 })));
      await onRefresh();
      notify('تم تغيير ترتيب الصور.');
    } catch (err) {
      fail(err);
    } finally {
      setSaving(false);
    }
  };

  const handleSeedNow = async () => {
    setSaving(true);
    try {
      await seedInitialSiteData();
      await onRefresh();
      notify('تم تفعيل قاعدة البيانات وحفظ جميع البيانات الأساسية بنجاح.');
    } catch (err) {
      fail(err);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(newPin)) {
      fail(new Error('يجب أن يتكون الرمز الجديد من 4 أرقام.'));
      return;
    }
    if (newPin !== confirmNewPin) {
      fail(new Error('الرمزان غير متطابقين.'));
      return;
    }
    setSaving(true);
    try {
      if (envSessionToken) {
        const res = await fetch('/api/admin/pin-change', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${envSessionToken}`,
          },
          body: JSON.stringify({ newPin }),
        });
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        if (!res.ok) {
          if (body.error === 'env_pin_active') {
            fail(new Error('الرمز مضبوط من إعدادات الخادم (ADMIN_PIN) ويمكن تغييره من هناك.'));
            return;
          }
          fail(new Error('تعذّر تحديث الرمز السري.'));
          return;
        }
      }
      if (isOwnerSession()) {
        const pinSalt = generateSaltHex(16);
        const pinHash = await hashPinPbkdf2(newPin, pinSalt, PIN_PBKDF2_ITERATIONS);
        await savePinConfig({ pinHash, pinSalt, iterations: PIN_PBKDF2_ITERATIONS });
      }
      setNewPin('');
      setConfirmNewPin('');
      notify('تم تحديث الرمز السري بنجاح.');
    } catch (err) {
      fail(err);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    if (envSessionToken) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${envSessionToken}` },
      }).catch(() => undefined);
    }
    await signOut(auth).catch(() => undefined);
    onClose();
  };

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'messages', label: 'الرسائل الواردة', icon: <MessageSquare size={16} />, badge: unreadCount },
    { id: 'identity', label: 'الهوية والرئيسية', icon: <User size={16} /> },
    { id: 'sections', label: 'الأقسام والنصوص', icon: <LayoutList size={16} /> },
    { id: 'education', label: 'المراحل الدراسية', icon: <BookOpen size={16} /> },
    { id: 'sports', label: 'الرياضة والبطولات', icon: <Trophy size={16} /> },
    { id: 'achievements', label: 'الشهادات والدرجات', icon: <Award size={16} /> },
    { id: 'english', label: 'اللغة الإنجليزية', icon: <Globe size={16} /> },
    { id: 'ambitions', label: 'الطموحات', icon: <Compass size={16} /> },
    { id: 'gallery', label: 'معرض الصور', icon: <Images size={16} /> },
    { id: 'theme', label: 'الألوان والمظهر', icon: <Palette size={16} /> },
    { id: 'security', label: 'الأمان', icon: <KeyRound size={16} /> },
  ];

  const sortedSections = [...data.sections].sort((a, b) => a.order - b.order);
  const sortedGallery = [...data.gallery].sort((a, b) => a.order - b.order);

  return (
    <div dir="rtl" className="fixed inset-0 z-50 bg-[#060e1a] text-white flex flex-col">
      {/* Top Admin Header */}
      <header className="h-16 px-6 bg-[#0a1628] border-b border-[#c6a15b]/25 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display text-lg text-[#e2c891] whitespace-nowrap">
            إدارة الموقع الشخصي
          </span>
          {!cloudLinked && (
            <button
              type="button"
              onClick={handleLinkCloudSync}
              disabled={saving}
              className="px-3 py-1 text-xs bg-[#162945] border border-[#c6a15b]/45 text-[#e2c891] hover:border-[#e2c891] whitespace-nowrap cursor-pointer"
            >
              ربط المزامنة السحابية
            </button>
          )}
          {cloudLinked && !isSeeded && (
            <button
              type="button"
              onClick={handleSeedNow}
              disabled={saving}
              className="px-3 py-1 text-xs bg-[#c6a15b] text-[#0a1628] font-medium hover:bg-[#e2c891] whitespace-nowrap cursor-pointer"
            >
              تفعيل الحفظ السحابي
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={handleLogout} className={btnGhost}>
            <LogOut size={15} />
            <span className="hidden sm:inline">تسجيل الخروج</span>
          </button>
          <button type="button" onClick={onClose} className={btnPrimary}>
            <X size={15} />
            <span>العودة للموقع</span>
          </button>
        </div>
      </header>

      {/* Body Layout */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Sidebar Navigation */}
        <aside className="md:w-60 bg-[#0a1628] border-b md:border-b-0 md:border-e border-white/10 overflow-x-auto md:overflow-y-auto shrink-0">
          <nav className="flex md:flex-col p-2 gap-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-medium whitespace-nowrap text-start transition-colors cursor-pointer ${
                  tab === t.id
                    ? 'bg-[#c6a15b] text-[#0a1628]'
                    : 'text-white/75 hover:bg-white/5 hover:text-white'
                }`}
              >
                {t.icon}
                <span className="flex-1">{t.label}</span>
                {typeof t.badge === 'number' && t.badge > 0 && (
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                      tab === t.id
                        ? 'bg-[#0a1628] text-[#e2c891]'
                        : 'bg-[#c6a15b] text-[#0a1628]'
                    }`}
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-[#0c1a2f]">
          <div className="max-w-4xl mx-auto">
            {statusMsg && (
              <div className="mb-5 p-3 text-xs text-[#e2c891] bg-[#162945] border border-[#c6a15b]/40">
                {statusMsg}
              </div>
            )}
            {errorMsg && (
              <div className="mb-5 p-3 text-xs text-[#ffd2d2] bg-red-950/60 border border-red-400/35">
                {errorMsg}
              </div>
            )}

            {/* ---- TAB: INCOMING MESSAGES ---- */}
            {tab === 'messages' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl text-white">الرسائل الواردة من الزوار</h2>
                    <p className="text-xs text-white/60 mt-1">
                      تصل هنا جميع الرسائل المرسلة عبر نموذج «اكتب لي رسالة»، ولا تظهر للزوار إلا بعد موافقتك.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={fetchInbox}
                    disabled={loadingMessages}
                    className={btnGhost}
                  >
                    <RefreshCw size={14} className={loadingMessages ? 'animate-spin' : ''} />
                    <span>{loadingMessages ? 'جارٍ التحديث...' : 'تحديث الرسائل'}</span>
                  </button>
                </div>

                {!cloudLinked ? (
                  <div className="p-10 bg-[#101f36] border border-[#c6a15b]/30 text-center space-y-3">
                    <MessageSquare size={26} className="text-[#c6a15b] mx-auto" />
                    <p className="text-sm text-white/90">قراءة الرسائل الخاصة تتطلب ربط المزامنة السحابية</p>
                    <p className="text-xs text-white/55 max-w-md mx-auto leading-relaxed">
                      رسائل الزوار محفوظة بشكل خاص في قاعدة البيانات ولا يمكن قراءتها أو نشرها إلا بعد ربط المزامنة السحابية مرة واحدة من هنا.
                    </p>
                    <button
                      type="button"
                      onClick={handleLinkCloudSync}
                      disabled={saving}
                      className={btnPrimary}
                    >
                      ربط المزامنة السحابية الآن
                    </button>
                  </div>
                ) : inboxMessages.length === 0 ? (
                  <div className="p-10 bg-[#101f36] border border-white/10 text-center space-y-2">
                    <MessageSquare size={26} className="text-[#c6a15b] mx-auto" />
                    <p className="text-sm text-white/85">لا توجد رسائل واردة بعد</p>
                    <p className="text-xs text-white/50">
                      عندما يرسل أحد الزوار رسالة من آخر الموقع ستظهر لك هنا فورًا.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {inboxMessages.map((msg) => {
                      let formattedDate = '';
                      if (
                        msg.createdAt &&
                        typeof msg.createdAt === 'object' &&
                        'toDate' in msg.createdAt &&
                        typeof (msg.createdAt as { toDate: () => Date }).toDate === 'function'
                      ) {
                        formattedDate = (msg.createdAt as { toDate: () => Date })
                          .toDate()
                          .toLocaleDateString('ar-SA', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          });
                      }

                      return (
                        <article
                          key={msg.id}
                          className={`p-5 bg-[#101f36] border space-y-3 ${
                            !msg.isRead
                              ? 'border-[#c6a15b]/60'
                              : 'border-white/10'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="font-display text-lg text-white font-bold">
                                {msg.senderName}
                              </span>
                              {msg.relationship && (
                                <span className="text-xs text-[#e2c891]">
                                  · {msg.relationship}
                                </span>
                              )}
                              {!msg.isRead && (
                                <span className="text-[11px] font-semibold text-[#0a1628] bg-[#c6a15b] px-2 py-0.5">
                                  جديدة
                                </span>
                              )}
                              {msg.isApproved && (
                                <span className="text-[11px] text-emerald-300 border border-emerald-400/30 px-2 py-0.5">
                                  منشورة في الموقع
                                </span>
                              )}
                            </div>
                            {formattedDate && (
                              <span className="text-xs text-white/45">{formattedDate}</span>
                            )}
                          </div>

                          <p className="text-sm text-white/85 leading-[1.9] whitespace-pre-wrap">
                            {msg.message}
                          </p>

                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                            <button
                              type="button"
                              onClick={async () => {
                                setSaving(true);
                                try {
                                  await updateGuestMessageStatus(msg.id, {
                                    isApproved: !msg.isApproved,
                                    isRead: true,
                                  });
                                  await fetchInbox();
                                  notify(
                                    !msg.isApproved
                                      ? 'تمت الموافقة ونشر الرسالة في الموقع.'
                                      : 'تم إخفاء الرسالة عن الزوار.'
                                  );
                                } catch (err) {
                                  fail(err);
                                } finally {
                                  setSaving(false);
                                }
                              }}
                              className={msg.isApproved ? btnGhost : btnPrimary}
                            >
                              {msg.isApproved ? <EyeOff size={13} /> : <Check size={13} />}
                              <span>
                                {msg.isApproved ? 'إخفاء عن الموقع' : 'موافقة ونشر في الموقع'}
                              </span>
                            </button>

                            {!msg.isRead && (
                              <button
                                type="button"
                                onClick={async () => {
                                  setSaving(true);
                                  try {
                                    await updateGuestMessageStatus(msg.id, {
                                      isApproved: msg.isApproved,
                                      isRead: true,
                                    });
                                    await fetchInbox();
                                    notify('تم تعليم الرسالة كمقروءة.');
                                  } catch (err) {
                                    fail(err);
                                  } finally {
                                    setSaving(false);
                                  }
                                }}
                                className={btnGhost}
                              >
                                <Eye size={13} />
                                <span>تعليم كمقروءة</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={async () => {
                                setSaving(true);
                                try {
                                  await deleteGuestMessage(msg.id);
                                  await fetchInbox();
                                  notify('تم حذف الرسالة.');
                                } catch (err) {
                                  fail(err);
                                } finally {
                                  setSaving(false);
                                }
                              }}
                              className="ms-auto inline-flex items-center gap-1.5 px-3 py-2 text-xs text-red-300 hover:text-red-200 cursor-pointer"
                            >
                              <Trash2 size={13} />
                              <span>حذف</span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ---- TAB: IDENTITY ---- */}
            {tab === 'identity' && (
              <div className="space-y-6">
                <h2 className="font-display text-2xl text-white">الهوية والصفحة الرئيسية</h2>

                {/* Real Visitor Counter Summary (Owner Excluded) */}
                <div className="p-5 bg-[#101f36] border border-[#c6a15b]/35 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-[#0a1628] border border-[#c6a15b]/35 flex items-center justify-center text-[#e2c891] shrink-0">
                      <Eye size={20} />
                    </div>
                    <div>
                      <p className="text-xs text-[#e2c891]">إجمالي الزوار الحقيقيين (بدونك)</p>
                      <p className="font-display text-3xl font-bold text-white tabular-nums leading-tight">
                        {(visitorCount ?? 0).toLocaleString('en-US')}
                      </p>
                      <p className="text-[11px] text-white/55 mt-0.5">
                        تم استبعاد هذا الجهاز تلقائيًا من العدّ كجهاز المالك.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const c = await fetchVisitorCount();
                        onVisitorCountChange(c);
                        notify('تم تحديث عدد الزوار.');
                      }}
                      className={btnGhost}
                    >
                      <RefreshCw size={13} />
                      <span>تحديث</span>
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={async () => {
                        setSaving(true);
                        try {
                          await resetVisitorCount();
                          onVisitorCountChange(0);
                          notify('تم تصفير عدّاد الزوار إلى 0.');
                        } catch (err) {
                          fail(err);
                        } finally {
                          setSaving(false);
                        }
                      }}
                      className={btnGhost}
                    >
                      <Trash2 size={13} />
                      <span>تصفير العدّاد</span>
                    </button>
                  </div>
                </div>

                {/* Hero Portrait Upload */}
                <div className="p-5 bg-[#101f36] border border-white/10 flex flex-col sm:flex-row gap-6 items-start sm:items-center">
                  <div className="w-28 h-36 shrink-0 border border-[#c6a15b]/35 overflow-hidden">
                    <SmartImage
                      assetId={configDraft.heroPhotoAssetId}
                      imageUrl={configDraft.heroPhotoUrl}
                      alt="الصورة الشخصية"
                      className="w-full h-full object-cover"
                      fallbackTitle="صورة"
                      dark
                    />
                  </div>
                  <div className="space-y-3 flex-1">
                    <p className="text-sm font-medium text-white">الصورة الشخصية الرئيسية</p>
                    <p className="text-xs text-white/60">
                      يتم ضغط الصورة تلقائيًا وحفظها بشكل دائم للزوار.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <label className={btnPrimary}>
                        <Upload size={14} />
                        <span>{uploadingPhoto ? 'جارٍ الرفع...' : 'رفع صورة جديدة'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleHeroPhotoUpload}
                          className="sr-only"
                        />
                      </label>
                      {(configDraft.heroPhotoAssetId || configDraft.heroPhotoUrl) && (
                        <button type="button" onClick={handleRemoveHeroPhoto} className={btnGhost}>
                          <Trash2 size={14} />
                          <span>إزالة الصورة</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>الاسم الرئيسي (عربي)</label>
                    <input
                      className={inputCls}
                      value={configDraft.ownerNameAr}
                      onChange={(e) => setConfigDraft({ ...configDraft, ownerNameAr: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>الاسم الرئيسي (إنجليزي)</label>
                    <input
                      className={inputCls}
                      dir="ltr"
                      value={configDraft.ownerNameEn}
                      onChange={(e) => setConfigDraft({ ...configDraft, ownerNameEn: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>العبارة الرئيسية (عربي)</label>
                    <input
                      className={inputCls}
                      value={configDraft.taglineAr}
                      onChange={(e) => setConfigDraft({ ...configDraft, taglineAr: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>العبارة الرئيسية (إنجليزي)</label>
                    <input
                      className={inputCls}
                      dir="ltr"
                      value={configDraft.taglineEn}
                      onChange={(e) => setConfigDraft({ ...configDraft, taglineEn: e.target.value })}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelCls}>التعريف القصير (عربي)</label>
                    <textarea
                      rows={2}
                      className={inputCls}
                      value={configDraft.shortBioAr}
                      onChange={(e) => setConfigDraft({ ...configDraft, shortBioAr: e.target.value })}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelCls}>التعريف القصير (إنجليزي)</label>
                    <textarea
                      rows={2}
                      dir="ltr"
                      className={inputCls}
                      value={configDraft.shortBioEn}
                      onChange={(e) => setConfigDraft({ ...configDraft, shortBioEn: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>مكان الميلاد (عربي)</label>
                    <input
                      className={inputCls}
                      value={configDraft.birthPlaceAr}
                      onChange={(e) => setConfigDraft({ ...configDraft, birthPlaceAr: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>تاريخ الميلاد الميلادي</label>
                    <input
                      className={inputCls}
                      value={configDraft.birthDateGregorianAr}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, birthDateGregorianAr: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className={labelCls}>تاريخ الميلاد الهجري</label>
                    <input
                      className={inputCls}
                      value={configDraft.birthDateHijriAr}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, birthDateHijriAr: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className={labelCls}>اللغة الافتراضية للموقع</label>
                    <select
                      className={inputCls}
                      value={configDraft.defaultLanguage}
                      onChange={(e) =>
                        setConfigDraft({
                          ...configDraft,
                          defaultLanguage: e.target.value === 'en' ? 'en' : 'ar',
                        })
                      }
                    >
                      <option value="ar">العربية (RTL)</option>
                      <option value="en">English (LTR)</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>نص زر الرئيسية (عربي)</label>
                    <input
                      className={inputCls}
                      value={configDraft.ctaLabelAr}
                      onChange={(e) => setConfigDraft({ ...configDraft, ctaLabelAr: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>نص التذييل (عربي)</label>
                    <input
                      className={inputCls}
                      value={configDraft.footerCreditAr}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, footerCreditAr: e.target.value })
                      }
                    />
                  </div>
                </div>

                <button type="button" onClick={handleSaveConfig} disabled={saving} className={btnPrimary}>
                  <Save size={15} />
                  <span>{saving ? 'جارٍ الحفظ...' : 'حفظ التغييرات'}</span>
                </button>
              </div>
            )}

            {/* ---- TAB: SECTIONS ---- */}
            {tab === 'sections' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h2 className="font-display text-2xl text-white">الأقسام والنصوص وترتيبها</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingSection({
                        id: makeSafeId('sec'),
                        type: 'custom',
                        titleAr: '',
                        titleEn: '',
                        subtitleAr: '',
                        subtitleEn: '',
                        kickerAr: '',
                        kickerEn: '',
                        contentAr: '',
                        contentEn: '',
                        highlightQuoteAr: '',
                        highlightQuoteEn: '',
                        isVisible: true,
                        order: data.sections.length + 1,
                        accentStyle: 'white',
                        bgImageUrl: '',
                        bgAssetId: '',
                      })
                    }
                    className={btnPrimary}
                  >
                    <Plus size={15} />
                    <span>إضافة قسم جديد</span>
                  </button>
                </div>

                {editingSection && (
                  <div className="p-6 bg-[#101f36] border border-[#c6a15b]/40 space-y-4">
                    <h3 className="font-display text-xl text-[#e2c891]">
                      {editingSection.titleAr || 'تحرير القسم'}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className={labelCls}>العنوان (عربي)</label>
                        <input
                          className={inputCls}
                          value={editingSection.titleAr}
                          onChange={(e) =>
                            setEditingSection({ ...editingSection, titleAr: e.target.value })
                          }
                        />
                      </div>
                      <div>
                        <label className={labelCls}>العنوان (إنجليزي)</label>
                        <input
                          dir="ltr"
                          className={inputCls}
                          value={editingSection.titleEn}
                          onChange={(e) =>
                            setEditingSection({ ...editingSection, titleEn: e.target.value })
                          }
                        />
                      </div>
                      <div>
                        <label className={labelCls}>عنوان الفصل الصغير (عربي)</label>
                        <input
                          className={inputCls}
                          value={editingSection.kickerAr}
                          onChange={(e) =>
                            setEditingSection({ ...editingSection, kickerAr: e.target.value })
                          }
                        />
                      </div>
                      <div>
                        <label className={labelCls}>نمط خلفية القسم</label>
                        <select
                          className={inputCls}
                          value={editingSection.accentStyle}
                          onChange={(e) =>
                            setEditingSection({
                              ...editingSection,
                              accentStyle: e.target.value as SiteSection['accentStyle'],
                            })
                          }
                        >
                          <option value="white">أبيض فاخر</option>
                          <option value="soft">عاجي هادئ</option>
                          <option value="navy">كحلي ملكي</option>
                        </select>
                      </div>
                      <div className="md:col-span-2">
                        <label className={labelCls}>الوصف المختصر (عربي)</label>
                        <input
                          className={inputCls}
                          value={editingSection.subtitleAr}
                          onChange={(e) =>
                            setEditingSection({ ...editingSection, subtitleAr: e.target.value })
                          }
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className={labelCls}>المحتوى والنص (عربي)</label>
                        <textarea
                          rows={6}
                          className={inputCls}
                          value={editingSection.contentAr}
                          onChange={(e) =>
                            setEditingSection({ ...editingSection, contentAr: e.target.value })
                          }
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className={labelCls}>المحتوى والنص (إنجليزي)</label>
                        <textarea
                          rows={5}
                          dir="ltr"
                          className={inputCls}
                          value={editingSection.contentEn}
                          onChange={(e) =>
                            setEditingSection({ ...editingSection, contentEn: e.target.value })
                          }
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className={labelCls}>العبارة المميزة / الخاتمة الذهبية (عربي)</label>
                        <input
                          className={inputCls}
                          value={editingSection.highlightQuoteAr}
                          onChange={(e) =>
                            setEditingSection({
                              ...editingSection,
                              highlightQuoteAr: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>
                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        disabled={saving || !editingSection.titleAr.trim()}
                        onClick={() => handleSaveSection(editingSection)}
                        className={btnPrimary}
                      >
                        <Save size={14} />
                        <span>حفظ القسم</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingSection(null)}
                        className={btnGhost}
                      >
                        إلغاء
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {sortedSections.map((sec, idx) => (
                    <div
                      key={sec.id}
                      className="p-4 bg-[#101f36] border border-white/10 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-white">
                          {sec.titleAr}{' '}
                          {!sec.isVisible && (
                            <span className="text-xs text-white/45">(مخفي)</span>
                          )}
                        </p>
                        <p className="text-xs text-white/50">
                          النوع: {sec.type} · الترتيب: {idx + 1}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label="تحريك لأعلى"
                          onClick={() => handleMoveSection(idx, -1)}
                          className={btnGhost}
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label="تحريك لأسفل"
                          onClick={() => handleMoveSection(idx, 1)}
                          className={btnGhost}
                        >
                          <ArrowDown size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleSectionVisibility(sec)}
                          className={btnGhost}
                        >
                          {sec.isVisible ? <Eye size={14} /> : <EyeOff size={14} />}
                          <span>{sec.isVisible ? 'إخفاء' : 'إظهار'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingSection({ ...sec })}
                          className={btnGhost}
                        >
                          تعديل
                        </button>
                        {sec.type === 'custom' && (
                          <button
                            type="button"
                            onClick={() => handleDeleteSection(sec.id)}
                            className="p-2 text-red-300 hover:text-red-200 cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ---- TAB: EDUCATION ---- */}
            {tab === 'education' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h2 className="font-display text-2xl text-white">إدارة المراحل الدراسية</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingEdu({
                        id: makeSafeId('edu'),
                        titleAr: '',
                        titleEn: '',
                        periodAr: '',
                        periodEn: '',
                        schoolAr: '',
                        schoolEn: '',
                        locationAr: '',
                        locationEn: '',
                        summaryAr: '',
                        summaryEn: '',
                        highlightsAr: [],
                        highlightsEn: [],
                        isCurrent: false,
                        isPublic: true,
                        order: data.education.length + 1,
                      });
                      setEduHighlightsTextAr('');
                      setEduHighlightsTextEn('');
                    }}
                    className={btnPrimary}
                  >
                    <Plus size={15} />
                    <span>إضافة مرحلة</span>
                  </button>
                </div>

                {editingEdu && (
                  <div className="p-6 bg-[#101f36] border border-[#c6a15b]/40 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className={labelCls}>اسم المرحلة (عربي)</label>
                        <input
                          className={inputCls}
                          value={editingEdu.titleAr}
                          onChange={(e) => setEditingEdu({ ...editingEdu, titleAr: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>اسم المرحلة (إنجليزي)</label>
                        <input
                          dir="ltr"
                          className={inputCls}
                          value={editingEdu.titleEn}
                          onChange={(e) => setEditingEdu({ ...editingEdu, titleEn: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>المدرسة (عربي)</label>
                        <input
                          className={inputCls}
                          value={editingEdu.schoolAr}
                          onChange={(e) => setEditingEdu({ ...editingEdu, schoolAr: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>الفترة الزمنية</label>
                        <input
                          className={inputCls}
                          value={editingEdu.periodAr}
                          onChange={(e) => setEditingEdu({ ...editingEdu, periodAr: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>الموقع</label>
                        <input
                          className={inputCls}
                          value={editingEdu.locationAr}
                          onChange={(e) => setEditingEdu({ ...editingEdu, locationAr: e.target.value })}
                        />
                      </div>
                      <label className="flex items-center gap-2 text-xs text-white/85 pt-6">
                        <input
                          type="checkbox"
                          checked={editingEdu.isCurrent}
                          onChange={(e) =>
                            setEditingEdu({ ...editingEdu, isCurrent: e.target.checked })
                          }
                        />
                        <span>تمييز كمرحلة حالية</span>
                      </label>
                      <div className="md:col-span-2">
                        <label className={labelCls}>الوصف (عربي)</label>
                        <textarea
                          rows={3}
                          className={inputCls}
                          value={editingEdu.summaryAr}
                          onChange={(e) => setEditingEdu({ ...editingEdu, summaryAr: e.target.value })}
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className={labelCls}>نقاط بارزة (سطر لكل نقطة - عربي)</label>
                        <textarea
                          rows={3}
                          className={inputCls}
                          value={eduHighlightsTextAr}
                          onChange={(e) => setEduHighlightsTextAr(e.target.value)}
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className={labelCls}>نقاط بارزة (سطر لكل نقطة - إنجليزي)</label>
                        <textarea
                          rows={2}
                          dir="ltr"
                          className={inputCls}
                          value={eduHighlightsTextEn}
                          onChange={(e) => setEduHighlightsTextEn(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={saving || !editingEdu.titleAr.trim()}
                        onClick={async () => {
                          setSaving(true);
                          try {
                            await ensureSeeded();
                            await saveEducationStage({
                              ...editingEdu,
                              highlightsAr: eduHighlightsTextAr
                                .split('\n')
                                .map((s) => s.trim())
                                .filter(Boolean),
                              highlightsEn: eduHighlightsTextEn
                                .split('\n')
                                .map((s) => s.trim())
                                .filter(Boolean),
                            });
                            await onRefresh();
                            setEditingEdu(null);
                            notify('تم حفظ المرحلة الدراسية.');
                          } catch (err) {
                            fail(err);
                          } finally {
                            setSaving(false);
                          }
                        }}
                        className={btnPrimary}
                      >
                        حفظ
                      </button>
                      <button type="button" onClick={() => setEditingEdu(null)} className={btnGhost}>
                        إلغاء
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {data.education.map((st) => (
                    <div
                      key={st.id}
                      className="p-4 bg-[#101f36] border border-white/10 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-sm font-medium text-white">
                          {st.titleAr} {st.isCurrent ? '· الحالية' : ''}
                        </p>
                        <p className="text-xs text-white/55">{st.schoolAr}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingEdu({ ...st });
                            setEduHighlightsTextAr((st.highlightsAr || []).join('\n'));
                            setEduHighlightsTextEn((st.highlightsEn || []).join('\n'));
                          }}
                          className={btnGhost}
                        >
                          تعديل
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await ensureSeeded();
                            await deleteEducationStage(st.id);
                            await onRefresh();
                            notify('تم حذف المرحلة.');
                          }}
                          className="p-2 text-red-300 hover:text-red-200 cursor-pointer"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ---- TAB: SPORTS ---- */}
            {tab === 'sports' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h2 className="font-display text-2xl text-white">الرياضة والبطولات</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingSport({
                        id: makeSafeId('sport'),
                        sportType: 'judo',
                        titleAr: '',
                        titleEn: '',
                        clubAr: '',
                        clubEn: '',
                        roleOrCategoryAr: '',
                        roleOrCategoryEn: '',
                        periodAr: '',
                        periodEn: '',
                        descriptionAr: '',
                        descriptionEn: '',
                        resultAr: '',
                        resultEn: '',
                        isAchievement: false,
                        isFeatured: false,
                        isPublic: true,
                        order: data.sports.length + 1,
                      })
                    }
                    className={btnPrimary}
                  >
                    <Plus size={15} />
                    <span>إضافة تجربة / بطولة</span>
                  </button>
                </div>

                {editingSport && (
                  <div className="p-6 bg-[#101f36] border border-[#c6a15b]/40 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className={labelCls}>العنوان (عربي)</label>
                        <input
                          className={inputCls}
                          value={editingSport.titleAr}
                          onChange={(e) => setEditingSport({ ...editingSport, titleAr: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>النوع</label>
                        <select
                          className={inputCls}
                          value={editingSport.sportType}
                          onChange={(e) =>
                            setEditingSport({ ...editingSport, sportType: e.target.value as SportType })
                          }
                        >
                          <option value="football">كرة القدم</option>
                          <option value="judo">الجودو</option>
                          <option value="upcoming">بطولة قادمة (طموح)</option>
                          <option value="other">رياضة أخرى</option>
                        </select>
                      </div>
                      <div>
                        <label className={labelCls}>النادي / الأكاديمية</label>
                        <input
                          className={inputCls}
                          value={editingSport.clubAr}
                          onChange={(e) => setEditingSport({ ...editingSport, clubAr: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>الفئة / المركز</label>
                        <input
                          className={inputCls}
                          value={editingSport.roleOrCategoryAr}
                          onChange={(e) =>
                            setEditingSport({ ...editingSport, roleOrCategoryAr: e.target.value })
                          }
                        />
                      </div>
                      <div>
                        <label className={labelCls}>النتيجة أو الهدف</label>
                        <input
                          className={inputCls}
                          value={editingSport.resultAr}
                          onChange={(e) => setEditingSport({ ...editingSport, resultAr: e.target.value })}
                        />
                      </div>
                      <div className="flex items-center gap-5 pt-6 text-xs text-white/85">
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={editingSport.isAchievement}
                            onChange={(e) =>
                              setEditingSport({ ...editingSport, isAchievement: e.target.checked })
                            }
                          />
                          <span>إنجاز متحقق</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={editingSport.isFeatured}
                            onChange={(e) =>
                              setEditingSport({ ...editingSport, isFeatured: e.target.checked })
                            }
                          />
                          <span>إبراز رئيسي</span>
                        </label>
                      </div>
                      <div className="md:col-span-2">
                        <label className={labelCls}>التفاصيل</label>
                        <textarea
                          rows={3}
                          className={inputCls}
                          value={editingSport.descriptionAr}
                          onChange={(e) =>
                            setEditingSport({ ...editingSport, descriptionAr: e.target.value })
                          }
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={saving || !editingSport.titleAr.trim()}
                        onClick={async () => {
                          setSaving(true);
                          try {
                            await ensureSeeded();
                            await saveSportsEntry(editingSport);
                            await onRefresh();
                            setEditingSport(null);
                            notify('تم حفظ البيانات الرياضية.');
                          } catch (err) {
                            fail(err);
                          } finally {
                            setSaving(false);
                          }
                        }}
                        className={btnPrimary}
                      >
                        حفظ
                      </button>
                      <button type="button" onClick={() => setEditingSport(null)} className={btnGhost}>
                        إلغاء
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {data.sports.map((sp) => (
                    <div
                      key={sp.id}
                      className="p-4 bg-[#101f36] border border-white/10 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-sm font-medium text-white">
                          {sp.titleAr}{' '}
                          <span className="text-xs text-[#e2c891]">
                            {sp.isAchievement ? '· إنجاز' : '· طموح قادم'}
                          </span>
                        </p>
                        <p className="text-xs text-white/55">{sp.resultAr}</p>
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setEditingSport({ ...sp })} className={btnGhost}>
                          تعديل
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await ensureSeeded();
                            await deleteSportsEntry(sp.id);
                            await onRefresh();
                            notify('تم الحذف.');
                          }}
                          className="p-2 text-red-300 hover:text-red-200 cursor-pointer"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ---- TAB: ACHIEVEMENTS / GRADES / NEWS ---- */}
            {tab === 'achievements' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h2 className="font-display text-2xl text-white">
                    الشهادات والدرجات والميداليات والأخبار
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingAch({
                        id: makeSafeId('ach'),
                        category: 'certificate',
                        titleAr: '',
                        titleEn: '',
                        issuerAr: '',
                        issuerEn: '',
                        dateLabelAr: '',
                        dateLabelEn: '',
                        descriptionAr: '',
                        descriptionEn: '',
                        gradeValue: '',
                        photoAssetId: '',
                        photoUrl: '',
                        isPublic: true,
                        isFeatured: false,
                        order: data.achievements.length + 1,
                      })
                    }
                    className={btnPrimary}
                  >
                    <Plus size={15} />
                    <span>إضافة سجل جديد</span>
                  </button>
                </div>

                {editingAch && (
                  <div className="p-6 bg-[#101f36] border border-[#c6a15b]/40 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className={labelCls}>التصنيف</label>
                        <select
                          className={inputCls}
                          value={editingAch.category}
                          onChange={(e) =>
                            setEditingAch({
                              ...editingAch,
                              category: e.target.value as AchievementCategory,
                            })
                          }
                        >
                          <option value="certificate">شهادة تكريم</option>
                          <option value="grade">درجة / معدل دراسي</option>
                          <option value="medal">ميدالية</option>
                          <option value="tournament">مشاركة / بطولة</option>
                          <option value="award">جائزة</option>
                          <option value="news">خبر جديد</option>
                        </select>
                      </div>
                      <div>
                        <label className={labelCls}>العنوان (عربي)</label>
                        <input
                          className={inputCls}
                          value={editingAch.titleAr}
                          onChange={(e) => setEditingAch({ ...editingAch, titleAr: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>الجهة المانحة / المدرسة / النادي</label>
                        <input
                          className={inputCls}
                          value={editingAch.issuerAr}
                          onChange={(e) => setEditingAch({ ...editingAch, issuerAr: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>التاريخ / الصف (كما هو مؤكد)</label>
                        <input
                          className={inputCls}
                          value={editingAch.dateLabelAr}
                          onChange={(e) => setEditingAch({ ...editingAch, dateLabelAr: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>القيمة (اختياري: درجة أو معدل أو مركز)</label>
                        <input
                          className={inputCls}
                          value={editingAch.gradeValue}
                          onChange={(e) => setEditingAch({ ...editingAch, gradeValue: e.target.value })}
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className={labelCls}>الوصف</label>
                        <textarea
                          rows={2}
                          className={inputCls}
                          value={editingAch.descriptionAr}
                          onChange={(e) =>
                            setEditingAch({ ...editingAch, descriptionAr: e.target.value })
                          }
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={saving || !editingAch.titleAr.trim()}
                        onClick={async () => {
                          setSaving(true);
                          try {
                            await ensureSeeded();
                            await saveAchievement(editingAch);
                            await onRefresh();
                            setEditingAch(null);
                            notify('تم حفظ السجل.');
                          } catch (err) {
                            fail(err);
                          } finally {
                            setSaving(false);
                          }
                        }}
                        className={btnPrimary}
                      >
                        حفظ
                      </button>
                      <button type="button" onClick={() => setEditingAch(null)} className={btnGhost}>
                        إلغاء
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {data.achievements.map((ach) => (
                    <div
                      key={ach.id}
                      className="p-4 bg-[#101f36] border border-white/10 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-sm font-medium text-white">{ach.titleAr}</p>
                        <p className="text-xs text-white/55">
                          {ach.category} {ach.gradeValue ? `· ${ach.gradeValue}` : ''} {ach.dateLabelAr ? `· ${ach.dateLabelAr}` : ''}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setEditingAch({ ...ach })} className={btnGhost}>
                          تعديل
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await ensureSeeded();
                            await deleteAchievement(ach.id);
                            await onRefresh();
                            notify('تم الحذف.');
                          }}
                          className="p-2 text-red-300 hover:text-red-200 cursor-pointer"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ---- TAB: ENGLISH ---- */}
            {tab === 'english' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-display text-2xl text-white">مستويات اللغة الإنجليزية</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingEng({
                        id: makeSafeId('eng'),
                        levelNameAr: '',
                        levelNameEn: '',
                        programAr: 'برنامج إنترلينك',
                        programEn: 'Interlink Program',
                        status: 'completed',
                        notesAr: '',
                        notesEn: '',
                        isPublic: true,
                        order: data.englishLevels.length + 1,
                      })
                    }
                    className={btnPrimary}
                  >
                    <Plus size={15} />
                    <span>إضافة مستوى</span>
                  </button>
                </div>

                {editingEng && (
                  <div className="p-6 bg-[#101f36] border border-[#c6a15b]/40 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className={labelCls}>اسم المستوى (عربي)</label>
                        <input
                          className={inputCls}
                          value={editingEng.levelNameAr}
                          onChange={(e) => setEditingEng({ ...editingEng, levelNameAr: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>الحالة</label>
                        <select
                          className={inputCls}
                          value={editingEng.status}
                          onChange={(e) =>
                            setEditingEng({ ...editingEng, status: e.target.value as EnglishStatus })
                          }
                        >
                          <option value="completed">تم الاجتياز</option>
                          <option value="in_progress">قيد الدراسة</option>
                          <option value="upcoming">مستوى قادم</option>
                        </select>
                      </div>
                      <div className="md:col-span-2">
                        <label className={labelCls}>ملاحظات</label>
                        <textarea
                          rows={2}
                          className={inputCls}
                          value={editingEng.notesAr}
                          onChange={(e) => setEditingEng({ ...editingEng, notesAr: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={saving || !editingEng.levelNameAr.trim()}
                        onClick={async () => {
                          setSaving(true);
                          try {
                            await ensureSeeded();
                            await saveEnglishLevel(editingEng);
                            await onRefresh();
                            setEditingEng(null);
                            notify('تم حفظ المستوى.');
                          } catch (err) {
                            fail(err);
                          } finally {
                            setSaving(false);
                          }
                        }}
                        className={btnPrimary}
                      >
                        حفظ
                      </button>
                      <button type="button" onClick={() => setEditingEng(null)} className={btnGhost}>
                        إلغاء
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {data.englishLevels.map((lvl) => (
                    <div
                      key={lvl.id}
                      className="p-4 bg-[#101f36] border border-white/10 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-sm font-medium text-white">{lvl.levelNameAr}</p>
                        <p className="text-xs text-white/55">{lvl.programAr} · {lvl.status}</p>
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setEditingEng({ ...lvl })} className={btnGhost}>
                          تعديل
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await ensureSeeded();
                            await deleteEnglishLevel(lvl.id);
                            await onRefresh();
                            notify('تم الحذف.');
                          }}
                          className="p-2 text-red-300 hover:text-red-200 cursor-pointer"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ---- TAB: AMBITIONS ---- */}
            {tab === 'ambitions' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-display text-2xl text-white">المسارات والطموحات المستقبلية</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingAmb({
                        id: makeSafeId('amb'),
                        titleAr: '',
                        titleEn: '',
                        descriptionAr: '',
                        descriptionEn: '',
                        iconName: 'star',
                        isPublic: true,
                        order: data.ambitions.length + 1,
                      })
                    }
                    className={btnPrimary}
                  >
                    <Plus size={15} />
                    <span>إضافة مسار / هدف</span>
                  </button>
                </div>

                {editingAmb && (
                  <div className="p-6 bg-[#101f36] border border-[#c6a15b]/40 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className={labelCls}>العنوان (عربي)</label>
                        <input
                          className={inputCls}
                          value={editingAmb.titleAr}
                          onChange={(e) => setEditingAmb({ ...editingAmb, titleAr: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>الأيقونة</label>
                        <select
                          className={inputCls}
                          value={editingAmb.iconName}
                          onChange={(e) =>
                            setEditingAmb({ ...editingAmb, iconName: e.target.value as AmbitionIcon })
                          }
                        >
                          <option value="shield">درع (أمني)</option>
                          <option value="compass">بوصلة (هندسي)</option>
                          <option value="heart">قلب (طبي)</option>
                          <option value="graduation">تخرج</option>
                          <option value="globe">لغات / عالمي</option>
                          <option value="trophy">رياضة</option>
                          <option value="star">نجمة</option>
                        </select>
                      </div>
                      <div className="md:col-span-2">
                        <label className={labelCls}>الوصف</label>
                        <textarea
                          rows={2}
                          className={inputCls}
                          value={editingAmb.descriptionAr}
                          onChange={(e) =>
                            setEditingAmb({ ...editingAmb, descriptionAr: e.target.value })
                          }
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={saving || !editingAmb.titleAr.trim()}
                        onClick={async () => {
                          setSaving(true);
                          try {
                            await ensureSeeded();
                            await saveAmbitionPath(editingAmb);
                            await onRefresh();
                            setEditingAmb(null);
                            notify('تم حفظ المسار.');
                          } catch (err) {
                            fail(err);
                          } finally {
                            setSaving(false);
                          }
                        }}
                        className={btnPrimary}
                      >
                        حفظ
                      </button>
                      <button type="button" onClick={() => setEditingAmb(null)} className={btnGhost}>
                        إلغاء
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {data.ambitions.map((amb) => (
                    <div
                      key={amb.id}
                      className="p-4 bg-[#101f36] border border-white/10 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-sm font-medium text-white">{amb.titleAr}</p>
                        <p className="text-xs text-white/55">{amb.descriptionAr}</p>
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setEditingAmb({ ...amb })} className={btnGhost}>
                          تعديل
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await ensureSeeded();
                            await deleteAmbitionPath(amb.id);
                            await onRefresh();
                            notify('تم الحذف.');
                          }}
                          className="p-2 text-red-300 hover:text-red-200 cursor-pointer"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ---- TAB: GALLERY ---- */}
            {tab === 'gallery' && (
              <div className="space-y-6">
                <h2 className="font-display text-2xl text-white">إدارة معرض الصور والذكريات</h2>

                <div className="p-6 bg-[#101f36] border border-[#c6a15b]/35 space-y-4">
                  <h3 className="text-sm font-semibold text-[#e2c891]">إضافة صورة جديدة</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>القسم داخل المعرض</label>
                      <select
                        className={inputCls}
                        value={newPhotoCat}
                        onChange={(e) => setNewPhotoCat(e.target.value as GalleryCategory)}
                      >
                        {GALLERY_CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.labelAr}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>عنوان الصورة (عربي)</label>
                      <input
                        className={inputCls}
                        value={newPhotoTitleAr}
                        onChange={(e) => setNewPhotoTitleAr(e.target.value)}
                        placeholder="مثال: بطولة حائل للجودو"
                      />
                    </div>
                    <div>
                      <label className={labelCls}>تاريخ أو مرحلة الصورة (اختياري)</label>
                      <input
                        className={inputCls}
                        value={newPhotoDateAr}
                        onChange={(e) => setNewPhotoDateAr(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>وصف مختصر (اختياري)</label>
                      <input
                        className={inputCls}
                        value={newPhotoCaptionAr}
                        onChange={(e) => setNewPhotoCaptionAr(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <label className={btnPrimary}>
                      <Upload size={14} />
                      <span>{uploadingPhoto ? 'جارٍ الرفع...' : 'رفع صورة من الجهاز'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleGalleryUploadFile}
                        className="sr-only"
                      />
                    </label>

                    <div className="flex items-center gap-2 flex-1 min-w-[240px]">
                      <input
                        dir="ltr"
                        className={inputCls}
                        placeholder="أو الصق رابط صورة https://..."
                        value={newPhotoUrl}
                        onChange={(e) => setNewPhotoUrl(e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={handleGalleryAddByUrl}
                        disabled={!newPhotoUrl.trim() || saving}
                        className={btnGhost}
                      >
                        إضافة رابط
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {sortedGallery.map((photo, idx) => {
                    const catMeta = GALLERY_CATEGORIES.find((c) => c.id === photo.category);
                    return (
                      <div key={photo.id} className="bg-[#101f36] border border-white/10 overflow-hidden">
                        <div className="aspect-[4/3] bg-[#0a1628]">
                          <SmartImage
                            assetId={photo.assetId}
                            imageUrl={photo.imageUrl}
                            alt={photo.titleAr}
                            className="w-full h-full object-cover"
                            dark
                          />
                        </div>
                        <div className="p-3 space-y-2">
                          <p className="text-xs text-[#e2c891]">{catMeta?.labelAr}</p>
                          <p className="text-sm text-white truncate">{photo.titleAr}</p>
                          <div className="flex items-center justify-between pt-2 border-t border-white/10">
                            <div className="flex gap-1">
                              <button
                                type="button"
                                onClick={() => handleMoveGalleryPhoto(idx, -1)}
                                className="p-1.5 text-white/70 hover:text-white cursor-pointer"
                                aria-label="تقديم"
                              >
                                <ArrowUp size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveGalleryPhoto(idx, 1)}
                                className="p-1.5 text-white/70 hover:text-white cursor-pointer"
                                aria-label="تأخير"
                              >
                                <ArrowDown size={13} />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteGalleryPhoto(photo);
                                await onRefresh();
                                notify('تم حذف الصورة.');
                              }}
                              className="p-1.5 text-red-300 hover:text-red-200 cursor-pointer"
                              aria-label="حذف الصورة"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ---- TAB: THEME ---- */}
            {tab === 'theme' && (
              <div className="space-y-6">
                <h2 className="font-display text-2xl text-white">الألوان والخلفيات والمظهر</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>اللون الكحلي الأساسي</label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={configDraft.navyColor}
                        onChange={(e) => setConfigDraft({ ...configDraft, navyColor: e.target.value })}
                        className="h-10 w-12 bg-transparent border border-white/20"
                      />
                      <input
                        dir="ltr"
                        className={inputCls}
                        value={configDraft.navyColor}
                        onChange={(e) => setConfigDraft({ ...configDraft, navyColor: e.target.value })}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>اللون الذهبي الأساسي</label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={configDraft.goldColor}
                        onChange={(e) => setConfigDraft({ ...configDraft, goldColor: e.target.value })}
                        className="h-10 w-12 bg-transparent border border-white/20"
                      />
                      <input
                        dir="ltr"
                        className={inputCls}
                        value={configDraft.goldColor}
                        onChange={(e) => setConfigDraft({ ...configDraft, goldColor: e.target.value })}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>نمط خلفية الواجهة الرئيسية</label>
                    <select
                      className={inputCls}
                      value={configDraft.bgStyle}
                      onChange={(e) =>
                        setConfigDraft({
                          ...configDraft,
                          bgStyle: e.target.value as SiteConfig['bgStyle'],
                        })
                      }
                    >
                      <option value="geometric">خطوط هندسية راقية</option>
                      <option value="radial">إضاءة ذهبية ناعمة</option>
                      <option value="solid">كحلي صافي</option>
                    </select>
                  </div>
                </div>
                <button type="button" onClick={handleSaveConfig} disabled={saving} className={btnPrimary}>
                  <Save size={15} />
                  <span>حفظ المظهر</span>
                </button>
              </div>
            )}

            {/* ---- TAB: SECURITY ---- */}
            {tab === 'security' && (
              <div className="space-y-6 max-w-md">
                <h2 className="font-display text-2xl text-white">الأمان وتغيير الرمز السري</h2>
                <p className="text-xs text-white/65 leading-relaxed">
                  يُتحقق من الرمز السري على الخادم فقط ويُحفظ مشفّرًا بملح عشوائي (scrypt)، ولا يُحفظ أبدًا كنص مكشوف.
                </p>
                <form onSubmit={handleChangePin} className="space-y-4">
                  <div>
                    <label className={labelCls}>الرمز السري الجديد (4 أرقام)</label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>تأكيد الرمز الجديد</label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={confirmNewPin}
                      onChange={(e) =>
                        setConfirmNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                      }
                      className={inputCls}
                    />
                  </div>
                  <button type="submit" disabled={saving} className={btnPrimary}>
                    <Save size={15} />
                    <span>تحديث الرمز السري</span>
                  </button>
                </form>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};
