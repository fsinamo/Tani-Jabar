import {Calendar, Sprout, TrendingUp, Volume2} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import type {CommodityPrice} from '../types';
import {formatRupiah} from '../utils/formatters';
import {VegetableIcon} from './VegetableIcon';

interface TrendAndHarvestProps {
  commodities: CommodityPrice[];
  selectedCommodityId: string;
  onSelectCommodityId: (id: string) => void;
  onSpeakText: (text: string) => void;
}

const MONTH_FULL_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const TrendAndHarvest: React.FC<TrendAndHarvestProps> = ({
  commodities,
  selectedCommodityId,
  onSelectCommodityId,
  onSpeakText,
}) => {
  const commodity = useMemo(
    () => commodities.find((c) => c.id === selectedCommodityId) || commodities[0],
    [commodities, selectedCommodityId],
  );

  const [activeMonthIdx, setActiveMonthIdx] = useState<number>(new Date().getMonth());
  const [plantingDate, setPlantingDate] = useState<string>(() => {
    const today = new Date();
    return today.toISOString().slice(0, 10);
  });
  const [areaUnit, setAreaUnit] = useState<'bata' | 'hektar'>('bata');
  const [areaValue, setAreaValue] = useState<string>('100');

  const chartStats = useMemo(() => {
    if (!commodity) return null;
    const trends = commodity.monthlyTrends;
    const maxVal = Math.max(...trends.map((t) => t.avgRetailPrice));
    const minFarmer = Math.min(...trends.map((t) => t.avgFarmerPrice));
    const maxFarmer = Math.max(...trends.map((t) => t.avgFarmerPrice));
    const avgYear = Math.round(
      trends.reduce((acc, t) => acc + t.avgFarmerPrice, 0) / trends.length,
    );
    return {trends, maxVal, minFarmer, maxFarmer, avgYear};
  }, [commodity]);

  const harvestPlan = useMemo(() => {
    if (!commodity || !chartStats) return null;
    const start = new Date(plantingDate || Date.now());
    if (Number.isNaN(start.getTime())) return null;

    const harvestDate = new Date(start.getTime() + commodity.harvestDays * 86400000);
    const harvestMonthIdx = harvestDate.getMonth();
    const trendPoint = commodity.monthlyTrends[harvestMonthIdx];

    const numericArea = Math.max(0.1, Number(areaValue) || 1);
    const hectares = areaUnit === 'hektar' ? numericArea : numericArea / 700;
    const estimatedYieldKg = Math.round(hectares * commodity.yieldPerHaKg);
    const estimatedRevenue = estimatedYieldKg * (trendPoint?.avgFarmerPrice ?? commodity.farmerPrice);

    const isPeak = commodity.peakPriceMonths.includes(harvestMonthIdx);
    const isGlut = commodity.glutMonths.includes(harvestMonthIdx);

    let statusLabel = 'Peluang Harga Seimbang';
    let recommendation =
      'Bulan panen berada pada periode harga normal. Pastikan pasokan pupuk dan kontrak pembeli tetap terjaga.';
    let tone: 'good' | 'neutral' | 'warn' = 'neutral';

    if (isPeak) {
      statusLabel = 'Waktu Panen Optimal (Harga Tinggi)';
      recommendation = `Sangat baik! Bulan ${MONTH_FULL_ID[harvestMonthIdx]} secara historis merupakan periode harga kuat karena permintaan tinggi atau pasokan terbatas.`;
      tone = 'good';
    } else if (isGlut) {
      statusLabel = 'Waspada Panen Raya (Harga Cenderung Turun)';
      recommendation = `Bulan ${MONTH_FULL_ID[harvestMonthIdx]} sering bertepatan dengan panen raya di Jawa Barat. Pertimbangkan menggeser tanam 3–4 minggu atau menyiapkan mitra serapan langsung.`;
      tone = 'warn';
    }

    const primaryPeakMonth = commodity.peakPriceMonths[0] ?? 11;
    const suggestedPlantDate = new Date(harvestDate.getFullYear(), primaryPeakMonth, 15);
    suggestedPlantDate.setDate(suggestedPlantDate.getDate() - commodity.harvestDays);
    const suggestedPlantMonth = MONTH_FULL_ID[suggestedPlantDate.getMonth()];

    return {
      harvestDate,
      harvestMonthName: MONTH_FULL_ID[harvestMonthIdx],
      harvestMonthIdx,
      trendPoint,
      estimatedYieldKg,
      estimatedRevenue,
      statusLabel,
      recommendation,
      tone,
      suggestedPlantMonth,
      peakMonthsLabel: commodity.peakPriceMonths.map((m) => MONTH_FULL_ID[m]).join(', '),
    };
  }, [commodity, chartStats, plantingDate, areaUnit, areaValue]);

  if (!commodity || !chartStats) {
    return null;
  }

  const activePoint = chartStats.trends[activeMonthIdx] || chartStats.trends[0];

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header + Commodity Selector */}
      <section className="rounded-3xl border border-emerald-200/80 bg-white p-5 sm:p-6 hc-card">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex items-start gap-3.5">
            <VegetableIcon commodityId={commodity.id} category={commodity.category} />
            <div>
              <p className="text-sm font-bold text-emerald-700">
                Dasbor Analitik Tren Bulanan &amp; Rencana Panen
              </p>
              <h1 className="mt-0.5 text-2xl font-bold text-slate-900 sm:text-3xl">
                Analisis Tren Harga {commodity.name}
              </h1>
              <p className="mt-1 text-base text-slate-600 hc-muted">
                Amati pola harga 12 bulan untuk memilih waktu tanam dan panen yang paling menguntungkan.
              </p>
            </div>
          </div>

          <div className="w-full lg:w-80">
            <label htmlFor="trend-commodity-select" className="block text-sm font-bold text-slate-800">
              Pilih Komoditas Sayuran
            </label>
            <select
              id="trend-commodity-select"
              value={commodity.id}
              onChange={(e) => onSelectCommodityId(e.target.value)}
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base font-semibold text-slate-900"
            >
              {commodities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.region})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Colorful KPI Strip */}
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl bg-emerald-50 p-4">
            <span className="text-xs sm:text-sm font-semibold text-emerald-900">Harga Petani Kini</span>
            <p className="mt-1 font-mono text-xl sm:text-2xl font-bold text-emerald-950 tabular-nums">
              {formatRupiah(commodity.farmerPrice)}/kg
            </p>
          </div>
          <div className="rounded-2xl bg-sky-50 p-4">
            <span className="text-xs sm:text-sm font-semibold text-sky-900">Rata-Rata Setahun</span>
            <p className="mt-1 font-mono text-xl sm:text-2xl font-bold text-sky-950 tabular-nums">
              {formatRupiah(chartStats.avgYear)}/kg
            </p>
          </div>
          <div className="rounded-2xl bg-amber-50 p-4">
            <span className="text-xs sm:text-sm font-semibold text-amber-900">Rentang Harga 12 Bln</span>
            <p className="mt-1 font-mono text-base sm:text-lg font-bold text-amber-950 tabular-nums">
              {formatRupiah(chartStats.minFarmer)} – {formatRupiah(chartStats.maxFarmer)}
            </p>
          </div>
          <div className="rounded-2xl bg-teal-50 p-4">
            <span className="text-xs sm:text-sm font-semibold text-teal-900">Umur &amp; Hasil Panen</span>
            <p className="mt-1 text-base sm:text-lg font-bold text-teal-950 tabular-nums">
              {commodity.harvestDays} Hari · {(commodity.yieldPerHaKg / 1000).toFixed(1)} Ton/Ha
            </p>
          </div>
        </div>
      </section>

      {/* Interactive 12-Month Visual Bar Chart */}
      <section aria-labelledby="monthly-chart-heading" className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 hc-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="monthly-chart-heading" className="text-xl font-bold text-slate-900">
              Grafik Tren Harga Bulanan (Januari – Desember)
            </h2>
            <p className="mt-1 text-sm text-slate-600 hc-muted">
              Geser atau ketuk batang bulan untuk melihat perkiraan harga dan situasi pasokan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm font-semibold">
            <span className="inline-flex items-center gap-2 text-slate-800">
              <span className="inline-block h-3.5 w-3.5 rounded-sm bg-emerald-600" aria-hidden="true" />
              Harga Petani
            </span>
            <span className="inline-flex items-center gap-2 text-slate-800">
              <span className="inline-block h-3.5 w-3.5 rounded-sm bg-amber-500" aria-hidden="true" />
              Bulan Harga Puncak
            </span>
            <span className="inline-flex items-center gap-2 text-slate-800">
              <span className="inline-block h-3.5 w-3.5 rounded-sm bg-sky-300" aria-hidden="true" />
              Harga Eceran
            </span>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto pb-2">
          <div className="grid min-w-[660px] grid-cols-12 items-end gap-2 pt-8">
            {chartStats.trends.map((point) => {
              const farmerHeightPct = Math.max(
                16,
                Math.round((point.avgFarmerPrice / chartStats.maxVal) * 180),
              );
              const retailHeightPct = Math.max(
                20,
                Math.round((point.avgRetailPrice / chartStats.maxVal) * 180),
              );
              const isSelected = activeMonthIdx === point.monthIndex;
              const isPeak = commodity.peakPriceMonths.includes(point.monthIndex);

              return (
                <button
                  key={point.month}
                  type="button"
                  onClick={() => setActiveMonthIdx(point.monthIndex)}
                  aria-pressed={isSelected}
                  className={`flex flex-col items-center rounded-2xl border p-2 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-700 ${
                    isSelected
                      ? 'border-emerald-600 bg-emerald-50 shadow-xs'
                      : 'border-transparent hover:border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span className="mb-2 font-mono text-xs font-bold text-slate-800 tabular-nums">
                    {(point.avgFarmerPrice / 1000).toFixed(1)}rb
                  </span>

                  <div className="flex h-[185px] w-full items-end justify-center gap-1">
                    <div
                      style={{height: `${farmerHeightPct}px`}}
                      className={`w-4 rounded-t-lg sm:w-5 ${
                        isPeak
                          ? 'bg-gradient-to-t from-amber-500 to-orange-400'
                          : 'bg-gradient-to-t from-emerald-700 to-teal-500'
                      }`}
                    />
                    <div
                      style={{height: `${retailHeightPct}px`}}
                      className="w-2.5 rounded-t-lg bg-sky-300 sm:w-3"
                    />
                  </div>

                  <span
                    className={`mt-2 text-sm font-bold ${
                      isSelected ? 'text-emerald-900' : 'text-slate-700'
                    }`}
                  >
                    {point.month}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Month Detail Strip */}
        <div className="mt-5 flex flex-col justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-emerald-900">
              <TrendingUp className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              <span>Rincian Bulan {MONTH_FULL_ID[activePoint.monthIndex]}</span>
              <span aria-hidden="true">·</span>
              <span>
                {commodity.peakPriceMonths.includes(activePoint.monthIndex)
                  ? 'Periode Harga Puncak'
                  : commodity.glutMonths.includes(activePoint.monthIndex)
                    ? 'Periode Panen Raya'
                    : 'Periode Normal'}
              </span>
            </div>
            <p className="mt-1 text-base font-medium text-slate-900">{activePoint.seasonalNote}</p>
            <p className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
              Petani: {formatRupiah(activePoint.avgFarmerPrice)}/kg · Eceran:{' '}
              {formatRupiah(activePoint.avgRetailPrice)}/kg
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onSpeakText(
                `Bulan ${MONTH_FULL_ID[activePoint.monthIndex]} untuk ${commodity.name}. Rata-rata harga petani ${activePoint.avgFarmerPrice.toLocaleString('id-ID')} rupiah per kilogram, dan harga eceran ${activePoint.avgRetailPrice.toLocaleString('id-ID')} rupiah per kilogram. Catatan musim: ${activePoint.seasonalNote}`,
              )
            }
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-white px-4 py-2 text-sm font-bold text-emerald-950 hover:bg-emerald-100 whitespace-nowrap shrink-0"
          >
            <Volume2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            <span>Dengarkan Bulan Ini</span>
          </button>
        </div>
      </section>

      {/* Optimal Harvest Planner */}
      <section aria-labelledby="harvest-planner-heading" className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 hc-card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-700">
              <Sprout className="h-4 w-4" aria-hidden="true" />
              <span>Simulasi Perencanaan Tanam &amp; Panen</span>
            </div>
            <h2 id="harvest-planner-heading" className="mt-1 text-xl font-bold text-slate-900">
              Hitung Perkiraan Panen &amp; Potensi Harga Optimal
            </h2>
          </div>

          {harvestPlan && (
            <button
              type="button"
              onClick={() =>
                onSpeakText(
                  `Hasil simulasi tanam ${commodity.name}. Jika tanam tanggal ${new Date(plantingDate).toLocaleDateString('id-ID', {day: 'numeric', month: 'long', year: 'numeric'})}, perkiraan panen jatuh pada bulan ${harvestPlan.harvestMonthName}. Perkiraan hasil panen sekitar ${harvestPlan.estimatedYieldKg.toLocaleString('id-ID')} kilogram, dengan perkiraan harga ${harvestPlan.trendPoint.avgFarmerPrice.toLocaleString('id-ID')} rupiah per kilogram. Statusnya: ${harvestPlan.statusLabel}. ${harvestPlan.recommendation}`,
                )
              }
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800 whitespace-nowrap shrink-0"
            >
              <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Bacakan Analisis Panen</span>
            </button>
          )}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div>
              <label htmlFor="planting-date-input" className="block text-sm font-bold text-slate-800">
                Rencana Tanggal Tanam
              </label>
              <div className="relative mt-1.5">
                <Calendar
                  className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-emerald-700"
                  aria-hidden="true"
                />
                <input
                  id="planting-date-input"
                  type="date"
                  value={plantingDate}
                  onChange={(e) => setPlantingDate(e.target.value)}
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white pl-11 pr-4 text-base font-semibold text-slate-900"
                />
              </div>
            </div>

            <div>
              <span className="block text-sm font-bold text-slate-800">Satuan Luas Lahan</span>
              <div className="mt-1.5 grid grid-cols-2 gap-2 rounded-xl bg-emerald-50 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAreaUnit('bata');
                    setAreaValue('100');
                  }}
                  className={`min-h-[42px] rounded-lg px-3 py-1.5 text-sm font-bold transition-colors ${
                    areaUnit === 'bata'
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'text-emerald-950'
                  }`}
                >
                  Bata / Tumbak
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAreaUnit('hektar');
                    setAreaValue('1');
                  }}
                  className={`min-h-[42px] rounded-lg px-3 py-1.5 text-sm font-bold transition-colors ${
                    areaUnit === 'hektar'
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'text-emerald-950'
                  }`}
                >
                  Hektar (Ha)
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="land-area-input" className="block text-sm font-bold text-slate-800">
                Luas Lahan ({areaUnit === 'bata' ? 'Jumlah Bata · 100 bata ≈ 1.400 m²' : 'Hektar'})
              </label>
              <input
                id="land-area-input"
                type="number"
                min={0.1}
                step={areaUnit === 'bata' ? 10 : 0.1}
                value={areaValue}
                onChange={(e) => setAreaValue(e.target.value)}
                className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-lg font-bold text-slate-900"
              />
            </div>
          </div>

          {harvestPlan && (
            <div
              className={`flex flex-col justify-between rounded-2xl border p-5 lg:col-span-7 ${
                harvestPlan.tone === 'good'
                  ? 'border-emerald-200 bg-emerald-50/75'
                  : harvestPlan.tone === 'warn'
                    ? 'border-amber-200 bg-amber-50/75'
                    : 'border-sky-200 bg-sky-50/75'
              }`}
            >
              <div>
                <p
                  className={`text-base font-bold ${
                    harvestPlan.tone === 'good'
                      ? 'text-emerald-800'
                      : harvestPlan.tone === 'warn'
                        ? 'text-amber-900'
                        : 'text-sky-900'
                  }`}
                >
                  {harvestPlan.statusLabel}
                </p>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl bg-white/85 p-3">
                    <span className="text-xs font-semibold text-slate-600">Perkiraan Panen</span>
                    <p className="mt-0.5 text-base font-bold text-slate-900">
                      {harvestPlan.harvestDate.toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/85 p-3">
                    <span className="text-xs font-semibold text-slate-600">Estimasi Hasil</span>
                    <p className="mt-0.5 font-mono text-base font-bold text-slate-900 tabular-nums">
                      {harvestPlan.estimatedYieldKg.toLocaleString('id-ID')} kg
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/85 p-3">
                    <span className="text-xs font-semibold text-slate-600">Estimasi Omzet</span>
                    <p className="mt-0.5 font-mono text-base font-bold text-emerald-800 tabular-nums">
                      {formatRupiah(harvestPlan.estimatedRevenue)}
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-base leading-relaxed text-slate-800">
                  {harvestPlan.recommendation}
                </p>
              </div>

              <div className="mt-5 border-t border-slate-200/80 pt-3.5 text-sm text-slate-800">
                <strong>Saran Jadwal Optimal:</strong> Bulan harga puncak {commodity.name} biasanya jatuh pada{' '}
                <strong>{harvestPlan.peakMonthsLabel}</strong>. Untuk membidik panen di periode puncak, mulai tanam sekitar bulan{' '}
                <strong>{harvestPlan.suggestedPlantMonth}</strong>.
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
