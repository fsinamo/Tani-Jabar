import type {DashboardPayload, FontScaleLevel, ForumPost} from '../types';

const DASHBOARD_CACHE_KEY = 'tanijabar_dashboard_v1';
const FORUM_CACHE_KEY = 'tanijabar_forum_v1';
const OUTBOX_KEY = 'tanijabar_offline_outbox_v1';
const PREFS_KEY = 'tanijabar_a11y_prefs_v1';

export interface OutboxPostItem {
  kind: 'forum_post';
  clientTempId: string;
  createdAt: string;
  body: {
    clientTempId: string;
    authorName: string;
    authorRole: string;
    region: string;
    commodityTag: string;
    title: string;
    content: string;
    reportedPrice?: number;
  };
}

export interface OutboxReplyItem {
  kind: 'forum_reply';
  clientTempId: string;
  postId: string;
  createdAt: string;
  body: {
    clientTempId: string;
    authorName: string;
    authorLocation: string;
    content: string;
  };
}

export interface OutboxPriceReportItem {
  kind: 'price_report';
  clientTempId: string;
  createdAt: string;
  body: {
    commodityId: string;
    farmerPrice: number;
    reporterName: string;
    marketNote: string;
  };
}

export type OutboxItem = OutboxPostItem | OutboxReplyItem | OutboxPriceReportItem;

export interface A11yPreferences {
  fontScale: FontScaleLevel;
  highContrast: boolean;
  speechRate: number;
}

export function saveDashboardSnapshot(payload: DashboardPayload): void {
  try {
    localStorage.setItem(DASHBOARD_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore quota errors
  }
}

export function loadDashboardSnapshot(): DashboardPayload | null {
  try {
    const raw = localStorage.getItem(DASHBOARD_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DashboardPayload;
    if (!parsed || !Array.isArray(parsed.commodities) || parsed.commodities.length === 0) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveForumSnapshot(posts: ForumPost[]): void {
  try {
    localStorage.setItem(FORUM_CACHE_KEY, JSON.stringify(posts));
  } catch {
    // Ignore quota errors
  }
}

export function loadForumSnapshot(): ForumPost[] | null {
  try {
    const raw = localStorage.getItem(FORUM_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ForumPost[];
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getOfflineOutbox(): OutboxItem[] {
  try {
    const raw = localStorage.getItem(OUTBOX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OutboxItem[]) : [];
  } catch {
    return [];
  }
}

export function addToOfflineOutbox(item: OutboxItem): OutboxItem[] {
  const current = getOfflineOutbox();
  const next = [...current, item];
  try {
    localStorage.setItem(OUTBOX_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  return next;
}

export function removeFromOfflineOutbox(clientTempId: string): OutboxItem[] {
  const next = getOfflineOutbox().filter((i) => i.clientTempId !== clientTempId);
  try {
    localStorage.setItem(OUTBOX_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  return next;
}

export function loadA11yPreferences(): A11yPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<A11yPreferences>;
      return {
        fontScale:
          parsed.fontScale === 'large' || parsed.fontScale === 'xlarge'
            ? parsed.fontScale
            : 'normal',
        highContrast: Boolean(parsed.highContrast),
        speechRate:
          typeof parsed.speechRate === 'number' && parsed.speechRate >= 0.7 && parsed.speechRate <= 1.2
            ? parsed.speechRate
            : 0.88,
      };
    }
  } catch {
    // fallback
  }
  return {
    fontScale: 'normal',
    highContrast: false,
    speechRate: 0.88,
  };
}

export function saveA11yPreferences(prefs: A11yPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore
  }
}

export function getCachedStorageBytes(): number {
  try {
    let total = 0;
    for (const key of [DASHBOARD_CACHE_KEY, FORUM_CACHE_KEY, OUTBOX_KEY, PREFS_KEY]) {
      const val = localStorage.getItem(key);
      if (val) total += val.length * 2;
    }
    return total;
  } catch {
    return 0;
  }
}
