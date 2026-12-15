import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  LineChart,
  PackageCheck,
  Plus,
  ShoppingCart,
  Truck,
} from 'lucide-react';
import { WHOLESALE_BUNDLES } from '../data/starterStore';
import { useStore } from '../context/StoreContext';
import { WholesaleBundle } from '../types/sukipay';
import { PlanUpgradePrompt } from './PlanUpgradePrompt';

export const BodegaScreen: React.FC = () => {
  const {
    products,
    restockOrders,
    capabilities,
    placeRestockOrder,
    advanceRestockOrder,
  } = useStore();
  const [subView, setSubView] = useState<'order' | 'analytics'>('order');
  const [bundleCart, setBundleCart] = useState<Record<string, number>>({});
  const [payMethod, setPayMethod] = useState<'cod' | 'gcash'>('cod');
  const [imgFailed, setImgFailed] = useState(false);

  const lowStockProducts = useMemo(
    () => products.filter((p) => p.stock <= p.minStock),
    [products]
  );

  const cartEntries = useMemo(() => {
    return Object.entries(bundleCart)
      .filter(([, qty]) => qty > 0)
      .map(([bundleId, qty]) => ({
        bundle: WHOLESALE_BUNDLES.find((b) => b.id === bundleId)!,
        qty,
      }))
      .filter((x) => Boolean(x.bundle));
  }, [bundleCart]);

  const cartTotals = useMemo(() => {
    const cost = cartEntries.reduce((sum, e) => sum + e.bundle.wholesalePrice * e.qty, 0);
    const retail = cartEntries.reduce((sum, e) => sum + e.bundle.retailValue * e.qty, 0);
    const count = cartEntries.reduce((sum, e) => sum + e.qty, 0);
    return { cost, retail, profit: retail - cost, count };
  }, [cartEntries]);

  const analyticsRows = useMemo(() => {
    return products
      .map((p) => {
        const marginPct = p.price > 0 ? ((p.price - p.cost) / p.price) * 100 : 0;
        const estDailySales = Math.max(1, Math.round(p.minStock / 3));
        const daysLeft = p.stock > 0 ? Math.max(1, Math.round(p.stock / estDailySales)) : 0;
        const bundle = WHOLESALE_BUNDLES.find((b) => b.targetProductId === p.id);
        return {
          product: p,
          marginPct,
          estDailySales,
          daysLeft,
          bundle,
        };
      })
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [products]);

  if (!capabilities.hasRestock) {
    return (
      <PlanUpgradePrompt
        requiredPlan="Standard"
        featureTitle="Bodega Restocking mula sa Wholesaler"
        description="Umorder ng bultuhang paninda sa mas mababang puhunan at awtomatikong idagdag sa stock pagdating ng delivery."
      />
    );
  }

  const addBundle = (bundle: WholesaleBundle) => {
    setBundleCart((prev) => ({
      ...prev,
      [bundle.id]: (prev[bundle.id] || 0) + 1,
    }));
  };

  const adjustBundle = (bundleId: string, delta: number) => {
    setBundleCart((prev) => {
      const next = Math.max(0, (prev[bundleId] || 0) + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[bundleId];
        return copy;
      }
      return { ...prev, [bundleId]: next };
    });
  };

  const handlePlaceOrder = async () => {
    if (cartEntries.length === 0) return;
    const suppliers = Array.from(new Set(cartEntries.map((c) => c.bundle.supplierName)));
    const supplierName = suppliers.length === 1 ? suppliers[0] : 'Partner Wholesalers (Pinagsama)';
    const itemsSummary = cartEntries
      .map((c) => `${c.qty}x ${c.bundle.title}`)
      .join(', ');
    const restockCodes = cartEntries.map(
      (c) => `${c.bundle.targetProductId}:${c.bundle.addQuantity * c.qty}`
    );

    await placeRestockOrder({
      supplierName,
      itemsSummary,
      totalCost: cartTotals.cost,
      itemCount: cartTotals.count,
      paymentMethod: payMethod,
      deliveryWindow: cartEntries[0].bundle.deliveryWindow,
      restockCodes,
    });
    setBundleCart({});
  };

  return (
    <div className="space-y-5">
      {/* Header Spotlight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Bodega Restock mula sa Malapit na Wholesaler
            </h2>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Umorder ng bultuhang paninda nang hindi na kailangang magsara ng tindahan. Kapag natanggap ang delivery, kusang madadagdagan ang iyong imbentaryo.
            </p>
          </div>

          {lowStockProducts.length > 0 && (
            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-semibold text-amber-700 mb-2">
                Paubos na sa Tindahan ({lowStockProducts.length} item):
              </p>
              <div className="flex flex-wrap gap-2">
                {lowStockProducts.slice(0, 5).map((prod) => {
                  const matchingBundle = WHOLESALE_BUNDLES.find(
                    (b) => b.targetProductId === prod.id
                  );
                  return matchingBundle ? (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => {
                        addBundle(matchingBundle);
                        setSubView('order');
                      }}
                      className="min-h-[36px] px-3 py-1 rounded-lg border border-amber-300 bg-amber-50 text-xs font-semibold text-amber-900 hover:bg-amber-100 inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>
                        {prod.name.split(' ').slice(0, 2).join(' ')} ({prod.stock} na lang)
                      </span>
                    </button>
                  ) : (
                    <span key={prod.id} className="text-xs text-amber-800 py-1.5 px-2">
                      {prod.name} ({prod.stock} na lang)
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white overflow-hidden relative min-h-[140px]">
          {!imgFailed ? (
            <img
              src="/src/assets/images/wholesale_bodega_pack_1797308295133.jpg"
              alt="Wholesale bodega cases ng sardinas, noodles, at inumin"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-36 lg:h-full object-cover"
            />
          ) : (
            <div className="w-full h-full min-h-[140px] bg-slate-100 flex flex-col items-center justify-center p-4 text-center">
              <Truck className="w-8 h-8 text-emerald-600 mb-2" />
              <p className="text-xs font-semibold text-slate-800">Same-day Wholesale Delivery</p>
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-3">
            <p className="text-xs font-semibold text-white">
              Direkta mula sa Puregold Partner at Barangay Bodega
            </p>
          </div>
        </div>
      </div>

      {/* Sub-navigation: Mag-order | Advanced Analytics (Premium) */}
      <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-200/70 max-w-md">
        <button
          type="button"
          onClick={() => setSubView('order')}
          className={`min-h-[42px] rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors ${
            subView === 'order' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          <ShoppingCart className="w-4 h-4 shrink-0" />
          <span>Umorder sa Bodega</span>
        </button>
        <button
          type="button"
          onClick={() => setSubView('analytics')}
          className={`min-h-[42px] rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors ${
            subView === 'analytics' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          <LineChart className="w-4 h-4 shrink-0" />
          <span>Restock Analytics</span>
        </button>
      </div>

      {subView === 'analytics' ? (
        !capabilities.hasAdvancedRestockAnalytics ? (
          <PlanUpgradePrompt
            requiredPlan="Premium"
            featureTitle="Advanced Restocking Analytics"
            description="Alamin kung ilang araw na lang bago maubos ang bawat paninda, ang porsyento ng tubo, at ang pinakasulit na wholesale bundle."
          />
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Stockout Forecast at Tubo ng Paninda
              </h3>
              <p className="text-xs text-slate-500">
                Nakaayos mula sa pinakamalapit maubos para mauna mong ma-restock.
              </p>
            </div>

            <div className="divide-y divide-slate-100">
              {analyticsRows.map(({ product, marginPct, estDailySales, daysLeft, bundle }) => (
                <div
                  key={product.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{product.name}</p>
                    <p className="text-xs text-slate-500 font-mono tabular-nums">
                      Stock: {product.stock} {product.unit} · Benta/araw: ~{estDailySales} · Tubo:{' '}
                      {marginPct.toFixed(0)}%
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span
                      className={`font-mono text-xs font-bold tabular-nums ${
                        daysLeft <= 2
                          ? 'text-rose-700'
                          : daysLeft <= 5
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                      }`}
                    >
                      {daysLeft === 0 ? 'Ubos na' : `~${daysLeft} araw na lang`}
                    </span>
                    {bundle && (
                      <button
                        type="button"
                        onClick={() => {
                          addBundle(bundle);
                          setSubView('order');
                        }}
                        className="min-h-[38px] px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                      >
                        Restock (+{bundle.addQuantity})
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Wholesale Bundles List */}
          <div className="lg:col-span-7 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Mga Wholesale Bundle</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {WHOLESALE_BUNDLES.map((bundle) => {
                const qtyInCart = bundleCart[bundle.id] || 0;
                const estProfit = bundle.retailValue - bundle.wholesalePrice;
                return (
                  <div
                    key={bundle.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <p className="text-[11px] text-slate-500 truncate">
                        {bundle.supplierName} · {bundle.supplierArea}
                      </p>
                      <h4 className="mt-1 text-sm font-bold text-slate-900 leading-snug">
                        {bundle.title}
                      </h4>
                      <p className="mt-1 text-xs text-slate-600">{bundle.packDescription}</p>
                      <p className="mt-1 text-[11px] text-emerald-700 font-medium">
                        Delivery: {bundle.deliveryWindow}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-mono text-base font-bold text-slate-900 tabular-nums">
                          ₱{bundle.wholesalePrice.toFixed(0)}
                        </p>
                        <p className="font-mono text-[11px] text-emerald-700 tabular-nums">
                          Tubo pag nabenta: +₱{estProfit.toFixed(0)}
                        </p>
                      </div>

                      {qtyInCart > 0 ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => adjustBundle(bundle.id, -1)}
                            className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-700"
                          >
                            -
                          </button>
                          <span className="w-7 text-center font-mono text-sm font-bold tabular-nums">
                            {qtyInCart}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustBundle(bundle.id, 1)}
                            className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-700"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addBundle(bundle)}
                          className="min-h-[44px] px-3.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 inline-flex items-center gap-1.5"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Idagdag</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Cart & Tracked Orders */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <ShoppingCart className="w-4 h-4 text-emerald-600" />
                  <span>Order sa Bodega ({cartTotals.count})</span>
                </h3>
              </div>

              {cartEntries.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">
                  Pumili ng mga kahon o bundle sa kaliwa para mag-restock.
                </p>
              ) : (
                <>
                  <div className="divide-y divide-slate-100">
                    {cartEntries.map(({ bundle, qty }) => (
                      <div key={bundle.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-800 font-medium truncate">
                          {qty}x {bundle.title}
                        </span>
                        <span className="font-mono font-bold text-slate-900 tabular-nums shrink-0">
                          ₱{(bundle.wholesalePrice * qty).toFixed(0)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPayMethod('cod')}
                      className={`min-h-[40px] rounded-xl border text-xs font-semibold ${
                        payMethod === 'cod'
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      Cash on Delivery
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayMethod('gcash')}
                      className={`min-h-[40px] rounded-xl border text-xs font-semibold ${
                        payMethod === 'gcash'
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      Bayad via GCash
                    </button>
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1 font-mono tabular-nums">
                    <div className="flex justify-between text-slate-600">
                      <span>Babayarang Puhunan:</span>
                      <span className="font-bold text-slate-900">₱{cartTotals.cost.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>Tinatayang Kabuuang Tubo:</span>
                      <span>+₱{cartTotals.profit.toFixed(2)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handlePlaceOrder()}
                    className="w-full min-h-[48px] rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 transition-colors"
                  >
                    Ipadala ang Restock Order (₱{cartTotals.cost.toFixed(0)})
                  </button>
                </>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Status ng mga Delivery</h3>
              {restockOrders.length === 0 ? (
                <p className="text-xs text-slate-500">Wala pang restock order.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {restockOrders.map((order) => (
                    <div key={order.id} className="py-3 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {order.supplierName}
                          </p>
                          <p className="text-xs text-slate-600 line-clamp-2">{order.itemsSummary}</p>
                          <p className="mt-0.5 text-[11px] text-slate-500 font-mono tabular-nums">
                            {order.status} · {order.paymentMethod.toUpperCase()} · {order.deliveryWindow}
                          </p>
                        </div>
                        <p className="font-mono text-sm font-bold text-slate-900 tabular-nums shrink-0">
                          ₱{order.totalCost.toFixed(0)}
                        </p>
                      </div>

                      {order.status !== 'Natanggap na' ? (
                        <div className="flex items-center gap-2">
                          {order.status === 'Naka-order' && (
                            <button
                              type="button"
                              onClick={() => void advanceRestockOrder(order.id, 'Papunta na')}
                              className="min-h-[38px] px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              Papunta na
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void advanceRestockOrder(order.id, 'Natanggap na')}
                            className="min-h-[38px] px-3 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 inline-flex items-center gap-1.5"
                          >
                            <PackageCheck className="w-3.5 h-3.5" />
                            <span>Natanggap na — Idagdag sa Stock</span>
                          </button>
                        </div>
                      ) : (
                        <p className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Naidagdag na sa imbentaryo</span>
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
