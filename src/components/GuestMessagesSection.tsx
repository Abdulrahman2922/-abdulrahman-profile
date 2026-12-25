import React, { useEffect, useState } from 'react';
import { CheckCircle2, MessageSquare, Send } from 'lucide-react';
import { loadApprovedGuestMessages, submitGuestMessage } from '../lib/siteRepository';
import { GuestMessage, Language, SiteSection } from '../types/site';
import { Reveal } from './Reveal';

interface GuestMessagesSectionProps {
  section: SiteSection;
  lang: Language;
}

const COOLDOWN_KEY = 'amh_last_msg_ts';
const COOLDOWN_MS = 30_000;

export const GuestMessagesSection: React.FC<GuestMessagesSectionProps> = ({ section, lang }) => {
  const isAr = lang === 'ar';
  const [approvedMessages, setApprovedMessages] = useState<GuestMessage[]>([]);
  const [senderName, setSenderName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [message, setMessage] = useState('');
  const [websiteTrap, setWebsiteTrap] = useState(''); // Honeypot spam trap
  const [submitting, setSubmitting] = useState(false);
  const [submittedOk, setSubmittedOk] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    loadApprovedGuestMessages().then((list) => {
      if (active) setApprovedMessages(list);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmittedOk(false);

    // Silent honeypot rejection for automated bots
    if (websiteTrap.trim().length > 0) {
      setSubmittedOk(true);
      setSenderName('');
      setRelationship('');
      setMessage('');
      return;
    }

    const lastTs = Number(localStorage.getItem(COOLDOWN_KEY) || '0');
    if (Date.now() - lastTs < COOLDOWN_MS) {
      setErrorMsg(
        isAr
          ? 'يُرجى الانتظار قليلًا قبل إرسال رسالة أخرى.'
          : 'Please wait a moment before sending another message.'
      );
      return;
    }

    const cleanName = senderName.trim();
    const cleanMsg = message.trim();
    if (!cleanName) {
      setErrorMsg(isAr ? 'يُرجى كتابة اسمك.' : 'Please enter your name.');
      return;
    }
    if (cleanMsg.length < 3) {
      setErrorMsg(
        isAr
          ? 'يُرجى كتابة رسالة لا تقل عن 3 أحرف.'
          : 'Please write a message of at least 3 characters.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await submitGuestMessage({
        senderName: cleanName,
        relationship: relationship.trim(),
        message: cleanMsg,
      });
      localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
      setSenderName('');
      setRelationship('');
      setMessage('');
      setSubmittedOk(true);
    } catch {
      setErrorMsg(
        isAr
          ? 'تعذّر إرسال الرسالة الآن. يُرجى المحاولة بعد قليل.'
          : 'Could not send your message right now. Please try again shortly.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id={section.id} className="py-20 md:py-28 bg-[#f2efe8] text-[#0f1b2d]">
      <div className="max-w-5xl mx-auto px-6">
        <Reveal className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs md:text-sm font-medium tracking-wide text-[#8c6b2e] mb-3">
            {isAr ? section.kickerAr : section.kickerEn || section.kickerAr}
          </p>
          <h2 className="font-display font-bold text-3xl md:text-4xl lg:text-[2.6rem] text-[#0a1628] leading-[1.2] [text-wrap:balance]">
            {isAr ? section.titleAr : section.titleEn || section.titleAr}
          </h2>
          {section.subtitleAr && (
            <p className="mt-4 text-base text-[#4d596b] leading-[1.8]">
              {isAr ? section.subtitleAr : section.subtitleEn || section.subtitleAr}
            </p>
          )}
        </Reveal>

        {/* Approved public messages (only messages explicitly approved by owner) */}
        {approvedMessages.length > 0 && (
          <Reveal className="mb-12">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {approvedMessages.map((msg) => (
                <article
                  key={msg.id}
                  className="p-6 bg-white border border-[#0a1628]/10 flex flex-col justify-between gap-4"
                >
                  <p className="text-sm md:text-base text-[#243247] leading-[1.9] whitespace-pre-wrap">
                    «{msg.message}»
                  </p>
                  <div className="pt-3 border-t border-[#0a1628]/8 flex items-baseline justify-between gap-3">
                    <p className="font-display font-bold text-base text-[#0a1628]">
                      {msg.senderName}
                    </p>
                    {msg.relationship && (
                      <p className="text-xs text-[#8c6b2e]">{msg.relationship}</p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </Reveal>
        )}

        {/* Message Submission Form — arrives privately in Admin Panel inbox */}
        <Reveal delay={1}>
          <form
            onSubmit={handleSubmit}
            className="max-w-2xl mx-auto p-7 md:p-10 bg-white border border-[#0a1628]/10 shadow-sm space-y-5"
          >
            <div className="flex items-center gap-2.5 text-[#0a1628] pb-3 border-b border-[#0a1628]/8">
              <MessageSquare size={18} className="text-[#c6a15b]" />
              <h3 className="font-display text-xl font-bold">
                {isAr ? 'اترك كلمة لعبدالرحمن' : 'Leave a Note for Abdulrahman'}
              </h3>
            </div>

            {/* Honeypot hidden input for bots */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={websiteTrap}
              onChange={(e) => setWebsiteTrap(e.target.value)}
              className="hidden"
              aria-hidden="true"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#0a1628] mb-1.5">
                  {isAr ? 'الاسم *' : 'Your Name *'}
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder={isAr ? 'اكتب اسمك' : 'Enter your name'}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#faf9f6] border border-[#0a1628]/15 text-[#0a1628] placeholder-[#5b6678]/60 focus:border-[#c6a15b] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0a1628] mb-1.5">
                  {isAr ? 'الصفة أو القرابة (اختياري)' : 'Relationship (optional)'}
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  placeholder={isAr ? 'مثال: صديق، معلم، قريب' : 'e.g. Friend, Teacher, Family'}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#faf9f6] border border-[#0a1628]/15 text-[#0a1628] placeholder-[#5b6678]/60 focus:border-[#c6a15b] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-[#0a1628]">
                  {isAr ? 'رسالتك *' : 'Your Message *'}
                </label>
                <span className="text-[11px] text-[#5b6678] tabular-nums">
                  {message.length}/800
                </span>
              </div>
              <textarea
                rows={4}
                required
                minLength={3}
                maxLength={800}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  isAr
                    ? 'اكتب كلمة تشجيع أو ذكرى جميلة...'
                    : 'Write a kind word or encouragement...'
                }
                className="w-full px-3.5 py-2.5 text-sm bg-[#faf9f6] border border-[#0a1628]/15 text-[#0a1628] placeholder-[#5b6678]/60 focus:border-[#c6a15b] focus:outline-none resize-y"
              />
            </div>

            {errorMsg && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 px-3.5 py-2.5">
                {errorMsg}
              </p>
            )}

            {submittedOk && (
              <div className="flex items-start gap-2.5 text-xs text-[#0a1628] bg-[#f7f2e7] border border-[#c6a15b]/50 px-4 py-3">
                <CheckCircle2 size={16} className="text-[#8c6b2e] shrink-0 mt-0.5" />
                <span>
                  {isAr
                    ? 'شكرًا لك! وصلت رسالتك إلى عبدالرحمن مباشرة وستظهر هنا بعد موافقته عليها بإذن الله.'
                    : 'Thank you! Your message has been sent privately to Abdulrahman and will appear here once approved.'}
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <p className="text-[11px] text-[#5b6678]">
                {isAr
                  ? 'تُرسل الرسالة مباشرة إلى لوحة الإدارة الخاصة ولا تُنشر إلا بعد المراجعة.'
                  : 'Sent directly to the owner inbox; published only after review.'}
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-7 py-3 text-xs font-semibold bg-[#0a1628] text-[#e2c891] hover:bg-[#132642] transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Send size={14} />
                <span>
                  {submitting
                    ? isAr
                      ? 'جارٍ الإرسال...'
                      : 'Sending...'
                    : isAr
                      ? 'إرسال الرسالة'
                      : 'Send Message'}
                </span>
              </button>
            </div>
          </form>
        </Reveal>
      </div>
    </section>
  );
};
