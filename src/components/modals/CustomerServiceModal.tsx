import React, { useState, useRef, useEffect } from 'react';
import {
  Headset,
  Send,
  X,
  ShieldCheck,
  KeyRound,
  ReceiptText,
  Clock,
  AlertCircle,
  CheckCircle2,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatNaira } from '../../utils/format';
import { ModalPortal } from '../ModalPortal';

interface Props {
  open: boolean;
  onClose: () => void;
}

interface SupportMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: string;
  ticketRef?: string;
}

const QUICK_TOPICS = [
  'Check my balance & account',
  'Missing or pending transfer',
  'How does 4-digit PIN work?',
  'Shield Escrow dispute help',
  'Auto-Drip withdrawal rule',
  'Download PDF/Image receipt',
  'Speak to a human agent',
];

function nowTime(): string {
  return new Date().toLocaleTimeString('en-NG', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export const CustomerServiceModal: React.FC<Props> = ({ open, onClose }) => {
  const { state, currentUser } = useApp();
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const firstName = currentUser?.fullName?.split(' ')[0] || 'there';
  const rawAcct = currentUser?.accountNumber || 'Guest';

  const [messages, setMessages] = useState<SupportMessage[]>(() => [
    {
      id: 'welcome-ai',
      sender: 'ai',
      text: currentUser
        ? `Hello ${firstName}, welcome to TRANSFER Automated Concierge. I have live visibility into your account (${rawAcct}) and can help immediately with transfers, 4-digit PIN security, Shield Escrow, Auto-Drip vaults, receipts, or dispute tickets. How can I assist you today?`
        : `Hello! Welcome to TRANSFER 24/7 Automated AI Concierge. I can help you with creating an account, logging in, face verification, 4-digit transaction PINs, Shield Escrow, or instant transfers. How can I assist you today?`,
      timestamp: nowTime(),
    },
  ]);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [open, messages, typing]);

  if (!open) return null;

  const buildAutomatedReply = (query: string): { text: string; ticketRef?: string } => {
    const q = query.toLowerCase();

    if (q.includes('balance') || q.includes('account') || q.includes('nuban')) {
      return {
        text: `Your TRANSFER Tier 3 account (${rawAcct}) currently has an available balance of ${formatNaira(
          state.balance,
          true
        )}. You have ${state.vaults.length} Group Vault(s), ${state.familyWallets.length} Auto-Drip Vault(s), and ${
          state.activities.length
        } recorded ledger transaction(s). Tap your account number on the Home card anytime to copy it for incoming transfers.`,
      };
    }

    if (q.includes('pin') || q.includes('4-digit') || q.includes('password') || q.includes('reset')) {
      return {
        text: `Your 4-digit Transaction PIN is encrypted and required to authorize every money transfer, Shield Escrow payment, Auto-Drip dispense, and vault lock. If you ever forget your PIN, you can request a biometric re-verification reset — let me know if you'd like me to open a priority PIN reset ticket for you.`,
      };
    }

    if (q.includes('transfer') || q.includes('missing') || q.includes('pending') || q.includes('failed') || q.includes('send')) {
      const latest = state.activities[0];
      const latestLine = latest
        ? ` Your latest ledger entry is "${latest.title}" for ${formatNaira(latest.amount, true)} (${latest.timestamp}).`
        : '';
      return {
        text: `Transfers between TRANSFER accounts settle instantaneously in real time with atomic kobo accuracy and ₦0 fee. External Nigerian bank transfers (NIP) settle within seconds.${latestLine} If a beneficiary hasn't received funds after 10 minutes, share the transaction reference (e.g. TRF-...) and I will log an automated trace immediately.`,
      };
    }

    if (q.includes('shield') || q.includes('escrow') || q.includes('dispute') || q.includes('refund') || q.includes('vendor')) {
      return {
        text: `TRANSFER Shield Pay protects both sides:\n• Buyer pays within 24 hours — funds stay held in escrow (not in vendor's spendable balance).\n• After vendor uploads delivery proof, you get a 7-day inspection window (extendable once by +7 days).\n• Even after confirming, you have a 15-day post-confirmation dispute window with a 48-hour evidence review for receipts, photos, and chat logs.`,
      };
    }

    if (q.includes('drip') || q.includes('withdraw') || q.includes('family') || q.includes('allowance')) {
      return {
        text: `Auto-Drip Vaults are one-way locked vaults by design — funds locked inside cannot be withdrawn back to your main balance. Instead, they dispense automatically on your chosen schedule (Daily, Weekly, Monthly, or Yearly) directly to the beneficiary's bank account, or immediately when you tap "Dispense Now" with your 4-digit PIN.`,
      };
    }

    if (q.includes('receipt') || q.includes('pdf') || q.includes('image') || q.includes('png')) {
      return {
        text: `Official TRANSFER receipts are generated automatically in both PDF (.pdf) and high-resolution Image (.png) formats right after every payment. You can also download PDF or Image receipts for any past transaction by tapping it inside Home → Recent Ledger.`,
      };
    }

    if (q.includes('ussd') || q.includes('955') || q.includes('offline') || q.includes('softpos') || q.includes('nfc')) {
      return {
        text: `Dial *955# on any phone (including button phones without internet) to check balance, send money, or retrieve your SoftPOS digital warranty receipts using your RCP-... warranty code. For SoftPOS contactless taps, CBN rules allow tap-without-PIN up to ₦15,000; amounts above ₦15,000 require PIN verification.`,
      };
    }

    if (q.includes('scam') || q.includes('fraud') || q.includes('verify') || q.includes('fake')) {
      return {
        text: `Tap "Verify" at the top of the app to open our Real-Time Scam Radar. Paste any suspicious phone number, link, or WhatsApp/Instagram payment request for an instant trust verdict. Remember: TRANSFER never publicly lists other users' accounts to protect your privacy.`,
      };
    }

    if (q.includes('human') || q.includes('agent') || q.includes('specialist') || q.includes('call') || q.includes('trf-')) {
      const ticketRef = `TRF-SUP-${String(Date.now()).slice(-6)}`;
      return {
        text: `I have logged a priority escalation ticket for our Lagos Resolution Desk. A specialist will review your account (${rawAcct}) and respond via your registered email (${
          currentUser?.email || 'on file'
        }) within 15 minutes. Keep your ticket reference below:`,
        ticketRef,
      };
    }

    return {
      text: `Thanks for reaching out, ${firstName}. I'm your automated TRANSFER support assistant. I can help instantly with:\n• Checking your balance & recent transfers\n• 4-Digit Transaction PIN security\n• Shield Pay Escrow & 48h Disputes\n• Auto-Drip Vault schedules\n• PDF & Image Receipts or *955# USSD\n\nTap any quick topic below, or type "Speak to a human agent" to create a priority support ticket.`,
    };
  };

  const sendMessage = (textOverride?: string) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || typing) return;

    const userMsg: SupportMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: nowTime(),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setInput('');
    setTyping(true);

    window.setTimeout(() => {
      const reply = buildAutomatedReply(trimmed);
      const aiMsg: SupportMessage = {
        id: `a-${Date.now()}`,
        sender: 'ai',
        text: reply.text,
        ticketRef: reply.ticketRef,
        timestamp: nowTime(),
      };
      setMessages((prev) => [...prev, aiMsg]);
      setTyping(false);
    }, 420);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-xs sm:items-center sm:p-4">
        <div className="animate-sheet-up flex h-[86vh] max-h-[760px] w-full max-w-[430px] flex-col overflow-hidden rounded-t-[28px] bg-[#F5F4F4] shadow-2xl sm:rounded-[28px]">
          {/* Executive Concierge Header */}
          <div className="tf-modal-header shrink-0 px-5 pt-3.5 pb-4 text-white">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/12 bg-white/[0.08] text-red-400">
                  <Headset className="h-5 w-5" />
                  <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0B0B0E] bg-red-500" />
                </div>
                <div>
                  <h3 className="font-display text-[15px] font-bold tracking-tight">
                    Customer Service
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    Automated AI Concierge • 24/7 Instant Help
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close customer service"
                className="rounded-xl border border-white/10 bg-white/[0.08] p-1.5 text-zinc-300 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Compact Status Bar */}
            <div className="mt-3 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.05] px-3 py-1.5 text-[10.5px] text-zinc-300">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3 w-3 text-red-400" />
                Avg response: Instant
              </span>
              <span className="inline-flex items-center gap-1 font-mono-code text-zinc-400">
                <ShieldCheck className="h-3 w-3 text-red-400" />
                Acct {rawAcct}
              </span>
            </div>
          </div>

          {/* Chat Feed */}
          <div ref={scrollRef} className="no-scrollbar flex-1 space-y-3 overflow-y-auto p-4">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed whitespace-pre-line ${
                      isUser
                        ? 'rounded-br-md bg-[#0B0B0E] text-white shadow-xs'
                        : 'rounded-bl-md border border-black/[0.07] bg-white text-[#0B0B0E] shadow-2xs'
                    }`}
                  >
                    {!isUser && (
                      <p className="mb-1 flex items-center gap-1 text-[10px] font-bold tracking-wider text-[#991B1B] uppercase">
                        <UserCheck className="h-3 w-3" />
                        TRANSFER Automated AI
                      </p>
                    )}
                    <p>{msg.text}</p>
                    {msg.ticketRef && (
                      <div className="mt-2.5 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-3 py-2">
                        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#7F1D1D]">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#991B1B]" />
                          Priority Ticket
                        </span>
                        <span className="font-mono-code text-[11.5px] font-extrabold text-[#0B0B0E]">
                          {msg.ticketRef}
                        </span>
                      </div>
                    )}
                  </div>
                  <span className="mt-1 px-1 text-[9.5px] font-medium text-[#5A5A66]">
                    {msg.timestamp}
                  </span>
                </div>
              );
            })}

            {typing && (
              <div className="flex items-start">
                <div className="rounded-2xl rounded-bl-md border border-black/[0.07] bg-white px-4 py-3 shadow-2xs">
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#991B1B]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#991B1B] [animation-delay:120ms]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#991B1B] [animation-delay:240ms]" />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Quick Topic Chips */}
          <div className="shrink-0 border-t border-black/[0.06] bg-white/80 px-4 pt-2.5 pb-1.5">
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
              {QUICK_TOPICS.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => sendMessage(topic)}
                  className="shrink-0 rounded-xl border border-black/[0.08] bg-[#F5F4F4] px-3 py-1.5 text-[11px] font-semibold text-[#0B0B0E] transition hover:border-[#991B1B]/40 hover:bg-red-50/50 active:scale-95"
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>

          {/* Message Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="flex shrink-0 items-center gap-2 border-t border-black/[0.06] bg-white px-4 py-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about transfers, PIN, escrow, receipts..."
              className="tf-input min-w-0 flex-1 rounded-xl border border-zinc-200 bg-[#F5F4F4] px-3.5 py-2.5 text-[12.5px] font-medium text-[#0B0B0E]"
            />
            <button
              type="submit"
              disabled={!input.trim() || typing}
              aria-label="Send support message"
              className="tf-btn-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>

          {/* Mini Quick Reference Footer */}
          <div className="flex shrink-0 items-center justify-center gap-4 border-t border-black/[0.04] bg-[#F5F4F4] py-2 text-[10px] font-semibold text-[#5A5A66]">
            <span className="inline-flex items-center gap-1">
              <KeyRound className="h-3 w-3 text-[#991B1B]" /> PIN Secured
            </span>
            <span className="inline-flex items-center gap-1">
              <ReceiptText className="h-3 w-3 text-[#991B1B]" /> Instant Receipts
            </span>
            <span className="inline-flex items-center gap-1">
              <AlertCircle className="h-3 w-3 text-[#991B1B]" /> 48h Disputes
            </span>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
