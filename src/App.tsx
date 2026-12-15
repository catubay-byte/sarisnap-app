import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Boxes,
  QrCode,
  ShoppingCart,
  Store,
  Truck,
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

type AppTab = 'benta' | 'paninda' | 'utang' | 'load' | 'bodega';

const NAV_ITEMS: { id: AppTab; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'benta', label: 'Benta', shortLabel: 'Benta', icon: ShoppingCart },
  { id: 'paninda', label: 'Paninda', shortLabel: 'Paninda', icon: Boxes },
  { id: 'utang', label: 'Utang', shortLabel: 'Utang', icon: BookOpen },
  { id: 'load', label: 'Load at QR', shortLabel: 'Load/QR', icon: QrCode },
  { id: 'bodega', label: 'Bodega', shortLabel: 'Bodega', icon: Truck },
];

const SariSnapShell: React.FC = () => {
  const { profile, toastMessage, openSubscriptionModalSignal } = useStore();
  const [activeTab, setActiveTab] = useState<AppTab>('benta');
  const [tindahanOpen, setTindahanOpen] = useState(false);

  useEffect(() => {
    if (openSubscriptionModalSignal > 0) {
      setTindahanOpen(true);
    }
  }, [openSubscriptionModalSignal]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <OfflineIndicator />

      {/* Top Bar Contract: [Brand] — [Nav Links] — [1 Primary Action] */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('benta')}
            className="inline-flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-emerald-700 whitespace-nowrap shrink-0 text-left"
          >
            <img
              src="/pwa-192x192.png"
              alt=""
              className="w-8 h-8 rounded-lg object-cover shrink-0"
            />
            <span>SariSnap</span>
          </button>

          <nav className="hidden lg:flex items-center gap-6" aria-label="Pangunahing nabigasyon">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[44px] px-1 text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'border-emerald-600 text-slate-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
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
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5 pb-28 lg:pb-10">
        {activeTab === 'benta' && <PosScreen />}
        {activeTab === 'paninda' && <InventoryScreen />}
        {activeTab === 'utang' && <UtangScreen />}
        {activeTab === 'load' && <DigitalServicesScreen />}
        {activeTab === 'bodega' && <BodegaScreen />}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (<= 15% Sticky Cap) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-emerald-700' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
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
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg max-w-[90vw] text-center"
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
