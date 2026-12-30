import React, { useState, useMemo } from 'react';
import {
  Eye,
  EyeOff,
  Copy,
  Send,
  SmartphoneNfc,
  ShieldCheck,
  Radio,
  TrendingUp,
  Lock,
  ChevronRight,
  ArrowUpRight,
  ArrowDownLeft,
  Radar,
  CheckCircle2,
  Vault,
  X,
  History,
  FileText,
  Image as ImageIcon,
  Download,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ActivityItem, TabId } from '../../types';
import { formatNaira } from '../../utils/format';
import {
  downloadReceiptImage,
  downloadReceiptPdf,
  formatReceiptTimestamp,
  PaymentReceiptData,
} from '../../utils/receiptGenerator';
import { ModalPortal } from '../ModalPortal';
import { TransactionHistoryModal, UnifiedTxRow } from '../modals/TransactionHistoryModal';

interface Props {
  onNavigate: (tab: TabId) => void;
  onOpenScamChecker: () => void;
  onOpenUssd: () => void;
  onOpenSend: () => void;
}

export const HomeTab: React.FC<Props> = ({
  onNavigate,
  onOpenScamChecker,
  onOpenUssd,
  onOpenSend,
}) => {
  const { state, currentUser, toggleHideBalance, toggleRoundUp, boostRoundUp, pushToast } = useApp();
  const [roundUpOpen, setRoundUpOpen] = useState(false);
  const [txFilter, setTxFilter] = useState<'all' | 'in' | 'out'>('all');
  const [showAllActivity, setShowAllActivity] = useState(false);
  const [selectedTx, setSelectedTx] = useState<ActivityItem | null>(null);
  const [historySheetOpen, setHistorySheetOpen] = useState(false);
  const [copiedAcct, setCopiedAcct] = useState(false);

  const rawAcct = currentUser?.accountNumber || '8094412901';
  const formattedAcct = `${rawAcct.slice(0, 3)} ${rawAcct.slice(3, 6)} ${rawAcct.slice(6)}`;

  const homeHistoryRows: UnifiedTxRow[] = useMemo(
    () =>
      state.activities.map((a) => ({
        id: a.id,
        title: a.title,
        subtitle: a.subtitle,
        amount: a.amount,
        kind: a.direction,
        flow: a.direction === 'credit' ? 'in' : 'out',
        timestamp: a.timestamp,
        ref: a.id.toUpperCase().slice(0, 12),
      })),
    [state.activities]
  );

  const homeTxTotals = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    for (const a of state.activities) {
      if (a.direction === 'credit') totalIn += a.amount;
      else totalOut += a.amount;
    }
    return { total: totalIn + totalOut, totalIn, totalOut };
  }, [state.activities]);

  const primaryVault = state.vaults.find((v) => v.id === state.activeVaultId) ?? state.vaults[0];
  const vaultPct = primaryVault
    ? Math.min(100, Math.round((primaryVault.collectedAmount / primaryVault.targetAmount) * 100))
    : 0;
  const paidMembers = primaryVault ? primaryVault.members.filter((m) => m.status === 'paid').length : 0;

  const copyAccountNumber = () => {
    navigator.clipboard?.writeText(rawAcct).catch(() => {});
    setCopiedAcct(true);
    window.setTimeout(() => setCopiedAcct(false), 1800);
    pushToast('Account Number Copied', `${formattedAcct} • ${state.brand} MFB`, 'info');
  };

  const filteredActivities = useMemo(() => {
    if (txFilter === 'all') return state.activities;
    if (txFilter === 'in') return state.activities.filter((a) => a.direction === 'credit');
    return state.activities.filter((a) => a.direction !== 'credit');
  }, [state.activities, txFilter]);

  const visibleActivities = showAllActivity ? filteredActivities : filteredActivities.slice(0, 5);

  return (
    <div className="space-y-5 pb-4">
      {/* 1. Signature Obsidian Black & Deep Red Balance Card */}
      <section className="tf-metal-card relative overflow-hidden rounded-[30px] p-5.5 text-white">
        {/* Subtle crimson metallic arcs */}
        <div className="pointer-events-none absolute -top-16 -right-14 h-48 w-48 rounded-full border border-red-500/22" />
        <div className="pointer-events-none absolute -top-8 -right-6 h-30 w-30 rounded-full border border-red-400/18" />

        <div className="relative flex items-center justify-between gap-2">
          <button
            onClick={copyAccountNumber}
            className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 font-mono-code text-[11px] font-semibold text-white ring-1 ring-red-400/25 backdrop-blur-xs transition hover:bg-white/18 active:scale-95"
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-red-400" />
            <span>{copiedAcct ? 'Copied ✓' : formattedAcct}</span>
            {!copiedAcct && <Copy className="h-3 w-3 text-red-400" />}
          </button>

          <button
            onClick={() => setHistorySheetOpen(true)}
            className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white ring-1 ring-white/15 backdrop-blur-xs transition hover:bg-white/18 active:scale-95"
          >
            <History className="h-3 w-3 text-red-400" />
            History
            <ChevronRight className="h-3 w-3 text-white/75" />
          </button>
        </div>

        <div className="relative mt-5">
          <div className="flex items-center gap-1.5 text-[12px] font-medium text-zinc-300/80">
            <span>Available Balance</span>
            <button
              onClick={toggleHideBalance}
              className="rounded-full p-1 text-zinc-300/80 transition hover:bg-white/15 hover:text-white"
              aria-label="Toggle balance visibility"
            >
              {state.hideBalance ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>
          <div className="tabular-nums font-display mt-1 text-[36px] font-extrabold leading-none tracking-tight text-white">
            {state.hideBalance ? '₦ ••••••••' : formatNaira(state.balance, true)}
          </div>
          <p className="mt-2 text-[10.5px] font-medium text-red-200/80">
            Tier 3 Verified • Tap account number above to receive money
          </p>
        </div>

        <div className="relative mt-5 grid grid-cols-2 gap-2.5">
          <button
            onClick={onOpenSend}
            className="tf-btn-crimson flex items-center justify-center gap-2 rounded-2xl py-3.5 text-[13.5px] font-extrabold text-white"
          >
            <Send className="h-4 w-4" />
            Send Money
          </button>
          <button
            onClick={() => onNavigate('pay')}
            className="flex items-center justify-center gap-2 rounded-2xl bg-white/12 py-3.5 text-[13.5px] font-bold text-white ring-1 ring-white/18 backdrop-blur-xs transition hover:bg-white/20 active:scale-[0.98]"
          >
            <SmartphoneNfc className="h-4 w-4 text-red-400" />
            SoftPOS Tap
          </button>
        </div>
      </section>

      {/* 2. Real-Time Fintech Quick Actions (Vault, Shield, *955# Signal, Scam Radar) */}
      <section className="tf-card grid grid-cols-4 gap-1 p-2.5">
        {[
          {
            label: 'Vaults',
            icon: Vault,
            bg: 'bg-[#09090B] text-white ring-black/15',
            dot: 'bg-red-500',
            onClick: () => onNavigate('vaults'),
          },
          {
            label: 'Shield',
            icon: ShieldCheck,
            bg: 'bg-red-50 text-[#B91C1C] ring-red-500/20',
            dot: 'bg-emerald-500',
            onClick: () => onNavigate('shield'),
          },
          {
            label: '*955#',
            icon: Radio,
            bg: 'bg-zinc-100 text-[#09090B] ring-black/10',
            dot: 'bg-red-500',
            onClick: onOpenUssd,
          },
          {
            label: 'Verify',
            icon: Radar,
            bg: 'bg-gradient-to-br from-[#DC2626] to-[#991B1B] text-white ring-red-700/25',
            dot: 'bg-emerald-400',
            onClick: onOpenScamChecker,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              onClick={item.onClick}
              className="group flex flex-col items-center justify-center gap-1.5 rounded-2xl py-2 transition hover:bg-[#F6F5F6] active:scale-95"
            >
              <div
                className={`relative flex h-11.5 w-11.5 items-center justify-center rounded-2xl ring-1 transition-transform group-hover:scale-105 ${item.bg}`}
              >
                <Icon className="h-5 w-5" />
                <span
                  className={`absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white ${item.dot}`}
                />
              </div>
              <span className="text-[11px] font-bold text-[#09090B]">{item.label}</span>
            </button>
          );
        })}
      </section>

      {/* 3. Neat Overview Card */}
      <section>
        <p className="mb-2 px-1 text-[11px] font-bold tracking-wider text-[#52525B] uppercase">
          Overview
        </p>

        <div className="tf-card divide-y divide-zinc-100 overflow-hidden">
          {/* Row A: Anti-Inflation Round-Up */}
          <div className="p-4">
            <div className="flex items-center justify-between gap-3">
              <button
                onClick={() => setRoundUpOpen((s) => !s)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-[#B91C1C] ring-1 ring-red-500/15">
                  <TrendingUp className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[#52525B]">
                    Anti-Inflation Round-Up (Optional) • <span className="text-[#B91C1C]">18.5% p.a.</span>
                  </p>
                  <p className="tabular-nums mt-0.5 text-[13px] leading-snug font-bold text-[#09090B]">
                    {state.roundUpEnabled
                      ? `${formatNaira(state.roundUpSaved)} saved automatically this month`
                      : state.roundUpSaved > 0
                      ? `${formatNaira(state.roundUpSaved)} saved • Auto round-up off`
                      : 'Off — tap switch to optionally save spare change'}
                  </p>
                </div>
              </button>

              <button
                role="switch"
                aria-checked={state.roundUpEnabled}
                onClick={toggleRoundUp}
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                  state.roundUpEnabled ? 'bg-[#B91C1C]' : 'bg-zinc-300'
                }`}
                aria-label="Toggle auto round-up"
              >
                <span
                  className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                    state.roundUpEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {roundUpOpen && (
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-zinc-100 pt-3">
                <span className="text-[11.5px] text-[#52525B]">Boost T-Bill Shield:</span>
                <div className="flex gap-1.5">
                  {[1000, 2500].map((amt) => (
                    <button
                      key={amt}
                      onClick={() => boostRoundUp(amt)}
                      className="tabular-nums rounded-full bg-[#09090B] px-3 py-1 text-[11.5px] font-bold text-red-400 transition active:scale-95"
                    >
                      +{formatNaira(amt)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Row B: Active Group Vault */}
          {primaryVault ? (
            <button
              onClick={() => onNavigate('vaults')}
              className="block w-full p-4 text-left transition hover:bg-red-50/35 active:scale-[0.995]"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#09090B] text-red-400 shadow-xs">
                    <Lock className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[#52525B]">
                      Active Vault • {paidMembers}/{primaryVault.members.length} paid
                    </p>
                    <p className="truncate text-[13.5px] font-bold text-[#09090B]">{primaryVault.name}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5 text-right">
                  <div>
                    <p className="tabular-nums text-[13.5px] font-extrabold text-[#09090B]">
                      {formatNaira(primaryVault.collectedAmount)}
                    </p>
                    <p className="tabular-nums text-[10.5px] text-[#52525B]">
                      of {formatNaira(primaryVault.targetAmount)}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-zinc-400" />
                </div>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#09090B] via-[#991B1B] to-[#DC2626] transition-all duration-500"
                  style={{ width: `${vaultPct}%` }}
                />
              </div>
            </button>
          ) : (
            <button
              onClick={() => onNavigate('vaults')}
              className="flex w-full items-center justify-between gap-3 p-4 text-left transition hover:bg-red-50/35"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#09090B] text-white">
                  <Vault className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className="text-[13px] font-bold text-[#09090B]">No Group Vaults Yet</p>
                  <p className="text-[11px] text-[#52525B]">Create an Ajo Circle or Target Pool</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-zinc-400" />
            </button>
          )}
        </div>
      </section>

      {/* 4. Transaction History */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <p className="text-[11px] font-bold tracking-wider text-[#52525B] uppercase">
            Transaction History
          </p>
          {filteredActivities.length > 5 && (
            <button
              onClick={() => setShowAllActivity((v) => !v)}
              className="text-[11.5px] font-bold text-[#B91C1C]"
            >
              {showAllActivity ? 'Show less' : `See all (${filteredActivities.length})`}
            </button>
          )}
        </div>

        {/* Total / In / Out Interactive Summary Bar */}
        <div className="tf-card grid grid-cols-3 divide-x divide-zinc-100 overflow-hidden">
          <button
            onClick={() => setTxFilter('all')}
            className={`px-3 py-2.5 text-left transition ${
              txFilter === 'all'
                ? 'bg-[#09090B] text-white'
                : 'bg-white text-[#09090B] hover:bg-zinc-50'
            }`}
          >
            <p className={`text-[10px] font-semibold uppercase ${txFilter === 'all' ? 'text-red-400' : 'text-[#52525B]'}`}>
              Total
            </p>
            <p className="tabular-nums mt-0.5 truncate text-[12.5px] font-extrabold">
              {formatNaira(homeTxTotals.total)}
            </p>
          </button>

          <button
            onClick={() => setTxFilter('in')}
            className={`px-3 py-2.5 text-left transition ${
              txFilter === 'in'
                ? 'bg-[#059669] text-white'
                : 'bg-white text-[#09090B] hover:bg-emerald-50/50'
            }`}
          >
            <p className={`text-[10px] font-semibold uppercase ${txFilter === 'in' ? 'text-emerald-100' : 'text-[#52525B]'}`}>
              In
            </p>
            <p
              className={`tabular-nums mt-0.5 truncate text-[12.5px] font-extrabold ${
                txFilter === 'in' ? 'text-white' : 'text-[#059669]'
              }`}
            >
              +{formatNaira(homeTxTotals.totalIn)}
            </p>
          </button>

          <button
            onClick={() => setTxFilter('out')}
            className={`px-3 py-2.5 text-left transition ${
              txFilter === 'out'
                ? 'bg-gradient-to-br from-[#DC2626] to-[#991B1B] text-white'
                : 'bg-white text-[#09090B] hover:bg-red-50/50'
            }`}
          >
            <p className={`text-[10px] font-semibold uppercase ${txFilter === 'out' ? 'text-red-100' : 'text-[#52525B]'}`}>
              Out
            </p>
            <p className="tabular-nums mt-0.5 truncate text-[12.5px] font-extrabold">
              -{formatNaira(homeTxTotals.totalOut)}
            </p>
          </button>
        </div>

        <div className="tf-card divide-y divide-slate-100 overflow-hidden">
          {visibleActivities.length === 0 ? (
            <div className="p-6 text-center text-[12.5px] text-[#52525B]">
              No transactions in this category yet.
            </div>
          ) : (
            visibleActivities.map((item) => {
              const isCredit = item.direction === 'credit';
              const isLocked = item.direction === 'locked';
              return (
                <button
                  key={item.id}
                  onClick={() => setSelectedTx(item)}
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-zinc-50/70"
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      isCredit
                        ? 'bg-emerald-50 text-[#059669]'
                        : isLocked
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-zinc-100 text-[#09090B]'
                    }`}
                  >
                    {isCredit ? (
                      <ArrowDownLeft className="h-4 w-4" />
                    ) : isLocked ? (
                      <Lock className="h-3.5 w-3.5" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-[#09090B]">{item.title}</p>
                    <p className="truncate text-[11px] text-[#52525B]">{item.subtitle}</p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p
                      className={`tabular-nums text-[13px] font-bold ${
                        isCredit ? 'text-[#059669]' : isLocked ? 'text-amber-700' : 'text-[#09090B]'
                      }`}
                    >
                      {isCredit ? '+' : isLocked ? '' : '-'}
                      {formatNaira(item.amount)}
                    </p>
                    <p className="text-[10px] text-[#A1A1AA]">{item.timestamp}</p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Transaction Detail Receipt Sheet */}
      {selectedTx && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4">
            <div className="animate-sheet-up w-full max-w-[430px] overflow-hidden rounded-t-3xl bg-[#F6F5F6] shadow-2xl sm:rounded-3xl">
              <div className="flex items-center justify-between bg-[#09090B] px-5 py-4 text-white">
                <div>
                  <h3 className="text-[15px] font-bold">Transaction Receipt</h3>
                  <p className="text-[11px] text-[#34D399]">Verified • {state.brand} Ledger</p>
                </div>
                <button
                  onClick={() => setSelectedTx(null)}
                  className="rounded-full bg-white/10 p-1.5 text-white/80 hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-4 p-5">
                <div className="tf-card p-5 text-center">
                  <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-700 uppercase">
                    {selectedTx.direction === 'credit'
                      ? 'Credit Received'
                      : selectedTx.direction === 'locked'
                      ? 'Funds Locked'
                      : 'Debit Settled'}
                  </span>
                  <p className="tabular-nums font-display mt-2 text-[30px] font-extrabold text-[#09090B]">
                    {selectedTx.direction === 'credit' ? '+' : selectedTx.direction === 'debit' ? '-' : ''}
                    {formatNaira(selectedTx.amount)}
                  </p>
                  <p className="mt-1 text-[13px] font-semibold text-[#09090B]">{selectedTx.title}</p>
                  <p className="text-[11.5px] text-[#52525B]">{selectedTx.subtitle}</p>
                </div>

                <div className="tf-card divide-y divide-slate-100 text-[12.5px]">
                  <div className="flex justify-between px-4 py-3">
                    <span className="text-[#52525B]">Status</span>
                    <span className="font-bold text-[#059669]">Completed ✓</span>
                  </div>
                  <div className="flex justify-between px-4 py-3">
                    <span className="text-[#52525B]">Time</span>
                    <span className="font-semibold text-[#09090B]">{selectedTx.timestamp}</span>
                  </div>
                  <div className="flex justify-between px-4 py-3">
                    <span className="text-[#52525B]">Reference</span>
                    <span className="font-mono-code font-bold text-[#09090B]">
                      {selectedTx.id.toUpperCase().slice(0, 12)}
                    </span>
                  </div>
                </div>

                {/* Download Receipt as PDF or PNG Image */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      const txReceipt: PaymentReceiptData = {
                        reference: selectedTx.id.toUpperCase().slice(0, 14),
                        status:
                          selectedTx.direction === 'credit'
                            ? 'Credit Received'
                            : selectedTx.direction === 'locked'
                            ? 'Funds Locked'
                            : 'Payment Successful',
                        amount: selectedTx.amount,
                        fee: 0,
                        senderName: currentUser?.fullName || 'TRANSFER User',
                        senderAccount: rawAcct,
                        recipientName: selectedTx.title,
                        recipientBank: state.brand,
                        recipientAccount: selectedTx.subtitle.slice(0, 28),
                        narration: selectedTx.subtitle,
                        paymentChannel: `${state.brand} Real-Time Ledger`,
                        timestamp:
                          selectedTx.timestamp === 'Just now'
                            ? formatReceiptTimestamp()
                            : selectedTx.timestamp,
                        brand: state.brand,
                      };
                      const file = downloadReceiptPdf(txReceipt);
                      pushToast('PDF Receipt Downloaded', file, 'success');
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-2xl bg-[#09090B] py-3 text-[12px] font-bold text-white transition hover:bg-zinc-800 active:scale-[0.98]"
                  >
                    <FileText className="h-3.5 w-3.5 text-red-400" />
                    PDF Receipt
                    <Download className="h-3 w-3 text-zinc-400" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const txReceipt: PaymentReceiptData = {
                        reference: selectedTx.id.toUpperCase().slice(0, 14),
                        status:
                          selectedTx.direction === 'credit'
                            ? 'Credit Received'
                            : selectedTx.direction === 'locked'
                            ? 'Funds Locked'
                            : 'Payment Successful',
                        amount: selectedTx.amount,
                        fee: 0,
                        senderName: currentUser?.fullName || 'TRANSFER User',
                        senderAccount: rawAcct,
                        recipientName: selectedTx.title,
                        recipientBank: state.brand,
                        recipientAccount: selectedTx.subtitle.slice(0, 28),
                        narration: selectedTx.subtitle,
                        paymentChannel: `${state.brand} Real-Time Ledger`,
                        timestamp:
                          selectedTx.timestamp === 'Just now'
                            ? formatReceiptTimestamp()
                            : selectedTx.timestamp,
                        brand: state.brand,
                      };
                      const file = downloadReceiptImage(txReceipt);
                      pushToast('Image Receipt Downloaded', file, 'success');
                    }}
                    className="tf-btn-primary flex items-center justify-center gap-1.5 rounded-2xl py-3 text-[12px] font-bold text-white"
                  >
                    <ImageIcon className="h-3.5 w-3.5 text-red-100" />
                    Image (PNG)
                    <Download className="h-3 w-3 text-red-100" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      <TransactionHistoryModal
        open={historySheetOpen}
        title="Transaction History"
        subtitle={`${state.brand} Main Ledger • ${homeHistoryRows.length} records`}
        rows={homeHistoryRows}
        onClose={() => setHistorySheetOpen(false)}
      />
    </div>
  );
};
