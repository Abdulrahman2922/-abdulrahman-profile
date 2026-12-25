import React, { useEffect, useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';

interface AdminAuthModalProps {
  onClose: () => void;
  onAuthenticated: (sessionToken: string | null) => void;
}

type Stage = 'checking' | 'setup_pin' | 'verify_pin';

export const AdminAuthModal: React.FC<AdminAuthModalProps> = ({
  onClose,
  onAuthenticated,
}) => {
  const [stage, setStage] = useState<Stage>('checking');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const checkStatus = async () => {
      try {
        const res = await fetch('/api/admin/pin-status');
        if (!res.ok) {
          if (active) {
            setError('تعذّر الاتصال بخادم التحقق.');
            setStage('verify_pin');
          }
          return;
        }
        const data = (await res.json()) as {
          mode?: 'env_pin' | 'claimed_pin' | 'setup_required';
          pinConfigured?: boolean;
        };
        if (!active) return;
        setStage(data.pinConfigured ? 'verify_pin' : 'setup_pin');
      } catch {
        if (active) {
          setError('تعذّر الاتصال بالخادم. حاول مرة أخرى.');
          setStage('verify_pin');
        }
      }
    };
    checkStatus();
    return () => {
      active = false;
    };
  }, []);

  const handleSetupPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        token?: string;
        error?: string;
      };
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
    if (!/^\d{4}$/.test(pin)) {
      setError('أدخل 4 أرقام صحيحة.');
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/admin/pin-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const data = (await res.json()) as {
        verified?: boolean;
        mode?: string;
        token?: string;
        attemptsRemaining?: number;
        retryAfterSec?: number;
      };
      if (res.ok && data.verified) {
        onAuthenticated(data.token || null);
        return;
      }
      if (data.mode === 'setup_required') {
        setPin('');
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
      setError('حدث خطأ أثناء التحقق.');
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
            {stage === 'setup_pin' ? 'تعيين الرمز السري' : 'أدخل الرمز السري'}
          </h2>
          <p className="text-xs text-white/60 mt-1.5 leading-relaxed">
            {stage === 'setup_pin'
              ? 'اختر رمزًا سريًا من 4 أرقام لحماية لوحة التحكم (يُحفظ مشفرًا).'
              : 'مخصص لمالك الموقع فقط.'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 text-xs text-[#ffd2d2] bg-red-950/50 border border-red-400/30 text-center">
            {error}
          </div>
        )}

        {stage === 'checking' && (
          <p className="text-center text-sm text-white/70 py-6">جارٍ التحقق...</p>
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
