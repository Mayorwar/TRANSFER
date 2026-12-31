import React, { useState, useEffect } from 'react';
import {
  ArrowUpRight,
  Mail,
  Lock,
  User,
  Phone,
  ShieldCheck,
  Eye,
  EyeOff,
  CheckCircle2,
  ScanFace,
  TrendingUp,
  Headset,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AuthFlow: React.FC<{ onOpenSupport?: () => void }> = ({ onOpenSupport }) => {
  const { authStage, setAuthStage, signupUser, loginUser, lastSignedUpIdentifier } = useApp();
  const isSignup = authStage === 'signup';

  const [identifier, setIdentifier] = useState(lastSignedUpIdentifier || '');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPw, setShowLoginPw] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [bvn, setBvn] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [showSignupPw, setShowSignupPw] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justSignedUp, setJustSignedUp] = useState(false);

  useEffect(() => {
    if (lastSignedUpIdentifier) {
      setIdentifier(lastSignedUpIdentifier);
    }
  }, [lastSignedUpIdentifier]);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await signupUser({
      fullName,
      email,
      phone,
      bvn,
      password: signupPassword,
    });
    setSubmitting(false);
    if (res.ok) {
      setJustSignedUp(true);
      setLoginPassword('');
      setFullName('');
      setEmail('');
      setPhone('');
      setBvn('');
      setSignupPassword('');
    } else {
      setError(res.error || 'Could not complete signup');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await loginUser({
      identifier,
      password: loginPassword,
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Invalid credentials');
    }
  };

  return (
    <div className="flex flex-1 flex-col justify-between px-5 pt-6 pb-6">
      <div className="space-y-4.5">
        {/* Executive Obsidian & Deep Crimson Brand Card */}
        <div className="tf-auth-hero relative overflow-hidden rounded-[24px] p-5.5 text-white">
          <div className="pointer-events-none absolute -top-16 -right-14 h-44 w-44 rounded-full border border-white/[0.06]" />
          <div className="pointer-events-none absolute right-6 bottom-0 h-px w-28 bg-gradient-to-r from-transparent via-red-500/50 to-transparent" />

          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-b from-[#B91C1C] to-[#7F1D1D] text-white shadow-sm ring-1 ring-white/15">
                <ArrowUpRight className="h-5 w-5 stroke-[2.5]" />
              </div>
              <div>
                <h1 className="font-display text-[15px] font-extrabold leading-none tracking-[0.18em] text-white">
                  TRANSFER
                </h1>
                <p className="mt-1 text-[10.5px] font-medium tracking-wide text-zinc-400">
                  Private Digital Banking
                </p>
              </div>
            </div>
            <span className="rounded-lg border border-white/12 bg-white/[0.06] px-2.5 py-1 font-mono-code text-[10px] font-semibold tracking-wider text-zinc-200">
              NGN • LIVE
            </span>
          </div>

          <div className="relative mt-5">
            <p className="font-display text-[21px] font-bold leading-[1.2] tracking-tight text-white">
              {isSignup ? 'Precision banking, built on trust.' : 'Sign in to your private vault.'}
            </p>
            <div className="mt-3.5 flex items-center gap-4 border-t border-white/[0.08] pt-3 text-[11px] font-medium text-zinc-300">
              <span className="inline-flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-red-400" />
                ₦3,000 Opening Credit
              </span>
              <span className="h-3 w-px bg-white/15" />
              <span className="inline-flex items-center gap-1.5">
                <ScanFace className="h-3.5 w-3.5 text-red-400" />
                Face Biometrics
              </span>
            </div>
          </div>
        </div>

        {/* Clean Architectural Segmented Control */}
        <div className="grid grid-cols-2 gap-1 rounded-xl border border-black/[0.06] bg-white p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => {
              setAuthStage('login');
              setError(null);
            }}
            className={`rounded-lg py-2.5 text-[12.5px] font-bold transition ${
              !isSignup
                ? 'bg-[#0B0B0E] text-white shadow-2xs'
                : 'text-[#5A5A66] hover:text-[#0B0B0E]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthStage('signup');
              setError(null);
              setJustSignedUp(false);
            }}
            className={`rounded-lg py-2.5 text-[12.5px] font-bold transition ${
              isSignup
                ? 'bg-[#0B0B0E] text-white shadow-2xs'
                : 'text-[#5A5A66] hover:text-[#0B0B0E]'
            }`}
          >
            Open Account
          </button>
        </div>

        {!isSignup && justSignedUp && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/80 p-3.5 text-[12px] text-[#450A0A]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#991B1B]" />
            <div>
              <p className="font-bold">Account ready with ₦3,000.00</p>
              <p className="mt-0.5 text-[11.5px] text-[#991B1B]">
                Sign in below to complete Face Verification and access your wallet.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50/80 px-3.5 py-2.5 text-[12px] font-semibold text-[#991B1B]">
            {error}
          </div>
        )}

        {/* ==================== LOGIN FORM ==================== */}
        {!isSignup && (
          <form onSubmit={handleLogin} className="tf-card space-y-4 p-5">
            <div>
              <label className="text-[11px] font-semibold tracking-wide text-[#5A5A66] uppercase">
                Email or Phone
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="you@example.com or 08031234567"
                  className="tf-input w-full rounded-xl border border-zinc-200 bg-[#F8F7F7] py-2.5 pr-3 pl-10 text-[13px] font-medium text-[#0B0B0E]"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold tracking-wide text-[#5A5A66] uppercase">
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type={showLoginPw ? 'text' : 'password'}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="tf-input w-full rounded-xl border border-zinc-200 bg-[#F8F7F7] py-2.5 pr-10 pl-10 text-[13px] font-medium text-[#0B0B0E]"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPw((v) => !v)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-400 hover:text-[#0B0B0E]"
                  aria-label="Toggle password visibility"
                >
                  {showLoginPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2.5 rounded-xl border border-black/[0.06] bg-[#F8F7F7] px-3 py-2.5 text-[11px] font-medium text-[#5A5A66]">
              <ScanFace className="h-4 w-4 shrink-0 text-[#991B1B]" />
              <span>Biometric face verification completes automatically after login.</span>
            </div>

            <button
              type="submit"
              disabled={submitting || !identifier.trim() || !loginPassword}
              className="tf-btn-primary w-full rounded-xl py-3.5 text-[13.5px] font-bold tracking-wide text-white disabled:opacity-45"
            >
              {submitting ? 'Verifying Credentials...' : 'Continue to Face Verification'}
            </button>

            <div className="border-t border-zinc-100 pt-3 text-center">
              <button
                type="button"
                onClick={() => {
                  setAuthStage('signup');
                  setError(null);
                }}
                className="text-[12px] font-medium text-[#5A5A66] hover:text-[#0B0B0E]"
              >
                New to TRANSFER? <span className="font-bold text-[#991B1B]">Open an account</span>
              </button>
            </div>
          </form>
        )}

        {/* ==================== SIGN UP FORM ==================== */}
        {isSignup && (
          <form onSubmit={handleSignup} className="tf-card space-y-3.5 p-5">
            <div>
              <label className="text-[11px] font-semibold tracking-wide text-[#5A5A66] uppercase">
                Full Name
              </label>
              <div className="relative mt-1">
                <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Tunde Adebayo"
                  className="tf-input w-full rounded-xl border border-zinc-200 bg-[#F8F7F7] py-2.5 pr-3 pl-10 text-[13px] font-medium text-[#0B0B0E]"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold tracking-wide text-[#5A5A66] uppercase">
                Email Address
              </label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tunde@example.com"
                  className="tf-input w-full rounded-xl border border-zinc-200 bg-[#F8F7F7] py-2.5 pr-3 pl-10 text-[13px] font-medium text-[#0B0B0E]"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold tracking-wide text-[#5A5A66] uppercase">
                Telephone Number
              </label>
              <div className="relative mt-1">
                <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 08031234567 or +2348031234567"
                  className="tf-input font-mono-code w-full rounded-xl border border-zinc-200 bg-[#F8F7F7] py-2.5 pr-3 pl-10 text-[13px] font-semibold text-[#0B0B0E]"
                />
              </div>
              {(() => {
                const digits = phone.replace(/\D/g, '');
                if (digits.length >= 10) {
                  const previewAcct = digits.slice(-10);
                  return (
                    <div className="mt-1.5 flex items-center justify-between rounded-lg border border-red-200 bg-red-50/70 px-3 py-1.5 text-[11px]">
                      <span className="font-medium text-[#7F1D1D]">Your Account Number:</span>
                      <span className="font-mono-code font-extrabold tracking-wider text-[#0B0B0E]">
                        {previewAcct}
                      </span>
                    </div>
                  );
                }
                return (
                  <p className="mt-1 text-[10.5px] font-medium text-[#5A5A66]">
                    Last 10 digits of your telephone number will become your TRANSFER account number.
                  </p>
                );
              })()}
            </div>

            <div>
              <label className="text-[11px] font-semibold tracking-wide text-[#5A5A66] uppercase">
                BVN (Optional)
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={11}
                value={bvn}
                onChange={(e) => setBvn(e.target.value.replace(/\D/g, '').slice(0, 11))}
                placeholder="11-digit BVN"
                className="tf-input font-mono-code mt-1 w-full rounded-xl border border-zinc-200 bg-[#F8F7F7] px-3.5 py-2.5 text-[12.5px] font-medium text-[#0B0B0E]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold tracking-wide text-[#5A5A66] uppercase">
                  Password
                </label>
                {signupPassword.length > 0 && (
                  <span
                    className={`text-[10.5px] font-bold ${
                      signupPassword.length >= 8
                        ? 'text-[#991B1B]'
                        : signupPassword.length >= 6
                        ? 'text-amber-700'
                        : 'text-[#B91C1C]'
                    }`}
                  >
                    {signupPassword.length >= 8
                      ? 'Strong ✓'
                      : signupPassword.length >= 6
                      ? 'Good'
                      : `${6 - signupPassword.length} more chars`}
                  </span>
                )}
              </div>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type={showSignupPw ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="tf-input w-full rounded-xl border border-zinc-200 bg-[#F8F7F7] py-2.5 pr-10 pl-10 text-[13px] font-medium text-[#0B0B0E]"
                />
                <button
                  type="button"
                  onClick={() => setShowSignupPw((v) => !v)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-400 hover:text-[#0B0B0E]"
                  aria-label="Toggle signup password visibility"
                >
                  {showSignupPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={
                submitting ||
                !fullName.trim() ||
                !email.trim() ||
                phone.replace(/\D/g, '').length < 10 ||
                signupPassword.length < 6
              }
              className="tf-btn-primary mt-1 w-full rounded-xl py-3.5 text-[13.5px] font-bold tracking-wide text-white disabled:opacity-45"
            >
              {submitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>
        )}
      </div>

      {/* Customer Service + Institutional Footer */}
      <div className="mt-5 space-y-3">
        {onOpenSupport && (
          <button
            type="button"
            onClick={onOpenSupport}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-black/[0.08] bg-white py-2.5 text-[12px] font-bold text-[#0B0B0E] shadow-2xs transition hover:border-[#991B1B]/40 hover:bg-red-50/40 active:scale-[0.99]"
          >
            <Headset className="h-4 w-4 text-[#991B1B]" />
            Need Help? Chat with 24/7 AI Customer Service
          </button>
        )}
        <div className="flex items-center justify-center gap-1.5 text-[10.5px] font-semibold tracking-wider text-[#5A5A66] uppercase">
          <ShieldCheck className="h-3.5 w-3.5 text-[#991B1B]" />
          <span>CBN Licensed • NDIC Insured • 256-Bit Encrypted</span>
        </div>
      </div>
    </div>
  );
};
