import React, { useState, useEffect } from 'react';
import {
  X,
  Send,
  Upload,
  AlertTriangle,
  FileCheck2,
  Scale,
  Calendar,
  CheckCircle2,
  Camera,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { EscrowEvidence, EscrowOrder } from '../../types';
import { DirectoryAccount } from '../../services/api';
import { formatNaira } from '../../utils/format';
import { ModalPortal } from '../ModalPortal';

/* ---------- 1. Vendor: Send Shield Pay Request Modal ---------- */
export const SendShieldRequestModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { currentUser, sendShieldRequest, lookupTransferAccount } = useApp();
  const [buyerQuery, setBuyerQuery] = useState('');
  const [resolvedBuyer, setResolvedBuyer] = useState<DirectoryAccount | null>(null);
  const [itemName, setItemName] = useState('');
  const [amountStr, setAmountStr] = useState('1500');
  const [deliveryDate, setDeliveryDate] = useState('In 2 days');

  const buyerDigits = buyerQuery.replace(/\D/g, '').slice(0, 11);

  useEffect(() => {
    if (!open || buyerDigits.length < 10) {
      setResolvedBuyer(null);
      return;
    }
    let cancelled = false;
    lookupTransferAccount(buyerDigits).then((res) => {
      if (cancelled) return;
      if (res.found && res.account) {
        setResolvedBuyer(res.account);
      } else {
        setResolvedBuyer(null);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [open, buyerDigits, lookupTransferAccount]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amountStr.replace(/[^\d]/g, '')) || 0;
    if (!itemName.trim() || amt <= 0 || !resolvedBuyer) return;

    sendShieldRequest({
      vendorName: currentUser?.fullName || 'Verified Seller',
      vendorPhone: currentUser?.phone || '',
      vendorAccount: currentUser?.accountNumber || '',
      vendorTrustScore: 99,
      vendorRating: 5.0,
      vendorReviewsCount: 1,
      buyerName: resolvedBuyer.fullName,
      buyerPhone: resolvedBuyer.phone,
      buyerAccount: resolvedBuyer.accountNumber,
      itemName,
      amount: amt,
      expectedDeliveryDate: deliveryDate,
    });
    setItemName('');
    setBuyerQuery('');
    setResolvedBuyer(null);
    setAmountStr('1500');
    onClose();
  };

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4">
        <div className="animate-sheet-up max-h-[90vh] w-full max-w-[430px] overflow-y-auto rounded-t-3xl bg-[#F3F6FB] shadow-2xl sm:rounded-3xl">
          <div className="flex items-center justify-between bg-[#0B2249] px-5 py-4 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#059669]/20 text-[#34D399]">
                <Send className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-[15px] font-bold">Send Shield Pay Request</h3>
                <p className="text-[11px] text-white/60">Buyer has 24 hours to pay into TRANSFER Escrow</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="rounded-full bg-white/10 p-1.5 text-white/80 hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5 p-5">
            <div className="tf-card p-3.5">
              <p className="text-[10.5px] font-semibold text-[#526480]">Sending as Verified Vendor</p>
              <p className="text-[13.5px] font-bold text-[#07142B]">{currentUser?.fullName || 'Your Account'}</p>
              <p className="font-mono-code text-[11px] text-[#52525B]">
                TRANSFER Acct: {currentUser?.accountNumber}
              </p>
            </div>

            <div>
              <label className="text-[11.5px] font-semibold text-[#07142B]">Buyer Phone or TRANSFER Account</label>
              <input
                type="text"
                required
                value={buyerQuery}
                onChange={(e) => setBuyerQuery(e.target.value)}
                placeholder="Enter buyer's 10-digit TRANSFER account or phone"
                className="font-mono-code mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[13px] font-semibold text-[#07142B] focus:border-[#0B2249] focus:outline-none"
              />
              {resolvedBuyer ? (
                <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-[#059669]">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {resolvedBuyer.fullName} ({resolvedBuyer.accountNumber})
                </p>
              ) : buyerDigits.length >= 10 ? (
                <p className="mt-1 text-[11px] font-semibold text-amber-700">
                  No registered TRANSFER account found for {buyerDigits}.
                </p>
              ) : null}
            </div>

            <div>
              <label className="text-[11.5px] font-semibold text-[#07142B]">Agreed Item or Service</label>
              <input
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g. PlayStation 5 DualSense Controller (White)"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[13px] text-[#07142B] focus:border-[#0B2249] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11.5px] font-semibold text-[#07142B]">Agreed Amount (₦)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value.replace(/[^\d]/g, ''))}
                  className="tabular-nums mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[15px] font-extrabold text-[#07142B] focus:border-[#0B2249] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[11.5px] font-semibold text-[#07142B]">Expected Delivery</label>
                <div className="relative mt-1">
                  <Calendar className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    required
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    placeholder="Dec 31, 2026"
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-2.5 pl-8 text-[12.5px] font-semibold text-[#07142B] focus:border-[#0B2249] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-emerald-50 px-3 py-2.5 text-[11px] leading-relaxed text-emerald-900">
              Buyer gets <strong>24 hours</strong> to pay into escrow, then a <strong>7-day inspection window</strong>{' '}
              after you submit proof of delivery. <strong>₦0 release fee</strong> on confirmation.
            </div>

            <button
              type="submit"
              disabled={!itemName.trim() || !resolvedBuyer || (Number(amountStr) || 0) <= 0}
              className="w-full rounded-2xl bg-[#059669] py-3.5 text-[14px] font-bold text-white shadow-sm transition hover:bg-[#047857] active:scale-[0.98] disabled:opacity-45"
            >
              Send {formatNaira(Number(amountStr) || 0)} Shield Request
            </button>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
};

/* ---------- 2. Vendor: Upload Proof of Delivery Modal ---------- */
export const SubmitProofModal: React.FC<{
  order: EscrowOrder | null;
  onClose: () => void;
}> = ({ order, onClose }) => {
  const { submitDeliveryProof } = useApp();
  const [method, setMethod] = useState('GIG Logistics Waybill + Drop-off Photo');
  const [trackingRef, setTrackingRef] = useState('GIG-904-281');
  const [note, setNote] = useState('Item delivered in sealed condition. Photo & signed waybill attached.');

  if (!order) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitDeliveryProof(order.id, { method, trackingRef, note });
    onClose();
  };

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4">
        <div className="animate-sheet-up w-full max-w-[430px] overflow-hidden rounded-t-3xl bg-[#F3F6FB] shadow-2xl sm:rounded-3xl">
          <div className="flex items-center justify-between bg-[#0B2249] px-5 py-4 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#059669]/20 text-[#34D399]">
                <Upload className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-[15px] font-bold">Submit Proof of Delivery</h3>
                <p className="text-[11px] text-white/60">Starts buyer&apos;s 7-day inspection window</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="rounded-full bg-white/10 p-1.5 text-white/80 hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5 p-5">
            <div className="tf-card p-3.5">
              <p className="text-[11px] text-[#526480]">Held Safely in TRANSFER Escrow</p>
              <p className="text-[13.5px] font-bold text-[#07142B]">{order.itemName}</p>
              <p className="tabular-nums mt-0.5 text-[18px] font-extrabold text-[#059669]">
                {formatNaira(order.amount)}
              </p>
            </div>

            <div>
              <label className="text-[11.5px] font-semibold text-[#07142B]">Proof Type / Courier</label>
              <input
                type="text"
                required
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[13px] text-[#07142B] focus:border-[#0B2249] focus:outline-none"
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {[
                  'GIG Logistics Waybill + Photo',
                  'Gokada Drop-off Photo',
                  'Service Completion Photos',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setMethod(preset)}
                    className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[10.5px] font-semibold text-[#52525B] hover:border-[#0B2249]"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[11.5px] font-semibold text-[#07142B]">Tracking / Waybill Reference</label>
              <input
                type="text"
                required
                value={trackingRef}
                onChange={(e) => setTrackingRef(e.target.value)}
                className="font-mono-code mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[13px] font-bold text-[#07142B] focus:border-[#0B2249] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[11.5px] font-semibold text-[#07142B]">Delivery Proof Note</label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3 text-[12.5px] text-[#07142B] focus:border-[#0B2249] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900">
              <Camera className="h-4 w-4 shrink-0 text-amber-600" />
              Funds are NOT released immediately — buyer gets 7 days to inspect and confirm.
            </div>

            <button
              type="submit"
              className="w-full rounded-2xl bg-[#059669] py-3.5 text-[14px] font-bold text-white shadow-sm transition hover:bg-[#047857] active:scale-[0.98]"
            >
              Upload Proof &amp; Notify Buyer
            </button>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
};

/* ---------- 3. Open Dispute Modal (During 7-Day Inspection OR 15-Day Post-Confirm Window) ---------- */
export const OpenDisputeModal: React.FC<{
  order: EscrowOrder | null;
  onClose: () => void;
}> = ({ order, onClose }) => {
  const { openShieldDispute } = useApp();
  const [reason, setReason] = useState('Item arrived defective / does not match agreed specifications');

  if (!order) return null;

  const isPostConfirm = order.status === 'released';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    openShieldDispute(order.id, reason);
    onClose();
  };

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4">
        <div className="animate-sheet-up w-full max-w-[430px] overflow-hidden rounded-t-3xl bg-[#F3F6FB] shadow-2xl sm:rounded-3xl">
          <div className="flex items-center justify-between bg-red-600 px-5 py-4 text-white">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="h-5 w-5" />
              <div>
                <h3 className="text-[15px] font-bold">
                  {isPostConfirm ? '15-Day Post-Confirm Dispute' : 'Open Shield Dispute'}
                </h3>
                <p className="text-[11px] text-white/80">Starts 48-hour Evidence Review for both sides</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="rounded-full bg-white/15 p-1.5 text-white hover:bg-white/25"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5 p-5">
            <div className="tf-card p-3.5">
              <p className="text-[11px] text-[#526480]">{order.vendorName}</p>
              <p className="text-[13.5px] font-bold text-[#07142B]">{order.itemName}</p>
              <p className="tabular-nums mt-0.5 text-[17px] font-extrabold text-red-600">
                {formatNaira(order.amount)}
              </p>
            </div>

            <div>
              <label className="text-[11.5px] font-semibold text-[#07142B]">What went wrong?</label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {[
                  'Item defective after testing',
                  'Wrong size / fake product',
                  'Incomplete delivery',
                  'Never received item',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setReason(preset)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      reason === preset
                        ? 'bg-red-600 text-white'
                        : 'border border-slate-200 bg-white text-[#52525B]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3 text-[12.5px] text-[#07142B] focus:border-red-500 focus:outline-none"
              />
            </div>

            <div className="rounded-xl bg-zinc-900 px-3.5 py-2.5 text-[11px] text-white/85">
              Both you and the vendor will get <strong className="text-[#34D399]">48 hours</strong> to upload receipts,
              chat screenshots, photos, or delivery logs for TRANSFER review.
            </div>

            <button
              type="submit"
              className="w-full rounded-2xl bg-red-600 py-3.5 text-[14px] font-bold text-white shadow-sm transition hover:bg-red-700 active:scale-[0.98]"
            >
              Lodge Dispute &amp; Start 48h Review
            </button>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
};

/* ---------- 4. 48-Hour Evidence Locker & Case Review Modal (Shared by Buyer & Vendor) ---------- */
export const EvidenceLockerModal: React.FC<{
  order: EscrowOrder | null;
  activeParty: 'buyer' | 'vendor';
  onClose: () => void;
}> = ({ order, activeParty, onClose }) => {
  const { uploadDisputeEvidence, resolveShieldDispute } = useApp();
  const [evidenceType, setEvidenceType] = useState<EscrowEvidence['evidenceType']>(
    activeParty === 'buyer' ? 'Photo' : 'Delivery Log'
  );
  const [note, setNote] = useState('');

  if (!order) return null;

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    uploadDisputeEvidence(order.id, { party: activeParty, evidenceType, note });
    setNote('');
  };

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4">
        <div className="animate-sheet-up flex max-h-[90vh] w-full max-w-[430px] flex-col overflow-hidden rounded-t-3xl bg-[#F3F6FB] shadow-2xl sm:rounded-3xl">
          <div className="flex items-center justify-between bg-[#0B2249] px-5 py-4 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400">
                <Scale className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="text-[15px] font-bold">48-Hour Evidence Review</h3>
                <p className="text-[11px] text-amber-300">
                  Uploading as {activeParty === 'buyer' ? 'Buyer (Receiver)' : 'Vendor (Seller)'} • {order.disputeHoursLeft ?? 48}h left
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="rounded-full bg-white/10 p-1.5 text-white/80 hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-4 overflow-y-auto p-5">
            {/* Case Summary */}
            <div className="rounded-2xl border border-red-200 bg-red-50 p-3.5">
              <p className="text-[10.5px] font-bold tracking-wider text-red-700 uppercase">
                {order.disputeFromPostConfirm ? '15-Day Post-Confirmation Dispute' : 'Inspection Dispute'}
              </p>
              <p className="mt-1 text-[13px] font-bold text-[#07142B]">{order.disputeReason}</p>
              <p className="mt-0.5 text-[11px] text-[#52525B]">
                {order.itemName} • <strong className="tabular-nums">{formatNaira(order.amount)}</strong>
              </p>
            </div>

            {/* Upload Supporting Evidence Form */}
            <form onSubmit={handleUpload} className="tf-card space-y-3 p-4">
              <p className="text-[12px] font-bold text-[#07142B]">
                Upload {activeParty === 'buyer' ? 'Buyer' : 'Vendor'} Supporting Evidence
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {(['Photo', 'Chat Screenshot', 'Receipt', 'Delivery Log'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setEvidenceType(t)}
                    className={`rounded-xl py-2 text-[11.5px] font-bold transition ${
                      evidenceType === t
                        ? 'bg-[#0B2249] text-white'
                        : 'border border-slate-200 bg-[#F3F6FB] text-[#52525B]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                required
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  activeParty === 'buyer'
                    ? 'Describe your photo, chat screenshot, or receipt proof...'
                    : 'Attach dispatch waybill, signed delivery log, or packaging proof...'
                }
                className="w-full rounded-xl border border-slate-200 bg-[#F3F6FB] p-3 text-[12.5px] text-[#07142B] focus:border-[#0B2249] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={!note.trim()}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#059669] py-2.5 text-[12.5px] font-bold text-white disabled:opacity-45"
              >
                <Upload className="h-3.5 w-3.5" />
                Submit {evidenceType}
              </button>
            </form>

            {/* Submitted Evidence Locker */}
            <div className="space-y-2">
              <p className="text-[11.5px] font-bold tracking-wider text-[#526480] uppercase">
                Submitted Evidence ({order.evidence.length})
              </p>
              {order.evidence.length === 0 ? (
                <div className="tf-card p-4 text-center text-[12px] text-[#526480]">
                  No evidence uploaded yet. Both sides have 48 hours to submit proof.
                </div>
              ) : (
                order.evidence.map((ev) => (
                  <div key={ev.id} className="tf-card flex items-start gap-2.5 p-3">
                    <FileCheck2
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        ev.party === 'buyer' ? 'text-[#059669]' : 'text-amber-600'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            ev.party === 'buyer'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {ev.party === 'buyer' ? 'Buyer' : 'Vendor'} • {ev.evidenceType}
                        </span>
                        <span className="text-[10px] text-[#A1A1AA]">{ev.uploadedAt}</span>
                      </div>
                      <p className="mt-1 text-[12px] text-[#07142B]">{ev.note}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Demo Resolution Simulator */}
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
              <p className="text-[11px] font-bold text-[#52525B]">Simulate TRANSFER Review Decision (Demo)</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resolveShieldDispute(order.id, 'refund_buyer');
                    onClose();
                  }}
                  className="rounded-xl bg-[#059669] py-2 text-[11.5px] font-bold text-white"
                >
                  Refund Buyer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resolveShieldDispute(order.id, 'release_vendor');
                    onClose();
                  }}
                  className="rounded-xl bg-[#0B2249] py-2 text-[11.5px] font-bold text-white"
                >
                  Release to Vendor
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
