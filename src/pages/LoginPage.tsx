import { FormEvent, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  KeyRound,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import {
  ConfirmationResult,
  GoogleAuthProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
} from 'firebase/auth';
import { auth } from '../lib/firebase';

declare global {
  interface Window {
    recaptchaVerifier?: RecaptchaVerifier;
  }
}

export function LoginPage() {
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const recaptchaContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  useEffect(() => {
    return () => {
      if (window.recaptchaVerifier) {
        try {
          window.recaptchaVerifier.clear();
        } catch {
          // ignore cleanup errors
        }
        window.recaptchaVerifier = undefined;
      }
    };
  }, []);

  const setupRecaptcha = () => {
    if (window.recaptchaVerifier) {
      try {
        window.recaptchaVerifier.clear();
      } catch {
        // ignore
      }
      window.recaptchaVerifier = undefined;
    }
    const container = recaptchaContainerRef.current;
    if (!container) return null;
    const verifier = new RecaptchaVerifier(auth, container, { size: 'invisible' });
    window.recaptchaVerifier = verifier;
    return verifier;
  };

  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleaned = phoneDigits.replace(/\D/g, '');
    if (cleaned.length < 7 || cleaned.length > 15) {
      setError('Please enter a valid mobile number.');
      return;
    }

    const fullNumber = `${countryCode}${cleaned}`;
    setLoading(true);
    try {
      const verifier = setupRecaptcha();
      if (!verifier) {
        setError('Verification widget failed to initialize. Please reload the page.');
        return;
      }
      const result = await signInWithPhoneNumber(auth, fullNumber, verifier);
      setConfirmation(result);
      setStep('otp');
      setCooldown(30);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setError(
          'Phone OTP sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Phone). You can enable it there or use Google Sign-In below right now.'
        );
      } else if (code === 'auth/invalid-phone-number') {
        setError('Invalid phone number format. Check the country code and digits.');
      } else if (code === 'auth/too-many-requests') {
        setError('Too many OTP attempts from this device. Please wait and try again.');
      } else {
        setError((err as Error).message || 'Could not send OTP right now.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!confirmation) {
      setError('Please request an OTP first.');
      setStep('phone');
      return;
    }
    const code = otpCode.replace(/\D/g, '');
    if (code.length < 6) {
      setError('Enter the 6-digit verification code sent to your mobile.');
      return;
    }

    setLoading(true);
    try {
      await confirmation.confirm(code);
    } catch (err) {
      const codeErr = (err as { code?: string })?.code || '';
      if (codeErr === 'auth/invalid-verification-code') {
        setError('Incorrect OTP code. Please check the SMS and try again.');
      } else if (codeErr === 'auth/code-expired') {
        setError('This OTP expired. Please request a new code.');
      } else {
        setError((err as Error).message || 'OTP verification failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code !== 'auth/popup-closed-by-user') {
        setError((err as Error).message || 'Google sign-in failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-12">
      <div ref={recaptchaContainerRef} />
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="cyber-glass w-full max-w-[440px] rounded-2xl p-7 sm:p-9"
      >
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/35 bg-cyan-400/10 text-cyan-300 shadow-[0_0_24px_rgba(0,229,255,0.18)]">
            <ShieldCheck className="h-8 w-8" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-white sm:text-3xl">
            Cyber Suraksha
          </h1>
          <p className="mt-1.5 text-sm text-slate-300">
            Verify your mobile number with a one-time password to access instant threat checks and alerts.
          </p>
        </div>

        {step === 'phone' ? (
          <form onSubmit={handleSendOtp} className="mt-7 space-y-4">
            <div>
              <label htmlFor="mobile-number" className="block text-xs font-medium text-slate-300">
                Mobile Number
              </label>
              <div className="mt-1.5 flex gap-2">
                <select
                  aria-label="Country code"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="rounded-xl border border-slate-700 bg-[#07111F] px-3 py-3 text-sm font-mono text-white focus:border-cyan-400 focus:outline-none"
                >
                  <option value="+91">+91</option>
                  <option value="+1">+1</option>
                  <option value="+44">+44</option>
                  <option value="+65">+65</option>
                  <option value="+971">+971</option>
                </select>
                <div className="relative flex-1">
                  <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="mobile-number"
                    type="tel"
                    inputMode="numeric"
                    required
                    value={phoneDigits}
                    onChange={(e) => setPhoneDigits(e.target.value)}
                    placeholder="9876543210"
                    className="w-full rounded-xl border border-slate-700 bg-[#07111F] py-3 pl-9 pr-3 font-mono text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>
              <p className="mt-1.5 text-[11px] text-slate-400">
                We only ask for your mobile number for OTP login — no extra personal details required.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 py-3.5 text-sm font-bold text-[#07111F] transition-all hover:bg-cyan-300 disabled:opacity-60 cursor-pointer"
            >
              {loading ? 'Sending OTP...' : 'Send Verification OTP'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-7 space-y-4">
            <div>
              <label htmlFor="otp-code" className="block text-xs font-medium text-slate-300">
                Enter 6-Digit OTP sent to{' '}
                <span className="font-mono text-cyan-300">
                  {countryCode} {phoneDigits}
                </span>
              </label>
              <div className="relative mt-1.5">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="otp-code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="123456"
                  className="w-full rounded-xl border border-slate-700 bg-[#07111F] py-3 pl-9 pr-3 font-mono text-lg tracking-widest text-white placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-cyan-400 py-3.5 text-sm font-bold text-[#07111F] hover:bg-cyan-300 disabled:opacity-60 cursor-pointer"
            >
              {loading ? 'Verifying...' : 'Verify OTP & Enter Dashboard'}
            </button>

            <div className="flex items-center justify-between text-xs text-slate-400">
              <button
                type="button"
                onClick={() => {
                  setStep('phone');
                  setOtpCode('');
                  setError(null);
                }}
                className="hover:text-cyan-300 cursor-pointer"
              >
                Change number
              </button>
              <button
                type="button"
                disabled={cooldown > 0 || loading}
                onClick={handleSendOtp}
                className="hover:text-cyan-300 disabled:opacity-50 cursor-pointer"
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
              </button>
            </div>
          </form>
        )}

        <div className="my-6 flex items-center gap-3 text-xs text-slate-500">
          <div className="h-px flex-1 bg-slate-800" />
          <span>or</span>
          <div className="h-px flex-1 bg-slate-800" />
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleSignIn}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#0D1B2A]/90 py-3 text-sm font-semibold text-slate-100 transition-colors hover:border-cyan-400/50 hover:text-white disabled:opacity-60 cursor-pointer"
        >
          Continue with Google
        </button>
      </motion.div>
    </div>
  );
}
