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
  const [trackerWallet, setTrackerWallet] = useState<'all' | 'cash' | 'gcash' | 'maya'>('all');
  const [imgFailed, setImgFailed] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<ReceiptPayload | null>(null);

  // E-Load state
  const [network, setNetwork] = useState<'Globe' | 'Smart' | 'TNT' | 'DITO' | 'GOMO'>('Globe');
  const [mobileNo, setMobileNo] = useState('');
  const [selectedPromoId, setSelectedPromoId] = useState(ELOAD_PROMOS[0].id);
  const [loadPayMethod, setLoadPayMethod] = useState<'cash' | 'gcash' | 'maya'>('cash');
  const [loadCashTendered, setLoadCashTendered] = useState('');

  // Bills state
  const [selectedBillerId, setSelectedBillerId] = useState(BILLERS[0].id);
  const [accountNo, setAccountNo] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billPayMethod, setBillPayMethod] = useState<'cash' | 'gcash' | 'maya'>('cash');
  const [billCashTendered, setBillCashTendered] = useState('');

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

  const walletTrackerStats = useMemo(() => {
    const computeWallet = (wallet: 'cash' | 'gcash' | 'maya') => {
      const txs = transactions.filter((t) => t.paymentMethod === wallet);
      const inflow = txs.reduce((s, t) => s + t.totalAmount, 0);
      const commission = txs.reduce((s, t) => s + t.commissionEarned, 0);
      const outExpenses = expenses
        .filter((e) => e.paymentMethod === wallet)
        .reduce((s, e) => s + e.amount, 0);
      const netBalance = inflow - outExpenses;
      return { txs, inflow, commission, outExpenses, netBalance };
    };

    const cash = computeWallet('cash');
    const gcash = computeWallet('gcash');
    const maya = computeWallet('maya');
    const allTxs = transactions.filter(
      (t) =>
        t.paymentMethod === 'cash' ||
        t.paymentMethod === 'gcash' ||
        t.paymentMethod === 'maya'
    );
    const totalInflow = cash.inflow + gcash.inflow + maya.inflow;
    const totalOutExpenses = cash.outExpenses + gcash.outExpenses + maya.outExpenses;
    const totalNetBalance = totalInflow - totalOutExpenses;
    const totalCommission = cash.commission + gcash.commission + maya.commission;

    return {
      cash,
      gcash,
      maya,
      allTxs,
      totalInflow,
      totalOutExpenses,
      totalNetBalance,
      totalCommission,
    };
  }, [transactions, expenses]);

  const handleNetworkChange = (net: typeof network) => {
    setNetwork(net);
    const first = ELOAD_PROMOS.find((p) => p.network === net);
    if (first) setSelectedPromoId(first.id);
  };

  const numericLoadTendered = Number(loadCashTendered) || 0;
  const loadTotal = activePromo?.customerPay || 0;
  const loadSukli = Math.max(0, numericLoadTendered - loadTotal);
  const canSubmitLoadCash =
    loadPayMethod !== 'cash' || numericLoadTendered === 0 || numericLoadTendered >= loadTotal;

  const billTotal = (Number(billAmount) || 0) + activeBiller.serviceFee;
  const numericBillTendered = Number(billCashTendered) || 0;
  const billSukli = Math.max(0, numericBillTendered - billTotal);
  const canSubmitBillCash =
    billPayMethod !== 'cash' || numericBillTendered === 0 || numericBillTendered >= billTotal;

  const handleSubmitEload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mobileNo.trim() || !activePromo || !canSubmitLoadCash) return;
    const tendered = loadPayMethod === 'cash' ? numericLoadTendered : 0;
    const change = tendered > activePromo.customerPay ? tendered - activePromo.customerPay : 0;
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
    setLoadCashTendered('');
    setActiveReceipt({
      transaction: tx,
      cashTendered: tendered > 0 ? tendered : undefined,
      changeAmount: change > 0 ? change : undefined,
    });
  };

  const handleSubmitBill = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(billAmount);
    if (!accountNo.trim() || !amt || amt <= 0 || !canSubmitBillCash) return;
    const total = amt + activeBiller.serviceFee;
    const tendered = billPayMethod === 'cash' ? numericBillTendered : 0;
    const change = tendered > total ? tendered - total : 0;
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
    setBillCashTendered('');
    setActiveReceipt({
      transaction: tx,
      cashTendered: tendered > 0 ? tendered : undefined,
      changeAmount: change > 0 ? change : undefined,
    });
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
                Dagdag kita sa bawat transaksyon · GCash: {profile.gcashNumber || 'Hindi pa nakalagay'} ·
                Maya: {profile.mayaNumber || 'Hindi pa nakalagay'}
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
          { id: 'tracker' as ServiceTab, label: 'Cash & Wallet', icon: Activity },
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
            featureTitle="Cash, GCash at Maya Tracker (Komisyon Ledger)"
            description="Subaybayan ang lahat ng pumasok at lumabas na pera sa Cash (Kaha), GCash, at Maya ng tindahan, netong balanse bawat isa, at kabuuang kita sa komisyon."
          />
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono tabular-nums">
              <div className="bg-white border border-slate-200 rounded-2xl p-4">
                <p className="text-xs font-sans text-slate-500">Pumasok (Cash + Wallet)</p>
                <p className="mt-1 text-xl font-bold text-blue-700">
                  ₱{walletTrackerStats.totalInflow.toFixed(2)}
                </p>
                <p className="mt-1 text-[11px] font-sans text-slate-500">
                  Cash ₱{walletTrackerStats.cash.inflow.toFixed(0)} · GCash ₱
                  {walletTrackerStats.gcash.inflow.toFixed(0)} · Maya ₱
                  {walletTrackerStats.maya.inflow.toFixed(0)}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-4">
                <p className="text-xs font-sans text-slate-500">Lumabas (Gastos)</p>
                <p className="mt-1 text-xl font-bold text-rose-600">
                  ₱{walletTrackerStats.totalOutExpenses.toFixed(2)}
                </p>
                <p className="mt-1 text-[11px] font-sans text-slate-500">
                  Cash ₱{walletTrackerStats.cash.outExpenses.toFixed(0)} · GCash ₱
                  {walletTrackerStats.gcash.outExpenses.toFixed(0)} · Maya ₱
                  {walletTrackerStats.maya.outExpenses.toFixed(0)}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-4">
                <p className="text-xs font-sans text-slate-500">Netong Balanse (Total)</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  ₱{walletTrackerStats.totalNetBalance.toFixed(2)}
                </p>
                <p className="mt-1 text-[11px] font-sans text-slate-500">
                  Cash ₱{walletTrackerStats.cash.netBalance.toFixed(0)} · GCash ₱
                  {walletTrackerStats.gcash.netBalance.toFixed(0)} · Maya ₱
                  {walletTrackerStats.maya.netBalance.toFixed(0)}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-4">
                <p className="text-xs font-sans text-slate-500">Kita sa Komisyon</p>
                <p className="mt-1 text-xl font-bold text-emerald-600">
                  ₱{walletTrackerStats.totalCommission.toFixed(2)}
                </p>
                <p className="mt-1 text-[11px] font-sans text-slate-500">
                  Cash ₱{walletTrackerStats.cash.commission.toFixed(0)} · GCash ₱
                  {walletTrackerStats.gcash.commission.toFixed(0)} · Maya ₱
                  {walletTrackerStats.maya.commission.toFixed(0)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono tabular-nums">
              <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="font-sans text-xs font-bold text-amber-950">Cash (Kaha)</p>
                  <p className="font-sans text-[11px] text-amber-800">
                    {walletTrackerStats.cash.txs.length} transaksyon · Gastos ₱
                    {walletTrackerStats.cash.outExpenses.toFixed(0)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-sans text-amber-800">Net Cash</p>
                  <p className="text-lg font-bold text-amber-950">
                    ₱{walletTrackerStats.cash.netBalance.toFixed(2)}
                  </p>
                </div>
              </div>
              <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="font-sans text-xs font-bold text-blue-900">GCash Wallet</p>
                  <p className="font-sans text-[11px] text-blue-700">
                    {walletTrackerStats.gcash.txs.length} transaksyon · Kita ₱
                    {walletTrackerStats.gcash.commission.toFixed(2)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-sans text-blue-700">Net Balance</p>
                  <p className="text-lg font-bold text-blue-900">
                    ₱{walletTrackerStats.gcash.netBalance.toFixed(2)}
                  </p>
                </div>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="font-sans text-xs font-bold text-emerald-900">Maya Wallet</p>
                  <p className="font-sans text-[11px] text-emerald-700">
                    {walletTrackerStats.maya.txs.length} transaksyon · Kita ₱
                    {walletTrackerStats.maya.commission.toFixed(2)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-sans text-emerald-700">Net Balance</p>
                  <p className="text-lg font-bold text-emerald-900">
                    ₱{walletTrackerStats.maya.netBalance.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>

            {(() => {
              const displayedTxs =
                trackerWallet === 'cash'
                  ? walletTrackerStats.cash.txs
                  : trackerWallet === 'gcash'
                    ? walletTrackerStats.gcash.txs
                    : trackerWallet === 'maya'
                      ? walletTrackerStats.maya.txs
                      : walletTrackerStats.allTxs;

              return (
                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">
                      Mga Transaksyon sa Cash, GCash at Maya ({displayedTxs.length})
                    </h3>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'all', label: 'Lahat' },
                          { id: 'cash', label: 'Cash' },
                          { id: 'gcash', label: 'GCash' },
                          { id: 'maya', label: 'Maya' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setTrackerWallet(opt.id)}
                          className={`min-h-[34px] px-3 rounded-lg border text-xs font-semibold transition-colors ${
                            trackerWallet === opt.id
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {displayedTxs.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4">
                      Wala pang naitalang transaksyon sa napiling paraan ng bayad.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {displayedTxs.map((tx) => {
                        const isCash = tx.paymentMethod === 'cash';
                        const isMaya = tx.paymentMethod === 'maya';
                        return (
                          <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                                    isCash
                                      ? 'bg-amber-100 text-amber-900'
                                      : isMaya
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-blue-100 text-blue-800'
                                  }`}
                                >
                                  {isCash ? 'Cash' : isMaya ? 'Maya' : 'GCash'}
                                </span>
                                <p className="text-xs font-bold text-slate-900 truncate">
                                  {tx.title}
                                </p>
                              </div>
                              <p className="mt-0.5 text-xs text-slate-500 truncate">
                                {tx.customerName} · Ref: {tx.referenceNo} ·{' '}
                                {new Date(tx.createdAtMs).toLocaleDateString('tl-PH', {
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </p>
                            </div>
                            <div className="flex items-center gap-2.5 shrink-0">
                              <div className="text-right font-mono tabular-nums">
                                <p
                                  className={`text-sm font-bold ${
                                    isCash
                                      ? 'text-slate-900'
                                      : isMaya
                                        ? 'text-emerald-700'
                                        : 'text-blue-700'
                                  }`}
                                >
                                  +₱{tx.totalAmount.toFixed(2)}
                                </p>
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
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}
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

                {loadPayMethod === 'cash' && activePromo && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-medium text-slate-700">
                        Ibinigay na Cash (Opsyonal, ₱)
                      </label>
                      <input
                        type="number"
                        inputMode="decimal"
                        placeholder={String(activePromo.customerPay)}
                        value={loadCashTendered}
                        onChange={(e) => setLoadCashTendered(e.target.value)}
                        className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-right font-mono text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[activePromo.customerPay, 50, 100, 200, 500].map((amt, idx) => (
                        <button
                          key={`${amt}-${idx}`}
                          type="button"
                          onClick={() => setLoadCashTendered(String(amt))}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-mono font-medium text-slate-700 hover:bg-slate-100"
                        >
                          {idx === 0 ? 'Eksakto' : `₱${amt}`}
                        </button>
                      ))}
                    </div>
                    {numericLoadTendered > 0 && (
                      <div className="flex items-center justify-between pt-1 border-t border-slate-200 text-xs">
                        <span className="font-medium text-slate-600">Sukli:</span>
                        <span
                          className={`font-mono font-bold tabular-nums ${
                            numericLoadTendered < loadTotal ? 'text-rose-600' : 'text-emerald-700'
                          }`}
                        >
                          {numericLoadTendered < loadTotal
                            ? `Kulang pa ng ₱${(loadTotal - numericLoadTendered).toFixed(2)}`
                            : `₱${loadSukli.toFixed(2)}`}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {activePromo && (
                  <button
                    type="submit"
                    disabled={!canSubmitLoadCash}
                    className="w-full min-h-[48px] rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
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

                {billPayMethod === 'cash' && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-medium text-slate-700">
                        Ibinigay na Cash (Opsyonal, ₱)
                      </label>
                      <input
                        type="number"
                        inputMode="decimal"
                        placeholder={billTotal > 0 ? billTotal.toFixed(0) : '0'}
                        value={billCashTendered}
                        onChange={(e) => setBillCashTendered(e.target.value)}
                        className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-right font-mono text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    {numericBillTendered > 0 && billTotal > 0 && (
                      <div className="flex items-center justify-between pt-1 border-t border-slate-200 text-xs">
                        <span className="font-medium text-slate-600">Sukli:</span>
                        <span
                          className={`font-mono font-bold tabular-nums ${
                            numericBillTendered < billTotal ? 'text-rose-600' : 'text-emerald-700'
                          }`}
                        >
                          {numericBillTendered < billTotal
                            ? `Kulang pa ng ₱${(billTotal - numericBillTendered).toFixed(2)}`
                            : `₱${billSukli.toFixed(2)}`}
                        </span>
                      </div>
                    )}
                  </div>
                )}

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
                    <span>₱{billTotal.toFixed(2)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!canSubmitBillCash}
                  className="w-full min-h-[48px] rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 disabled:opacity-50 transition-colors"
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
