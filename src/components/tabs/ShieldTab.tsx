import React, { useState, useMemo, useEffect } from 'react';
import {
  Lock,
  CheckCircle2,
  Plus,
  AlertTriangle,
  BadgeCheck,
  ShoppingBag,
  Store,
  Clock,
  Search,
  Star,
  FileCheck2,
  Upload,
  CalendarClock,
  Scale,
  RotateCcw,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { EscrowOrder } from '../../types';
import { DirectoryAccount } from '../../services/api';
import { formatNaira } from '../../utils/format';
import { ModalPortal } from '../ModalPortal';
import {
  SendShieldRequestModal,
  SubmitProofModal,
  OpenDisputeModal,
  EvidenceLockerModal,
} from '../modals/ShieldModals';

const STEPS = [
  { key: 'request_sent', label: '24h Request' },
  { key: 'held_in_escrow', label: 'Held' },
  { key: 'inspection_window', label: '7d Inspect' },
  { key: 'released', label: 'Released' },
] as const;

function stepIndex(status: EscrowOrder['status']): number {
  switch (status) {
    case 'request_sent':
      return 0;
    case 'held_in_escrow':
      return 1;
    case 'inspection_window':
      return 2;
    case 'released':
      return 3;
    case 'disputed':
      return 2;
    case 'refunded':
      return 3;
  }
}

export const ShieldTab: React.FC = () => {
  const {
    state,
    payShieldRequest,
    declineShieldRequest,
    extendInspectionWindow,
    confirmAndReleaseShield,
    lookupTransferAccount,
    requestPinVerification,
  } = useApp();

  const [role, setRole] = useState<'buyer' | 'vendor'>('buyer');
  const [filter, setFilter] = useState<'active' | 'completed'>('active');

  // Privacy-safe Exact Vendor Account/Phone Lookup Modal
  const [lookupOpen, setLookupOpen] = useState(false);
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [matchedVendor, setMatchedVendor] = useState<DirectoryAccount | null>(null);
  const [lookupIsSelf, setLookupIsSelf] = useState(false);

  const lookupDigits = lookupQuery.replace(/\D/g, '').slice(0, 11);

  useEffect(() => {
    if (!lookupOpen || lookupDigits.length < 10) {
      setMatchedVendor(null);
      setLookupIsSelf(false);
      setLookupLoading(false);
      return;
    }
    let cancelled = false;
    setLookupLoading(true);
    const timer = window.setTimeout(async () => {
      const res = await lookupTransferAccount(lookupDigits);
      if (cancelled) return;
      setLookupLoading(false);
      if (res.found && res.account) {
        setLookupIsSelf(Boolean(res.isSelf));
        setMatchedVendor(res.account);
      } else {
        setLookupIsSelf(false);
        setMatchedVendor(null);
      }
    }, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [lookupOpen, lookupDigits, lookupTransferAccount]);

  // Lifecycle Modals
  const [sendReqOpen, setSendReqOpen] = useState(false);
  const [proofOrder, setProofOrder] = useState<EscrowOrder | null>(null);
  const [disputeOrder, setDisputeOrder] = useState<EscrowOrder | null>(null);
  const [evidenceOrderId, setEvidenceOrderId] = useState<string | null>(null);

  const evidenceOrder = useMemo(
    () => state.escrows.find((e) => e.id === evidenceOrderId) ?? null,
    [state.escrows, evidenceOrderId]
  );

  const activeOrders = useMemo(
    () => state.escrows.filter((e) => e.status !== 'released' && e.status !== 'refunded'),
    [state.escrows]
  );
  const completedOrders = useMemo(
    () => state.escrows.filter((e) => e.status === 'released' || e.status === 'refunded'),
    [state.escrows]
  );

  const displayedOrders = filter === 'active' ? activeOrders : completedOrders;

  const heldTotal = state.escrows
    .filter((e) => e.status === 'held_in_escrow' || e.status === 'inspection_window' || e.status === 'disputed')
    .reduce((sum, e) => sum + e.amount, 0);

  const releasedTotal = state.escrows
    .filter((e) => e.status === 'released')
    .reduce((sum, e) => sum + e.amount, 0);

  return (
    <div className="space-y-4 pb-4">
      {/* 1. Clean Title + Single Contextual Action */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-[20px] font-extrabold text-[#09090B]">Shield Pay</h2>
          <p className="text-[12px] text-[#52525B]">
            {role === 'buyer' ? '7-Day Inspect • 15-Day Dispute' : 'Send Requests & Delivery Proof'}
          </p>
        </div>

        {role === 'buyer' ? (
          <button
            onClick={() => setLookupOpen(true)}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-[12px] font-bold text-[#09090B] shadow-2xs transition hover:border-[#B91C1C] active:scale-95"
          >
            <Search className="h-3.5 w-3.5 text-[#991B1B]" />
            Lookup Vendor
          </button>
        ) : (
          <button
            onClick={() => setSendReqOpen(true)}
            className="flex shrink-0 items-center gap-1 rounded-full bg-[#09090B] px-3.5 py-2 text-[12px] font-bold text-white transition hover:bg-zinc-800 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5 text-[#F87171]" />
            Send Request
          </button>
        )}
      </div>

      {/* 2. Slim Separated Role Switcher (Buyer vs Vendor) */}
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-[#09090B]/10 p-1">
        <button
          onClick={() => setRole('buyer')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[12.5px] font-bold transition ${
            role === 'buyer' ? 'bg-[#09090B] text-white shadow-xs' : 'text-[#52525B]'
          }`}
        >
          <ShoppingBag className={`h-3.5 w-3.5 ${role === 'buyer' ? 'text-[#F87171]' : ''}`} />
          Buyer Side
        </button>
        <button
          onClick={() => setRole('vendor')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[12.5px] font-bold transition ${
            role === 'vendor' ? 'bg-[#09090B] text-white shadow-xs' : 'text-[#52525B]'
          }`}
        >
          <Store className={`h-3.5 w-3.5 ${role === 'vendor' ? 'text-[#F87171]' : ''}`} />
          Vendor Side
        </button>
      </div>

      {/* 3. Unified Single-Row Summary Bar */}
      <div className="tf-card grid grid-cols-2 divide-x divide-slate-100 p-4">
        <div className="pr-3">
          <p className="text-[11px] font-medium text-[#52525B]">
            {role === 'buyer' ? 'Held in Escrow' : 'Held by TRANSFER'}
          </p>
          <p className="tabular-nums font-display mt-0.5 text-[20px] font-extrabold text-[#09090B]">
            {formatNaira(heldTotal)}
          </p>
        </div>
        <div className="pl-4">
          {role === 'buyer' ? (
            <>
              <p className="text-[11px] font-medium text-[#52525B]">Protection Policy</p>
              <p className="mt-0.5 text-[13.5px] font-extrabold text-[#991B1B]">7d + 15d Shield</p>
              <p className="text-[10px] text-[#52525B]">48h evidence review</p>
            </>
          ) : (
            <>
              <p className="text-[11px] font-medium text-[#52525B]">Released (₦0 Fee)</p>
              <p className="tabular-nums font-display mt-0.5 text-[20px] font-extrabold text-[#991B1B]">
                {formatNaira(releasedTotal)}
              </p>
            </>
          )}
        </div>
      </div>

      {/* 4. Clean Filter Row */}
      <div className="flex items-center justify-between px-1">
        <p className="text-[11px] font-bold tracking-wider text-[#52525B] uppercase">
          {role === 'buyer' ? 'My Shield Deals' : 'Vendor Orders'}
        </p>
        <div className="flex gap-1.5">
          <button
            onClick={() => setFilter('active')}
            className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
              filter === 'active' ? 'bg-[#09090B] text-white' : 'bg-white text-[#52525B] ring-1 ring-zinc-200'
            }`}
          >
            Active ({activeOrders.length})
          </button>
          <button
            onClick={() => setFilter('completed')}
            className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
              filter === 'completed' ? 'bg-[#09090B] text-white' : 'bg-white text-[#52525B] ring-1 ring-zinc-200'
            }`}
          >
            Settled ({completedOrders.length})
          </button>
        </div>
      </div>

      {/* ==================== BUYER ORDERS ==================== */}
      {role === 'buyer' && (
        <div className="space-y-3.5">
          {displayedOrders.length === 0 ? (
            <div className="tf-card p-6 text-center">
              <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-2xl border border-black/[0.07] bg-[#F7F6F6] text-[#991B1B]">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <h3 className="font-display mt-3.5 text-[15.5px] font-extrabold text-[#0B0B0E]">
                No Buyer Shield Deals Yet
              </h3>
              <p className="mt-1.5 text-[12px] leading-relaxed text-[#5A5A66]">
                Funds stay safely locked in TRANSFER Escrow until delivery is verified — backed by a 7-day inspection
                window and 15-day dispute protection.
              </p>
              <button
                onClick={() => setLookupOpen(true)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#0B0B0E] px-4.5 py-2.5 text-[12px] font-bold text-white transition hover:bg-zinc-800 active:scale-95"
              >
                <Search className="h-3.5 w-3.5 text-red-400" />
                Verify a Vendor First
              </button>
            </div>
          ) : (
            displayedOrders.map((order) => {
              const activeIdx = stepIndex(order.status);
              const isDisputed = order.status === 'disputed';
              const isRefunded = order.status === 'refunded';

              return (
                <div key={order.id} className="tf-card p-4.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                        order.status === 'request_sent'
                          ? 'bg-amber-50 text-amber-800'
                          : order.status === 'held_in_escrow'
                          ? 'bg-zinc-100 text-[#09090B]'
                          : order.status === 'inspection_window' || order.status === 'released' || isRefunded
                          ? 'bg-red-50 text-[#991B1B]'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {order.status === 'request_sent' && (
                        <>
                          <Clock className="h-3 w-3 text-amber-600" />
                          Pay within 24h • {order.paymentExpiresAt}
                        </>
                      )}
                      {order.status === 'held_in_escrow' && (
                        <>
                          <Lock className="h-3 w-3 text-[#991B1B]" />
                          Held Safely in Escrow
                        </>
                      )}
                      {order.status === 'inspection_window' && (
                        <>
                          <CalendarClock className="h-3 w-3 text-[#991B1B]" />
                          {order.inspectionDaysTotal}d Inspect • {order.inspectionEndsLabel}
                        </>
                      )}
                      {order.status === 'released' && (
                        <>
                          <CheckCircle2 className="h-3 w-3 text-[#991B1B]" />
                          Released (₦0 Fee)
                        </>
                      )}
                      {isDisputed && (
                        <>
                          <AlertTriangle className="h-3 w-3 text-red-600" />
                          48h Evidence Review
                        </>
                      )}
                      {isRefunded && (
                        <>
                          <RotateCcw className="h-3 w-3 text-[#991B1B]" />
                          Refunded
                        </>
                      )}
                    </span>

                    <span className="flex items-center gap-0.5 text-[11px] font-bold text-[#52525B]">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {order.vendorRating}
                    </span>
                  </div>

                  <div className="mt-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="flex items-center gap-1 text-[14.5px] font-bold text-[#09090B]">
                        {order.vendorName}
                        <BadgeCheck className="h-3.5 w-3.5 text-[#991B1B]" />
                      </h3>
                      <p className="mt-0.5 text-[12px] text-[#52525B]">{order.itemName}</p>
                      <p className="mt-0.5 text-[11px] text-[#52525B]">Due {order.expectedDeliveryDate}</p>
                    </div>
                    <p className="tabular-nums shrink-0 font-display text-[17px] font-extrabold text-[#09090B]">
                      {formatNaira(order.amount)}
                    </p>
                  </div>

                  {/* Clean Stepper */}
                  <div className="mt-4">
                    <div className="relative flex items-start justify-between">
                      <div className="absolute top-2.5 right-6 left-6 h-0.5 bg-zinc-200" />
                      <div
                        className={`absolute top-2.5 left-6 h-0.5 transition-all duration-500 ${
                          isDisputed ? 'bg-red-500' : 'bg-[#991B1B]'
                        }`}
                        style={{ width: `calc(${(activeIdx / 3) * 100}% - 24px)` }}
                      />
                      {STEPS.map((step, idx) => {
                        const done = idx <= activeIdx;
                        return (
                          <div key={step.key} className="relative z-10 flex w-1/4 flex-col items-center text-center">
                            <div
                              className={`flex h-5 w-5 items-center justify-center rounded-full text-[9.5px] font-bold ${
                                done
                                  ? isDisputed && idx === activeIdx
                                    ? 'bg-red-600 text-white'
                                    : 'bg-[#991B1B] text-white'
                                  : 'bg-zinc-200 text-zinc-500'
                              }`}
                            >
                              {done ? '✓' : idx + 1}
                            </div>
                            <span className={`mt-1 text-[9.5px] font-semibold ${done ? 'text-[#09090B]' : 'text-zinc-400'}`}>
                              {step.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {order.deliveryProof && (
                    <div className="mt-3.5 rounded-xl bg-[#F6F5F6] px-3 py-2.5 text-[11.5px]">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 font-semibold text-[#09090B]">
                          <FileCheck2 className="h-3.5 w-3.5 text-[#991B1B]" />
                          {order.deliveryProof.method}
                        </span>
                        <span className="font-mono-code text-[10.5px] font-bold text-[#52525B]">
                          {order.deliveryProof.trackingRef}
                        </span>
                      </div>
                    </div>
                  )}

                  {order.status === 'request_sent' && (
                    <div className="mt-4 flex gap-2">
                      <button
                        onClick={async () => {
                          const pinOk = await requestPinVerification({
                            title: `Pay Shield Escrow`,
                            subtitle: `${order.vendorName} • ${order.itemName}`,
                            amount: order.amount,
                          });
                          if (pinOk) payShieldRequest(order.id);
                        }}
                        className="tf-btn-primary flex flex-1 items-center justify-center gap-1.5 rounded-2xl py-2.5 text-[12.5px] font-bold text-white"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        Pay &amp; Hold {formatNaira(order.amount)}
                      </button>
                      <button
                        onClick={() => declineShieldRequest(order.id)}
                        className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-[12px] font-bold text-[#52525B]"
                      >
                        Decline
                      </button>
                    </div>
                  )}

                  {order.status === 'held_in_escrow' && (
                    <div className="mt-4 flex items-center justify-between text-[11.5px] text-[#52525B]">
                      <span>Waiting for vendor proof of delivery</span>
                      <button onClick={() => setRole('vendor')} className="font-bold text-[#991B1B]">
                        Vendor Side →
                      </button>
                    </div>
                  )}

                  {order.status === 'inspection_window' && (
                    <div className="mt-4 space-y-2">
                      <button
                        onClick={async () => {
                          const pinOk = await requestPinVerification({
                            title: `Release Escrow Funds`,
                            subtitle: `Release to ${order.vendorName} (₦0 Fee)`,
                            amount: order.amount,
                          });
                          if (pinOk) confirmAndReleaseShield(order.id);
                        }}
                        className="tf-btn-primary flex w-full items-center justify-center gap-1.5 rounded-2xl py-2.5 text-[12.5px] font-bold text-white"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Confirm &amp; Release (₦0 Fee)
                      </button>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => extendInspectionWindow(order.id)}
                          disabled={order.inspectionExtended}
                          className="rounded-xl border border-slate-200 bg-white py-2 text-[11.5px] font-bold text-[#09090B] disabled:opacity-45"
                        >
                          {order.inspectionExtended ? '✓ Extended (+7d)' : 'Extend +7d (1x)'}
                        </button>
                        <button
                          onClick={() => setDisputeOrder(order)}
                          className="rounded-xl border border-red-200 bg-red-50 py-2 text-[11.5px] font-bold text-red-700"
                        >
                          Open Dispute
                        </button>
                      </div>
                    </div>
                  )}

                  {order.status === 'released' && order.postConfirmDaysLeft && order.postConfirmDaysLeft > 0 ? (
                    <div className="mt-3.5 flex items-center justify-between border-t border-zinc-100 pt-3 text-[11.5px]">
                      <span className="font-medium text-[#991B1B]">
                        {order.postConfirmDaysLeft}d post-confirm protection
                      </span>
                      <button
                        onClick={() => setDisputeOrder(order)}
                        className="font-bold text-red-600 hover:underline"
                      >
                        Report Defect
                      </button>
                    </div>
                  ) : null}

                  {isDisputed && (
                    <div className="mt-4">
                      <button
                        onClick={() => setEvidenceOrderId(order.id)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-[#09090B] py-2.5 text-[12px] font-bold text-white"
                      >
                        <Scale className="h-3.5 w-3.5 text-[#F87171]" />
                        48h Evidence Locker ({order.evidence.length})
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ==================== VENDOR ORDERS ==================== */}
      {role === 'vendor' && (
        <div className="space-y-3.5">
          {displayedOrders.length === 0 ? (
            <div className="tf-card p-7 text-center">
              <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-2xl bg-red-50 text-[#991B1B] ring-4 ring-red-50/70">
                <Store className="h-6 w-6" />
              </div>
              <h3 className="font-display mt-3 text-[15px] font-extrabold text-[#09090B]">
                Start Getting Paid via Shield
              </h3>
              <p className="mt-1 text-[12px] leading-relaxed text-[#52525B]">
                Send a Shield Pay request to your buyer. Once confirmed, funds release straight to your wallet with ₦0
                release fee.
              </p>
              <button
                onClick={() => setSendReqOpen(true)}
                className="tf-btn-crimson mt-4 inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-[12px] font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Send Shield Request
              </button>
            </div>
          ) : (
            displayedOrders.map((order) => {
              const isDisputed = order.status === 'disputed';
              const isRefunded = order.status === 'refunded';

              return (
                <div key={order.id} className="tf-card p-4.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                        order.status === 'request_sent'
                          ? 'bg-amber-50 text-amber-800'
                          : order.status === 'held_in_escrow' || order.status === 'released'
                          ? 'bg-red-50 text-[#991B1B]'
                          : order.status === 'inspection_window'
                          ? 'bg-zinc-100 text-[#09090B]'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {order.status === 'request_sent' && `Awaiting Payment (${order.paymentExpiresAt})`}
                      {order.status === 'held_in_escrow' && 'Buyer Paid • Safe to Deliver'}
                      {order.status === 'inspection_window' && `Buyer Inspecting (${order.inspectionDaysTotal}d)`}
                      {order.status === 'released' && '✓ Settled (₦0 Fee)'}
                      {isDisputed && '48h Dispute Review'}
                      {isRefunded && 'Refunded to Buyer'}
                    </span>
                    <span className="text-[10.5px] text-[#A1A1AA]">{order.updatedAt}</span>
                  </div>

                  <div className="mt-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-[#52525B]">
                        Buyer: {order.buyerAccount} • Due {order.expectedDeliveryDate}
                      </p>
                      <h3 className="mt-0.5 text-[14.5px] font-bold text-[#09090B]">{order.itemName}</h3>
                    </div>
                    <p className="tabular-nums shrink-0 font-display text-[17px] font-extrabold text-[#991B1B]">
                      +{formatNaira(order.amount)}
                    </p>
                  </div>

                  {order.status === 'request_sent' && (
                    <div className="mt-3.5 flex items-center justify-between border-t border-zinc-100 pt-3 text-[11.5px] text-[#52525B]">
                      <span>Waiting for buyer to pay within 24h</span>
                      <button onClick={() => setRole('buyer')} className="font-bold text-[#991B1B]">
                        Buyer Side →
                      </button>
                    </div>
                  )}

                  {order.status === 'held_in_escrow' && (
                    <div className="mt-4">
                      <button
                        onClick={() => setProofOrder(order)}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#09090B] py-2.5 text-[12.5px] font-bold text-white transition hover:bg-zinc-800 active:scale-[0.98]"
                      >
                        <Upload className="h-3.5 w-3.5 text-[#F87171]" />
                        Submit Proof of Delivery
                      </button>
                    </div>
                  )}

                  {order.status === 'inspection_window' && (
                    <div className="mt-3.5 flex items-center justify-between border-t border-zinc-100 pt-3 text-[11.5px] text-[#52525B]">
                      <span>{order.inspectionEndsLabel}</span>
                      <button onClick={() => setRole('buyer')} className="font-bold text-[#991B1B]">
                        Buyer Side →
                      </button>
                    </div>
                  )}

                  {order.status === 'released' && (
                    <div className="mt-3.5 flex items-center gap-1.5 border-t border-zinc-100 pt-3 text-[11.5px] font-semibold text-[#991B1B]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Credited to TRANSFER wallet with ₦0 release fee
                    </div>
                  )}

                  {isDisputed && (
                    <div className="mt-4">
                      <button
                        onClick={() => setEvidenceOrderId(order.id)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-[#09090B] py-2.5 text-[12px] font-bold text-white"
                      >
                        <Scale className="h-3.5 w-3.5 text-[#F87171]" />
                        Upload Vendor Evidence ({order.evidence.length})
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ==================== DEDICATED VENDOR LOOKUP MODAL ==================== */}
      {lookupOpen && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4">
            <div className="animate-sheet-up flex max-h-[86vh] w-full max-w-[430px] flex-col overflow-hidden rounded-t-3xl bg-[#F6F5F6] shadow-2xl sm:rounded-3xl">
              <div className="flex items-center justify-between bg-[#09090B] px-5 py-4 text-white">
                <div>
                  <h3 className="text-[15px] font-bold">Lookup Vendor on TRANSFER</h3>
                  <p className="text-[11px] text-white/60">Check Trust Score &amp; verified buyer reviews</p>
                </div>
                <button
                  onClick={() => setLookupOpen(false)}
                  className="rounded-full bg-white/10 p-1.5 text-white/80 hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 overflow-y-auto p-5">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={11}
                    value={lookupQuery}
                    onChange={(e) => setLookupQuery(e.target.value.replace(/\D/g, '').slice(0, 11))}
                    placeholder="Enter exact 10-digit account or phone..."
                    className="font-mono-code w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3 pl-10 text-[13px] font-semibold text-[#09090B] focus:border-[#B91C1C] focus:outline-none"
                  />
                </div>

                <div className="space-y-2.5">
                  {lookupDigits.length < 10 ? (
                    <div className="tf-card p-6 text-center text-[12px] leading-relaxed text-[#52525B]">
                      To protect user privacy, TRANSFER does not list other accounts publicly. Enter the vendor&apos;s
                      exact 10-digit account number or phone number to verify them.
                    </div>
                  ) : lookupLoading ? (
                    <div className="tf-card p-6 text-center text-[12.5px] text-[#52525B]">
                      Verifying account on TRANSFER...
                    </div>
                  ) : matchedVendor ? (
                    <div className="tf-card p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="flex items-center gap-1 text-[13.5px] font-bold text-[#09090B]">
                            {matchedVendor.fullName}
                            <BadgeCheck className="h-3.5 w-3.5 text-[#991B1B]" />
                          </p>
                          <p className="font-mono-code mt-0.5 text-[11px] font-semibold text-[#52525B]">
                            TRANSFER Acct: {matchedVendor.accountNumber}
                          </p>
                          <p className="font-mono-code text-[10.5px] text-[#52525B]">
                            Phone: {matchedVendor.phone}
                          </p>
                        </div>
                        <span className="inline-block rounded-full bg-red-50 px-2.5 py-0.5 text-[10px] font-bold text-[#991B1B]">
                          {lookupIsSelf ? 'Your Account' : 'Verified Tier 3'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="tf-card p-6 text-center text-[12.5px] text-amber-800">
                      No registered TRANSFER account matches <span className="font-mono-code font-bold">{lookupDigits}</span>.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      <SendShieldRequestModal open={sendReqOpen} onClose={() => setSendReqOpen(false)} />
      <SubmitProofModal order={proofOrder} onClose={() => setProofOrder(null)} />
      <OpenDisputeModal order={disputeOrder} onClose={() => setDisputeOrder(null)} />
      <EvidenceLockerModal
        order={evidenceOrder}
        activeParty={role}
        onClose={() => setEvidenceOrderId(null)}
      />
    </div>
  );
};
