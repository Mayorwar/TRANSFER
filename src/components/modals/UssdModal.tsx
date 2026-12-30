import React, { useState } from 'react';
import { PhoneCall, X, ArrowLeft, Signal, BatteryFull } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatNaira } from '../../utils/format';
import { ModalPortal } from '../ModalPortal';

interface Props {
  open: boolean;
  onClose: () => void;
}

type UssdScreen = 'main' | 'balance' | 'vault' | 'receipt' | 'freeze';

export const UssdModal: React.FC<Props> = ({ open, onClose }) => {
  const { state, pushToast } = useApp();
  const [screen, setScreen] = useState<UssdScreen>('main');
  const [receiptCodeInput, setReceiptCodeInput] = useState('RCP-84920');

  if (!open) return null;

  const matchedReceipt = state.receipts.find(
    (r) => r.warrantyCode.toLowerCase() === receiptCodeInput.trim().toLowerCase()
  );

  const activeVault = state.vaults.find((v) => v.id === state.activeVaultId) ?? state.vaults[0];

  return (
    <ModalPortal>
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="animate-sheet-up w-full max-w-[430px] overflow-hidden rounded-t-3xl bg-[#0B2249] text-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#059669]/20 text-[#34D399]">
              <PhoneCall className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-[15px] font-bold">{state.brand} Offline USSD *955#</h3>
              <p className="text-[11px] text-white/60">Works on any button phone • Zero data</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full bg-white/10 p-1.5 text-white/75 hover:bg-white/20"
            aria-label="Close USSD guide"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          <div className="rounded-2xl border border-[#34D399]/25 bg-[#0F1713] p-4 shadow-inner">
            <div className="mb-3 flex items-center justify-between border-b border-[#A7F3D0]/15 pb-2 font-mono-code text-[10px] text-[#A7F3D0]/70">
              <span className="flex items-center gap-1">
                <Signal className="h-3 w-3" /> MTN-NG / AIRTEL
              </span>
              <span>DIALED: *955#</span>
              <span className="flex items-center gap-1">
                <BatteryFull className="h-3.5 w-3.5" /> 92%
              </span>
            </div>

            {screen === 'main' && (
              <div className="font-mono-code text-[12.5px] leading-relaxed text-[#D1FAE5]">
                <p className="font-bold text-[#34D399]">Welcome to {state.brand} (*955#)</p>
                <p className="mt-1 text-white/70">Select an option (No Internet Needed):</p>
                <div className="mt-3 space-y-2">
                  <button
                    onClick={() => setScreen('balance')}
                    className="block w-full rounded-xl border border-[#10B981]/25 bg-[#10B981]/10 px-3 py-2 text-left transition hover:bg-[#10B981]/20"
                  >
                    1. Check Balance &amp; Round-Up Vault
                  </button>
                  <button
                    onClick={() => setScreen('vault')}
                    className="block w-full rounded-xl border border-[#10B981]/25 bg-[#10B981]/10 px-3 py-2 text-left transition hover:bg-[#10B981]/20"
                  >
                    2. Group Vault Status &amp; Join Code
                  </button>
                  <button
                    onClick={() => setScreen('receipt')}
                    className="block w-full rounded-xl border border-[#10B981]/25 bg-[#10B981]/10 px-3 py-2 text-left transition hover:bg-[#10B981]/20"
                  >
                    3. Retrieve Micro-Receipt / Warranty
                  </button>
                  <button
                    onClick={() => setScreen('freeze')}
                    className="block w-full rounded-xl border border-red-400/35 bg-red-500/10 px-3 py-2 text-left text-red-300 transition hover:bg-red-500/20"
                  >
                    4. Emergency Account Freeze (*955*911#)
                  </button>
                </div>
              </div>
            )}

            {screen === 'balance' && (
              <div className="font-mono-code text-[12.5px] leading-relaxed text-[#D1FAE5]">
                <p className="font-bold text-[#34D399]">ACCOUNT SUMMARY</p>
                <p className="mt-2 tabular-nums">Main Bal: {formatNaira(state.balance, true)}</p>
                <p className="tabular-nums">Inflation Round-Up: {formatNaira(state.roundUpSaved)}</p>
                <p className="mt-2 text-[11px] text-[#A7F3D0]/75">Acct: 8094412901 • Tier 3 BVN/NIN</p>
                <button
                  onClick={() => setScreen('main')}
                  className="mt-4 inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-[11.5px] text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> 0. Back
                </button>
              </div>
            )}

            {screen === 'vault' && (
              <div className="font-mono-code text-[12px] leading-relaxed text-[#D1FAE5]">
                <p className="font-bold text-[#34D399]">GLASS BOX VAULT LEDGER</p>
                {activeVault ? (
                  <>
                    <p className="mt-1.5">Vault: {activeVault.name}</p>
                    <p className="tabular-nums">
                      Pool: {formatNaira(activeVault.collectedAmount)} / {formatNaira(activeVault.targetAmount)}
                    </p>
                    <p>One-Time Code: {activeVault.joinCode}</p>
                    <p className="mt-1 text-[#A7F3D0]/80">Withdrawals: SMART-LOCKED (No Admin Cashout)</p>
                  </>
                ) : (
                  <p className="mt-2 text-white/75">No active Group Vaults yet. Create one in Vaults tab.</p>
                )}
                <button
                  onClick={() => setScreen('main')}
                  className="mt-4 inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-[11.5px] text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> 0. Back
                </button>
              </div>
            )}

            {screen === 'receipt' && (
              <div className="font-mono-code text-[12px] leading-relaxed text-[#D1FAE5]">
                <p className="font-bold text-[#34D399]">USSD WARRANTY RECEIPT (*955*CODE#)</p>
                <input
                  type="text"
                  value={receiptCodeInput}
                  onChange={(e) => setReceiptCodeInput(e.target.value)}
                  className="mt-2 w-full rounded-lg border border-[#10B981]/40 bg-black/50 px-2.5 py-1.5 font-mono-code text-[12px] text-white focus:outline-none"
                  placeholder="Enter RCP-84920"
                />
                {matchedReceipt ? (
                  <div className="mt-2.5 rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 p-2.5 text-[11.5px]">
                    <p className="font-bold text-white">VALID WARRANTY • {matchedReceipt.warrantyCode}</p>
                    <p>Item: {matchedReceipt.itemName}</p>
                    <p>Store: {matchedReceipt.merchant}</p>
                    <p className="tabular-nums">Paid: {formatNaira(matchedReceipt.amount)}</p>
                    <p>Valid Until: {matchedReceipt.warrantyExpires}</p>
                  </div>
                ) : (
                  <p className="mt-2 text-red-300">No receipt matched. Try RCP-84920 or RCP-73104.</p>
                )}
                <button
                  onClick={() => setScreen('main')}
                  className="mt-3 inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-[11.5px] text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> 0. Back
                </button>
              </div>
            )}

            {screen === 'freeze' && (
              <div className="font-mono-code text-[12px] leading-relaxed text-red-300">
                <p className="font-bold text-red-400">EMERGENCY ACCOUNT FREEZE</p>
                <p className="mt-1.5 text-white/80">
                  Lost phone or suspicious transfer? Dial <span className="font-bold text-white">*955*911#</span> from
                  any phone to freeze outflows across all wallets in 2 seconds.
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => {
                      pushToast('Demo Freeze Test Passed', 'In live mode, *955*911# locks outflows instantly', 'warning');
                      setScreen('main');
                    }}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-[11.5px] font-bold text-white"
                  >
                    Test Freeze Alert
                  </button>
                  <button
                    onClick={() => setScreen('main')}
                    className="rounded-lg bg-white/10 px-3 py-1.5 text-[11.5px] text-white"
                  >
                    0. Back
                  </button>
                </div>
              </div>
            )}
          </div>

          <p className="mt-3 text-center text-[11px] text-white/45">
            Zero-data USSD works on MTN, Airtel, Glo &amp; 9mobile across Nigeria.
          </p>
        </div>
      </div>
    </div>
    </ModalPortal>
  );
};
