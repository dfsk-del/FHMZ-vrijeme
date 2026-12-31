import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          compact
            ? 'inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0'
            : 'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0'
        }
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{compact ? 'Instaliraj' : 'Instaliraj na telefon'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800 p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-4 sm:hidden" />
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-sky-500/10 flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                </div>
                <div>
                  <h3
                    id="install-guide-title"
                    className="text-base font-semibold text-slate-900 dark:text-white"
                  >
                    {isIOS ? 'Dodaj na iPhone / iPad' : 'Instaliraj kao Android aplikaciju'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Radi kao prava aplikacija i čuva zadnju prognozu
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label="Zatvori"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-5 space-y-3 text-sm text-slate-700 dark:text-slate-300 list-decimal list-inside leading-relaxed">
                <li>
                  Otvorite ovu stranicu u pregledniku <strong className="text-slate-900 dark:text-white">Safari</strong>.
                </li>
                <li>
                  Dodirnite dugme <strong className="text-slate-900 dark:text-white">Dijeli (Share)</strong> na donjoj traci.
                </li>
                <li>
                  Odaberite <strong className="text-slate-900 dark:text-white">Dodaj na početni ekran</strong>.
                </li>
              </ol>
            ) : (
              <ol className="mt-5 space-y-3 text-sm text-slate-700 dark:text-slate-300 list-decimal list-inside leading-relaxed">
                <li>
                  Otvorite aplikaciju u <strong className="text-slate-900 dark:text-white">Google Chrome</strong> pregledniku na Android telefonu.
                </li>
                <li>
                  Dodirnite meni <strong className="text-slate-900 dark:text-white">⋮</strong> u gornjem desnom uglu.
                </li>
                <li>
                  Odaberite <strong className="text-slate-900 dark:text-white">Instaliraj aplikaciju</strong> ili{' '}
                  <strong className="text-slate-900 dark:text-white">Dodaj na početni ekran</strong>.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full min-h-[48px] rounded-xl bg-slate-900 dark:bg-sky-600 text-white text-sm font-semibold hover:bg-slate-800 dark:hover:bg-sky-500 transition-colors"
            >
              U redu
            </button>
          </div>
        </div>
      )}
    </>
  );
}
