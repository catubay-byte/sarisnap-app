import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  HandCoins,
  PlusCircle,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SukiCustomer } from '../types/sukipay';
import { PlanUpgradePrompt } from './PlanUpgradePrompt';

export const UtangScreen: React.FC = () => {
  const {
    suki,
    utangEntries,
    profile,
    capabilities,
    addSukiCustomer,
    recordUtangOrBayad,
    showToast,
  } = useStore();
  const [search, setSearch] = useState('');
  const [addSukiOpen, setAddSukiOpen] = useState(false);
  const [ledgerModal, setLedgerModal] = useState<{
    customer: SukiCustomer;
    mode: 'bayad' | 'utang';
  } | null>(null);

  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newLimit, setNewLimit] = useState('500');
  const [newDueDate, setNewDueDate] = useState('');

  const [entryAmount, setEntryAmount] = useState('');
  const [entryMethod, setEntryMethod] = useState<'cash' | 'gcash' | 'maya'>('cash');
  const [entryNote, setEntryNote] = useState('');

  const summary = useMemo(() => {
    const totalReceivable = suki.reduce((acc, s) => acc + s.totalUtang, 0);
    const activeDebtors = suki.filter((s) => s.totalUtang > 0).length;
    const totalCollected = utangEntries
      .filter((e) => e.entryType === 'bayad')
      .reduce((acc, e) => acc + e.amount, 0);
    return { totalReceivable, activeDebtors, totalCollected };
  }, [suki, utangEntries]);

  const filteredSuki = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...suki]
      .filter(
        (s) =>
          !q ||
          s.name.toLowerCase().includes(q) ||
          s.addressNote.toLowerCase().includes(q)
      )
      .sort((a, b) => b.totalUtang - a.totalUtang);
  }, [suki, search]);

  if (!capabilities.hasUtang) {
    return (
      <PlanUpgradePrompt
        requiredPlan="Standard"
        featureTitle="Digital Listahan ng Utang (Utang Tracker)"
        description="Itala ang bawat utang at hulog ng mga suki, magtakda ng credit limit, at magpadala ng paalala sa singilan."
      />
    );
  }

  const handleAddSuki = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await addSukiCustomer({
      name: newName,
      phone: newPhone,
      addressNote: newAddress,
      creditLimit: Number(newLimit) || 500,
      dueDate: newDueDate,
    });
    setNewName('');
    setNewPhone('');
    setNewAddress('');
    setNewLimit('500');
    setNewDueDate('');
    setAddSukiOpen(false);
  };

  const openLedgerModal = (customer: SukiCustomer, mode: 'bayad' | 'utang') => {
    setLedgerModal({ customer, mode });
    setEntryAmount(mode === 'bayad' ? String(customer.totalUtang) : '');
    setEntryMethod('cash');
    setEntryNote('');
  };

  const handleLedgerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ledgerModal) return;
    const amt = Number(entryAmount);
    if (!amt || amt <= 0) return;

    await recordUtangOrBayad({
      sukiId: ledgerModal.customer.id,
      entryType: ledgerModal.mode,
      amount: amt,
      paymentMethod: ledgerModal.mode === 'bayad' ? entryMethod : 'none',
      note: entryNote,
    });
    setLedgerModal(null);
  };

  const copyReminder = async (customer: SukiCustomer) => {
    const msg = `Magandang araw ${customer.name}! Paalala lang po mula sa ${profile.storeName}: ang kabuuang balanse ng iyong listahan ay ₱${customer.totalUtang.toFixed(2)}${
      customer.dueDate ? ` (singilan: ${customer.dueDate})` : ''
    }. Maaaring magbayad ng Cash o sa GCash ${profile.gcashNumber}. Salamat po!`;
    try {
      await navigator.clipboard.writeText(msg);
      showToast(`Nakopya ang paalala para kay ${customer.name}.`);
    } catch {
      showToast(`Balanse ni ${customer.name}: ₱${customer.totalUtang.toFixed(2)}`);
    }
  };

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-3 gap-3 bg-white border border-slate-200 rounded-2xl p-4">
        <div>
          <p className="text-xs text-slate-500">Kabuuang Pautang</p>
          <p className="mt-0.5 font-mono text-lg sm:text-xl font-bold text-amber-700 tabular-nums">
            ₱{summary.totalReceivable.toFixed(0)}
          </p>
        </div>
        <div className="border-l border-slate-100 pl-3">
          <p className="text-xs text-slate-500">May Balanse</p>
          <p className="mt-0.5 font-mono text-lg sm:text-xl font-bold text-slate-900 tabular-nums">
            {summary.activeDebtors} suki
          </p>
        </div>
        <div className="border-l border-slate-100 pl-3">
          <p className="text-xs text-slate-500">Nakolekta</p>
          <p className="mt-0.5 font-mono text-lg sm:text-xl font-bold text-emerald-600 tabular-nums">
            ₱{summary.totalCollected.toFixed(0)}
          </p>
        </div>
      </section>

      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Maghanap ng pangalan ng suki..."
            className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <button
          type="button"
          onClick={() => setAddSukiOpen(true)}
          className="min-h-[44px] px-4 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>Bagong Suki</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
          {filteredSuki.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-slate-700">Wala pang suki sa listahan.</p>
            </div>
          ) : (
            filteredSuki.map((customer) => {
              const overLimit = customer.totalUtang >= customer.creditLimit && customer.creditLimit > 0;
              return (
                <div key={customer.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900 truncate">{customer.name}</h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {customer.addressNote || 'Walang palatandaan'}
                        {customer.phone ? ` · ${customer.phone}` : ''}
                        {customer.dueDate ? ` · Singilan: ${customer.dueDate}` : ''}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`font-mono text-base font-bold tabular-nums ${
                          customer.totalUtang === 0
                            ? 'text-emerald-600'
                            : overLimit
                              ? 'text-rose-600'
                              : 'text-amber-700'
                        }`}
                      >
                        ₱{customer.totalUtang.toFixed(2)}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                        {customer.totalUtang === 0
                          ? 'Bayad na'
                          : `Limit ₱${customer.creditLimit.toFixed(0)}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={customer.totalUtang <= 0}
                      onClick={() => openLedgerModal(customer, 'bayad')}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-40 inline-flex items-center gap-1.5"
                    >
                      <HandCoins className="w-3.5 h-3.5" />
                      <span>Magbayad</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openLedgerModal(customer, 'utang')}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 inline-flex items-center gap-1.5"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>Dagdag Utang</span>
                    </button>

                    {customer.totalUtang > 0 && (
                      <button
                        type="button"
                        onClick={() => void copyReminder(customer)}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 text-xs font-medium hover:bg-slate-100 inline-flex items-center gap-1.5"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Kopyahin Paalala</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Pinakahuling Listahan ng Utang at Bayad</h3>
          {utangEntries.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">Wala pang nakalistang utang o bayad.</p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
              {utangEntries.slice(0, 20).map((entry) => (
                <div key={entry.id} className="py-2.5 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {entry.sukiName} ·{' '}
                      <span className={entry.entryType === 'bayad' ? 'text-emerald-700' : 'text-amber-700'}>
                        {entry.entryType === 'bayad' ? 'Nagbayad' : 'Umutang'}
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 truncate">{entry.note}</p>
                    <p className="text-[11px] text-slate-400">
                      {new Date(entry.createdAtMs).toLocaleDateString('tl-PH', {
                        month: 'short',
                        day: 'numeric',
                      })}
                      {entry.paymentMethod !== 'none' ? ` · ${entry.paymentMethod.toUpperCase()}` : ''}
                    </p>
                  </div>
                  <p
                    className={`font-mono text-sm font-bold tabular-nums shrink-0 ${
                      entry.entryType === 'bayad' ? 'text-emerald-600' : 'text-amber-700'
                    }`}
                  >
                    {entry.entryType === 'bayad' ? '-' : '+'}₱{entry.amount.toFixed(2)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {addSukiOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setAddSukiOpen(false)}
        >
          <form
            onSubmit={(e) => void handleAddSuki(e)}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Magdagdag ng Suki</h3>
              <button
                type="button"
                onClick={() => setAddSukiOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pangalan ng Suki
              </label>
              <input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="hal. Ate Tess Villanueva"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Cellphone</label>
                <input
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="0917 000 0000"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Credit Limit (₱)
                </label>
                <input
                  type="number"
                  min="0"
                  value={newLimit}
                  onChange={(e) => setNewLimit(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Address / Palatandaan
              </label>
              <input
                value={newAddress}
                onChange={(e) => setNewAddress(e.target.value)}
                placeholder="hal. Kanto Acacia, bahay na berde"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Petsa ng Singilan (Opsyonal)
              </label>
              <input
                type="date"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
            >
              I-save sa Listahan
            </button>
          </form>
        </div>
      )}

      {ledgerModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setLedgerModal(null)}
        >
          <form
            onSubmit={(e) => void handleLedgerSubmit(e)}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {ledgerModal.mode === 'bayad' ? 'Magtala ng Bayad' : 'Magdagdag ng Utang'}
                </h3>
                <p className="text-xs text-slate-500">
                  {ledgerModal.customer.name} · Utang ngayon: ₱
                  {ledgerModal.customer.totalUtang.toFixed(2)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLedgerModal(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Halaga (₱)</label>
              <input
                required
                type="number"
                step="0.01"
                min="1"
                value={entryAmount}
                onChange={(e) => setEntryAmount(e.target.value)}
                className="w-full min-h-[48px] rounded-xl border border-slate-300 px-3.5 font-mono text-lg font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {ledgerModal.mode === 'bayad' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Paraan ng Pagbabayad
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['cash', 'gcash', 'maya'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setEntryMethod(m)}
                      className={`min-h-[44px] rounded-xl border text-xs font-semibold uppercase ${
                        entryMethod === m
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tala / Listahan ng Binili (Opsyonal)
              </label>
              <input
                value={entryNote}
                onChange={(e) => setEntryNote(e.target.value)}
                placeholder={
                  ledgerModal.mode === 'bayad'
                    ? 'hal. Paunang bayad ngayong sahod'
                    : 'hal. 2x Kape, 1x Bigas 1kg'
                }
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 inline-flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" />
              <span>
                {ledgerModal.mode === 'bayad' ? 'Kumpirmahin ang Bayad' : 'Ilista ang Utang'}
              </span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
