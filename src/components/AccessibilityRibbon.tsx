import {
  Bell,
  BellOff,
  ChevronDown,
  ChevronUp,
  Eye,
  Square,
  Type,
  Volume2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import React, {useState} from 'react';
import type {FontScaleLevel} from '../types';
import {formatDateTimeID} from '../utils/formatters';
import {PWAInstallButton} from './PWAInstallButton';

interface AccessibilityRibbonProps {
  fontScale: FontScaleLevel;
  onChangeFontScale: (level: FontScaleLevel) => void;
  highContrast: boolean;
  onToggleHighContrast: () => void;
  speechRate: number;
  onToggleSpeechRate: () => void;
  isSpeaking: boolean;
  spokenCaption: string;
  onPlayPageGuide: () => void;
  onPlayDailySummary: () => void;
  onStopSpeech: () => void;
  speechSupported: boolean;
  isOnline: boolean;
  wsConnected: boolean;
  lastSyncedAt: string;
  pendingOutboxCount: number;
  notificationsEnabled: boolean;
  onEnableNotifications: () => void;
}

export const AccessibilityRibbon: React.FC<AccessibilityRibbonProps> = ({
  fontScale,
  onChangeFontScale,
  highContrast,
  onToggleHighContrast,
  speechRate,
  onToggleSpeechRate,
  isSpeaking,
  spokenCaption,
  onPlayPageGuide,
  onPlayDailySummary,
  onStopSpeech,
  speechSupported,
  isOnline,
  wsConnected,
  lastSyncedAt,
  pendingOutboxCount,
  notificationsEnabled,
  onEnableNotifications,
}) => {
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);

  return (
    <section
      aria-label="Alat Aksesibilitas, Panduan Suara, dan Status Koneksi"
      className="border-b border-emerald-200/80 bg-white hc-card"
    >
      {/* Mobile Quick Bar (compact on smartphones, keeps 85%+ viewport open) */}
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2 px-4 py-2.5 md:hidden">
        <div className="flex items-center gap-2">
          {speechSupported && (
            <button
              type="button"
              onClick={isSpeaking ? onStopSpeech : onPlayPageGuide}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-bold text-white shadow-sm ${
                isSpeaking ? 'bg-rose-600' : 'bg-emerald-700'
              }`}
            >
              {isSpeaking ? (
                <>
                  <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>Stop Suara</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  <span>Suara Panduan</span>
                </>
              )}
            </button>
          )}
          <PWAInstallButton />
        </div>

        <button
          type="button"
          onClick={() => setMobileToolsOpen((v) => !v)}
          aria-expanded={mobileToolsOpen}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-950"
        >
          <Type className="h-4 w-4" aria-hidden="true" />
          <span>Ukuran &amp; Alat</span>
          {mobileToolsOpen ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Expanded Tools (Always visible on Desktop md+, expandable on Mobile) */}
      <div
        className={`${
          mobileToolsOpen ? 'block' : 'hidden'
        } md:block border-t border-emerald-100 md:border-t-0`}
      >
        <div className="mx-auto flex max-w-[1360px] flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          {/* Voice Guidance Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            {speechSupported ? (
              <>
                <button
                  type="button"
                  onClick={onPlayPageGuide}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
                >
                  <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Panduan Suara</span>
                </button>

                <button
                  type="button"
                  onClick={onPlayDailySummary}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-teal-300 bg-teal-50 px-4 py-2 text-sm font-bold text-teal-950 transition-colors hover:bg-teal-100 whitespace-nowrap shrink-0"
                >
                  <Volume2 className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                  <span>Bacakan Harga Hari Ini</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleSpeechRate}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
                >
                  <span>Kecepatan: {speechRate < 0.95 ? 'Pelan' : 'Normal'}</span>
                </button>

                {isSpeaking && (
                  <button
                    type="button"
                    onClick={onStopSpeech}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-sm font-bold text-white transition-colors hover:bg-rose-700 whitespace-nowrap shrink-0"
                  >
                    <Square className="h-3.5 w-3.5 fill-current shrink-0" aria-hidden="true" />
                    <span>Hentikan</span>
                  </button>
                )}
              </>
            ) : (
              <span className="text-sm text-slate-600">
                Panduan suara tidak didukung pada peramban ini.
              </span>
            )}
          </div>

          {/* Font Size, High Contrast, Notifications, PWA Install */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50/70 p-1"
              role="group"
              aria-label="Ukuran Huruf"
            >
              <span className="inline-flex items-center gap-1 px-2 text-xs font-bold text-emerald-950 whitespace-nowrap shrink-0">
                <Type className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Huruf:</span>
              </span>
              {(
                [
                  {id: 'normal', label: 'Normal'},
                  {id: 'large', label: 'Besar'},
                  {id: 'xlarge', label: 'Ekstra'},
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeFontScale(opt.id)}
                  aria-pressed={fontScale === opt.id}
                  className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                    fontScale === opt.id
                      ? 'bg-emerald-800 text-white shadow-sm'
                      : 'text-emerald-950 hover:bg-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onToggleHighContrast}
              aria-pressed={highContrast}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
                highContrast
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
              }`}
            >
              <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Kontras</span>
            </button>

            <button
              type="button"
              onClick={onEnableNotifications}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
                notificationsEnabled
                  ? 'border-sky-300 bg-sky-50 text-sky-900'
                  : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
              }`}
            >
              {notificationsEnabled ? (
                <Bell className="h-4 w-4 shrink-0 text-sky-700" aria-hidden="true" />
              ) : (
                <BellOff className="h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
              )}
              <span>{notificationsEnabled ? 'Notifikasi Aktif' : 'Notifikasi'}</span>
            </button>

            <div className="hidden md:block">
              <PWAInstallButton />
            </div>
          </div>
        </div>
      </div>

      {/* Live Connection & Spoken Caption Strip */}
      <div className="border-t border-emerald-100 bg-emerald-50/50 px-4 py-2 sm:px-6">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-slate-700">
          <div className="flex flex-wrap items-center gap-2.5">
            {isOnline ? (
              <span className="inline-flex items-center gap-1.5 font-bold text-emerald-800">
                <Wifi className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <span>{wsConnected ? 'Terhubung Real-time' : 'Online'}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-bold text-amber-800">
                <WifiOff className="h-4 w-4 text-amber-700" aria-hidden="true" />
                <span>Mode Offline — Data tersimpan</span>
              </span>
            )}
            <span aria-hidden="true" className="text-slate-400">·</span>
            <span className="hc-muted">
              Update: <strong className="font-mono text-slate-900">{formatDateTimeID(lastSyncedAt)}</strong>
            </span>
            {pendingOutboxCount > 0 && (
              <>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span className="font-bold text-amber-800">
                  {pendingOutboxCount} kiriman antre offline
                </span>
              </>
            )}
          </div>

          {isSpeaking && spokenCaption && (
            <p className="text-sm font-semibold text-emerald-950" aria-live="polite">
              Sedang dibacakan: &ldquo;{spokenCaption.slice(0, 110)}
              {spokenCaption.length > 110 ? '...' : ''}&rdquo;
            </p>
          )}
        </div>
      </div>
    </section>
  );
};
