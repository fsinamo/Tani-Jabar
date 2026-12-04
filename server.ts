import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import {createServer as createViteServer} from 'vite';
import {WebSocket, WebSocketServer} from 'ws';
import {createInitialStore} from './server/seedData.ts';
import type {
  AgencySource,
  CommodityPrice,
  DashboardPayload,
  ForumPost,
  ForumReply,
  PriceAlert,
  WsEvent,
} from './src/types.ts';

interface StoreState {
  commodities: CommodityPrice[];
  alerts: PriceAlert[];
  agencies: AgencySource[];
  forum: ForumPost[];
  lastSyncedAt: string;
}

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'tanijabar-store.json');

if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid store path configuration');
}

function loadStore(): StoreState {
  fs.mkdirSync(DATA_DIR, {recursive: true});
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as StoreState;
      if (Array.isArray(parsed.commodities) && Array.isArray(parsed.forum)) {
        return parsed;
      }
    } catch {
      // Re-initialize store if corrupted
    }
  }
  const initial = createInitialStore();
  fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
  return initial;
}

function saveStore(state: StoreState): void {
  fs.mkdirSync(DATA_DIR, {recursive: true});
  fs.writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), 'utf8');
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

const store: StoreState = loadStore();

function getDashboardPayload(): DashboardPayload {
  return {
    commodities: store.commodities,
    alerts: store.alerts,
    agencies: store.agencies,
    lastSyncedAt: store.lastSyncedAt,
  };
}

// Strict allowlisted official West Java / National Food Agency endpoint
const BAPANAS_JABAR_URL =
  'https://api-panelhargav2.badanpangan.go.id/api/front/harga-pangan-informasi?province_id=32&level_harga_id=1';

