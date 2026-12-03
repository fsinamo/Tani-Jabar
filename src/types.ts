export type CommodityCategory = 'cabai-bumbu' | 'sayur-daun' | 'umbi-buah';

export type WestJavaRegion =
  | 'Bandung & Lembang'
  | 'Garut & Tasikmalaya'
  | 'Bogor & Cianjur'
  | 'Purwakarta & Bekasi'
  | 'Cirebon & Majalengka';

export interface MonthlyTrendPoint {
  month: string;
  monthIndex: number;
  avgFarmerPrice: number;
  avgRetailPrice: number;
  seasonalNote: string;
}

export interface CommodityPrice {
  id: string;
  name: string;
  localName: string;
  category: CommodityCategory;
  unit: string;
  market: string;
  region: WestJavaRegion;
  agencySource: string;
  farmerPrice: number;
  retailPrice: number;
  yesterdayPrice: number;
  weeklyHistory: number[];
  monthlyTrends: MonthlyTrendPoint[];
  harvestDays: number;
  yieldPerHaKg: number;
  peakPriceMonths: number[];
  glutMonths: number[];
  updatedAt: string;
}

export interface PriceAlert {
  id: string;
  commodityId: string;
  commodityName: string;
  market: string;
  oldPrice: number;
  newPrice: number;
  changePercent: number;
  direction: 'naik' | 'turun' | 'stabil';
  source: string;
  message: string;
  createdAt: string;
}

export interface AgencySource {
  id: string;
  name: string;
  shortName: string;
  type:
    | 'Dinas Pertanian'
    | 'Dinas Perindustrian & Perdagangan'
    | 'Badan Pangan Nasional'
    | 'Bank Indonesia'
    | 'Kemitraan Pasar & Swasta';
  coverage: string;
  endpointLabel: string;
  lastSyncAt: string;
  status: 'terhubung' | 'cadangan-lokal';
  recordsCount: number;
}

export interface ForumReply {
  id: string;
  clientTempId?: string;
  authorName: string;
  authorLocation: string;
  content: string;
  createdAt: string;
  pendingSync?: boolean;
}

export interface ForumPost {
  id: string;
  clientTempId?: string;
  authorName: string;
  authorRole: string;
  region: string;
  commodityTag: string;
  title: string;
  content: string;
  reportedPrice?: number;
  createdAt: string;
  replies: ForumReply[];
  pendingSync?: boolean;
}

export interface DashboardPayload {
  commodities: CommodityPrice[];
  alerts: PriceAlert[];
  agencies: AgencySource[];
  lastSyncedAt: string;
}

export type FontScaleLevel = 'normal' | 'large' | 'xlarge';

export type WsEvent =
  | {type: 'init'; payload: {dashboard: DashboardPayload; forum: ForumPost[]}}
  | {type: 'price:updated'; payload: {commodity: CommodityPrice; alert?: PriceAlert; lastSyncedAt: string}}
  | {type: 'sync:completed'; payload: DashboardPayload}
  | {type: 'forum:post_created'; payload: ForumPost}
  | {type: 'forum:reply_created'; payload: {postId: string; reply: ForumReply}};
