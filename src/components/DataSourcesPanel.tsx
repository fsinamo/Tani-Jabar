import {Building2, CheckCircle2, Database, FileDown, RefreshCw} from 'lucide-react';
import React from 'react';
import type {AgencySource} from '../types';
import {formatDateTimeID} from '../utils/formatters';

interface DataSourcesPanelProps {
  agencies: AgencySource[];
  lastSyncedAt: string;
  isOnline: boolean;
  syncing: boolean;
  syncNotice: string;
  cachedBytes: number;
  pendingOutboxCount: number;
  onSyncAgencies: () => void;
  onSaveOfflineCopy: () => void;
  onExportPDF: () => void;
}

export const DataSourcesPanel: React.FC<DataSourcesPanelProps> = ({
  agencies,
  lastSyncedAt,
  isOnline,
  syncing,
  syncNotice,
  cachedBytes,
  pendingOutboxCount,
  onSyncAgencies,
  onSaveOfflineCopy,
  onExportPDF,
}) => {
  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Agency Data Integration Section */}
      <section className="rounded-3xl border border-emerald-200/80 bg-white p-5 sm:p-6 hc-card">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-bold text-emerald-700">
              Integrasi Data Resmi Pemerintah &amp; Pasar Mitra
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              Sumber Data Harga Instansi Terhubung
            </h1>
            <p className="mt-1.5 max-w-3xl text-base text-slate-600 hc-muted">
              Harga komoditas sayuran Jawa Barat diselaraskan dari Dinas Pertanian, Disperindag,
              Badan Pangan Nasional, Bank Indonesia, serta jaringan pasar induk.
            </p>
          </div>

          <button
            type="button"
            onClick={onSyncAgencies}
            disabled={!isOnline || syncing}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-base font-bold text-white shadow-sm transition-colors hover:bg-emerald-800 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-5 w-5 shrink-0 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{syncing ? 'Menyinkronkan...' : 'Sinkronkan Data Instansi'}</span>
          </button>
        </div>

        {syncNotice && (
          <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-semibold text-emerald-950">
            {syncNotice}
          </p>
        )}

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {agencies.map((agency, idx) => {
            const tint =
              idx % 3 === 0
                ? 'border-emerald-200 bg-emerald-50/50'
                : idx % 3 === 1
                  ? 'border-sky-200 bg-sky-50/50'
                  : 'border-amber-200 bg-amber-50/50';
            return (
              <article
                key={agency.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 hc-card ${tint}`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                      <Building2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                      <span>{agency.type}</span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        agency.status === 'terhubung' ? 'text-emerald-700' : 'text-amber-800'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {agency.status === 'terhubung' ? 'Terhubung' : 'Cadangan Terverifikasi'}
                      </span>
                    </span>
                  </div>

                  <h2 className="mt-2 text-lg font-bold text-slate-900">{agency.name}</h2>
                  <p className="mt-1 text-base text-slate-700">{agency.coverage}</p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3 text-sm text-slate-600">
                  <span>{agency.endpointLabel}</span>
                  <span className="font-mono tabular-nums">
                    {agency.recordsCount} komoditas · {formatDateTimeID(agency.lastSyncAt)}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Offline Mode & Printable PDF Tools */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-teal-200 bg-white p-5 sm:p-6 hc-card">
          <div className="flex items-center gap-2 text-sm font-bold text-teal-800">
            <Database className="h-4 w-4" aria-hidden="true" />
            <span>Akses Area Terpencil Tanpa Sinyal</span>
          </div>
          <h2 className="mt-1 text-xl font-bold text-slate-900">
            Penyimpanan Mode Offline di HP
          </h2>
          <p className="mt-2 text-base leading-relaxed text-slate-700 hc-muted">
            Daftar harga harian, grafik tren bulanan, dan diskusi forum disimpan otomatis di perangkat
            Anda. Tekan tombol di bawah sebelum berangkat ke kebun atau pegunungan agar data paling
            baru tetap terbuka tanpa internet.
          </p>

          <dl className="mt-4 grid grid-cols-1 gap-3 rounded-2xl bg-[#F4F8F2] p-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-slate-600">Update Terakhir</dt>
              <dd className="mt-0.5 font-mono font-bold text-slate-900">
                {formatDateTimeID(lastSyncedAt)}
              </dd>
            </div>
            <div>
              <dt className="text-slate-600">Ukuran Cache</dt>
              <dd className="mt-0.5 font-mono font-bold text-slate-900 tabular-nums">
                {(cachedBytes / 1024).toFixed(1)} KB
              </dd>
            </div>
            <div>
              <dt className="text-slate-600">Antrean Offline</dt>
              <dd className="mt-0.5 font-mono font-bold text-slate-900 tabular-nums">
                {pendingOutboxCount} item
              </dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={onSaveOfflineCopy}
            className="mt-5 inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-base font-bold text-white hover:bg-teal-800"
          >
            <Database className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Simpan Salinan Offline Terbaru</span>
          </button>
        </div>

        <div className="rounded-3xl border border-amber-200 bg-white p-5 sm:p-6 hc-card">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-800">
            <FileDown className="h-4 w-4" aria-hidden="true" />
            <span>Dokumen Siap Cetak &amp; Dibagikan</span>
          </div>
          <h2 className="mt-1 text-xl font-bold text-slate-900">
            Ekspor Laporan Harga Format PDF
          </h2>
          <p className="mt-2 text-base leading-relaxed text-slate-700 hc-muted">
            Unduh ringkasan resmi daftar harga sayuran Jawa Barat, catatan perubahan harian, dan
            panduan bulan harga puncak dalam berkas PDF ukuran A4. Mudah dibagikan lewat WhatsApp
            atau dicetak untuk papan pengumuman kelompok tani.
          </p>

          <button
            type="button"
            onClick={onExportPDF}
            className="mt-6 inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-base font-bold text-slate-950 shadow-sm hover:bg-amber-400"
          >
            <FileDown className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Unduh Laporan PDF Sekarang</span>
          </button>
        </div>
      </section>
    </div>
  );
};
