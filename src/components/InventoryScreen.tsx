import React, { useMemo, useState } from 'react';
import { AlertTriangle, Edit3, Minus, PackagePlus, Plus, Search, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Product, PRODUCT_CATEGORIES, ProductCategory } from '../types/sukipay';

export const InventoryScreen: React.FC = () => {
  const {
    products,
    capabilities,
    requestOpenSubscriptionModal,
    addOrUpdateProduct,
    adjustProductStock,
    removeProduct,
  } = useStore();
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'low'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Inumin');
  const [unit, setUnit] = useState('piraso');
  const [price, setPrice] = useState('');
  const [cost, setCost] = useState('');
  const [stock, setStock] = useState('');
  const [minStock, setMinStock] = useState('10');
  const [sku, setSku] = useState('');

  const atFreeLimit = !capabilities.hasFullInventory && products.length >= capabilities.maxProducts;

  const stats = useMemo(() => {
    const lowCount = products.filter((p) => p.stock <= p.minStock).length;
    const totalValue = products.reduce((sum, p) => sum + p.price * p.stock, 0);
    return { totalItems: products.length, lowCount, totalValue };
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchFilter = filterMode === 'all' || p.stock <= p.minStock;
      const matchSearch =
        !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      return matchFilter && matchSearch;
    });
  }, [products, search, filterMode]);

  const openNewModal = () => {
    if (atFreeLimit) {
      requestOpenSubscriptionModal();
      return;
    }
    setEditing(null);
    setName('');
    setCategory('Inumin');
    setUnit('piraso');
    setPrice('');
    setCost('');
    setStock('12');
    setMinStock('6');
    setSku('');
    setModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setEditing(p);
    setName(p.name);
    setCategory(p.category);
    setUnit(p.unit);
    setPrice(String(p.price));
    setCost(String(p.cost));
    setStock(String(p.stock));
    setMinStock(String(p.minStock));
    setSku(p.sku);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const ok = await addOrUpdateProduct({
      id: editing?.id,
      name,
      category,
      unit,
      price: Number(price) || 0,
      cost: Number(cost) || 0,
      stock: Number(stock) || 0,
      minStock: Number(minStock) || 0,
      sku,
    });
    if (ok) setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {!capabilities.hasFullInventory && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-amber-900">
              Free Plan: {Math.min(products.length, 5)} / 5 paninda ang aktibo
            </p>
            <p className="text-xs text-amber-800">
              Mag-upgrade sa Plan Basic (₱49/buwan) para sa unlimited na paninda at listahan ng gastos.
            </p>
          </div>
          <button
            type="button"
            onClick={requestOpenSubscriptionModal}
            className="min-h-[40px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 whitespace-nowrap shrink-0"
          >
            Upgrade (₱49/buwan)
          </button>
        </div>
      )}

      <section className="grid grid-cols-3 gap-3 bg-white border border-slate-200 rounded-2xl p-4">
        <div>
          <p className="text-xs text-slate-500">Uri ng Paninda</p>
          <p className="mt-0.5 font-mono text-lg sm:text-xl font-bold text-slate-900 tabular-nums">
            {stats.totalItems}
          </p>
        </div>
        <div className="border-l border-slate-100 pl-3">
          <p className="text-xs text-slate-500">Paubos Na</p>
          <p
            className={`mt-0.5 font-mono text-lg sm:text-xl font-bold tabular-nums ${
              stats.lowCount > 0 ? 'text-amber-600' : 'text-emerald-600'
            }`}
          >
            {stats.lowCount}
          </p>
        </div>
        <div className="border-l border-slate-100 pl-3">
          <p className="text-xs text-slate-500">Halaga ng Paninda</p>
          <p className="mt-0.5 font-mono text-lg sm:text-xl font-bold text-slate-900 tabular-nums">
            ₱{stats.totalValue.toFixed(0)}
          </p>
        </div>
      </section>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Maghanap sa imbentaryo..."
            className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 rounded-xl bg-slate-200/70">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                filterMode === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Lahat ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('low')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                filterMode === 'low' ? 'bg-white text-amber-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              Paubos ({stats.lowCount})
            </button>
          </div>

          <button
            type="button"
            onClick={openNewModal}
            className="min-h-[44px] px-4 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-semibold hover:bg-emerald-700 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <PackagePlus className="w-4 h-4" />
            <span>{atFreeLimit ? 'Upgrade para Magdagdag' : 'Dagdag Paninda'}</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-slate-700">Walang paninda sa filter na ito.</p>
          </div>
        ) : (
          filtered.map((p) => {
            const isLow = p.stock <= p.minStock;
            const profitPerUnit = Math.max(0, p.price - p.cost);
            return (
              <div
                key={p.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 truncate">{p.name}</h3>
                    {isLow && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 shrink-0">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>{p.stock === 0 ? 'Ubos na' : 'Paubos na'}</span>
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                    {p.category} · Benta ₱{p.price.toFixed(2)} · Puhunan ₱{p.cost.toFixed(2)} · Tubo ₱
                    {profitPerUnit.toFixed(2)}/{p.unit}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Bawasan stock ng ${p.name}`}
                      onClick={() => void adjustProductStock(p.id, -1)}
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-700 hover:bg-slate-100"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="min-w-[68px] text-center font-mono text-sm font-bold tabular-nums text-slate-900">
                      {p.stock} {p.unit}
                    </span>
                    <button
                      type="button"
                      aria-label={`Dagdagan stock ng ${p.name}`}
                      onClick={() => void adjustProductStock(p.id, 1)}
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-700 hover:bg-slate-100"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    aria-label={`I-edit ang ${p.name}`}
                    onClick={() => openEditModal(p)}
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={(e) => void handleSave(e)}
            className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editing ? 'I-edit ang Paninda' : 'Bagong Paninda'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pangalan ng Paninda
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="hal. Kopiko Black 3-in-1"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kategorya</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ProductCategory)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {PRODUCT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Yunit (piraso/lata/pack)
                </label>
                <input
                  required
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="piraso"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Presyong Benta (₱)
                </label>
                <input
                  required
                  type="number"
                  step="0.01"
                  min="0"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Puhunan (₱)
                </label>
                <input
                  required
                  type="number"
                  step="0.01"
                  min="0"
                  value={cost}
                  onChange={(e) => setCost(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Stock Ngayon
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Babala kung Mababa sa
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  value={minStock}
                  onChange={(e) => setMinStock(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              {editing && (
                <button
                  type="button"
                  onClick={() => {
                    void removeProduct(editing.id);
                    setModalOpen(false);
                  }}
                  className="min-h-[44px] px-4 rounded-xl border border-rose-200 text-rose-600 text-sm font-semibold hover:bg-rose-50 inline-flex items-center gap-1.5"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Burahin</span>
                </button>
              )}
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
              >
                {editing ? 'I-save ang Pagbabago' : 'Idagdag sa Tindahan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
