import { formatNaira } from './format';

export interface PaymentReceiptData {
  reference: string;
  status: 'Payment Successful' | 'Credit Received' | 'Funds Locked';
  amount: number;
  fee?: number;
  roundUpAmount?: number;
  senderName: string;
  senderAccount: string;
  recipientName: string;
  recipientBank: string;
  recipientAccount: string;
  narration?: string;
  paymentChannel: string;
  timestamp: string;
  newBalance?: number;
  brand?: string;
}

export function formatReceiptTimestamp(isoOrNow?: string): string {
  const date = isoOrNow ? new Date(isoOrNow) : new Date();
  if (Number.isNaN(date.getTime())) {
    return new Date().toLocaleString('en-NG', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
  }
  return date.toLocaleString('en-NG', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let clipped = text;
  while (clipped.length > 3 && ctx.measureText(`${clipped}…`).width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  return `${clipped}…`;
}

/**
 * Renders a crisp high-resolution (1080x1540) official TRANSFER payment receipt onto a Canvas.
 */
export function renderReceiptCanvas(receipt: PaymentReceiptData): HTMLCanvasElement {
  const W = 1080;
  const H = 1540;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const brand = receipt.brand || 'TRANSFER';

  // 1. Subtle Cool Mist Outer Canvas Background
  ctx.fillStyle = '#EEF2F5';
  ctx.fillRect(0, 0, W, H);

  // 2. Main White Receipt Card with soft drop shadow
  const cardX = 56;
  const cardY = 56;
  const cardW = W - 112;
  const cardH = H - 112;

  ctx.save();
  ctx.shadowColor = 'rgba(9, 9, 11, 0.12)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 16;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 42);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  // Clip card contents
  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 42);
  ctx.clip();

  // 3. Midnight Dark Blue & Subtle Yellow Top Header Band
  const headerH = 210;
  const headerGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + headerH);
  headerGrad.addColorStop(0, '#07142B');
  headerGrad.addColorStop(0.55, '#0B2249');
  headerGrad.addColorStop(1, '#13346B');
  ctx.fillStyle = headerGrad;
  ctx.fillRect(cardX, cardY, cardW, headerH);

  // Subtle warm yellow ambient glint in header corner
  const glow = ctx.createRadialGradient(cardX + cardW - 80, cardY + 30, 10, cardX + cardW - 80, cardY + 30, 280);
  glow.addColorStop(0, 'rgba(250, 204, 21, 0.28)');
  glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cardX, cardY, cardW, headerH);

  // Brand Icon Badge
  drawRoundedRect(ctx, cardX + 52, cardY + 58, 66, 66, 18);
  ctx.fillStyle = '#FACC15';
  ctx.fill();

  // Diagonal Up-Right Arrow inside brand badge
  ctx.strokeStyle = '#07142B';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cardX + 73, cardY + 104);
  ctx.lineTo(cardX + 97, cardY + 80);
  ctx.moveTo(cardX + 77, cardY + 80);
  ctx.lineTo(cardX + 97, cardY + 80);
  ctx.lineTo(cardX + 97, cardY + 100);
  ctx.stroke();

  // Brand Wordmark
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 40px "Plus Jakarta Sans", "Inter", system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(brand, cardX + 136, cardY + 95);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
  ctx.font = '600 22px "Inter", system-ui, -apple-system, sans-serif';
  ctx.fillText('Official Payment Receipt • Instant Settlement', cardX + 136, cardY + 130);

  // Verified Pill on Right of Header
  drawRoundedRect(ctx, cardX + cardW - 238, cardY + 70, 186, 44, 22);
  ctx.fillStyle = 'rgba(16, 185, 129, 0.18)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#34D399';
  ctx.font = '700 20px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✓ VERIFIED', cardX + cardW - 145, cardY + 99);

  // 4. Success Check Circle + Status + Amount Section
  const centerX = W / 2;
  const badgeY = cardY + headerH + 86;

  // Soft outer emerald halo
  ctx.beginPath();
  ctx.arc(centerX, badgeY, 54, 0, Math.PI * 2);
  ctx.fillStyle = '#ECFDF5';
  ctx.fill();

  // Solid emerald inner circle
  ctx.beginPath();
  ctx.arc(centerX, badgeY, 38, 0, Math.PI * 2);
  ctx.fillStyle = '#059669';
  ctx.fill();

  // Crisp White Checkmark
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(centerX - 15, badgeY + 2);
  ctx.lineTo(centerX - 4, badgeY + 14);
  ctx.lineTo(centerX + 18, badgeY - 12);
  ctx.stroke();

  // Status Title
  ctx.textAlign = 'center';
  ctx.fillStyle = '#059669';
  ctx.font = '700 26px "Inter", system-ui, sans-serif';
  ctx.fillText(receipt.status.toUpperCase(), centerX, badgeY + 96);

  // Large Amount
  ctx.fillStyle = '#09090B';
  ctx.font = '800 76px "Plus Jakarta Sans", "Inter", system-ui, sans-serif';
  ctx.fillText(formatNaira(receipt.amount, true), centerX, badgeY + 186);

  // Sub-line: Fee & Optional Round-Up
  const feeText = `Transaction Fee: ${formatNaira(receipt.fee ?? 0, true)}`;
  const roundUpText =
    receipt.roundUpAmount && receipt.roundUpAmount > 0
      ? `  •  Round-Up Saved: ${formatNaira(receipt.roundUpAmount, true)}`
      : '';
  ctx.fillStyle = '#71717A';
  ctx.font = '600 22px "Inter", system-ui, sans-serif';
  ctx.fillText(`${feeText}${roundUpText}`, centerX, badgeY + 232);

  // 5. Perforated Ticket Divider with Semicircular Side Cutouts
  const dividerY = badgeY + 286;
  ctx.save();
  ctx.setLineDash([12, 12]);
  ctx.strokeStyle = '#D4D4D8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cardX + 44, dividerY);
  ctx.lineTo(cardX + cardW - 44, dividerY);
  ctx.stroke();
  ctx.restore();

  // Left & Right ticket notches
  ctx.fillStyle = '#EEF2F5';
  ctx.beginPath();
  ctx.arc(cardX, dividerY, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cardX + cardW, dividerY, 24, 0, Math.PI * 2);
  ctx.fill();

  // 6. Structured Bank Receipt Details Table
  const rows: { label: string; value: string; mono?: boolean; highlight?: boolean }[] = [
    { label: 'Recipient Name', value: receipt.recipientName, highlight: true },
    {
      label: 'Recipient Account',
      value: `${receipt.recipientBank} • ${receipt.recipientAccount}`,
      mono: true,
    },
    {
      label: 'Sender',
      value: `${receipt.senderName} (${receipt.senderAccount})`,
    },
    { label: 'Payment Channel', value: receipt.paymentChannel },
    {
      label: 'Narration',
      value: receipt.narration?.trim() || 'TRANSFER Instant Payment',
    },
    { label: 'Transaction Ref', value: receipt.reference, mono: true },
    { label: 'Date & Time', value: receipt.timestamp },
    { label: 'Settlement Status', value: 'Completed & Verified', highlight: true },
  ];

  const startY = dividerY + 58;
  const rowStep = 76;
  const leftX = cardX + 56;
  const rightX = cardX + cardW - 56;

  rows.forEach((row, idx) => {
    const y = startY + idx * rowStep;

    if (idx > 0) {
      ctx.strokeStyle = '#F4F4F5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(leftX, y - 42);
      ctx.lineTo(rightX, y - 42);
      ctx.stroke();
    }

    // Label
    ctx.textAlign = 'left';
    ctx.fillStyle = '#71717A';
    ctx.font = '600 23px "Inter", system-ui, sans-serif';
    ctx.fillText(row.label, leftX, y);

    // Value
    ctx.textAlign = 'right';
    ctx.fillStyle = row.highlight && idx === rows.length - 1 ? '#059669' : '#09090B';
    ctx.font = row.mono
      ? '700 23px "JetBrains Mono", "Consolas", monospace'
      : row.highlight
      ? '700 24px "Inter", system-ui, sans-serif'
      : '600 23px "Inter", system-ui, sans-serif';

    const maxValW = cardW - 390;
    ctx.fillText(truncateText(ctx, row.value, maxValW), rightX, y);
  });

  // 7. Bottom Official Verification Footer Box
  const footerY = cardY + cardH - 178;
  drawRoundedRect(ctx, leftX, footerY, cardW - 112, 122, 22);
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#09090B';
  ctx.font = '700 22px "Inter", system-ui, sans-serif';
  ctx.fillText(`${brand} Real-Time Digital Banking • Electronic Receipt`, centerX, footerY + 48);

  ctx.fillStyle = '#71717A';
  ctx.font = '500 19px "Inter", system-ui, sans-serif';
  ctx.fillText(
    'This receipt is computer-generated and requires no physical signature.',
    centerX,
    footerY + 86
  );

  ctx.restore(); // end card clip

  return canvas;
}

