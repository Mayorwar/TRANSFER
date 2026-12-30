import React, { useState, useMemo } from 'react';
import {
  Eye,
  EyeOff,
  Copy,
  Send,
  SmartphoneNfc,
  ShieldCheck,
  Hash,
  TrendingUp,
  Lock,
  ChevronRight,
  ArrowUpRight,
  ArrowDownLeft,
  ShieldAlert,
  CheckCircle2,
  Users,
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
      {/* 1. Signature Midnight Dark Blue & Slightly Yellow Balance Card */}
      <section className="tf-metal-card relative overflow-hidden rounded-[30px] p-5.5 text-white">
        {/* Subtle warm-yellow metallic arcs */}
        <div className="pointer-events-none absolute -top-16 -right-14 h-48 w-48 rounded-full border border-yellow-300/18" />
        <div className="pointer-events-none absolute -top-8 -right-6 h-30 w-30 rounded-full border border-yellow-200/14" />

        <div className="relative flex items-center justify-between gap-2">
          <button
            onClick={copyAccountNumber}
            className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 font-mono-code text-[11px] font-semibold text-white ring-1 ring-yellow-300/25 backdrop-blur-xs transition hover:bg-white/18 active:scale-95"
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-[#FACC15]" />
            <span>{copiedAcct ? 'Copied ✓' : formattedAcct}</span>
            {!copiedAcct && <Copy className="h-3 w-3 text-[#FACC15]" />}
          </button>

          <button
            onClick={() => setHistorySheetOpen(true)}
            className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white ring-1 ring-white/15 backdrop-blur-xs transition hover:bg-white/18 active:scale-95"
          >
            <History className="h-3 w-3 text-[#FACC15]" />
            History
            <ChevronRight className="h-3 w-3 text-white/75" />
          </button>
        </div>

        <div className="relative mt-5">
          <div className="flex items-center gap-1.5 text-[12px] font-medium text-blue-100/75">
            <span>Available Balance</span>
            <button
              onClick={toggleHideBalance}
              className="rounded-full p-1 text-blue-100/75 transition hover:bg-white/15 hover:text-white"
              aria-label="Toggle balance visibility"
            >
              {state.hideBalance ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>
          <div className="tabular-nums font-display mt-1 text-[36px] font-extrabold leading-none tracking-tight text-white">
            {state.hideBalance ? '₦ ••••••••' : formatNaira(state.balance, true)}
          </div>
          <p className="mt-2 text-[10.5px] font-medium text-yellow-200/85">
            Tier 3 Verified • Tap account number above to receive money
          </p>
        </div>

        <div className="relative mt-5 grid grid-cols-2 gap-2.5">
          <button
            onClick={onOpenSend}
            className="tf-btn-yellow flex items-center justify-center gap-2 rounded-2xl py-3.5 text-[13.5px] font-extrabold text-[#07142B]"
          >
            <Send className="h-4 w-4" />
            Send Money
          </button>
          <button
            onClick={() => onNavigate('pay')}
            className="flex items-center justify-center gap-2 rounded-2xl bg-white/12 py-3.5 text-[13.5px] font-bold text-white ring-1 ring-white/18 backdrop-blur-xs transition hover:bg-white/20 active:scale-[0.98]"
          >
            <SmartphoneNfc className="h-4 w-4 text-[#FACC15]" />
            SoftPOS Tap
          </button>
        </div>
      </section>

      {/* 2. Crisp Dark Blue & Subtle Yellow Quick Actions */}
      <section className="tf-card grid grid-cols-4 gap-1 p-2.5">
        {[
          {
            label: 'Vaults',
            icon: Users,
            bg: 'bg-[#0B2249]/8 text-[#0B2249] ring-[#0B2249]/15',
            onClick: () => onNavigate('vaults'),
          },
          {
            label: 'Shield',
            icon: ShieldCheck,
            bg: 'bg-yellow-50 text-[#CA8A04] ring-yellow-400/35',
            onClick: () => onNavigate('shield'),
          },
          {
            label: '*955#',
            icon: Hash,
            bg: 'bg-blue-50 text-[#13346B] ring-blue-900/12',
            onClick: onOpenUssd,
          },
          {
            label: 'Verify',
            icon: ShieldAlert,
            bg: 'bg-emerald-50 text-[#059669] ring-emerald-500/20',
            onClick: onOpenScamChecker,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              onClick={item.onClick}
              className="group flex flex-col items-center justify-center gap-1.5 rounded-2xl py-2 transition hover:bg-[#F3F6FB] active:scale-95"
            >
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-2xl ring-1 transition-transform group-hover:scale-105 ${item.bg}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <span className="text-[11px] font-bold text-[#07142B]">{item.label}</span>
            </button>
          );
        })}
      </section>

      {/* 3. Neat Overview Card */}
      <section>
        <p className="mb-2 px-1 text-[11px] font-bold tracking-wider text-[#526480] uppercase">
          Overview
        </p>

        <div className="tf-card divide-y divide-slate-100 overflow-hidden">
          {/* Row A: Anti-Inflation Round-Up */}
          <div className="p-4">
            <div className="flex items-center justify-between gap-3">
              <button
                onClick={() => setRoundUpOpen((s) => !s)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-yellow-50 text-[#CA8A04] ring-1 ring-yellow-400/35">
                  <TrendingUp className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[#526480]">
                    Anti-Inflation Round-Up (Optional) • <span className="text-[#CA8A04]">18.5% p.a.</span>
                  </p>
                  <p className="tabular-nums mt-0.5 text-[13px] leading-snug font-bold text-[#07142B]">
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
                  state.roundUpEnabled ? 'bg-[#0B2249]' : 'bg-slate-300'
                }`}
                aria-label="Toggle auto round-up"
              >
                <span
                  className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full shadow-xs transition-transform ${
                    state.roundUpEnabled ? 'translate-x-5 bg-[#FACC15]' : 'translate-x-0 bg-white'
                  }`}
                />
              </button>
            </div>

            {roundUpOpen && (
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <span className="text-[11.5px] text-[#526480]">Boost T-Bill Shield:</span>
                <div className="flex gap-1.5">
                  {[1000, 2500].map((amt) => (
                    <button
                      key={amt}
                      onClick={() => boostRoundUp(amt)}
                      className="tabular-nums rounded-full bg-[#0B2249] px-3 py-1 text-[11.5px] font-bold text-[#FACC15] transition active:scale-95"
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
              className="block w-full p-4 text-left transition hover:bg-blue-50/40 active:scale-[0.995]"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#0B2249] text-[#FACC15] shadow-xs">
                    <Lock className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[#526480]">
                      Active Vault • {paidMembers}/{primaryVault.members.length} paid
                    </p>
                    <p className="truncate text-[13.5px] font-bold text-[#07142B]">{primaryVault.name}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5 text-right">
                  <div>
                    <p className="tabular-nums text-[13.5px] font-extrabold text-[#07142B]">
                      {formatNaira(primaryVault.collectedAmount)}
                    </p>
                    <p className="tabular-nums text-[10.5px] text-[#526480]">
                      of {formatNaira(primaryVault.targetAmount)}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </div>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#0B2249] via-[#153B7A] to-[#EAB308] transition-all duration-500"
                  style={{ width: `${vaultPct}%` }}
                />
              </div>
            </button>
          ) : (
            <button
              onClick={() => onNavigate('vaults')}
              className="flex w-full items-center justify-between gap-3 p-4 text-left transition hover:bg-blue-50/40"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#0B2249]/8 text-[#0B2249]">
                  <Users className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className="text-[13px] font-bold text-[#07142B]">No Group Vaults Yet</p>
                  <p className="text-[11px] text-[#526480]">Create an Ajo Circle or Target Pool</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </button>
          )}
        </div>
      </section>

      {/* 4. Transaction History */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <p className="text-[11px] font-bold tracking-wider text-[#526480] uppercase">
            Transaction History
          </p>
          {filteredActivities.length > 5 && (
            <button
              onClick={() => setShowAllActivity((v) => !v)}
              className="text-[11.5px] font-bold text-[#0B2249] underline decoration-yellow-400 decoration-2 underline-offset-2"
            >
              {showAllActivity ? 'Show less' : `See all (${filteredActivities.length})`}
            </button>
          )}
        </div>

        {/* Total / In / Out Interactive Summary Bar */}
        <div className="tf-card grid grid-cols-3 divide-x divide-slate-100 overflow-hidden">
          <button
            onClick={() => setTxFilter('all')}
            className={`px-3 py-2.5 text-left transition ${
              txFilter === 'all'
                ? 'bg-[#07142B] text-white'
                : 'bg-white text-[#07142B] hover:bg-blue-50/50'
            }`}
          >
            <p className={`text-[10px] font-semibold uppercase ${txFilter === 'all' ? 'text-[#FACC15]' : 'text-[#526480]'}`}>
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
                : 'bg-white text-[#07142B] hover:bg-emerald-50/50'
            }`}
          >
            <p className={`text-[10px] font-semibold uppercase ${txFilter === 'in' ? 'text-emerald-100' : 'text-[#526480]'}`}>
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
                ? 'bg-[#0B2249] text-white'
                : 'bg-white text-[#07142B] hover:bg-blue-50/50'
            }`}
          >
            <p className={`text-[10px] font-semibold uppercase ${txFilter === 'out' ? 'text-[#FACC15]' : 'text-[#526480]'}`}>
              Out
            </p>
            <p className="tabular-nums mt-0.5 truncate text-[12.5px] font-extrabold">
              -{formatNaira(homeTxTotals.totalOut)}
            </p>
          </button>
        </div>

        <div className="tf-card divide-y divide-slate-100 overflow-hidden">
          {visibleActivities.length === 0 ? (
            <div className="p-6 text-center text-[12.5px] text-[#526480]">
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
                        : 'bg-zinc-100 text-[#07142B]'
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
                    <p className="truncate text-[13px] font-semibold text-[#07142B]">{item.title}</p>
                    <p className="truncate text-[11px] text-[#526480]">{item.subtitle}</p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p
                      className={`tabular-nums text-[13px] font-bold ${
                        isCredit ? 'text-[#059669]' : isLocked ? 'text-amber-700' : 'text-[#07142B]'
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
            <div className="animate-sheet-up w-full max-w-[430px] overflow-hidden rounded-t-3xl bg-[#F3F6FB] shadow-2xl sm:rounded-3xl">
              <div className="flex items-center justify-between bg-[#0B2249] px-5 py-4 text-white">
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
                  <p className="tabular-nums font-display mt-2 text-[30px] font-extrabold text-[#07142B]">
                    {selectedTx.direction === 'credit' ? '+' : selectedTx.direction === 'debit' ? '-' : ''}
                    {formatNaira(selectedTx.amount)}
                  </p>
                  <p className="mt-1 text-[13px] font-semibold text-[#07142B]">{selectedTx.title}</p>
                  <p className="text-[11.5px] text-[#526480]">{selectedTx.subtitle}</p>
                </div>

                <div className="tf-card divide-y divide-slate-100 text-[12.5px]">
                  <div className="flex justify-between px-4 py-3">
                    <span className="text-[#526480]">Status</span>
                    <span className="font-bold text-[#059669]">Completed ✓</span>
                  </div>
                  <div className="flex justify-between px-4 py-3">
                    <span className="text-[#526480]">Time</span>
                    <span className="font-semibold text-[#07142B]">{selectedTx.timestamp}</span>
                  </div>
                  <div className="flex justify-between px-4 py-3">
                    <span className="text-[#526480]">Reference</span>
                    <span className="font-mono-code font-bold text-[#07142B]">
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
                    className="flex items-center justify-center gap-1.5 rounded-2xl bg-[#0B2249] py-3 text-[12px] font-bold text-white transition hover:bg-[#13346B] active:scale-[0.98]"
                  >
                    <FileText className="h-3.5 w-3.5 text-[#FACC15]" />
                    PDF Receipt
                    <Download className="h-3 w-3 text-blue-200/75" />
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
                    <ImageIcon className="h-3.5 w-3.5 text-blue-100" />
                    Image (PNG)
                    <Download className="h-3 w-3 text-blue-100" />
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
