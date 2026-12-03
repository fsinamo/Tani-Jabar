import {CheckCircle2, Download, Smartphone, X} from 'lucide-react';
import React, {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return (
      <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-100 px-3 py-1.5 text-sm font-semibold text-emerald-900 whitespace-nowrap shrink-0">
        <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
        <span>Terpasang di HP</span>
      </span>
    );
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuideModal(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3.5 py-2 text-sm font-bold text-white shadow-sm transition-transform hover:from-amber-600 hover:to-orange-600 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{isInstallable ? 'Pasang Aplikasi' : 'Pasang di HP (PWA)'}</span>
      </button>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:rounded-2xl">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden" />
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                  <Smartphone className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 id="pwa-guide-title" className="text-lg font-bold text-slate-900">
                  Pasang TaniJabar di Layar Utama HP
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="min-h-[40px] min-w-[40px] rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                aria-label="Tutup panduan instalasi"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-base text-slate-700 list-decimal list-inside">
                <li>
                  Buka aplikasi ini di peramban <strong>Safari</strong>.
                </li>
                <li>
                  Ketuk tombol <strong>Bagikan (Share)</strong> di bagian bawah layar.
                </li>
                <li>
                  Pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-base text-slate-700 list-decimal list-inside">
                <li>
                  Buka halaman ini menggunakan <strong>Chrome</strong> atau <strong>Edge</strong> di HP Android.
                </li>
                <li>
                  Ketuk ikon menu <strong>titik tiga (⋮)</strong> di pojok kanan atas peramban.
                </li>
                <li>
                  Pilih <strong>Instal Aplikasi</strong> atau <strong>Tambahkan ke Layar Utama</strong> agar bisa dibuka kapan saja termasuk saat offline di kebun.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="mt-6 w-full min-h-[48px] rounded-xl bg-emerald-800 px-4 py-3 text-base font-bold text-white hover:bg-emerald-900"
            >
              Saya Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};
