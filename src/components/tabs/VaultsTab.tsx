import React, { useState, useEffect, useMemo } from 'react';
import {
  Lock,
  Search,
  Plus,
  UserPlus,
  Building2,
  Clock,
  ShieldCheck,
  CheckCircle2,
  History,
  Trophy,
  Users,
  TrendingUp,
  X,
  CalendarClock,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AjoFrequency, MemberStatus } from '../../types';
import { formatNaira } from '../../utils/format';
import {
  CreateVaultModal,
  InviteVaultModal,
  ExternalTransferSimModal,
} from '../modals/VaultModals';

function useCountdown(iso: string) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const diff = Math.max(0, new Date(iso).getTime() - now);
  const d = Math.floor(diff / (1000 * 60 * 60 * 24));
  const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const m = Math.floor((diff / (1000 * 60)) % 60);
  const s = Math.floor((diff / 1000) % 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d)}d : ${pad(h)}h : ${pad(m)}m : ${pad(s)}s`;
}

export const VaultsTab: React.FC = () => {
  const { state, setActiveVaultId, toggleDefaultInsurance, updateVaultAjoPlan, joinVaultWithCode } = useApp();
  const activeVault = state.vaults.find((v) => v.id === state.activeVaultId) ?? state.vaults[0];
  const ajoFreq: AjoFrequency = activeVault?.ajoFrequency ?? 'monthly';
  const ajoPayoutDay =
    activeVault?.ajoPayoutDay ?? (ajoFreq === 'weekly' ? 'Every Friday' : '28th of every month');

  const [subView, setSubView] = useState<'members' | 'rotation' | 'audit'>('members');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MemberStatus>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [simOpen, setSimOpen] = useState(false);
  const [emptyJoinCode, setEmptyJoinCode] = useState('');
  const [emptyJoinMsg, setEmptyJoinMsg] = useState<string | null>(null);

  const countdown = useCountdown(activeVault?.deadlineIso ?? new Date().toISOString());

  const members = activeVault?.members ?? [];

  const stats = useMemo(() => {
    const paid = members.filter((m) => m.status === 'paid').length;
    const due = members.filter((m) => m.status === 'due_today').length;
    const overdue = members.filter((m) => m.status === 'overdue').length;
    return { paid, due, overdue };
  }, [members]);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.phone.replace(/\s+/g, '').includes(q.replace(/\s+/g, '')) ||
        (m.bankSource?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [members, search, statusFilter]);

  if (!activeVault) {
    return (
      <div className="space-y-4 pb-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-[20px] font-extrabold text-[#07142B]">Group Vaults</h2>
            <p className="text-[12px] text-[#526480]">Ajo Circles &amp; Shared Pools</p>
          </div>
          <button
            onClick={() => setCreateOpen(true)}
            className="flex items-center gap-1 rounded-full bg-[#0B2249] px-3.5 py-2 text-[12px] font-bold text-white transition hover:bg-[#13346B] active:scale-95"
          >
            <Plus className="h-3.5 w-3.5 text-[#34D399]" />
            New
          </button>
        </div>

        <div className="tf-card overflow-hidden p-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-50 to-emerald-100/80 text-[#059669] ring-4 ring-emerald-50">
            <Users className="h-6.5 w-6.5" />
          </div>
          <h3 className="font-display mt-3.5 text-[16px] font-extrabold text-[#07142B]">
            Start a Transparent Group Vault
          </h3>
          <p className="mt-1.5 text-[12px] leading-relaxed text-[#526480]">
            Run a Weekly or Monthly Ajo Circle or shared Target Pool — smart-locked withdrawals and real-time member
            tracking with zero invite links.
          </p>
          <button
            onClick={() => setCreateOpen(true)}
            className="tf-btn-emerald mt-4.5 flex w-full items-center justify-center gap-1.5 rounded-2xl py-3.5 text-[13.5px] font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            Create Your First Vault
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const res = joinVaultWithCode(emptyJoinCode);
            setEmptyJoinMsg(res.message);
            if (res.ok) setEmptyJoinCode('');
          }}
          className="tf-card p-4"
        >
          <p className="text-[12px] font-bold text-[#07142B]">Join an existing vault with a 6-digit code</p>
          <div className="mt-2 flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              maxLength={7}
              value={emptyJoinCode}
              onChange={(e) => setEmptyJoinCode(e.target.value)}
              placeholder="e.g. 482917"
              className="font-mono-code min-w-0 flex-1 rounded-xl border border-slate-200 bg-[#F3F6FB] px-3 py-2 text-[13px] font-bold text-[#07142B] focus:border-[#0B2249] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#0B2249] px-4 py-2 text-[12px] font-bold text-white"
            >
              Join
            </button>
          </div>
          {emptyJoinMsg && <p className="mt-1.5 text-[11px] font-semibold text-[#059669]">{emptyJoinMsg}</p>}
        </form>

        <CreateVaultModal open={createOpen} onClose={() => setCreateOpen(false)} />
      </div>
    );
  }

  const pct = Math.min(100, Math.round((activeVault.collectedAmount / activeVault.targetAmount) * 100));

  const toggleStatusStat = (target: MemberStatus) => {
    setSubView('members');
    setStatusFilter((prev) => (prev === target ? 'all' : target));
  };

  return (
    <div className="space-y-4 pb-4">
      {/* 1. Clean Header Row */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-[20px] font-extrabold text-[#07142B]">Group Vaults</h2>
          <p className="text-[12px] text-[#526480]">Ajo Circles &amp; Shared Pools</p>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="flex items-center gap-1 rounded-full bg-[#0B2249] px-3.5 py-2 text-[12px] font-bold text-white transition hover:bg-[#13346B] active:scale-95"
        >
          <Plus className="h-3.5 w-3.5 text-[#34D399]" />
          New
        </button>
      </div>

      {/* 2. Vault Switcher Pills */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
        {state.vaults.map((v) => {
          const isSelected = v.id === activeVault.id;
          return (
            <button
              key={v.id}
              onClick={() => {
                setActiveVaultId(v.id);
                setStatusFilter('all');
                if (v.mode !== 'ajo' && subView === 'rotation') setSubView('members');
              }}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition ${
                isSelected
                  ? 'bg-[#0B2249] text-white'
                  : 'border border-slate-200 bg-white text-[#52525B] hover:text-[#07142B]'
              }`}
            >
              {v.name}
            </button>
          );
        })}
      </div>

      {/* 3. Serene Glass Box Summary Card */}
      <section className="tf-card p-5">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1 font-semibold text-[#059669]">
            <Lock className="h-3 w-3" />
            {activeVault.mode === 'ajo'
              ? `${ajoFreq === 'weekly' ? 'Weekly' : 'Monthly'} Ajo • Smart-Locked`
              : 'No manual withdrawals'}
          </span>
          <span className="font-mono-code inline-flex items-center gap-1 font-medium text-[#526480]">
            <Clock className="h-3 w-3" />
            {countdown}
          </span>
        </div>

        <div className="mt-3 flex items-baseline justify-between">
          <div>
            <span className="tabular-nums font-display text-[28px] font-extrabold tracking-tight text-[#07142B]">
              {formatNaira(activeVault.collectedAmount)}
            </span>
            <span className="tabular-nums text-[12.5px] text-[#526480]">
              {' '}
              / {formatNaira(activeVault.targetAmount)}
            </span>
          </div>
          <span className="tabular-nums text-[13px] font-extrabold text-[#059669]">{pct}%</span>
        </div>

        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-zinc-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#0B2249] to-[#EAB308] transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Clean Filter Stat Strip (Unified hairline row instead of 3 noisy boxes) */}
        <div className="mt-4 grid grid-cols-3 divide-x divide-slate-100 rounded-xl bg-[#F3F6FB] py-2">
          {[
            { key: 'paid' as const, count: stats.paid, label: 'Paid', color: 'text-emerald-700' },
            { key: 'due_today' as const, count: stats.due, label: 'Due Today', color: 'text-amber-700' },
            { key: 'overdue' as const, count: stats.overdue, label: 'Overdue', color: 'text-red-600' },
          ].map((item) => {
            const active = statusFilter === item.key;
            return (
              <button
                key={item.key}
                onClick={() => toggleStatusStat(item.key)}
                className={`text-center transition ${active ? 'opacity-100 underline decoration-2 underline-offset-4' : 'opacity-85 hover:opacity-100'}`}
              >
                <p className={`tabular-nums text-[14.5px] font-extrabold ${item.color}`}>{item.count}</p>
                <p className="text-[10.5px] font-medium text-[#526480]">{item.label}</p>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex gap-2">
          <button
            onClick={() => setSimOpen(true)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#059669] py-2.5 text-[12.5px] font-bold text-white transition hover:bg-[#047857] active:scale-[0.98]"
          >
            <Building2 className="h-3.5 w-3.5" />
            Simulate Bank Transfer
          </button>
          <button
            onClick={() => setInviteOpen(true)}
            className="flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-[12.5px] font-bold text-[#07142B] transition hover:bg-zinc-50 active:scale-[0.98]"
          >
            <UserPlus className="h-3.5 w-3.5 text-[#059669]" />
            Code / QR
          </button>
        </div>
      </section>

      {/* 4. Organized Sub-Navigation */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-[#0B2249]/10 p-1">
        <button
          onClick={() => setSubView('members')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-[12px] font-bold transition ${
            subView === 'members' ? 'bg-white text-[#07142B] shadow-xs' : 'text-[#52525B]'
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          Members
        </button>

        <button
          onClick={() => setSubView('rotation')}
          disabled={activeVault.mode !== 'ajo'}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-[12px] font-bold transition ${
            subView === 'rotation'
              ? 'bg-white text-[#07142B] shadow-xs'
              : activeVault.mode !== 'ajo'
              ? 'cursor-not-allowed text-zinc-400'
              : 'text-[#52525B]'
          }`}
        >
          <Trophy className="h-3.5 w-3.5" />
          Rotation
        </button>

        <button
          onClick={() => setSubView('audit')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-[12px] font-bold transition ${
            subView === 'audit' ? 'bg-white text-[#07142B] shadow-xs' : 'text-[#52525B]'
          }`}
        >
          <History className="h-3.5 w-3.5" />
          Audit ({activeVault.auditLog.length})
        </button>
      </div>

      {/* Subview: Members */}
      {subView === 'members' && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or phone number..."
              className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pr-9 pl-10 text-[13px] text-[#07142B] placeholder:text-zinc-400 focus:border-[#0B2249] focus:outline-none"
            />
            {(search || statusFilter !== 'all') && (
              <button
                onClick={() => {
                  setSearch('');
                  setStatusFilter('all');
                }}
                aria-label="Clear filters"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full bg-zinc-100 p-1 text-zinc-500 hover:bg-zinc-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="tf-card divide-y divide-slate-100 overflow-hidden">
            {filteredMembers.length === 0 ? (
              <div className="p-7 text-center text-[13px] text-[#526480]">
                No members match &ldquo;{search}&rdquo;.
              </div>
            ) : (
              filteredMembers.map((member) => {
                const statusStyle =
                  member.status === 'paid'
                    ? { dot: 'bg-emerald-500', text: 'text-emerald-700', label: 'Paid' }
                    : member.status === 'due_today'
                    ? { dot: 'bg-amber-500', text: 'text-amber-700', label: 'Due Today' }
                    : { dot: 'bg-red-500', text: 'text-red-600', label: 'Overdue' };

                return (
                  <div key={member.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[11px] font-bold text-[#07142B]">
                        {member.name
                          .split(' ')
                          .map((w) => w[0])
                          .slice(0, 2)
                          .join('')}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-[#07142B]">{member.name}</p>
                        <p className="truncate text-[11px] text-[#526480]">
                          {member.phone}
                          {member.bankSource ? ` • ${member.bankSource}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className={`inline-flex items-center gap-1.5 text-[11px] font-bold ${statusStyle.text}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
                        {statusStyle.label}
                      </div>
                      <p className="tabular-nums mt-0.5 text-[11px] font-medium text-[#526480]">
                        {formatNaira(member.amount)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Subview: Rotation */}
      {subView === 'rotation' && activeVault.mode === 'ajo' && (
        <div className="space-y-3">
          {/* Rotational Payment Plan Card (Weekly vs Monthly) */}
          <div className="tf-card space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-8.5 w-8.5 items-center justify-center rounded-xl bg-emerald-50 text-[#059669]">
                  <CalendarClock className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[13px] font-bold text-[#07142B]">Rotational Payment Plan</p>
                  <p className="text-[11px] text-[#526480]">
                    {formatNaira(activeVault.contributionAmount)} / {ajoFreq === 'weekly' ? 'week' : 'month'} • Payouts{' '}
                    {ajoPayoutDay}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#F3F6FB] p-1">
              <button
                type="button"
                onClick={() => updateVaultAjoPlan(activeVault.id, 'weekly', 'Every Friday')}
                className={`rounded-lg py-1.5 text-[12px] font-bold transition ${
                  ajoFreq === 'weekly' ? 'bg-[#0B2249] text-[#34D399]' : 'text-[#52525B]'
                }`}
              >
                Weekly Plan
              </button>
              <button
                type="button"
                onClick={() => updateVaultAjoPlan(activeVault.id, 'monthly', '28th of every month')}
                className={`rounded-lg py-1.5 text-[12px] font-bold transition ${
                  ajoFreq === 'monthly' ? 'bg-[#0B2249] text-[#34D399]' : 'text-[#52525B]'
                }`}
              >
                Monthly Plan
              </button>
            </div>

            <div className="grid grid-cols-3 divide-x divide-slate-100 rounded-xl bg-zinc-50 py-2 text-center">
              <div>
                <p className="tabular-nums text-[12px] font-extrabold text-[#07142B]">
                  {formatNaira(activeVault.contributionAmount)}
                </p>
                <p className="text-[10px] text-[#526480]">
                  Per {ajoFreq === 'weekly' ? 'Week' : 'Month'}
                </p>
              </div>
              <div>
                <p className="tabular-nums text-[12px] font-extrabold text-[#059669]">
                  {formatNaira(activeVault.targetAmount)}
                </p>
                <p className="text-[10px] text-[#526480]">Payout / Turn</p>
              </div>
              <div>
                <p className="tabular-nums text-[12px] font-extrabold text-[#07142B]">
                  {activeVault.members.length} {ajoFreq === 'weekly' ? 'Wks' : 'Mos'}
                </p>
                <p className="text-[10px] text-[#526480]">Full Cycle</p>
              </div>
            </div>
          </div>

          <div className="tf-card flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#059669]">
                <ShieldCheck className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-[13px] font-bold text-[#07142B]">Default Insurance (+1.5%)</p>
                <p className="text-[11px] text-[#526480]">Auto-covers missed slots on payout day</p>
              </div>
            </div>
            <button
              role="switch"
              aria-checked={activeVault.defaultInsuranceEnabled}
              onClick={() => toggleDefaultInsurance(activeVault.id)}
              className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                activeVault.defaultInsuranceEnabled ? 'bg-[#059669]' : 'bg-zinc-300'
              }`}
              aria-label="Toggle default insurance"
            >
              <span
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                  activeVault.defaultInsuranceEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="tf-card divide-y divide-slate-100 overflow-hidden">
            {activeVault.members.slice(0, 12).map((m, i) => {
              const slot = m.rotationSlot ?? i + 1;
              const isNext = m.payoutState === 'next_up';
              const isDone = m.payoutState === 'paid_out';
              const turnLabel =
                ajoFreq === 'weekly' ? `Week ${slot} • Fri` : `Month ${slot} • 28th`;
              return (
                <div
                  key={m.id}
                  className={`flex items-center justify-between gap-3 px-4 py-3 ${
                    isNext ? 'bg-emerald-50/60' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`tabular-nums flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[11.5px] font-extrabold ${
                        isNext
                          ? 'bg-[#059669] text-white'
                          : isDone
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-zinc-100 text-[#07142B]'
                      }`}
                    >
                      #{slot}
                    </div>
                    <div>
                      <p className="text-[13px] font-semibold text-[#07142B]">{m.name}</p>
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#526480]">
                        <TrendingUp className="h-3 w-3 text-[#CA8A04]" />
                        {turnLabel} • Trust {m.trustScore}%
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        isDone
                          ? 'bg-emerald-50 text-emerald-700'
                          : isNext
                          ? 'bg-[#0B2249] text-[#34D399]'
                          : 'bg-zinc-100 text-[#52525B]'
                      }`}
                    >
                      {isDone ? 'Paid Out' : isNext ? 'Next Up' : 'Scheduled'}
                    </span>
                    <p className="tabular-nums mt-0.5 text-[11px] font-medium text-[#526480]">
                      {formatNaira(activeVault.targetAmount)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Subview: Audit Log */}
      {subView === 'audit' && (
        <div className="tf-card divide-y divide-slate-100 overflow-hidden">
          {activeVault.auditLog.map((entry) => (
            <div key={entry.id} className="flex items-start gap-3 px-4 py-3.5">
              <div
                className={`mt-0.5 flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-xl ${
                  entry.type === 'match'
                    ? 'bg-emerald-50 text-[#059669]'
                    : 'bg-zinc-100 text-[#07142B]'
                }`}
              >
                {entry.type === 'match' ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <Lock className="h-3.5 w-3.5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-medium leading-snug text-[#07142B]">{entry.message}</p>
                <p className="mt-0.5 text-[11px] text-[#526480]">
                  {entry.timestamp}
                  {entry.amount ? ` • ${formatNaira(entry.amount)}` : ''}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      <CreateVaultModal open={createOpen} onClose={() => setCreateOpen(false)} />
      <InviteVaultModal open={inviteOpen} vault={activeVault} onClose={() => setInviteOpen(false)} />
      <ExternalTransferSimModal open={simOpen} vault={activeVault} onClose={() => setSimOpen(false)} />
    </div>
  );
};
