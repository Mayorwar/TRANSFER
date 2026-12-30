import React, { useState, useMemo } from 'react';
import {
  SmartphoneNfc,
  ReceiptText,
  Volume2,
  VolumeX,
  CheckCircle2,
  ShieldCheck,
  Search,
  KeyRound,
  Signal,
  BatteryFull,
  TrendingUp,
  Wifi,
  AlertCircle,
  Play,
  Phone,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SoundboxLang } from '../../types';
import { formatNaira, getSoundboxPhrase } from '../../utils/format';

const CBN_CONTACTLESS_LIMIT = 15000;

const LANG_OPTIONS: { id: SoundboxLang; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'pidgin', label: 'Pidgin' },
  { id: 'yo', label: 'Yorùbá' },
  { id: 'ha', label: 'Hausa' },
  { id: 'ig', label: 'Igbo' },
];

type PosStage = 'idle' | 'listening' | 'pin_required' | 'approved';

export const PayMerchantTab: React.FC = () => {
  const {
    state,
    toggleSoundbox,
    setSoundboxLang,
    speakSoundbox,
    completeSoftPosPayment,
    requestPinVerification,
  } = useApp();

  const [section, setSection] = useState<'softpos' | 'receipts'>('softpos');
  const [amountStr, setAmountStr] = useState('8500');
  const [itemLabel, setItemLabel] = useState('In-Store Purchase');
  const [stage, setStage] = useState<PosStage>('idle');
  const [customerPin, setCustomerPin] = useState('');
  const [lastAnnouncement, setLastAnnouncement] = useState<{
    amount: number;
    receiptCode: string;
  } | null>(null);

  const [receiptSearch, setReceiptSearch] = useState('');
  const [ussdMode, setUssdMode] = useState(false);
  const [selectedReceiptId, setSelectedReceiptId] = useState<string>(state.receipts[0]?.id ?? '');

  const amount = Number(amountStr.replace(/[^\d]/g, '')) || 0;
  const requiresPin = amount > CBN_CONTACTLESS_LIMIT;

  const filteredReceipts = useMemo(() => {
    const q = receiptSearch.trim().toLowerCase();
    if (!q) return state.receipts;
    return state.receipts.filter(
      (r) =>
        r.itemName.toLowerCase().includes(q) ||
        r.warrantyCode.toLowerCase().includes(q) ||
        r.merchant.toLowerCase().includes(q)
    );
  }, [state.receipts, receiptSearch]);

  const activeUssdReceipt =
    filteredReceipts.find((r) => r.id === selectedReceiptId) ?? filteredReceipts[0] ?? state.receipts[0];

  const handleStartTap = () => {
    if (amount <= 0) return;
    setStage('listening');
    setCustomerPin('');
  };

  const handleSimulateNfcTap = async () => {
    if (requiresPin) {
      setStage('pin_required');
      return;
    }
    const pinOk = await requestPinVerification({
      title: 'SoftPOS Contactless Tap',
      subtitle: itemLabel.trim() || 'In-Store SoftPOS Sale',
      amount,
    });
    if (!pinOk) return;
    const res = completeSoftPosPayment({ amount, itemLabel, pinUsed: false });
    setLastAnnouncement({ amount, receiptCode: res.receiptCode });
    setStage('approved');
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customerPin.length !== 4) return;
    const res = completeSoftPosPayment({ amount, itemLabel, pinUsed: true });
    setLastAnnouncement({ amount, receiptCode: res.receiptCode });
    setStage('approved');
  };

  const liveSoundboxText = lastAnnouncement
    ? getSoundboxPhrase(state.brand, lastAnnouncement.amount, state.soundboxLang)
    : getSoundboxPhrase(state.brand, amount || 8500, state.soundboxLang);

  return (
    <div className="space-y-4 pb-4">
      {/* 1. Clean Header Row */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-[20px] font-extrabold text-[#09090B]">Pay &amp; Merchant</h2>
          <p className="text-[12px] text-[#52525B]">SoftPOS Terminal &amp; Receipts</p>
        </div>
        <button
          onClick={toggleSoundbox}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-bold transition ${
            state.soundboxEnabled
              ? 'bg-red-50 text-[#991B1B]'
              : 'bg-zinc-200/80 text-[#52525B]'
          }`}
        >
          {state.soundboxEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          {state.soundboxEnabled ? 'Soundbox' : 'Muted'}
        </button>
      </div>

      {/* 2. Clean Segmented Switch */}
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-[#09090B]/10 p-1">
        <button
          onClick={() => setSection('softpos')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-[12.5px] font-bold transition ${
            section === 'softpos' ? 'bg-white text-[#09090B] shadow-xs' : 'text-[#52525B]'
          }`}
        >
          <SmartphoneNfc className="h-4 w-4" />
          SoftPOS Tap
        </button>
        <button
          onClick={() => setSection('receipts')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-[12.5px] font-bold transition ${
            section === 'receipts' ? 'bg-white text-[#09090B] shadow-xs' : 'text-[#52525B]'
          }`}
        >
          <ReceiptText className="h-4 w-4" />
          Receipts ({state.receipts.length})
        </button>
      </div>

      {/* ================= SOFTPOS ================= */}
      {section === 'softpos' && (
        <div className="space-y-4">
          <section className="tf-card p-5">
            {stage === 'idle' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="font-medium text-[#52525B]">Charge Customer</span>
                  <span className="tabular-nums font-bold text-[#991B1B]">
                    Today: {formatNaira(state.merchantDailyTotal)}
                  </span>
                </div>

                <div className="rounded-2xl bg-[#F6F5F6] px-4 py-5 text-center">
                  <div className="inline-flex items-baseline justify-center">
                    <span className="font-display text-[26px] font-extrabold text-zinc-400">₦</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label="Sale amount in Naira"
                      value={amountStr}
                      onChange={(e) => setAmountStr(e.target.value.replace(/[^\d]/g, ''))}
                      className="tabular-nums font-display w-44 bg-transparent text-center text-[38px] font-extrabold tracking-tight text-[#09090B] focus:outline-none"
                    />
                  </div>
                  <div className="mt-3 flex justify-center gap-1.5">
                    {[4500, 8500, 15000, 28500].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setAmountStr(String(v))}
                        className={`tabular-nums rounded-full px-3 py-1 text-[11.5px] font-bold transition ${
                          amount === v
                            ? 'bg-[#09090B] text-[#F87171]'
                            : 'border border-slate-200 bg-white text-[#52525B]'
                        }`}
                      >
                        {formatNaira(v)}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  type="text"
                  value={itemLabel}
                  onChange={(e) => setItemLabel(e.target.value)}
                  placeholder="Optional receipt label..."
                  className="w-full rounded-xl border border-slate-200 bg-[#F6F5F6] px-3.5 py-2.5 text-[13px] text-[#09090B] focus:border-[#B91C1C] focus:bg-white focus:outline-none"
                />

                <div
                  className={`flex items-center gap-2 rounded-xl px-3 py-2 text-[11.5px] font-semibold ${
                    requiresPin ? 'bg-amber-50 text-amber-800' : 'bg-red-50 text-[#991B1B]'
                  }`}
                >
                  {requiresPin ? (
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                  ) : (
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#991B1B]" />
                  )}
                  <span>
                    {requiresPin
                      ? 'CBN Limit: Customer PIN required (> ₦15,000)'
                      : 'CBN Contactless: No PIN needed up to ₦15,000'}
                  </span>
                </div>

                <button
                  onClick={handleStartTap}
                  disabled={amount <= 0}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#991B1B] py-3.5 text-[14px] font-bold text-white transition hover:bg-[#7F1D1D] active:scale-[0.98] disabled:opacity-45"
                >
                  <SmartphoneNfc className="h-5 w-5" />
                  Tap to Accept {amount > 0 ? formatNaira(amount) : ''}
                </button>
              </div>
            )}

            {stage === 'listening' && (
              <div className="py-3 text-center">
                <span className="inline-block rounded-full bg-red-50 px-3 py-1 text-[11px] font-bold text-[#991B1B]">
                  {requiresPin ? 'CBN Tap + PIN' : 'CBN Fast Tap • No PIN'}
                </span>
                <p className="tabular-nums font-display mt-2 text-[34px] font-extrabold text-[#09090B]">
                  {formatNaira(amount)}
                </p>
                <p className="text-[12px] text-[#52525B]">Hold card or phone near back of device</p>

                <div className="relative mx-auto my-8 flex h-36 w-36 items-center justify-center">
                  <span className="animate-nfc-1 absolute inset-0 rounded-full border-2 border-[#991B1B]/40" />
                  <span className="animate-nfc-2 absolute inset-0 rounded-full border-2 border-[#F87171]/65" />
                  <span className="animate-nfc-3 absolute inset-0 rounded-full border-2 border-[#991B1B]/25" />
                  <button
                    onClick={handleSimulateNfcTap}
                    className="relative z-10 flex h-24 w-24 flex-col items-center justify-center rounded-full bg-[#09090B] text-white shadow-xl transition hover:scale-105 active:scale-95"
                  >
                    <Wifi className="h-7 w-7 rotate-90 text-[#F87171]" />
                    <span className="mt-1 text-[10px] font-extrabold tracking-wider uppercase">Tap Card</span>
                  </button>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleSimulateNfcTap}
                    className="flex-1 rounded-2xl bg-[#991B1B] py-3 text-[13px] font-bold text-white"
                  >
                    Simulate Customer Tap
                  </button>
                  <button
                    onClick={() => setStage('idle')}
                    className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-[12.5px] font-bold text-[#52525B]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {stage === 'pin_required' && (
              <form onSubmit={handlePinSubmit} className="space-y-4 py-2 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                  <KeyRound className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="text-[16px] font-extrabold text-[#09090B]">Customer Card PIN</h4>
                  <p className="mt-0.5 text-[12px] text-[#52525B]">
                    Required by CBN above ₦15,000 ({formatNaira(amount)})
                  </p>
                </div>

                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={customerPin}
                  onChange={(e) => setCustomerPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="• • • •"
                  autoFocus
                  className="font-mono-code w-full rounded-2xl border border-slate-200 bg-[#F6F5F6] py-3.5 text-center text-[28px] font-extrabold tracking-[0.5em] text-[#09090B]"
                />

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCustomerPin('1234')}
                    className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-[12px] font-bold text-[#09090B]"
                  >
                    Demo PIN
                  </button>
                  <button
                    type="submit"
                    disabled={customerPin.length !== 4}
                    className="flex-1 rounded-2xl bg-[#991B1B] py-3 text-[13.5px] font-bold text-white disabled:opacity-45"
                  >
                    Authorize {formatNaira(amount)}
                  </button>
                </div>
              </form>
            )}

            {stage === 'approved' && lastAnnouncement && (
              <div className="space-y-3 py-3 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-[#991B1B]">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <div>
                  <p className="text-[11px] font-bold tracking-wider text-[#991B1B] uppercase">
                    Approved • Settled
                  </p>
                  <p className="tabular-nums font-display mt-1 text-[32px] font-extrabold text-[#09090B]">
                    +{formatNaira(lastAnnouncement.amount)}
                  </p>
                  <p className="text-[12px] text-[#52525B]">
                    Receipt <span className="font-mono-code font-bold text-[#09090B]">{lastAnnouncement.receiptCode}</span> saved
                  </p>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => setStage('idle')}
                    className="flex-1 rounded-2xl bg-[#09090B] py-3 text-[13px] font-bold text-white"
                  >
                    New Charge
                  </button>
                  <button
                    onClick={() => {
                      setSection('receipts');
                      setStage('idle');
                    }}
                    className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-[12.5px] font-bold text-[#09090B]"
                  >
                    Receipt
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Sleek Soundbox Bar */}
          <section className="rounded-[22px] bg-[#09090B] p-4 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-3.5 items-end gap-0.5">
                  <span className={`w-1 rounded-full bg-[#F87171] ${state.soundboxEnabled ? 'h-3.5 animate-sound-1' : 'h-1.5 opacity-35'}`} />
                  <span className={`w-1 rounded-full bg-[#B91C1C] ${state.soundboxEnabled ? 'h-3.5 animate-sound-2' : 'h-1.5 opacity-35'}`} />
                  <span className={`w-1 rounded-full bg-[#F87171] ${state.soundboxEnabled ? 'h-3.5 animate-sound-3' : 'h-1.5 opacity-35'}`} />
                  <span className={`w-1 rounded-full bg-[#B91C1C] ${state.soundboxEnabled ? 'h-3.5 animate-sound-4' : 'h-1.5 opacity-35'}`} />
                </div>
                <span className="text-[10.5px] font-bold tracking-wider text-[#F87171] uppercase">
                  Soundbox
                </span>
              </div>

              <button
                onClick={() => speakSoundbox(lastAnnouncement?.amount ?? (amount || 8500))}
                className="flex items-center gap-1 rounded-full bg-white/12 px-2.5 py-1 text-[10.5px] font-bold text-white hover:bg-white/20"
              >
                <Play className="h-2.5 w-2.5 text-[#F87171]" />
                Replay
              </button>
            </div>

            <p className="mt-2 text-[12.5px] leading-relaxed text-white/90">&ldquo;{liveSoundboxText}&rdquo;</p>

            <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto">
              {LANG_OPTIONS.map((lang) => (
                <button
                  key={lang.id}
                  onClick={() => setSoundboxLang(lang.id)}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-bold transition ${
                    state.soundboxLang === lang.id
                      ? 'bg-[#B91C1C] text-[#0B0B0E]'
                      : 'bg-white/10 text-white/70 hover:bg-white/18'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ================= RECEIPTS & WARRANTY ================= */}
      {section === 'receipts' && (
        <div className="space-y-3.5">
          <div className="tf-card flex items-center justify-between gap-3 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl bg-[#09090B] text-[#F87171]">
                <Phone className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[12.5px] font-bold text-[#09090B]">Button-Phone *955# View</p>
                <p className="text-[11px] text-[#52525B]">Retrieve warranty without data</p>
              </div>
            </div>
            <button
              role="switch"
              aria-checked={ussdMode}
              onClick={() => setUssdMode((s) => !s)}
              className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                ussdMode ? 'bg-[#991B1B]' : 'bg-zinc-300'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                  ussdMode ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {ussdMode && activeUssdReceipt && (
            <div className="rounded-3xl border-4 border-zinc-800 bg-[#0F1713] p-4 text-[#D1FAE5]">
              <div className="mb-2.5 flex items-center justify-between border-b border-[#A7F3D0]/15 pb-2 font-mono-code text-[10px] text-[#A7F3D0]/70">
                <span className="flex items-center gap-1">
                  <Signal className="h-3 w-3" /> NOKIA 105
                </span>
                <span className="font-bold text-[#F87171]">
                  *955*{activeUssdReceipt.warrantyCode.replace('RCP-', '')}#
                </span>
                <BatteryFull className="h-3.5 w-3.5" />
              </div>

              <div className="font-mono-code space-y-1 text-[11.5px] leading-relaxed">
                <p className="font-bold text-[#F87171]">{state.brand} WARRANTY PASS</p>
                <p>CODE: {activeUssdReceipt.warrantyCode}</p>
                <p>ITEM: {activeUssdReceipt.itemName}</p>
                <p className="tabular-nums">PAID: {formatNaira(activeUssdReceipt.amount)}</p>
                <p className="text-[#6EE7B7]">VALID: {activeUssdReceipt.warrantyExpires}</p>
              </div>
            </div>
          )}

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={receiptSearch}
              onChange={(e) => setReceiptSearch(e.target.value)}
              placeholder="Search item, store, or RCP-84920..."
              className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-[13px] text-[#09090B] focus:border-[#B91C1C] focus:outline-none"
            />
          </div>

          <div className="tf-card divide-y divide-slate-100 overflow-hidden">
            {filteredReceipts.length === 0 ? (
              <div className="p-8 text-center text-[12.5px] text-[#52525B]">
                No receipts yet. Accept a SoftPOS payment or confirm a Shield Pay order to generate digital receipts.
              </div>
            ) : (
              filteredReceipts.map((r) => (
              <div
                key={r.id}
                onClick={() => setSelectedReceiptId(r.id)}
                className={`cursor-pointer p-4 transition ${
                  ussdMode && activeUssdReceipt?.id === r.id ? 'bg-red-50/50' : 'hover:bg-zinc-50/60'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-code rounded-full bg-[#09090B] px-2 py-0.5 text-[10px] font-bold text-red-400">
                        {r.warrantyCode}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-[#991B1B]">
                        <TrendingUp className="h-3 w-3" />
                        {r.warrantyMonths}m Warranty
                      </span>
                    </div>
                    <h4 className="mt-1.5 text-[13.5px] font-bold text-[#09090B]">{r.itemName}</h4>
                    <p className="text-[11px] text-[#52525B]">
                      {r.merchant} • {r.purchasedDate}
                    </p>
                  </div>
                  <p className="tabular-nums shrink-0 text-[14.5px] font-extrabold text-[#09090B]">
                    {formatNaira(r.amount)}
                  </p>
                </div>

                <div className="mt-2.5 flex items-center justify-between text-[11px]">
                  <span className="text-[#52525B]">Expires {r.warrantyExpires}</span>
                  <span className="font-mono-code font-bold text-[#991B1B]">
                    *955*{r.warrantyCode.replace('RCP-', '')}#
                  </span>
                </div>
              </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
