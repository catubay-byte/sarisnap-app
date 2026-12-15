import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  BarChart3,
  Calendar,
  Check,
  Lock,
  Minus,
  PackagePlus,
  Plus,
  QrCode,
  Receipt,
  Search,
  ShoppingBag,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  CartItem,
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  PaymentMethod,
  PRODUCT_CATEGORIES,
  ProductCategory,
} from '../types/sukipay';
import { addDaysIso, getLocalTodayIso } from '../utils/utangAlerts';
import { BirSalesReportPanel } from './BirSalesReportPanel';
import { CustomerReceiptModal, ReceiptPayload } from './CustomerReceiptModal';
import { PlanUpgradePrompt } from './PlanUpgradePrompt';
import { QrCodeSvg } from './QrCodeSvg';
import { SignaturePad } from './SignaturePad';

type PosSubTab = 'counter' | 'expenses' | 'reports';

interface PosScreenProps {
  onManageProducts?: () => void;
}

export const PosScreen: React.FC<PosScreenProps> = ({ onManageProducts }) => {
  const {
    products,
    suki,
    transactions,
    expenses,
    staff,
    activeStaff,
    setActiveStaffId,
    profile,
    capabilities,
    completePosCheckout,
    addExpense,
    removeExpense,
    requestOpenSubscriptionModal,
  } = useStore();

  const [subTab, setSubTab] = useState<PosSubTab>('counter');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Lahat' | ProductCategory>('Lahat');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [cashTendered, setCashTendered] = useState<string>('');
  const [selectedSukiId, setSelectedSukiId] = useState<string>(suki[0]?.id || '');
  const [utangPayDate, setUtangPayDate] = useState<string>(() => addDaysIso(7));
  const [utangSignature, setUtangSignature] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [qrRef] = useState(() => `SP-${Date.now().toString().slice(-6)}`);
  const [activeReceipt, setActiveReceipt] = useState<ReceiptPayload | null>(null);

  // Expense form state
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Kuryente at Tubig');
  const [expAmount, setExpAmount] = useState('');
  const [expMethod, setExpMethod] = useState<'cash' | 'gcash' | 'maya'>('cash');
  const [expNote, setExpNote] = useState('');

  const visibleProducts = useMemo(() => {
    if (capabilities.hasFullInventory) return products;
    return products.slice(0, capabilities.maxProducts);
  }, [products, capabilities.hasFullInventory, capabilities.maxProducts]);

  const todayStats = useMemo(() => {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const startMs = startOfDay.getTime();

    const todays = transactions.filter((t) => t.createdAtMs >= startMs);
    const totalSales = todays
      .filter((t) => t.paymentMethod !== 'utang')
      .reduce((sum, t) => sum + t.totalAmount, 0);
    const totalCommission = todays.reduce((sum, t) => sum + t.commissionEarned, 0);
    const digitalTotal = todays
      .filter((t) => t.paymentMethod === 'gcash' || t.paymentMethod === 'maya')
      .reduce((sum, t) => sum + t.totalAmount, 0);
    const todayExpenses = expenses
      .filter((e) => e.createdAtMs >= startMs)
      .reduce((sum, e) => sum + e.amount, 0);

    return { totalSales, totalCommission, digitalTotal, todayExpenses, count: todays.length };
  }, [transactions, expenses]);

  const totalExpenses = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount, 0),
    [expenses]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleProducts.filter((p) => {
      const matchCat = selectedCategory === 'Lahat' || p.category === selectedCategory;
      const matchText =
        !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
      return matchCat && matchText;
    });
  }, [visibleProducts, search, selectedCategory]);

  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [cart]
  );

  const cartItemCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const addToCart = (productId: string) => {
    const product = visibleProducts.find((p) => p.id === productId);
    if (!product || product.stock <= 0) return;

    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === productId);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((i) =>
          i.product.id === productId ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateCartQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) return item;
          const maxStock = visibleProducts.find((p) => p.id === productId)?.stock ?? item.product.stock;
          const nextQty = Math.min(maxStock, item.quantity + delta);
          return { ...item, quantity: nextQty };
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const selectedSuki = useMemo(
    () => suki.find((s) => s.id === selectedSukiId),
    [suki, selectedSukiId]
  );

  const numericTendered = Number(cashTendered) || 0;
  const sukli = Math.max(0, numericTendered - cartTotal);
  const canConfirmCash = paymentMethod !== 'cash' || numericTendered === 0 || numericTendered >= cartTotal;
  const canConfirmUtang =
    paymentMethod !== 'utang' ||
    (capabilities.hasUtang &&
      Boolean(selectedSukiId) &&
      Boolean(utangPayDate) &&
      (!capabilities.hasUtangSignature || Boolean(utangSignature)));

  const handleSelectSuki = (id: string) => {
    setSelectedSukiId(id);
    const found = suki.find((s) => s.id === id);
    const todayIso = getLocalTodayIso();
    if (found?.dueDate && found.dueDate >= todayIso) {
      setUtangPayDate(found.dueDate);
    }
  };

  const handleCheckout = async () => {
    if (cart.length === 0 || isSubmitting || !canConfirmCash || !canConfirmUtang) return;
    setIsSubmitting(true);
    try {
      const refCode =
        paymentMethod === 'cash'
          ? `CS-${Date.now().toString().slice(-6)}`
          : paymentMethod === 'gcash'
            ? `GC-${qrRef}`
            : paymentMethod === 'maya'
              ? `MY-${qrRef}`
              : `UT-${Date.now().toString().slice(-6)}`;

      const soldItems = [...cart];
      const tendered = numericTendered;
      const change = tendered >= cartTotal ? tendered - cartTotal : 0;
      const savedPayDate = paymentMethod === 'utang' ? utangPayDate : undefined;
      const savedSignature =
        paymentMethod === 'utang' && capabilities.hasUtangSignature ? utangSignature : undefined;

      const tx = await completePosCheckout({
        cart: soldItems,
        paymentMethod,
        referenceNo: refCode,
        sukiId: paymentMethod === 'utang' ? selectedSukiId : undefined,
        expectedPayDate: savedPayDate,
        signatureDataUrl: savedSignature,
      });
      setCart([]);
      setCashTendered('');
      setUtangSignature('');
      setUtangPayDate(addDaysIso(7));
      setCheckoutOpen(false);
      setActiveReceipt({
        transaction: tx,
        items: soldItems,
        cashTendered: paymentMethod === 'cash' && tendered > 0 ? tendered : undefined,
        changeAmount: paymentMethod === 'cash' && change > 0 ? change : undefined,
        expectedPayDate: savedPayDate,
        signatureDataUrl: savedSignature,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(expAmount);
    if (!expTitle.trim() || !amt || amt <= 0) return;
    await addExpense({
      title: expTitle,
      category: expCategory,
      amount: amt,
      paymentMethod: expMethod,
      note: expNote,
    });
    setExpTitle('');
    setExpAmount('');
    setExpNote('');
  };

  const renderCheckoutBody = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">Basket ng Benta</h3>
          <p className="text-xs text-slate-500 tabular-nums">
            {cartItemCount} piraso · Kabuuan ₱{cartTotal.toFixed(2)}
          </p>
        </div>
        {cart.length > 0 && (
          <button
            type="button"
            onClick={() => setCart([])}
            className="min-h-[40px] px-2.5 text-xs font-medium text-slate-500 hover:text-rose-600 transition-colors inline-flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Burahin</span>
          </button>
        )}
      </div>

      {capabilities.hasStaffAccounts && staff.some((s) => s.active) && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
          <span className="text-xs font-semibold text-slate-600 inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-emerald-600" />
            <span>Kahera:</span>
          </span>
          <select
            value={activeStaff?.id || ''}
            onChange={(e) => setActiveStaffId(e.target.value)}
            className="text-xs font-bold text-slate-900 bg-transparent focus:outline-none"
          >
            {staff
              .filter((s) => s.active)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.role})
                </option>
              ))}
          </select>
        </div>
      )}

      {cart.length === 0 ? (
        <div className="py-10 text-center">
          <ShoppingBag className="w-9 h-9 text-slate-300 mx-auto" />
          <p className="mt-2 text-sm font-medium text-slate-700">Walang laman ang basket</p>
          <p className="mt-1 text-xs text-slate-500">
            Pindutin ang paninda sa kaliwa para idagdag dito.
          </p>
        </div>
      ) : (
        <>
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 pr-1">
            {cart.map((item) => (
              <div key={item.product.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-900 truncate">{item.product.name}</p>
                  <p className="text-xs text-slate-500 font-mono tabular-nums">
                    ₱{item.product.price.toFixed(2)} x {item.quantity} = ₱
                    {(item.product.price * item.quantity).toFixed(2)}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Bawasan ang ${item.product.name}`}
                    onClick={() => updateCartQty(item.product.id, -1)}
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-700 hover:bg-slate-100"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-7 text-center font-mono text-sm font-semibold tabular-nums">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    aria-label={`Dagdagan ang ${item.product.name}`}
                    onClick={() => updateCartQty(item.product.id, 1)}
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-700 hover:bg-slate-100"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-200">
            <p className="text-xs font-semibold text-slate-600 mb-2">Paraan ng Bayad</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2">
              {[
                { id: 'cash' as PaymentMethod, label: 'Cash', icon: Banknote, enabled: true },
                { id: 'gcash' as PaymentMethod, label: 'GCash QR', icon: QrCode, enabled: true },
                { id: 'maya' as PaymentMethod, label: 'Maya QR', icon: QrCode, enabled: true },
                {
                  id: 'utang' as PaymentMethod,
                  label: capabilities.hasUtang ? 'Utang Suki' : 'Utang (Standard)',
                  icon: UserCheck,
                  enabled: capabilities.hasUtang,
                },
              ].map((m) => {
                const Icon = m.icon;
                const active = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={!m.enabled}
                    onClick={() => setPaymentMethod(m.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors whitespace-nowrap disabled:opacity-45 ${
                      active
                        ? m.id === 'gcash'
                          ? 'bg-blue-600 text-white border-blue-600'
                          : m.id === 'utang'
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {paymentMethod === 'cash' && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-slate-700">Ibinigay na Cash (₱)</label>
                <input
                  type="number"
                  inputMode="decimal"
                  placeholder={cartTotal.toFixed(0)}
                  value={cashTendered}
                  onChange={(e) => setCashTendered(e.target.value)}
                  className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-right font-mono text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[cartTotal, 50, 100, 500, 1000].map((amt, idx) => (
                  <button
                    key={`${amt}-${idx}`}
                    type="button"
                    onClick={() => setCashTendered(String(amt))}
                    className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-mono font-medium text-slate-700 hover:bg-slate-100"
                  >
                    {idx === 0 ? 'Eksakto' : `₱${amt}`}
                  </button>
                ))}
              </div>
              {numericTendered > 0 && (
                <div className="flex items-center justify-between pt-1 border-t border-slate-200 text-sm">
                  <span className="font-medium text-slate-600">Sukli:</span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      numericTendered < cartTotal ? 'text-rose-600' : 'text-emerald-700'
                    }`}
                  >
                    {numericTendered < cartTotal
                      ? `Kulang pa ng ₱${(cartTotal - numericTendered).toFixed(2)}`
                      : `₱${sukli.toFixed(2)}`}
                  </span>
                </div>
              )}
            </div>
          )}

          {(paymentMethod === 'gcash' || paymentMethod === 'maya') && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex flex-col items-center text-center">
              <p className="text-xs font-semibold text-slate-800 mb-2">
                {paymentMethod === 'gcash'
                  ? `Ipa-scan sa GCash · ${profile.gcashNumber || 'Walang numero'}`
                  : `Ipa-scan sa Maya · ${profile.mayaNumber || 'Walang numero'}`}
              </p>
              <QrCodeSvg
                value={`SARISNAP:${paymentMethod.toUpperCase()}:${profile.storeName}:${cartTotal.toFixed(2)}:${qrRef}`}
                size={150}
                accentColor={paymentMethod === 'gcash' ? '#0052CC' : '#065F46'}
              />
              <p className="mt-2 font-mono text-xs text-slate-600 tabular-nums">
                Halaga: ₱{cartTotal.toFixed(2)} · Ref: {qrRef}
              </p>
            </div>
          )}

          {paymentMethod === 'utang' && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 space-y-3">
              <div className="rounded-lg bg-white/80 border border-amber-200 p-2.5 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-[11px] text-amber-950 space-y-1">
                  <p className="font-semibold">
                    {capabilities.hasUtangSignature
                      ? 'Paalala kay May-ari: Mag-ingat sa pagpapautang. Siguraduhing malinaw ang petsa ng bayad at papirmahin muna ang suki.'
                      : 'Paalala kay May-ari: Mag-ingat sa pagpapautang. Siguraduhing malinaw ang petsa ng bayad.'}
                  </p>
                  {selectedSuki &&
                    selectedSuki.creditLimit > 0 &&
                    selectedSuki.totalUtang + cartTotal > selectedSuki.creditLimit && (
                      <p className="font-bold text-rose-700">
                        Babala: Lalampas na sa credit limit ni {selectedSuki.name} (Limit: ₱{selectedSuki.creditLimit.toFixed(0)}, magiging ₱{(selectedSuki.totalUtang + cartTotal).toFixed(2)}).
                      </p>
                    )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-amber-900 mb-1">
                  Piliin ang Suki na Uutang
                </label>
                {suki.length === 0 ? (
                  <p className="text-xs text-amber-800">
                    Wala pang suki sa listahan. Magdagdag muna sa Utang tab.
                  </p>
                ) : (
                  <select
                    value={selectedSukiId}
                    onChange={(e) => handleSelectSuki(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-amber-300 bg-white px-3 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    {suki.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} (Utang ngayon: ₱{s.totalUtang.toFixed(0)})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {suki.length > 0 && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-amber-900 inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-amber-700" />
                      <span>Inaasahang Petsa ng Bayad *</span>
                    </label>
                    <input
                      required
                      type="date"
                      min={getLocalTodayIso()}
                      value={utangPayDate}
                      onChange={(e) => setUtangPayDate(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl border border-amber-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { days: 3, label: '+3 Araw' },
                        { days: 7, label: '+7 Araw' },
                        { days: 15, label: '+15 Araw' },
                      ].map((opt) => (
                        <button
                          key={opt.days}
                          type="button"
                          onClick={() => setUtangPayDate(addDaysIso(opt.days))}
                          className="min-h-[30px] px-2.5 rounded-lg border border-amber-200 bg-white text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {capabilities.hasUtangSignature ? (
                    <SignaturePad
                      value={utangSignature}
                      onChange={setUtangSignature}
                      signerName={selectedSuki?.name}
                    />
                  ) : (
                    <div className="rounded-xl border border-amber-200 bg-white p-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <Lock className="w-3.5 h-3.5 text-slate-600 shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-slate-800">
                            Pirma ng Umuutang (Premium Plan)
                          </p>
                          <p className="text-[10px] text-slate-500">
                            I-unlock ang pirma sa app sa Premium Plan (₱129/buwan).
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setCheckoutOpen(false);
                          requestOpenSubscriptionModal();
                        }}
                        className="min-h-[30px] px-2.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700 shrink-0"
                      >
                        Upgrade
                      </button>
                    </div>
                  )}

                  {(!utangPayDate || (capabilities.hasUtangSignature && !utangSignature)) && (
                    <p className="text-[11px] font-medium text-amber-900">
                      {capabilities.hasUtangSignature
                        ? 'Kailangan ng petsa ng bayad at pirma ng suki bago mailista ang utang.'
                        : 'Kailangan ng inaasahang petsa ng bayad bago mailista ang utang.'}
                    </p>
                  )}
                </>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={isSubmitting || !canConfirmCash || !canConfirmUtang}
            onClick={() => void handleCheckout()}
            className="w-full min-h-[48px] rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>
              {paymentMethod === 'utang'
                ? `Ilista ang Utang (₱${cartTotal.toFixed(2)})`
                : `Kumpirmahin ang Bayad (₱${cartTotal.toFixed(2)})`}
            </span>
          </button>
        </>
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Top Daily Summary Row */}
      <section className="grid grid-cols-3 gap-3 bg-white border border-slate-200 rounded-2xl p-4 print:hidden">
        <div>
          <p className="text-xs text-slate-500">Benta Ngayon</p>
          <p className="mt-0.5 font-mono text-lg sm:text-xl font-bold text-slate-900 tabular-nums">
            ₱{todayStats.totalSales.toFixed(0)}
          </p>
        </div>
        <div className="border-l border-slate-100 pl-3">
          <p className="text-xs text-slate-500">GCash / Maya</p>
          <p className="mt-0.5 font-mono text-lg sm:text-xl font-bold text-blue-600 tabular-nums">
            ₱{todayStats.digitalTotal.toFixed(0)}
          </p>
        </div>
        <div className="border-l border-slate-100 pl-3">
          <p className="text-xs text-slate-500">Gastos Ngayon</p>
          <p className="mt-0.5 font-mono text-lg sm:text-xl font-bold text-amber-700 tabular-nums">
            ₱{todayStats.todayExpenses.toFixed(0)}
          </p>
        </div>
      </section>

      {/* Sub-navigation: POS Counter | Gastos (Basic+) | Mga Ulat (Standard+) */}
      <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-slate-200/70 max-w-xl print:hidden">
        {[
          { id: 'counter' as PosSubTab, label: 'POS Counter', icon: ShoppingBag },
          { id: 'expenses' as PosSubTab, label: 'Gastos', icon: Receipt },
          { id: 'reports' as PosSubTab, label: 'Ulat at BIR', icon: BarChart3 },
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`min-h-[42px] rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {subTab === 'counter' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Product Catalog */}
          <div className="lg:col-span-8 space-y-4">
            {!capabilities.hasFullInventory && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
                Naka-Free Plan ka (unang 5 paninda lang ang aktibo sa POS). Mag-upgrade sa Plan Basic (₱49/buwan) para sa lahat ng paninda.
              </div>
            )}

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Maghanap ng paninda (hal. Canton, Sardinas, Coke)..."
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              {onManageProducts && (
                <button
                  type="button"
                  onClick={onManageProducts}
                  className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <PackagePlus className="w-4 h-4 text-emerald-700" />
                  <span className="hidden sm:inline">Dagdag / I-update</span>
                  <span className="sm:hidden">Paninda</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {(['Lahat', ...PRODUCT_CATEGORIES] as const).map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {filteredProducts.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                <p className="text-sm font-medium text-slate-700">Walang nahanap na paninda.</p>
                <p className="mt-1 text-xs text-slate-500">
                  Subukan ang ibang salita o magdagdag ng paninda sa Paninda tab.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {filteredProducts.map((product) => {
                  const inCartQty =
                    cart.find((c) => c.product.id === product.id)?.quantity || 0;
                  const outOfStock = product.stock <= 0;
                  const lowStock = !outOfStock && product.stock <= product.minStock;

                  return (
                    <button
                      key={product.id}
                      type="button"
                      disabled={outOfStock}
                      onClick={() => addToCart(product.id)}
                      className={`relative text-left rounded-2xl border p-3.5 transition-all active:scale-[0.98] min-h-[112px] flex flex-col justify-between ${
                        outOfStock
                          ? 'border-slate-200 bg-slate-100 opacity-60 cursor-not-allowed'
                          : inCartQty > 0
                            ? 'border-emerald-500 bg-emerald-50/40'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div>
                        <p className="text-xs text-slate-500 truncate">{product.category}</p>
                        <h3 className="mt-0.5 text-sm font-semibold text-slate-900 line-clamp-2 leading-snug">
                          {product.name}
                        </h3>
                      </div>

                      <div className="mt-3 flex items-end justify-between gap-2">
                        <div>
                          <p className="font-mono text-base font-bold text-slate-900 tabular-nums">
                            ₱{product.price.toFixed(2)}
                          </p>
                          <p
                            className={`text-[11px] font-medium tabular-nums ${
                              outOfStock
                                ? 'text-rose-600'
                                : lowStock
                                  ? 'text-amber-700'
                                  : 'text-slate-500'
                            }`}
                          >
                            {outOfStock
                              ? 'Ubos na'
                              : lowStock
                                ? `Paubos: ${product.stock} ${product.unit}`
                                : `${product.stock} ${product.unit}`}
                          </p>
                        </div>

                        {inCartQty > 0 ? (
                          <span className="h-7 min-w-[28px] px-2 rounded-lg bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center tabular-nums">
                            {inCartQty}
                          </span>
                        ) : (
                          <span className="h-7 w-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
                            <Plus className="w-4 h-4" />
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Recent POS & Payment Receipts */}
            {transactions.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    Mga Pinakahuling Resibo ng Suki
                  </h3>
                  <span className="text-xs text-slate-500">
                    Pinakabagong {Math.min(6, transactions.length)} benta
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  {transactions.slice(0, 6).map((tx) => (
                    <div key={tx.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">{tx.title}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {tx.customerName} · {tx.paymentMethod.toUpperCase()} · {tx.referenceNo}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="font-mono text-xs font-bold text-slate-900 tabular-nums">
                          ₱{tx.totalAmount.toFixed(2)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveReceipt({ transaction: tx })}
                          className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          <span>Resibo</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Desktop Sticky Basket */}
          <aside className="hidden lg:block lg:col-span-4 sticky top-20 rounded-2xl border border-slate-200 bg-white p-5">
            {renderCheckoutBody()}
          </aside>
        </div>
      )}

      {/* EXPENSES TAB (Plan Basic ₱49+) */}
      {subTab === 'expenses' && (
        !capabilities.hasExpenses ? (
          <PlanUpgradePrompt
            requiredPlan="Basic"
            featureTitle="Listahan ng Gastos ng Tindahan"
            description="Itala ang araw-araw na gastos sa kuryente, pamasahe, supot, at renta para makita ang totoong kita ng iyong tindahan."
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={(e) => void handleAddExpense(e)}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
            >
              <h3 className="text-base font-bold text-slate-900">Magtala ng Gastos</h3>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ano ang Pinagkagastusan?
                </label>
                <input
                  required
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  placeholder="hal. Yelo, Plastic Bags, Kuryente"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kategorya
                  </label>
                  <select
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Halaga (₱)
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    step="0.01"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    placeholder="150"
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 font-mono text-sm font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Pinanggalingan ng Pera
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['cash', 'gcash', 'maya'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setExpMethod(m)}
                      className={`min-h-[40px] rounded-xl border text-xs font-semibold uppercase ${
                        expMethod === m
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tala (Opsyonal)
                </label>
                <input
                  value={expNote}
                  onChange={(e) => setExpNote(e.target.value)}
                  placeholder="Dagdag na detalye..."
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 transition-colors"
              >
                I-save ang Gastos
              </button>
            </form>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">Listahan ng mga Gastos</h3>
                <p className="font-mono text-sm font-bold text-amber-700 tabular-nums">
                  Kabuuan: ₱{totalExpenses.toFixed(2)}
                </p>
              </div>
              {expenses.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">Wala pang nakalistang gastos.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {expenses.map((exp) => (
                    <div key={exp.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">{exp.title}</p>
                        <p className="text-xs text-slate-500">
                          {exp.category} · {exp.paymentMethod.toUpperCase()} ·{' '}
                          {new Date(exp.createdAtMs).toLocaleDateString('tl-PH', {
                            month: 'short',
                            day: 'numeric',
                          })}
                          {exp.note ? ` · ${exp.note}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-sm font-bold text-rose-700 tabular-nums">
                          -₱{exp.amount.toFixed(2)}
                        </span>
                        <button
                          type="button"
                          aria-label={`Burahin ang ${exp.title}`}
                          onClick={() => void removeExpense(exp.id)}
                          className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 flex items-center justify-center text-slate-500 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )
      )}

      {/* REPORTS TAB (Standard Plan ₱79+) */}
      {subTab === 'reports' && (
        !capabilities.hasReports ? (
          <PlanUpgradePrompt
            requiredPlan="Standard"
            featureTitle="Mga Ulat ng Benta at BIR Tax Report"
            description="Tingnan ang buwanan, quarterly, at taunang buod ng benta, gastos, 3%/8%/12% VAT tax computation, at i-download o i-print ang BIR-ready CSV report."
          />
        ) : (
          <BirSalesReportPanel />
        )
      )}

      {/* Mobile Floating Checkout Trigger */}
      {subTab === 'counter' && cart.length > 0 && (
        <div className="lg:hidden fixed bottom-[72px] left-4 right-4 z-30">
          <button
            type="button"
            onClick={() => setCheckoutOpen(true)}
            className="w-full min-h-[48px] rounded-xl bg-emerald-600 px-4 py-3 text-white shadow-lg shadow-emerald-900/15 flex items-center justify-between active:scale-[0.98] transition-transform"
          >
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5" />
              <span className="text-sm font-bold tabular-nums">
                Tingnan ang Basket ({cartItemCount})
              </span>
            </div>
            <span className="font-mono text-base font-bold tabular-nums">
              ₱{cartTotal.toFixed(2)}
            </span>
          </button>
        </div>
      )}

      {/* Mobile Bottom Sheet Checkout */}
      {checkoutOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-sm"
          onClick={() => setCheckoutOpen(false)}
        >
          <div
            className="w-full max-h-[88vh] overflow-y-auto rounded-t-3xl bg-white p-5 pb-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto" />
              <button
                type="button"
                aria-label="Isara"
                onClick={() => setCheckoutOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderCheckoutBody()}
          </div>
        </div>
      )}

      <CustomerReceiptModal receipt={activeReceipt} onClose={() => setActiveReceipt(null)} />
    </div>
  );
};
