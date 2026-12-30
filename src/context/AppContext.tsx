import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  AjoFrequency,
  AppState,
  AuthStage,
  AuthUser,
  BrandName,
  DripFrequency,
  EscrowEvidence,
  EscrowOrder,
  FamilyWallet,
  SoundboxLang,
  ToastMessage,
  Vault,
  VaultMode,
} from '../types';
import { INITIAL_STATE, createCleanUserState } from '../data/initialState';
import { formatNaira, generateJoinCode, generateReceiptCode, getSoundboxPhrase } from '../utils/format';
import { formatReceiptTimestamp, PaymentReceiptData } from '../utils/receiptGenerator';
import { hashTransactionPin, verifyTransactionPin } from '../utils/pinSecurity';
import {
  apiDispenseTransfer,
  apiGetHealth,
  apiGetMe,
  apiLoadState,
  apiLogin,
  apiLogout,
  apiLookupAccount,
  apiSaveState,
  apiSignup,
  apiVerifyFace,
  DirectoryAccount,
} from '../services/api';

const STORAGE_KEY = 'transfer_realtime_cache_v1';
const TOKEN_KEY = 'transfer_auth_token_v1';

export interface PinPromptSummary {
  title: string;
  subtitle: string;
  amount?: number;
}

interface AppContextValue {
  state: AppState;
  toasts: ToastMessage[];
  authStage: AuthStage;
  currentUser: AuthUser | null;
  lastSignedUpIdentifier: string;
  isRealtimeConnected: boolean;
  lastSyncedAt: string | null;
  hasTransactionPin: boolean;
  pinPrompt: PinPromptSummary | null;
  setupTransactionPin: (pin: string) => Promise<boolean>;
  requestPinVerification: (summary: PinPromptSummary) => Promise<boolean>;
  submitPinVerification: (pin: string) => Promise<boolean>;
  cancelPinVerification: () => void;
  activeReceipt: PaymentReceiptData | null;
  openPaymentReceipt: (receipt: PaymentReceiptData) => void;
  clearPaymentReceipt: () => void;
  setAuthStage: (stage: AuthStage) => void;
  signupUser: (payload: {
    fullName: string;
    email: string;
    phone: string;
    bvn: string;
    password: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  loginUser: (payload: {
    identifier: string;
    password: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  completeFaceVerification: (method: 'camera' | 'sensor') => Promise<{ ok: boolean; error?: string }>;
  logoutUser: () => Promise<void>;
  pushToast: (title: string, description?: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  toggleBrand: () => void;
  toggleHideBalance: () => void;
  toggleRoundUp: () => void;
  boostRoundUp: (amount: number) => void;
  sendTransfer: (payload: {
    bank: string;
    accountNumber: string;
    recipientName: string;
    amount: number;
    note?: string;
    applyRoundUp?: boolean;
  }) => Promise<boolean>;
  lookupTransferAccount: (
    accountNumber: string
  ) => Promise<{ found: boolean; isSelf?: boolean; account?: DirectoryAccount }>;
  setActiveVaultId: (id: string) => void;
  createVault: (payload: {
    name: string;
    mode: VaultMode;
    ajoFrequency?: AjoFrequency;
    ajoPayoutDay?: string;
    contributionAmount: number;
    memberCount: number;
    cycleLabel: string;
    defaultInsuranceEnabled: boolean;
  }) => void;
  updateVaultAjoPlan: (vaultId: string, frequency: AjoFrequency, payoutDay: string) => void;
  regenerateJoinCode: (vaultId: string) => void;
  joinVaultWithCode: (code: string) => { ok: boolean; message: string };
  addMemberToVault: (vaultId: string, name: string, phone: string) => void;
  toggleDefaultInsurance: (vaultId: string) => void;
  simulateExternalTransfer: (payload: {
    vaultId: string;
    memberId: string;
    bank: string;
    virtualAccount: string;
    refTag: string;
  }) => void;
  sendShieldRequest: (payload: {
    vendorName: string;
    vendorPhone: string;
    vendorAccount: string;
    vendorTrustScore: number;
    vendorRating: number;
    vendorReviewsCount: number;
    buyerName: string;
    buyerPhone: string;
    buyerAccount: string;
    itemName: string;
    amount: number;
    expectedDeliveryDate: string;
  }) => void;
  payShieldRequest: (escrowId: string) => boolean;
  declineShieldRequest: (escrowId: string) => void;
  submitDeliveryProof: (
    escrowId: string,
    payload: { method: string; trackingRef: string; note: string }
  ) => void;
  extendInspectionWindow: (escrowId: string) => void;
  confirmAndReleaseShield: (escrowId: string) => void;
  openShieldDispute: (escrowId: string, reason: string) => void;
  uploadDisputeEvidence: (
    escrowId: string,
    payload: { party: 'buyer' | 'vendor'; evidenceType: EscrowEvidence['evidenceType']; note: string }
  ) => void;
  resolveShieldDispute: (escrowId: string, outcome: 'refund_buyer' | 'release_vendor') => void;
  toggleFamilyAutoDrip: (walletId: string) => void;
  updateFamilyDripRule: (
    walletId: string,
    dripAmount: number,
    dripFrequency: DripFrequency,
    dripDay: string,
    dripTime: string
  ) => void;
  toggleFamilyCategory: (walletId: string, category: keyof FamilyWallet['categories']) => void;
  toggleFamilyBlock: (walletId: string, block: keyof FamilyWallet['blocks']) => void;
  topUpFamilyWallet: (walletId: string, amount: number, note?: string) => boolean;
  triggerFamilyDripNow: (walletId: string) => Promise<boolean>;
  createFamilyWallet: (payload: {
    name: string;
    relation: string;
    beneficiaryBank: string;
    beneficiaryAccountNumber: string;
    beneficiaryAccountName: string;
    initialFunding: number;
    dripFrequency: DripFrequency;
    dripAmount: number;
    dripDay: string;
    dripTime: string;
    categories: FamilyWallet['categories'];
    blocks: FamilyWallet['blocks'];
  }) => string | null;
  toggleSoundbox: () => void;
  setSoundboxLang: (lang: SoundboxLang) => void;
  speakSoundbox: (amount: number, langOverride?: SoundboxLang) => string;
  completeSoftPosPayment: (payload: { amount: number; itemLabel: string; pinUsed: boolean }) => {
    receiptCode: string;
    spokenText: string;
  };
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadInitialState(): AppState {
  return createCleanUserState(null);
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(loadInitialState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Auth & Realtime Session state
  const [authStage, setAuthStage] = useState<AuthStage>('checking');
  const [authToken, setAuthToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  });
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [lastSignedUpIdentifier, setLastSignedUpIdentifier] = useState<string>('');
  const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<PaymentReceiptData | null>(null);
  const [pinPrompt, setPinPrompt] = useState<PinPromptSummary | null>(null);
  const pinResolverRef = useRef<((ok: boolean) => void) | null>(null);

  const hasTransactionPin = Boolean(state.transactionPinHash);

  const clientIdRef = useRef(`cli-${Math.random().toString(36).slice(2, 10)}`);
  const stateHydratedRef = useRef(false);
  const skipNextRemoteSaveRef = useRef(false);
  const lastRemoteUpdatedAtRef = useRef<string | null>(null);
  const seenCreditAlertIdRef = useRef<string | null>(null);
  const isSavingRemoteRef = useRef(false);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (title: string, description?: string, tone: ToastMessage['tone'] = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [{ id, title, description, tone }, ...prev].slice(0, 3));
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3800);
    },
    []
  );

  const openPaymentReceipt = useCallback((receipt: PaymentReceiptData) => {
    setActiveReceipt(receipt);
  }, []);

  const clearPaymentReceipt = useCallback(() => {
    setActiveReceipt(null);
  }, []);

  const setupTransactionPin = useCallback(
    async (pin: string) => {
      const clean = pin.replace(/\D/g, '').slice(0, 4);
      if (clean.length !== 4 || !currentUser) return false;
      const hash = await hashTransactionPin(clean, currentUser.id);
      const nextState: AppState = { ...state, transactionPinHash: hash };
      skipNextRemoteSaveRef.current = true;
      setState(nextState);
      if (authToken) {
        try {
          const saved = await apiSaveState(authToken, nextState, clientIdRef.current);
          lastRemoteUpdatedAtRef.current = saved.savedAt;
          setLastSyncedAt(saved.savedAt);
        } catch {
          // local state already updated; next sync will persist
        }
      }
      pushToast('4-Digit Transaction PIN Active', 'Your PIN will authorize all future transactions', 'success');
      return true;
    },
    [currentUser, state, authToken, pushToast]
  );

  const requestPinVerification = useCallback(
    (summary: PinPromptSummary): Promise<boolean> => {
      if (!state.transactionPinHash) {
        return Promise.resolve(true);
      }
      return new Promise<boolean>((resolve) => {
        if (pinResolverRef.current) {
          pinResolverRef.current(false);
        }
        pinResolverRef.current = resolve;
        setPinPrompt(summary);
      });
    },
    [state.transactionPinHash]
  );

  const submitPinVerification = useCallback(
    async (pin: string) => {
      if (!currentUser || !state.transactionPinHash) return false;
      const valid = await verifyTransactionPin(pin, currentUser.id, state.transactionPinHash);
      if (valid) {
        setPinPrompt(null);
        const resolve = pinResolverRef.current;
        pinResolverRef.current = null;
        resolve?.(true);
        return true;
      }
      return false;
    },
    [currentUser, state.transactionPinHash]
  );

  const cancelPinVerification = useCallback(() => {
    setPinPrompt(null);
    const resolve = pinResolverRef.current;
    pinResolverRef.current = null;
    resolve?.(false);
  }, []);

  // Restore existing session on initial boot
  useEffect(() => {
    let cancelled = false;
    const bootstrap = async () => {
      const savedToken = localStorage.getItem(TOKEN_KEY);
      if (!savedToken) {
        if (!cancelled) setAuthStage('login');
        return;
      }
      try {
        const me = await apiGetMe(savedToken);
        if (cancelled) return;
        setCurrentUser(me.user);
        setAuthToken(savedToken);
        if (me.faceVerified) {
          const remote = await apiLoadState(savedToken);
          if (cancelled) return;
          if (remote.state) {
            skipNextRemoteSaveRef.current = true;
            setState(remote.state);
          } else {
            const clean = createCleanUserState(me.user);
            setState(clean);
            const saved = await apiSaveState(savedToken, clean, clientIdRef.current);
            lastRemoteUpdatedAtRef.current = saved.savedAt;
          }
          if (remote.updatedAt) lastRemoteUpdatedAtRef.current = remote.updatedAt;
          if (remote.lastCreditAlert?.id) seenCreditAlertIdRef.current = remote.lastCreditAlert.id;
          stateHydratedRef.current = true;
          setLastSyncedAt(remote.updatedAt);
          setAuthStage('authenticated');
        } else {
          setAuthStage('face_verify');
        }
      } catch {
        localStorage.removeItem(TOKEN_KEY);
        if (!cancelled) {
          setAuthToken(null);
          setCurrentUser(null);
          setAuthStage('login');
        }
      }
    };
    bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  // Realtime Sync: Uses SSE locally (node server) OR smart 2.5s Supabase live sync on Vercel
  useEffect(() => {
    if (authStage !== 'authenticated' || !authToken) {
      setIsRealtimeConnected(false);
      return;
    }

    let cancelled = false;
    let es: EventSource | null = null;
    let pollTimer: number | null = null;

    const startSupabasePolling = () => {
      setIsRealtimeConnected(true);
      const pollOnce = async () => {
        if (cancelled || document.visibilityState !== 'visible' || isSavingRemoteRef.current) {
          return;
        }
        try {
          const remote = await apiLoadState(authToken);
          if (cancelled) return;
          setIsRealtimeConnected(true);

          const isNewer =
            Boolean(remote.updatedAt) &&
            remote.updatedAt !== lastRemoteUpdatedAtRef.current;

          if (isNewer && remote.state) {
            lastRemoteUpdatedAtRef.current = remote.updatedAt;
            skipNextRemoteSaveRef.current = true;
            setState(remote.state);
            setLastSyncedAt(remote.updatedAt);
          }

          if (
            remote.lastCreditAlert?.id &&
            remote.lastCreditAlert.id !== seenCreditAlertIdRef.current
          ) {
            seenCreditAlertIdRef.current = remote.lastCreditAlert.id;
            pushToast(
              `Credit Alert: +${formatNaira(remote.lastCreditAlert.amount, true)}`,
              `Received instantly from ${remote.lastCreditAlert.fromName} • Ref ${remote.lastCreditAlert.ref}`,
              'success'
            );
          }
        } catch {
          if (!cancelled) setIsRealtimeConnected(false);
        }
      };

      pollTimer = window.setInterval(pollOnce, 2500);
    };

    const connectTransport = async () => {
      try {
        const health = await apiGetHealth();
        if (cancelled) return;
        if (health.backend === 'vercel-supabase') {
          startSupabasePolling();
          return;
        }
      } catch {
        if (cancelled) return;
      }

      // Local Node backend: native EventSource SSE
      es = new EventSource(`/api/events?token=${encodeURIComponent(authToken)}`);

      es.addEventListener('connected', () => {
        setIsRealtimeConnected(true);
      });

      es.addEventListener('state_update', (evt) => {
        try {
          const payload = JSON.parse((evt as MessageEvent).data) as {
            state?: AppState;
            sourceClientId?: string | null;
            creditAlert?: { amount: number; fromName: string; ref: string };
            timestamp?: string;
          };
          if (payload.sourceClientId && payload.sourceClientId === clientIdRef.current) {
            return;
          }
          if (payload.state) {
            skipNextRemoteSaveRef.current = true;
            setState(payload.state);
            if (payload.timestamp) {
              lastRemoteUpdatedAtRef.current = payload.timestamp;
              setLastSyncedAt(payload.timestamp);
            }
            if (payload.creditAlert) {
              pushToast(
                `Credit Alert: +${formatNaira(payload.creditAlert.amount, true)}`,
                `Received instantly from ${payload.creditAlert.fromName} • Ref ${payload.creditAlert.ref}`,
                'success'
              );
            } else {
              pushToast('Realtime Sync Received', 'Account state updated live from another session', 'info');
            }
          }
        } catch {
          // ignore malformed frames
        }
      });

      es.onerror = () => {
        setIsRealtimeConnected(false);
      };
    };

    connectTransport();

    return () => {
      cancelled = true;
      if (es) es.close();
      if (pollTimer !== null) window.clearInterval(pollTimer);
      setIsRealtimeConnected(false);
    };
  }, [authStage, authToken, pushToast]);

  // Persist locally & push live updates to backend DB
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }

    if (authStage !== 'authenticated' || !authToken || !stateHydratedRef.current) {
      return;
    }

    if (skipNextRemoteSaveRef.current) {
      skipNextRemoteSaveRef.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      isSavingRemoteRef.current = true;
      apiSaveState(authToken, state, clientIdRef.current)
        .then((res) => {
          lastRemoteUpdatedAtRef.current = res.savedAt;
          setLastSyncedAt(res.savedAt);
        })
        .catch(() => {
          // keep local state even if offline temporarily
        })
        .finally(() => {
          isSavingRemoteRef.current = false;
        });
    }, 180);

    return () => window.clearTimeout(timer);
  }, [state, authStage, authToken]);

  const signupUser = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      phone: string;
      bvn: string;
      password: string;
    }) => {
      try {
        const res = await apiSignup(payload);
        setLastSignedUpIdentifier(res.user.email);
        setAuthStage('login');
        pushToast(
          'Account Saved to Database',
          `Welcome ${res.user.fullName}! Log in with your credentials to verify your face.`,
          'success'
        );
        return { ok: true };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Signup failed';
        pushToast('Signup Error', msg, 'danger');
        return { ok: false, error: msg };
      }
    },
    [pushToast]
  );

  const loginUser = useCallback(
    async (payload: { identifier: string; password: string }) => {
      try {
        const res = await apiLogin(payload);
        localStorage.setItem(TOKEN_KEY, res.token);
        setAuthToken(res.token);
        setCurrentUser(res.user);
        setAuthStage('face_verify');
        pushToast(
          'Credentials Verified',
          'Complete quick Face Verification to unlock your TRANSFER account',
          'info'
        );
        return { ok: true };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Invalid login credentials';
        pushToast('Login Failed', msg, 'danger');
        return { ok: false, error: msg };
      }
    },
    [pushToast]
  );

  const completeFaceVerification = useCallback(
    async (method: 'camera' | 'sensor') => {
      if (!authToken) return { ok: false, error: 'Missing active session' };
      try {
        const res = await apiVerifyFace(authToken, method);
        setCurrentUser(res.user);
        const remote = await apiLoadState(authToken);
        if (remote.state) {
          skipNextRemoteSaveRef.current = true;
          setState(remote.state);
        } else {
          const freshState: AppState = createCleanUserState(res.user);
          skipNextRemoteSaveRef.current = true;
          setState(freshState);
          const saved = await apiSaveState(authToken, freshState, clientIdRef.current);
          lastRemoteUpdatedAtRef.current = saved.savedAt;
        }
        if (remote.updatedAt) lastRemoteUpdatedAtRef.current = remote.updatedAt;
        if (remote.lastCreditAlert?.id) seenCreditAlertIdRef.current = remote.lastCreditAlert.id;
        stateHydratedRef.current = true;
        setLastSyncedAt(new Date().toISOString());
        setAuthStage('authenticated');
        pushToast(
          'Face Verified — Welcome Back',
          `${res.user.fullName} • Realtime database sync active`,
          'success'
        );
        return { ok: true };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Face verification failed';
        pushToast('Verification Failed', msg, 'danger');
        return { ok: false, error: msg };
      }
    },
    [authToken, pushToast]
  );

  const logoutUser = useCallback(async () => {
    if (authToken) {
      await apiLogout(authToken);
    }
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(STORAGE_KEY);
    stateHydratedRef.current = false;
    lastRemoteUpdatedAtRef.current = null;
    seenCreditAlertIdRef.current = null;
    setAuthToken(null);
    setCurrentUser(null);
    setIsRealtimeConnected(false);
    setActiveReceipt(null);
    setState(createCleanUserState(null));
    setAuthStage('login');
    pushToast('Signed Out Securely', 'Log in again with credentials + face verification', 'info');
  }, [authToken, pushToast]);

  const speakSoundbox = useCallback(
    (amount: number, langOverride?: SoundboxLang): string => {
      const lang = langOverride ?? state.soundboxLang;
      const phrase = getSoundboxPhrase(state.brand, amount, lang);
      if (state.soundboxEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(phrase);
          utterance.lang = 'en-NG';
          utterance.rate = 0.98;
          window.speechSynthesis.speak(utterance);
        } catch {
          // Speech synthesis optional
        }
      }
      return phrase;
    },
    [state.brand, state.soundboxEnabled, state.soundboxLang]
  );

  const toggleBrand = useCallback(() => {
    setState((prev) => ({ ...prev, brand: 'TRANSFER' }));
  }, []);

  const toggleHideBalance = useCallback(() => {
    setState((prev) => ({ ...prev, hideBalance: !prev.hideBalance }));
  }, []);

  const toggleRoundUp = useCallback(() => {
    const next = !state.roundUpEnabled;
    setState((prev) => ({ ...prev, roundUpEnabled: next }));
    pushToast(
      next ? 'Anti-Inflation Round-Up Active' : 'Auto Round-Up Paused',
      next ? 'Spare change auto-sweeps into 18.5% p.a. T-Bill Shield' : 'You can re-enable anytime',
      next ? 'success' : 'warning'
    );
  }, [state.roundUpEnabled, pushToast]);

  const boostRoundUp = useCallback(
    (amount: number) => {
      if (amount <= 0) return;
      if (state.balance < amount) {
        pushToast('Insufficient Balance', 'Top up your main wallet to boost savings', 'danger');
        return;
      }
      setState((prev) => ({
        ...prev,
        balance: prev.balance - amount,
        roundUpSaved: prev.roundUpSaved + amount,
        activities: [
          {
            id: `act-${Date.now()}`,
            title: 'Anti-Inflation Boost Saved',
            subtitle: 'Locked in T-Bill inflation hedge vault',
            amount,
            direction: 'credit',
            timestamp: 'Just now',
            category: 'roundup',
          },
          ...prev.activities,
        ],
      }));
      pushToast(`+${formatNaira(amount)} saved to Inflation Shield`, 'Earning 18.5% p.a. daily yield', 'success');
    },
    [state.balance, pushToast]
  );

  const lookupTransferAccount = useCallback(
    async (accountNumber: string) => {
      if (!authToken) return { found: false };
      try {
        return await apiLookupAccount(authToken, accountNumber);
      } catch {
        return { found: false };
      }
    },
    [authToken]
  );

  const sendTransfer = useCallback(
    async (payload: {
      bank: string;
      accountNumber: string;
      recipientName: string;
      amount: number;
      note?: string;
      applyRoundUp?: boolean;
    }) => {
      if (!authToken) {
        pushToast('Session Required', 'Please log in to dispense money', 'danger');
        return false;
      }
      if (payload.amount <= 0 || payload.amount > state.balance) {
        pushToast('Transfer Declined', 'Amount exceeds your available balance', 'danger');
        return false;
      }
      const pinOk = await requestPinVerification({
        title: `Send to ${payload.recipientName}`,
        subtitle: `${payload.bank} • ${payload.accountNumber}`,
        amount: payload.amount,
      });
      if (!pinOk) return false;
      try {
        const res = await apiDispenseTransfer(authToken, {
          source: 'main_wallet',
          recipientAccountNumber: payload.accountNumber,
          recipientBank: payload.bank,
          recipientName: payload.recipientName,
          amount: payload.amount,
          note: payload.note,
          roundUpEnabled: Boolean(payload.applyRoundUp),
          clientId: clientIdRef.current,
        });

        skipNextRemoteSaveRef.current = true;
        lastRemoteUpdatedAtRef.current = res.savedAt;
        setState(res.senderState);
        setLastSyncedAt(res.savedAt);

        setActiveReceipt({
          reference: res.ref,
          status: 'Payment Successful',
          amount: res.amount,
          fee: 0,
          roundUpAmount: res.roundUpAmount,
          senderName: currentUser?.fullName || 'TRANSFER User',
          senderAccount: currentUser?.accountNumber || '—',
          recipientName: res.recipientName,
          recipientBank: res.recipientBank,
          recipientAccount: res.recipientAccountNumber,
          narration: payload.note?.trim() || 'TRANSFER Instant Payment',
          paymentChannel: res.recipientCreditedInRealtime
            ? 'TRANSFER Instant Transfer'
            : `${res.recipientBank} NIP Transfer`,
          timestamp: formatReceiptTimestamp(res.savedAt),
          newBalance: res.senderState.balance,
          brand: state.brand,
        });

        pushToast(
          'Payment Successful',
          `${formatNaira(res.amount, true)} sent to ${res.recipientName} • Ref ${res.ref}`,
          'success'
        );
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Transfer failed';
        pushToast('Transfer Declined', msg, 'danger');
        return false;
      }
    },
    [authToken, state.balance, state.brand, currentUser, requestPinVerification, pushToast]
  );

  const setActiveVaultId = useCallback((id: string) => {
    setState((prev) => ({ ...prev, activeVaultId: id }));
  }, []);

  const createVault = useCallback(
    (payload: {
      name: string;
      mode: VaultMode;
      ajoFrequency?: AjoFrequency;
      ajoPayoutDay?: string;
      contributionAmount: number;
      memberCount: number;
      cycleLabel: string;
      defaultInsuranceEnabled: boolean;
    }) => {
      const targetAmount = payload.contributionAmount * payload.memberCount;
      const newVaultId = `vault-${Date.now()}`;
      const newCode = generateJoinCode();
      const freq: AjoFrequency | undefined =
        payload.mode === 'ajo' ? payload.ajoFrequency ?? 'monthly' : undefined;
      const payoutDay =
        payload.mode === 'ajo'
          ? payload.ajoPayoutDay || (freq === 'weekly' ? 'Every Friday' : '28th of every month')
          : undefined;
      const newVault: Vault = {
        id: newVaultId,
        name: payload.name.trim(),
        mode: payload.mode,
        ajoFrequency: freq,
        ajoPayoutDay: payoutDay,
        contributionAmount: payload.contributionAmount,
        targetAmount,
        collectedAmount: payload.contributionAmount,
        deadlineIso: new Date(
          Date.now() + (freq === 'weekly' ? 7 : 30) * 24 * 60 * 60 * 1000
        ).toISOString(),
        cycleLabel:
          payload.cycleLabel ||
          (payload.mode === 'ajo'
            ? `Cycle 1 of ${payload.memberCount} • ${freq === 'weekly' ? 'Weekly' : 'Monthly'}`
            : 'Target Pool • Locked'),
        joinCode: newCode,
        joinCodeExpiresAt: Date.now() + 15 * 60 * 1000,
        defaultInsuranceEnabled: payload.defaultInsuranceEnabled,
        lockedWithdrawal: true,
        members: [
          {
            id: `m-owner-${Date.now()}`,
            name: currentUser?.fullName || 'Vault Admin',
            phone: currentUser?.phone || '',
            status: 'paid',
            amount: payload.contributionAmount,
            paidAt: 'Just now',
            bankSource: state.brand,
            refTag: 'VLT01',
            rotationSlot: 1,
            trustScore: 99,
            verifiedLevel: 'BVN+NIN',
            payoutState: payload.mode === 'ajo' ? 'next_up' : undefined,
          },
        ],
        auditLog: [
          {
            id: `al-init-${Date.now()}`,
            timestamp: 'Just now',
            message: `${payload.mode === 'ajo' ? 'Rotational Circle (Ajo)' : 'Target Pool'} created with smart-locked withdrawals`,
            type: 'lock',
          },
        ],
      };

      setState((prev) => ({
        ...prev,
        vaults: [newVault, ...prev.vaults],
        activeVaultId: newVaultId,
        activities: [
          {
            id: `act-${Date.now()}`,
            title: `Created Vault: ${newVault.name}`,
            subtitle: `Join Code ${newCode} • No invite links`,
            amount: payload.contributionAmount,
            direction: 'locked',
            timestamp: 'Just now',
            category: 'vault',
          },
          ...prev.activities,
        ],
      }));
      pushToast(
        `${newVault.name} Created`,
        `One-time Join Code: ${newCode} (Zero phishing links)`,
        'success'
      );
    },
    [state.brand, pushToast]
  );

  const updateVaultAjoPlan = useCallback(
    (vaultId: string, frequency: AjoFrequency, payoutDay: string) => {
      setState((prev) => ({
        ...prev,
        vaults: prev.vaults.map((v) =>
          v.id !== vaultId
            ? v
            : {
                ...v,
                ajoFrequency: frequency,
                ajoPayoutDay: payoutDay,
                cycleLabel: `Cycle 3 of ${v.members.length} • ${frequency === 'weekly' ? 'Weekly' : 'Monthly'}`,
                auditLog: [
                  {
                    id: `al-plan-${Date.now()}`,
                    timestamp: 'Just now',
                    message: `Rotational plan updated to ${frequency === 'weekly' ? 'Weekly' : 'Monthly'} (${payoutDay})`,
                    type: 'lock',
                  },
                  ...v.auditLog,
                ],
              }
        ),
      }));
      pushToast(
        `Ajo Plan: ${frequency === 'weekly' ? 'Weekly' : 'Monthly'}`,
        `Rotational payouts scheduled for ${payoutDay}`,
        'info'
      );
    },
    [pushToast]
  );

  const regenerateJoinCode = useCallback(
    (vaultId: string) => {
      const code = generateJoinCode();
      setState((prev) => ({
        ...prev,
        vaults: prev.vaults.map((v) =>
          v.id === vaultId ? { ...v, joinCode: code, joinCodeExpiresAt: Date.now() + 15 * 60 * 1000 } : v
        ),
      }));
      pushToast('New 6-Digit Join Code Generated', `Code ${code} expires in 15 mins`, 'info');
    },
    [pushToast]
  );

  const joinVaultWithCode = useCallback(
    (rawCode: string) => {
      const clean = rawCode.replace(/\s+/g, '');
      if (clean.length !== 6) {
        return { ok: false, message: 'Enter a valid 6-digit one-time Join Code.' };
      }
      const existing = state.vaults.find((v) => v.joinCode.replace(/\s+/g, '') === clean);
      if (existing) {
        setState((prev) => ({ ...prev, activeVaultId: existing.id }));
        pushToast(`Opened ${existing.name}`, 'Verified via 6-digit one-time Join Code', 'success');
        return { ok: true, message: `Joined ${existing.name}` };
      }
      // Demo: accept any 6-digit code to join a simulated community vault!
      const joinedId = `vault-joined-${Date.now()}`;
      const joinedVault: Vault = {
        id: joinedId,
        name: `Abuja Estate Solar Pool (#${clean.slice(0, 3)})`,
        mode: 'target',
        contributionAmount: 15000,
        targetAmount: 150000,
        collectedAmount: 90000,
        deadlineIso: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString(),
        cycleLabel: 'Joined via One-Time Code',
        joinCode: `${clean.slice(0, 3)} ${clean.slice(3)}`,
        joinCodeExpiresAt: Date.now() + 15 * 60 * 1000,
        defaultInsuranceEnabled: false,
        lockedWithdrawal: true,
        members: [
          { id: `jm-1-${Date.now()}`, name: 'Engr. Musa Bello', phone: '+234 803 102 4401', status: 'paid', amount: 15000, paidAt: 'Today, 08:30 AM', bankSource: 'Zenith Bank', refTag: 'SOL12', trustScore: 98, verifiedLevel: 'BVN+NIN' },
          { id: `jm-2-${Date.now()}`, name: 'You (Verified Member)', phone: '+234 809 441 2901', status: 'due_today', amount: 15000, trustScore: 99, verifiedLevel: 'BVN+NIN' },
          { id: `jm-3-${Date.now()}`, name: 'Chidinma Okafor', phone: '+234 806 883 1902', status: 'paid', amount: 15000, paidAt: 'Yesterday', bankSource: 'GTBank', refTag: 'SOL09', trustScore: 96, verifiedLevel: 'BVN+NIN' },
        ],
        auditLog: [
          {
            id: `al-j-${Date.now()}`,
            timestamp: 'Just now',
            message: `You joined via 6-digit code ${clean.slice(0, 3)} ${clean.slice(3)} (BVN/NIN verified)`,
            type: 'member',
          },
        ],
      };
      setState((prev) => ({
        ...prev,
        vaults: [joinedVault, ...prev.vaults],
        activeVaultId: joinedId,
      }));
      pushToast(`Joined ${joinedVault.name}`, 'Verified via 6-digit code — no links needed', 'success');
      return { ok: true, message: `Joined ${joinedVault.name}` };
    },
    [state.vaults, pushToast]
  );

  const addMemberToVault = useCallback(
    (vaultId: string, name: string, phone: string) => {
      setState((prev) => ({
        ...prev,
        vaults: prev.vaults.map((v) => {
          if (v.id !== vaultId) return v;
          const nextSlot = v.members.length + 1;
          return {
            ...v,
            targetAmount: v.targetAmount + v.contributionAmount,
            members: [
              ...v.members,
              {
                id: `m-${Date.now()}`,
                name: name.trim(),
                phone: phone.trim(),
                status: 'due_today',
                amount: v.contributionAmount,
                rotationSlot: v.mode === 'ajo' ? nextSlot : undefined,
                trustScore: 92,
                verifiedLevel: 'BVN+NIN',
                payoutState: v.mode === 'ajo' ? 'scheduled' : undefined,
              },
            ],
            auditLog: [
              {
                id: `al-add-${Date.now()}`,
                timestamp: 'Just now',
                message: `Added ${name.trim()} (${phone.trim()}) via Contact Add — NIN verified`,
                type: 'member',
              },
              ...v.auditLog,
            ],
          };
        }),
      }));
      pushToast(`${name.trim()} Added to Vault`, 'SMS + USSD payment tag dispatched', 'success');
    },
    [pushToast]
  );

  const toggleDefaultInsurance = useCallback(
    (vaultId: string) => {
      const currentVault = state.vaults.find((v) => v.id === vaultId);
      if (!currentVault) return;
      const next = !currentVault.defaultInsuranceEnabled;
      setState((prev) => ({
        ...prev,
        vaults: prev.vaults.map((v) =>
          v.id !== vaultId
            ? v
            : {
                ...v,
                defaultInsuranceEnabled: next,
                auditLog: [
                  {
                    id: `al-ins-${Date.now()}`,
                    timestamp: 'Just now',
                    message: next
                      ? 'Circle Default Insurance activated (100% payout guarantee)'
                      : 'Circle Default Insurance turned off by admin',
                    type: 'insurance',
                  },
                  ...v.auditLog,
                ],
              }
        ),
      }));
      pushToast(
        next ? 'Default Insurance Enabled (+1.5%)' : 'Default Insurance Disabled',
        next ? 'Missed turns auto-covered by TRANSFER Shield Pool' : 'Members bear standard circle default risk',
        next ? 'success' : 'warning'
      );
    },
    [state.vaults, pushToast]
  );

  const simulateExternalTransfer = useCallback(
    (payload: { vaultId: string; memberId: string; bank: string; virtualAccount: string; refTag: string }) => {
      let matchedName = '';
      let matchedAmount = 0;

      setState((prev) => {
        const updatedVaults = prev.vaults.map((v) => {
          if (v.id !== payload.vaultId) return v;
          const targetMember = v.members.find((m) => m.id === payload.memberId);
          if (!targetMember || targetMember.status === 'paid') return v;
          matchedName = targetMember.name;
          matchedAmount = targetMember.amount;

          return {
            ...v,
            collectedAmount: v.collectedAmount + targetMember.amount,
            members: v.members.map((m) =>
              m.id === payload.memberId
                ? {
                    ...m,
                    status: 'paid' as const,
                    paidAt: 'Just now',
                    bankSource: payload.bank,
                    refTag: payload.refTag,
                  }
                : m
            ),
            auditLog: [
              {
                id: `al-match-${Date.now()}`,
                timestamp: 'Just now',
                message: `${payload.bank} NIP (${payload.virtualAccount}) • Ref ${payload.refTag} received from ${targetMember.name}`,
                bank: payload.bank,
                refTag: payload.refTag,
                amount: targetMember.amount,
                type: 'match' as const,
              },
              ...v.auditLog,
            ],
          };
        });

        if (!matchedName) return prev;

        return {
          ...prev,
          vaults: updatedVaults,
          activities: [
            {
              id: `act-v-${Date.now()}`,
              title: `Vault Payment Received: ${matchedName}`,
              subtitle: `${payload.bank} NIP • Ref ${payload.refTag}`,
              amount: matchedAmount,
              direction: 'credit',
              timestamp: 'Just now',
              category: 'vault',
            },
            ...prev.activities,
          ],
        };
      });

      if (matchedName) {
        pushToast(
          `Payment Received: ${matchedName} → PAID`,
          `${payload.bank} ${formatNaira(matchedAmount)} via Ref ${payload.refTag} logged to Glass Box`,
          'success'
        );
      }
    },
    [pushToast]
  );

  const sendShieldRequest = useCallback(
    (payload: {
      vendorName: string;
      vendorPhone: string;
      vendorAccount: string;
      vendorTrustScore: number;
      vendorRating: number;
      vendorReviewsCount: number;
      buyerName: string;
      buyerPhone: string;
      buyerAccount: string;
      itemName: string;
      amount: number;
      expectedDeliveryDate: string;
    }) => {
      const newOrder: EscrowOrder = {
        id: `esc-${Date.now()}`,
        vendorName: payload.vendorName.trim(),
        vendorPhone: payload.vendorPhone.trim(),
        vendorAccount: payload.vendorAccount.trim(),
        vendorTrustScore: payload.vendorTrustScore,
        vendorRating: payload.vendorRating,
        vendorReviewsCount: payload.vendorReviewsCount,
        buyerName: payload.buyerName.trim() || 'You (TRANSFER Tier 3)',
        buyerPhone: payload.buyerPhone.trim(),
        buyerAccount: payload.buyerAccount.trim(),
        itemName: payload.itemName.trim(),
        amount: payload.amount,
        expectedDeliveryDate: payload.expectedDeliveryDate.trim() || 'In 2 days',
        status: 'request_sent',
        paymentExpiresAt: '23h 59m left',
        inspectionDaysTotal: 7,
        inspectionExtended: false,
        evidence: [],
        createdAt: 'Just now',
        updatedAt: 'Just now',
      };

      setState((prev) => ({
        ...prev,
        escrows: [newOrder, ...prev.escrows],
        activities: [
          {
            id: `act-req-${Date.now()}`,
            title: `Shield Request — ${newOrder.vendorName}`,
            subtitle: `${newOrder.itemName} • Pay within 24h`,
            amount: payload.amount,
            direction: 'locked',
            timestamp: 'Just now',
            category: 'escrow',
          },
          ...prev.activities,
        ],
      }));

      pushToast(
        'Shield Pay Request Sent',
        `${formatNaira(payload.amount)} request active — buyer has 24 hours to pay`,
        'info'
      );
    },
    [pushToast]
  );

  const payShieldRequest = useCallback(
    (escrowId: string) => {
      const order = state.escrows.find((e) => e.id === escrowId);
      if (!order || order.status !== 'request_sent') return false;
      if (order.amount > state.balance) {
        pushToast('Insufficient Balance', 'Top up your TRANSFER wallet to fund this Shield Pay request', 'danger');
        return false;
      }

      const shieldRef = `SHD-${String(Date.now()).slice(-7)}`;
      const nextBalance = state.balance - order.amount;

      setState((prev) => ({
        ...prev,
        balance: prev.balance - order.amount,
        escrows: prev.escrows.map((e) =>
          e.id === escrowId
            ? {
                ...e,
                status: 'held_in_escrow',
                paymentExpiresAt: undefined,
                updatedAt: 'Just now',
              }
            : e
        ),
        activities: [
          {
            id: `act-hold-${Date.now()}`,
            title: `Shield Pay Held — ${order.vendorName}`,
            subtitle: `${order.itemName} • Held safely in TRANSFER Escrow`,
            amount: order.amount,
            direction: 'locked',
            timestamp: 'Just now',
            category: 'escrow',
          },
          ...prev.activities,
        ],
      }));

      setActiveReceipt({
        reference: shieldRef,
        status: 'Payment Successful',
        amount: order.amount,
        fee: 0,
        senderName: currentUser?.fullName || 'TRANSFER User',
        senderAccount: currentUser?.accountNumber || '—',
        recipientName: order.vendorName,
        recipientBank: 'TRANSFER Shield Escrow',
        recipientAccount: order.vendorAccount || 'Escrow Vault',
        narration: `Shield Escrow: ${order.itemName}`,
        paymentChannel: 'TRANSFER Shield Pay Escrow',
        timestamp: formatReceiptTimestamp(),
        newBalance: nextBalance,
        brand: state.brand,
      });

      pushToast(
        'Payment Successful — Held in Escrow',
        `${formatNaira(order.amount)} locked safely for ${order.vendorName}`,
        'success'
      );
      return true;
    },
    [state.balance, state.escrows, state.brand, currentUser, pushToast]
  );

  const declineShieldRequest = useCallback(
    (escrowId: string) => {
      setState((prev) => ({
        ...prev,
        escrows: prev.escrows.filter((e) => e.id !== escrowId),
      }));
      pushToast('Shield Request Declined', 'No money was deducted from your TRANSFER balance', 'info');
    },
    [pushToast]
  );

  const submitDeliveryProof = useCallback(
    (escrowId: string, payload: { method: string; trackingRef: string; note: string }) => {
      setState((prev) => ({
        ...prev,
        escrows: prev.escrows.map((e) =>
          e.id === escrowId
            ? {
                ...e,
                status: 'inspection_window',
                deliveryProof: {
                  method: payload.method.trim() || 'Waybill + Delivery Photo',
                  trackingRef: payload.trackingRef.trim() || `TRK-${Math.floor(100000 + Math.random() * 899999)}`,
                  note: payload.note.trim() || 'Delivered as agreed. Proof uploaded in-app.',
                  submittedAt: 'Just now',
                },
                inspectionDaysTotal: 7,
                inspectionExtended: false,
                inspectionEndsLabel: '6d 23h left to inspect',
                updatedAt: 'Just now',
              }
            : e
        ),
      }));

      pushToast(
        'Delivery Proof Uploaded',
        '7-Day Buyer Inspection Window started — funds stay held until buyer confirms',
        'info'
      );
    },
    [pushToast]
  );

  const extendInspectionWindow = useCallback(
    (escrowId: string) => {
      const order = state.escrows.find((e) => e.id === escrowId);
      if (!order || order.inspectionExtended) return;

      setState((prev) => ({
        ...prev,
        escrows: prev.escrows.map((e) =>
          e.id === escrowId
            ? {
                ...e,
                inspectionDaysTotal: 14,
                inspectionExtended: true,
                inspectionEndsLabel: '13d 23h left (Extended once)',
                updatedAt: 'Just now',
              }
            : e
        ),
      }));

      pushToast(
        'Inspection Extended (+7 Days)',
        'You now have 14 total days to inspect before funds can be released',
        'success'
      );
    },
    [state.escrows, pushToast]
  );

  const confirmAndReleaseShield = useCallback(
    (escrowId: string) => {
      const order = state.escrows.find((e) => e.id === escrowId);
      if (!order) return;
      const newReceiptCode = generateReceiptCode();

      setState((prev) => ({
        ...prev,
        escrows: prev.escrows.map((e) =>
          e.id === escrowId
            ? {
                ...e,
                status: 'released',
                postConfirmDaysLeft: 15,
                updatedAt: 'Just now',
              }
            : e
        ),
        receipts: [
          {
            id: `rec-${Date.now()}`,
            warrantyCode: newReceiptCode,
            itemName: order.itemName,
            merchant: order.vendorName,
            location: `TRANSFER Shield Verified (${order.vendorAccount})`,
            amount: order.amount,
            purchasedDate: 'Today',
            warrantyExpires: '15-Day Dispute + Digital Warranty',
            warrantyMonths: 12,
            paymentMethod: 'TRANSFER Shield Pay (₦0 Fee)',
            ussdVerified: true,
          },
          ...prev.receipts,
        ],
        activities: [
          {
            id: `act-rel-${Date.now()}`,
            title: `Shield Released → ${order.vendorName}`,
            subtitle: `₦0 release fee • 15-day post-confirm protection active`,
            amount: order.amount,
            direction: 'debit',
            timestamp: 'Just now',
            category: 'escrow',
          },
          ...prev.activities,
        ],
      }));

      pushToast(
        `Released ${formatNaira(order.amount)} (₦0 Fee)`,
        `Vendor credited to TRANSFER wallet. 15-day post-confirm dispute protection active.`,
        'success'
      );
    },
    [state.escrows, pushToast]
  );

  const openShieldDispute = useCallback(
    (escrowId: string, reason: string) => {
      const order = state.escrows.find((e) => e.id === escrowId);
      if (!order) return;
      const fromPostConfirm = order.status === 'released';

      setState((prev) => ({
        ...prev,
        escrows: prev.escrows.map((e) =>
          e.id === escrowId
            ? {
                ...e,
                status: 'disputed',
                disputeReason: reason.trim() || 'Item defective or did not match agreed terms',
                disputeOpenedAt: 'Just now',
                disputeHoursLeft: 48,
                disputeFromPostConfirm: fromPostConfirm,
                updatedAt: 'Just now',
              }
            : e
        ),
      }));

      pushToast(
        fromPostConfirm ? 'Post-Confirmation Dispute Opened' : 'Shield Dispute Opened',
        '48-Hour Evidence Review started — both buyer and vendor can upload proof',
        'warning'
      );
    },
    [state.escrows, pushToast]
  );

  const uploadDisputeEvidence = useCallback(
    (
      escrowId: string,
      payload: { party: 'buyer' | 'vendor'; evidenceType: EscrowEvidence['evidenceType']; note: string }
    ) => {
      if (!payload.note.trim()) return;
      const newEvidence: EscrowEvidence = {
        id: `ev-${Date.now()}`,
        party: payload.party,
        evidenceType: payload.evidenceType,
        note: payload.note.trim(),
        uploadedAt: 'Just now',
      };

      setState((prev) => ({
        ...prev,
        escrows: prev.escrows.map((e) =>
          e.id === escrowId
            ? {
                ...e,
                evidence: [newEvidence, ...e.evidence],
                updatedAt: 'Just now',
              }
            : e
        ),
      }));

      pushToast(
        `${payload.party === 'buyer' ? 'Buyer' : 'Vendor'} Evidence Uploaded`,
        `${payload.evidenceType} added to the 48-hour TRANSFER case review`,
        'info'
      );
    },
    [pushToast]
  );

  const resolveShieldDispute = useCallback(
    (escrowId: string, outcome: 'refund_buyer' | 'release_vendor') => {
      const order = state.escrows.find((e) => e.id === escrowId);
      if (!order) return;

      setState((prev) => ({
        ...prev,
        balance: outcome === 'refund_buyer' ? prev.balance + order.amount : prev.balance,
        escrows: prev.escrows.map((e) =>
          e.id === escrowId
            ? {
                ...e,
                status: outcome === 'refund_buyer' ? 'refunded' : 'released',
                postConfirmDaysLeft: outcome === 'release_vendor' ? 0 : undefined,
                updatedAt: 'Just now',
              }
            : e
        ),
        activities: [
          {
            id: `act-res-${Date.now()}`,
            title:
              outcome === 'refund_buyer'
                ? `Shield Dispute Refund — ${order.vendorName}`
                : `Shield Dispute Released — ${order.vendorName}`,
            subtitle: 'TRANSFER 48h Evidence Review decision',
            amount: order.amount,
            direction: outcome === 'refund_buyer' ? 'credit' : 'debit',
            timestamp: 'Just now',
            category: 'escrow',
          },
          ...prev.activities,
        ],
      }));

      pushToast(
        outcome === 'refund_buyer' ? 'Dispute Resolved: Buyer Refunded' : 'Dispute Resolved: Vendor Paid',
        outcome === 'refund_buyer'
          ? `${formatNaira(order.amount)} returned to your TRANSFER balance`
          : `${formatNaira(order.amount)} released to vendor wallet`,
        outcome === 'refund_buyer' ? 'success' : 'info'
      );
    },
    [state.escrows, pushToast]
  );

  const toggleFamilyAutoDrip = useCallback(
    (walletId: string) => {
      const wallet = state.familyWallets.find((w) => w.id === walletId);
      if (!wallet) return;
      const next = !wallet.autoDripEnabled;
      setState((prev) => ({
        ...prev,
        familyWallets: prev.familyWallets.map((w) =>
          w.id === walletId ? { ...w, autoDripEnabled: next } : w
        ),
      }));
      pushToast(
        `${wallet.name}: Auto-Drip ${next ? 'Active' : 'Paused'}`,
        next ? `${formatNaira(wallet.dripAmount)} every ${wallet.dripDay} at ${wallet.dripTime}` : 'Scheduled transfers paused',
        next ? 'success' : 'warning'
      );
    },
    [state.familyWallets, pushToast]
  );

  const updateFamilyDripRule = useCallback(
    (
      walletId: string,
      dripAmount: number,
      dripFrequency: DripFrequency,
      dripDay: string,
      dripTime: string
    ) => {
      const nextLabelMap: Record<DripFrequency, string> = {
        daily: `Tomorrow, ${dripTime}`,
        weekly: `Next ${dripDay}, ${dripTime}`,
        monthly: `1st of next month, ${dripTime}`,
        yearly: `Next Jan 1st, ${dripTime}`,
      };
      setState((prev) => ({
        ...prev,
        familyWallets: prev.familyWallets.map((w) =>
          w.id === walletId
            ? {
                ...w,
                dripAmount,
                dripFrequency,
                dripDay: dripFrequency === 'weekly' ? dripDay : dripFrequency === 'daily' ? 'Every Day' : dripFrequency === 'monthly' ? '1st of Month' : 'Jan 1st',
                dripTime,
                nextDispenseLabel: nextLabelMap[dripFrequency],
                autoDripEnabled: true,
              }
            : w
        ),
      }));
      pushToast(
        'Auto-Dispense Schedule Updated',
        `${formatNaira(dripAmount)} dispensed ${dripFrequency} at ${dripTime}`,
        'success'
      );
    },
    [pushToast]
  );

  const toggleFamilyCategory = useCallback(
    (walletId: string, category: keyof FamilyWallet['categories']) => {
      const labels: Record<keyof FamilyWallet['categories'], string> = {
        food: 'Food & Groceries',
        airtimeData: 'Airtime / Data',
        electricity: 'Electricity Bills',
      };
      const wallet = state.familyWallets.find((w) => w.id === walletId);
      if (!wallet) return;
      const next = !wallet.categories[category];
      setState((prev) => ({
        ...prev,
        familyWallets: prev.familyWallets.map((w) =>
          w.id === walletId ? { ...w, categories: { ...w.categories, [category]: next } } : w
        ),
      }));
      pushToast(
        `${wallet.name}: ${labels[category]} ${next ? 'Allowed' : 'Locked'}`,
        next ? 'Wallet can spend at verified merchants in this category' : 'Category spend restricted',
        'info'
      );
    },
    [state.familyWallets, pushToast]
  );

  const toggleFamilyBlock = useCallback(
    (walletId: string, block: keyof FamilyWallet['blocks']) => {
      const labels: Record<keyof FamilyWallet['blocks'], string> = {
        betting: 'Betting & Gambling Block',
        lateNight: 'Late-Night Transfers (11PM–5AM) Block',
      };
      const wallet = state.familyWallets.find((w) => w.id === walletId);
      if (!wallet) return;
      const next = !wallet.blocks[block];
      setState((prev) => ({
        ...prev,
        familyWallets: prev.familyWallets.map((w) =>
          w.id === walletId ? { ...w, blocks: { ...w.blocks, [block]: next } } : w
        ),
      }));
      pushToast(
        `${wallet.name}: ${labels[block]} ${next ? 'ON' : 'OFF'}`,
        next ? 'Merchant MCC & time-window firewall active' : 'Guardrail temporarily lifted',
        next ? 'success' : 'warning'
      );
    },
    [state.familyWallets, pushToast]
  );

  const topUpFamilyWallet = useCallback(
    (walletId: string, amount: number, note?: string) => {
      if (amount <= 0 || amount > state.balance) {
        pushToast('Vault Funding Failed', 'Insufficient main wallet balance', 'danger');
        return false;
      }
      const wallet = state.familyWallets.find((w) => w.id === walletId);
      if (!wallet) return false;

      const lockRef = `LCK-${Math.floor(10000 + Math.random() * 89999)}`;
      setState((prev) => ({
        ...prev,
        balance: prev.balance - amount,
        familyWallets: prev.familyWallets.map((w) =>
          w.id === walletId
            ? {
                ...w,
                balance: w.balance + amount,
                totalFunded: w.totalFunded + amount,
                dispenseLog: [
                  {
                    id: `dp-lck-${Date.now()}`,
                    type: 'lock',
                    amount,
                    bank: 'TRANSFER Main Wallet',
                    accountNumber: '8094412901',
                    timestamp: 'Just now',
                    ref: lockRef,
                  },
                  ...w.dispenseLog,
                ],
              }
            : w
        ),
        activities: [
          {
            id: `act-fam-${Date.now()}`,
            title: `Locked in Vault → ${wallet.name}`,
            subtitle: note?.trim()
              ? `${note.trim()} • Non-withdrawable`
              : `One-way lock for ${wallet.beneficiaryBank} ${wallet.beneficiaryAccountNumber}`,
            amount,
            direction: 'locked',
            timestamp: 'Just now',
            category: 'family',
          },
          ...prev.activities,
        ],
      }));
      pushToast(
        `Locked +${formatNaira(amount)} in ${wallet.name}`,
        `Non-withdrawable back • Dispenses ${wallet.dripFrequency} to ${wallet.beneficiaryBank}`,
        'success'
      );
      return true;
    },
    [state.balance, state.familyWallets, pushToast]
  );

  const triggerFamilyDripNow = useCallback(
    async (walletId: string) => {
      const wallet = state.familyWallets.find((w) => w.id === walletId);
      if (!wallet) return false;
      if (wallet.balance <= 0) {
        pushToast('Auto-Drip Vault Empty', 'Lock more funds into this vault to resume automatic payouts', 'warning');
        return false;
      }
      if (!authToken) return false;

      const dispensePreview = Math.min(wallet.dripAmount, wallet.balance);
      const pinOk = await requestPinVerification({
        title: `Auto-Drip: ${wallet.name}`,
        subtitle: `${wallet.beneficiaryAccountName} • ${wallet.beneficiaryBank}`,
        amount: dispensePreview,
      });
      if (!pinOk) return false;

      try {
        // Ensure latest vault state is saved before atomic dispense
        await apiSaveState(authToken, state, clientIdRef.current);
        const res = await apiDispenseTransfer(authToken, {
          source: 'auto_drip',
          autoDripVaultId: walletId,
          clientId: clientIdRef.current,
        });

        skipNextRemoteSaveRef.current = true;
        lastRemoteUpdatedAtRef.current = res.savedAt;
        setState(res.senderState);
        setLastSyncedAt(res.savedAt);

        setActiveReceipt({
          reference: res.ref,
          status: 'Payment Successful',
          amount: res.amount,
          fee: 0,
          senderName: `${wallet.name} (Auto-Drip Vault)`,
          senderAccount: currentUser?.accountNumber || '—',
          recipientName: res.recipientName,
          recipientBank: res.recipientBank,
          recipientAccount: res.recipientAccountNumber,
          narration: `Auto-Drip Payout (${wallet.dripFrequency})`,
          paymentChannel: 'TRANSFER Auto-Drip Vault',
          timestamp: formatReceiptTimestamp(res.savedAt),
          brand: state.brand,
        });

        pushToast(
          'Payment Successful — Auto-Drip Dispensed',
          `${formatNaira(res.amount, true)} → ${res.recipientName} • Ref ${res.ref}`,
          'success'
        );
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Auto-dispense failed';
        pushToast('Auto-Dispense Failed', msg, 'danger');
        return false;
      }
    },
    [authToken, state, currentUser, requestPinVerification, pushToast]
  );

  const createFamilyWallet = useCallback(
    (payload: {
      name: string;
      relation: string;
      beneficiaryBank: string;
      beneficiaryAccountNumber: string;
      beneficiaryAccountName: string;
      initialFunding: number;
      dripFrequency: DripFrequency;
      dripAmount: number;
      dripDay: string;
      dripTime: string;
      categories: FamilyWallet['categories'];
      blocks: FamilyWallet['blocks'];
    }) => {
      const cleanName = payload.name.trim();
      if (!cleanName || payload.dripAmount <= 0 || payload.initialFunding <= 0) return null;
      if (payload.initialFunding > state.balance) {
        pushToast('Insufficient Balance', 'Amount to lock exceeds your main wallet balance', 'danger');
        return null;
      }

      const words = cleanName.split(/\s+/).filter(Boolean);
      const initials =
        words.length >= 2
          ? `${words[0][0]}${words[1][0]}`.toUpperCase()
          : cleanName.slice(0, 2).toUpperCase();

      const nextLabelMap: Record<DripFrequency, string> = {
        daily: `Tomorrow, ${payload.dripTime}`,
        weekly: `Next ${payload.dripDay}, ${payload.dripTime}`,
        monthly: `1st of next month, ${payload.dripTime}`,
        yearly: `Next Jan 1st, ${payload.dripTime}`,
      };

      const newId = `fam-${Date.now()}`;
      const newWallet: FamilyWallet = {
        id: newId,
        name: cleanName,
        relation: payload.relation.trim() || `${payload.beneficiaryBank} Beneficiary`,
        avatarInitials: initials,
        beneficiaryBank: payload.beneficiaryBank,
        beneficiaryAccountNumber: payload.beneficiaryAccountNumber,
        beneficiaryAccountName: payload.beneficiaryAccountName,
        balance: payload.initialFunding,
        totalFunded: payload.initialFunding,
        totalDispensed: 0,
        nonWithdrawable: true,
        autoDripEnabled: true,
        dripFrequency: payload.dripFrequency,
        dripAmount: payload.dripAmount,
        dripDay:
          payload.dripFrequency === 'weekly'
            ? payload.dripDay
            : payload.dripFrequency === 'daily'
            ? 'Every Day'
            : payload.dripFrequency === 'monthly'
            ? '1st of Month'
            : 'Jan 1st',
        dripTime: payload.dripTime,
        nextDispenseLabel: nextLabelMap[payload.dripFrequency],
        lastDripAt: 'Not yet dispensed',
        dispenseLog: [
          {
            id: `dp-init-${Date.now()}`,
            type: 'lock',
            amount: payload.initialFunding,
            bank: 'TRANSFER Main Wallet',
            accountNumber: '8094412901',
            timestamp: 'Just now',
            ref: `LCK-${Math.floor(10000 + Math.random() * 89999)}`,
          },
        ],
        categories: payload.categories,
        blocks: payload.blocks,
      };

      setState((prev) => ({
        ...prev,
        balance: prev.balance - payload.initialFunding,
        familyWallets: [...prev.familyWallets, newWallet],
        activities: [
          {
            id: `act-newfam-${Date.now()}`,
            title: `Locked Auto-Drip Vault: ${cleanName}`,
            subtitle: `${formatNaira(payload.dripAmount)} ${payload.dripFrequency} → ${payload.beneficiaryBank} ${payload.beneficiaryAccountNumber}`,
            amount: payload.initialFunding,
            direction: 'locked',
            timestamp: 'Just now',
            category: 'family',
          },
          ...prev.activities,
        ],
      }));

      pushToast(
        `${formatNaira(payload.initialFunding)} Locked in ${cleanName}`,
        `Non-withdrawable • Auto-dispenses ${formatNaira(payload.dripAmount)} ${payload.dripFrequency}`,
        'success'
      );
      return newId;
    },
    [state.balance, pushToast]
  );

  const toggleSoundbox = useCallback(() => {
    const next = !state.soundboxEnabled;
    setState((prev) => ({ ...prev, soundboxEnabled: next }));
    pushToast(
      next ? 'Soundbox Voice Alerts ON' : 'Soundbox Voice Alerts Muted',
      next ? 'Incoming SoftPOS taps will announce aloud' : 'Visual Soundbox banner still displays',
      next ? 'success' : 'info'
    );
  }, [state.soundboxEnabled, pushToast]);

  const setSoundboxLang = useCallback(
    (lang: SoundboxLang) => {
      const langNames: Record<SoundboxLang, string> = {
        en: 'English',
        pidgin: 'Nigerian Pidgin',
        yo: 'Yorùbá',
        ha: 'Hausa',
        ig: 'Igbo',
      };
      setState((prev) => ({ ...prev, soundboxLang: lang }));
      pushToast(`Soundbox Language: ${langNames[lang]}`, 'Voice alert script switched', 'info');
    },
    [pushToast]
  );

  const completeSoftPosPayment = useCallback(
    (payload: { amount: number; itemLabel: string; pinUsed: boolean }) => {
      const receiptCode = generateReceiptCode();
      const spokenText = speakSoundbox(payload.amount);

      setState((prev) => ({
        ...prev,
        balance: prev.balance + payload.amount,
        merchantDailyTotal: prev.merchantDailyTotal + payload.amount,
        merchantTxCount: prev.merchantTxCount + 1,
        receipts: [
          {
            id: `rec-pos-${Date.now()}`,
            warrantyCode: receiptCode,
            itemName: payload.itemLabel.trim() || 'In-Store SoftPOS Sale',
            merchant: `${prev.brand} Merchant Store`,
            location: 'Lagos • SoftPOS Terminal',
            amount: payload.amount,
            purchasedDate: 'Today',
            warrantyExpires: '12 Months Digital Warranty',
            warrantyMonths: 12,
            paymentMethod: payload.pinUsed ? 'SoftPOS NFC + CBN PIN' : 'SoftPOS NFC Tap (No PIN)',
            ussdVerified: true,
          },
          ...prev.receipts,
        ],
        activities: [
          {
            id: `act-pos-${Date.now()}`,
            title: `SoftPOS Tap Received`,
            subtitle: `${payload.itemLabel || 'Customer Tap'} • Receipt ${receiptCode}`,
            amount: payload.amount,
            direction: 'credit',
            timestamp: 'Just now',
            category: 'softpos',
          },
          ...prev.activities,
        ],
      }));

      setActiveReceipt({
        reference: receiptCode,
        status: 'Payment Successful',
        amount: payload.amount,
        fee: 0,
        senderName: 'Contactless NFC Card / Wallet',
        senderAccount: payload.pinUsed ? 'CBN PIN Verified' : 'Contactless Tap',
        recipientName: currentUser?.fullName || `${state.brand} Merchant`,
        recipientBank: `${state.brand} SoftPOS`,
        recipientAccount: currentUser?.accountNumber || 'Merchant Terminal',
        narration: payload.itemLabel.trim() || 'In-Store SoftPOS Sale',
        paymentChannel: payload.pinUsed ? 'SoftPOS NFC + CBN PIN' : 'SoftPOS NFC Tap',
        timestamp: formatReceiptTimestamp(),
        newBalance: state.balance + payload.amount,
        brand: state.brand,
      });

      pushToast(
        `Payment Successful — ${formatNaira(payload.amount)}`,
        `Receipt ${receiptCode} generated in PDF & Image`,
        'success'
      );

      return { receiptCode, spokenText };
    },
    [speakSoundbox, state.brand, state.balance, currentUser, pushToast]
  );

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_STATE);
    pushToast('Demo State Reset', 'All balances, vaults, escrows & receipts restored', 'info');
  }, [pushToast]);

  return (
    <AppContext.Provider
      value={{
        state,
        toasts,
        authStage,
        currentUser,
        lastSignedUpIdentifier,
        isRealtimeConnected,
        lastSyncedAt,
        hasTransactionPin,
        pinPrompt,
        setupTransactionPin,
        requestPinVerification,
        submitPinVerification,
        cancelPinVerification,
        activeReceipt,
        openPaymentReceipt,
        clearPaymentReceipt,
        setAuthStage,
        signupUser,
        loginUser,
        completeFaceVerification,
        logoutUser,
        pushToast,
        dismissToast,
        toggleBrand,
        toggleHideBalance,
        toggleRoundUp,
        boostRoundUp,
        sendTransfer,
        lookupTransferAccount,
        setActiveVaultId,
        createVault,
        updateVaultAjoPlan,
        regenerateJoinCode,
        joinVaultWithCode,
        addMemberToVault,
        toggleDefaultInsurance,
        simulateExternalTransfer,
        sendShieldRequest,
        payShieldRequest,
        declineShieldRequest,
        submitDeliveryProof,
        extendInspectionWindow,
        confirmAndReleaseShield,
        openShieldDispute,
        uploadDisputeEvidence,
        resolveShieldDispute,
        toggleFamilyAutoDrip,
        updateFamilyDripRule,
        toggleFamilyCategory,
        toggleFamilyBlock,
        topUpFamilyWallet,
        triggerFamilyDripNow,
        createFamilyWallet,
        toggleSoundbox,
        setSoundboxLang,
        speakSoundbox,
        completeSoftPosPayment,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
