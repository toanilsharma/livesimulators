import React, { useState, useEffect } from 'react';
import { WifiOff, X } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

export const NetworkStatusBanner: React.FC = () => {
  const { isLight } = useTheme();
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handleOffline = () => {
      setIsOffline(true);
      setDismissed(false);
    };
    const handleOnline = () => {
      setIsOffline(false);
      setDismissed(false);
    };
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  if (!isOffline || dismissed) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] max-w-lg w-[calc(100%-2rem)] animate-in fade-in slide-in-from-bottom-3 duration-200"
    >
      <div
        className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border shadow-xl text-xs font-sans ${
          isLight
            ? 'bg-amber-50 border-amber-300 text-amber-950 shadow-slate-900/10'
            : 'bg-[#120e07]/95 border-amber-500/40 text-amber-100 shadow-black/70'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <WifiOff className="w-4 h-4 text-amber-500 shrink-0" />
          <span className="truncate sm:whitespace-normal">
            <strong>Offline mode:</strong> All 52 core simulators still run locally. External <code className="font-mono">/lab/*</code> portals require internet.
          </span>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss offline notice"
          className={`p-1 rounded-md shrink-0 transition-colors ${
            isLight ? 'hover:bg-amber-200/70 text-amber-800' : 'hover:bg-white/10 text-amber-300'
          }`}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
