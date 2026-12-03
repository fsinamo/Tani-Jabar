import {X} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import type {CommodityPrice} from '../types';
import {formatRupiah} from '../utils/formatters';

interface ReportPriceModalProps {
  isOpen: boolean;
  commodities: CommodityPrice[];
  initialCommodityId?: string;
  onClose: () => void;
  onSubmitReport: (data: {
    commodityId: string;
    farmerPrice: number;
    reporterName: string;
    marketNote: string;
  }) => Promise<void>;
}

export const ReportPriceModal: React.FC<ReportPriceModalProps> = ({
  isOpen,
  commodities,
  initialCommodityId,
  onClose,
  onSubmitReport,
}) => {
  const [commodityId, setCommodityId] = useState(
    initialCommodityId || commodities[0]?.id || '',
  );
  const [farmerPrice, setFarmerPrice] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [marketNote, setMarketNote] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const targetId = initialCommodityId || commodities[0]?.id || '';
      setCommodityId(targetId);
      const found = commodities.find((c) => c.id === targetId);
      setFarmerPrice(found ? String(found.farmerPrice) : '');
      setError('');
    }
  }, [isOpen, initialCommodityId, commodities]);

  if (!isOpen) return null;

  const selectedCommodity = commodities.find((c) => c.id === commodityId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(farmerPrice);
    if (!Number.isFinite(numericPrice) || numericPrice < 500 || numericPrice > 500000) {
      setError('Masukkan harga yang wajar antara Rp 500 sampai Rp 500.000 per kg.');
      return;
    }
    if (!reporterName.trim()) {
      setError('Mohon isi nama Bapak/Ibu atau nama Kelompok Tani.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await onSubmitReport({
        commodityId,
        farmerPrice: Math.round(numericPrice),
        reporterName: reporterName.trim(),
        marketNote: marketNote.trim(),
      });
      setMarketNote('');
      onClose();
    } catch {
      setError('Gagal mengirim laporan harga. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:rounded-2xl">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden" />
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="report-modal-title" className="text-xl font-bold text-slate-900">
              Lapor Harga Pasar Lapangan
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Pembaruan ini langsung dikirim ke seluruh petani Jawa Barat secara real-time.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Tutup formulir"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="report-commodity" className="block text-sm font-bold text-slate-800">
              Pilih Sayuran
            </label>
            <select
              id="report-commodity"
              value={commodityId}
              onChange={(e) => {
                const nextId = e.target.value;
                setCommodityId(nextId);
                const found = commodities.find((c) => c.id === nextId);
                if (found) setFarmerPrice(String(found.farmerPrice));
              }}
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900"
            >
              {commodities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.market}
                </option>
              ))}
            </select>
            {selectedCommodity && (
              <p className="mt-1 text-sm text-slate-600">
                Harga petani tercatat sebelumnya: <strong>{formatRupiah(selectedCommodity.farmerPrice)}/kg</strong>
              </p>
            )}
          </div>

          <div>
            <label htmlFor="report-price" className="block text-sm font-bold text-slate-800">
              Harga Tingkat Petani Terbaru (Rp / kg)
            </label>
            <input
              id="report-price"
              type="number"
              min={500}
              max={500000}
              step={100}
              value={farmerPrice}
              onChange={(e) => setFarmerPrice(e.target.value)}
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-lg font-bold text-slate-900"
              required
            />
          </div>

          <div>
            <label htmlFor="report-name" className="block text-sm font-bold text-slate-800">
              Nama Pelapor / Kelompok Tani
            </label>
            <input
              id="report-name"
              type="text"
              maxLength={60}
              value={reporterName}
              onChange={(e) => setReporterName(e.target.value)}
              placeholder="Contoh: Pak Endang · Gapoktan Ciwidey"
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900"
              required
            />
          </div>

          <div>
            <label htmlFor="report-note" className="block text-sm font-bold text-slate-800">
              Keterangan Singkat Kondisi Pasar (Opsional)
            </label>
            <textarea
              id="report-note"
              rows={2}
              maxLength={160}
              value={marketNote}
              onChange={(e) => setMarketNote(e.target.value)}
              placeholder="Contoh: Barang kualitas A masih langka setelah hujan."
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-base text-slate-900"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-semibold text-rose-800">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] flex-1 sm:flex-none rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-base font-bold text-slate-800 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[46px] flex-1 sm:flex-none rounded-xl bg-emerald-700 px-6 py-2.5 text-base font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitting ? 'Mengirim...' : 'Kirim Pembaruan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
