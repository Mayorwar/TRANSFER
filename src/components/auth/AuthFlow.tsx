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
  Database,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AuthFlow: React.FC = () => {
  const { authStage, setAuthStage, signupUser, loginUser, lastSignedUpIdentifier } = useApp();
  const isSignup = authStage === 'signup';

  // Login state
  const [identifier, setIdentifier] = useState(lastSignedUpIdentifier || '');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPw, setShowLoginPw] = useState(false);

  // Signup state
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
      <div className="space-y-5">
        {/* Brand Hero */}
        <div className="text-center">
          <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-2xl bg-[#09090B] text-[#34D399] shadow-md">
            <ArrowUpRight className="h-7 w-7 stroke-[2.7]" />
          </div>
          <h1 className="font-display mt-3 text-[22px] font-extrabold tracking-[0.08em] text-[#09090B]">
            TRANSFER
          </h1>
          <p className="mt-1 text-[12px] text-[#71717A]">
            Realtime Digital Banking • Face-Verified Security
          </p>
        </div>

        {/* Clean Login / Sign Up Switcher */}
        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-zinc-200/75 p-1">
          <button
            type="button"
            onClick={() => {
              setAuthStage('login');
              setError(null);
            }}
            className={`rounded-xl py-2.5 text-[13px] font-bold transition ${
              !isSignup ? 'bg-[#09090B] text-white shadow-xs' : 'text-[#52525B]'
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
              isSignup ? 'bg-[#09090B] text-white shadow-xs' : 'text-[#52525B]'
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* Confirmation Banner right after Signup -> Redirected to Login */}
        {!isSignup && justSignedUp && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-[12px] text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
            <div>
              <p className="font-bold">Account saved in database!</p>
              <p className="mt-0.5 text-[11.5px] text-emerald-800">
                Log in below with your credentials to trigger Face Verification.
              </p>
            </div>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12px] font-semibold text-red-700">
            {error}
          </div>
        )}

        {/* ==================== LOGIN FORM ==================== */}
        {!isSignup && (
          <form onSubmit={handleLogin} className="tf-card space-y-3.5 p-5">
            <div>
              <label className="text-[11.5px] font-semibold text-[#09090B]">Email or Phone Number</label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="you@example.com or 08094412901"
                  className="w-full rounded-xl border border-zinc-200 bg-[#F3F5F7] py-2.5 pr-3 pl-10 text-[13px] text-[#09090B] focus:border-[#059669] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[11.5px] font-semibold text-[#09090B]">Password</label>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type={showLoginPw ? 'text' : 'password'}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-zinc-200 bg-[#F3F5F7] py-2.5 pr-10 pl-10 text-[13px] text-[#09090B] focus:border-[#059669] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPw((v) => !v)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-400 hover:text-[#09090B]"
                  aria-label="Toggle password visibility"
                >
                  {showLoginPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-zinc-50 px-3 py-2 text-[11px] text-[#52525B]">
              <ScanFace className="h-4 w-4 shrink-0 text-[#059669]" />
              <span>Face verification triggers automatically after credential check.</span>
            </div>

            <button
              type="submit"
              disabled={submitting || !identifier.trim() || !loginPassword}
              className="w-full rounded-2xl bg-[#059669] py-3.5 text-[14px] font-bold text-white shadow-sm transition hover:bg-[#047857] active:scale-[0.98] disabled:opacity-45"
            >
              {submitting ? 'Checking Credentials...' : 'Log In & Verify Face'}
            </button>

            <div className="border-t border-zinc-100 pt-3 text-center">
              <button
                type="button"
                onClick={() => {
                  setAuthStage('signup');
                  setError(null);
                }}
                className="text-[12px] font-semibold text-[#71717A] hover:text-[#059669]"
              >
                New to TRANSFER? <span className="font-bold text-[#059669]">Create an account</span>
              </button>
            </div>
          </form>
        )}

        {/* ==================== SIGN UP FORM ==================== */}
        {isSignup && (
          <form onSubmit={handleSignup} className="tf-card space-y-3 p-5">
            <div>
              <label className="text-[11.5px] font-semibold text-[#09090B]">Full Name</label>
              <div className="relative mt-1">
                <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Tunde Adebayo"
                  className="w-full rounded-xl border border-zinc-200 bg-[#F3F5F7] py-2.5 pr-3 pl-10 text-[13px] text-[#09090B] focus:border-[#059669] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[11.5px] font-semibold text-[#09090B]">Email Address</label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tunde@example.com"
                  className="w-full rounded-xl border border-zinc-200 bg-[#F3F5F7] py-2.5 pr-3 pl-10 text-[13px] text-[#09090B] focus:border-[#059669] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11.5px] font-semibold text-[#09090B]">Phone Number</label>
                <div className="relative mt-1">
                  <Phone className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="08031234567"
                    className="font-mono-code w-full rounded-xl border border-zinc-200 bg-[#F3F5F7] py-2.5 pr-2.5 pl-8.5 text-[12.5px] text-[#09090B] focus:border-[#059669] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-[11.5px] font-semibold text-[#09090B]">BVN / NIN (11 digits)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={11}
                  value={bvn}
                  onChange={(e) => setBvn(e.target.value.replace(/\D/g, '').slice(0, 11))}
                  placeholder="22212345678"
                  className="font-mono-code mt-1 w-full rounded-xl border border-zinc-200 bg-[#F3F5F7] px-3 py-2.5 text-[12.5px] text-[#09090B] focus:border-[#059669] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[11.5px] font-semibold text-[#09090B]">Create Password</label>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type={showSignupPw ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-zinc-200 bg-[#F3F5F7] py-2.5 pr-10 pl-10 text-[13px] text-[#09090B] focus:border-[#059669] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowSignupPw((v) => !v)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-400 hover:text-[#09090B]"
                  aria-label="Toggle signup password visibility"
                >
                  {showSignupPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-[11px] text-emerald-900">
              <Database className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
              <span>Saves securely to TRANSFER DB and takes you to Login.</span>
            </div>

            <button
              type="submit"
              disabled={submitting || !fullName.trim() || !email.trim() || !phone.trim() || signupPassword.length < 6}
              className="w-full rounded-2xl bg-[#059669] py-3.5 text-[14px] font-bold text-white shadow-sm transition hover:bg-[#047857] active:scale-[0.98] disabled:opacity-45"
            >
              {submitting ? 'Saving to Database...' : 'Sign Up'}
            </button>
          </form>
        )}
      </div>

      {/* Footer Security Trust Note */}
      <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-[#71717A]">
        <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" />
        <span>CBN-Licensed • NDIC Insured • Realtime Sync</span>
      </div>
    </div>
  );
};
