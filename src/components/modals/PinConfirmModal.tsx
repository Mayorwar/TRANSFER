import React, { useState, useEffect, useCallback } from 'react';
import { Lock, X, Delete, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatNaira } from '../../utils/format';
import { ModalPortal } from '../ModalPortal';

export const PinConfirmModal: React.FC = () => {
  const { pinPrompt, submitPinVerification, cancelPinVerification } = useApp();
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (pinPrompt) {
      setPin('');
      setError(null);
      setChecking(false);
    }
  }, [pinPrompt]);

  const handleDigit = useCallback(
    async (digit: string) => {
      if (!pinPrompt || checking || pin.length >= 4) return;
      setError(null);
      const next = pin + digit;
      setPin(next);

      if (next.length === 4) {
        setChecking(true);
        const ok = await submitPinVerification(next);
        setChecking(false);
        if (!ok) {
          setError('Incorrect 4-digit PIN. Please try again.');
          window.setTimeout(() => setPin(''), 260);
        }
      }
    },
    [pinPrompt, checking, pin, submitPinVerification]
  );

  const handleBackspace = useCallback(() => {
    if (checking) return;
    setError(null);
    setPin((p) => p.slice(0, -1));
  }, [checking]);

  useEffect(() => {
    if (!pinPrompt) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        cancelPinVerification();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pinPrompt, handleDigit, handleBackspace, cancelPinVerification]);

  if (!pinPrompt) return null;

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 backdrop-blur-xs sm:items-center sm:p-4">
        <div className="animate-sheet-up w-full max-w-[410px] overflow-hidden rounded-t-[28px] bg-[#F5F4F4] shadow-2xl sm:rounded-[28px]">
          {/* Header */}
          <div className="tf-modal-header px-5 pt-3.5 pb-4 text-white">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/12 bg-white/[0.08] text-red-400">
                  <Lock className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-display text-[14.5px] font-bold">Authorize Transaction</h3>
                  <p className="text-[11px] text-zinc-400">Enter your 4-digit TRANSFER PIN</p>
                </div>
              </div>
              <button
                type="button"
                onClick={cancelPinVerification}
                aria-label="Cancel PIN entry"
                className="rounded-xl border border-white/10 bg-white/[0.08] p-1.5 text-zinc-300 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="space-y-4 p-5">
            {/* Transaction Summary Strip */}
            <div className="tf-card flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-bold text-[#0B0B0E]">{pinPrompt.title}</p>
                <p className="truncate text-[11px] text-[#5A5A66]">{pinPrompt.subtitle}</p>
              </div>
              {typeof pinPrompt.amount === 'number' && pinPrompt.amount > 0 && (
                <p className="tabular-nums font-display shrink-0 text-[16px] font-extrabold text-[#991B1B]">
                  {formatNaira(pinPrompt.amount, true)}
                </p>
              )}
            </div>

            {/* 4 PIN Slots */}
            <div className="text-center">
              <div className="flex items-center justify-center gap-3">
                {[0, 1, 2, 3].map((idx) => {
                  const filled = idx < pin.length;
                  const active = idx === pin.length;
                  return (
                    <div
                      key={idx}
                      className={`flex h-13 w-12 items-center justify-center rounded-xl border transition-all ${
                        filled
                          ? 'border-[#991B1B] bg-[#0B0B0E]'
                          : active
                          ? 'border-[#991B1B]/65 bg-white ring-4 ring-red-900/10'
                          : 'border-zinc-200 bg-white'
                      }`}
                    >
                      {filled ? (
                        <span className="h-2.5 w-2.5 rounded-full bg-white" />
                      ) : (
                        <span className="h-1.5 w-1.5 rounded-full bg-zinc-300" />
                      )}
                    </div>
                  );
                })}
              </div>

              {error ? (
                <p className="mt-2.5 text-[11.5px] font-semibold text-[#B91C1C]">{error}</p>
              ) : (
                <p className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#5A5A66]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#991B1B]" />
                  {checking ? 'Verifying PIN...' : 'Protected by 4-Digit Transaction PIN'}
                </p>
              )}
            </div>

            {/* Numeric Keypad */}
            <div className="grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  disabled={checking}
                  onClick={() => handleDigit(digit)}
                  className="font-display flex h-12.5 items-center justify-center rounded-xl border border-black/[0.06] bg-white text-[19px] font-bold text-[#0B0B0E] shadow-2xs transition hover:border-[#991B1B]/35 active:scale-95 disabled:opacity-50"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={cancelPinVerification}
                className="flex h-12.5 items-center justify-center rounded-xl text-[12px] font-bold text-[#5A5A66] hover:bg-zinc-200/70"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={checking}
                onClick={() => handleDigit('0')}
                className="font-display flex h-12.5 items-center justify-center rounded-xl border border-black/[0.06] bg-white text-[19px] font-bold text-[#0B0B0E] shadow-2xs transition hover:border-[#991B1B]/35 active:scale-95 disabled:opacity-50"
              >
                0
              </button>
              <button
                type="button"
                disabled={checking || pin.length === 0}
                onClick={handleBackspace}
                aria-label="Delete digit"
                className="flex h-12.5 items-center justify-center rounded-xl border border-black/[0.06] bg-zinc-100 text-[#0B0B0E] transition hover:bg-red-50 hover:text-[#991B1B] active:scale-95 disabled:opacity-35"
              >
                <Delete className="h-4.5 w-4.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