/**
 * Generates a PNG image Data URL of the official receipt.
 */
export function generateReceiptImageDataUrl(receipt: PaymentReceiptData): string {
  const canvas = renderReceiptCanvas(receipt);
  return canvas.toDataURL('image/png');
}

/**
 * Converts a base64 string to Uint8Array.
 */
function base64ToBytes(base64: string): Uint8Array {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Builds a valid, standards-compliant PDF 1.4 binary Blob containing the high-res receipt image.
 */
export function generateReceiptPdfBlob(receipt: PaymentReceiptData): Blob {
  const canvas = renderReceiptCanvas(receipt);
  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.94);
  const jpegBase64 = jpegDataUrl.split(',')[1] || '';
  const jpegBytes = base64ToBytes(jpegBase64);

  const imgW = canvas.width;
  const imgH = canvas.height;

  // Standard portrait receipt PDF page size in points (72 pt = 1 inch)
  // Matches the 1080x1540 aspect ratio cleanly (~A5 size: 420 x 599 pt)
  const pageW = 420;
  const pageH = Math.round((imgH / imgW) * pageW);

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let offset = 0;

  const pushText = (text: string) => {
    const bytes = encoder.encode(text);
    chunks.push(bytes);
    offset += bytes.length;
  };

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    offset += bytes.length;
  };

  // PDF Header (with binary comment bytes per PDF 1.4 spec)
  pushText('%PDF-1.4\n');
  pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  const objectOffsets: number[] = [0]; // index 0 is free object

  // Object 1: Catalog
  objectOffsets.push(offset);
  pushText('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Object 2: Pages
  objectOffsets.push(offset);
  pushText('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // Object 3: Page
  objectOffsets.push(offset);
  pushText(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // Object 4: Embedded High-Res JPEG Image XObject
  objectOffsets.push(offset);
  pushText(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushText('\nendstream\nendobj\n');

  // Object 5: Page Content Stream (draws /Im0 full-bleed across the page)
  const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
  const contentBytes = encoder.encode(contentStream);
  objectOffsets.push(offset);
  pushText(`5 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
  pushBytes(contentBytes);
  pushText('endstream\nendobj\n');

  // Cross-Reference (xref) Table
  const xrefOffset = offset;
  pushText(`xref\n0 ${objectOffsets.length}\n`);
  pushText('0000000000 65535 f \n');
  for (let i = 1; i < objectOffsets.length; i++) {
    const padded = String(objectOffsets[i]).padStart(10, '0');
    pushText(`${padded} 00000 n \n`);
  }

  // Trailer
  pushText(
    `trailer\n<< /Size ${objectOffsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  const totalLen = chunks.reduce((sum, c) => sum + c.length, 0);
  const pdfBuffer = new Uint8Array(totalLen);
  let cursor = 0;
  for (const chunk of chunks) {
    pdfBuffer.set(chunk, cursor);
    cursor += chunk.length;
  }

  return new Blob([pdfBuffer], { type: 'application/pdf' });
}

function triggerDownload(url: string, filename: string, revokeAfter = false) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  if (revokeAfter) {
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
}

function safeFileSlug(ref: string): string {
  return ref.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'RECEIPT';
}

export function downloadReceiptImage(receipt: PaymentReceiptData): string {
  const dataUrl = generateReceiptImageDataUrl(receipt);
  const filename = `TRANSFER-Receipt-${safeFileSlug(receipt.reference)}.png`;
  triggerDownload(dataUrl, filename, false);
  return filename;
}

export function downloadReceiptPdf(receipt: PaymentReceiptData): string {
  const blob = generateReceiptPdfBlob(receipt);
  const blobUrl = URL.createObjectURL(blob);
  const filename = `TRANSFER-Receipt-${safeFileSlug(receipt.reference)}.pdf`;
  triggerDownload(blobUrl, filename, true);
  return filename;
}
