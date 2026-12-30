import React, { useState, useRef, useEffect } from 'react';
import {
  Home,
  Vault,
  ShieldCheck,
  CalendarClock,
  SmartphoneNfc,
  Radar,
  Headset,
  LogOut,
  Loader2,
} from 'lucide-react';
import { useApp } from './context/AppContext';
import { TabId } from './types';
import { ToastStack } from './components/ToastStack';
import { HomeTab } from './components/tabs/HomeTab';
import { VaultsTab } from './components/tabs/VaultsTab';
import { ShieldTab } from './components/tabs/ShieldTab';
import { FamilyTab } from './components/tabs/FamilyTab';
import { PayMerchantTab } from './components/tabs/PayMerchantTab';
import { ScamCheckerModal } from './components/modals/ScamCheckerModal';
import { UssdModal } from './components/modals/UssdModal';
import { SendMoneyModal } from './components/modals/SendMoneyModal';
import { PaymentReceiptModal } from './components/modals/PaymentReceiptModal';
import { PinConfirmModal } from './components/modals/PinConfirmModal';
import { CustomerServiceModal } from './components/modals/CustomerServiceModal';
import { AuthFlow } from './components/auth/AuthFlow';
import { FaceVerificationScreen } from './components/auth/FaceVerificationScreen';
import { PinSetupScreen } from './components/auth/PinSetupScreen';

const NAV_TABS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'vaults', label: 'Vaults', icon: Vault },
  { id: 'shield', label: 'Shield', icon: ShieldCheck },
  { id: 'family', label: 'Auto-Drip', icon: CalendarClock },
  { id: 'pay', label: 'Pay', icon: SmartphoneNfc },
];

function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

function getInitials(fullName?: string): string {
  if (!fullName) return 'TR';
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return parts[0].slice(0, 2).toUpperCase();
}

