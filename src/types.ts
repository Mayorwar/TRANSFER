export type BrandName = 'TRANSFER';

export type AuthStage = 'checking' | 'login' | 'signup' | 'face_verify' | 'authenticated';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  bvn: string;
  accountNumber: string;
  createdAt: string;
}

export type TabId = 'home' | 'vaults' | 'shield' | 'family' | 'pay';

export type VaultMode = 'ajo' | 'target';

export type AjoFrequency = 'weekly' | 'monthly';

export type MemberStatus = 'paid' | 'due_today' | 'overdue';

export interface VaultMember {
  id: string;
  name: string;
  phone: string;
  status: MemberStatus;
  amount: number;
  paidAt?: string;
  bankSource?: string;
  refTag?: string;
  rotationSlot?: number;
  trustScore: number; // 0 - 100
  verifiedLevel: 'BVN+NIN' | 'NIN';
  payoutState?: 'paid_out' | 'next_up' | 'scheduled';
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  message: string;
  bank?: string;
  refTag?: string;
  amount?: number;
  type: 'match' | 'lock' | 'member' | 'insurance';
}

export interface Vault {
  id: string;
  name: string;
  mode: VaultMode;
  ajoFrequency?: AjoFrequency;
  ajoPayoutDay?: string;
  contributionAmount: number;
  targetAmount: number;
  collectedAmount: number;
  deadlineIso: string;
  cycleLabel: string;
  joinCode: string;
  joinCodeExpiresAt: number;
  defaultInsuranceEnabled: boolean;
  lockedWithdrawal: boolean;
  members: VaultMember[];
  auditLog: AuditLogEntry[];
}

export type EscrowStatus =
  | 'request_sent'       // Vendor sent Shield Pay request — buyer has 24h to pay
  | 'held_in_escrow'     // Buyer paid — TRANSFER holds funds safely
  | 'inspection_window'  // Vendor submitted proof of delivery — 7-day inspection (+1x 7d ext)
  | 'released'           // Buyer confirmed — released to vendor (₦0 fee), 15-day post-confirm dispute window
  | 'disputed'           // Dispute lodged — 48h evidence review for both sides
  | 'refunded';          // Resolved in buyer's favor

export interface EscrowEvidence {
  id: string;
  party: 'buyer' | 'vendor';
  evidenceType: 'Photo' | 'Chat Screenshot' | 'Receipt' | 'Delivery Log';
  note: string;
  uploadedAt: string;
}

export interface EscrowOrder {
  id: string;
  // Counterparties (both active TRANSFER accounts)
  vendorName: string;
  vendorPhone: string;
  vendorAccount: string;
  vendorTrustScore: number;
  vendorRating: number;
  vendorReviewsCount: number;
  buyerName: string;
  buyerPhone: string;
  buyerAccount: string;
  // Deal & Terms
  itemName: string;
  amount: number;
  expectedDeliveryDate: string;
  status: EscrowStatus;
  // 24h payment window
  paymentExpiresAt?: string;
  // Proof of delivery
  deliveryProof?: {
    method: string;
    trackingRef: string;
    note: string;
    submittedAt: string;
  };
  // 7-day inspection window (extendable once by +7 days)
  inspectionDaysTotal: number;
  inspectionExtended: boolean;
  inspectionEndsLabel?: string;
  // 15-day post-confirmation dispute window
  postConfirmDaysLeft?: number;
  // 48-hour evidence review
  disputeReason?: string;
  disputeOpenedAt?: string;
  disputeHoursLeft?: number;
  disputeFromPostConfirm?: boolean;
  evidence: EscrowEvidence[];
  createdAt: string;
  updatedAt: string;
}

export type DripFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface DripPayoutLog {
  id: string;
  type?: 'dispense' | 'lock';
  amount: number;
  bank: string;
  accountNumber: string;
  timestamp: string;
  ref: string;
}

export interface FamilyWallet {
  id: string;
  name: string;
  relation: string;
  avatarInitials: string;
  // Beneficiary external or TRANSFER NUBAN destination
  beneficiaryBank: string;
  beneficiaryAccountNumber: string;
  beneficiaryAccountName: string;
  // Non-withdrawable locked vault accounting
  balance: number; // Remaining locked amount in vault
  totalFunded: number;
  totalDispensed: number;
  nonWithdrawable: true;
  autoDripEnabled: boolean;
  dripFrequency: DripFrequency;
  dripAmount: number;
  dripDay: string;
  dripTime: string;
  nextDispenseLabel: string;
  lastDripAt: string;
  dispenseLog: DripPayoutLog[];
  categories: {
    food: boolean;
    airtimeData: boolean;
    electricity: boolean;
  };
  blocks: {
    betting: boolean;
    lateNight: boolean;
  };
}

export type SoundboxLang = 'en' | 'pidgin' | 'yo' | 'ha' | 'ig';

export interface ReceiptItem {
  id: string;
  warrantyCode: string; // e.g. RCP-84920
  itemName: string;
  merchant: string;
  location: string;
  amount: number;
  purchasedDate: string;
  warrantyExpires: string;
  warrantyMonths: number;
  paymentMethod: string;
  ussdVerified: boolean;
}

export interface ActivityItem {
  id: string;
  title: string;
  subtitle: string;
  amount: number;
  direction: 'credit' | 'debit' | 'locked';
  timestamp: string;
  category: 'vault' | 'escrow' | 'family' | 'softpos' | 'transfer' | 'roundup';
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'info' | 'warning' | 'danger';
}

export interface AppState {
  brand: BrandName;
  balance: number;
  hideBalance: boolean;
  roundUpSaved: number;
  roundUpEnabled: boolean;
  transactionPinHash?: string;
  vaults: Vault[];
  activeVaultId: string;
  escrows: EscrowOrder[];
  familyWallets: FamilyWallet[];
  receipts: ReceiptItem[];
  activities: ActivityItem[];
  soundboxEnabled: boolean;
  soundboxLang: SoundboxLang;
  merchantDailyTotal: number;
  merchantTxCount: number;
}
