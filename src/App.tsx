import React, { useState, useRef, useEffect } from 'react';
import {
  Home,
  Vault,
  ShieldCheck,
  CalendarClock,
  SmartphoneNfc,
  Radar,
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
import { AuthFlow } from './components/auth/AuthFlow';
import { FaceVerificationScreen } from './components/auth/FaceVerificationScreen';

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
  const { state, authStage, currentUser, isRealtimeConnected, logoutUser } = useApp();
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [scamOpen, setScamOpen] = useState(false);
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
    <div className="min-h-screen w-full bg-[#09090B] sm:flex sm:items-center sm:justify-center sm:bg-[radial-gradient(ellipse_at_top_right,_rgba(185,28,28,0.34)_0%,_#14090B_38%,_#070709_100%)] sm:p-5">
      {/* Deep Red & Black Executive Mobile Banking Frame */}
      <div className="relative flex min-h-screen w-full max-w-[430px] flex-col bg-[#F6F5F6] sm:h-[860px] sm:max-h-[93vh] sm:min-h-0 sm:overflow-hidden sm:rounded-[42px] sm:border sm:border-red-500/20 sm:ring-1 sm:ring-white/10 sm:shadow-[0_36px_96px_-20px_rgba(0,0,0,0.85)]">
        <ToastStack />

        {/* Checking Session Splash */}
        {authStage === 'checking' && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3.5 p-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#09090B] to-[#7F1D1D] text-white shadow-lg shadow-red-950/35 ring-1 ring-red-500/30">
              <Loader2 className="h-6 w-6 animate-spin text-red-400" />
            </div>
            <div>
              <p className="font-display text-[15px] font-extrabold tracking-[0.1em] text-[#09090B]">
                TRANSFER
              </p>
              <p className="mt-0.5 text-[12px] font-medium text-[#52525B]">
                Connecting securely to your account...
              </p>
            </div>
          </div>
        )}

        {/* Auth Gate: Login & Sign Up */}
        {(authStage === 'login' || authStage === 'signup') && (
          <main className="no-scrollbar flex flex-1 flex-col overflow-y-auto">
            <AuthFlow />
          </main>
        )}

        {/* Step 2 Gate: Biometric Face Verification */}
        {authStage === 'face_verify' && (
          <main className="no-scrollbar flex flex-1 flex-col overflow-y-auto">
            <FaceVerificationScreen />
          </main>
        )}

        {/* Authenticated Realtime Banking App */}
        {authStage === 'authenticated' && (
          <>
            <header className="z-30 flex shrink-0 items-center justify-between border-b border-black/[0.06] bg-white/90 px-4.5 py-3.5 backdrop-blur-xl">
              <button
                onClick={() => setActiveTab('home')}
                className="flex items-center gap-2.5 text-left transition active:scale-[0.98]"
              >
                <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#09090B] via-[#1C0A0D] to-[#991B1B] font-display text-[13px] font-extrabold text-white shadow-md shadow-red-950/25 ring-1 ring-red-500/30">
                  {initials}
                  <span
                    title={isRealtimeConnected ? 'Realtime DB Sync Connected' : 'Syncing...'}
                    className={`absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-white ${
                      isRealtimeConnected ? 'bg-emerald-500' : 'bg-zinc-400'
                    }`}
                  />
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[#52525B]">{getGreeting()},</p>
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-[15px] font-extrabold leading-tight text-[#09090B]">
                      {firstName}
                    </span>
                    <span className="rounded-full bg-[#09090B] px-2 py-0.5 text-[9px] font-extrabold tracking-wider text-red-400">
                      {state.brand}
                    </span>
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setScamOpen(true)}
                  className="flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 text-[11.5px] font-bold text-[#991B1B] ring-1 ring-red-600/20 transition hover:bg-red-100/80 active:scale-95"
                  title="Real-Time Scam Radar"
                >
                  <Radar className="h-3.5 w-3.5 text-[#DC2626]" />
                  Verify
                </button>
                <button
                  onClick={() => logoutUser()}
                  title="Sign out"
                  aria-label="Sign out"
                  className="flex h-8.5 w-8.5 items-center justify-center rounded-full bg-zinc-100 text-[#09090B] ring-1 ring-black/8 transition hover:bg-red-50 hover:text-[#B91C1C] hover:ring-red-200 active:scale-95"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </header>

            <main
              ref={mainRef}
              className="no-scrollbar flex-1 overflow-y-auto px-4 pt-4 pb-28 sm:pb-24"
            >
              <div key={activeTab} className="animate-tab-in">
                {activeTab === 'home' && (
                  <HomeTab
                    onNavigate={setActiveTab}
                    onOpenScamChecker={() => setScamOpen(true)}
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

            {/* Obsidian Black Floating Pill Bottom Dock with Deep Red Active Pill */}
            <nav
              aria-label="Primary navigation"
              className="pointer-events-none fixed right-0 bottom-0 left-0 z-40 mx-auto w-full max-w-[430px] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:absolute sm:bottom-0 sm:pb-3"
            >
              <div className="tf-floating-dock pointer-events-auto grid grid-cols-5 gap-1 rounded-[26px] p-1.5">
                {NAV_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  const showBadge = tab.id === 'shield' && activeEscrowCount > 0;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`group relative flex flex-col items-center justify-center gap-1 rounded-[20px] py-2 transition-all active:scale-95 ${
                        isActive
                          ? 'bg-gradient-to-br from-[#DC2626] to-[#991B1B] text-white shadow-md shadow-red-600/35'
                          : 'text-zinc-400 hover:bg-white/8 hover:text-white'
                      }`}
                    >
                      <div className="relative flex items-center justify-center">
                        <Icon
                          className={`h-[18px] w-[18px] transition-transform ${
                            isActive ? 'scale-105 stroke-[2.3]' : 'stroke-[1.9] group-hover:scale-105'
                          }`}
                        />
                        {showBadge && (
                          <span
                            className={`absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-extrabold ring-2 ${
                              isActive
                                ? 'bg-white text-[#991B1B] ring-[#DC2626]'
                                : 'bg-[#DC2626] text-white ring-[#09090B]'
                            }`}
                          >
                            {activeEscrowCount}
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[10px] leading-none ${
                          isActive ? 'font-bold text-white' : 'font-semibold'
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
          </>
        )}
      </div>
    </div>
  );
}
