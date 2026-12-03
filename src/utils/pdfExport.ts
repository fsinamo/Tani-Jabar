import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {AgencySource, CommodityPrice, PriceAlert} from '../types';
import {formatDateTimeID, formatRupiah, getPriceChange} from './formatters';

export function exportMarketReportPDF(
  commodities: CommodityPrice[],
  alerts: PriceAlert[],
  agencies: AgencySource[],
  lastSyncedAt: string,
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // Header Banner
  doc.setFillColor(20, 83, 45);
  doc.rect(0, 0, 210, 30, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('LAPORAN HARGA SAYURAN & TREN PANEN JAWA BARAT', 14, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('TaniJabar · Informasi Resmi Lintas Instansi untuk Petani & Kelompok Tani', 14, 20);
  doc.text(`Pembaruan Data: ${formatDateTimeID(lastSyncedAt)} WIB`, 14, 25.5);

  // Summary block
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Ringkasan Peringatan Harga Harian', 14, 39);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const topAlerts = alerts.slice(0, 3);
  let cursorY = 45;
  if (topAlerts.length === 0) {
    doc.text('- Tidak ada gejolak harga harian yang signifikan hari ini.', 14, cursorY);
    cursorY += 6;
  } else {
    topAlerts.forEach((a) => {
      const sign = a.direction === 'naik' ? '[NAIK]' : a.direction === 'turun' ? '[TURUN]' : '[STABIL]';
      const lines = doc.splitTextToSize(`${sign} ${a.commodityName}: ${a.message}`, 182);
      doc.text(lines, 14, cursorY);
      cursorY += lines.length * 4.8 + 1.5;
    });
  }

  // Price Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. Daftar Harga Komoditas Sayuran Jawa Barat (Per Kilogram)', 14, cursorY + 4);

  const tableRows = commodities.map((c) => {
    const ch = getPriceChange(c);
    const changeLabel =
      ch.direction === 'naik'
        ? `NAIK +${Math.abs(ch.pct)}%`
        : ch.direction === 'turun'
          ? `TURUN -${Math.abs(ch.pct)}%`
          : 'STABIL 0%';
    return [
      c.name,
      c.market,
      formatRupiah(c.farmerPrice),
      formatRupiah(c.retailPrice),
      changeLabel,
      c.agencySource,
    ];
  });

  autoTable(doc, {
    startY: cursorY + 8,
    head: [['Komoditas', 'Pasar / Sentra', 'Harga Petani', 'Harga Eceran', 'Perubahan', 'Sumber Instansi']],
    body: tableRows,
    styles: {
      fontSize: 8.5,
      cellPadding: 2.5,
      textColor: [15, 23, 42],
    },
    headStyles: {
      fillColor: [20, 83, 45],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [247, 248, 245],
    },
    margin: {left: 14, right: 14},
  });

  const finalY = (doc as unknown as {lastAutoTable?: {finalY: number}}).lastAutoTable?.finalY ?? 180;

  // Harvest Trend Advisory Table on next section/page if needed
  const nextStartY = finalY > 215 ? 20 : finalY + 10;
  if (finalY > 215) {
    doc.addPage();
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('3. Panduan Singkat Waktu Harga Terbaik & Masa Panen Raya', 14, nextStartY);

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const trendRows = commodities.slice(0, 8).map((c) => [
    c.name,
    `${c.harvestDays} hari`,
    c.peakPriceMonths.map((m) => monthNames[m]).join(', '),
    c.glutMonths.map((m) => monthNames[m]).join(', '),
  ]);

  autoTable(doc, {
    startY: nextStartY + 4,
    head: [['Komoditas', 'Umur Panen', 'Bulan Harga Cenderung Tinggi', 'Waspada Panen Raya (Harga Turun)']],
    body: trendRows,
    styles: {
      fontSize: 8.5,
      cellPadding: 2.5,
    },
    headStyles: {
      fillColor: [51, 65, 85],
      textColor: [255, 255, 255],
    },
    margin: {left: 14, right: 14},
  });

  const afterTrendY = (doc as unknown as {lastAutoTable?: {finalY: number}}).lastAutoTable?.finalY ?? nextStartY + 55;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  const agencyList = agencies.map((a) => a.shortName).join(', ');
  doc.text(`Sumber Data Terhubung: ${agencyList}`, 14, Math.min(282, afterTrendY + 8));
  doc.text(
    'Dicetak melalui aplikasi TaniJabar untuk dibagikan kepada petani dan kelompok tani di Jawa Barat.',
    14,
    Math.min(287, afterTrendY + 13),
  );

  const dateTag = new Date().toISOString().slice(0, 10);
  doc.save(`Laporan-Harga-Sayur-Jabar-${dateTag}.pdf`);
}
