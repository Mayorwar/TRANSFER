import React, { useState, useEffect } from 'react';
import {
  Lock,
  X,
  Play,
  SlidersHorizontal,
  Plus,
  CheckCircle2,
  ArrowUpRight,
  ShieldAlert,
  Utensils,
  Wifi,
  Zap,
  Ban,
  Moon,
  History,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DripFrequency, FamilyWallet } from '../../types';
import { formatNaira } from '../../utils/format';
import { ModalPortal } from '../ModalPortal';
import { TransactionHistoryModal, UnifiedTxRow } from '../modals/TransactionHistoryModal';

const FREQUENCIES: { id: DripFrequency; label: string; unit: string }[] = [
  { id: 'daily', label: 'Daily', unit: 'day' },
  { id: 'weekly', label: 'Weekly', unit: 'week' },
  { id: 'monthly', label: 'Monthly', unit: 'month' },
  { id: 'yearly', label: 'Yearly', unit: 'year' },
];

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const TIMES = ['6:00 AM', '7:00 AM', '8:00 AM', '9:00 AM', '12:00 PM'];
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

export const FamilyTab: React.FC = () => {
  const {
    state,
    toggleFamilyAutoDrip,
    updateFamilyDripRule,
    toggleFamilyCategory,
    toggleFamilyBlock,
    topUpFamilyWallet,
    triggerFamilyDripNow,
    createFamilyWallet,
    lookupTransferAccount,
    requestPinVerification,
  } = useApp();

  const [selectedId, setSelectedId] = useState<string>(state.familyWallets[0]?.id ?? 'fam-mom');
  const [subSection, setSubSection] = useState<'payouts' | 'rules'>('payouts');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'dispense' | 'lock'>('all');
  const [historySheetOpen, setHistorySheetOpen] = useState(false);

  const [topUpOpen, setTopUpOpen] = useState(false);
  const [topUpAmountStr, setTopUpAmountStr] = useState('20000');

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newBank, setNewBank] = useState('TRANSFER MFB');
  const [newAcctNum, setNewAcctNum] = useState('');
  const [externalBeneficiaryName, setExternalBeneficiaryName] = useState('');
  const [liveTransferBeneficiary, setLiveTransferBeneficiary] = useState<string | null>(null);
  const [newLockStr, setNewLockStr] = useState('2000');
  const [newFreq, setNewFreq] = useState<DripFrequency>('weekly');
  const [newDripStr, setNewDripStr] = useState('500');
  const [newDripDay] = useState('Monday');
  const [newDripTime] = useState('7:00 AM');

  const [editingRule, setEditingRule] = useState(false);
  const [ruleAmountStr, setRuleAmountStr] = useState('10000');
  const [ruleFreq, setRuleFreq] = useState<DripFrequency>('weekly');
  const [ruleDay, setRuleDay] = useState('Monday');
  const [ruleTime, setRuleTime] = useState('7:00 AM');

  const wallet: FamilyWallet | undefined =
    state.familyWallets.find((w) => w.id === selectedId) ?? state.familyWallets[0];

  const remainingPayouts = wallet && wallet.dripAmount > 0 ? Math.ceil(wallet.balance / wallet.dripAmount) : 0;
  const dispensedPct =
    wallet && wallet.totalFunded > 0
      ? Math.min(100, Math.round((wallet.totalDispensed / wallet.totalFunded) * 100))
      : 0;

  const cleanNewDigits = newAcctNum.replace(/\D/g, '').slice(0, 10);

  useEffect(() => {
    if (!createOpen || cleanNewDigits.length < 10) {
      setLiveTransferBeneficiary(null);
      return;
    }
    let cancelled = false;
    lookupTransferAccount(cleanNewDigits).then((res) => {
      if (cancelled) return;
      if (res.found && res.account && !res.isSelf) {
        setLiveTransferBeneficiary(res.account.fullName);
        setNewBank('TRANSFER MFB');
      } else {
        setLiveTransferBeneficiary(null);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [createOpen, cleanNewDigits, lookupTransferAccount]);

  const resolvedBeneficiaryName = liveTransferBeneficiary
    ? liveTransferBeneficiary
    : cleanNewDigits.length === 10 && newBank !== 'TRANSFER MFB'
    ? externalBeneficiaryName.trim()
    : '';

  const previewLockAmt = Number(newLockStr.replace(/[^\d]/g, '')) || 0;
  const previewDripAmt = Number(newDripStr.replace(/[^\d]/g, '')) || 0;
  const previewCycles = previewDripAmt > 0 ? Math.ceil(previewLockAmt / previewDripAmt) : 0;

  const openRuleEditor = () => {
    if (!wallet) return;
    setRuleAmountStr(String(wallet.dripAmount));
    setRuleFreq(wallet.dripFrequency);
    setRuleDay(DAYS.includes(wallet.dripDay) ? wallet.dripDay : 'Monday');
    setRuleTime(wallet.dripTime);
    setEditingRule(true);
  };

  const handleSaveRule = () => {
    if (!wallet) return;
    const amt = Number(ruleAmountStr.replace(/[^\d]/g, '')) || 5000;
    updateFamilyDripRule(wallet.id, amt, ruleFreq, ruleDay, ruleTime);
    setEditingRule(false);
  };

  const handleTopUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wallet) return;
    const amt = Number(topUpAmountStr.replace(/[^\d]/g, '')) || 0;
    if (amt <= 0) return;
    const pinOk = await requestPinVerification({
      title: `Lock Funds in ${wallet.name}`,
      subtitle: `Non-withdrawable Auto-Drip Vault`,
      amount: amt,
    });
    if (!pinOk) return;
    const ok = topUpFamilyWallet(wallet.id, amt);
    if (ok) {
      setTopUpOpen(false);
      setTopUpAmountStr('20000');
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !resolvedBeneficiaryName || previewLockAmt <= 0 || previewDripAmt <= 0) return;

    const pinOk = await requestPinVerification({
      title: `Create Auto-Drip: ${newName.trim()}`,
      subtitle: `${resolvedBeneficiaryName} • ${newBank}`,
      amount: previewLockAmt,
    });
    if (!pinOk) return;

    const createdId = createFamilyWallet({
      name: newName,
      relation: `${newBank} Beneficiary`,
      beneficiaryBank: newBank,
      beneficiaryAccountNumber: cleanNewDigits,
      beneficiaryAccountName: resolvedBeneficiaryName,
      initialFunding: previewLockAmt,
      dripFrequency: newFreq,
      dripAmount: previewDripAmt,
      dripDay: newDripDay,
      dripTime: newDripTime,
      categories: { food: true, airtimeData: true, electricity: true },
      blocks: { betting: true, lateNight: true },
    });

    if (createdId) {
      setSelectedId(createdId);
      setNewName('');
      setNewLockStr('60000');
      setNewDripStr('10000');
      setCreateOpen(false);
    }
  };

  const freqLabel = (f: DripFrequency) => FREQUENCIES.find((x) => x.id === f)?.label ?? f;

  return (
    <div className="space-y-4 pb-4">
      {/* 1. Clean Header Row with Easy-Click Transactions Button */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-[20px] font-extrabold text-[#09090B]">Auto-Drip Vaults</h2>
          <p className="text-[12px] text-[#52525B]">Locked funds • Auto-paid to bank accounts</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {wallet && (
            <button
              onClick={() => setHistorySheetOpen(true)}
              className="flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-2 text-[11.5px] font-bold text-[#09090B] shadow-2xs transition hover:border-[#B91C1C] active:scale-95"
            >
              <History className="h-3.5 w-3.5 text-[#991B1B]" />
              Transactions
            </button>
          )}
          <button
            onClick={() => setCreateOpen(true)}
            className="flex items-center gap-1 rounded-full bg-[#09090B] px-3 py-2 text-[11.5px] font-bold text-white transition hover:bg-zinc-800 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5 text-[#F87171]" />
            New
          </button>
        </div>
      </div>

      {!wallet ? (
        <div className="tf-card overflow-hidden p-6 text-center">
          <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-2xl border border-black/[0.07] bg-[#F7F6F6] text-[#991B1B]">
            <Lock className="h-6 w-6" />
          </div>
          <h3 className="font-display mt-3.5 text-[15.5px] font-extrabold text-[#0B0B0E]">
            Automate Family &amp; Upkeep Vaults
          </h3>
          <p className="mt-1.5 text-[12px] leading-relaxed text-[#5A5A66]">
            Lock a fixed budget in a non-withdrawable vault and dispense it automatically daily, weekly, monthly, or
            yearly to any Nigerian bank account.
          </p>
          <button
            onClick={() => setCreateOpen(true)}
            className="tf-btn-primary mt-4.5 flex w-full items-center justify-center gap-1.5 rounded-xl py-3.5 text-[13px] font-bold tracking-wide text-white"
          >
            <Plus className="h-4 w-4" />
            Create Your First Auto-Drip Vault
          </button>
        </div>
      ) : (
      <>
      {/* 2. Slim Vault Selector Pills (Zero bulky duplicate cards) */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
        {state.familyWallets.map((w) => {
          const active = w.id === wallet.id;
          return (
            <button
              key={w.id}
              onClick={() => {
                setSelectedId(w.id);
                setEditingRule(false);
              }}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition ${
                active
                  ? 'bg-[#09090B] text-white'
                  : 'border border-slate-200 bg-white text-[#52525B] hover:text-[#09090B]'
              }`}
            >
              {w.name} • {freqLabel(w.dripFrequency)}
            </button>
          );
        })}
      </div>

      {/* 3. Single Serene Locked Vault Card (No nested boxes!) */}
      <section className="tf-card divide-y divide-slate-100 overflow-hidden">
        {/* Top: Balance & Lock Status */}
        <div className="p-5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1 font-semibold text-[#991B1B]">
              <Lock className="h-3 w-3" />
              Non-Withdrawable Back
            </span>
            <span className="tabular-nums font-semibold text-[#52525B]">
              {remainingPayouts} {wallet.dripFrequency} left
            </span>
          </div>

          <div className="mt-3 flex items-baseline justify-between">
            <p className="tabular-nums font-display text-[30px] font-extrabold tracking-tight text-[#09090B]">
              {formatNaira(wallet.balance)}
            </p>
            <button
              role="switch"
              aria-checked={wallet.autoDripEnabled}
              onClick={() => toggleFamilyAutoDrip(wallet.id)}
              className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                wallet.autoDripEnabled ? 'bg-[#991B1B]' : 'bg-zinc-300'
              }`}
              aria-label={`Toggle Auto-Dispense for ${wallet.name}`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                  wallet.autoDripEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-zinc-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#09090B] to-[#DC2626] transition-all duration-500"
              style={{ width: `${dispensedPct}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#52525B]">
            <span className="tabular-nums">Dispensed: {formatNaira(wallet.totalDispensed)}</span>
            <span className="tabular-nums">Total Locked: {formatNaira(wallet.totalFunded)}</span>
          </div>
        </div>

        {/* Middle: Clean 2-Column Beneficiary & Schedule Row */}
        <div className="grid grid-cols-2 divide-x divide-slate-100 px-5 py-3.5">
          <div className="pr-3">
            <p className="text-[10.5px] font-semibold text-[#52525B]">Beneficiary</p>
            <p className="mt-0.5 truncate text-[12.5px] font-bold text-[#09090B]">
              {wallet.beneficiaryAccountName}
            </p>
            <p className="font-mono-code truncate text-[11px] text-[#52525B]">
              {wallet.beneficiaryBank} • {wallet.beneficiaryAccountNumber}
            </p>
          </div>
          <div className="pl-4">
            <div className="flex items-center justify-between">
              <p className="text-[10.5px] font-semibold text-[#52525B]">Schedule</p>
              <button
                onClick={() => (editingRule ? setEditingRule(false) : openRuleEditor())}
                className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-[#991B1B]"
              >
                <SlidersHorizontal className="h-2.5 w-2.5" />
                {editingRule ? 'Close' : 'Edit'}
              </button>
            </div>
            <p className="tabular-nums mt-0.5 text-[12.5px] font-bold text-[#09090B]">
              {formatNaira(wallet.dripAmount)} / {FREQUENCIES.find((f) => f.id === wallet.dripFrequency)?.unit}
            </p>
            <p className="truncate text-[11px] text-[#52525B]">{wallet.nextDispenseLabel}</p>
          </div>
        </div>

        {/* Optional Inline Schedule Editor */}
        {editingRule && (
          <div className="space-y-2.5 bg-[#F6F5F6] px-5 py-4">
            <div className="grid grid-cols-4 gap-1">
              {FREQUENCIES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setRuleFreq(f.id)}
                  className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
                    ruleFreq === f.id
                      ? 'bg-[#09090B] text-[#F87171]'
                      : 'border border-slate-200 bg-white text-[#52525B]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <input
                type="text"
                inputMode="numeric"
                value={ruleAmountStr}
                onChange={(e) => setRuleAmountStr(e.target.value.replace(/[^\d]/g, ''))}
                className="tabular-nums rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[12px] font-bold text-[#09090B]"
              />
              {ruleFreq === 'weekly' ? (
                <select
                  value={ruleDay}
                  onChange={(e) => setRuleDay(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-1.5 py-2 text-[11.5px] font-semibold text-[#09090B]"
                >
                  {DAYS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-zinc-50 text-[11px] font-semibold text-[#52525B]">
                  {ruleFreq === 'daily' ? 'Every Day' : ruleFreq === 'monthly' ? '1st Monthly' : 'Jan 1st'}
                </div>
              )}
              <select
                value={ruleTime}
                onChange={(e) => setRuleTime(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-1.5 py-2 text-[11.5px] font-semibold text-[#09090B]"
              >
                {TIMES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <button
              onClick={handleSaveRule}
              className="w-full rounded-xl bg-[#991B1B] py-2 text-[12px] font-bold text-white"
            >
              Save {freqLabel(ruleFreq)} Schedule
            </button>
          </div>
        )}

        {/* Bottom: Two Clean Primary Actions */}
        <div className="flex gap-2 p-4">
          <button
            onClick={() => triggerFamilyDripNow(wallet.id)}
            disabled={wallet.balance <= 0}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#991B1B] py-2.5 text-[12.5px] font-bold text-white transition hover:bg-[#7F1D1D] active:scale-[0.98] disabled:opacity-45"
          >
            <Play className="h-3.5 w-3.5" />
            Dispense Now
          </button>
          <button
            onClick={() => {
              setTopUpAmountStr('20000');
              setTopUpOpen(true);
            }}
            className="flex items-center justify-center gap-1 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-[12.5px] font-bold text-[#09090B] transition hover:bg-zinc-50 active:scale-[0.98]"
          >
            <Plus className="h-3.5 w-3.5 text-[#991B1B]" />
            Lock Funds
          </button>
        </div>
      </section>

      {/* 4. Organized Drawer Tabs: Transaction History | Guardrails */}
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-[#09090B]/10 p-1">
        <button
          onClick={() => setSubSection('payouts')}
          className={`rounded-xl py-2 text-[12px] font-bold transition ${
            subSection === 'payouts' ? 'bg-white text-[#09090B] shadow-xs' : 'text-[#52525B]'
          }`}
        >
          Transaction History ({wallet.dispenseLog.length})
        </button>
        <button
          onClick={() => setSubSection('rules')}
          className={`rounded-xl py-2 text-[12px] font-bold transition ${
            subSection === 'rules' ? 'bg-white text-[#09090B] shadow-xs' : 'text-[#52525B]'
          }`}
        >
          Spend Guardrails
        </button>
      </div>

      {subSection === 'payouts' && (
        <section className="space-y-2.5">
          {/* Total / In / Out Interactive Summary Bar */}
          {(() => {
            const totalIn = wallet.dispenseLog
              .filter((l) => l.type === 'lock')
              .reduce((sum, l) => sum + l.amount, 0);
            const totalOut = wallet.dispenseLog
              .filter((l) => (l.type ?? 'dispense') === 'dispense')
              .reduce((sum, l) => sum + l.amount, 0);
            const totalVol = totalIn + totalOut;

            return (
              <div className="tf-card grid grid-cols-3 divide-x divide-slate-100 overflow-hidden">
                <button
                  onClick={() => setHistoryFilter('all')}
                  className={`px-3 py-2.5 text-left transition ${
                    historyFilter === 'all' ? 'bg-[#09090B] text-white' : 'bg-white text-[#09090B] hover:bg-zinc-50'
                  }`}
                >
                  <p className={`text-[10px] font-semibold uppercase ${historyFilter === 'all' ? 'text-white/60' : 'text-[#52525B]'}`}>
                    Total
                  </p>
                  <p className="tabular-nums mt-0.5 truncate text-[12.5px] font-extrabold">
                    {formatNaira(totalVol)}
                  </p>
                </button>

                <button
                  onClick={() => setHistoryFilter('lock')}
                  className={`px-3 py-2.5 text-left transition ${
                    historyFilter === 'lock' ? 'bg-[#991B1B] text-white' : 'bg-white text-[#09090B] hover:bg-zinc-50'
                  }`}
                >
                  <p className={`text-[10px] font-semibold uppercase ${historyFilter === 'lock' ? 'text-red-100' : 'text-[#52525B]'}`}>
                    In
                  </p>
                  <p
                    className={`tabular-nums mt-0.5 truncate text-[12.5px] font-extrabold ${
                      historyFilter === 'lock' ? 'text-white' : 'text-[#991B1B]'
                    }`}
                  >
                    +{formatNaira(totalIn)}
                  </p>
                </button>

                <button
                  onClick={() => setHistoryFilter('dispense')}
                  className={`px-3 py-2.5 text-left transition ${
                    historyFilter === 'dispense' ? 'bg-[#09090B] text-white' : 'bg-white text-[#09090B] hover:bg-zinc-50'
                  }`}
                >
                  <p className={`text-[10px] font-semibold uppercase ${historyFilter === 'dispense' ? 'text-white/60' : 'text-[#52525B]'}`}>
                    Out
                  </p>
                  <p className="tabular-nums mt-0.5 truncate text-[12.5px] font-extrabold">
                    -{formatNaira(totalOut)}
                  </p>
                </button>
              </div>
            );
          })()}

          <div className="tf-card divide-y divide-slate-100 overflow-hidden">
            {wallet.dispenseLog.filter((l) =>
              historyFilter === 'all' ? true : (l.type ?? 'dispense') === historyFilter
            ).length === 0 ? (
              <div className="p-6 text-center text-[12.5px] text-[#52525B]">
                No transactions in this filter yet.
              </div>
            ) : (
              wallet.dispenseLog
                .filter((l) => (historyFilter === 'all' ? true : (l.type ?? 'dispense') === historyFilter))
                .map((log) => {
                  const isLock = log.type === 'lock';
                  return (
                    <div key={log.id} className="flex items-center justify-between gap-3 px-4 py-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl ${
                            isLock ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-[#991B1B]'
                          }`}
                        >
                          {isLock ? <Lock className="h-3.5 w-3.5" /> : <ArrowUpRight className="h-4 w-4" />}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-[#09090B]">
                            {isLock ? 'Locked into Vault' : `Auto-Dispensed → ${log.bank}`}
                          </p>
                          <p className="font-mono-code truncate text-[11px] text-[#52525B]">
                            {log.accountNumber} • {log.ref}
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <p
                          className={`tabular-nums text-[13px] font-bold ${
                            isLock ? 'text-amber-700' : 'text-[#991B1B]'
                          }`}
                        >
                          {isLock ? '+' : '-'}
                          {formatNaira(log.amount)}
                        </p>
                        <p className="text-[10px] text-[#A1A1AA]">{log.timestamp}</p>
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </section>
      )}

      {subSection === 'rules' && (
        <section className="tf-card divide-y divide-slate-100 overflow-hidden">
          {(
            [
              { key: 'food', label: 'Food & Groceries', icon: Utensils, type: 'cat' as const },
              { key: 'airtimeData', label: 'Airtime & Data', icon: Wifi, type: 'cat' as const },
              { key: 'electricity', label: 'Electricity Bills', icon: Zap, type: 'cat' as const },
            ] as const
          ).map((cat) => {
            const Icon = cat.icon;
            const enabled = wallet.categories[cat.key];
            return (
              <div key={cat.key} className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-red-50 text-[#991B1B]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <p className="text-[13px] font-semibold text-[#09090B]">{cat.label}</p>
                </div>
                <button
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => toggleFamilyCategory(wallet.id, cat.key)}
                  className={`relative h-6 w-11 rounded-full transition ${enabled ? 'bg-[#991B1B]' : 'bg-zinc-300'}`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                      enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}

          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <Ban className="h-4 w-4" />
              </div>
              <p className="text-[13px] font-semibold text-[#09090B]">Block Betting &amp; Sportsbooks</p>
            </div>
            <button
              role="switch"
              aria-checked={wallet.blocks.betting}
              onClick={() => toggleFamilyBlock(wallet.id, 'betting')}
              className={`relative h-6 w-11 rounded-full transition ${wallet.blocks.betting ? 'bg-red-600' : 'bg-zinc-300'}`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                  wallet.blocks.betting ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <Moon className="h-4 w-4" />
              </div>
              <p className="text-[13px] font-semibold text-[#09090B]">Block Late-Night (11PM–5AM)</p>
            </div>
            <button
              role="switch"
              aria-checked={wallet.blocks.lateNight}
              onClick={() => toggleFamilyBlock(wallet.id, 'lateNight')}
              className={`relative h-6 w-11 rounded-full transition ${wallet.blocks.lateNight ? 'bg-red-600' : 'bg-zinc-300'}`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                  wallet.blocks.lateNight ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </section>
      )}
      </>
      )}

      {/* ==================== CREATE LOCKED AUTO-DRIP VAULT MODAL ==================== */}
      {createOpen && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4">
            <div className="animate-sheet-up max-h-[90vh] w-full max-w-[430px] overflow-y-auto rounded-t-3xl bg-[#F6F5F6] shadow-2xl sm:rounded-3xl">
              <div className="flex items-center justify-between bg-[#09090B] px-5 py-4 text-white">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#991B1B]/20 text-[#F87171]">
                    <Lock className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-[15px] font-bold">New Auto-Drip Vault</h3>
                    <p className="text-[11px] text-white/60">Non-withdrawable back • Auto-dispenses</p>
                  </div>
                </div>
                <button
                  onClick={() => setCreateOpen(false)}
                  className="rounded-full bg-white/10 p-1.5 text-white/80 hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleCreateSubmit} className="space-y-3.5 p-5">
                <div>
                  <label className="text-[11.5px] font-semibold text-[#09090B]">Vault Name</label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Dad Monthly Upkeep, Rent Drip"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[13px] text-[#09090B] focus:border-[#B91C1C] focus:outline-none"
                  />
                </div>

                <div className="tf-card space-y-2.5 p-3.5">
                  <p className="text-[11px] font-bold tracking-wider text-[#52525B] uppercase">
                    Beneficiary Account
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={newBank}
                      onChange={(e) => setNewBank(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-[#F6F5F6] px-2.5 py-2.5 text-[12.5px] font-semibold text-[#09090B]"
                    >
                      {NIGERIAN_BANKS.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      value={cleanNewDigits}
                      onChange={(e) => setNewAcctNum(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="10-digit NUBAN"
                      className="font-mono-code rounded-xl border border-slate-200 bg-[#F6F5F6] px-3 py-2.5 text-[13px] font-bold text-[#09090B]"
                    />
                  </div>
                  {liveTransferBeneficiary && (
                    <div className="flex items-center gap-1.5 rounded-lg bg-red-50 px-2.5 py-1.5 text-[11.5px] font-semibold text-[#991B1B]">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#991B1B]" />
                      {liveTransferBeneficiary} • Verified TRANSFER Account
                    </div>
                  )}
                  {!liveTransferBeneficiary && cleanNewDigits.length === 10 && newBank === 'TRANSFER MFB' && (
                    <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800">
                      No registered TRANSFER account matches {cleanNewDigits}.
                    </p>
                  )}
                  {!liveTransferBeneficiary && newBank !== 'TRANSFER MFB' && (
                    <input
                      type="text"
                      required
                      value={externalBeneficiaryName}
                      onChange={(e) => setExternalBeneficiaryName(e.target.value)}
                      placeholder={`Enter ${newBank} beneficiary name`}
                      className="w-full rounded-xl border border-slate-200 bg-[#F6F5F6] px-3 py-2 text-[12.5px] text-[#09090B] focus:border-[#B91C1C] focus:bg-white focus:outline-none"
                    />
                  )}
                </div>

                <div>
                  <label className="text-[11.5px] font-semibold text-[#09090B]">Dispense Frequency</label>
                  <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                    {FREQUENCIES.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setNewFreq(f.id)}
                        className={`rounded-xl py-2 text-[12px] font-bold transition ${
                          newFreq === f.id
                            ? 'bg-[#09090B] text-[#F87171]'
                            : 'border border-slate-200 bg-white text-[#52525B]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11.5px] font-semibold text-[#09090B]">Total to Lock (₦)</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={newLockStr}
                      onChange={(e) => setNewLockStr(e.target.value.replace(/[^\d]/g, ''))}
                      className="tabular-nums mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[15px] font-extrabold text-[#09090B]"
                    />
                  </div>
                  <div>
                    <label className="text-[11.5px] font-semibold text-[#09090B]">
                      Per {FREQUENCIES.find((f) => f.id === newFreq)?.unit} (₦)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={newDripStr}
                      onChange={(e) => setNewDripStr(e.target.value.replace(/[^\d]/g, ''))}
                      className="tabular-nums mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[15px] font-extrabold text-[#991B1B]"
                    />
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-950">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    Irrevocable lock: <strong>{formatNaira(previewLockAmt)}</strong> cannot be withdrawn back and covers{' '}
                    <strong>
                      {previewCycles} {newFreq} payout{previewCycles === 1 ? '' : 's'}
                    </strong>{' '}
                    to {newBank}.
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={!newName.trim() || !resolvedBeneficiaryName || previewLockAmt <= 0 || previewDripAmt <= 0}
                  className="w-full rounded-2xl bg-[#991B1B] py-3.5 text-[14px] font-bold text-white shadow-sm transition hover:bg-[#7F1D1D] active:scale-[0.98] disabled:opacity-45"
                >
                  Lock {formatNaira(previewLockAmt)} &amp; Start {freqLabel(newFreq)} Drip
                </button>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* ==================== ONE-WAY LOCK MORE FUNDS MODAL ==================== */}
      {topUpOpen && wallet && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4">
            <div className="animate-sheet-up w-full max-w-[430px] overflow-hidden rounded-t-3xl bg-[#F6F5F6] shadow-2xl sm:rounded-3xl">
              <div className="flex items-center justify-between bg-[#09090B] px-5 py-4 text-white">
                <div>
                  <h3 className="text-[15px] font-bold">Lock More Funds</h3>
                  <p className="tabular-nums text-[11px] text-white/60">
                    Main Balance: {formatNaira(state.balance, true)}
                  </p>
                </div>
                <button
                  onClick={() => setTopUpOpen(false)}
                  className="rounded-full bg-white/10 p-1.5 text-white/80 hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleTopUpSubmit} className="space-y-4 p-5">
                <div>
                  <label className="text-[11.5px] font-semibold text-[#09090B]">Amount to Lock (₦)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={topUpAmountStr}
                    onChange={(e) => setTopUpAmountStr(e.target.value.replace(/[^\d]/g, ''))}
                    className="tabular-nums mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-[22px] font-extrabold text-[#09090B]"
                  />
                  <div className="mt-2 flex gap-1.5">
                    {[10000, 20000, 50000, 100000].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setTopUpAmountStr(String(val))}
                        className="tabular-nums flex-1 rounded-xl border border-slate-200 bg-white py-2 text-[11.5px] font-bold text-[#09090B]"
                      >
                        {formatNaira(val)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900">
                  One-way lock: non-withdrawable back. Dispenses {wallet.dripFrequency} to {wallet.beneficiaryBank} (
                  {wallet.beneficiaryAccountNumber}).
                </div>

                <button
                  type="submit"
                  className="w-full rounded-2xl bg-[#991B1B] py-3.5 text-[14px] font-bold text-white shadow-sm transition hover:bg-[#7F1D1D] active:scale-[0.98]"
                >
                  Lock {formatNaira(Number(topUpAmountStr) || 0)} Permanently
                </button>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}

      {wallet && (
        <TransactionHistoryModal
          open={historySheetOpen}
          title={`${wallet.name} — Transactions`}
          subtitle={`${wallet.beneficiaryBank} • ${wallet.beneficiaryAccountNumber}`}
          inLabel="In (Locked)"
          outLabel="Out (Dispensed)"
          showLockedPill={false}
          rows={wallet.dispenseLog.map(
            (log): UnifiedTxRow => ({
              id: log.id,
              title: log.type === 'lock' ? 'Locked into Vault' : `Auto-Dispensed → ${log.bank}`,
              subtitle: `${log.accountNumber} • ${log.ref}`,
              amount: log.amount,
              kind: log.type === 'lock' ? 'locked' : 'debit',
              flow: log.type === 'lock' ? 'in' : 'out',
              timestamp: log.timestamp,
              ref: log.ref,
            })
          )}
          onClose={() => setHistorySheetOpen(false)}
        />
      )}
    </div>
  );
};
