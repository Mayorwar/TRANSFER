import React from 'react';
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed bottom-[86px] left-1/2 z-50 flex w-full max-w-[396px] -translate-x-1/2 flex-col gap-2 px-4 sm:absolute sm:bottom-[84px]">
      {toasts.slice(0, 1).map((t) => {
        const accentBar = {
          success: 'bg-emerald-500',
          info: 'bg-[#B91C1C]',
          warning: 'bg-amber-500',
          danger: 'bg-red-500',
        };
        const iconMap = {
          success: <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />,
          info: <Info className="h-4 w-4 shrink-0 text-red-400" />,
          warning: <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />,
          danger: <XCircle className="h-4 w-4 shrink-0 text-red-400" />,
        };

        return (
          <div
            key={t.id}
            className="animate-toast-in pointer-events-auto relative flex items-center gap-3 overflow-hidden rounded-2xl border border-white/10 bg-[#0B0B0E]/96 py-3 pr-3.5 pl-4 text-white backdrop-blur-xl shadow-[0_20px_40px_-10px_rgba(0,0,0,0.65)]"
          >
            <span className={`absolute top-2.5 bottom-2.5 left-1.5 w-[3px] rounded-full ${accentBar[t.tone]}`} />
            {iconMap[t.tone]}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-bold tracking-tight text-white">{t.title}</p>
              {t.description && (
                <p className="mt-0.5 truncate text-[11px] text-zinc-400">{t.description}</p>
              )}
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              className="rounded-lg p-1 text-zinc-500 transition hover:bg-white/10 hover:text-white"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
