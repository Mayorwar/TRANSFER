import React, { useState, useRef, useEffect } from 'react';
import {
  Home,
  Users,
  ShieldCheck,
  CalendarClock,
  SmartphoneNfc,
  ShieldAlert,
  ArrowUpRight,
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

  return (
    <div className="min-h-screen w-full bg-[#E7ECF0] sm:flex sm:items-center sm:justify-center sm:bg-[radial-gradient(ellipse_at_top,_#DCE7E3_0%,_#E7ECF0_55%,_#DCE2E8_100%)] sm:p-5">
      {/* Crisp Mobile-First Realtime Banking Shell */}
      <div className="relative flex min-h-screen w-full max-w-[430px] flex-col bg-[#F3F5F7] sm:h-[852px] sm:max-h-[93vh] sm:min-h-0 sm:overflow-hidden sm:rounded-[38px] sm:border sm:border-black/10 sm:shadow-[0_30px_80px_-20px_rgba(9,9,11,0.2)]">
        <ToastStack />

        {/* Checking Session Splash */}
        {authStage === 'checking' && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#09090B] text-[#34D399]">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
            <p className="text-[13px] font-semibold text-[#52525B]">Connecting to TRANSFER Realtime...</p>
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
            <header className="z-30 flex shrink-0 items-center justify-between border-b border-black/[0.04] bg-[#F3F5F7]/95 px-5 py-3.5 backdrop-blur-md">
              <button
                onClick={() => setActiveTab('home')}
                className="flex items-center gap-2.5 text-left transition active:scale-[0.98]"
              >
                <div className="flex h-8.5 w-8.5 items-center justify-center rounded-xl bg-[#09090B] text-[#34D399]">
                  <ArrowUpRight className="h-4.5 w-4.5 stroke-[2.7]" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-[15px] font-extrabold leading-none tracking-[0.07em] text-[#09090B]">
                      {state.brand}
                    </span>
                    <span
                      title={isRealtimeConnected ? 'Realtime DB Sync Connected' : 'Syncing...'}
                      className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                        isRealtimeConnected
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-zinc-200 text-zinc-600'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isRealtimeConnected ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-400'
                        }`}
                      />
                      {isRealtimeConnected ? 'LIVE' : 'SYNC'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10.5px] font-medium text-[#71717A]">Hi, {firstName}</p>
                </div>
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setScamOpen(true)}
                  className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11.5px] font-semibold text-[#09090B] shadow-2xs ring-1 ring-black/6 transition hover:ring-[#059669]/40 active:scale-95"
                  title="Scam Checker"
                >
                  <ShieldAlert className="h-3.5 w-3.5 text-[#059669]" />
                  Verify
                </button>
                <button
                  onClick={() => logoutUser()}
                  title="Sign out"
                  aria-label="Sign out"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#71717A] shadow-2xs ring-1 ring-black/6 transition hover:text-red-600 active:scale-95"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </header>

            <main
              ref={mainRef}
              className="no-scrollbar flex-1 overflow-y-auto px-4 pt-4 pb-24 sm:pb-6"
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

            <nav
              aria-label="Primary navigation"
              className="fixed right-0 bottom-0 left-0 z-40 mx-auto w-full max-w-[430px] shrink-0 border-t border-black/6 bg-white/95 px-2 pt-2 pb-[max(0.6rem,env(safe-area-inset-bottom))] backdrop-blur-xl sm:static sm:py-2"
            >
              <div className="grid grid-cols-5">
                {NAV_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  const showBadge = tab.id === 'shield' && activeEscrowCount > 0;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`relative flex flex-col items-center justify-center gap-1 py-1 transition active:scale-95 ${
                        isActive ? 'text-[#059669]' : 'text-[#71717A] hover:text-[#09090B]'
                      }`}
                    >
                      <div className="relative flex h-7 w-10 items-center justify-center">
                        {isActive && <span className="absolute inset-0 rounded-full bg-[#059669]/12" />}
                        <Icon className={`relative h-[18px] w-[18px] ${isActive ? 'stroke-[2.3]' : 'stroke-[1.9]'}`} />
                        {showBadge && (
                          <span className="absolute -top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#09090B] px-1 text-[9px] font-extrabold text-[#34D399]">
                            {activeEscrowCount}
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[10px] leading-none ${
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
