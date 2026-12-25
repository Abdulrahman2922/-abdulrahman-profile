import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck, X } from 'lucide-react';

interface AdminAuthModalProps {
  onClose: () => void;
  onAuthenticated: (sessionToken: string | null) => void;
}

type Stage = 'checking' | 'setup_pin' | 'verify_pin' | 'unavailable';

async function readJsonSafe<T>(res: Response): Promise<T | null> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) return null;
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export const AdminAuthModal: React.FC<AdminAuthModalProps> = ({
  onClose,
  onAuthenticated,
}) => {
  const [stage, setStage] = useState<Stage>('checking');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const checkStatus = useCallback(async () => {
    setStage('checking');
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/admin/pin-status', {
        cache: 'no-store',
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
      });
      const data = await readJsonSafe<{
        mode?: 'env_pin' | 'claimed_pin' | 'setup_required';
        envPinConfigured?: boolean;
        pinConfigured?: boolean;
      }>(res);

      if (!res.ok || !data) {
        setError('خدمة التحقق غير متاحة حاليًا. أعد المحاولة بعد لحظات.');
        setStage('unavailable');
        return;
      }

      if (data.pinConfigured) {
        setStage('verify_pin');
      } else {
        setNotice(
          'إذا كنت قد نشرت الموقع للتو ولم تضبط ADMIN_PIN في الأسرار، يمكنك تعيين رمزك السري من جديد الآن.'
        );
        setStage('setup_pin');
      }
    } catch {
      setError('تعذّر الاتصال بخادم التحقق. تأكد من الاتصال وحاول مجددًا.');
      setStage('unavailable');
    }
  }, []);

  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  const handleSetupPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!/^\d{4}$/.test(pin)) {
      setError('يجب إدخال رمز سري مكوّن من 4 أرقام بالضبط.');
      return;
    }
    if (pin !== confirmPin) {
      setError('الرمزان غير متطابقين.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/admin/pin-setup', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ pin }),
      });
      const data = await readJsonSafe<{
        ok?: boolean;
        token?: string;
        error?: string;
      }>(res);

      if (!data) {
        setError('تعذّر التواصل مع خادم التحقق. أعد المحاولة.');
        return;
      }
      if (res.ok && data.ok) {
        onAuthenticated(data.token || null);
        return;
      }
      if (data.error === 'already_claimed' || data.error === 'env_pin_active') {
        setPin('');
        setConfirmPin('');
        setStage('verify_pin');
        setError('تم إعداد الرمز السري مسبقًا. أدخله الآن للدخول.');
        return;
      }
      setError('تعذّر حفظ الرمز السري. حاول مرة أخرى.');
    } catch {
      setError('حدث خطأ أثناء الاتصال بالخادم.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!/^\d{4}$/.test(pin)) {
      setError('أدخل 4 أرقام صحيحة.');
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/admin/pin-verify', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ pin }),
      });
      const data = await readJsonSafe<{
        verified?: boolean;
        mode?: string;
        token?: string;
        error?: string;
        attemptsRemaining?: number;
        retryAfterSec?: number;
      }>(res);

      if (!data) {
        setError('خدمة التحقق لم تستجب بالشكل المتوقع. أعد المحاولة.');
        setStage('unavailable');
        return;
      }
      if (res.ok && data.verified) {
        onAuthenticated(data.token || null);
        return;
      }
      if (data.mode === 'setup_required') {
        setPin('');
        setNotice(
          'لا يوجد رمز محفوظ في هذه النسخة المنشورة بعد. عيّن رمزك السري من جديد للدخول.'
        );
        setStage('setup_pin');
        return;
      }
      if (res.status === 429) {
        setError(`محاولات كثيرة. انتظر ${data.retryAfterSec || 60} ثانية.`);
      } else {
        setError(
          `الرمز السري غير صحيح.${
            typeof data.attemptsRemaining === 'number'
              ? ` المحاولات المتبقية: ${data.attemptsRemaining}`
              : ''
          }`
        );
      }
      setPin('');
    } catch {
      setError('حدث خطأ أثناء التحقق. تأكد من الاتصال وحاول مجددًا.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-[#050b14]/88 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="relative w-full max-w-sm bg-[#0a1628] border border-[#c6a15b]/35 p-8 text-white">
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute top-4 start-4 w-9 h-9 flex items-center justify-center text-white/60 hover:text-[#e2c891] cursor-pointer"
        >
          <X size={18} />
        </button>

        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 flex items-center justify-center border border-[#c6a15b]/45 bg-[#101f36] mb-4">
            <ShieldCheck size={22} className="text-[#c6a15b]" />
          </div>
          <h2 className="font-display text-2xl text-white">
            {stage === 'setup_pin'
              ? 'تعيين الرمز السري'
              : stage === 'unavailable'
                ? 'تعذّر التحقق'
                : 'أدخل الرمز السري'}
          </h2>
          <p className="text-xs text-white/60 mt-1.5 leading-relaxed">
            {stage === 'setup_pin'
              ? 'اختر رمزًا سريًا من 4 أرقام لحماية لوحة التحكم (يُحفظ مشفرًا).'
              : 'مخصص لمالك الموقع فقط.'}
          </p>
        </div>

        {notice && !error && (
          <div className="mb-4 p-3 text-xs text-[#e2c891] bg-[#101f36] border border-[#c6a15b]/30 text-center leading-relaxed">
            {notice}
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 text-xs text-[#ffd2d2] bg-red-950/50 border border-red-400/30 text-center leading-relaxed">
            {error}
          </div>
        )}

        {stage === 'checking' && (
          <p className="text-center text-sm text-white/70 py-6">جارٍ التحقق...</p>
        )}

        {stage === 'unavailable' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={checkStatus}
              className="w-full py-3 bg-[#c6a15b] hover:bg-[#e2c891] text-[#0a1628] font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw size={15} />
              <span>إعادة المحاولة</span>
            </button>
          </div>
        )}

        {stage === 'setup_pin' && (
          <form onSubmit={handleSetupPin} className="space-y-4">
            <div>
              <label className="block text-xs text-white/70 mb-1.5">الرمز السري (4 أرقام)</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="••••"
                className="w-full px-4 py-3 text-center tracking-[0.6em] font-mono-num text-xl bg-[#101f36] border border-[#c6a15b]/35 text-white focus:border-[#e2c891] focus:outline-none"
                autoFocus
              />
            </div>
            <div>
              <label className="block text-xs text-white/70 mb-1.5">تأكيد الرمز السري</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="••••"
                className="w-full px-4 py-3 text-center tracking-[0.6em] font-mono-num text-xl bg-[#101f36] border border-[#c6a15b]/35 text-white focus:border-[#e2c891] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={busy || pin.length !== 4 || confirmPin.length !== 4}
              className="w-full py-3 bg-[#c6a15b] hover:bg-[#e2c891] text-[#0a1628] font-semibold text-sm transition-colors disabled:opacity-50 cursor-pointer"
            >
              {busy ? 'جارٍ الحفظ...' : 'حفظ الرمز والدخول'}
            </button>
          </form>
        )}

        {stage === 'verify_pin' && (
          <form onSubmit={handleVerifyPin} className="space-y-4">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="••••"
              aria-label="الرمز السري من 4 أرقام"
              className="w-full px-4 py-3.5 text-center tracking-[0.65em] font-mono-num text-2xl bg-[#101f36] border border-[#c6a15b]/35 text-white focus:border-[#e2c891] focus:outline-none"
              autoFocus
            />
            <button
              type="submit"
              disabled={busy || pin.length !== 4}
              className="w-full py-3 bg-[#c6a15b] hover:bg-[#e2c891] text-[#0a1628] font-semibold text-sm transition-colors disabled:opacity-50 cursor-pointer"
            >
              {busy ? 'جارٍ التحقق...' : 'دخول'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
