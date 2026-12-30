import React, { useState, useRef, useEffect } from 'react';
import {
  Home,
  Users,
  ShieldCheck,
  CalendarClock,
  SmartphoneNfc,
  ShieldAlert,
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
  { id: 'vaults', label: 'Vaults', icon: Users },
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
    <div className="min-h-screen w-full bg-[#E8EEF3] sm:flex sm:items-center sm:justify-center sm:bg-[radial-gradient(ellipse_at_top,_#D2EAE0_0%,_#E5ECF1_48%,_#D7E0E8_100%)] sm:p-5">
      {/* Premium Mobile-First Banking Frame */}
      <div className="relative flex min-h-screen w-full max-w-[430px] flex-col bg-[#F4F6F9] sm:h-[856px] sm:max-h-[93vh] sm:min-h-0 sm:overflow-hidden sm:rounded-[40px] sm:border sm:border-white/75 sm:ring-1 sm:ring-black/8 sm:shadow-[0_32px_90px_-24px_rgba(9,24,18,0.28)]">
        <ToastStack />

        {/* Checking Session Splash */}
        {authStage === 'checking' && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3.5 p-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#09090B] text-[#34D399] shadow-lg shadow-emerald-950/20">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
            <div>
              <p className="font-display text-[15px] font-extrabold tracking-[0.08em] text-[#09090B]">
                TRANSFER
              </p>
              <p className="mt-0.5 text-[12px] font-medium text-[#71717A]">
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
            <header className="z-30 flex shrink-0 items-center justify-between border-b border-black/[0.045] bg-white/85 px-4.5 py-3.5 backdrop-blur-xl">
              <button
                onClick={() => setActiveTab('home')}
                className="flex items-center gap-2.5 text-left transition active:scale-[0.98]"
              >
                <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0D1A15] to-[#09090B] font-display text-[13px] font-extrabold text-[#34D399] shadow-sm ring-1 ring-emerald-500/20">
                  {initials}
                  <span
                    title={isRealtimeConnected ? 'Realtime DB Sync Connected' : 'Syncing...'}
                    className={`absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-white ${
                      isRealtimeConnected ? 'bg-emerald-500' : 'bg-zinc-400'
                    }`}
                  />
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[#71717A]">{getGreeting()},</p>
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-[14.5px] font-extrabold leading-tight text-[#09090B]">
                      {firstName}
                    </span>
                    <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-[#047857]">
                      {state.brand}
                    </span>
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setScamOpen(true)}
                  className="flex items-center gap-1.5 rounded-full bg-emerald-50/90 px-3 py-1.5 text-[11.5px] font-bold text-[#065F46] ring-1 ring-emerald-600/15 transition hover:bg-emerald-100/80 active:scale-95"
                  title="Scam Checker"
                >
                  <ShieldAlert className="h-3.5 w-3.5 text-[#059669]" />
                  Verify
                </button>
                <button
                  onClick={() => logoutUser()}
                  title="Sign out"
                  aria-label="Sign out"
                  className="flex h-8.5 w-8.5 items-center justify-center rounded-full bg-[#F4F6F9] text-[#52525B] ring-1 ring-black/6 transition hover:bg-red-50 hover:text-red-600 hover:ring-red-200 active:scale-95"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </header>

            <main
              ref={mainRef}
              className="no-scrollbar flex-1 overflow-y-auto px-4 pt-4 pb-28 sm:pb-6"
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

            {/* Elevated Glass Bottom Dock */}
            <nav
              aria-label="Primary navigation"
              className="fixed right-0 bottom-0 left-0 z-40 mx-auto w-full max-w-[430px] shrink-0 border-t border-black/[0.06] bg-white/92 px-2.5 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgba(9,9,11,0.08)] backdrop-blur-xl sm:static sm:py-2.5"
            >
              <div className="grid grid-cols-5 gap-1">
                {NAV_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  const showBadge = tab.id === 'shield' && activeEscrowCount > 0;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`group relative flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 transition active:scale-95 ${
                        isActive ? 'text-[#059669]' : 'text-[#71717A] hover:text-[#09090B]'
                      }`}
                    >
                      <div className="relative flex h-7 w-11 items-center justify-center">
                        {isActive && (
                          <span className="absolute inset-0 rounded-full bg-emerald-500/14 ring-1 ring-emerald-500/20 transition-all" />
                        )}
                        <Icon
                          className={`relative h-[18px] w-[18px] transition-transform ${
                            isActive ? 'scale-105 stroke-[2.35]' : 'stroke-[1.9] group-hover:scale-105'
                          }`}
                        />
                        {showBadge && (
                          <span className="absolute -top-1 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#09090B] px-1 text-[9px] font-extrabold text-[#34D399] ring-2 ring-white">
                            {activeEscrowCount}
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[10.5px] leading-none transition-colors ${
                          isActive ? 'font-bold text-[#09090B]' : 'font-medium'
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
