import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, Share2, X } from 'lucide-react';
import { Language, SiteConfig } from '../types/site';

interface ShareCardModalProps {
  config: SiteConfig;
  lang: Language;
  onClose: () => void;
}

export const ShareCardModal: React.FC<ShareCardModalProps> = ({ config, lang, onClose }) => {
  const isAr = lang === 'ar';
  const [copied, setCopied] = useState(false);

  const shareUrl = useMemo(() => {
    try {
      const url = new URL(window.location.href);
      url.hash = '';
      url.search = '';
      return url.toString();
    } catch {
      return window.location.origin;
    }
  }, []);

  const name = isAr ? config.ownerNameAr : config.ownerNameEn || config.ownerNameAr;
  const tagline = isAr ? config.taglineAr : config.taglineEn || config.taglineAr;

  const whatsappText = isAr
    ? `السيرة الذاتية التفاعلية لـ ${name} — ${tagline}\n${shareUrl}`
    : `${name} — ${tagline}\n${shareUrl}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: name,
          text: tagline,
          url: shareUrl,
        });
      } catch {
        // User canceled share sheet
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#040a14]/85 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        dir={isAr ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#0a1628] text-white border border-[#c6a15b]/45 p-7 md:p-8 relative"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={isAr ? 'إغلاق' : 'Close'}
          className="absolute top-4 end-4 p-2 text-white/60 hover:text-[#e2c891] transition-colors cursor-pointer"
        >
          <X size={18} />
        </button>

        <div className="text-center mb-6">
          <p className="text-xs text-[#e2c891] mb-2">
            {isAr ? 'بطاقة مشاركة السيرة' : 'Share Biography Card'}
          </p>
          <h3 className="font-display text-2xl font-bold text-white">{name}</h3>
          <p className="text-xs text-white/65 mt-1">{tagline}</p>
        </div>

        {/* Crisp QR code plate on pure white for reliable scanning */}
        <div className="bg-white p-5 w-fit mx-auto mb-5 shadow-sm">
          <QRCodeSVG
            value={shareUrl}
            size={184}
            bgColor="#ffffff"
            fgColor="#0a1628"
            level="M"
          />
        </div>

        <p className="text-center text-xs text-white/60 mb-6">
          {isAr
            ? 'امسح الرمز بكاميرا الجوال لفتح الموقع مباشرة، أو انسخ الرابط للمشاركة.'
            : 'Scan with a phone camera to open the biography directly, or copy the link.'}
        </p>

        <div className="space-y-2.5">
          <div className="flex items-center gap-2 bg-[#101f36] border border-white/15 px-3 py-2">
            <span dir="ltr" className="flex-1 text-xs text-white/80 truncate font-mono-num">
              {shareUrl}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#c6a15b] text-[#0a1628] hover:bg-[#e2c891] transition-colors shrink-0 cursor-pointer"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              <span>
                {copied ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ' : 'Copy'}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#132642] border border-[#c6a15b]/35 text-[#e2c891] hover:border-[#e2c891] transition-colors"
            >
              <Share2 size={14} />
              <span>{isAr ? 'مشاركة عبر واتساب' : 'Share on WhatsApp'}</span>
            </a>

            {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium bg-white/5 border border-white/15 text-white/85 hover:border-[#c6a15b]/50 transition-colors cursor-pointer"
              >
                <Share2 size={14} />
                <span>{isAr ? 'خيارات المشاركة' : 'More Options'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
