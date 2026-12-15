import React, { useMemo, useState } from 'react';
import { Activity, Check, QrCode, Receipt, Smartphone, Wallet } from 'lucide-react';
import { BILLERS, ELOAD_PROMOS } from '../data/starterStore';
import { useStore } from '../context/StoreContext';
import { CustomerReceiptModal, ReceiptPayload } from './CustomerReceiptModal';
import { PlanUpgradePrompt } from './PlanUpgradePrompt';
import { QrCodeSvg } from './QrCodeSvg';

type ServiceTab = 'eload' | 'bills' | 'qr' | 'tracker';

export const DigitalServicesScreen: React.FC = () => {
  const { profile, capabilities, transactions, expenses, recordDigitalService } = useStore();
  const [tab, setTab] = useState<ServiceTab>('eload');
  const [imgFailed, setImgFailed] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<ReceiptPayload | null>(null);

  // E-Load state
  const [network, setNetwork] = useState<'Globe' | 'Smart' | 'TNT' | 'DITO' | 'GOMO'>('Globe');
  const [mobileNo, setMobileNo] = useState('');
  const [selectedPromoId, setSelectedPromoId] = useState(ELOAD_PROMOS[0].id);
  const [loadPayMethod, setLoadPayMethod] = useState<'cash' | 'gcash' | 'maya'>('cash');

  // Bills state
  const [selectedBillerId, setSelectedBillerId] = useState(BILLERS[0].id);
  const [accountNo, setAccountNo] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billPayMethod, setBillPayMethod] = useState<'cash' | 'gcash' | 'maya'>('cash');

  // QR Cash-In / Singil state
  const [qrWallet, setQrWallet] = useState<'gcash' | 'maya'>('gcash');
  const [qrAmount, setQrAmount] = useState('500');
  const [qrFee, setQrFee] = useState('10');
  const [qrRef] = useState(() => `QR-${Date.now().toString().slice(-6)}`);

  const promosForNetwork = useMemo(
    () => ELOAD_PROMOS.filter((p) => p.network === network),
    [network]
  );

  const activePromo = useMemo(
    () => promosForNetwork.find((p) => p.id === selectedPromoId) || promosForNetwork[0],
    [promosForNetwork, selectedPromoId]
  );

  const activeBiller = useMemo(
    () => BILLERS.find((b) => b.id === selectedBillerId) || BILLERS[0],
    [selectedBillerId]
  );

  const commissionStats = useMemo(() => {
    const digitalTxs = transactions.filter(
      (t) => t.txType === 'eload' || t.txType === 'bill_pay' || t.txType === 'qr_cashin'
    );
    const totalCommission = digitalTxs.reduce((sum, t) => sum + t.commissionEarned, 0);
    const totalVolume = digitalTxs.reduce((sum, t) => sum + t.totalAmount, 0);
    return { digitalTxs, totalCommission, totalVolume };
  }, [transactions]);

  const gcashTrackerStats = useMemo(() => {
    const gcashInTxs = transactions.filter((t) => t.paymentMethod === 'gcash');
    const gcashInflow = gcashInTxs.reduce((s, t) => s + t.totalAmount, 0);
    const gcashCommission = gcashInTxs.reduce((s, t) => s + t.commissionEarned, 0);
    const gcashOutExpenses = expenses
      .filter((e) => e.paymentMethod === 'gcash')
      .reduce((s, e) => s + e.amount, 0);
    const netGcashBalance = gcashInflow - gcashOutExpenses;
    return { gcashInTxs, gcashInflow, gcashCommission, gcashOutExpenses, netGcashBalance };
  }, [transactions, expenses]);

  const handleNetworkChange = (net: typeof network) => {
    setNetwork(net);
    const first = ELOAD_PROMOS.find((p) => p.network === net);
    if (first) setSelectedPromoId(first.id);
  };

  const handleSubmitEload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mobileNo.trim() || !activePromo) return;
    const tx = await recordDigitalService({
      txType: 'eload',
      title: `E-Load ${activePromo.network} ${activePromo.name.split(' ')[0]}`,
      paymentMethod: loadPayMethod,
      totalAmount: activePromo.customerPay,
      commissionEarned: activePromo.commission,
      referenceNo: `EL-${Date.now().toString().slice(-6)}`,
      customerName: mobileNo.trim(),
      itemsSummary: `${activePromo.name} (${mobileNo.trim()}) · Kita ₱${activePromo.commission}`,
    });
    setMobileNo('');
    setActiveReceipt({ transaction: tx });
  };

  const handleSubmitBill = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(billAmount);
    if (!accountNo.trim() || !amt || amt <= 0) return;
    const total = amt + activeBiller.serviceFee;
    const tx = await recordDigitalService({
      txType: 'bill_pay',
      title: `Bayad Bills: ${activeBiller.name}`,
      paymentMethod: billPayMethod,
      totalAmount: total,
      commissionEarned: activeBiller.storeCommission,
      referenceNo: `BL-${Date.now().toString().slice(-6)}`,
      customerName: accountNo.trim(),
      itemsSummary: `${activeBiller.name} ₱${amt.toFixed(2)} + Fee ₱${activeBiller.serviceFee}`,
    });
    setAccountNo('');
    setBillAmount('');
    setActiveReceipt({ transaction: tx });
  };

  const handleSubmitQr = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(qrAmount) || 0;
    const fee = Number(qrFee) || 0;
    if (amt <= 0) return;
    const tx = await recordDigitalService({
      txType: 'qr_cashin',
      title: `${qrWallet === 'gcash' ? 'GCash' : 'Maya'} QR / Cash-In`,
      paymentMethod: qrWallet,
      totalAmount: amt + fee,
      commissionEarned: fee,
      referenceNo: qrRef,
      customerName: 'Suki Digital Service',
      itemsSummary: `${qrWallet.toUpperCase()} ₱${amt.toFixed(2)} + Komisyon ₱${fee.toFixed(2)}`,
    });
    setActiveReceipt({ transaction: tx });
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                GCash / Maya QR, E-Load at Bayad Bills
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Dagdag kita sa bawat transaksyon · GCash: {profile.gcashNumber || 'Hindi pa nakalagay'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-100">
            <div>
              <p className="text-xs text-slate-500">Kabuuang Kita (Komisyon)</p>
              <p className="mt-0.5 font-mono text-lg sm:text-xl font-bold text-emerald-600 tabular-nums">
                ₱{commissionStats.totalCommission.toFixed(2)}
              </p>
            </div>
            <div className="border-l border-slate-100 pl-3">
              <p className="text-xs text-slate-500">Kabuuang Volume</p>
              <p className="mt-0.5 font-mono text-lg sm:text-xl font-bold text-slate-900 tabular-nums">
                ₱{commissionStats.totalVolume.toFixed(0)}
              </p>
            </div>
            <div className="border-l border-slate-100 pl-3">
              <p className="text-xs text-slate-500">Transaksyon</p>
              <p className="mt-0.5 font-mono text-lg sm:text-xl font-bold text-blue-600 tabular-nums">
                {commissionStats.digitalTxs.length}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white overflow-hidden relative min-h-[140px]">
          {!imgFailed ? (
            <img
              src="/src/assets/images/gcash_counter_qr_1797308295184.jpg"
              alt="Tindahan counter na may GCash QR standee"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-36 lg:h-full object-cover"
            />
          ) : (
            <div className="w-full h-full min-h-[140px] bg-gradient-to-br from-blue-50 to-emerald-50 flex flex-col items-center justify-center p-4 text-center">
              <QrCode className="w-8 h-8 text-blue-600 mb-2" />
              <p className="text-xs font-semibold text-slate-800">Tumatanggap ng GCash at Maya QR</p>
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-3">
            <p className="text-xs font-semibold text-white">
              Tumatanggap ng GCash at Maya QR sa counter
            </p>
          </div>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1 rounded-2xl bg-slate-200/70 max-w-2xl">
        {[
          { id: 'eload' as ServiceTab, label: 'E-Load', icon: Smartphone },
          { id: 'bills' as ServiceTab, label: 'Bayad Bills', icon: Receipt },
          { id: 'qr' as ServiceTab, label: 'QR Singil', icon: QrCode },
          { id: 'tracker' as ServiceTab, label: 'GCash Tracker', icon: Activity },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[44px] rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'tracker' ? (
        !capabilities.hasGcashTracker ? (
          <PlanUpgradePrompt
            requiredPlan="Premium"
            featureTitle="GCash Tracker at Komisyon Ledger"
            description="Subaybayan ang lahat ng pumasok at lumabas na pera sa GCash ng tindahan, netong balanse, at kabuuang kita sa cash-in at QR."
          />
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono tabular-nums">
              <div className="bg-white border border-slate-200 rounded-2xl p-4">
                <p className="text-xs font-sans text-slate-500">Pumasok sa GCash</p>
                <p className="mt-1 text-xl font-bold text-blue-600">
                  ₱{gcashTrackerStats.gcashInflow.toFixed(2)}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-4">
                <p className="text-xs font-sans text-slate-500">Lumabas (Gastos GCash)</p>
                <p className="mt-1 text-xl font-bold text-rose-600">
                  ₱{gcashTrackerStats.gcashOutExpenses.toFixed(2)}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-4">
                <p className="text-xs font-sans text-slate-500">Netong Balanse sa GCash</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  ₱{gcashTrackerStats.netGcashBalance.toFixed(2)}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-4">
                <p className="text-xs font-sans text-slate-500">Kita sa GCash Komisyon</p>
                <p className="mt-1 text-xl font-bold text-emerald-600">
                  ₱{gcashTrackerStats.gcashCommission.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                Lahat ng GCash Transaksyon ({gcashTrackerStats.gcashInTxs.length})
              </h3>
              {gcashTrackerStats.gcashInTxs.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">Wala pang GCash transaksyon.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {gcashTrackerStats.gcashInTxs.map((tx) => (
                    <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{tx.title}</p>
                        <p className="text-xs text-slate-500 truncate">
                          {tx.customerName} · Ref: {tx.referenceNo} ·{' '}
                          {new Date(tx.createdAtMs).toLocaleDateString('tl-PH', {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <div className="text-right font-mono tabular-nums">
                          <p className="text-sm font-bold text-blue-700">+₱{tx.totalAmount.toFixed(2)}</p>
                          {tx.commissionEarned > 0 && (
                            <p className="text-[11px] text-emerald-600 font-semibold">
                              Kita ₱{tx.commissionEarned.toFixed(2)}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveReceipt({ transaction: tx })}
                          className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          Resibo
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5">
            {tab === 'eload' && (
              <form onSubmit={(e) => void handleSubmitEload(e)} className="space-y-4">
                <div>
                  <p className="text-xs font-semibold text-slate-600 mb-2">Piliin ang Network</p>
                  <div className="flex flex-wrap gap-2">
                    {(['Globe', 'Smart', 'TNT', 'DITO', 'GOMO'] as const).map((net) => (
                      <button
                        key={net}
                        type="button"
                        onClick={() => handleNetworkChange(net)}
                        className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-semibold transition-colors ${
                          network === net
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {net}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Numero ng Cellphone ng Suki
                  </label>
                  <input
                    required
                    type="tel"
                    value={mobileNo}
                    onChange={(e) => setMobileNo(e.target.value)}
                    placeholder="0917 000 0000"
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-600 mb-2">Piliin ang Load Promo</p>
                  <div className="space-y-2">
                    {promosForNetwork.map((promo) => {
                      const selected = activePromo?.id === promo.id;
                      return (
                        <button
                          key={promo.id}
                          type="button"
                          onClick={() => setSelectedPromoId(promo.id)}
                          className={`w-full min-h-[52px] rounded-xl border p-3 text-left flex items-center justify-between gap-3 transition-colors ${
                            selected
                              ? 'border-blue-600 bg-blue-50/60'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{promo.name}</p>
                            <p className="text-xs text-slate-500 font-mono tabular-nums">
                              Bayad ng suki: ₱{promo.customerPay} · Kita ng tindahan: ₱{promo.commission}
                            </p>
                          </div>
                          <span className="font-mono text-sm font-bold text-blue-700 tabular-nums">
                            ₱{promo.customerPay}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-600 mb-2">Ibinayad ng Suki</p>
                  <div className="grid grid-cols-3 gap-2">
                    {(['cash', 'gcash', 'maya'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setLoadPayMethod(m)}
                        className={`min-h-[44px] rounded-xl border text-xs font-semibold uppercase ${
                          loadPayMethod === m
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                {activePromo && (
                  <button
                    type="submit"
                    className="w-full min-h-[48px] rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2"
                  >
                    <Check className="w-4 h-4" />
                    <span>
                      Ipadala ang Load (₱{activePromo.customerPay} · Kita ₱{activePromo.commission})
                    </span>
                  </button>
                )}
              </form>
            )}

            {tab === 'bills' && (
              <form onSubmit={(e) => void handleSubmitBill(e)} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Piliin ang Biller
                  </label>
                  <select
                    value={selectedBillerId}
                    onChange={(e) => setSelectedBillerId(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {BILLERS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.category}) — Fee ₱{b.serviceFee} · Kita ₱{b.storeCommission}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Account Number / CAN
                  </label>
                  <input
                    required
                    value={accountNo}
                    onChange={(e) => setAccountNo(e.target.value)}
                    placeholder={`hal. ${activeBiller.sampleAccount}`}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Halaga ng Bill (₱)
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="1"
                    value={billAmount}
                    onChange={(e) => setBillAmount(e.target.value)}
                    placeholder="1500"
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 font-mono text-base font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-600 mb-2">Paraan ng Bayad ng Suki</p>
                  <div className="grid grid-cols-3 gap-2">
                    {(['cash', 'gcash', 'maya'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setBillPayMethod(m)}
                        className={`min-h-[44px] rounded-xl border text-xs font-semibold uppercase ${
                          billPayMethod === m
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1 font-mono tabular-nums">
                  <div className="flex justify-between text-slate-600">
                    <span>Convenience Fee:</span>
                    <span>₱{activeBiller.serviceFee.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Kita ng Tindahan:</span>
                    <span>₱{activeBiller.storeCommission.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-900 font-bold text-sm pt-1 border-t border-slate-200">
                    <span>Kabuuan na Babayaran:</span>
                    <span>₱{((Number(billAmount) || 0) + activeBiller.serviceFee).toFixed(2)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[48px] rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 transition-colors"
                >
                  Kumpirmahin ang Bayad Bills
                </button>
              </form>
            )}

            {tab === 'qr' && (
              <form onSubmit={(e) => void handleSubmitQr(e)} className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setQrWallet('gcash')}
                    className={`min-h-[44px] rounded-xl border text-sm font-bold flex items-center justify-center gap-2 ${
                      qrWallet === 'gcash'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    <Wallet className="w-4 h-4" />
                    <span>GCash QR</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrWallet('maya')}
                    className={`min-h-[44px] rounded-xl border text-sm font-bold flex items-center justify-center gap-2 ${
                      qrWallet === 'maya'
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    <Wallet className="w-4 h-4" />
                    <span>Maya QR</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Halaga (₱)
                    </label>
                    <input
                      required
                      type="number"
                      min="1"
                      value={qrAmount}
                      onChange={(e) => setQrAmount(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 font-mono text-base font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Patong / Komisyon (₱)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={qrFee}
                      onChange={(e) => setQrFee(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 font-mono text-base font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex flex-col items-center text-center">
                  <p className="text-xs font-semibold text-slate-700 mb-2">
                    {profile.storeName} ·{' '}
                    {qrWallet === 'gcash' ? profile.gcashNumber : profile.mayaNumber}
                  </p>
                  <QrCodeSvg
                    value={`SARISNAP:${qrWallet.toUpperCase()}:${qrAmount}:${qrRef}`}
                    size={176}
                    accentColor={qrWallet === 'gcash' ? '#0052CC' : '#065F46'}
                  />
                  <p className="mt-2.5 font-mono text-xs text-slate-600 tabular-nums">
                    Kabuuan: ₱{((Number(qrAmount) || 0) + (Number(qrFee) || 0)).toFixed(2)} · Ref: {qrRef}
                  </p>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[48px] rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition-colors"
                >
                  Itala ang Natanggap na QR Payment
                </button>
              </form>
            )}
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Pinakahuling Digital Transaksyon</h3>
            {commissionStats.digitalTxs.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">Wala pang e-load o bills payment.</p>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[440px] overflow-y-auto">
                {commissionStats.digitalTxs.slice(0, 20).map((tx) => (
                  <div key={tx.id} className="py-3 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">{tx.title}</p>
                      <p className="text-xs text-slate-500 truncate">{tx.itemsSummary}</p>
                      <p className="text-[11px] text-slate-400 font-mono">
                        {tx.referenceNo} · {tx.paymentMethod.toUpperCase()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="text-right">
                        <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                          ₱{tx.totalAmount.toFixed(2)}
                        </p>
                        {tx.commissionEarned > 0 && (
                          <p className="font-mono text-[11px] font-semibold text-emerald-600 tabular-nums">
                            +₱{tx.commissionEarned.toFixed(2)} kita
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveReceipt({ transaction: tx })}
                        className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Resibo
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <CustomerReceiptModal receipt={activeReceipt} onClose={() => setActiveReceipt(null)} />
    </div>
  );
};
