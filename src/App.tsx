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
    <div className="min-h-screen w-full bg-[#EBF0FA] sm:flex sm:items-center sm:justify-center sm:bg-[radial-gradient(ellipse_at_top_left,_#DBEAFE_0%,_#EDE9FE_42%,_#E2E8F8_100%)] sm:p-5">
      {/* Flagship Mobile-First Banking Frame */}
      <div className="relative flex min-h-screen w-full max-w-[430px] flex-col bg-[#F6F8FC] sm:h-[860px] sm:max-h-[93vh] sm:min-h-0 sm:overflow-hidden sm:rounded-[42px] sm:border sm:border-white/90 sm:ring-1 sm:ring-blue-950/10 sm:shadow-[0_36px_90px_-24px_rgba(30,58,138,0.28)]">
        <ToastStack />

        {/* Checking Session Splash */}
        {authStage === 'checking' && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3.5 p-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#4F46E5] text-white shadow-lg shadow-blue-600/30">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
            <div>
              <p className="font-display text-[15px] font-extrabold tracking-[0.1em] text-[#0B1226]">
                TRANSFER
              </p>
              <p className="mt-0.5 text-[12px] font-medium text-[#64748B]">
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
            <header className="z-30 flex shrink-0 items-center justify-between border-b border-blue-950/[0.05] bg-white/82 px-4.5 py-3.5 backdrop-blur-xl">
              <button
                onClick={() => setActiveTab('home')}
                className="flex items-center gap-2.5 text-left transition active:scale-[0.98]"
              >
                <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#4F46E5] font-display text-[13px] font-extrabold text-white shadow-md shadow-blue-600/25">
                  {initials}
                  <span
                    title={isRealtimeConnected ? 'Realtime DB Sync Connected' : 'Syncing...'}
                    className={`absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-white ${
                      isRealtimeConnected ? 'bg-emerald-500' : 'bg-slate-400'
                    }`}
                  />
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[#64748B]">{getGreeting()},</p>
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-[15px] font-extrabold leading-tight text-[#0B1226]">
                      {firstName}
                    </span>
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[9px] font-extrabold tracking-wider text-[#2563EB] ring-1 ring-blue-600/15">
                      {state.brand}
                    </span>
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setScamOpen(true)}
                  className="flex items-center gap-1.5 rounded-full bg-indigo-50/90 px-3 py-1.5 text-[11.5px] font-bold text-[#3730A3] ring-1 ring-indigo-600/15 transition hover:bg-indigo-100/80 active:scale-95"
                  title="Scam Checker"
                >
                  <ShieldAlert className="h-3.5 w-3.5 text-[#4F46E5]" />
                  Verify
                </button>
                <button
                  onClick={() => logoutUser()}
                  title="Sign out"
                  aria-label="Sign out"
                  className="flex h-8.5 w-8.5 items-center justify-center rounded-full bg-[#F1F5F9] text-[#475569] ring-1 ring-blue-950/6 transition hover:bg-rose-50 hover:text-rose-600 hover:ring-rose-200 active:scale-95"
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

            {/* Floating Translucent Pill Bottom Dock */}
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
                          ? 'bg-gradient-to-br from-[#2563EB] to-[#4F46E5] text-white shadow-md shadow-blue-600/30'
                          : 'text-[#64748B] hover:bg-blue-50/70 hover:text-[#1E3A8A]'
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
                                ? 'bg-amber-400 text-[#0B1226] ring-[#3B82F6]'
                                : 'bg-[#2563EB] text-white ring-white'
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
