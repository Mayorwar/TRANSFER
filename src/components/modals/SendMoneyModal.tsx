import React, { useState, useEffect } from 'react';
import { Send, X, Building2, CheckCircle2, TrendingUp, AlertCircle, Zap } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DirectoryAccount } from '../../services/api';
import { formatNaira } from '../../utils/format';
import { ModalPortal } from '../ModalPortal';

interface Props {
  open: boolean;
  onClose: () => void;
}

const NIGERIAN_BANKS = [
  'TRANSFER MFB',
  'GTBank',
  'Zenith Bank',
  'Access Bank',
  'FirstBank',
  'UBA',
  'OPay',
  'Kuda MFB',
];

export const SendMoneyModal: React.FC<Props> = ({ open, onClose }) => {
  const { state, sendTransfer, lookupTransferAccount } = useApp();
  const [bank, setBank] = useState('TRANSFER MFB');
  const [accountNumber, setAccountNumber] = useState('');
  const [externalRecipientName, setExternalRecipientName] = useState('');
  const [amountStr, setAmountStr] = useState('500');
  const [note, setNote] = useState('');
  const [applyRoundUp, setApplyRoundUp] = useState(false);

  const [lookupLoading, setLookupLoading] = useState(false);
  const [transferMatch, setTransferMatch] = useState<DirectoryAccount | null>(null);
  const [isSelfMatch, setIsSelfMatch] = useState(false);
  const [sending, setSending] = useState(false);

  const digits = accountNumber.replace(/\D/g, '').slice(0, 10);

  // Sync optional round-up switch with user preference whenever modal opens (defaults OFF)
  useEffect(() => {
    if (open) {
      setApplyRoundUp(Boolean(state.roundUpEnabled));
    }
  }, [open, state.roundUpEnabled]);

  // Live exact-match lookup against database when all 10 digits are entered (private — no public directory)
  useEffect(() => {
    if (!open || digits.length < 10) {
      setTransferMatch(null);
      setIsSelfMatch(false);
      setLookupLoading(false);
      return;
    }

    let cancelled = false;
    setLookupLoading(true);
    const timer = window.setTimeout(async () => {
      const res = await lookupTransferAccount(digits);
      if (cancelled) return;
      setLookupLoading(false);
      if (res.found && res.account) {
        setIsSelfMatch(Boolean(res.isSelf));
        setTransferMatch(res.account);
        if (!res.isSelf) {
          setBank('TRANSFER MFB');
        }
      } else {
        setIsSelfMatch(false);
        setTransferMatch(null);
      }
    }, 100);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, digits, lookupTransferAccount]);

  if (!open) return null;

  const parsedAmount = Math.round((Number(amountStr) || 0) * 100) / 100;
  const amountKobo = Math.round(parsedAmount * 100);
  const balanceKobo = Math.round(state.balance * 100);

  const potentialRoundUpKobo = (() => {
    if (amountKobo <= 0) return 0;
    const rem = amountKobo % 100000;
    const delta = rem === 0 ? 0 : 100000 - rem;
    return delta > 0 && balanceKobo >= amountKobo + delta ? delta : 0;
  })();

  const roundUpKobo = applyRoundUp ? potentialRoundUpKobo : 0;

  const totalDebitKobo = amountKobo + roundUpKobo;
  const remainingBalance = (balanceKobo - totalDebitKobo) / 100;
  const insufficient = amountKobo > balanceKobo;

  const resolvedName = isSelfMatch
    ? ''
    : transferMatch
    ? transferMatch.fullName
    : bank !== 'TRANSFER MFB' && digits.length === 10
    ? externalRecipientName.trim()
    : '';

  const canSubmit =
    !sending &&
    !lookupLoading &&
    !isSelfMatch &&
    digits.length === 10 &&
    Boolean(resolvedName) &&
    amountKobo > 0 &&
    !insufficient;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSending(true);
    const ok = await sendTransfer({
      bank: transferMatch ? 'TRANSFER MFB' : bank,
      accountNumber: digits,
      recipientName: resolvedName,
      amount: parsedAmount,
      note,
      applyRoundUp,
    });
    setSending(false);
    if (ok) {
      setNote('');
      setAccountNumber('');
      setExternalRecipientName('');
      setTransferMatch(null);
      onClose();
    }
  };

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4">
        <div className="animate-sheet-up max-h-[90vh] w-full max-w-[430px] overflow-y-auto rounded-t-[28px] bg-[#F5F4F4] shadow-2xl sm:rounded-[28px]">
          <div className="tf-modal-header px-5 pt-3 pb-4 text-white">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-9.5 w-9.5 items-center justify-center rounded-xl border border-white/12 bg-white/[0.08] text-red-400">
                  <Send className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-display text-[15px] font-bold tracking-tight">Send Money</h3>
                  <p className="tabular-nums text-[11px] text-zinc-400">
                    Available: {formatNaira(state.balance, true)}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="rounded-xl border border-white/10 bg-white/[0.08] p-1.5 text-zinc-300 transition hover:bg-white/15 hover:text-white"
                aria-label="Close send modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5 p-5">
            <div>
              <label className="text-[11.5px] font-semibold text-[#09090B]">Destination Bank</label>
              <div className="relative mt-1">
                <Building2 className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <select
                  value={bank}
                  onChange={(e) => setBank(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3 pl-10 text-[13px] font-medium text-[#09090B] focus:border-[#B91C1C] focus:outline-none"
                >
                  {NIGERIAN_BANKS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-[11.5px] font-semibold text-[#09090B]">10-Digit Account Number</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                value={digits}
                onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="Enter 10-digit account number"
                className="font-mono-code mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[14px] font-semibold tracking-wider text-[#09090B] focus:border-[#B91C1C] focus:outline-none"
              />

              {lookupLoading && (
                <p className="mt-1.5 text-[11px] font-medium text-[#52525B]">Checking TRANSFER database...</p>
              )}

              {!lookupLoading && isSelfMatch && (
                <div className="mt-1.5 flex items-center gap-1.5 rounded-lg bg-red-50 px-2.5 py-1.5 text-[11.5px] font-semibold text-red-700">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  Cannot dispense to your own account number.
                </div>
              )}

              {!lookupLoading && !isSelfMatch && transferMatch && (
                <div className="mt-1.5 flex items-center justify-between rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11.5px] font-semibold text-emerald-800">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />
                    {transferMatch.fullName}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#059669]">
                    <Zap className="h-3 w-3" /> Verified TRANSFER
                  </span>
                </div>
              )}

              {!lookupLoading && !isSelfMatch && !transferMatch && digits.length === 10 && bank === 'TRANSFER MFB' && (
                <div className="mt-1.5 flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11.5px] font-semibold text-amber-800">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  No registered TRANSFER account matches {digits}.
                </div>
              )}
            </div>

            {/* External Bank Recipient Name (manual entry — ZERO fabricated dummy names) */}
            {!transferMatch && bank !== 'TRANSFER MFB' && (
              <div>
                <label className="text-[11.5px] font-semibold text-[#09090B]">Recipient Account Name ({bank})</label>
                <input
                  type="text"
                  required
                  value={externalRecipientName}
                  onChange={(e) => setExternalRecipientName(e.target.value)}
                  placeholder="Enter recipient full name"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[13px] text-[#09090B] focus:border-[#B91C1C] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="text-[11.5px] font-semibold text-[#09090B]">Amount (₦)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                className="tabular-nums mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[20px] font-extrabold text-[#09090B] focus:border-[#B91C1C] focus:outline-none"
              />
              <div className="mt-2 flex gap-1.5">
                {[500, 1000, 2000, 3000].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setAmountStr(String(val))}
                    className="tabular-nums flex-1 rounded-xl border border-slate-200 bg-white py-1.5 text-[11.5px] font-semibold text-[#09090B] hover:border-[#B91C1C] hover:text-[#047857]"
                  >
                    {formatNaira(val)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[11.5px] font-semibold text-[#09090B]">Narration (Optional)</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Lunch, Transport, Rent split"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[13px] text-[#09090B] focus:border-[#B91C1C] focus:outline-none"
              />
            </div>

            {/* Optional Auto Round-Up Save Switch (Never compulsory) */}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-[12px] font-bold text-[#09090B]">
                  <TrendingUp className="h-3.5 w-3.5 text-[#DC2626]" />
                  Auto Round-Up Save (Optional)
                </p>
                <p className="tabular-nums text-[10.5px] text-[#52525B]">
                  {potentialRoundUpKobo > 0
                    ? `Save extra ${formatNaira(potentialRoundUpKobo / 100, true)} to T-Bill vault`
                    : 'Only saves spare change on non-round ₦1,000 amounts'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={applyRoundUp}
                onClick={() => setApplyRoundUp((v) => !v)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                  applyRoundUp ? 'bg-[#B91C1C]' : 'bg-zinc-300'
                }`}
                aria-label="Optionally apply auto round-up save to this transfer"
              >
                <span
                  className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                    applyRoundUp ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div
              className={`rounded-xl border px-3.5 py-2.5 text-[11.5px] ${
                insufficient
                  ? 'border-red-200 bg-red-50 text-red-800'
                  : 'border-slate-200 bg-white text-[#09090B]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[#52525B]">Current Balance</span>
                <span className="tabular-nums font-semibold">{formatNaira(state.balance, true)}</span>
              </div>
              {roundUpKobo > 0 && (
                <div className="mt-1 flex items-center justify-between text-[#0B2249]">
                  <span className="flex items-center gap-1">
                    <TrendingUp className="h-3 w-3 text-[#B91C1C]" /> Auto Round-Up Save
                  </span>
                  <span className="tabular-nums font-semibold">-{formatNaira(roundUpKobo / 100, true)}</span>
                </div>
              )}
              <div className="mt-1.5 flex items-center justify-between border-t border-zinc-100 pt-1.5 font-bold">
                <span>{insufficient ? 'Insufficient Funds' : 'Balance After Send'}</span>
                <span className={`tabular-nums ${insufficient ? 'text-red-600' : 'text-[#059669]'}`}>
                  {insufficient ? 'Exceeds balance' : formatNaira(Math.max(0, remainingBalance), true)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={!canSubmit}
              className="tf-btn-emerald w-full rounded-2xl py-3.5 text-[14px] font-bold text-white disabled:opacity-45"
            >
              {sending
                ? 'Dispensing Instantly...'
                : `Dispense ${parsedAmount > 0 ? formatNaira(parsedAmount, true) : 'Money'} Now`}
            </button>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
};
