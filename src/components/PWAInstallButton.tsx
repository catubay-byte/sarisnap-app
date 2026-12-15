import React, { useState } from 'react';
import { Download, CheckCircle2, Smartphone, WifiOff } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="bg-amber-600 text-white px-4 py-1.5 text-xs font-medium flex items-center justify-center gap-2"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Naka-save sa phone ang benta at utang.</span>
    </div>
  );
};

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (compact) return null;
    return (
      <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
        <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
        <span>Naka-install na ang SariSnap sa iyong phone (Offline Ready).</span>
      </div>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{compact ? 'I-install App' : 'I-install ang SariSnap sa Phone'}</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
      >
        <Smartphone className="w-4 h-4 shrink-0 text-emerald-600" />
        <span>{compact ? 'I-download App' : 'Paano I-install sa Android / iPhone'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mb-4 sm:hidden" />
            <h3 className="text-lg font-bold text-slate-900">
              {isIOS ? 'I-install sa iPhone / iPad' : 'I-install sa Android / Play Store'}
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {isIOS ? (
                <>
                  1. Pindutin ang <strong>Share</strong> button sa ibaba ng Safari.<br />
                  2. Hanapin at pindutin ang <strong>Add to Home Screen</strong>.<br />
                  3. Buksan ang SariSnap icon kahit walang internet.
                </>
              ) : (
                <>
                  1. Buksan ang menu ng Chrome (tatlong tuldok sa itaas).<br />
                  2. Pindutin ang <strong>Install app</strong> o <strong>Add to Home screen</strong>.<br />
                  3. Handa rin ang SariSnap sa <strong>Google Play Store</strong> (Package:{' '}
                  <span className="font-mono text-xs text-slate-800">ph.sarisnap.tindahan</span>).
                </>
              )}
            </p>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
            >
              Naiintindihan ko
            </button>
          </div>
        </div>
      )}
    </>
  );
};
