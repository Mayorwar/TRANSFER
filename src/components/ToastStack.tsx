import React from 'react';
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed bottom-[88px] left-1/2 z-50 flex w-full max-w-[398px] -translate-x-1/2 flex-col gap-2 px-4 sm:absolute sm:bottom-[86px]">
      {toasts.slice(0, 1).map((t) => {
        const iconMap = {
          success: <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#34D399]" />,
          info: <Info className="h-4.5 w-4.5 shrink-0 text-[#FACC15]" />,
          warning: <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-[#FACC15]" />,
          danger: <XCircle className="h-4.5 w-4.5 shrink-0 text-[#FB7185]" />,
        };

        const ringMap = {
          success: 'ring-emerald-400/30',
          info: 'ring-yellow-400/30',
          warning: 'ring-yellow-400/40',
          danger: 'ring-rose-400/35',
        };

        return (
          <div
            key={t.id}
            className={`animate-toast-in pointer-events-auto flex items-center gap-3 rounded-2xl bg-[#07142B]/96 px-4 py-3 text-white ring-1 backdrop-blur-xl shadow-[0_18px_36px_-8px_rgba(7,20,43,0.55)] ${ringMap[t.tone]}`}
          >
            {iconMap[t.tone]}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-bold text-white">{t.title}</p>
              {t.description && (
                <p className="mt-0.5 truncate text-[11px] text-blue-100/75">{t.description}</p>
              )}
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              className="rounded-full p-1 text-white/50 transition hover:bg-white/10 hover:text-white"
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
