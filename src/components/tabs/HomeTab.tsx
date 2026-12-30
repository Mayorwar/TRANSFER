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
  Headset,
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
  onOpenSupport: () => void;
  onOpenUssd: () => void;
  onOpenSend: () => void;
}

export const HomeTab: React.FC<Props> = ({
  onNavigate,
  onOpenScamChecker,
  onOpenSupport,
  onOpenUssd,
  onOpenSend,
}) => {
  const { state, currentUser, toggleHideBalance, toggleRoundUp, boostRoundUp, requestPinVerification, pushToast } = useApp();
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

  const formattedBalFull = formatNaira(state.balance, true);
  const dotIdx = formattedBalFull.lastIndexOf('.');
  const balWhole = dotIdx > -1 ? formattedBalFull.slice(0, dotIdx) : formattedBalFull;
  const balKobo = dotIdx > -1 ? formattedBalFull.slice(dotIdx) : '.00';

  return (
    <div className="space-y-5 pb-4">
      {/* 1. Executive Brushed Obsidian & Deep Crimson Private-Bank Card */}
      <section className="tf-metal-card relative overflow-hidden rounded-[24px] p-5.5 text-white">
        {/* Subtle architectural hairline sheen */}
        <div className="pointer-events-none absolute -top-20 -right-16 h-52 w-52 rounded-full border border-white/[0.06]" />
        <div className="pointer-events-none absolute right-8 bottom-0 h-px w-36 bg-gradient-to-r from-transparent via-red-500/45 to-transparent" />

        {/* Top Row: EMV Chip + Tier + Account Pill + Ledger */}
        <div className="relative flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="tf-emv-chip flex h-6 w-8 items-center justify-center rounded-[5px]">
              <div className="h-3.5 w-5 rounded-[2px] border border-white/25" />
            </div>
            <button
              onClick={copyAccountNumber}
              className="flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.06] px-2.5 py-1 font-mono-code text-[11px] font-semibold text-zinc-100 backdrop-blur-xs transition hover:bg-white/[0.12] active:scale-95"
            >
              <span>{copiedAcct ? 'Copied ✓' : formattedAcct}</span>
              {!copiedAcct && <Copy className="h-3 w-3 text-red-400" />}
            </button>
          </div>

          <button
            onClick={() => setHistorySheetOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-zinc-200 transition hover:bg-white/[0.12] active:scale-95"
          >
            <History className="h-3 w-3 text-red-400" />
            Ledger
          </button>
        </div>

        {/* Center Balance Display with Split Institutional Kobo */}
        <div className="relative mt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[10.5px] font-semibold tracking-[0.12em] text-zinc-400 uppercase">
              <span>Available Balance</span>
              <button
                onClick={toggleHideBalance}
                className="rounded-md p-1 text-zinc-400 transition hover:bg-white/10 hover:text-white"
                aria-label="Toggle balance visibility"
              >
                {state.hideBalance ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-[0.1em] text-zinc-400 uppercase">
              <CheckCircle2 className="h-3 w-3 text-red-400" />
              Tier 3
            </span>
          </div>

          <div className="tabular-nums font-display mt-1.5 flex items-baseline tracking-tight text-white">
            {state.hideBalance ? (
              <span className="text-[36px] font-extrabold leading-none">₦ ••••••••</span>
            ) : (
              <>
                <span className="text-[36px] font-extrabold leading-none">{balWhole}</span>
                <span className="text-[20px] font-bold leading-none text-white/50">{balKobo}</span>
              </>
            )}
          </div>
        </div>

        {/* Executive Dual CTA Bar */}
        <div className="relative mt-6 grid grid-cols-2 gap-2.5">
          <button
            onClick={onOpenSend}
            className="tf-btn-crimson flex items-center justify-center gap-2 rounded-xl py-3 text-[13px] font-bold tracking-wide text-white"
          >
            <Send className="h-3.5 w-3.5" />
            Send Money
          </button>
          <button
            onClick={() => onNavigate('pay')}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/14 bg-white/[0.07] py-3 text-[13px] font-semibold text-white backdrop-blur-xs transition hover:bg-white/[0.13] active:scale-[0.98]"
          >
            <SmartphoneNfc className="h-3.5 w-3.5 text-red-400" />
            SoftPOS Tap
          </button>
        </div>
      </section>

      {/* 2. Architectural Real-Time Quick Actions Strip (Mature & Disciplined) */}
      <section className="tf-card grid grid-cols-4 divide-x divide-black/[0.05] py-3">
        {[
          {
            label: 'Vaults',
            icon: Vault,
            accent: 'text-[#0B0B0E] group-hover:text-white',
            onClick: () => onNavigate('vaults'),
          },
          {
            label: 'Shield',
            icon: ShieldCheck,
            accent: 'text-[#991B1B] group-hover:text-white',
            onClick: () => onNavigate('shield'),
          },
          {
            label: '*955#',
            icon: Radio,
            accent: 'text-[#0B0B0E] group-hover:text-white',
            onClick: onOpenUssd,
          },
          {
            label: 'Verify',
            icon: Radar,
            accent: 'text-[#991B1B] group-hover:text-white',
            onClick: onOpenScamChecker,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              onClick={item.onClick}
              className="group flex flex-col items-center justify-center gap-2 px-1 py-0.5 transition active:scale-95"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-black/[0.06] bg-[#F7F6F6] transition-all duration-200 group-hover:border-[#0B0B0E] group-hover:bg-[#0B0B0E] group-hover:shadow-sm">
                <Icon className={`h-[18px] w-[18px] stroke-[2] transition-colors ${item.accent}`} />
              </div>
              <span className="text-[11px] font-semibold tracking-tight text-[#0B0B0E]">{item.label}</span>
            </button>
          );
        })}
      </section>

      {/* 3. Wealth & Group Overview */}
      <section>
        <p className="mb-2 px-1 text-[10.5px] font-bold tracking-[0.12em] text-[#5A5A66] uppercase">
          Portfolio &amp; Vaults
        </p>

        <div className="tf-card divide-y divide-black/[0.05] overflow-hidden">
          {/* Row A: Anti-Inflation Round-Up */}
          <div className="p-4">
            <div className="flex items-center justify-between gap-3">
              <button
                onClick={() => setRoundUpOpen((s) => !s)}
                className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-black/[0.06] bg-[#F7F6F6] text-[#991B1B]">
                  <TrendingUp className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[#5A5A66]">
                    Round-Up Treasury (Optional) • <span className="font-bold text-[#991B1B]">18.5% p.a.</span>
                  </p>
                  <p className="tabular-nums mt-0.5 text-[13px] leading-snug font-bold text-[#0B0B0E]">
                    {state.roundUpEnabled
                      ? `${formatNaira(state.roundUpSaved)} saved automatically this month`
                      : state.roundUpSaved > 0
                      ? `${formatNaira(state.roundUpSaved)} saved • Auto round-up off`
                      : 'Off — enable to optionally save spare change'}
                  </p>
                </div>
              </button>

              <button
                role="switch"
                aria-checked={state.roundUpEnabled}
                onClick={toggleRoundUp}
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                  state.roundUpEnabled ? 'bg-[#991B1B]' : 'bg-zinc-300'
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
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-black/[0.05] pt-3">
                <span className="text-[11.5px] font-medium text-[#5A5A66]">Quick Treasury Deposit:</span>
                <div className="flex gap-1.5">
                  {[1000, 2500].map((amt) => (
                    <button
                      key={amt}
                      onClick={async () => {
                        const ok = await requestPinVerification({
                          title: 'Treasury Deposit',
                          subtitle: '18.5% p.a. Anti-Inflation Round-Up',
                          amount: amt,
                        });
                        if (ok) boostRoundUp(amt);
                      }}
                      className="tabular-nums rounded-lg bg-[#0B0B0E] px-3 py-1 text-[11px] font-bold text-white transition hover:bg-[#991B1B] active:scale-95"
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
              className="block w-full p-4 text-left transition hover:bg-zinc-50/80 active:scale-[0.995]"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B0B0E] text-white shadow-2xs">
                    <Lock className="h-4 w-4 text-red-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#5A5A66]">
                      Active Vault • {paidMembers}/{primaryVault.members.length} paid
                    </p>
                    <p className="truncate text-[13.5px] font-bold text-[#0B0B0E]">{primaryVault.name}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5 text-right">
                  <div>
                    <p className="tabular-nums text-[13.5px] font-extrabold text-[#0B0B0E]">
                      {formatNaira(primaryVault.collectedAmount)}
                    </p>
                    <p className="tabular-nums text-[10.5px] text-[#5A5A66]">
                      of {formatNaira(primaryVault.targetAmount)}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-zinc-400" />
                </div>
              </div>

              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#0B0B0E] to-[#B91C1C] transition-all duration-500"
                  style={{ width: `${vaultPct}%` }}
                />
              </div>
            </button>
          ) : (
            <button
              onClick={() => onNavigate('vaults')}
              className="flex w-full items-center justify-between gap-3 p-4 text-left transition hover:bg-zinc-50/80"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-black/[0.06] bg-[#F7F6F6] text-[#0B0B0E]">
                  <Vault className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className="text-[13px] font-bold text-[#0B0B0E]">Group Vaults</p>
                  <p className="text-[11px] text-[#5A5A66]">Start an Ajo Circle or shared Target Pool</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-zinc-400" />
            </button>
          )}

          {/* Row C: 24/7 Automated AI Customer Service */}
          <button
            onClick={onOpenSupport}
            className="flex w-full items-center justify-between gap-3 p-4 text-left transition hover:bg-red-50/40 active:scale-[0.995]"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0B0B0E] to-[#7F1D1D] text-white shadow-2xs">
                <Headset className="h-4.5 w-4.5 text-red-300" />
                <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#DC2626]" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#991B1B]">
                  24/7 Automated AI Concierge
                </p>
                <p className="truncate text-[13px] font-bold text-[#0B0B0E]">
                  Customer Service &amp; Live Help
                </p>
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#0B0B0E] px-2.5 py-1.5 text-[11px] font-bold text-white">
              Chat
              <ChevronRight className="h-3.5 w-3.5 text-red-400" />
            </span>
          </button>
        </div>
      </section>

      {/* 4. Executive Transaction Ledger */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <p className="text-[10.5px] font-bold tracking-[0.12em] text-[#5A5A66] uppercase">
            Recent Ledger
          </p>
          {filteredActivities.length > 5 && (
            <button
              onClick={() => setShowAllActivity((v) => !v)}
              className="text-[11.5px] font-semibold text-[#991B1B] hover:underline"
            >
              {showAllActivity ? 'Show less' : `View all (${filteredActivities.length})`}
            </button>
          )}
        </div>

        {/* Refined Executive Total / In / Out Bar (Clean Hairline + Bottom Indicator) */}
        <div className="tf-card grid grid-cols-3 divide-x divide-black/[0.05] overflow-hidden">
          <button
            onClick={() => setTxFilter('all')}
            className={`relative px-3.5 py-3 text-left transition ${
              txFilter === 'all' ? 'bg-zinc-50/95' : 'bg-white hover:bg-zinc-50/50'
            }`}
          >
            <p className="text-[9.5px] font-bold tracking-[0.1em] text-[#5A5A66] uppercase">Total</p>
            <p className="tabular-nums mt-0.5 truncate text-[13px] font-extrabold text-[#0B0B0E]">
              {formatNaira(homeTxTotals.total)}
            </p>
            {txFilter === 'all' && (
              <span className="absolute right-3 bottom-0 left-3 h-[2.5px] rounded-t-full bg-[#0B0B0E]" />
            )}
          </button>

          <button
            onClick={() => setTxFilter('in')}
            className={`relative px-3.5 py-3 text-left transition ${
              txFilter === 'in' ? 'bg-red-50/45' : 'bg-white hover:bg-zinc-50/50'
            }`}
          >
            <p className="text-[9.5px] font-bold tracking-[0.1em] text-[#5A5A66] uppercase">In</p>
            <p className="tabular-nums mt-0.5 truncate text-[13px] font-extrabold text-[#991B1B]">
              +{formatNaira(homeTxTotals.totalIn)}
            </p>
            {txFilter === 'in' && (
              <span className="absolute right-3 bottom-0 left-3 h-[2.5px] rounded-t-full bg-[#991B1B]" />
            )}
          </button>

          <button
            onClick={() => setTxFilter('out')}
            className={`relative px-3.5 py-3 text-left transition ${
              txFilter === 'out' ? 'bg-red-50/45' : 'bg-white hover:bg-zinc-50/50'
            }`}
          >
            <p className="text-[9.5px] font-bold tracking-[0.1em] text-[#5A5A66] uppercase">Out</p>
            <p className="tabular-nums mt-0.5 truncate text-[13px] font-extrabold text-[#991B1B]">
              -{formatNaira(homeTxTotals.totalOut)}
            </p>
            {txFilter === 'out' && (
              <span className="absolute right-3 bottom-0 left-3 h-[2.5px] rounded-t-full bg-[#991B1B]" />
            )}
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
                        ? 'bg-red-50 text-[#991B1B]'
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
                        isCredit ? 'text-[#991B1B]' : isLocked ? 'text-amber-700' : 'text-[#09090B]'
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
                  <p className="text-[11px] text-[#F87171]">Verified • {state.brand} Ledger</p>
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
                  <span className="inline-block rounded-full bg-red-50 px-2.5 py-0.5 text-[10.5px] font-bold text-[#991B1B] uppercase">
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
                    <span className="font-bold text-[#991B1B]">Completed ✓</span>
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
