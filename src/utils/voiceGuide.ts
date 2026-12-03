import type {CommodityPrice, PriceAlert} from '../types';
import {getPriceChange} from './formatters';

export type AppTab = 'prices' | 'trends' | 'forum' | 'sources';

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeech(): void {
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function speakIndonesian(
  text: string,
  rate = 0.88,
  onEnd?: () => void,
  onError?: () => void,
): boolean {
  if (!isSpeechSupported()) return false;
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'id-ID';
  utterance.rate = rate;
  utterance.pitch = 1;

  const voices = window.speechSynthesis.getVoices();
  const idVoice = voices.find((v) => v.lang.toLowerCase().startsWith('id'));
  if (idVoice) {
    utterance.voice = idVoice;
  }

  utterance.onend = () => {
    onEnd?.();
  };
  utterance.onerror = () => {
    onError?.();
  };

  window.speechSynthesis.speak(utterance);
  return true;
}

export function getTabVoiceGuideScript(tab: AppTab): string {
  switch (tab) {
    case 'prices':
      return 'Panduan TaniJabar. Anda sedang berada di halaman Harga Sayur Harian Jawa Barat. Di bagian atas tersedia kotak pencarian dan pilihan wilayah pasar seperti Bandung, Garut, Bogor, Purwakarta, atau Cirebon. Setiap kartu menampilkan harga tingkat petani dan harga eceran per kilogram. Tekan tombol Dengarkan pada sayuran mana saja untuk mendengar harganya. Jika Bapak atau Ibu ingin berbagi harga terbaru dari kebun atau pasar, tekan tombol Lapor Harga Lapangan.';
    case 'trends':
      return 'Anda berada di halaman Tren Bulanan dan Perencana Panen. Grafik batang memperlihatkan rata-rata harga sayuran dari Januari sampai Desember agar Bapak dan Ibu bisa melihat bulan saat harga sedang tinggi. Di bagian bawah, pilih jenis sayuran, masukkan perkiraan tanggal tanam, dan luas lahan dalam hektar atau bata. Aplikasi akan menghitung perkiraan bulan panen dan memberi saran apakah waktu panen tersebut bertepatan dengan harga bagus atau musim panen raya.';
    case 'forum':
      return 'Anda berada di halaman Forum Komunitas Petani Jawa Barat. Di sini sesama petani dan pengurus kelompok tani saling berbagi kabar harga pasar, kondisi cuaca, dan informasi truk angkutan. Bapak dan Ibu dapat memilih wilayah, membaca atau mendengarkan kiriman petani lain, serta menulis laporan pasar baru. Jika sinyal internet di kebun sedang hilang, kiriman tetap tersimpan aman dan akan terkirim otomatis saat sinyal kembali.';
    case 'sources':
      return 'Anda berada di halaman Sumber Data Instansi dan Mode Offline. Data harga digabungkan dari Dinas Tanaman Pangan dan Hortikultura Jawa Barat, Disperindag Jawa Barat, Badan Pangan Nasional, Bank Indonesia, serta laporan pasar induk. Bapak dan Ibu dapat menekan tombol Simpan Ulang Data Offline sebelum berangkat ke lahan terpencil agar seluruh harga tetap bisa dibuka tanpa internet.';
  }
}

export function buildDailySummaryScript(
  commodities: CommodityPrice[],
  alerts: PriceAlert[],
): string {
  if (commodities.length === 0) {
    return 'Data harga sayuran Jawa Barat belum tersedia saat ini.';
  }

  const rising = commodities
    .map((c) => ({c, ch: getPriceChange(c)}))
    .filter((x) => x.ch.direction === 'naik')
    .sort((a, b) => b.ch.pct - a.ch.pct)
    .slice(0, 3);

  const falling = commodities
    .map((c) => ({c, ch: getPriceChange(c)}))
    .filter((x) => x.ch.direction === 'turun')
    .sort((a, b) => a.ch.pct - b.ch.pct)
    .slice(0, 2);

  const parts: string[] = [
    `Ringkasan harga sayuran Jawa Barat hari ini untuk ${commodities.length} komoditas utama.`,
  ];

  if (rising.length > 0) {
    parts.push(
      'Harga yang mengalami kenaikan: ' +
        rising
          .map(
            ({c, ch}) =>
              `${c.name} di ${c.region} menjadi ${c.farmerPrice.toLocaleString('id-ID')} rupiah per kilogram, naik ${Math.abs(ch.pct)} persen.`,
          )
          .join(' '),
    );
  }

  if (falling.length > 0) {
    parts.push(
      'Harga yang mengalami penurunan: ' +
        falling
          .map(
            ({c, ch}) =>
              `${c.name} menjadi ${c.farmerPrice.toLocaleString('id-ID')} rupiah per kilogram, turun ${Math.abs(ch.pct)} persen.`,
          )
          .join(' '),
    );
  }

  if (alerts.length > 0) {
    parts.push(`Catatan pasar terbaru: ${alerts[0].message}`);
  }

  return parts.join(' ');
}
