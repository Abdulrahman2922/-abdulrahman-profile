export type Language = 'ar' | 'en';

export type BgStyle = 'geometric' | 'solid' | 'radial';

export type SectionType =
  | 'childhood'
  | 'timeline'
  | 'education'
  | 'sports'
  | 'friends'
  | 'english'
  | 'news'
  | 'ambitions'
  | 'gallery'
  | 'letter'
  | 'messages'
  | 'custom';

export type AccentStyle = 'navy' | 'white' | 'soft';

export type SportType = 'football' | 'judo' | 'upcoming' | 'other';

export type AchievementCategory =
  | 'certificate'
  | 'medal'
  | 'grade'
  | 'tournament'
  | 'award'
  | 'news';

export type EnglishStatus = 'completed' | 'in_progress' | 'upcoming';

export type AmbitionIcon =
  | 'shield'
  | 'compass'
  | 'heart'
  | 'graduation'
  | 'globe'
  | 'trophy'
  | 'star';

export type GalleryCategory =
  | 'childhood'
  | 'personal'
  | 'elementary'
  | 'middle'
  | 'high_school'
  | 'certificates'
  | 'grades'
  | 'football'
  | 'academy24'
  | 'league_medal'
  | 'judo'
  | 'hail_championship'
  | 'sports_medals';

export interface SiteConfig {
  ownerNameAr: string;
  ownerNameEn: string;
  taglineAr: string;
  taglineEn: string;
  shortBioAr: string;
  shortBioEn: string;
  ctaLabelAr: string;
  ctaLabelEn: string;
  heroPhotoAssetId: string;
  heroPhotoUrl: string;
  defaultLanguage: Language;
  footerCreditAr: string;
  footerCreditEn: string;
  navyColor: string;
  navySurfaceColor: string;
  goldColor: string;
  goldLightColor: string;
  canvasColor: string;
  bgStyle: BgStyle;
  sectionOrder: string[];
  birthPlaceAr: string;
  birthPlaceEn: string;
  birthDateGregorianAr: string;
  birthDateGregorianEn: string;
  birthDateHijriAr: string;
  birthDateHijriEn: string;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface SiteSection {
  id: string;
  type: SectionType;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  kickerAr: string;
  kickerEn: string;
  contentAr: string;
  contentEn: string;
  highlightQuoteAr: string;
  highlightQuoteEn: string;
  isVisible: boolean;
  order: number;
  accentStyle: AccentStyle;
  bgImageUrl: string;
  bgAssetId: string;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface EducationStage {
  id: string;
  titleAr: string;
  titleEn: string;
  periodAr: string;
  periodEn: string;
  schoolAr: string;
  schoolEn: string;
  locationAr: string;
  locationEn: string;
  summaryAr: string;
  summaryEn: string;
  highlightsAr: string[];
  highlightsEn: string[];
  isCurrent: boolean;
  isPublic: boolean;
  order: number;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface SportsEntry {
  id: string;
  sportType: SportType;
  titleAr: string;
  titleEn: string;
  clubAr: string;
  clubEn: string;
  roleOrCategoryAr: string;
  roleOrCategoryEn: string;
  periodAr: string;
  periodEn: string;
  descriptionAr: string;
  descriptionEn: string;
  resultAr: string;
  resultEn: string;
  isAchievement: boolean;
  isFeatured: boolean;
  isPublic: boolean;
  order: number;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface Achievement {
  id: string;
  category: AchievementCategory;
  titleAr: string;
  titleEn: string;
  issuerAr: string;
  issuerEn: string;
  dateLabelAr: string;
  dateLabelEn: string;
  descriptionAr: string;
  descriptionEn: string;
  gradeValue: string;
  photoAssetId: string;
  photoUrl: string;
  isPublic: boolean;
  isFeatured: boolean;
  order: number;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface EnglishLevel {
  id: string;
  levelNameAr: string;
  levelNameEn: string;
  programAr: string;
  programEn: string;
  status: EnglishStatus;
  notesAr: string;
  notesEn: string;
  isPublic: boolean;
  order: number;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface AmbitionPath {
  id: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  iconName: AmbitionIcon;
  isPublic: boolean;
  order: number;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface GalleryPhoto {
  id: string;
  category: GalleryCategory;
  titleAr: string;
  titleEn: string;
  captionAr: string;
  captionEn: string;
  dateLabelAr: string;
  dateLabelEn: string;
  imageUrl: string;
  assetId: string;
  isPublic: boolean;
  order: number;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface MediaAsset {
  id: string;
  dataUrl: string;
  mimeType: 'image/jpeg' | 'image/jpg' | 'image/png' | 'image/webp';
  width: number;
  height: number;
  byteSize: number;
  label: string;
  createdAt?: unknown;
  uploadedBy?: string;
}

export interface GuestMessage {
  id: string;
  senderName: string;
  relationship?: string;
  message: string;
  isApproved: boolean;
  isRead: boolean;
  createdAt?: unknown;
}

export interface SiteDataBundle {
  config: SiteConfig;
  sections: SiteSection[];
  education: EducationStage[];
  sports: SportsEntry[];
  achievements: Achievement[];
  englishLevels: EnglishLevel[];
  ambitions: AmbitionPath[];
  gallery: GalleryPhoto[];
}

export interface GalleryCategoryMeta {
  id: GalleryCategory;
  labelAr: string;
  labelEn: string;
}

export const GALLERY_CATEGORIES: GalleryCategoryMeta[] = [
  { id: 'personal', labelAr: 'الصور الشخصية', labelEn: 'Personal Photos' },
  { id: 'childhood', labelAr: 'صور الطفولة', labelEn: 'Childhood Photos' },
  { id: 'elementary', labelAr: 'صور الابتدائية', labelEn: 'Elementary School' },
  { id: 'middle', labelAr: 'صور المتوسطة', labelEn: 'Middle School' },
  { id: 'high_school', labelAr: 'المرحلة الثانوية', labelEn: 'High School' },
  { id: 'certificates', labelAr: 'شهادات التكريم', labelEn: 'Honor Certificates' },
  { id: 'grades', labelAr: 'درجاتي ونتائجي الدراسية', labelEn: 'Grades & Results' },
  { id: 'football', labelAr: 'صور كرة القدم', labelEn: 'Football Photos' },
  { id: 'academy24', labelAr: 'صور أكاديمية 24', labelEn: 'Academy 24' },
  { id: 'league_medal', labelAr: 'ميدالية الدوري', labelEn: 'League Medal' },
  { id: 'judo', labelAr: 'صور الجودو', labelEn: 'Judo Photos' },
  { id: 'hail_championship', labelAr: 'صور بطولة حائل', labelEn: 'Hail Championship' },
  { id: 'sports_medals', labelAr: 'الميداليات والشهادات الرياضية', labelEn: 'Sports Medals & Certs' },
];
