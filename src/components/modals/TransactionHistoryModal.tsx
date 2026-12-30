import React, { useState, useMemo } from 'react';
import {
  X,
  Search,
  ArrowUpRight,
  ArrowDownLeft,
  Lock,
  ReceiptText,
} from 'lucide-react';
import { formatNaira } from '../../utils/format';
import { ModalPortal } from '../ModalPortal';

export interface UnifiedTxRow {
  id: string;
  title: string;
  subtitle: string;
  amount: number;
  kind: 'credit' | 'debit' | 'locked';
  /** Whether this row counts as money flowing IN or OUT for the Total / In / Out bar */
  flow?: 'in' | 'out';
  timestamp: string;
  ref: string;
}

interface Props {
  open: boolean;
  title: string;
  subtitle: string;
  rows: UnifiedTxRow[];
  inLabel?: string;
  outLabel?: string;
  showLockedPill?: boolean;
  onClose: () => void;
}

export const TransactionHistoryModal: React.FC<Props> = ({
  open,
  title,
  subtitle,
  rows,
  inLabel = 'In',
  outLabel = 'Out',
  showLockedPill = true,
  onClose,
}) => {
  const [filter, setFilter] = useState<'all' | 'in' | 'out' | 'locked'>('all');
  const [search, setSearch] = useState('');
  const [activeRow, setActiveRow] = useState<UnifiedTxRow | null>(null);

  const getFlow = (r: UnifiedTxRow): 'in' | 'out' =>
    r.flow ?? (r.kind === 'credit' ? 'in' : 'out');

  const totals = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    for (const r of rows) {
      if (getFlow(r) === 'in') totalIn += r.amount;
      else totalOut += r.amount;
    }
    return {
      totalVolume: totalIn + totalOut,
      totalIn,
      totalOut,
    };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter === 'in' && getFlow(r) !== 'in') return false;
      if (filter === 'out' && getFlow(r) !== 'out') return false;
      if (filter === 'locked' && r.kind !== 'locked') return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.subtitle.toLowerCase().includes(q) ||
        r.ref.toLowerCase().includes(q)
      );
    });
  }, [rows, filter, search]);

  if (!open) return null;

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4">
        <div className="animate-sheet-up flex max-h-[88vh] w-full max-w-[430px] flex-col overflow-hidden rounded-t-3xl bg-[#F3F6FB] shadow-2xl sm:rounded-3xl">
          {/* Header */}
          <div className="flex items-center justify-between bg-[#0B2249] px-5 py-4 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#059669]/20 text-[#34D399]">
                <ReceiptText className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="text-[15px] font-bold">{title}</h3>
                <p className="text-[11px] text-white/60">{subtitle}</p>
              </div>
            </div>
            <button
              onClick={() => {
                setActiveRow(null);
                onClose();
              }}
              className="rounded-full bg-white/10 p-1.5 text-white/80 hover:bg-white/20"
              aria-label="Close transaction history"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {activeRow ? (
            /* Receipt Detail View */
            <div className="space-y-4 overflow-y-auto p-5">
              <div className="tf-card p-5 text-center">
                <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-700 uppercase">
                  {getFlow(activeRow) === 'in' ? inLabel : outLabel}
                </span>
                <p className="tabular-nums font-display mt-2 text-[30px] font-extrabold text-[#07142B]">
                  {getFlow(activeRow) === 'in' ? '+' : '-'}
                  {formatNaira(activeRow.amount)}
                </p>
                <p className="mt-1 text-[13.5px] font-bold text-[#07142B]">{activeRow.title}</p>
                <p className="text-[11.5px] text-[#526480]">{activeRow.subtitle}</p>
              </div>

              <div className="tf-card divide-y divide-slate-100 text-[12.5px]">
                <div className="flex justify-between px-4 py-3">
                  <span className="text-[#526480]">Status</span>
                  <span className="font-bold text-[#059669]">Completed ✓</span>
                </div>
                <div className="flex justify-between px-4 py-3">
                  <span className="text-[#526480]">Timestamp</span>
                  <span className="font-semibold text-[#07142B]">{activeRow.timestamp}</span>
                </div>
                <div className="flex justify-between px-4 py-3">
                  <span className="text-[#526480]">Reference</span>
                  <span className="font-mono-code font-bold text-[#07142B]">{activeRow.ref}</span>
                </div>
              </div>

              <button
                onClick={() => setActiveRow(null)}
                className="w-full rounded-2xl bg-[#0B2249] py-3 text-[13px] font-bold text-white"
              >
                Back to History
              </button>
            </div>
          ) : (
            <div className="flex flex-1 flex-col overflow-hidden p-4">
              {/* Clickable Total / In / Out Summary Strip */}
              <div className="tf-card mb-3 grid grid-cols-3 divide-x divide-slate-100 overflow-hidden">
                <button
                  onClick={() => setFilter('all')}
                  className={`px-2.5 py-3 text-left transition ${
                    filter === 'all' ? 'bg-zinc-900 text-white' : 'bg-white text-[#07142B] hover:bg-zinc-50'
                  }`}
                >
                  <p className={`text-[10px] font-semibold uppercase ${filter === 'all' ? 'text-white/60' : 'text-[#526480]'}`}>
                    Total ({rows.length})
                  </p>
                  <p className="tabular-nums mt-0.5 truncate text-[13px] font-extrabold">
                    {formatNaira(totals.totalVolume)}
                  </p>
                </button>

                <button
                  onClick={() => setFilter('in')}
                  className={`px-2.5 py-3 text-left transition ${
                    filter === 'in' ? 'bg-emerald-600 text-white' : 'bg-white text-[#07142B] hover:bg-zinc-50'
                  }`}
                >
                  <p className={`text-[10px] font-semibold uppercase ${filter === 'in' ? 'text-emerald-100' : 'text-[#526480]'}`}>
                    {inLabel}
                  </p>
                  <p
                    className={`tabular-nums mt-0.5 truncate text-[13px] font-extrabold ${
                      filter === 'in' ? 'text-white' : 'text-[#059669]'
                    }`}
                  >
                    +{formatNaira(totals.totalIn)}
                  </p>
                </button>

                <button
                  onClick={() => setFilter('out')}
                  className={`px-2.5 py-3 text-left transition ${
                    filter === 'out' ? 'bg-[#0B2249] text-white' : 'bg-white text-[#07142B] hover:bg-zinc-50'
                  }`}
                >
                  <p className={`text-[10px] font-semibold uppercase ${filter === 'out' ? 'text-white/60' : 'text-[#526480]'}`}>
                    {outLabel}
                  </p>
                  <p className="tabular-nums mt-0.5 truncate text-[13px] font-extrabold">
                    -{formatNaira(totals.totalOut)}
                  </p>
                </button>
              </div>

              {/* Search + Filter Pills */}
              <div className="space-y-2.5 pb-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name, bank, or reference..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3 pl-10 text-[13px] text-[#07142B] focus:border-[#0B2249] focus:outline-none"
                  />
                </div>

                <div className="flex gap-1.5">
                  <button
                    onClick={() => setFilter('all')}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                      filter === 'all' ? 'bg-[#0B2249] text-white' : 'border border-slate-200 bg-white text-[#52525B]'
                    }`}
                  >
                    Total
                  </button>
                  <button
                    onClick={() => setFilter('in')}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                      filter === 'in' ? 'bg-[#059669] text-white' : 'border border-slate-200 bg-white text-[#52525B]'
                    }`}
                  >
                    {inLabel}
                  </button>
                  <button
                    onClick={() => setFilter('out')}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                      filter === 'out' ? 'bg-[#0B2249] text-white' : 'border border-slate-200 bg-white text-[#52525B]'
                    }`}
                  >
                    {outLabel}
                  </button>
                  {showLockedPill && (
                    <button
                      onClick={() => setFilter('locked')}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                        filter === 'locked' ? 'bg-amber-600 text-white' : 'border border-slate-200 bg-white text-[#52525B]'
                      }`}
                    >
                      Locked
                    </button>
                  )}
                </div>
              </div>

              <div className="no-scrollbar flex-1 overflow-y-auto">
                <div className="tf-card divide-y divide-slate-100 overflow-hidden">
                  {filtered.length === 0 ? (
                    <div className="p-8 text-center text-[12.5px] text-[#526480]">
                      No matching transactions found.
                    </div>
                  ) : (
                    filtered.map((row) => {
                      const flow = getFlow(row);
                      const isLocked = row.kind === 'locked';
                      return (
                        <button
                          key={row.id}
                          onClick={() => setActiveRow(row)}
                          className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-zinc-50/70"
                        >
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                              flow === 'in' && !isLocked
                                ? 'bg-emerald-50 text-[#059669]'
                                : isLocked
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-zinc-100 text-[#07142B]'
                            }`}
                          >
                            {isLocked ? (
                              <Lock className="h-3.5 w-3.5" />
                            ) : flow === 'in' ? (
                              <ArrowDownLeft className="h-4 w-4" />
                            ) : (
                              <ArrowUpRight className="h-4 w-4" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] font-semibold text-[#07142B]">{row.title}</p>
                            <p className="truncate text-[11px] text-[#526480]">{row.subtitle}</p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p
                              className={`tabular-nums text-[13px] font-bold ${
                                flow === 'in' ? 'text-[#059669]' : 'text-[#07142B]'
                              }`}
                            >
                              {flow === 'in' ? '+' : '-'}
                              {formatNaira(row.amount)}
                            </p>
                            <p className="text-[10px] text-[#A1A1AA]">{row.timestamp}</p>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </ModalPortal>
  );
};
