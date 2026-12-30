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
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AuthFlow: React.FC = () => {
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
    <div className="flex flex-1 flex-col justify-between px-4.5 pt-5 pb-6">
      <div className="space-y-4">
        {/* Midnight Dark Blue & Slightly Yellow Brand Hero */}
        <div className="tf-auth-hero relative overflow-hidden rounded-[28px] p-5.5 text-white">
          <div className="pointer-events-none absolute -top-14 -right-12 h-44 w-44 rounded-full border border-yellow-300/18" />
          <div className="pointer-events-none absolute -top-6 -right-4 h-28 w-28 rounded-full border border-yellow-200/14" />

          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FACC15] text-[#07142B] shadow-md shadow-yellow-400/25">
                <ArrowUpRight className="h-5.5 w-5.5 stroke-[2.8]" />
              </div>
              <div>
                <h1 className="font-display text-[17px] font-extrabold leading-none tracking-[0.09em] text-white">
                  TRANSFER
                </h1>
                <p className="mt-0.5 text-[11px] font-medium text-blue-100/75">
                  Digital Banking &amp; Escrow
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-yellow-400/15 px-2.5 py-1 text-[10px] font-bold text-[#FACC15] ring-1 ring-yellow-400/30">
              <Zap className="h-3 w-3" />
              Live NGN
            </span>
          </div>

          <div className="relative mt-4">
            <p className="font-display text-[20px] font-extrabold leading-snug tracking-tight text-white">
              {isSignup ? 'Banking built for speed & trust.' : 'Welcome back to your vault.'}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10.5px] font-semibold text-white/95 ring-1 ring-white/10">
                <TrendingUp className="h-3 w-3 text-[#FACC15]" />
                ₦3,000 Welcome Credit
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10.5px] font-semibold text-white/95 ring-1 ring-white/10">
                <ScanFace className="h-3 w-3 text-[#FACC15]" />
                Face-ID Protected
              </span>
            </div>
          </div>
        </div>

        {/* Crisp Segmented Login / Sign Up Switcher */}
        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-[#0B2249]/10 p-1">
          <button
            type="button"
            onClick={() => {
              setAuthStage('login');
              setError(null);
            }}
            className={`rounded-xl py-2.5 text-[13px] font-bold transition ${
              !isSignup
                ? 'bg-[#0B2249] text-[#FACC15] shadow-xs'
                : 'text-[#0B2249]/75 hover:text-[#07142B]'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthStage('signup');
              setError(null);
              setJustSignedUp(false);
            }}
            className={`rounded-xl py-2.5 text-[13px] font-bold transition ${
              isSignup
                ? 'bg-[#0B2249] text-[#FACC15] shadow-xs'
                : 'text-[#0B2249]/75 hover:text-[#07142B]'
            }`}
          >
            Create Account
          </button>
        </div>

        {!isSignup && justSignedUp && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-[12px] text-emerald-950">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
            <div>
              <p className="font-bold">Account created with ₦3,000.00!</p>
              <p className="mt-0.5 text-[11.5px] text-emerald-800">
                Sign in below to complete Face Verification and enter your dashboard.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12px] font-semibold text-rose-700">
            {error}
          </div>
        )}

        {/* ==================== LOGIN FORM ==================== */}
        {!isSignup && (
          <form onSubmit={handleLogin} className="tf-card space-y-3.5 p-5">
            <div>
              <label className="text-[11.5px] font-semibold text-[#07142B]">Email or Phone Number</label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="you@example.com or 08031234567"
                  className="tf-input w-full rounded-xl border border-slate-200 bg-[#F3F6FB] py-2.5 pr-3 pl-10 text-[13px] text-[#07142B]"
                />
              </div>
            </div>

            <div>
              <label className="text-[11.5px] font-semibold text-[#07142B]">Password</label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showLoginPw ? 'text' : 'password'}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="tf-input w-full rounded-xl border border-slate-200 bg-[#F3F6FB] py-2.5 pr-10 pl-10 text-[13px] text-[#07142B]"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPw((v) => !v)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-[#0B2249]"
                  aria-label="Toggle password visibility"
                >
                  {showLoginPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-yellow-50/90 px-3 py-2 text-[11px] font-medium text-[#0B2249] ring-1 ring-yellow-300/40">
              <ScanFace className="h-4 w-4 shrink-0 text-[#CA8A04]" />
              <span>Quick biometric face verification unlocks your wallet after sign in.</span>
            </div>

            <button
              type="submit"
              disabled={submitting || !identifier.trim() || !loginPassword}
              className="tf-btn-primary w-full rounded-2xl py-3.5 text-[14px] font-bold text-[#FACC15] disabled:opacity-45"
            >
              {submitting ? 'Checking Credentials...' : 'Log In & Verify Face'}
            </button>

            <div className="border-t border-slate-100 pt-3 text-center">
              <button
                type="button"
                onClick={() => {
                  setAuthStage('signup');
                  setError(null);
                }}
                className="text-[12px] font-medium text-[#526480] hover:text-[#0B2249]"
              >
                New to TRANSFER? <span className="font-bold text-[#0B2249] underline decoration-yellow-400 decoration-2 underline-offset-2">Create an account</span>
              </button>
            </div>
          </form>
        )}

        {/* ==================== SIGN UP FORM ==================== */}
        {isSignup && (
          <form onSubmit={handleSignup} className="tf-card space-y-3 p-5">
            <div>
              <label className="text-[11.5px] font-semibold text-[#07142B]">Full Name</label>
              <div className="relative mt-1">
                <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Tunde Adebayo"
                  className="tf-input w-full rounded-xl border border-slate-200 bg-[#F3F6FB] py-2.5 pr-3 pl-10 text-[13px] text-[#07142B]"
                />
              </div>
            </div>

            <div>
              <label className="text-[11.5px] font-semibold text-[#07142B]">Email Address</label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tunde@example.com"
                  className="tf-input w-full rounded-xl border border-slate-200 bg-[#F3F6FB] py-2.5 pr-3 pl-10 text-[13px] text-[#07142B]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11.5px] font-semibold text-[#07142B]">Phone Number</label>
                <div className="relative mt-1">
                  <Phone className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="08031234567"
                    className="tf-input font-mono-code w-full rounded-xl border border-slate-200 bg-[#F3F6FB] py-2.5 pr-2.5 pl-8.5 text-[12.5px] text-[#07142B]"
                  />
                </div>
              </div>
              <div>
                <label className="text-[11.5px] font-semibold text-[#07142B]">BVN / NIN (Optional)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={11}
                  value={bvn}
                  onChange={(e) => setBvn(e.target.value.replace(/\D/g, '').slice(0, 11))}
                  placeholder="11-digit BVN"
                  className="tf-input font-mono-code mt-1 w-full rounded-xl border border-slate-200 bg-[#F3F6FB] px-3 py-2.5 text-[12.5px] text-[#07142B]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-[11.5px] font-semibold text-[#07142B]">Create Password</label>
                {signupPassword.length > 0 && (
                  <span
                    className={`text-[10.5px] font-bold ${
                      signupPassword.length >= 8
                        ? 'text-[#059669]'
                        : signupPassword.length >= 6
                        ? 'text-[#CA8A04]'
                        : 'text-rose-500'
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
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showSignupPw ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="tf-input w-full rounded-xl border border-slate-200 bg-[#F3F6FB] py-2.5 pr-10 pl-10 text-[13px] text-[#07142B]"
                />
                <button
                  type="button"
                  onClick={() => setShowSignupPw((v) => !v)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-[#0B2249]"
                  aria-label="Toggle signup password visibility"
                >
                  {showSignupPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !fullName.trim() || !email.trim() || !phone.trim() || signupPassword.length < 6}
              className="tf-btn-primary mt-1 w-full rounded-2xl py-3.5 text-[14px] font-bold text-[#FACC15] disabled:opacity-45"
            >
              {submitting ? 'Creating Your Account...' : 'Create Free Account'}
            </button>
          </form>
        )}
      </div>

      {/* Footer Security Trust Note */}
      <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#526480]">
        <ShieldCheck className="h-3.5 w-3.5 text-[#0B2249]" />
        <span>CBN-Licensed • NDIC Insured • Encrypted Sync</span>
      </div>
    </div>
  );
};
