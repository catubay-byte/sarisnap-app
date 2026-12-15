import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Mail,
  Printer,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CartItem, StoreTransaction } from '../types/sukipay';

export interface ReceiptPayload {
  transaction: StoreTransaction;
  items?: CartItem[];
  cashTendered?: number;
  changeAmount?: number;
  expectedPayDate?: string;
  signatureDataUrl?: string;
}

interface CustomerReceiptModalProps {
  receipt: ReceiptPayload | null;
  onClose: () => void;
}

export const CustomerReceiptModal: React.FC<CustomerReceiptModalProps> = ({
  receipt,
  onClose,
}) => {
  const { profile, activeStaff, capabilities, showToast } = useStore();
  const [recipientFbHandle, setRecipientFbHandle] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [messengerCopied, setMessengerCopied] = useState(false);

  if (!receipt) return null;

  const { transaction, items, cashTendered, changeAmount, expectedPayDate, signatureDataUrl } =
    receipt;
  const dateLabel = new Date(transaction.createdAtMs).toLocaleString('tl-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const methodText =
    transaction.paymentMethod === 'cash'
      ? 'Cash'
      : transaction.paymentMethod === 'gcash'
        ? 'GCash QR'
        : transaction.paymentMethod === 'maya'
          ? 'Maya QR'
          : 'Utang sa Suki';

  const cashierName =
    capabilities.hasStaffAccounts && activeStaff ? activeStaff.name : profile.ownerName;

  const isCashPayment = transaction.paymentMethod === 'cash';
  const hasCashTendered = isCashPayment && cashTendered !== undefined && cashTendered > 0;
  const resolvedChange = isCashPayment
    ? changeAmount !== undefined
      ? Math.max(0, changeAmount)
      : hasCashTendered
        ? Math.max(0, cashTendered - transaction.totalAmount)
        : 0
    : 0;
  const hasSukli = isCashPayment && resolvedChange > 0;

  const receiptLines = [
    `RESIBO — ${profile.storeName}`,
    ...(profile.businessType ? [`Negosyo: ${profile.businessType}`] : []),
    ...(profile.tin ? [`TIN: ${profile.tin}`] : []),
    ...(profile.barangay ? [profile.barangay] : []),
    `Petsa: ${dateLabel}`,
    `Ref: ${transaction.referenceNo}`,
    `Suki: ${transaction.customerName}`,
    `Kahera: ${cashierName}`,
    `Bayad: ${methodText}`,
    '----------------------------',
    ...(items && items.length > 0
      ? items.map(
          (i) =>
            `${i.quantity}x ${i.product.name} = ₱${(i.product.price * i.quantity).toFixed(2)}`
        )
      : [transaction.title, transaction.itemsSummary]),
    '----------------------------',
    `KABUUAN: ₱${transaction.totalAmount.toFixed(2)}`,
    ...(hasCashTendered ? [`Ibinayad (Cash): ₱${cashTendered.toFixed(2)}`] : []),
    ...(hasSukli ? [`SUKLI: ₱${resolvedChange.toFixed(2)}`] : []),
    ...(expectedPayDate ? [`Inaasahang Bayad: ${expectedPayDate}`] : []),
    'Maraming salamat sa pagtangkilik! (SariSnap)',
  ];
  const receiptText = receiptLines.join('\n');

  const emailSubject = `Resibo mula sa ${profile.storeName} (${transaction.referenceNo})`;
  const cleanRecipient = recipientEmail.trim();
  const mailtoHref = `mailto:${encodeURIComponent(cleanRecipient)}?subject=${encodeURIComponent(
    emailSubject
  )}&body=${encodeURIComponent(receiptText)}`;

  const cleanFbHandle = recipientFbHandle
    .trim()
    .replace(/^@/, '')
    .replace(/^https?:\/\/(www\.)?(m\.me|messenger\.com\/t|facebook\.com)\//i, '')
    .replace(/[^a-zA-Z0-9._-]/g, '');
  const messengerHref = cleanFbHandle
    ? `https://m.me/${encodeURIComponent(cleanFbHandle)}?text=${encodeURIComponent(receiptText)}`
    : 'https://www.messenger.com/';

  const handleCopyReceipt = async () => {
    try {
      await navigator.clipboard.writeText(receiptText);
      showToast('Nakopya ang resibo para maipasa sa suki.');
    } catch {
      showToast('Handa na ang resibo.');
    }
  };

  const handlePrepareMessenger = () => {
    setMessengerCopied(true);
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(receiptText).catch(() => {});
    }
    showToast(
      cleanFbHandle
        ? 'Binubuksan ang Facebook Messenger ng suki...'
        : 'Nakopya ang resibo! I-paste sa Facebook Messenger chat ng suki.'
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-sm max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Confirmation Banner */}
        <div className="bg-emerald-600 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <div>
              <h3 className="text-sm font-bold">Opisyal na Resibo ng Suki</h3>
              <p className="text-xs text-emerald-100">Ipakita o ipadala sa suki</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Isara ang resibo"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center text-white/90 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Thermal Receipt Paper Surface */}
        <div className="p-5 space-y-4">
          <div className="text-center border-b border-dashed border-slate-300 pb-4">
            <img
              src="/pwa-192x192.png"
              alt="SariSnap"
              className="w-12 h-12 rounded-2xl mx-auto mb-2 object-cover shadow-xs"
            />
            <h4 className="font-display text-lg font-bold text-slate-900">
              {profile.storeName}
            </h4>
            {profile.businessType && (
              <p className="text-[11px] font-semibold text-emerald-700">{profile.businessType}</p>
            )}
            {profile.tin && (
              <p className="font-mono text-[11px] text-slate-600">TIN: {profile.tin}</p>
            )}
            {profile.barangay && (
              <p className="text-xs text-slate-500">{profile.barangay}</p>
            )}
            <p className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums">
              {dateLabel} · Ref: {transaction.referenceNo}
            </p>
          </div>

          <div className="text-xs space-y-1 text-slate-600">
            <div className="flex justify-between">
              <span>Suki / Customer:</span>
              <span className="font-semibold text-slate-900">{transaction.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span>Kahera:</span>
              <span className="font-medium text-slate-800">{cashierName}</span>
            </div>
            <div className="flex justify-between">
              <span>Paraan ng Bayad:</span>
              <span className="font-semibold text-slate-900">{methodText}</span>
            </div>
          </div>

          <div className="border-t border-b border-dashed border-slate-300 py-3 space-y-2">
            {items && items.length > 0 ? (
              items.map((item) => (
                <div
                  key={item.product.id}
                  className="flex items-start justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">{item.product.name}</p>
                    <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {item.quantity} {item.product.unit} x ₱{item.product.price.toFixed(2)}
                    </p>
                  </div>
                  <span className="font-mono font-bold text-slate-900 tabular-nums shrink-0">
                    ₱{(item.product.price * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))
            ) : (
              <div className="flex items-start justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">{transaction.title}</p>
                  <p className="text-slate-500">{transaction.itemsSummary}</p>
                </div>
                <span className="font-mono font-bold text-slate-900 tabular-nums shrink-0">
                  ₱{transaction.totalAmount.toFixed(2)}
                </span>
              </div>
            )}
          </div>

          <div className="space-y-1.5 font-mono tabular-nums">
            <div className="flex items-center justify-between text-base font-bold text-slate-900">
              <span className="font-sans">KABUUAN</span>
              <span>₱{transaction.totalAmount.toFixed(2)}</span>
            </div>

            {hasCashTendered && (
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span className="font-sans">Ibinayad (Cash)</span>
                <span>₱{cashTendered.toFixed(2)}</span>
              </div>
            )}
            {hasSukli && (
              <div className="flex items-center justify-between rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-sm font-bold text-emerald-800">
                <span className="font-sans">Sukli</span>
                <span>₱{resolvedChange.toFixed(2)}</span>
              </div>
            )}
            {expectedPayDate && (
              <div className="flex items-center justify-between text-xs font-semibold text-amber-800 pt-1">
                <span className="font-sans">Inaasahang Petsa ng Bayad</span>
                <span>{expectedPayDate}</span>
              </div>
            )}
          </div>

          {signatureDataUrl && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-center space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Pirma ng Umuutang
              </p>
              <img
                src={signatureDataUrl}
                alt="Pirma ng umuutang"
                className="mx-auto h-16 w-auto rounded-lg bg-white border border-slate-200 object-contain px-2"
              />
            </div>
          )}

          <p className="text-center text-xs text-slate-500 pt-2 border-t border-dashed border-slate-200">
            Maraming salamat sa pagtangkilik! Ingat po palagi.
          </p>

          {/* Send Receipt via Facebook Messenger or Email */}
          <div className="space-y-2.5 pt-1 print:hidden">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  FB Username (Opsyonal)
                </label>
                <input
                  type="text"
                  value={recipientFbHandle}
                  onChange={(e) => setRecipientFbHandle(e.target.value)}
                  placeholder="hal. juan.suki"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 px-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Email ng Suki (Opsyonal)
                </label>
                <input
                  type="email"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="suki@email.com"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 px-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={messengerHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handlePrepareMessenger}
                className="min-h-[44px] rounded-xl bg-[#0084FF] text-white text-xs font-bold hover:bg-[#0073E6] inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <svg
                  className="w-4 h-4 fill-current shrink-0"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M12 2C6.36 2 2 6.13 2 11.7c0 2.91 1.19 5.44 3.14 7.17.16.14.26.35.27.57l.05 1.78c.04.57.62.94 1.14.71l1.98-.87c.17-.08.36-.1.54-.05.91.25 1.88.39 2.88.39 5.64 0 10-4.13 10-9.7C22 6.13 17.64 2 12 2zm1.03 13.06-2.54-2.71-4.96 2.71 5.46-5.79 2.61 2.71 4.89-2.71-5.46 5.79z" />
                </svg>
                <span>FB Messenger</span>
              </a>

              <a
                href={mailtoHref}
                className="min-h-[44px] rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Mail className="w-4 h-4 shrink-0" />
                <span>Email</span>
              </a>

              <button
                type="button"
                onClick={() => void handleCopyReceipt()}
                className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 hover:bg-slate-100 inline-flex items-center justify-center gap-1.5"
              >
                <Copy className="w-4 h-4 shrink-0" />
                <span>Kopyahin</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 hover:bg-slate-100 inline-flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4 shrink-0" />
                <span>I-print</span>
              </button>
            </div>

            {messengerCopied && !cleanFbHandle && (
              <p className="rounded-xl bg-blue-50 border border-blue-200 px-3 py-2 text-[11px] text-blue-900 font-medium leading-snug">
                Nakopya na ang resibo. Piliin ang chat ng suki sa Facebook Messenger at i-paste.
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[48px] rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 transition-colors print:hidden"
          >
            Tapos Na
          </button>
        </div>
      </div>
    </div>
  );
};