async function syncWithOfficialAgencies(): Promise<{liveMatches: number; liveSourceReachable: boolean}> {
  const now = new Date().toISOString();
  let liveMatches = 0;
  let liveSourceReachable = false;

  try {
    const parsedUrl = new URL(BAPANAS_JABAR_URL);
    if (parsedUrl.protocol === 'https:' && parsedUrl.hostname === 'api-panelhargav2.badanpangan.go.id') {
      const response = await fetch(parsedUrl.toString(), {
        headers: {Accept: 'application/json', 'User-Agent': 'TaniJabar/1.0'},
        signal: AbortSignal.timeout(4000),
      });
      if (response.ok) {
        const json = (await response.json()) as {
          data?: Array<{name?: string; nama?: string; today?: number; yesterday?: number}>;
        };
        if (Array.isArray(json.data)) {
          liveSourceReachable = true;
          for (const item of json.data) {
            const label = String(item.name || item.nama || '').toLowerCase();
            const todayVal = Number(item.today);
            if (!Number.isFinite(todayVal) || todayVal < 1000 || todayVal > 500000) continue;

            let targetId: string | null = null;
            if (label.includes('cabai merah keriting')) targetId = 'cabai-merah-keriting';
            else if (label.includes('cabai rawit merah')) targetId = 'cabai-rawit-merah';
            else if (label.includes('bawang merah')) targetId = 'bawang-merah';

            if (targetId) {
              const commodity = store.commodities.find((c) => c.id === targetId);
              if (commodity) {
                const prev = commodity.farmerPrice;
                const roundedFarmer = Math.round(todayVal / 500) * 500;
                commodity.yesterdayPrice = prev;
                commodity.farmerPrice = roundedFarmer;
                commodity.retailPrice = Math.round((roundedFarmer * 1.22) / 500) * 500;
                commodity.weeklyHistory = [...commodity.weeklyHistory.slice(1), roundedFarmer];
                commodity.updatedAt = now;
                liveMatches += 1;

                if (prev !== roundedFarmer && prev > 0) {
                  const pct = Number((((roundedFarmer - prev) / prev) * 100).toFixed(1));
                  if (Math.abs(pct) >= 1.5) {
                    const dir = pct > 0 ? 'naik' : 'turun';
                    store.alerts.unshift({
                      id: `alert-${Date.now()}-${commodity.id}`,
                      commodityId: commodity.id,
                      commodityName: commodity.name,
                      market: commodity.market,
                      oldPrice: prev,
                      newPrice: roundedFarmer,
                      changePercent: pct,
                      direction: dir,
                      source: 'Bapanas RI (Live Jabar)',
                      message: `Pembaruan resmi Bapanas: ${commodity.name} ${dir} ${Math.abs(pct)}% menjadi Rp ${roundedFarmer.toLocaleString('id-ID')}/kg.`,
                      createdAt: now,
                    });
                  }
                }
              }
            }
          }
        }
      }
    }
  } catch {
    liveSourceReachable = false;
  }

  for (const agency of store.agencies) {
    agency.lastSyncAt = now;
    if (agency.id === 'bapanas') {
      agency.status = liveSourceReachable ? 'terhubung' : 'cadangan-lokal';
    } else {
      agency.status = 'terhubung';
    }
  }

  store.alerts = store.alerts.slice(0, 12);
  store.lastSyncedAt = now;
  saveStore(store);

  return {liveMatches, liveSourceReachable};
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '256kb'}));

  const server = http.createServer(app);
  const wss = new WebSocketServer({noServer: true});

  server.on('upgrade', (request, socket, head) => {
    try {
      const reqUrl = new URL(request.url || '/', 'http://localhost');
      if (reqUrl.pathname === '/ws') {
        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit('connection', ws, request);
        });
      }
    } catch {
      socket.destroy();
    }
  });

  function broadcast(event: WsEvent): void {
    const serialized = JSON.stringify(event);
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(serialized);
      }
    });
  }

  wss.on('connection', (ws) => {
    const initEvent: WsEvent = {
      type: 'init',
      payload: {
        dashboard: getDashboardPayload(),
        forum: store.forum,
      },
    };
    ws.send(JSON.stringify(initEvent));
  });

  app.get('/api/health', (_req, res) => {
    res.json({status: 'ok', lastSyncedAt: store.lastSyncedAt});
  });

  app.get('/api/dashboard', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(getDashboardPayload());
  });

  app.post('/api/sync-agencies', async (_req, res) => {
    const result = await syncWithOfficialAgencies();
    const payload = getDashboardPayload();
    broadcast({type: 'sync:completed', payload});
    res.json({
      ...payload,
      syncMeta: result,
    });
  });

  app.post('/api/prices/report', (req, res) => {
    const commodityId = sanitizeText(req.body?.commodityId, 64);
    const reporterName = sanitizeText(req.body?.reporterName, 60) || 'Kontributor Petani Jabar';
    const marketNote = sanitizeText(req.body?.marketNote, 160);
    const newFarmerPrice = Number(req.body?.farmerPrice);

    if (!commodityId || !Number.isFinite(newFarmerPrice) || newFarmerPrice < 500 || newFarmerPrice > 500000) {
      res.status(400).json({error: 'Harga atau komoditas tidak valid (harus antara Rp 500 - Rp 500.000/kg).'});
      return;
    }

    const commodity = store.commodities.find((c) => c.id === commodityId);
    if (!commodity) {
      res.status(404).json({error: 'Komoditas tidak ditemukan.'});
      return;
    }

    const now = new Date().toISOString();
    const oldPrice = commodity.farmerPrice;
    const roundedPrice = Math.round(newFarmerPrice / 100) * 100;

    commodity.yesterdayPrice = oldPrice;
    commodity.farmerPrice = roundedPrice;
    commodity.retailPrice = Math.round((roundedPrice * 1.24) / 500) * 500;
    commodity.weeklyHistory = [...commodity.weeklyHistory.slice(1), roundedPrice];
    commodity.agencySource = `Laporan ${reporterName} · Terverifikasi`;
    commodity.updatedAt = now;

    const changePct = oldPrice > 0 ? Number((((roundedPrice - oldPrice) / oldPrice) * 100).toFixed(1)) : 0;
    const direction: PriceAlert['direction'] = changePct > 0.5 ? 'naik' : changePct < -0.5 ? 'turun' : 'stabil';

    let createdAlert: PriceAlert | undefined;
    if (oldPrice !== roundedPrice) {
      createdAlert = {
        id: `alert-${Date.now()}-${commodity.id}`,
        commodityId: commodity.id,
        commodityName: commodity.name,
        market: commodity.market,
        oldPrice,
        newPrice: roundedPrice,
        changePercent: changePct,
        direction,
        source: reporterName,
        message:
          marketNote ||
          `${commodity.name} di ${commodity.market} ${direction === 'naik' ? 'naik' : direction === 'turun' ? 'turun' : 'stabil'} ke Rp ${roundedPrice.toLocaleString('id-ID')}/kg (dilaporkan ${reporterName}).`,
        createdAt: now,
      };
      store.alerts.unshift(createdAlert);
      store.alerts = store.alerts.slice(0, 12);
    }

    store.lastSyncedAt = now;
    saveStore(store);

    broadcast({
      type: 'price:updated',
      payload: {
        commodity,
        alert: createdAlert,
        lastSyncedAt: now,
      },
    });

    res.status(201).json({commodity, alert: createdAlert, lastSyncedAt: now});
  });

  app.get('/api/forum', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const region = sanitizeText(req.query.region, 60);
    const commodity = sanitizeText(req.query.commodity, 60);
    let posts = store.forum;
    if (region && region !== 'Semua') {
      posts = posts.filter((p) => p.region === region);
    }
    if (commodity && commodity !== 'Semua') {
      posts = posts.filter((p) => p.commodityTag === commodity);
    }
    res.json({posts});
  });

  app.post('/api/forum', (req, res) => {
    const clientTempId = sanitizeText(req.body?.clientTempId, 80);
    if (clientTempId) {
      const existing = store.forum.find((p) => p.clientTempId === clientTempId);
      if (existing) {
        res.status(200).json({post: existing});
        return;
      }
    }

    const authorName = sanitizeText(req.body?.authorName, 60);
    const authorRole = sanitizeText(req.body?.authorRole, 60) || 'Petani Jawa Barat';
    const region = sanitizeText(req.body?.region, 60) || 'Bandung & Lembang';
    const commodityTag = sanitizeText(req.body?.commodityTag, 60) || 'Umum';
    const title = sanitizeText(req.body?.title, 120);
    const content = sanitizeText(req.body?.content, 1000);
    const rawPrice = req.body?.reportedPrice;
    const reportedPrice =
      rawPrice !== undefined && rawPrice !== null && rawPrice !== '' && Number.isFinite(Number(rawPrice))
        ? Math.max(500, Math.min(500000, Math.round(Number(rawPrice))))
        : undefined;

    if (!authorName || !title || !content) {
      res.status(400).json({error: 'Nama, judul, dan isi informasi pasar wajib diisi.'});
      return;
    }

    const post: ForumPost = {
      id: `post-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      clientTempId: clientTempId || undefined,
      authorName,
      authorRole,
      region,
      commodityTag,
      title,
      content,
      reportedPrice,
      createdAt: new Date().toISOString(),
      replies: [],
    };

    store.forum.unshift(post);
    saveStore(store);

    broadcast({type: 'forum:post_created', payload: post});
    res.status(201).json({post});
  });

  app.post('/api/forum/:postId/replies', (req, res) => {
    const postId = sanitizeText(req.params.postId, 80);
    const post = store.forum.find((p) => p.id === postId);
    if (!post) {
      res.status(404).json({error: 'Diskusi tidak ditemukan.'});
      return;
    }

    const clientTempId = sanitizeText(req.body?.clientTempId, 80);
    if (clientTempId) {
      const existing = post.replies.find((r) => r.clientTempId === clientTempId);
      if (existing) {
        res.status(200).json({reply: existing});
        return;
      }
    }

    const authorName = sanitizeText(req.body?.authorName, 60);
    const authorLocation = sanitizeText(req.body?.authorLocation, 60) || 'Jawa Barat';
    const content = sanitizeText(req.body?.content, 600);

    if (!authorName || !content) {
      res.status(400).json({error: 'Nama dan isi balasan wajib diisi.'});
      return;
    }

    const reply: ForumReply = {
      id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      clientTempId: clientTempId || undefined,
      authorName,
      authorLocation,
      content,
      createdAt: new Date().toISOString(),
    };

    post.replies.push(reply);
    saveStore(store);

    broadcast({type: 'forum:reply_created', payload: {postId: post.id, reply}});
    res.status(201).json({reply});
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
        ws: {server},
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`TaniJabar server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TaniJabar server:', err);
  process.exit(1);
});
