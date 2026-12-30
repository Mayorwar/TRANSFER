import React, { useState, useEffect, useCallback } from 'react';
import { KeyRound, ShieldCheck, Delete, ArrowLeft, LogOut } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const PinSetupScreen: React.FC = () => {
  const { currentUser, setupTransactionPin, logoutUser } = useApp();
  const [step, setStep] = useState<'create' | 'confirm'>('create');
  const [firstPin, setFirstPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const activeValue = step === 'create' ? firstPin : confirmPin;

  const handleDigit = useCallback(
    async (digit: string) => {
      if (saving) return;
      setError(null);

      if (step === 'create') {
        if (firstPin.length >= 4) return;
        const next = firstPin + digit;
        setFirstPin(next);
        if (next.length === 4) {
          window.setTimeout(() => {
            setStep('confirm');
          }, 160);
        }
      } else {
        if (confirmPin.length >= 4) return;
        const next = confirmPin + digit;
        setConfirmPin(next);
        if (next.length === 4) {
          if (next !== firstPin) {
            setError('PINs do not match. Please re-enter to confirm.');
            window.setTimeout(() => setConfirmPin(''), 300);
            return;
          }
          setSaving(true);
          const ok = await setupTransactionPin(next);
          setSaving(false);
          if (!ok) {
            setError('Could not save PIN. Please try again.');
            setConfirmPin('');
          }
        }
      }
    },
    [step, firstPin, confirmPin, saving, setupTransactionPin]
  );

  const handleBackspace = useCallback(() => {
    if (saving) return;
    setError(null);
    if (step === 'create') {
      setFirstPin((p) => p.slice(0, -1));
    } else {
      setConfirmPin((p) => p.slice(0, -1));
    }
  }, [step, saving]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDigit, handleBackspace]);

  const firstName = currentUser?.fullName?.split(' ')[0] || 'Account Holder';

  return (
    <div className="flex flex-1 flex-col justify-between px-5 pt-6 pb-6">
      <div className="space-y-5">
        {/* Executive Header Card */}
        <div className="tf-auth-hero relative overflow-hidden rounded-[24px] p-5 text-white">
          <div className="pointer-events-none absolute -top-14 -right-12 h-40 w-40 rounded-full border border-white/[0.06]" />
          <div className="relative flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.06] px-2.5 py-1 text-[10px] font-bold tracking-[0.12em] text-red-300 uppercase">
              <ShieldCheck className="h-3.5 w-3.5 text-red-400" />
              First-Time Security Setup
            </span>
            <span className="font-mono-code text-[10.5px] font-semibold text-zinc-400">
              Step {step === 'create' ? '1' : '2'} of 2
            </span>
          </div>

          <div className="relative mt-4 flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#B91C1C] to-[#7F1D1D] text-white ring-1 ring-white/15">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-[19px] font-extrabold leading-tight text-white">
                {step === 'create' ? 'Create Your 4-Digit PIN' : 'Confirm Your 4-Digit PIN'}
              </h2>
              <p className="mt-0.5 text-[11.5px] text-zinc-300">
                {step === 'create'
                  ? `Hi ${firstName}, this PIN authorizes all transfers & vault payments.`
                  : 'Re-enter the same 4 digits to lock in your transaction PIN.'}
              </p>
            </div>
          </div>
        </div>

        {/* 4-Digit PIN Indicator Slots */}
        <div className="tf-card p-6 text-center">
          <div className="flex items-center justify-center gap-3.5">
            {[0, 1, 2, 3].map((idx) => {
              const filled = idx < activeValue.length;
              const isCurrent = idx === activeValue.length;
              return (
                <div
                  key={idx}
                  className={`flex h-14 w-13 items-center justify-center rounded-xl border text-[20px] font-bold transition-all ${
                    filled
                      ? 'border-[#991B1B] bg-[#0B0B0E] text-white shadow-sm'
                      : isCurrent
                      ? 'border-[#991B1B]/60 bg-white ring-4 ring-red-900/8'
                      : 'border-zinc-200 bg-[#F7F6F6] text-zinc-300'
                  }`}
                >
                  {filled ? (
                    <span className="h-3 w-3 rounded-full bg-white" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-zinc-300" />
                  )}
                </div>
              );
            })}
          </div>

          {error ? (
            <p className="mt-3.5 text-[12px] font-semibold text-[#B91C1C]">{error}</p>
          ) : (
            <p className="mt-3.5 text-[11.5px] font-medium text-[#5A5A66]">
              {saving
                ? 'Encrypting & saving your transaction PIN...'
                : step === 'create'
                ? 'Enter 4 secret digits you will remember easily'
                : 'Confirm your 4-digit transaction PIN'}
            </p>
          )}

          {step === 'confirm' && !saving && (
            <button
              type="button"
              onClick={() => {
                setStep('create');
                setFirstPin('');
                setConfirmPin('');
                setError(null);
              }}
              className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-bold text-[#991B1B] hover:underline"
            >
              <ArrowLeft className="h-3 w-3" />
              Change first PIN
            </button>
          )}
        </div>

        {/* Executive Tactile Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2.5 px-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={saving}
              onClick={() => handleDigit(digit)}
              className="font-display flex h-14 items-center justify-center rounded-2xl border border-black/[0.06] bg-white text-[21px] font-bold text-[#0B0B0E] shadow-2xs transition hover:border-[#991B1B]/35 hover:bg-zinc-50 active:scale-95 disabled:opacity-50"
            >
              {digit}
            </button>
          ))}
          <div />
          <button
            type="button"
            disabled={saving}
            onClick={() => handleDigit('0')}
            className="font-display flex h-14 items-center justify-center rounded-2xl border border-black/[0.06] bg-white text-[21px] font-bold text-[#0B0B0E] shadow-2xs transition hover:border-[#991B1B]/35 hover:bg-zinc-50 active:scale-95 disabled:opacity-50"
          >
            0
          </button>
          <button
            type="button"
            disabled={saving || activeValue.length === 0}
            onClick={handleBackspace}
            aria-label="Delete digit"
            className="flex h-14 items-center justify-center rounded-2xl border border-black/[0.06] bg-zinc-100 text-[#0B0B0E] transition hover:bg-red-50 hover:text-[#991B1B] active:scale-95 disabled:opacity-35"
          >
            <Delete className="h-5 w-5" />
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => logoutUser()}
        className="mt-4 flex items-center justify-center gap-1.5 py-2 text-[12px] font-semibold text-[#5A5A66] hover:text-[#0B0B0E]"
      >
        <LogOut className="h-3.5 w-3.5" />
        Sign Out
      </button>
    </div>
  );
};
