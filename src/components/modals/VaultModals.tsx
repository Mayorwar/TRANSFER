import React, { useState } from 'react';
import {
  X,
  Users,
  Target,
  ShieldCheck,
  KeyRound,
  UserPlus,
  QrCode,
  RefreshCw,
  Copy,
  Building2,
  CheckCircle2,
  Zap,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AjoFrequency, Vault, VaultMode } from '../../types';
import { formatNaira, generateVirtualAccount } from '../../utils/format';
import { ModalPortal } from '../ModalPortal';

const WEEKLY_PAYOUT_DAYS = ['Every Monday', 'Every Wednesday', 'Every Friday', 'Every Saturday'];
const MONTHLY_PAYOUT_DAYS = ['1st of every month', '15th of every month', '25th of every month', '28th of every month'];

/* ---------- 1. Create Vault Modal ---------- */
export const CreateVaultModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { createVault, requestPinVerification } = useApp();
  const [mode, setMode] = useState<VaultMode>('ajo');
  const [ajoFrequency, setAjoFrequency] = useState<AjoFrequency>('monthly');
  const [ajoPayoutDay, setAjoPayoutDay] = useState<string>('28th of every month');
  const [name, setName] = useState('');
  const [contributionStr, setContributionStr] = useState('20000');
  const [memberCountStr, setMemberCountStr] = useState('10');
  const [insurance, setInsurance] = useState(true);

  if (!open) return null;

  const contribution = Number(contributionStr.replace(/[^\d]/g, '')) || 0;
  const count = Math.max(2, Math.min(50, Number(memberCountStr) || 10));

  const handleFrequencyChange = (next: AjoFrequency) => {
    setAjoFrequency(next);
    setAjoPayoutDay(next === 'weekly' ? 'Every Friday' : '28th of every month');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || contribution <= 0) return;
    const pinOk = await requestPinVerification({
      title: `Create Vault: ${name.trim()}`,
      subtitle: mode === 'ajo' ? `Rotational Ajo • ${ajoFrequency}` : 'Shared Target Pool',
      amount: contribution,
    });
    if (!pinOk) return;
    createVault({
      name,
      mode,
      ajoFrequency: mode === 'ajo' ? ajoFrequency : undefined,
      ajoPayoutDay: mode === 'ajo' ? ajoPayoutDay : undefined,
      contributionAmount: contribution,
      memberCount: count,
      cycleLabel:
        mode === 'ajo'
          ? `Cycle 1 of ${count} • ${ajoFrequency === 'weekly' ? 'Weekly' : 'Monthly'}`
          : 'Target Pool • Smart-Locked',
      defaultInsuranceEnabled: mode === 'ajo' ? insurance : false,
    });
    setName('');
    onClose();
  };

  return (
    <ModalPortal>
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="animate-sheet-up max-h-[88vh] w-full max-w-[430px] overflow-y-auto rounded-t-3xl bg-[#F6F5F6] shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between bg-[#09090B] px-5 py-4 text-white">
          <div>
            <h3 className="text-[15px] font-bold">Create Group Vault</h3>
            <p className="text-[11px] text-white/60">Smart-locked • Zero invite links</p>
          </div>
          <button onClick={onClose} className="rounded-full bg-white/10 p-1.5 text-white/80 hover:bg-white/20">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label className="text-[11.5px] font-semibold text-[#09090B]">Vault Mode</label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('ajo')}
                className={`rounded-2xl border p-3 text-left transition ${
                  mode === 'ajo'
                    ? 'border-[#09090B] bg-[#09090B] text-white'
                    : 'border-slate-200 bg-white text-[#09090B]'
                }`}
              >
                <Users className={`h-4 w-4 ${mode === 'ajo' ? 'text-[#F87171]' : 'text-[#991B1B]'}`} />
                <p className="mt-1.5 text-[12.5px] font-bold">Rotational Circle</p>
                <p className={`text-[10.5px] ${mode === 'ajo' ? 'text-white/65' : 'text-[#52525B]'}`}>
                  Ajo / Esusu payout turns
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode('target')}
                className={`rounded-2xl border p-3 text-left transition ${
                  mode === 'target'
                    ? 'border-[#09090B] bg-[#09090B] text-white'
                    : 'border-slate-200 bg-white text-[#09090B]'
                }`}
              >
                <Target className={`h-4 w-4 ${mode === 'target' ? 'text-[#F87171]' : 'text-[#991B1B]'}`} />
                <p className="mt-1.5 text-[12.5px] font-bold">Target Pool</p>
                <p className={`text-[10.5px] ${mode === 'target' ? 'text-white/65' : 'text-[#52525B]'}`}>
                  Aso-ebi, Estate Bills, Trips
                </p>
              </button>
            </div>
          </div>

          <div>
            <label className="text-[11.5px] font-semibold text-[#09090B]">Vault Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={mode === 'ajo' ? 'e.g. Lekki Founders Monthly Ajo' : 'e.g. Chika Wedding Aso-Ebi Pool'}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[13px] text-[#09090B] focus:border-[#B91C1C] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11.5px] font-semibold text-[#09090B]">Per Member (₦)</label>
              <input
                type="text"
                inputMode="numeric"
                value={contributionStr}
                onChange={(e) => setContributionStr(e.target.value.replace(/[^\d]/g, ''))}
                className="tabular-nums mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[14px] font-bold text-[#09090B] focus:border-[#B91C1C] focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[11.5px] font-semibold text-[#09090B]">Members / Slots</label>
              <input
                type="number"
                min={2}
                max={50}
                value={memberCountStr}
                onChange={(e) => setMemberCountStr(e.target.value)}
                className="tabular-nums mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[14px] font-bold text-[#09090B] focus:border-[#B91C1C] focus:outline-none"
              />
            </div>
          </div>

          {mode === 'ajo' && (
            <div className="tf-card space-y-2.5 p-3.5">
              <label className="block text-[11.5px] font-bold text-[#09090B]">
                Rotational Payment Plan
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'weekly', label: 'Weekly Plan', sub: 'Paid & rotated weekly' },
                    { id: 'monthly', label: 'Monthly Plan', sub: 'Paid & rotated monthly' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleFrequencyChange(opt.id)}
                    className={`rounded-xl border px-3 py-2 text-left transition ${
                      ajoFrequency === opt.id
                        ? 'border-[#991B1B] bg-red-50 text-[#7F1D1D]'
                        : 'border-slate-200 bg-[#F6F5F6] text-[#52525B]'
                    }`}
                  >
                    <p className="text-[12px] font-bold">{opt.label}</p>
                    <p className="text-[10px] opacity-80">{opt.sub}</p>
                  </button>
                ))}
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#52525B]">Payout Day</label>
                <select
                  value={ajoPayoutDay}
                  onChange={(e) => setAjoPayoutDay(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F5F6] px-3 py-2 text-[12.5px] font-semibold text-[#09090B] focus:border-[#B91C1C] focus:outline-none"
                >
                  {(ajoFrequency === 'weekly' ? WEEKLY_PAYOUT_DAYS : MONTHLY_PAYOUT_DAYS).map((day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between rounded-xl bg-red-50 px-3.5 py-2.5">
            <div>
              <span className="block text-[11.5px] font-semibold text-[#7F1D1D]">
                {mode === 'ajo'
                  ? `Pot per ${ajoFrequency === 'weekly' ? 'Week' : 'Month'} (${count} ${
                      ajoFrequency === 'weekly' ? 'weeks' : 'months'
                    })`
                  : 'Total Smart-Locked Pot'}
              </span>
              {mode === 'ajo' && (
                <span className="text-[10.5px] text-[#991B1B]/80">Payouts: {ajoPayoutDay}</span>
              )}
            </div>
            <span className="tabular-nums text-[15px] font-extrabold text-[#991B1B]">
              {formatNaira(contribution * count)}
            </span>
          </div>

          {mode === 'ajo' && (
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3">
              <div className="pr-3">
                <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-[#09090B]">
                  <ShieldCheck className="h-4 w-4 text-[#991B1B]" />
                  Default Insurance (+1.5%)
                </p>
                <p className="text-[11px] text-[#52525B]">
                  Covers missed slots automatically on payout day
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={insurance}
                onClick={() => setInsurance((s) => !s)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                  insurance ? 'bg-[#991B1B]' : 'bg-zinc-300'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                    insurance ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={!name.trim() || contribution <= 0}
            className="w-full rounded-2xl bg-[#991B1B] py-3.5 text-[14px] font-bold text-white shadow-sm transition hover:bg-[#7F1D1D] active:scale-[0.99] disabled:opacity-45"
          >
            Launch Vault &amp; Generate 6-Digit Code
          </button>
        </form>
      </div>
    </div>
    </ModalPortal>
  );
};

/* ---------- 2. Zero-Link Invite / Join Modal ---------- */
export const InviteVaultModal: React.FC<{
  open: boolean;
  vault: Vault;
  onClose: () => void;
}> = ({ open, vault, onClose }) => {
  const { regenerateJoinCode, addMemberToVault, joinVaultWithCode, pushToast } = useApp();
  const [tab, setTab] = useState<'code' | 'phone' | 'qr'>('code');
  const [phoneName, setPhoneName] = useState('');
  const [phoneNum, setPhoneNum] = useState('+234 80');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinMsg, setJoinMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(vault.joinCode.replace(/\s+/g, '')).catch(() => {});
    pushToast('6-Digit Code Copied', `Share "${vault.joinCode}" verbally or via SMS — zero links`, 'info');
  };

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneName.trim() || phoneNum.replace(/\D/g, '').length < 10) return;
    addMemberToVault(vault.id, phoneName, phoneNum);
    setPhoneName('');
    setPhoneNum('+234 80');
    onClose();
  };

  const handleJoinCode = (e: React.FormEvent) => {
    e.preventDefault();
    const res = joinVaultWithCode(joinCodeInput);
    setJoinMsg(res.message);
    if (res.ok) {
      setJoinCodeInput('');
      window.setTimeout(() => {
        setJoinMsg(null);
        onClose();
      }, 650);
    }
  };

  const seed = vault.joinCode.replace(/\D/g, '');
  const cells = Array.from({ length: 121 }, (_, idx) => {
    const r = Math.floor(idx / 11);
    const c = idx % 11;
    const inCorner = (r < 3 && c < 3) || (r < 3 && c > 7) || (r > 7 && c < 3);
    if (inCorner) return true;
    const ch = Number(seed[(r * 7 + c * 3) % seed.length] ?? 1);
    return (r * c + ch + r + c) % 3 === 0;
  });

  return (
    <ModalPortal>
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="animate-sheet-up max-h-[90vh] w-full max-w-[430px] overflow-y-auto rounded-t-3xl bg-[#F6F5F6] shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between bg-[#09090B] px-5 py-4 text-white">
          <div>
            <h3 className="text-[15px] font-bold">Add / Join Members</h3>
            <p className="text-[11px] text-[#F87171]">Anti-Phishing Policy: Zero Invite Links</p>
          </div>
          <button onClick={onClose} className="rounded-full bg-white/10 p-1.5 text-white/80 hover:bg-white/20">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          <div className="mb-4 flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-[11px] font-medium text-[#991B1B]">
            <ShieldAlert className="h-4 w-4 shrink-0 text-[#991B1B]" />
            No clickable URLs are ever generated. Scammers cannot clone your invite.
          </div>

          <div className="grid grid-cols-3 gap-1 rounded-2xl bg-[#09090B]/10 p-1">
            {[
              { id: 'code' as const, label: '6-Digit Code', icon: KeyRound },
              { id: 'phone' as const, label: 'Phone Add', icon: UserPlus },
              { id: 'qr' as const, label: 'In-Person QR', icon: QrCode },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11.5px] font-bold transition ${
                    tab === t.id ? 'bg-white text-[#09090B] shadow-xs' : 'text-[#52525B]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {tab === 'code' && (
            <div className="mt-4 space-y-4">
              <div className="tf-card p-4 text-center">
                <p className="text-[11px] font-semibold tracking-wider text-[#52525B] uppercase">
                  One-Time Join Code
                </p>
                <div className="font-mono-code mt-2 text-[34px] font-extrabold tracking-[0.18em] text-[#09090B]">
                  {vault.joinCode}
                </div>
                <p className="mt-1 text-[11px] text-[#52525B]">
                  Expires automatically in 15 mins • Single-group bound
                </p>
                <div className="mt-4 flex gap-2">
                  <button
                    onClick={handleCopyCode}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#09090B] py-2.5 text-[12.5px] font-bold text-white transition active:scale-95"
                  >
                    <Copy className="h-3.5 w-3.5 text-[#F87171]" />
                    Copy Code
                  </button>
                  <button
                    onClick={() => regenerateJoinCode(vault.id)}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[12.5px] font-bold text-[#09090B] hover:bg-zinc-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Rotate
                  </button>
                </div>
              </div>

              <form onSubmit={handleJoinCode} className="tf-card p-4">
                <p className="text-[12px] font-bold text-[#09090B]">Join another circle with a 6-digit code</p>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={7}
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value)}
                    placeholder="e.g. 512904"
                    className="font-mono-code min-w-0 flex-1 rounded-xl border border-slate-200 bg-[#F6F5F6] px-3 py-2 text-[13px] font-bold tracking-wider text-[#09090B] placeholder:tracking-normal focus:border-[#B91C1C] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#991B1B] px-4 py-2 text-[12.5px] font-bold text-white transition active:scale-95"
                  >
                    Join
                  </button>
                </div>
                {joinMsg && <p className="mt-1.5 text-[11px] font-semibold text-[#991B1B]">{joinMsg}</p>}
              </form>
            </div>
          )}

          {tab === 'phone' && (
            <form onSubmit={handleAddContact} className="tf-card mt-4 space-y-3 p-4">
              <div>
                <label className="text-[11.5px] font-semibold text-[#09090B]">Member Full Name</label>
                <input
                  type="text"
                  required
                  value={phoneName}
                  onChange={(e) => setPhoneName(e.target.value)}
                  placeholder="e.g. Babatunde Raji"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F5F6] px-3.5 py-2.5 text-[13px] text-[#09090B] focus:border-[#B91C1C] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[11.5px] font-semibold text-[#09090B]">Nigerian Phone Number</label>
                <input
                  type="tel"
                  required
                  value={phoneNum}
                  onChange={(e) => setPhoneNum(e.target.value)}
                  placeholder="+234 803 000 0000"
                  className="font-mono-code mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F5F6] px-3.5 py-2.5 text-[13px] text-[#09090B] focus:border-[#B91C1C] focus:outline-none"
                />
              </div>
              <p className="text-[11px] text-[#52525B]">
                Member receives an SMS + USSD *955# confirmation prompt linked to their NIN.
              </p>
              <button
                type="submit"
                className="w-full rounded-xl bg-[#991B1B] py-3 text-[13px] font-bold text-white transition active:scale-[0.99]"
              >
                Verify &amp; Add Contact
              </button>
            </form>
          )}

          {tab === 'qr' && (
            <div className="tf-card mt-4 p-5 text-center">
              <p className="text-[13px] font-bold text-[#09090B]">In-Person Scan Only</p>
              <p className="mt-0.5 text-[11px] text-[#52525B]">
                Scan directly in person — cannot be forwarded as a link
              </p>

              <div className="mx-auto mt-4 inline-block rounded-2xl border-2 border-[#09090B] bg-white p-3.5">
                <div className="grid h-40 w-40 grid-cols-11 gap-0.5">
                  {cells.map((filled, idx) => (
                    <div
                      key={idx}
                      className={`rounded-[1px] ${filled ? 'bg-[#09090B]' : 'bg-transparent'}`}
                    />
                  ))}
                </div>
              </div>

              <div className="mt-3 flex items-center justify-center gap-2">
                <span className="font-mono-code rounded-full bg-zinc-100 px-3 py-1 text-[12px] font-bold text-[#09090B]">
                  PIN: {vault.joinCode}
                </span>
                <span className="rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-[#991B1B]">
                  10m TTL
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
    </ModalPortal>
  );
};

/* ---------- 3. Automated Different-Account Matching Simulation Modal ---------- */
export const ExternalTransferSimModal: React.FC<{
  open: boolean;
  vault: Vault;
  onClose: () => void;
}> = ({ open, vault, onClose }) => {
  const { simulateExternalTransfer, pushToast } = useApp();
  const pendingMembers = vault.members.filter((m) => m.status !== 'paid');

  const [virtualDetails, setVirtualDetails] = useState(() => generateVirtualAccount());
  const [selectedBank, setSelectedBank] = useState('GTBank');
  const [selectedMemberId, setSelectedMemberId] = useState<string>(pendingMembers[0]?.id ?? '');
  const [matching, setMatching] = useState(false);

  if (!open) return null;

  const activeMember = pendingMembers.find((m) => m.id === selectedMemberId) ?? pendingMembers[0];

  const handleSimulate = () => {
    if (!activeMember) return;
    setMatching(true);
    window.setTimeout(() => {
      simulateExternalTransfer({
        vaultId: vault.id,
        memberId: activeMember.id,
        bank: selectedBank,
        virtualAccount: virtualDetails.accountNumber,
        refTag: virtualDetails.refTag,
      });
      setMatching(false);
      setVirtualDetails(generateVirtualAccount());
      onClose();
    }, 480);
  };

  return (
    <ModalPortal>
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="animate-sheet-up max-h-[90vh] w-full max-w-[430px] overflow-y-auto rounded-t-3xl bg-[#F6F5F6] shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between bg-[#09090B] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#991B1B]/20 text-[#F87171]">
              <Building2 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-[14.5px] font-bold">Receive External Bank Transfer</h3>
              <p className="text-[11px] text-white/60">Pay from GTBank, Zenith, Access — zero screenshots</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-full bg-white/10 p-1.5 text-white/75 hover:bg-white/20">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {pendingMembers.length === 0 ? (
            <div className="rounded-2xl bg-red-50 p-5 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-[#991B1B]" />
              <p className="mt-2 text-[14px] font-bold text-[#09090B]">Every member has paid!</p>
              <p className="mt-1 text-[12px] text-[#52525B]">
                All {vault.members.length} contributions in this vault have been received.
              </p>
            </div>
          ) : (
            <>
              <div className="tf-metal-card rounded-2xl p-4 text-white">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-semibold tracking-wider text-[#F87171] uppercase">
                    Temporary Virtual Account
                  </span>
                  <button
                    type="button"
                    onClick={() => setVirtualDetails(generateVirtualAccount())}
                    className="flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white/80 hover:bg-white/20"
                  >
                    <RefreshCw className="h-2.5 w-2.5" /> New
                  </button>
                </div>

                <div className="mt-2.5 flex items-center justify-between">
                  <div>
                    <p className="font-mono-code text-[22px] font-extrabold tracking-wider text-white">
                      {virtualDetails.accountNumber}
                    </p>
                    <p className="text-[11px] text-white/65">{virtualDetails.bank}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(virtualDetails.accountNumber.replace(/\s+/g, '')).catch(() => {});
                      pushToast('Virtual Account Copied', `${virtualDetails.accountNumber} • Ref ${virtualDetails.refTag}`, 'info');
                    }}
                    className="rounded-xl bg-white/10 p-2 text-[#F87171] hover:bg-white/20"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-between rounded-xl bg-white/8 px-3 py-2">
                  <span className="text-[11px] text-white/70">Mandatory 4-Char Reference Tag</span>
                  <span className="font-mono-code rounded-md bg-[#B91C1C] px-2 py-0.5 text-[13px] font-extrabold text-[#0B0B0E]">
                    {virtualDetails.refTag}
                  </span>
                </div>
              </div>

              <div className="tf-card space-y-3 p-4">
                <div>
                  <label className="text-[11.5px] font-semibold text-[#09090B]">
                    Pending / Overdue Member
                  </label>
                  <select
                    value={activeMember?.id ?? ''}
                    onChange={(e) => setSelectedMemberId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F5F6] px-3 py-2.5 text-[13px] font-semibold text-[#09090B] focus:border-[#B91C1C] focus:outline-none"
                  >
                    {pendingMembers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.status === 'overdue' ? 'Overdue' : 'Due Today'}) — {formatNaira(m.amount)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11.5px] font-semibold text-[#09090B]">Sender&apos;s External Bank</label>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {['GTBank', 'Zenith Bank', 'Access Bank', 'FirstBank', 'UBA'].map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setSelectedBank(b)}
                        className={`rounded-xl px-2.5 py-1.5 text-[11.5px] font-bold transition ${
                          selectedBank === b
                            ? 'bg-[#09090B] text-white'
                            : 'border border-slate-200 bg-[#F6F5F6] text-[#52525B]'
                        }`}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSimulate}
                disabled={matching}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#991B1B] py-3.5 text-[13.5px] font-bold text-white shadow-sm transition hover:bg-[#7F1D1D] active:scale-[0.99] disabled:opacity-60"
              >
                <Zap className="h-4 w-4" />
                {matching
                  ? 'Receiving NIBSS NIP Settlement...'
                  : `Simulate ${selectedBank} Transfer (${formatNaira(activeMember.amount)})`}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
    </ModalPortal>
  );
};
