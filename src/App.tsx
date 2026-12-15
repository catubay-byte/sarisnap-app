import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BellRing,
  BookOpen,
  Boxes,
  QrCode,
  ShoppingCart,
  Store,
  Truck,
  X,
} from 'lucide-react';
import { BodegaScreen } from './components/BodegaScreen';
import { DigitalServicesScreen } from './components/DigitalServicesScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { InventoryScreen } from './components/InventoryScreen';
import { PosScreen } from './components/PosScreen';
import { OfflineIndicator } from './components/PWAInstallButton';
import { TindahanModal } from './components/TindahanModal';
import { UtangScreen } from './components/UtangScreen';
import { StoreProvider, useStore } from './context/StoreContext';
import { getUtangDueAlerts } from './utils/utangAlerts';

type AppTab = 'benta' | 'paninda' | 'utang' | 'load' | 'bodega';

const NAV_ITEMS: { id: AppTab; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'benta', label: 'Benta', shortLabel: 'Benta', icon: ShoppingCart },
  { id: 'paninda', label: 'Paninda', shortLabel: 'Paninda', icon: Boxes },
  { id: 'utang', label: 'Utang', shortLabel: 'Utang', icon: BookOpen },
  { id: 'load', label: 'Load at QR', shortLabel: 'Load/QR', icon: QrCode },
  { id: 'bodega', label: 'Bodega', shortLabel: 'Bodega', icon: Truck },
];

const SariSnapShell: React.FC = () => {
  const {
    profile,
    suki,
    capabilities,
    toastMessage,
    showToast,
    openSubscriptionModalSignal,
  } = useStore();
  const [activeTab, setActiveTab] = useState<AppTab>('benta');
  const [tindahanOpen, setTindahanOpen] = useState(false);
  const [dueBannerDismissed, setDueBannerDismissed] = useState(false);
  const notifiedOnceRef = useRef(false);

  const dueAlerts = useMemo(
    () => (capabilities.hasDueDateNotifications ? getUtangDueAlerts(suki) : []),
    [capabilities.hasDueDateNotifications, suki]
  );

  const hasOverdueOrToday = useMemo(
    () => dueAlerts.some((a) => a.urgency === 'overdue' || a.urgency === 'due_today'),
    [dueAlerts]
  );

  useEffect(() => {
    if (openSubscriptionModalSignal > 0) {
      setTindahanOpen(true);
    }
  }, [openSubscriptionModalSignal]);

  useEffect(() => {
    if (notifiedOnceRef.current || dueAlerts.length === 0) return;
    notifiedOnceRef.current = true;
    const overdueCount = dueAlerts.filter(
      (a) => a.urgency === 'overdue' || a.urgency === 'due_today'
    ).length;
    if (overdueCount > 0) {
      showToast(`Paalala: May ${overdueCount} suki na singilan na ngayon o lampas na sa petsa.`);
    }
  }, [dueAlerts, showToast]);

  const urgentTotal = useMemo(
    () => dueAlerts.reduce((sum, a) => sum + a.customer.totalUtang, 0),
    [dueAlerts]
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <OfflineIndicator />

      {/* Top Bar Contract: [Brand] — [Nav Links] — [1 Primary Action] */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200 print:hidden">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('benta')}
            className="inline-flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-emerald-700 whitespace-nowrap shrink-0 text-left"
          >
            <img
              src="/pwa-192x192.png"
              alt="SariSnap"
              className="w-9 h-9 rounded-xl object-cover shrink-0 shadow-xs"
            />
            <span>SariSnap</span>
          </button>

          <nav className="hidden lg:flex items-center gap-6" aria-label="Pangunahing nabigasyon">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              const badgeCount = item.id === 'utang' ? dueAlerts.length : 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[44px] px-1 text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors inline-flex items-center gap-1.5 ${
                    active
                      ? 'border-emerald-600 text-slate-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{item.label}</span>
                  {badgeCount > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-md font-mono text-[10px] font-bold leading-none ${
                        hasOverdueOrToday
                          ? 'bg-rose-600 text-white'
                          : 'bg-amber-500 text-white'
                      }`}
                    >
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setTindahanOpen(true)}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Store className="w-4 h-4 shrink-0" />
            <span className="max-w-[130px] truncate">{profile.storeName}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5 pb-28 lg:pb-10 space-y-4">
        {dueAlerts.length > 0 && activeTab !== 'utang' && !dueBannerDismissed && (
          <div
            className={`rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 print:hidden ${
              hasOverdueOrToday
                ? 'border-rose-200 bg-rose-50 text-rose-950'
                : 'border-amber-200 bg-amber-50 text-amber-950'
            }`}
          >
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  hasOverdueOrToday
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-amber-100 text-amber-700'
                }`}
              >
                <BellRing className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold">
                  Paalala sa Singilan: {dueAlerts.length} suki ang malapit o lampas na sa petsa ng bayad (₱{urgentTotal.toFixed(0)})
                </p>
                <p className="text-[11px] opacity-85 truncate">
                  {dueAlerts
                    .slice(0, 3)
                    .map((a) => `${a.customer.name} (${a.statusLabel})`)
                    .join(' · ')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('utang')}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-bold text-white transition-colors ${
                  hasOverdueOrToday
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-amber-600 hover:bg-amber-700'
                }`}
              >
                Tingnan sa Utang
              </button>
              <button
                type="button"
                aria-label="Itago muna ang paalala"
                onClick={() => setDueBannerDismissed(true)}
                className="min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center opacity-70 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'benta' && <PosScreen onManageProducts={() => setActiveTab('paninda')} />}
        {activeTab === 'paninda' && <InventoryScreen />}
        {activeTab === 'utang' && <UtangScreen />}
        {activeTab === 'load' && <DigitalServicesScreen />}
        {activeTab === 'bodega' && <BodegaScreen />}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (<= 15% Sticky Cap) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe print:hidden"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const badgeCount = item.id === 'utang' ? dueAlerts.length : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative h-full min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-emerald-700' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5 shrink-0" />
                  {badgeCount > 0 && (
                    <span
                      className={`absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full font-mono text-[9px] font-bold text-white flex items-center justify-center ${
                        hasOverdueOrToday ? 'bg-rose-600' : 'bg-amber-500'
                      }`}
                    >
                      {badgeCount}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg max-w-[90vw] text-center print:hidden"
        >
          {toastMessage}
        </div>
      )}

      <TindahanModal open={tindahanOpen} onClose={() => setTindahanOpen(false)} />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <SariSnapShell />
      </StoreProvider>
    </ErrorBoundary>
  );
}
