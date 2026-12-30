import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Image as ImageIcon,
  Share2,
  X,
  Copy,
  Eye,
  ReceiptText,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatNaira } from '../../utils/format';
import {
  downloadReceiptImage,
  downloadReceiptPdf,
  generateReceiptImageDataUrl,
} from '../../utils/receiptGenerator';
import { ModalPortal } from '../ModalPortal';

export const PaymentReceiptModal: React.FC = () => {
  const { activeReceipt, clearPaymentReceipt, pushToast } = useApp();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'summary' | 'preview'>('summary');
  const [downloadedPdf, setDownloadedPdf] = useState(false);
  const [downloadedImg, setDownloadedImg] = useState(false);

  useEffect(() => {
    if (!activeReceipt) {
      setPreviewUrl(null);
      setViewMode('summary');
      setDownloadedPdf(false);
      setDownloadedImg(false);
      return;
    }
    try {
      const url = generateReceiptImageDataUrl(activeReceipt);
      setPreviewUrl(url);
    } catch {
      setPreviewUrl(null);
    }
  }, [activeReceipt]);

  if (!activeReceipt) return null;

  const handleDownloadPdf = () => {
    try {
      const filename = downloadReceiptPdf(activeReceipt);
      setDownloadedPdf(true);
      pushToast('PDF Receipt Downloaded', filename, 'success');
    } catch {
      pushToast('Download Failed', 'Could not generate PDF receipt', 'danger');
    }
  };

  const handleDownloadImage = () => {
    try {
      const filename = downloadReceiptImage(activeReceipt);
      setDownloadedImg(true);
      pushToast('Image Receipt Downloaded', filename, 'success');
    } catch {
      pushToast('Download Failed', 'Could not generate image receipt', 'danger');
    }
  };

  const handleCopyRef = () => {
    navigator.clipboard?.writeText(activeReceipt.reference).catch(() => {});
    pushToast('Reference Copied', activeReceipt.reference, 'info');
  };

  const handleShare = async () => {
    const shareText = `${activeReceipt.brand || 'TRANSFER'} — ${activeReceipt.status}\nAmount: ${formatNaira(
      activeReceipt.amount,
      true
    )}\nRecipient: ${activeReceipt.recipientName} (${activeReceipt.recipientBank} • ${
      activeReceipt.recipientAccount
    })\nRef: ${activeReceipt.reference}\nDate: ${activeReceipt.timestamp}`;

    try {
      if (navigator.share) {
        if (previewUrl && navigator.canShare) {
          const res = await fetch(previewUrl);
          const blob = await res.blob();
          const file = new File([blob], `TRANSFER-Receipt-${activeReceipt.reference}.png`, {
            type: 'image/png',
          });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: 'TRANSFER Payment Receipt',
              text: shareText,
              files: [file],
            });
            return;
          }
        }
        await navigator.share({ title: 'TRANSFER Payment Receipt', text: shareText });
        return;
      }
    } catch {
      // fall back to clipboard copy
    }

    navigator.clipboard?.writeText(shareText).catch(() => {});
    pushToast('Receipt Summary Copied', 'Ready to paste on WhatsApp or SMS', 'info');
  };

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-xs sm:items-center sm:p-4">
        <div className="animate-sheet-up flex max-h-[92vh] w-full max-w-[430px] flex-col overflow-hidden rounded-t-[28px] bg-[#F5F4F4] shadow-2xl sm:rounded-[28px]">
          {/* Executive Obsidian-Crimson Success Header */}
          <div className="tf-modal-header relative px-5 pt-4 pb-6 text-center text-white">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
            <button
              onClick={clearPaymentReceipt}
              aria-label="Close receipt modal"
              className="absolute top-4 right-4 rounded-xl border border-white/10 bg-white/[0.08] p-1.5 text-zinc-300 transition hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-2xl border border-emerald-400/25 bg-emerald-500/15">
              <CheckCircle2 className="h-7 w-7 text-emerald-400" />
            </div>

            <p className="mt-3 text-[10.5px] font-bold tracking-[0.14em] text-emerald-400 uppercase">
              {activeReceipt.status}
            </p>
            <h3 className="tabular-nums font-display mt-1 text-[34px] font-extrabold leading-none tracking-tight text-white">
              {formatNaira(activeReceipt.amount, true)}
            </h3>
            <p className="mt-1.5 text-[12px] text-zinc-400">
              To <span className="font-semibold text-white">{activeReceipt.recipientName}</span>
            </p>
          </div>

          {/* Scrollable Body */}
          <div className="no-scrollbar flex-1 space-y-3.5 overflow-y-auto p-5">
            {/* Switch between Structured Details & Live Image Receipt Preview */}
            <div className="grid grid-cols-2 gap-1 rounded-2xl bg-[#09090B]/10 p-1">
              <button
                type="button"
                onClick={() => setViewMode('summary')}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-[12px] font-bold transition ${
                  viewMode === 'summary' ? 'bg-white text-[#09090B] shadow-xs' : 'text-[#52525B]'
                }`}
              >
                <ReceiptText className="h-3.5 w-3.5 text-[#059669]" />
                Details
              </button>
              <button
                type="button"
                onClick={() => setViewMode('preview')}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-[12px] font-bold transition ${
                  viewMode === 'preview' ? 'bg-white text-[#09090B] shadow-xs' : 'text-[#52525B]'
                }`}
              >
                <Eye className="h-3.5 w-3.5 text-[#059669]" />
                Receipt Preview
              </button>
            </div>

            {viewMode === 'summary' ? (
              <div className="tf-card divide-y divide-slate-100 overflow-hidden text-[12.5px]">
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <span className="text-[#52525B]">Recipient</span>
                  <span className="text-right font-bold text-[#09090B]">{activeReceipt.recipientName}</span>
                </div>
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <span className="text-[#52525B]">Bank &amp; Account</span>
                  <span className="font-mono-code text-right text-[12px] font-semibold text-[#09090B]">
                    {activeReceipt.recipientBank} • {activeReceipt.recipientAccount}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <span className="text-[#52525B]">Channel</span>
                  <span className="font-semibold text-[#09090B]">{activeReceipt.paymentChannel}</span>
                </div>
                {activeReceipt.narration?.trim() ? (
                  <div className="flex items-center justify-between gap-2 px-4 py-3">
                    <span className="text-[#52525B]">Narration</span>
                    <span className="max-w-[60%] truncate text-right font-medium text-[#09090B]">
                      {activeReceipt.narration}
                    </span>
                  </div>
                ) : null}
                {activeReceipt.roundUpAmount && activeReceipt.roundUpAmount > 0 ? (
                  <div className="flex items-center justify-between gap-2 px-4 py-3">
                    <span className="text-[#52525B]">Optional Round-Up</span>
                    <span className="tabular-nums font-semibold text-[#059669]">
                      +{formatNaira(activeReceipt.roundUpAmount, true)} saved
                    </span>
                  </div>
                ) : null}
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <span className="text-[#52525B]">Reference</span>
                  <button
                    type="button"
                    onClick={handleCopyRef}
                    className="font-mono-code inline-flex items-center gap-1 font-bold text-[#09090B] hover:text-[#059669]"
                  >
                    {activeReceipt.reference}
                    <Copy className="h-3 w-3 text-[#059669]" />
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <span className="text-[#52525B]">Date &amp; Time</span>
                  <span className="text-right text-[11.5px] font-medium text-[#09090B]">
                    {activeReceipt.timestamp}
                  </span>
                </div>
                {typeof activeReceipt.newBalance === 'number' && (
                  <div className="flex items-center justify-between gap-2 bg-emerald-50/60 px-4 py-3">
                    <span className="font-semibold text-emerald-900">Updated Balance</span>
                    <span className="tabular-nums font-extrabold text-[#059669]">
                      {formatNaira(activeReceipt.newBalance, true)}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="tf-card overflow-hidden p-2">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Generated TRANSFER Payment Receipt"
                    className="w-full rounded-xl border border-zinc-100 object-contain"
                  />
                ) : (
                  <div className="p-6 text-center text-[12px] text-[#52525B]">
                    Generating receipt preview...
                  </div>
                )}
              </div>
            )}

            {/* Dual Receipt Export Section: PDF & Image */}
            <div className="space-y-2 pt-0.5">
              <p className="px-1 text-[11px] font-bold tracking-wider text-[#52525B] uppercase">
                Download Official Receipt
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-[#09090B] px-3 py-3 text-[12.5px] font-bold text-white shadow-xs transition hover:bg-zinc-800 active:scale-[0.98]"
                >
                  <FileText className="h-4 w-4 text-red-400" />
                  <span>{downloadedPdf ? 'PDF Saved ✓' : 'PDF Receipt'}</span>
                  <Download className="h-3.5 w-3.5 text-zinc-400" />
                </button>

                <button
                  type="button"
                  onClick={handleDownloadImage}
                  className="tf-btn-primary flex items-center justify-center gap-2 rounded-2xl px-3 py-3 text-[12.5px] font-bold text-white"
                >
                  <ImageIcon className="h-4 w-4 text-red-100" />
                  <span>{downloadedImg ? 'Image Saved ✓' : 'Image (PNG)'}</span>
                  <Download className="h-3.5 w-3.5 text-red-100" />
                </button>
              </div>
            </div>

            {/* Share + Done Footer */}
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleShare}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white py-3 text-[13px] font-bold text-[#09090B] transition hover:border-[#B91C1C] active:scale-[0.98]"
              >
                <Share2 className="h-4 w-4 text-[#059669]" />
                Share
              </button>
              <button
                type="button"
                onClick={clearPaymentReceipt}
                className="flex-1 rounded-2xl bg-zinc-200/80 py-3 text-[13px] font-bold text-[#09090B] transition hover:bg-zinc-300/80 active:scale-[0.98]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
