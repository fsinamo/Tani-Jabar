import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  PlusCircle,
  Search,
  Volume2,
} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import type {CommodityCategory, CommodityPrice, PriceAlert, WestJavaRegion} from '../types';
import {
  formatDateTimeID,
  formatRelativeTimeID,
  formatRupiah,
  getCategoryLabel,
  getPriceChange,
} from '../utils/formatters';
import {VegetableIcon} from './VegetableIcon';

interface PriceDashboardProps {
  commodities: CommodityPrice[];
  alerts: PriceAlert[];
  lastSyncedAt: string;
  onSpeakText: (text: string) => void;
  onOpenReportModal: (commodityId?: string) => void;
  onSelectCommodityTrend: (commodityId: string) => void;
}

const REGIONS: Array<'Semua' | WestJavaRegion> = [
  'Semua',
  'Bandung & Lembang',
  'Garut & Tasikmalaya',
  'Bogor & Cianjur',
  'Purwakarta & Bekasi',
  'Cirebon & Majalengka',
];

const CATEGORIES: Array<{id: 'semua' | CommodityCategory; label: string}> = [
  {id: 'semua', label: 'Semua'},
  {id: 'cabai-bumbu', label: 'Cabai & Bumbu'},
  {id: 'sayur-daun', label: 'Sayur Daun'},
  {id: 'umbi-buah', label: 'Umbi & Buah'},
];

