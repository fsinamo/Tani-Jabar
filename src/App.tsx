import {
  Building2,
  FileDown,
  MessageSquare,
  ShoppingBasket,
  TrendingUp,
  X,
} from 'lucide-react';
import {useCallback, useEffect, useRef, useState} from 'react';
import {AccessibilityRibbon} from './components/AccessibilityRibbon';
import {CommunityForum} from './components/CommunityForum';
import {DataSourcesPanel} from './components/DataSourcesPanel';
import {PriceDashboard} from './components/PriceDashboard';
import {ReportPriceModal} from './components/ReportPriceModal';
import {TrendAndHarvest} from './components/TrendAndHarvest';
import {createInitialStore} from './data/westJavaSeed';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import type {
  AgencySource,
  CommodityPrice,
  DashboardPayload,
  FontScaleLevel,
  ForumPost,
  PriceAlert,
  WsEvent,
} from './types';
import {formatRupiah} from './utils/formatters';
import {
  addToOfflineOutbox,
  getCachedStorageBytes,
  getOfflineOutbox,
  loadA11yPreferences,
  loadDashboardSnapshot,
  loadForumSnapshot,
  removeFromOfflineOutbox,
  saveA11yPreferences,
  saveDashboardSnapshot,
  saveForumSnapshot,
} from './utils/offlineStore';
import {exportMarketReportPDF} from './utils/pdfExport';
import {
  type AppTab,
  buildDailySummaryScript,
  getTabVoiceGuideScript,
  isSpeechSupported,
  speakIndonesian,
  stopSpeech,
} from './utils/voiceGuide';

