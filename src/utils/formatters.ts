import type {CommodityCategory, CommodityPrice} from '../types';

export function formatRupiah(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
}

export function formatDateTimeID(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function formatRelativeTimeID(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 1) return 'Baru saja';
  if (mins < 60) return `${mins} menit lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  return `${days} hari lalu`;
}

export function getPriceChange(item: CommodityPrice): {
  diff: number;
  pct: number;
  direction: 'naik' | 'turun' | 'stabil';
} {
  const diff = item.farmerPrice - item.yesterdayPrice;
  const pct =
    item.yesterdayPrice > 0
      ? Number(((diff / item.yesterdayPrice) * 100).toFixed(1))
      : 0;
  const direction = diff > 100 ? 'naik' : diff < -100 ? 'turun' : 'stabil';
  return {diff, pct, direction};
}

export function getCategoryLabel(cat: CommodityCategory): string {
  switch (cat) {
    case 'cabai-bumbu':
      return 'Cabai & Bumbu';
    case 'sayur-daun':
      return 'Sayur Daun';
    case 'umbi-buah':
      return 'Umbi & Sayur Buah';
  }
}
