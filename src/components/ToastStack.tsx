import React from 'react';
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed bottom-[78px] left-1/2 z-50 flex w-full max-w-[396px] -translate-x-1/2 flex-col gap-2 px-4 sm:absolute sm:bottom-[74px]">
      {toasts.slice(0, 1).map((t) => {
        const iconMap = {
          success: <CheckCircle2 className="h-4 w-4 shrink-0 text-[#34D399]" />,
          info: <Info className="h-4 w-4 shrink-0 text-[#60A5FA]" />,
          warning: <AlertTriangle className="h-4 w-4 shrink-0 text-[#FBBF24]" />,
          danger: <XCircle className="h-4 w-4 shrink-0 text-[#F87171]" />,
        };

        return (
          <div
            key={t.id}
            className="animate-toast-in pointer-events-auto flex items-center gap-2.5 rounded-2xl bg-[#09090B] px-4 py-3 text-white shadow-[0_14px_30px_rgba(0,0,0,0.28)]"
          >
            {iconMap[t.tone]}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-semibold text-white">{t.title}</p>
              {t.description && (
                <p className="truncate text-[11px] text-white/60">{t.description}</p>
              )}
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              className="rounded-full p-1 text-white/40 transition hover:bg-white/10 hover:text-white"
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
