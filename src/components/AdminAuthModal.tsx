import React, { useEffect, useState } from 'react';
import { signInWithPopup, signOut } from 'firebase/auth';
import { Lock, ShieldCheck, X } from 'lucide-react';
import { auth, googleProvider, isOwnerSession, OWNER_EMAIL } from '../lib/firebase';
import {
  generateSaltHex,
  hashPinPbkdf2,
  PIN_PBKDF2_ITERATIONS,
  verifyPinPbkdf2,
} from '../lib/pinCrypto';
import { getPinConfig, savePinConfig } from '../lib/siteRepository';

interface AdminAuthModalProps {
  onClose: () => void;
  onAuthenticated: (envSessionToken: string | null) => void;
}

type Stage = 'checking' | 'google_login' | 'wrong_account' | 'setup_pin' | 'verify_pin';

export const AdminAuthModal: React.FC<AdminAuthModalProps> = ({
  onClose,
  onAuthenticated,
}) => {
  const [stage, setStage] = useState<Stage>('checking');
  const [envPinMode, setEnvPinMode] = useState(false);
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [lockUntil, setLockUntil] = useState(0);

  const checkStatus = async () => {
    setStage('checking');
    setError('');

    let envConfigured = false;
    try {
      const res = await fetch('/api/admin/pin-status');
      if (res.ok) {
        const data = (await res.json()) as { envPinConfigured?: boolean };
        envConfigured = Boolean(data.envPinConfigured);
      }
    } catch {
      envConfigured = false;
    }
    setEnvPinMode(envConfigured);

    if (!auth.currentUser) {
      setStage('google_login');
      return;
    }
    if (!isOwnerSession()) {
      setStage('wrong_account');
      return;
    }

    if (envConfigured) {
      setStage('verify_pin');
      return;
    }

    try {
      const pinDoc = await getPinConfig();
      setStage(pinDoc ? 'verify_pin' : 'setup_pin');
    } catch {
      setError('تعذر التحقق من إعدادات الحماية. تأكد من الاتصال بالإنترنت.');
      setStage('google_login');
    }
  };

  useEffect(() => {
    checkStatus();
  }, []);

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError('');
    try {
      await signInWithPopup(auth, googleProvider);
      await checkStatus();
    } catch (err) {
      console.warn('Google sign-in cancelled or failed:', err);
      setError('لم يكتمل تسجيل الدخول بحساب Google.');
    } finally {
      setBusy(false);
    }
  };

  const handleSwitchAccount = async () => {
    setBusy(true);
    await signOut(auth);
    setBusy(false);
    setStage('google_login');
  };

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
      const saltHex = generateSaltHex(16);
      const pinHash = await hashPinPbkdf2(pin, saltHex, PIN_PBKDF2_ITERATIONS);
      await savePinConfig({
        pinHash,
        pinSalt: saltHex,
        iterations: PIN_PBKDF2_ITERATIONS,
      });
      onAuthenticated(null);
    } catch {
      setError('تعذر حفظ الرمز السري. حاول مرة أخرى.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (Date.now() < lockUntil) {
      const remain = Math.ceil((lockUntil - Date.now()) / 1000);
      setError(`تم إيقاف المحاولات مؤقتًا. حاول بعد ${remain} ثانية.`);
      return;
    }
    if (!/^\d{4}$/.test(pin)) {
      setError('أدخل 4 أرقام صحيحة.');
      return;
    }

    setBusy(true);
    try {
      if (envPinMode) {
        const res = await fetch('/api/admin/pin-verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pin }),
        });
        const data = (await res.json()) as {
          verified?: boolean;
          token?: string;
          error?: string;
          attemptsRemaining?: number;
          retryAfterSec?: number;
        };
        if (res.ok && data.verified) {
          onAuthenticated(data.token || null);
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
        return;
      }

      const pinDoc = await getPinConfig();
      if (!pinDoc) {
        setStage('setup_pin');
        return;
      }
      const ok = await verifyPinPbkdf2(
        pin,
        pinDoc.pinHash,
        pinDoc.pinSalt,
        pinDoc.iterations
      );
      if (ok) {
        setAttempts(0);
        onAuthenticated(null);
      } else {
        const next = attempts + 1;
        setAttempts(next);
        setPin('');
        if (next >= 5) {
          setLockUntil(Date.now() + 30000);
          setAttempts(0);
          setError('تم قفل الإدخال مؤقتًا لمدة 30 ثانية.');
        } else {
          setError(`الرمز السري غير صحيح. المحاولات المتبقية: ${5 - next}`);
        }
      }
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
            {stage === 'setup_pin' || stage === 'verify_pin' ? (
              <ShieldCheck size={22} className="text-[#c6a15b]" />
            ) : (
              <Lock size={20} className="text-[#c6a15b]" />
            )}
          </div>
          <h2 className="font-display text-2xl text-white">
            {stage === 'setup_pin'
              ? 'تعيين رمز الدخول'
              : stage === 'verify_pin'
                ? 'أدخل الرمز السري'
                : 'بوابة المالك'}
          </h2>
          <p className="text-xs text-white/60 mt-1.5 leading-relaxed">
            {stage === 'setup_pin'
              ? 'اختر رمزًا سريًا من 4 أرقام لحماية لوحة التحكم (يُحفظ مشفرًا).'
              : stage === 'verify_pin'
                ? 'مخصص لمالك الموقع فقط.'
                : 'يلزم التحقق من هوية المالك أولًا لضمان أمان البيانات.'}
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

        {stage === 'google_login' && (
          <div className="space-y-3">
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleSignIn}
              className="w-full py-3 bg-[#c6a15b] hover:bg-[#e2c891] text-[#0a1628] font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
            >
              {busy ? 'جارٍ تسجيل الدخول...' : 'التحقق عبر حساب Google'}
            </button>
            <p className="text-[11px] text-white/45 text-center leading-relaxed">
              تتم حماية جميع التعديلات بقواعد أمان الخادم المرتبطة بحساب المالك المعتمد.
            </p>
          </div>
        )}

        {stage === 'wrong_account' && (
          <div className="space-y-4 text-center">
            <p className="text-xs text-white/75 leading-relaxed">
              الحساب الحالي غير مخوّل لتعديل الموقع. يُرجى تسجيل الدخول بحساب المالك ({OWNER_EMAIL}).
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={handleSwitchAccount}
              className="w-full py-2.5 bg-[#c6a15b] hover:bg-[#e2c891] text-[#0a1628] font-semibold text-sm cursor-pointer"
            >
              تبديل الحساب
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
              {busy ? 'جارٍ التشفير والحفظ...' : 'حفظ الرمز والدخول'}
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