const MiniSparkline: React.FC<{values: number[]; direction: 'naik' | 'turun' | 'stabil'}> = ({
  values,
  direction,
}) => {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(1, max - min);
  const width = 88;
  const height = 28;
  const points = values
    .map((v, idx) => {
      const x = (idx / (values.length - 1)) * width;
      const y = height - ((v - min) / range) * (height - 6) - 3;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const stroke =
    direction === 'naik' ? '#059669' : direction === 'turun' ? '#E11D48' : '#0284C7';

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="2.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
};

export const PriceDashboard: React.FC<PriceDashboardProps> = ({
  commodities,
  alerts,
  lastSyncedAt,
  onSpeakText,
  onOpenReportModal,
  onSelectCommodityTrend,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<'Semua' | WestJavaRegion>('Semua');
  const [selectedCategory, setSelectedCategory] = useState<'semua' | CommodityCategory>('semua');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return commodities.filter((item) => {
      if (selectedRegion !== 'Semua' && item.region !== selectedRegion) return false;
      if (selectedCategory !== 'semua' && item.category !== selectedCategory) return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.localName.toLowerCase().includes(q) &&
        !item.market.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [commodities, searchQuery, selectedRegion, selectedCategory]);

  const stats = useMemo(() => {
    let naikCount = 0;
    let turunCount = 0;
    let stabilCount = 0;
    commodities.forEach((c) => {
      const {direction} = getPriceChange(c);
      if (direction === 'naik') naikCount += 1;
      else if (direction === 'turun') turunCount += 1;
      else stabilCount += 1;
    });
    return {naikCount, turunCount, stabilCount};
  }, [commodities]);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Vibrant Hero Overview Card */}
      <section className="overflow-hidden rounded-3xl border border-emerald-700/20 bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-800 text-white shadow-sm">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-between p-5 sm:p-8 lg:col-span-7">
            <div>
              <p className="text-sm font-semibold text-amber-300">
                Pantauan Pasar Sentra Jawa Barat · {commodities.length} Komoditas
              </p>
              <h1
                className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl"
                style={{textWrap: 'balance'}}
              >
                Harga Sayuran Real-Time untuk Petani Jawa Barat
              </h1>
              <p className="mt-2.5 max-w-2xl text-base leading-relaxed text-emerald-50/95">
                Informasi resmi dari Dinas Pertanian, Disperindag, Badan Pangan Nasional, Bank
                Indonesia, serta pasar induk. Siap diakses di HP dan tetap bisa dibuka saat offline.
              </p>
            </div>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <button
                type="button"
                onClick={() => onOpenReportModal()}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-base font-bold text-slate-950 shadow-sm transition-colors hover:bg-amber-400 active:scale-[0.98] whitespace-nowrap"
              >
                <PlusCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Lapor Harga Lapangan</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onSpeakText(
                    `Saat ini tercatat ${stats.naikCount} komoditas mengalami kenaikan harga, ${stats.turunCount} komoditas turun, dan ${stats.stabilCount} komoditas stabil di pasar sentra Jawa Barat. Pembaruan terakhir pukul ${formatDateTimeID(lastSyncedAt)}.`,
                  )
                }
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/15 px-5 py-3 text-base font-bold text-white backdrop-blur-sm transition-colors hover:bg-white/25 whitespace-nowrap"
              >
                <Volume2 className="h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" />
                <span>Dengarkan Ringkasan</span>
              </button>
            </div>
          </div>

          <div className="relative min-h-[190px] sm:min-h-[230px] bg-emerald-950 lg:col-span-5">
            {!heroImgFailed ? (
              <img
                src="/src/assets/images/hero_jabar_farm_1796272473268.jpg"
                alt="Lahan sayuran terasering di dataran tinggi Lembang, Jawa Barat"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-900 to-teal-900 p-6 text-emerald-100">
                <span className="text-base font-semibold">Sentra Sayuran Jawa Barat</span>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="absolute bottom-3.5 left-4 right-4 text-white">
              <p className="text-xs sm:text-sm font-semibold text-amber-200">
                Pergerakan Pasar Hari Ini
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-sm sm:text-base font-bold tabular-nums">
                <span className="text-emerald-300">▲ Naik: {stats.naikCount}</span>
                <span aria-hidden="true">·</span>
                <span className="text-rose-300">▼ Turun: {stats.turunCount}</span>
                <span aria-hidden="true">·</span>
                <span className="text-sky-200">● Stabil: {stats.stabilCount}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Colorful Daily Real-Time Price Change Notifications */}
      <section aria-labelledby="alerts-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="alerts-heading" className="text-lg font-bold text-slate-900">
            Notifikasi Perubahan Harga Harian
          </h2>
          <span className="text-sm text-slate-600 hc-muted">
            Pembaruan otomatis pasar Jawa Barat
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {alerts.slice(0, 3).map((alert) => {
            const isUp = alert.direction === 'naik';
            const isDown = alert.direction === 'turun';
            const cardTone = isUp
              ? 'border-emerald-200 bg-emerald-50/75'
              : isDown
                ? 'border-rose-200 bg-rose-50/75'
                : 'border-sky-200 bg-sky-50/75';
            return (
              <article
                key={alert.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 hc-card ${cardTone}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-sm font-bold">
                    <span
                      className={`inline-flex items-center gap-1 ${
                        isUp ? 'text-emerald-800' : isDown ? 'text-rose-700' : 'text-sky-800'
                      }`}
                    >
                      {isUp && <ArrowUpRight className="h-4 w-4" aria-hidden="true" />}
                      {isDown && <ArrowDownRight className="h-4 w-4" aria-hidden="true" />}
                      {!isUp && !isDown && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                      <span>
                        {isUp
                          ? `NAIK +${Math.abs(alert.changePercent)}%`
                          : isDown
                            ? `TURUN -${Math.abs(alert.changePercent)}%`
                            : 'STABIL'}
                      </span>
                    </span>
                    <span className="font-normal text-slate-600">
                      {formatRelativeTimeID(alert.createdAt)}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900">
                    {alert.commodityName}
                  </h3>
                  <p className="mt-1 text-sm text-slate-700 hc-muted">{alert.message}</p>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-2.5 text-sm">
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    {formatRupiah(alert.oldPrice)} → {formatRupiah(alert.newPrice)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSpeakText(alert.message)}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-white px-3 py-1 text-sm font-bold text-emerald-900 shadow-xs hover:bg-emerald-100"
                    aria-label={`Dengarkan notifikasi ${alert.commodityName}`}
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    <span>Dengar</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Mobile-Friendly Filter & Search Bar */}
      <section
        aria-label="Pencarian dan Penyaringan Harga"
        className="rounded-2xl border border-emerald-200/80 bg-white p-4 sm:p-5 hc-card"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <label htmlFor="commodity-search" className="block text-sm font-bold text-slate-800">
              Cari Sayuran atau Pasar
            </label>
            <div className="relative mt-1.5">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-emerald-700"
                aria-hidden="true"
              />
              <input
                id="commodity-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cabai, Tomat, Lembang, Garut..."
                className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white pl-11 pr-4 text-base text-slate-900 placeholder:text-slate-500 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
              />
            </div>
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="region-select" className="block text-sm font-bold text-slate-800">
              Wilayah Jawa Barat
            </label>
            <select
              id="region-select"
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value as 'Semua' | WestJavaRegion)}
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base font-medium text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
            >
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r === 'Semua' ? 'Semua Wilayah Jabar' : r}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-4">
            <span className="block text-sm font-bold text-slate-800">Kelompok Komoditas</span>
            <div className="mt-1.5 flex gap-1.5 overflow-x-auto rounded-xl bg-emerald-50 p-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`min-h-[40px] flex-1 rounded-lg px-3 py-1.5 text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
                    selectedCategory === cat.id
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'text-emerald-950 hover:bg-white'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Commodity Price Cards Grid */}
      <section aria-labelledby="price-list-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="price-list-heading" className="text-xl font-bold text-slate-900">
            Daftar Harga Sayuran Hari Ini ({filtered.length})
          </h2>
          <p className="text-sm text-slate-600 hc-muted">
            Harga Petani (kebun/lapak) · Harga Eceran (pasar rakyat)
          </p>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center hc-card">
            <p className="text-lg font-bold text-slate-900">
              Komoditas yang dicari tidak ditemukan.
            </p>
            <p className="mt-1 text-base text-slate-600">
              Coba hapus kata kunci pencarian atau pilih &ldquo;Semua Wilayah Jabar&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedRegion('Semua');
                setSelectedCategory('semua');
              }}
              className="mt-4 min-h-[46px] rounded-xl bg-emerald-700 px-5 py-2.5 text-base font-bold text-white hover:bg-emerald-800"
            >
              Tampilkan Semua Sayuran
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((item) => {
              const {diff, pct, direction} = getPriceChange(item);
              const isUp = direction === 'naik';
              const isDown = direction === 'turun';

              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 transition-colors hover:border-emerald-300 hc-card"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <VegetableIcon commodityId={item.id} category={item.category} />
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-slate-600 hc-muted">
                            <span className="font-semibold text-emerald-800">
                              {getCategoryLabel(item.category)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{item.region}</span>
                          </div>
                          <h3 className="mt-0.5 text-lg font-bold text-slate-900 leading-snug">
                            {item.name}
                          </h3>
                          <p className="text-sm text-slate-600 hc-muted">{item.localName}</p>
                        </div>
                      </div>
                      <MiniSparkline values={item.weeklyHistory} direction={direction} />
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#F4F8F2] p-3.5">
                      <div>
                        <span className="block text-xs sm:text-sm font-semibold text-slate-600 hc-muted">
                          Harga Petani / kg
                        </span>
                        <span className="mt-0.5 block font-mono text-xl sm:text-2xl font-bold text-emerald-950 tabular-nums">
                          {formatRupiah(item.farmerPrice)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-xs sm:text-sm font-semibold text-slate-600 hc-muted">
                          Harga Eceran / kg
                        </span>
                        <span className="mt-0.5 block font-mono text-lg sm:text-xl font-bold text-slate-700 tabular-nums">
                          {formatRupiah(item.retailPrice)}
                        </span>
                      </div>
                    </div>

                    {/* Explicit text + icon directional status */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span
                        className={`inline-flex items-center gap-1 font-bold tabular-nums ${
                          isUp ? 'text-emerald-700' : isDown ? 'text-rose-700' : 'text-sky-800'
                        }`}
                      >
                        {isUp && <ArrowUpRight className="h-4 w-4" aria-hidden="true" />}
                        {isDown && <ArrowDownRight className="h-4 w-4" aria-hidden="true" />}
                        {!isUp && !isDown && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                        <span>
                          {isUp
                            ? `Naik ${formatRupiah(Math.abs(diff))} (+${Math.abs(pct)}%)`
                            : isDown
                              ? `Turun ${formatRupiah(Math.abs(diff))} (-${Math.abs(pct)}%)`
                              : 'Harga Stabil vs Kemarin'}
                        </span>
                      </span>
                    </div>

                    <p className="mt-1.5 text-sm text-slate-600 hc-muted">
                      {item.market} · {item.agencySource}
                    </p>
                  </div>

                  {/* Mobile-first touch actions */}
                  <div className="mt-4 grid grid-cols-3 gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        onSpeakText(
                          `${item.name}, di ${item.market}. Harga petani saat ini ${item.farmerPrice.toLocaleString('id-ID')} rupiah per kilogram, dan harga eceran ${item.retailPrice.toLocaleString('id-ID')} rupiah per kilogram. Dibanding kemarin harga ${
                            isUp
                              ? `naik ${Math.abs(diff).toLocaleString('id-ID')} rupiah`
                              : isDown
                                ? `turun ${Math.abs(diff).toLocaleString('id-ID')} rupiah`
                                : 'stabil'
                          }.`,
                        )
                      }
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm font-bold text-slate-900 hover:bg-slate-50 whitespace-nowrap"
                    >
                      <Volume2 className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
                      <span>Dengar</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectCommodityTrend(item.id)}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-emerald-700 px-2.5 py-2 text-sm font-bold text-white hover:bg-emerald-800 whitespace-nowrap"
                    >
                      Tren Panen
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenReportModal(item.id)}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-2 text-sm font-bold text-amber-950 hover:bg-amber-100 whitespace-nowrap"
                    >
                      Perbarui
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