export default function App() {
  const { state, authStage, currentUser, isRealtimeConnected, hasTransactionPin, logoutUser } = useApp();
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [scamOpen, setScamOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [ussdOpen, setUssdOpen] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);
  const mainRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeTab]);

  const activeEscrowCount = state.escrows.filter(
    (e) =>
      e.status === 'request_sent' ||
      e.status === 'held_in_escrow' ||
      e.status === 'inspection_window' ||
      e.status === 'disputed'
  ).length;

  const firstName = currentUser?.fullName?.split(' ')[0] || 'User';
  const initials = getInitials(currentUser?.fullName);

  return (
    <div className="min-h-screen w-full bg-[#08080A] sm:flex sm:items-center sm:justify-center sm:bg-[radial-gradient(ellipse_at_top_right,_rgba(153,27,27,0.3)_0%,_#11090B_36%,_#060608_100%)] sm:p-5">
      {/* Executive Mobile Banking Shell */}
      <div className="relative flex min-h-screen w-full max-w-[430px] flex-col bg-[#F5F4F4] sm:h-[860px] sm:max-h-[93vh] sm:min-h-0 sm:overflow-hidden sm:rounded-[38px] sm:border sm:border-white/12 sm:ring-1 sm:ring-black/60 sm:shadow-[0_40px_100px_-24px_rgba(0,0,0,0.92)]">
        <ToastStack />

        {/* Checking Session Splash */}
        {authStage === 'checking' && (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-[#0B0B0E] text-white shadow-lg ring-1 ring-red-900/40">
              <Loader2 className="h-5.5 w-5.5 animate-spin text-[#B91C1C]" />
            </div>
            <div>
              <p className="font-display text-[14px] font-extrabold tracking-[0.18em] text-[#0B0B0E]">
                TRANSFER
              </p>
              <p className="mt-1 text-[12px] font-medium text-[#5A5A66]">
                Establishing encrypted session...
              </p>
            </div>
          </div>
        )}

        {/* Auth Gate: Login & Sign Up */}
        {(authStage === 'login' || authStage === 'signup') && (
          <main className="no-scrollbar flex flex-1 flex-col overflow-y-auto">
            <AuthFlow onOpenSupport={() => setSupportOpen(true)} />
          </main>
        )}

        {/* Step 2 Gate: Biometric Face Verification */}
        {authStage === 'face_verify' && (
          <main className="no-scrollbar flex flex-1 flex-col overflow-y-auto">
            <FaceVerificationScreen />
          </main>
        )}

        {/* Step 3 Gate: First-Time 4-Digit Transaction PIN Creation */}
        {authStage === 'authenticated' && !hasTransactionPin && (
          <main className="no-scrollbar flex flex-1 flex-col overflow-y-auto">
            <PinSetupScreen />
          </main>
        )}

        {/* Global Customer Service Modal (available before and after login) */}
        <CustomerServiceModal open={supportOpen} onClose={() => setSupportOpen(false)} />

        {/* Authenticated Executive Banking App */}
        {authStage === 'authenticated' && hasTransactionPin && (
          <>
            <header className="z-30 flex shrink-0 items-center justify-between border-b border-black/[0.06] bg-white/92 px-4.5 py-3.5 backdrop-blur-xl">
              <button
                onClick={() => setActiveTab('home')}
                className="flex items-center gap-2.5 text-left transition active:scale-[0.98]"
              >
                <div className="relative flex h-9.5 w-9.5 items-center justify-center rounded-xl bg-gradient-to-br from-[#0B0B0E] via-[#1B0B0D] to-[#7F1D1D] font-display text-[12px] font-extrabold tracking-wide text-white shadow-sm ring-1 ring-black/15">
                  {initials}
                  <span
                    title={isRealtimeConnected ? 'Realtime DB Sync Connected' : 'Syncing...'}
                    className={`absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-[1.5px] border-white ${
                      isRealtimeConnected ? 'bg-[#B91C1C]' : 'bg-zinc-400'
                    }`}
                  />
                </div>
                <div>
                  <p className="text-[10.5px] font-medium tracking-wide text-[#5A5A66]">
                    {getGreeting()}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-[14.5px] font-extrabold leading-tight text-[#0B0B0E]">
                      {firstName}
                    </span>
                    <span className="h-3 w-px bg-zinc-200" />
                    <span className="font-display text-[9px] font-extrabold tracking-[0.14em] text-[#991B1B]">
                      {state.brand}
                    </span>
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setSupportOpen(true)}
                  className="flex items-center gap-1.5 rounded-xl bg-[#0B0B0E] px-3 py-1.5 text-[11px] font-bold text-white shadow-2xs ring-1 ring-red-500/25 transition hover:bg-[#991B1B] active:scale-95"
                  title="Customer Service (Automated AI)"
                >
                  <Headset className="h-3.5 w-3.5 text-red-400" />
                  Support
                </button>
                <button
                  onClick={() => setScamOpen(true)}
                  className="flex h-8.5 w-8.5 items-center justify-center rounded-xl border border-black/[0.08] bg-white text-[#991B1B] shadow-2xs transition hover:border-[#991B1B]/40 hover:bg-red-50/40 active:scale-95"
                  title="Real-Time Scam Radar"
                  aria-label="Verify Scam"
                >
                  <Radar className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => logoutUser()}
                  title="Sign out"
                  aria-label="Sign out"
                  className="flex h-8.5 w-8.5 items-center justify-center rounded-xl border border-black/[0.08] bg-white text-[#5A5A66] shadow-2xs transition hover:border-red-200 hover:bg-red-50 hover:text-[#991B1B] active:scale-95"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </header>

            <main
              ref={mainRef}
              className="no-scrollbar flex-1 overflow-y-auto px-4.5 pt-4.5 pb-28 sm:pb-24"
            >
              <div key={activeTab} className="animate-tab-in">
                {activeTab === 'home' && (
                  <HomeTab
                    onNavigate={setActiveTab}
                    onOpenScamChecker={() => setScamOpen(true)}
                    onOpenSupport={() => setSupportOpen(true)}
                    onOpenUssd={() => setUssdOpen(true)}
                    onOpenSend={() => setSendOpen(true)}
                  />
                )}
                {activeTab === 'vaults' && <VaultsTab />}
                {activeTab === 'shield' && <ShieldTab />}
                {activeTab === 'family' && <FamilyTab />}
                {activeTab === 'pay' && <PayMerchantTab />}
              </div>
            </main>

            {/* Architectural Matte Obsidian Floating Dock */}
            <nav
              aria-label="Primary navigation"
              className="pointer-events-none fixed right-0 bottom-0 left-0 z-40 mx-auto w-full max-w-[430px] px-3.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:absolute sm:bottom-0 sm:pb-3.5"
            >
              <div className="tf-floating-dock pointer-events-auto grid grid-cols-5 gap-1 rounded-[22px] p-1.5">
                {NAV_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  const showBadge = tab.id === 'shield' && activeEscrowCount > 0;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`group relative flex flex-col items-center justify-center gap-1 rounded-[16px] py-2 transition-all active:scale-95 ${
                        isActive
                          ? 'bg-gradient-to-b from-[#991B1B] to-[#7F1D1D] text-white shadow-sm ring-1 ring-white/12'
                          : 'text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100'
                      }`}
                    >
                      <div className="relative flex items-center justify-center">
                        <Icon
                          className={`h-[17px] w-[17px] transition-transform ${
                            isActive ? 'stroke-[2.25]' : 'stroke-[1.85] group-hover:scale-105'
                          }`}
                        />
                        {showBadge && (
                          <span
                            className={`absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-extrabold ring-2 ${
                              isActive
                                ? 'bg-white text-[#7F1D1D] ring-[#991B1B]'
                                : 'bg-[#B91C1C] text-white ring-[#0B0B0E]'
                            }`}
                          >
                            {activeEscrowCount}
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[10px] leading-none tracking-tight ${
                          isActive ? 'font-bold text-white' : 'font-medium'
                        }`}
                      >
                        {tab.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </nav>

            <ScamCheckerModal open={scamOpen} onClose={() => setScamOpen(false)} />
            <UssdModal open={ussdOpen} onClose={() => setUssdOpen(false)} />
            <SendMoneyModal open={sendOpen} onClose={() => setSendOpen(false)} />
            <PaymentReceiptModal />
            <PinConfirmModal />
          </>
        )}
      </div>
    </div>
  );
}
