import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Edit3,
  ListChecks,
  Minus,
  PackagePlus,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  BUSINESS_TYPE_GROUPS,
  BusinessType,
  getBusinessCategoryLabel,
  Product,
  PRODUCT_CATEGORIES,
  ProductCategory,
} from '../types/sukipay';

interface BulkDraftRow {
  name: string;
  price: string;
  cost: string;
  stock: string;
  unit: string;
}

export const InventoryScreen: React.FC = () => {
  const {
    products,
    profile,
    capabilities,
    requestOpenSubscriptionModal,
    updateStoreProfile,
    loadBusinessPresets,
    addOrUpdateProduct,
    bulkUpdateProducts,
    adjustProductStock,
    removeProduct,
  } = useStore();
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'low'>('all');
  const [selectedCategory, setSelectedCategory] = useState<'Lahat' | ProductCategory>('Lahat');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);

  const [bulkMode, setBulkMode] = useState(false);
  const [bulkDrafts, setBulkDrafts] = useState<Record<string, BulkDraftRow>>({});
  const [savingBulk, setSavingBulk] = useState(false);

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
      const matchCat = selectedCategory === 'Lahat' || p.category === selectedCategory;
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q);
      return matchFilter && matchCat && matchSearch;
    });
  }, [products, search, filterMode, selectedCategory]);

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

  const startBulkMode = () => {
    const initial: Record<string, BulkDraftRow> = {};
    products.forEach((p) => {
      initial[p.id] = {
        name: p.name,
        price: String(p.price),
        cost: String(p.cost),
        stock: String(p.stock),
        unit: p.unit,
      };
    });
    setBulkDrafts(initial);
    setBulkMode(true);
  };

  const updateBulkField = (id: string, field: keyof BulkDraftRow, value: string) => {
    setBulkDrafts((prev) => ({
      ...prev,
      [id]: {
        ...(prev[id] || { name: '', price: '0', cost: '0', stock: '0', unit: 'piraso' }),
        [field]: value,
      },
    }));
  };

  const changedProducts = useMemo(() => {
    if (!bulkMode) return [];
    return products
      .map((p) => {
        const draft = bulkDrafts[p.id];
        if (!draft) return null;
        const nextName = draft.name.trim() || p.name;
        const nextPrice = Math.max(0, Number(draft.price) || 0);
        const nextCost = Math.max(0, Number(draft.cost) || 0);
        const nextStock = Math.max(0, Math.round(Number(draft.stock) || 0));
        const nextUnit = draft.unit.trim() || p.unit;
        const dirty =
          nextName !== p.name ||
          nextPrice !== p.price ||
          nextCost !== p.cost ||
          nextStock !== p.stock ||
          nextUnit !== p.unit;
        if (!dirty) return null;
        return {
          id: p.id,
          name: nextName,
          category: p.category,
          unit: nextUnit,
          price: nextPrice,
          cost: nextCost,
          stock: nextStock,
          minStock: p.minStock,
          sku: p.sku,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [bulkDrafts, bulkMode, products]);

  const handleSaveBulk = async () => {
    if (savingBulk) return;
    setSavingBulk(true);
    try {
      if (changedProducts.length > 0) {
        await bulkUpdateProducts(changedProducts);
      }
      setBulkMode(false);
    } finally {
      setSavingBulk(false);
    }
  };

  const previewProfit = (Number(price) || 0) - (Number(cost) || 0);

  return (
    <div className="space-y-5">
      {!capabilities.hasFullInventory && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-amber-900">
              Free Plan: {Math.min(products.length, 5)} / 5 paninda ang aktibo
            </p>
            <p className="text-xs text-amber-800">
              Pwede mong i-update ang presyo, stock, o pangalan ng mga paninda, o mag-upgrade sa Plan Basic (₱49/buwan) para sa unlimited na paninda.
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

      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-emerald-700">
            Kategorya: {getBusinessCategoryLabel(profile.businessType)}
          </p>
          <p className="text-xs font-bold text-slate-900">
            Imbentaryo ng {profile.businessType || 'Sari-Sari Store'}
          </p>
          <p className="text-[11px] text-slate-500">
            Piliin ang uri ng iyong tindahan o magdagdag ng sample items.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            aria-label="Piliin ang Uri ng Tindahan"
            value={profile.businessType || 'Sari-Sari Store'}
            onChange={(e) =>
              void updateStoreProfile({
                storeName: profile.storeName,
                ownerName: profile.ownerName,
                businessType: e.target.value as BusinessType,
                tin: profile.tin,
                birTaxRegime: profile.birTaxRegime,
                gcashNumber: profile.gcashNumber,
                mayaNumber: profile.mayaNumber,
                barangay: profile.barangay,
              })
            }
            className="min-h-[38px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800"
          >
            {BUSINESS_TYPE_GROUPS.map((group) => (
              <optgroup key={group.id} label={group.label}>
                {group.options.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void loadBusinessPresets(profile.businessType || 'Sari-Sari Store')}
            className="min-h-[38px] px-3 rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-bold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap"
          >
            + Sample Items
          </button>
        </div>
      </div>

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
            placeholder="Maghanap sa imbentaryo (pangalan, kategorya, SKU)..."
            className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

          {!bulkMode ? (
            <button
              type="button"
              onClick={startBulkMode}
              disabled={products.length === 0}
              className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs sm:text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <ListChecks className="w-4 h-4 text-emerald-700" />
              <span>Mabilisang Update</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBulkMode(false)}
                className="min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
              >
                Kanselahin
              </button>
              <button
                type="button"
                disabled={savingBulk}
                onClick={() => void handleSaveBulk()}
                className="min-h-[44px] px-4 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-bold hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Check className="w-4 h-4" />
                <span>
                  {changedProducts.length > 0
                    ? `I-save Lahat (${changedProducts.length})`
                    : 'Tapos Na'}
                </span>
              </button>
            </div>
          )}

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

      {/* Category Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(['Lahat', ...PRODUCT_CATEGORIES] as const).map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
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

      {bulkMode && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-950">
          <p className="font-medium">
            Mabilisang Update Mode: Direktang baguhin ang pangalan, presyo, puhunan, o stock ng mga paninda at pindutin ang <span className="font-bold">I-save Lahat</span>.
          </p>
          <span className="font-mono font-bold">
            {changedProducts.length} binago
          </span>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700">Walang paninda sa filter na ito.</p>
            {!atFreeLimit && (
              <button
                type="button"
                onClick={openNewModal}
                className="min-h-[40px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 inline-flex items-center gap-1.5"
              >
                <PackagePlus className="w-4 h-4" />
                <span>Magdagdag ng Paninda</span>
              </button>
            )}
          </div>
        ) : (
          filtered.map((p) => {
            if (bulkMode) {
              const draft = bulkDrafts[p.id] || {
                name: p.name,
                price: String(p.price),
                cost: String(p.cost),
                stock: String(p.stock),
                unit: p.unit,
              };
              return (
                <div key={p.id} className="p-4 space-y-3 bg-slate-50/40">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                    <div className="sm:col-span-5">
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Pangalan ({p.category})
                      </label>
                      <input
                        value={draft.name}
                        onChange={(e) => updateBulkField(p.id, 'name', e.target.value)}
                        className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Presyo (₱)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={draft.price}
                        onChange={(e) => updateBulkField(p.id, 'price', e.target.value)}
                        className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-2.5 font-mono text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Puhunan (₱)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={draft.cost}
                        onChange={(e) => updateBulkField(p.id, 'cost', e.target.value)}
                        className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-2.5 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Stock
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={draft.stock}
                        onChange={(e) => updateBulkField(p.id, 'stock', e.target.value)}
                        className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-2.5 font-mono text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Yunit
                      </label>
                      <input
                        value={draft.unit}
                        onChange={(e) => updateBulkField(p.id, 'unit', e.target.value)}
                        className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>
                </div>
              );
            }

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
                    {p.sku ? ` · ${p.sku}` : ''}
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
                    aria-label={`I-update ang ${p.name}`}
                    onClick={() => openEditModal(p)}
                    className="min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-50"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>I-update</span>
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
                {editing ? 'I-update ang Paninda' : 'Bagong Paninda'}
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

            {(price || cost) && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 flex items-center justify-between text-xs">
                <span className="text-slate-600 font-medium">Tubo bawat {unit || 'piraso'}:</span>
                <span
                  className={`font-mono font-bold tabular-nums ${
                    previewProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  ₱{previewProfit.toFixed(2)}
                </span>
              </div>
            )}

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

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                SKU / Code ng Paninda (Opsyonal)
              </label>
              <input
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="hal. KOP-BLK-1"
                maxLength={40}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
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
                {editing ? 'I-save ang Update' : 'Idagdag sa Tindahan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