export default function App() {
  const isOnline = useOnlineStatus();
  const initialPrefs = loadA11yPreferences();
  const seedStore = createInitialStore();
  const initialDash = loadDashboardSnapshot();
  const initialForum = loadForumSnapshot();

  const [activeTab, setActiveTab] = useState<AppTab>('prices');
  const [commodities, setCommodities] = useState<CommodityPrice[]>(
    initialDash?.commodities?.length ? initialDash.commodities : seedStore.commodities,
  );
  const [alerts, setAlerts] = useState<PriceAlert[]>(
    initialDash?.alerts?.length ? initialDash.alerts : seedStore.alerts,
  );
  const [agencies, setAgencies] = useState<AgencySource[]>(
    initialDash?.agencies?.length ? initialDash.agencies : seedStore.agencies,
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string>(
    initialDash?.lastSyncedAt ?? seedStore.lastSyncedAt,
  );
  const [forumPosts, setForumPosts] = useState<ForumPost[]>(
    initialForum?.length ? initialForum : seedStore.forum,
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string>('');

  const [selectedTrendCommodityId, setSelectedTrendCommodityId] = useState<string>(
    (initialDash?.commodities?.[0] ?? seedStore.commodities[0])?.id ?? 'cabai-merah-keriting',
  );

  // Accessibility & Voice State
  const [fontScale, setFontScale] = useState<FontScaleLevel>(initialPrefs.fontScale);
  const [highContrast, setHighContrast] = useState<boolean>(initialPrefs.highContrast);
  const [speechRate, setSpeechRate] = useState<number>(initialPrefs.speechRate);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [spokenCaption, setSpokenCaption] = useState<string>('');
  const speechSupported = isSpeechSupported();

  // Real-time WebSocket & Notifications
  const [wsConnected, setWsConnected] = useState<boolean>(false);
  const [liveToast, setLiveToast] = useState<string>('');
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(() => {
    try {
      return typeof Notification !== 'undefined' && Notification.permission === 'granted';
    } catch {
      return false;
    }
  });

  // Modals & Actions
  const [reportModalOpen, setReportModalOpen] = useState<boolean>(false);
  const [reportCommodityId, setReportCommodityId] = useState<string | undefined>(undefined);
  const [syncingAgencies, setSyncingAgencies] = useState<boolean>(false);
  const [syncNotice, setSyncNotice] = useState<string>('');
  const [pendingOutboxCount, setPendingOutboxCount] = useState<number>(
    () => getOfflineOutbox().length,
  );
  const [cachedBytes, setCachedBytes] = useState<number>(() => getCachedStorageBytes());

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const px = fontScale === 'xlarge' ? '20px' : fontScale === 'large' ? '18px' : '16px';
    document.documentElement.style.fontSize = px;
    if (highContrast) {
      document.documentElement.classList.add('high-contrast');
    } else {
      document.documentElement.classList.remove('high-contrast');
    }
    saveA11yPreferences({fontScale, highContrast, speechRate});
  }, [fontScale, highContrast, speechRate]);

  const persistSnapshot = useCallback(
    (nextDash: DashboardPayload, nextForum?: ForumPost[]) => {
      saveDashboardSnapshot(nextDash);
      if (nextForum) saveForumSnapshot(nextForum);
      setCachedBytes(getCachedStorageBytes());
    },
    [],
  );

  const fetchInitialData = useCallback(async () => {
    try {
      const fetchOpts: RequestInit = {
        credentials: 'same-origin',
        headers: {Accept: 'application/json'},
      };
      const [dashRes, forumRes] = await Promise.all([
        fetch('/api/dashboard', fetchOpts),
        fetch('/api/forum', fetchOpts),
      ]);

      const dashType = dashRes.headers.get('content-type') || '';
      if (dashRes.ok && dashType.includes('application/json')) {
        const dashData = (await dashRes.json()) as DashboardPayload;
        if (Array.isArray(dashData.commodities) && dashData.commodities.length > 0) {
          setCommodities(dashData.commodities);
          setAlerts(Array.isArray(dashData.alerts) ? dashData.alerts : []);
          setAgencies(Array.isArray(dashData.agencies) ? dashData.agencies : []);
          setLastSyncedAt(dashData.lastSyncedAt || new Date().toISOString());
          saveDashboardSnapshot(dashData);
          setSelectedTrendCommodityId((prev) =>
            dashData.commodities.some((c) => c.id === prev)
              ? prev
              : dashData.commodities[0].id,
          );
        }
      }

      const forumType = forumRes.headers.get('content-type') || '';
      if (forumRes.ok && forumType.includes('application/json')) {
        const forumData = (await forumRes.json()) as {posts?: ForumPost[]};
        if (Array.isArray(forumData.posts) && forumData.posts.length > 0) {
          setForumPosts(forumData.posts);
          saveForumSnapshot(forumData.posts);
        }
      }

      setCachedBytes(getCachedStorageBytes());
      setLoadError('');
    } catch {
      // Keep already-hydrated snapshot or bundled West Java seed data visible
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  const flushOfflineOutbox = useCallback(async () => {
    if (!isOnline) return;
    const queue = getOfflineOutbox();
    if (queue.length === 0) return;

    for (const item of queue) {
      try {
        if (item.kind === 'forum_post') {
          const res = await fetch('/api/forum', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(item.body),
          });
          if (res.ok) {
            removeFromOfflineOutbox(item.clientTempId);
            setForumPosts((prev) =>
              prev.map((p) =>
                p.clientTempId === item.clientTempId ? {...p, pendingSync: false} : p,
              ),
            );
          }
        } else if (item.kind === 'forum_reply') {
          const res = await fetch(`/api/forum/${encodeURIComponent(item.postId)}/replies`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(item.body),
          });
          if (res.ok) {
            removeFromOfflineOutbox(item.clientTempId);
          }
        } else if (item.kind === 'price_report') {
          const res = await fetch('/api/prices/report', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(item.body),
          });
          if (res.ok) {
            removeFromOfflineOutbox(item.clientTempId);
          }
        }
      } catch {
        // Keep in outbox
      }
    }
    setPendingOutboxCount(getOfflineOutbox().length);
  }, [isOnline]);

  useEffect(() => {
    if (isOnline) {
      flushOfflineOutbox();
    }
  }, [isOnline, flushOfflineOutbox]);

  const triggerBrowserNotification = useCallback(
    (title: string, body: string) => {
      if (
        notificationsEnabled &&
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(title, {body, icon: '/pwa-192x192.png'});
        } catch {
          // Ignore unsupported environments
        }
      }
    },
    [notificationsEnabled],
  );

  useEffect(() => {
    if (!isOnline) {
      setWsConnected(false);
      return;
    }

    let cancelled = false;

    const connect = () => {
      if (cancelled) return;
      let ws: WebSocket;
      try {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
        wsRef.current = ws;
      } catch {
        setWsConnected(false);
        return;
      }

      ws.onopen = () => {
        if (!cancelled) setWsConnected(true);
      };

      ws.onerror = () => {
        if (!cancelled) setWsConnected(false);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as WsEvent;
          if (msg.type === 'init') {
            if (
              Array.isArray(msg.payload?.dashboard?.commodities) &&
              msg.payload.dashboard.commodities.length > 0
            ) {
              setCommodities(msg.payload.dashboard.commodities);
              setAlerts(msg.payload.dashboard.alerts || []);
              setAgencies(msg.payload.dashboard.agencies || []);
              setLastSyncedAt(msg.payload.dashboard.lastSyncedAt);
              if (Array.isArray(msg.payload.forum) && msg.payload.forum.length > 0) {
                setForumPosts(msg.payload.forum);
                persistSnapshot(msg.payload.dashboard, msg.payload.forum);
              } else {
                persistSnapshot(msg.payload.dashboard);
              }
            }
            setLoading(false);
          } else if (msg.type === 'price:updated') {
            const {commodity, alert, lastSyncedAt: updatedTime} = msg.payload;
            setCommodities((prev) =>
              prev.map((c) => (c.id === commodity.id ? commodity : c)),
            );
            setLastSyncedAt(updatedTime);
            if (alert) {
              setAlerts((prev) =>
                prev.some((a) => a.id === alert.id) ? prev : [alert, ...prev].slice(0, 12),
              );
              setLiveToast(alert.message);
              triggerBrowserNotification(
                `Perubahan Harga: ${alert.commodityName}`,
                alert.message,
              );
            }
          } else if (msg.type === 'sync:completed') {
            setCommodities(msg.payload.commodities);
            setAlerts(msg.payload.alerts);
            setAgencies(msg.payload.agencies);
            setLastSyncedAt(msg.payload.lastSyncedAt);
            persistSnapshot(msg.payload);
            setLiveToast('Data harga resmi lintas instansi Jawa Barat baru saja diperbarui.');
          } else if (msg.type === 'forum:post_created') {
            const incoming = msg.payload;
            setForumPosts((prev) => {
              const exists = prev.some(
                (p) =>
                  p.id === incoming.id ||
                  (incoming.clientTempId && p.clientTempId === incoming.clientTempId),
              );
              if (exists) {
                return prev.map((p) =>
                  incoming.clientTempId && p.clientTempId === incoming.clientTempId
                    ? incoming
                    : p,
                );
              }
              return [incoming, ...prev];
            });
          } else if (msg.type === 'forum:reply_created') {
            const {postId, reply} = msg.payload;
            setForumPosts((prev) =>
              prev.map((post) => {
                if (post.id !== postId) return post;
                const exists = post.replies.some(
                  (r) =>
                    r.id === reply.id ||
                    (reply.clientTempId && r.clientTempId === reply.clientTempId),
                );
                if (exists) {
                  return {
                    ...post,
                    replies: post.replies.map((r) =>
                      reply.clientTempId && r.clientTempId === reply.clientTempId ? reply : r,
                    ),
                  };
                }
                return {...post, replies: [...post.replies, reply]};
              }),
            );
          }
        } catch {
          // Ignore malformed message
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (!cancelled && navigator.onLine) {
          reconnectTimerRef.current = window.setTimeout(connect, 4000);
        }
      };
    };

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
    };
  }, [isOnline, persistSnapshot, triggerBrowserNotification]);

  const handleSpeakText = useCallback(
    (text: string) => {
      setSpokenCaption(text);
      setIsSpeaking(true);
      const started = speakIndonesian(
        text,
        speechRate,
        () => {
          setIsSpeaking(false);
        },
        () => {
          setIsSpeaking(false);
        },
      );
      if (!started) setIsSpeaking(false);
    },
    [speechRate],
  );

  const handleStopSpeech = useCallback(() => {
    stopSpeech();
    setIsSpeaking(false);
  }, []);

  const handleEnableNotifications = async () => {
    if (typeof Notification === 'undefined') {
      setLiveToast('Peramban ini tidak mendukung notifikasi desktop/HP.');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotificationsEnabled(perm === 'granted');
    if (perm === 'granted') {
      setLiveToast('Notifikasi real-time perubahan harga harian telah diaktifkan.');
    }
  };

  const handleSubmitPriceReport = async (data: {
    commodityId: string;
    farmerPrice: number;
    reporterName: string;
    marketNote: string;
  }) => {
    if (!isOnline) {
      const clientTempId = `tmp-price-${Date.now()}`;
      addToOfflineOutbox({
        kind: 'price_report',
        clientTempId,
        createdAt: new Date().toISOString(),
        body: data,
      });
      setPendingOutboxCount(getOfflineOutbox().length);
      setCommodities((prev) =>
        prev.map((c) =>
          c.id === data.commodityId
            ? {
                ...c,
                yesterdayPrice: c.farmerPrice,
                farmerPrice: data.farmerPrice,
                retailPrice: Math.round((data.farmerPrice * 1.24) / 500) * 500,
                agencySource: `Laporan Offline (${data.reporterName})`,
              }
            : c,
        ),
      );
      setLiveToast(
        `Laporan harga ${formatRupiah(data.farmerPrice)}/kg disimpan offline dan akan dikirim saat sinyal kembali.`,
      );
      return;
    }

    const res = await fetch('/api/prices/report', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      throw new Error('Failed to submit report');
    }
  };

  const handleCreateForumPost = async (payload: {
    authorName: string;
    authorRole: string;
    region: string;
    commodityTag: string;
    title: string;
    content: string;
    reportedPrice?: number;
  }) => {
    const clientTempId = `tmp-post-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const body = {...payload, clientTempId};

    if (!isOnline) {
      addToOfflineOutbox({
        kind: 'forum_post',
        clientTempId,
        createdAt: new Date().toISOString(),
        body,
      });
      setPendingOutboxCount(getOfflineOutbox().length);
      const localPost: ForumPost = {
        id: clientTempId,
        clientTempId,
        ...payload,
        createdAt: new Date().toISOString(),
        replies: [],
        pendingSync: true,
      };
      setForumPosts((prev) => {
        const next = [localPost, ...prev];
        saveForumSnapshot(next);
        return next;
      });
      return;
    }

    const res = await fetch('/api/forum', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      throw new Error('Gagal mengirim kiriman');
    }
  };

  const handleCreateForumReply = async (
    postId: string,
    payload: {authorName: string; authorLocation: string; content: string},
  ) => {
    const clientTempId = `tmp-rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const body = {...payload, clientTempId};

    if (!isOnline) {
      addToOfflineOutbox({
        kind: 'forum_reply',
        clientTempId,
        postId,
        createdAt: new Date().toISOString(),
        body,
      });
      setPendingOutboxCount(getOfflineOutbox().length);
      setForumPosts((prev) =>
        prev.map((post) =>
          post.id === postId
            ? {
                ...post,
                replies: [
                  ...post.replies,
                  {
                    id: clientTempId,
                    clientTempId,
                    ...payload,
                    createdAt: new Date().toISOString(),
                    pendingSync: true,
                  },
                ],
              }
            : post,
        ),
      );
      return;
    }

    await fetch(`/api/forum/${encodeURIComponent(postId)}/replies`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(body),
    });
  };

  const handleSyncAgencies = async () => {
    setSyncingAgencies(true);
    setSyncNotice('');
    try {
      const res = await fetch('/api/sync-agencies', {method: 'POST'});
      if (res.ok) {
        const data = (await res.json()) as DashboardPayload & {
          syncMeta?: {liveMatches: number; liveSourceReachable: boolean};
        };
        setCommodities(data.commodities);
        setAlerts(data.alerts);
        setAgencies(data.agencies);
        setLastSyncedAt(data.lastSyncedAt);
        saveDashboardSnapshot(data);
        setCachedBytes(getCachedStorageBytes());
        setSyncNotice(
          data.syncMeta?.liveSourceReachable
            ? `Sinkronisasi selesai: ${data.syncMeta.liveMatches} data harga langsung dari panel pangan Jawa Barat berhasil diperbarui.`
            : 'Sinkronisasi instansi selesai menggunakan basis data terverifikasi Jawa Barat.',
        );
      }
    } catch {
      setSyncNotice('Gagal menyinkronkan karena koneksi terputus. Menampilkan data offline.');
    } finally {
      setSyncingAgencies(false);
    }
  };

  const handleSaveOfflineCopy = () => {
    saveDashboardSnapshot({commodities, alerts, agencies, lastSyncedAt});
    saveForumSnapshot(forumPosts);
    setCachedBytes(getCachedStorageBytes());
    setSyncNotice('Salinan data terbaru berhasil disimpan di perangkat Anda untuk akses tanpa internet.');
  };

  const handleExportPDF = () => {
    exportMarketReportPDF(commodities, alerts, agencies, lastSyncedAt);
    setLiveToast('Laporan harga sayuran Jawa Barat (PDF) berhasil diunduh.');
  };

  const navItems: Array<{
    id: AppTab;
    label: string;
    mobileLabel: string;
    icon: typeof ShoppingBasket;
  }> = [
    {id: 'prices', label: 'Harga Harian', mobileLabel: 'Harga', icon: ShoppingBasket},
    {id: 'trends', label: 'Tren & Panen', mobileLabel: 'Tren', icon: TrendingUp},
    {id: 'forum', label: 'Forum Petani', mobileLabel: 'Forum', icon: MessageSquare},
    {id: 'sources', label: 'Sumber Data', mobileLabel: 'Sumber', icon: Building2},
  ];

  const handleTabSwitch = (tab: AppTab) => {
    setActiveTab(tab);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F3F8F1] text-slate-900">
      {/* 3-Zone Top Bar Contract */}
      <header className="border-b border-emerald-200 bg-white hc-card">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          {/* Zone 1: Single-element Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              handleTabSwitch('prices');
            }}
            className="text-2xl font-bold tracking-tight text-emerald-800 whitespace-nowrap shrink-0"
          >
            TaniJabar
          </a>

          {/* Zone 2: 4 Single-line Navigation Links (Desktop md+) */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden md:flex items-center gap-6 text-base font-bold text-slate-700"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabSwitch(item.id)}
                  className={`min-h-[40px] border-b-2 px-1 py-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-emerald-700 text-emerald-800'
                      : 'border-transparent text-slate-600 hover:text-emerald-800'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action Button */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleExportPDF}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
            >
              <FileDown className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Unduh PDF</span>
            </button>
          </div>
        </div>
      </header>

      {/* Elderly-Friendly Accessibility & Voice Guide Ribbon */}
      <AccessibilityRibbon
        fontScale={fontScale}
        onChangeFontScale={setFontScale}
        highContrast={highContrast}
        onToggleHighContrast={() => setHighContrast((v) => !v)}
        speechRate={speechRate}
        onToggleSpeechRate={() => setSpeechRate((r) => (r < 0.95 ? 1.0 : 0.85))}
        isSpeaking={isSpeaking}
        spokenCaption={spokenCaption}
        onPlayPageGuide={() => handleSpeakText(getTabVoiceGuideScript(activeTab))}
        onPlayDailySummary={() =>
          handleSpeakText(buildDailySummaryScript(commodities, alerts))
        }
        onStopSpeech={handleStopSpeech}
        speechSupported={speechSupported}
        isOnline={isOnline}
        wsConnected={wsConnected}
        lastSyncedAt={lastSyncedAt}
        pendingOutboxCount={pendingOutboxCount}
        notificationsEnabled={notificationsEnabled}
        onEnableNotifications={handleEnableNotifications}
      />

      {/* Live Real-time Toast Notification */}
      {liveToast && (
        <div
          role="status"
          aria-live="polite"
          className="mx-auto mt-4 max-w-[1360px] px-4 sm:px-6"
        >
          <div className="flex items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-emerald-800 to-teal-700 px-5 py-3.5 text-white shadow-md">
            <p className="text-sm sm:text-base font-semibold">{liveToast}</p>
            <button
              type="button"
              onClick={() => setLiveToast('')}
              className="min-h-[36px] min-w-[36px] rounded-lg p-1.5 text-emerald-100 hover:bg-white/15 hover:text-white"
              aria-label="Tutup pemberitahuan"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area (includes bottom padding on mobile for fixed thumb tab bar) */}
      <main id="top" className="mx-auto max-w-[1360px] px-4 pt-6 pb-24 sm:px-6 md:pt-8 md:pb-10">
        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3" aria-label="Memuat data harga">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
        ) : loadError && commodities.length === 0 ? (
          <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center">
            <p className="text-lg font-bold text-slate-900">{loadError}</p>
            <button
              type="button"
              onClick={fetchInitialData}
              className="mt-4 min-h-[46px] rounded-xl bg-emerald-700 px-5 py-2.5 text-base font-bold text-white"
            >
              Muat Ulang Data
            </button>
          </div>
        ) : (
          <>
            {activeTab === 'prices' && (
              <PriceDashboard
                commodities={commodities}
                alerts={alerts}
                lastSyncedAt={lastSyncedAt}
                onSpeakText={handleSpeakText}
                onOpenReportModal={(id) => {
                  setReportCommodityId(id);
                  setReportModalOpen(true);
                }}
                onSelectCommodityTrend={(id) => {
                  setSelectedTrendCommodityId(id);
                  handleTabSwitch('trends');
                }}
              />
            )}

            {activeTab === 'trends' && (
              <TrendAndHarvest
                commodities={commodities}
                selectedCommodityId={selectedTrendCommodityId}
                onSelectCommodityId={setSelectedTrendCommodityId}
                onSpeakText={handleSpeakText}
              />
            )}

            {activeTab === 'forum' && (
              <CommunityForum
                posts={forumPosts}
                commodities={commodities}
                isOnline={isOnline}
                onCreatePost={handleCreateForumPost}
                onCreateReply={handleCreateForumReply}
                onSpeakText={handleSpeakText}
              />
            )}

            {activeTab === 'sources' && (
              <DataSourcesPanel
                agencies={agencies}
                lastSyncedAt={lastSyncedAt}
                isOnline={isOnline}
                syncing={syncingAgencies}
                syncNotice={syncNotice}
                cachedBytes={cachedBytes}
                pendingOutboxCount={pendingOutboxCount}
                onSyncAgencies={handleSyncAgencies}
                onSaveOfflineCopy={handleSaveOfflineCopy}
                onExportPDF={handleExportPDF}
              />
            )}
          </>
        )}
      </main>

      <footer className="mb-16 md:mb-0 border-t border-emerald-200/80 bg-white py-6 hc-card">
        <div className="mx-auto flex max-w-[1360px] flex-col justify-between gap-2 px-4 text-sm text-slate-600 sm:flex-row sm:items-center sm:px-6 hc-muted">
          <p>
            <strong className="text-emerald-900">TaniJabar</strong> · Harga Sayuran &amp; Perencanaan Panen Petani Jawa Barat
          </p>
          <p>DTPH Jabar · Disperindag · Bapanas RI · PIHPS BI · Pasar Mitra</p>
        </div>
      </footer>

      {/* Mobile Thumb-Zone Fixed Bottom Tab Bar (< md only, height = 64px <= 15% cap) */}
      <nav
        aria-label="Navigasi Bawah Seluler"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-emerald-200 bg-white/95 backdrop-blur-md pb-safe md:hidden hc-card"
      >
        <div className="grid h-16 grid-cols-4 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabSwitch(item.id)}
                className={`flex h-full flex-col items-center justify-center gap-0.5 transition-colors ${
                  isActive ? 'text-emerald-800' : 'text-slate-600 hover:text-emerald-700'
                }`}
              >
                <span
                  className={`flex h-8 w-12 items-center justify-center rounded-xl transition-colors ${
                    isActive ? 'bg-emerald-100 text-emerald-800' : ''
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-[11px] font-bold tracking-tight whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <ReportPriceModal
        isOpen={reportModalOpen}
        commodities={commodities}
        initialCommodityId={reportCommodityId}
        onClose={() => setReportModalOpen(false)}
        onSubmitReport={handleSubmitPriceReport}
      />
    </div>
  );
}
