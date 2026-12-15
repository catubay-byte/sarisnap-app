import React from 'react';
import { CheckCircle2, Copy, Printer, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CartItem, StoreTransaction } from '../types/sukipay';

export interface ReceiptPayload {
  transaction: StoreTransaction;
  items?: CartItem[];
  cashTendered?: number;
  changeAmount?: number;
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

  if (!receipt) return null;

  const { transaction, items, cashTendered, changeAmount } = receipt;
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

  const handleCopyReceipt = async () => {
    const lines = [
      `RESIBO — ${profile.storeName}`,
      profile.barangay,
      `Petsa: ${dateLabel}`,
      `Ref: ${transaction.referenceNo}`,
      `Suki: ${transaction.customerName}`,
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
      ...(cashTendered && cashTendered > 0
        ? [
            `Ibinayad: ₱${cashTendered.toFixed(2)}`,
            `Sukli: ₱${(changeAmount || 0).toFixed(2)}`,
          ]
        : []),
      'Salamat sa iyong pagbili!',
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      showToast('Nakopya ang resibo para maipasa sa suki.');
    } catch {
      showToast('Handa na ang resibo.');
    }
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
              <p className="text-xs text-emerald-100">Ipakita sa suki bilang patunay</p>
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
            <h4 className="font-display text-lg font-bold text-slate-900">
              {profile.storeName}
            </h4>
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

            {cashTendered !== undefined && cashTendered > 0 && (
              <>
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span className="font-sans">Ibinayad (Cash)</span>
                  <span>₱{cashTendered.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between text-sm font-bold text-emerald-700">
                  <span className="font-sans">Sukli</span>
                  <span>₱{(changeAmount || 0).toFixed(2)}</span>
                </div>
              </>
            )}
          </div>

          <p className="text-center text-xs text-slate-500 pt-2 border-t border-dashed border-slate-200">
            Maraming salamat sa pagtangkilik! Ingat po palagi.
          </p>

          <div className="grid grid-cols-2 gap-2 pt-1 print:hidden">
            <button
              type="button"
              onClick={() => void handleCopyReceipt()}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 hover:bg-slate-100 inline-flex items-center justify-center gap-1.5"
            >
              <Copy className="w-4 h-4" />
              <span>Kopyahin</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 hover:bg-slate-100 inline-flex items-center justify-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>I-print</span>
            </button>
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
