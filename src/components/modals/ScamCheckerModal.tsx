import React, { useState } from 'react';
import { ShieldAlert, ShieldCheck, AlertTriangle, X, Search, Sparkles, CheckCircle2 } from 'lucide-react';
import { analyzeScamInput, ScamVerdict } from '../../utils/format';
import { ModalPortal } from '../ModalPortal';

interface Props {
  open: boolean;
  onClose: () => void;
}

const SAMPLE_CHECKS = [
  {
    label: 'Fake BVN Link',
    value: 'URGENT: Your BVN will be blocked today! Click http://bit.ly/cbn-bvn-verify-ng to update now.',
  },
  {
    label: 'Fake Credit Alert',
    value: 'Acct: 809***2901 CR: Amt: NGN85,000.00 Desc: Transfer SMS Alert Bal: NGN570,200',
  },
  {
    label: 'Fraud Vendor #',
    value: '07019948419',
  },
  {
    label: 'Official *955#',
    value: '*955# TRANSFER official shortcode',
  },
];

export const ScamCheckerModal: React.FC<Props> = ({ open, onClose }) => {
  const [input, setInput] = useState('');
  const [result, setResult] = useState<ScamVerdict | null>(null);
  const [scanning, setScanning] = useState(false);

  if (!open) return null;

  const runCheck = (textOverride?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query) return;
    setScanning(true);
    setResult(null);
    window.setTimeout(() => {
      setResult(analyzeScamInput(query));
      setScanning(false);
    }, 320);
  };

  return (
    <ModalPortal>
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="animate-sheet-up flex max-h-[88vh] w-full max-w-[430px] flex-col overflow-hidden rounded-t-3xl bg-[#F6F8FC] shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between bg-[#0F1B4C] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#059669]/20 text-[#34D399]">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-[15px] font-bold leading-tight">Verify This — Scam Checker</h3>
              <p className="text-[11px] text-white/60">Instant Nigerian Trust Graph scan</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full bg-white/10 p-1.5 text-white/80 transition hover:bg-white/20"
            aria-label="Close scam checker"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-5">
          <label className="block text-[12px] font-semibold text-[#0B1226]">
            Paste phone number, link, or suspicious SMS / WhatsApp alert
          </label>
          <textarea
            rows={3}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g. 07019948419, bit.ly/cbn-grant, or fake credit alert..."
            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white p-3.5 text-[13px] text-[#0B1226] placeholder:text-zinc-400 focus:border-[#2563EB] focus:outline-none"
          />

          <div className="mt-2.5">
            <p className="text-[11px] font-medium text-[#64748B]">Quick test cases:</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {SAMPLE_CHECKS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => {
                    setInput(sample.value);
                    runCheck(sample.value);
                  }}
                  className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0B1226] transition hover:border-[#2563EB] hover:text-[#047857]"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => runCheck()}
            disabled={!input.trim() || scanning}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0F1B4C] py-3.5 text-[14px] font-bold text-white shadow-sm transition hover:bg-[#18181B] active:scale-[0.99] disabled:opacity-45"
          >
            {scanning ? (
              <>
                <Sparkles className="h-4 w-4 animate-spin text-[#34D399]" />
                Scanning Trust Graph...
              </>
            ) : (
              <>
                <Search className="h-4 w-4 text-[#34D399]" />
                Check Real or Fake
              </>
            )}
          </button>

          {result && (
            <div
              className={`mt-4 rounded-2xl border p-4 ${
                result.verdict === 'FAKE'
                  ? 'border-red-200 bg-red-50'
                  : result.verdict === 'REAL'
                  ? 'border-emerald-200 bg-emerald-50'
                  : 'border-amber-200 bg-amber-50'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  {result.verdict === 'FAKE' && <ShieldAlert className="h-5 w-5 text-red-600" />}
                  {result.verdict === 'REAL' && <ShieldCheck className="h-5 w-5 text-emerald-600" />}
                  {result.verdict === 'CAUTION' && <AlertTriangle className="h-5 w-5 text-amber-600" />}
                  <div>
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase ${
                        result.verdict === 'FAKE'
                          ? 'bg-red-600 text-white'
                          : result.verdict === 'REAL'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-amber-500 text-white'
                      }`}
                    >
                      {result.verdict === 'FAKE'
                        ? 'FAKE / SCAM'
                        : result.verdict === 'REAL'
                        ? 'REAL / VERIFIED'
                        : 'CAUTION'}
                    </span>
                    <h4 className="mt-1 text-[14px] font-bold text-[#0B1226]">{result.headline}</h4>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-[#64748B]">Confidence</p>
                  <p className="tabular-nums text-[14px] font-extrabold text-[#0B1226]">{result.confidence}%</p>
                </div>
              </div>

              <p className="mt-2 text-[12.5px] leading-relaxed text-[#3F3F46]">{result.summary}</p>

              <div className="mt-3 space-y-1.5 rounded-xl bg-white p-3">
                {result.signals.map((sig, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-[11.5px] text-[#3F3F46]">
                    <CheckCircle2
                      className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                        result.verdict === 'FAKE'
                          ? 'text-red-600'
                          : result.verdict === 'REAL'
                          ? 'text-emerald-600'
                          : 'text-amber-600'
                      }`}
                    />
                    <span>{sig}</span>
                  </div>
                ))}
              </div>

              <div className="mt-3 rounded-xl bg-[#0F1B4C] px-3 py-2.5 text-[11.5px] text-white/90">
                <span className="font-semibold text-[#34D399]">Safety Tip: </span>
                {result.actionTip}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
    </ModalPortal>
  );
};
