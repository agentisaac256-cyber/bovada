const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const url = require('url');
const crypto = require('crypto');
const { URL } = require('url');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');
const PENDING_FILE = path.join(DATA_DIR, 'pending-deposits.json');

// ========== MarzPay Credentials (server-side only) ==========
const MARZ_API_KEY = process.env.MARZ_API_KEY || 'marz_33XgVmDVB0kdh1Ha';
const MARZ_API_SECRET = process.env.MARZ_API_SECRET || 'J0o8PYx4sIk8DBTzjRgvD2yQptLclW1V';
const MARZ_AUTH = Buffer.from(`${MARZ_API_KEY}:${MARZ_API_SECRET}`).toString('base64');
const MARZ_BASE = 'https://wallet.wearemarz.com/api/v1';

const DEPOSIT_FEE_PERCENT = 5;
const MIN_DEPOSIT = 10000;

// ========== Ensure data directory ==========
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// ========== DEFAULT PRODUCTS (seed) ==========
const DEFAULT_PRODUCTS = [
  {
    id: 0,
    name: 'AI Starter S0',
    price: 15000,
    dailyReturn: 1500,
    days: 45,
    location: 'Kampala, Uganda',
    type: 'Electric Starter',
    image: 'https://i.supaimg.com/65d58457-9957-4e72-bb0e-7e4c2671641a/2478b72e-633c-464a-9f97-88d491602e28.png',
    emoji: '🚲',
    rented: false,
    totalPayout: 67500,
    description: 'Affordable AI starter bike perfect for beginners - smart basics with reliable daily returns'
  },
  {
    id: 1,
    name: 'AI Cruiser X1',
    price: 25000,
    dailyReturn: 2500,
    days: 45,
    location: 'Kampala, Uganda',
    type: 'Electric Cruiser',
    image: 'https://i.supaimg.com/65d58457-9957-4e72-bb0e-7e4c2671641a/2478b72e-633c-464a-9f97-88d491602e28.png',
    emoji: '🏍️',
    rented: false,
    totalPayout: 112500,
    description: 'AI-powered electric cruiser with smart navigation and auto-pilot'
  },
  {
    id: 2,
    name: 'AI Sport S2',
    price: 50000,
    dailyReturn: 5000,
    days: 45,
    location: 'Kampala, Uganda',
    type: 'Electric Sport',
    image: 'https://i.supaimg.com/65d58457-9957-4e72-bb0e-7e4c2671641a/95ed8ecd-46bd-4ddd-9bf9-01304cc183f4.png',
    emoji: '🏍️',
    rented: false,
    totalPayout: 225000,
    description: 'High-performance AI sport bike with adaptive suspension and AI traction control'
  },
  {
    id: 3,
    name: 'AI Adventure A3',
    price: 100000,
    dailyReturn: 10000,
    days: 45,
    location: 'Kampala, Uganda',
    type: 'Electric Adventure',
    image: 'https://i.supaimg.com/65d58457-9957-4e72-bb0e-7e4c2671641a/1eb1bb88-be8d-4b69-93ad-bffdd9c95b0b.png',
    emoji: '🏍️',
    rented: false,
    totalPayout: 450000,
    description: 'AI adventure bike with off-road capabilities and terrain-adaptive AI'
  },
  {
    id: 4,
    name: 'AI Commuter C4',
    price: 150000,
    dailyReturn: 15000,
    days: 45,
    location: 'Kampala, Uganda',
    type: 'Electric Commuter',
    image: 'https://i.supaimg.com/65d58457-9957-4e72-bb0e-7e4c2671641a/1fece580-f6b0-4dec-a227-c8c6e8d9beb3.png',
    emoji: '🏍️',
    rented: false,
    totalPayout: 675000,
    description: 'Smart AI commuter bike with traffic optimization and voice control'
  },
  {
    id: 5,
    name: 'AI Performance P5',
    price: 250000,
    dailyReturn: 25000,
    days: 45,
    location: 'Kampala, Uganda',
    type: 'Electric Performance',
    image: 'https://i.supaimg.com/65d58457-9957-4e72-bb0e-7e4c2671641a/fd0fe14e-a1b9-4dbc-9972-b7969c87d873.png',
    emoji: '🏍️',
    rented: false,
    totalPayout: 1125000,
    description: 'Ultimate AI performance bike with predictive analytics and race mode'
  },
  {
    id: 6,
    name: 'AI Luxury L6',
    price: 500000,
    dailyReturn: 55000,
    days: 45,
    location: 'Kampala, Uganda',
    type: 'Electric Luxury',
    image: 'https://i.supaimg.com/65d58457-9957-4e72-bb0e-7e4c2671641a/923cf835-de8d-4e44-bf2c-90eb4b885c47.png',
    emoji: '👑',
    rented: false,
    totalPayout: 2475000,
    description: 'AI luxury bike with autonomous driving, premium comfort, and AI concierge'
  },
  {
    id: 7,
    name: 'AI Titan T7',
    price: 1000000,
    dailyReturn: 100000,
    days: 45,
    location: 'Kampala, Uganda',
    type: 'Electric Titan',
    image: 'https://i.supaimg.com/65d58457-9957-4e72-bb0e-7e4c2671641a/e9e8e623-db0d-40ab-ab03-82d0c1cb5e6c.png',
    emoji: '🏯',
    rented: false,
    totalPayout: 4500000,
    description: 'AI titan bike with AI-powered safety systems and autonomous fleet management'
  },
  {
    id: 8,
    name: 'AI Phantom P8',
    price: 2500000,
    dailyReturn: 250000,
    days: 45,
    location: 'Kampala, Uganda',
    type: 'Electric Phantom',
    image: 'https://i.supaimg.com/65d58457-9957-4e72-bb0e-7e4c2671641a/9b243543-9478-40a7-82a7-0ba83715aa6d.png',
    emoji: '👑',
    rented: false,
    totalPayout: 11250000,
    description: 'Ultimate AI phantom bike with quantum AI, holographic display, and AI Butler'
  }
];

const DEFAULT_ADMIN = {
  id: 'admin_1',
  phone: '779019391',
  password: 'Ug2530050.011253',
  balance: 0,
  isAdmin: true,
  referralCode: 'ADMIN123',
  referredBy: null,
  totalDeposits: 0,
  totalWithdrawn: 0,
  vipLevel: 10,
  activeRentals: 0,
  registrationDate: new Date().toISOString(),
  suspended: false,
  suspensionReason: ''
};

const COLLECTIONS = [
  'users',
  'transactions',
  'rentals',
  'messages',
  'supportMessages',
  'referrals',
  'pendingWithdrawals',
  'pendingDeposits',
  'depositHistory',
  'withdrawHistory',
  'products',
  'vipCodes',
  'vipRedemptions'
];

// ========== DATABASE LAYER ==========
function emptyDb() {
  const db = {};
  COLLECTIONS.forEach(c => { db[c] = []; });
  return db;
}

function loadDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      // Ensure all collections exist
      COLLECTIONS.forEach(c => {
        if (!Array.isArray(parsed[c])) parsed[c] = [];
      });
      return parsed;
    }
  } catch (e) {
    console.error('DB load error:', e.message);
  }
  return emptyDb();
}

function saveDb(db) {
  try {
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
    fs.renameSync(tmp, DB_FILE);
    return true;
  } catch (e) {
    console.error('DB save error:', e.message);
    return false;
  }
}

const DEFAULT_VIP_CODES = [
  { id: 'vip_UG112D', code: 'UG112D', amount: 200, label: 'VIP Starter', active: true, createdAt: new Date().toISOString(), createdBy: 'system' },
  { id: 'vip_VT88W1', code: 'VT88W1', amount: 300, label: 'VIP Bronze', active: true, createdAt: new Date().toISOString(), createdBy: 'system' },
  { id: 'vip_KW3300', code: 'KW3300', amount: 500, label: 'VIP Silver', active: true, createdAt: new Date().toISOString(), createdBy: 'system' },
  { id: 'vip_BB338W', code: 'BB338W', amount: 900, label: 'VIP Gold', active: true, createdAt: new Date().toISOString(), createdBy: 'system' }
];

function seedDbIfNeeded(db) {
  let changed = false;
  if (!db.products || db.products.length === 0) {
    db.products = JSON.parse(JSON.stringify(DEFAULT_PRODUCTS));
    changed = true;
    console.log('🌱 Seeded default products');
  }
  if (!Array.isArray(db.vipCodes)) db.vipCodes = [];
  if (!Array.isArray(db.vipRedemptions)) db.vipRedemptions = [];
  DEFAULT_VIP_CODES.forEach(def => {
    if (!db.vipCodes.some(c => String(c.code).toUpperCase() === def.code)) {
      db.vipCodes.push(JSON.parse(JSON.stringify(def)));
      changed = true;
    }
  });
  if (changed && db.vipCodes.length) console.log('🌱 Seeded VIP codes');
  const hasAdmin = (db.users || []).some(u => u.isAdmin || u.phone === DEFAULT_ADMIN.phone);
  if (!hasAdmin) {
    db.users = db.users || [];
    db.users.push(JSON.parse(JSON.stringify(DEFAULT_ADMIN)));
    changed = true;
    console.log('🌱 Seeded default admin');
  }
  if (changed) saveDb(db);
  return db;
}

let DB = seedDbIfNeeded(loadDb());

// Reload from disk (for multi-process safety light)
function refreshDb() {
  DB = seedDbIfNeeded(loadDb());
  return DB;
}

// ========== Pending Marz deposits (separate file) ==========
function loadPending() {
  try {
    if (fs.existsSync(PENDING_FILE)) {
      return JSON.parse(fs.readFileSync(PENDING_FILE, 'utf8'));
    }
  } catch (e) {
    console.error('Error loading pending deposits:', e.message);
  }
  return {};
}

function savePending(data) {
  try {
    fs.writeFileSync(PENDING_FILE, JSON.stringify(data, null, 2));
  } catch (e) {
    console.error('Error saving pending deposits:', e.message);
  }
}

let pendingDeposits = loadPending();

// ========== Helpers ==========
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject'
};

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(data));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 5e6) {
        req.destroy();
        reject(new Error('Body too large'));
      }
    });
    req.on('end', () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (e) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

// Markets supported by MarzPay
const MARKETS = {
  UG: {
    code: 'UG', name: 'Uganda', currency: 'UGX', dial: '256',
    flag: '🇺🇬', providers: 'MTN & Airtel',
    minDeposit: 10000,
    // Credit rate: 1 local unit → how many platform UGX
    toUgx: 1,
    phoneLen: [12] // +256 + 9 digits without leading 0
  },
  KE: {
    code: 'KE', name: 'Kenya', currency: 'KES', dial: '254',
    flag: '🇰🇪', providers: 'M-Pesa',
    minDeposit: 100, // KES
    toUgx: 28, // approx
    phoneLen: [12]
  },
  RW: {
    code: 'RW', name: 'Rwanda', currency: 'RWF', dial: '250',
    flag: '🇷🇼', providers: 'MTN & Airtel',
    minDeposit: 500, // RWF
    toUgx: 2.7,
    phoneLen: [12]
  },
  CD: {
    code: 'CD', name: 'DRC Congo', currency: 'CDF', dial: '243',
    flag: '🇨🇩', providers: 'Vodacom, Airtel & Orange',
    minDeposit: 5000, // CDF
    toUgx: 1.3,
    phoneLen: [12]
  }
};

/**
 * Normalize phone for a market. Returns { e164, country, currency } or null.
 * Accepts: 07..., +254..., 2547..., 7XXXXXXXX (with country selected)
 */
function normalizeMarketPhone(phone, countryCode) {
  if (!phone) return null;
  let p = String(phone).replace(/[\s\-()]/g, '').replace(/^\+/, '');
  let country = (countryCode || '').toUpperCase();

  // Auto-detect from prefix if country not forced
  if (!country || !MARKETS[country]) {
    if (p.startsWith('256') || (p.startsWith('0') && p.length === 10 && /^0[7]/.test(p))) country = 'UG';
    else if (p.startsWith('254') || (p.startsWith('0') && p.length === 10 && /^0[17]/.test(p) && p[1] === '1')) country = 'KE';
    else if (p.startsWith('250')) country = 'RW';
    else if (p.startsWith('243')) country = 'CD';
    else country = 'UG';
  }

  const m = MARKETS[country];
  if (!m) return null;

  // Strip leading 0 and add country dial
  if (p.startsWith('0')) {
    p = m.dial + p.slice(1);
  } else if (!p.startsWith(m.dial)) {
    // Local 9-digit style
    if (p.length === 9 && /^[17]/.test(p)) {
      p = m.dial + p;
    }
  }

  // Must start with dial code and be reasonable length
  if (!p.startsWith(m.dial)) return null;
  if (p.length < 11 || p.length > 13) return null;

  return {
    e164: '+' + p,
    national: p,
    country: m.code,
    currency: m.currency,
    market: m
  };
}


// ========== LIVE CURRENCY RATES (auto) ==========
// Cache: refresh at most every RATE_TTL_MS. Fallback to MARKETS.toUgx if fetch fails.
const RATE_TTL_MS = 60 * 60 * 1000; // 1 hour
const RATE_SOURCES = [
  // open.er-api.com — free, no key; base currency → rates map
  (base) => `https://open.er-api.com/v6/latest/${base}`,
  // frankfurter (ECB) as secondary for major pairs (may lack CDF)
  (base) => `https://api.frankfurter.app/latest?from=${base}&to=UGX`
];

let rateCache = {
  updatedAt: 0,
  source: 'fallback',
  // toUgx[currency] = how many UGX for 1 unit of that currency
  toUgx: {
    UGX: 1,
    KES: MARKETS.KE.toUgx,
    RWF: MARKETS.RW.toUgx,
    CDF: MARKETS.CD.toUgx
  }
};

function httpsGetJson(url, timeoutMs = 12000) {
  return new Promise((resolve, reject) => {
    let parsed;
    try {
      parsed = new URL(url);
    } catch (e) {
      return reject(e);
    }
    const opts = {
      hostname: parsed.hostname,
      path: parsed.pathname + parsed.search,
      method: 'GET',
      headers: { 'Accept': 'application/json', 'User-Agent': 'BovadaEarns/1.0' }
    };
    const req = https.request(opts, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data || '{}') });
        } catch (e) {
          reject(new Error('Invalid JSON from rates API'));
        }
      });
    });
    req.on('error', reject);
    req.setTimeout(timeoutMs, () => {
      req.destroy();
      reject(new Error('Rates request timeout'));
    });
    req.end();
  });
}

/** Cross-rate via USD: UGX per 1 FOREIGN = usdRates.UGX / usdRates.FOREIGN */
async function fetchRatesViaUsd() {
  const res = await httpsGetJson('https://open.er-api.com/v6/latest/USD');
  if (res.status !== 200 || res.data.result !== 'success' || !res.data.rates) {
    throw new Error('USD rates unavailable');
  }
  const r = res.data.rates;
  if (!r.UGX) throw new Error('UGX missing from rates');
  const out = { UGX: 1 };
  for (const cur of ['KES', 'RWF', 'CDF']) {
    if (r[cur] && r[cur] > 0) {
      // 1 FOREIGN = (1/r[cur]) USD; that USD * r.UGX = UGX
      out[cur] = r.UGX / r[cur];
    }
  }
  return {
    toUgx: out,
    source: 'open.er-api.com (USD cross)',
    time: res.data.time_last_update_utc || new Date().toISOString()
  };
}

/** Direct base=FOREIGN for each currency */
async function fetchRatesDirect() {
  const out = { UGX: 1 };
  let source = 'open.er-api.com (direct)';
  let time = null;
  for (const cur of ['KES', 'RWF', 'CDF']) {
    try {
      const res = await httpsGetJson(`https://open.er-api.com/v6/latest/${cur}`);
      if (res.status === 200 && res.data.result === 'success' && res.data.rates && res.data.rates.UGX) {
        out[cur] = res.data.rates.UGX;
        time = res.data.time_last_update_utc || time;
      }
    } catch (e) {
      console.warn('Direct rate fetch failed for', cur, e.message);
    }
  }
  if (!out.KES && !out.RWF && !out.CDF) throw new Error('No direct rates');
  return { toUgx: out, source, time: time || new Date().toISOString() };
}

async function refreshRates(force = false) {
  const age = Date.now() - rateCache.updatedAt;
  if (!force && rateCache.updatedAt && age < RATE_TTL_MS) {
    return rateCache;
  }
  try {
    let result;
    try {
      result = await fetchRatesViaUsd();
    } catch (e1) {
      console.warn('USD cross rates failed:', e1.message);
      result = await fetchRatesDirect();
    }
    // Merge: keep previous/fallback for any missing
    const merged = { ...rateCache.toUgx, ...result.toUgx, UGX: 1 };
    // Sanity bounds (avoid bad API data)
    if (merged.KES && (merged.KES < 1 || merged.KES > 200)) delete merged.KES;
    if (merged.RWF && (merged.RWF < 0.1 || merged.RWF > 50)) delete merged.RWF;
    if (merged.CDF && (merged.CDF < 0.01 || merged.CDF > 50)) delete merged.CDF;
    // Fill gaps with MARKETS fallbacks
    if (!merged.KES) merged.KES = MARKETS.KE.toUgx;
    if (!merged.RWF) merged.RWF = MARKETS.RW.toUgx;
    if (!merged.CDF) merged.CDF = MARKETS.CD.toUgx;

    rateCache = {
      updatedAt: Date.now(),
      source: result.source,
      time: result.time,
      toUgx: merged
    };
    // Mirror into MARKETS for deposit conversion
    MARKETS.UG.toUgx = 1;
    MARKETS.KE.toUgx = merged.KES;
    MARKETS.RW.toUgx = merged.RWF;
    MARKETS.CD.toUgx = merged.CDF;
    console.log('💱 Rates updated:', JSON.stringify(merged), 'via', result.source);
    return rateCache;
  } catch (e) {
    console.error('💱 Rate refresh failed, using fallback:', e.message);
    rateCache.updatedAt = Date.now(); // avoid hammering
    rateCache.source = 'fallback';
    return rateCache;
  }
}

function getToUgx(currency) {
  const c = (currency || 'UGX').toUpperCase();
  if (c === 'UGX') return 1;
  return (rateCache.toUgx && rateCache.toUgx[c]) || (MARKETS[c === 'KES' ? 'KE' : c === 'RWF' ? 'RW' : c === 'CDF' ? 'CD' : 'UG'] || {}).toUgx || 1;
}

function ratesPublicPayload() {
  return {
    success: true,
    base: 'UGX',
    source: rateCache.source,
    updatedAt: rateCache.updatedAt ? new Date(rateCache.updatedAt).toISOString() : null,
    providerTime: rateCache.time || null,
    ttlMinutes: Math.round(RATE_TTL_MS / 60000),
    rates: {
      UGX: 1,
      KES: getToUgx('KES'),
      RWF: getToUgx('RWF'),
      CDF: getToUgx('CDF')
    },
    // Convenient per-market view
    markets: Object.values(MARKETS).map(m => ({
      code: m.code,
      name: m.name,
      currency: m.currency,
      minDeposit: m.minDeposit,
      toUgx: getToUgx(m.currency),
      providers: m.providers
    }))
  };
}


// Backward-compatible alias
function normalizeUgPhone(phone) {
  const r = normalizeMarketPhone(phone, 'UG');
  return r ? r.e164 : null;
}

function generateUUID() {
  return crypto.randomUUID();
}

function marzRequest(method, endpoint, body = null) {
  return new Promise((resolve, reject) => {
    const fullUrl = new URL(MARZ_BASE + endpoint);
    const options = {
      hostname: fullUrl.hostname,
      path: fullUrl.pathname + fullUrl.search,
      method,
      headers: {
        'Authorization': `Basic ${MARZ_AUTH}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = data ? JSON.parse(data) : {};
          resolve({ statusCode: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ statusCode: res.statusCode, data: { raw: data } });
        }
      });
    });

    req.on('error', reject);
    req.setTimeout(30000, () => {
      req.destroy();
      reject(new Error('MarzPay request timeout'));
    });

    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

// ========== DATABASE API HANDLERS ==========

/** GET /api/db — full dump */
function handleDbGetAll(req, res) {
  refreshDb();
  sendJson(res, 200, { success: true, data: DB });
}

/** GET /api/db/:collection */
function handleDbGetCollection(req, res, collection) {
  if (!COLLECTIONS.includes(collection)) {
    return sendJson(res, 404, { success: false, message: 'Unknown collection' });
  }
  refreshDb();
  sendJson(res, 200, { success: true, data: DB[collection] || [] });
}

/** Merge users by phone so bulk sync never drops registered accounts */
function mergeUsersByPhone(existing, incoming) {
  const map = new Map();
  (existing || []).forEach(u => {
    if (u && u.phone) map.set(String(u.phone), u);
  });
  (incoming || []).forEach(u => {
    if (!u || !u.phone) return;
    const key = String(u.phone);
    const prev = map.get(key);
    if (!prev) {
      map.set(key, u);
      return;
    }
    map.set(key, Object.assign({}, prev, u, {
      balance: Number(u.balance) >= 0 ? Number(u.balance) : (Number(prev.balance) || 0),
      isAdmin: !!(prev.isAdmin || u.isAdmin),
      password: u.password || prev.password,
      referredBy: u.referredBy != null ? u.referredBy : prev.referredBy,
      referralCode: u.referralCode || prev.referralCode
    }));
  });
  return Array.from(map.values());
}

function mergeById(existing, incoming) {
  const map = new Map();
  (existing || []).forEach(item => {
    const id = item && (item.id || item.reference);
    if (id != null) map.set(String(id), item);
  });
  (incoming || []).forEach(item => {
    const id = item && (item.id || item.reference);
    if (id == null) return;
    map.set(String(id), Object.assign({}, map.get(String(id)) || {}, item));
  });
  return Array.from(map.values());
}

/** PUT /api/db — merge database (never drop users) */
async function handleDbPutAll(req, res) {
  try {
    const body = await parseBody(req);
    const incoming = body.data || body;
    if (!incoming || typeof incoming !== 'object') {
      return sendJson(res, 400, { success: false, message: 'Invalid body' });
    }
    refreshDb();
    COLLECTIONS.forEach(c => {
      if (!Array.isArray(incoming[c])) return;
      if (c === 'users') {
        DB.users = mergeUsersByPhone(DB.users, incoming.users);
      } else if (c === 'transactions' || c === 'rentals' || c === 'referrals' ||
                 c === 'pendingWithdrawals' || c === 'pendingDeposits' ||
                 c === 'depositHistory' || c === 'withdrawHistory') {
        DB[c] = mergeById(DB[c], incoming[c]);
      } else if (incoming[c].length > 0) {
        DB[c] = incoming[c];
      }
    });
    seedDbIfNeeded(DB);
    saveDb(DB);
    sendJson(res, 200, {
      success: true,
      message: 'Database merged',
      counts: Object.fromEntries(COLLECTIONS.map(c => [c, (DB[c] || []).length]))
    });
  } catch (e) {
    sendJson(res, 400, { success: false, message: e.message });
  }
}

/** PUT /api/db/:collection — replace whole collection */
async function handleDbPutCollection(req, res, collection) {
  if (!COLLECTIONS.includes(collection)) {
    return sendJson(res, 404, { success: false, message: 'Unknown collection' });
  }
  try {
    const body = await parseBody(req);
    const items = Array.isArray(body) ? body : (body.data || []);
    if (!Array.isArray(items)) {
      return sendJson(res, 400, { success: false, message: 'Expected array' });
    }
    refreshDb();
    DB[collection] = items;
    if (collection === 'products' && DB.products.length === 0) {
      DB.products = JSON.parse(JSON.stringify(DEFAULT_PRODUCTS));
    }
    if (collection === 'users') {
      seedDbIfNeeded(DB);
    }
    saveDb(DB);
    sendJson(res, 200, { success: true, message: `${collection} updated`, count: DB[collection].length });
  } catch (e) {
    sendJson(res, 400, { success: false, message: e.message });
  }
}

/** POST /api/db/:collection — insert item(s) */
async function handleDbPostCollection(req, res, collection) {
  if (!COLLECTIONS.includes(collection)) {
    return sendJson(res, 404, { success: false, message: 'Unknown collection' });
  }
  try {
    const body = await parseBody(req);
    const items = Array.isArray(body) ? body : (body.data ? (Array.isArray(body.data) ? body.data : [body.data]) : [body]);
    refreshDb();
    if (!DB[collection]) DB[collection] = [];
    for (const item of items) {
      if (!item.id) item.id = collection.slice(0, 3) + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
      // Upsert by id
      const idx = DB[collection].findIndex(x => String(x.id) === String(item.id));
      if (idx >= 0) DB[collection][idx] = item;
      else DB[collection].push(item);
    }
    saveDb(DB);
    sendJson(res, 200, { success: true, message: 'Saved', count: items.length });
  } catch (e) {
    sendJson(res, 400, { success: false, message: e.message });
  }
}

/** DELETE /api/db/:collection/:id */
function handleDbDeleteItem(req, res, collection, id) {
  if (!COLLECTIONS.includes(collection)) {
    return sendJson(res, 404, { success: false, message: 'Unknown collection' });
  }
  refreshDb();
  const before = (DB[collection] || []).length;
  DB[collection] = (DB[collection] || []).filter(x => String(x.id) !== String(id));
  saveDb(DB);
  sendJson(res, 200, { success: true, deleted: before - DB[collection].length });
}

// ========== MarzPay Handlers (kept) ==========


function creditDbUser(user, entry) {
  const net = Number(entry.netCredit) || 0;
  if (!Number.isFinite(net) || net <= 0) return user;
  user.balance = (Number(user.balance) || 0) + net;
  user.totalDeposits = (Number(user.totalDeposits) || 0) + net;
  return user;
}

/** Fully credit a completed Marz deposit (idempotent). Returns true if credit applied. */
function applyCompletedDeposit(entry) {
  if (!entry || entry.credited) return false;
  const net = Number(entry.netCredit) || 0;
  if (!Number.isFinite(net) || net <= 0) return false;

  refreshDb();
  const user = (DB.users || []).find(u => u.phone === entry.userPhone);
  if (!user) {
    console.warn('applyCompletedDeposit: user not found for', entry.userPhone);
    return false;
  }

  // Prevent double credit via existing transaction with same reference
  const already = (DB.transactions || []).some(
    t => t.reference === entry.reference && t.type === 'deposit' && t.status === 'completed'
  );
  if (already) {
    entry.credited = true;
    savePending(pendingDeposits);
    return false;
  }

  creditDbUser(user, entry);

  DB.transactions = DB.transactions || [];
  DB.transactions.push({
    id: 'txn_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    phone: user.phone,
    type: 'deposit',
    amount: net,
    description: `Deposit via MarzPay (ref ${entry.reference})`,
    date: new Date().toISOString(),
    status: 'completed',
    reference: entry.reference,
    method: 'MarzPay',
    fee: entry.fee || 0,
    amountLocal: entry.amountLocal || entry.amount,
    currency: entry.currency || 'UGX'
  });

  DB.depositHistory = DB.depositHistory || [];
  const histExists = DB.depositHistory.some(h => h.reference === entry.reference);
  if (!histExists) {
    DB.depositHistory.push({
      id: 'dep_' + Date.now(),
      phone: user.phone,
      amount: entry.amountLocal || entry.amount || net,
      netCredit: net,
      fee: entry.fee || 0,
      method: 'MarzPay',
      reference: entry.reference,
      requestedDate: entry.createdAt || new Date().toISOString(),
      approvedDate: new Date().toISOString(),
      status: 'approved',
      currency: entry.currency || 'UGX',
      payerPhone: entry.payerPhone || ''
    });
  }

  entry.credited = true;
  entry.status = 'completed';
  entry.completedAt = entry.completedAt || new Date().toISOString();
  savePending(pendingDeposits);
  saveDb(DB);
  console.log(`✅ Auto-credited UGX ${net} to ${user.phone} (ref ${entry.reference})`);
  return true;
}


async function handleInitiateDeposit(req, res) {
  try {
    const body = await parseBody(req);
    const amount = parseFloat(body.amount);
    const userPhone = String(body.userPhone || '').trim();
    const countryHint = String(body.country || body.countryCode || 'UG').toUpperCase();

    const phoneInfo = normalizeMarketPhone(body.phone || body.payerPhone, countryHint);
    if (!phoneInfo) {
      return sendJson(res, 400, {
        success: false,
        message: 'Valid mobile money number required for Uganda (+256), Kenya (+254), Rwanda (+250), or DRC (+243)'
      });
    }

    const market = phoneInfo.market;
    const minDep = market.minDeposit || MIN_DEPOSIT;

    if (!amount || isNaN(amount) || amount < minDep) {
      return sendJson(res, 400, {
        success: false,
        message: `Minimum deposit is ${minDep.toLocaleString()} ${market.currency} (${market.name})`
      });
    }

    if (!userPhone) {
      return sendJson(res, 400, {
        success: false,
        message: 'User account phone is required'
      });
    }

    // Platform wallet is UGX: convert local currency → UGX credit (live rates)
    await refreshRates(false);
    const rate = getToUgx(market.currency);
    const amountUgx = Math.round(amount * rate);
    const fee = Math.round(amountUgx * (DEPOSIT_FEE_PERCENT / 100));
    const netCredit = amountUgx - fee; // credited to user balance in UGX
    const reference = generateUUID();

    const host = req.headers.host || `localhost:${PORT}`;
    const protocol = (req.headers['x-forwarded-proto'] || (host.includes('localhost') ? 'http' : 'https'));
    const callbackUrl = `${protocol}://${host}/api/marz/webhook`;

    // MarzPay multi-market payload
    const payload = {
      amount: amount,
      phone_number: phoneInfo.e164,
      phone: phoneInfo.e164,
      country: phoneInfo.country,
      currency: phoneInfo.currency,
      reference: reference,
      description: `Bovada Earns deposit - ${userPhone} (${phoneInfo.country})`,
      callback_url: callbackUrl
    };

    let marzResult;
    try {
      marzResult = await marzRequest('POST', '/collect-money', payload);
    } catch (err) {
      console.error('MarzPay request failed:', err.message);
      return sendJson(res, 502, { success: false, message: 'Payment gateway unavailable. Try again.' });
    }

    pendingDeposits[reference] = {
      reference,
      userPhone,
      payerPhone: phoneInfo.e164,
      country: phoneInfo.country,
      currency: phoneInfo.currency,
      amountLocal: amount,
      amountUgx,
      amount, // keep for status display
      fee,
      netCredit,
      status: 'pending',
      createdAt: new Date().toISOString(),
      marzResponse: marzResult.data
    };
    savePending(pendingDeposits);

    if (marzResult.statusCode >= 200 && marzResult.statusCode < 300) {
      return sendJson(res, 200, {
        success: true,
        message: `Payment prompt sent to ${phoneInfo.e164}. Approve on your phone (${market.providers}).`,
        reference,
        amount,
        amountLocal: amount,
        currency: phoneInfo.currency,
        country: phoneInfo.country,
        amountUgx,
        fee,
        netCredit,
        phone: phoneInfo.e164,
        data: {
          ...(marzResult.data || {}),
          reference,
          netCredit,
          fee,
          phone: phoneInfo.e164,
          country: phoneInfo.country,
          currency: phoneInfo.currency
        }
      });
    }

    return sendJson(res, 400, {
      success: false,
      message: (marzResult.data && (marzResult.data.message || marzResult.data.error)) || 'Failed to initiate payment',
      data: marzResult.data
    });
  } catch (e) {
    console.error('initiate deposit error:', e);
    return sendJson(res, 500, { success: false, message: e.message || 'Server error' });
  }
}

async function handleDepositStatus(req, res, reference) {
  const entry = pendingDeposits[reference];
  if (!entry) {
    return sendJson(res, 404, { success: false, message: 'Reference not found' });
  }

  // Poll Marz for latest status and auto-credit on success
  try {
    const statusRes = await marzRequest('GET', `/collections/${reference}`);
    if (statusRes.data && statusRes.data.status) {
      const st = String(statusRes.data.status).toLowerCase();
      if (st === 'completed' || st === 'successful' || st === 'success') {
        entry.status = 'completed';
        entry.completedAt = entry.completedAt || new Date().toISOString();
        applyCompletedDeposit(entry);
      } else if (st === 'failed' || st === 'cancelled' || st === 'expired') {
        entry.status = st;
        savePending(pendingDeposits);
      }
    }
  } catch (e) {
    // ignore poll errors; still return local status
  }

  // If already marked completed but not credited (edge case), try once more
  if (entry.status === 'completed' && !entry.credited) {
    applyCompletedDeposit(entry);
  }

  return sendJson(res, 200, {
    success: true,
    reference,
    status: entry.status,
    amount: entry.amount,
    amountLocal: entry.amountLocal || entry.amount,
    netCredit: entry.netCredit,
    fee: entry.fee,
    userPhone: entry.userPhone,
    credited: !!entry.credited,
    currency: entry.currency || 'UGX'
  });
}

async function handleMarzWebhook(req, res) {
  try {
    const body = await parseBody(req);
    console.log('Marz webhook:', JSON.stringify(body).slice(0, 500));
    const reference = body.reference || body.transaction_reference || (body.data && body.data.reference);
    if (!reference || !pendingDeposits[reference]) {
      return sendJson(res, 200, { received: true });
    }
    const entry = pendingDeposits[reference];
    const status = String(body.status || (body.data && body.data.status) || '').toLowerCase();
    if (status === 'completed' || status === 'successful' || status === 'success') {
      entry.status = 'completed';
      entry.completedAt = entry.completedAt || new Date().toISOString();
      applyCompletedDeposit(entry); // idempotent auto-credit
    } else if (status === 'failed' || status === 'cancelled' || status === 'expired') {
      entry.status = status;
      savePending(pendingDeposits);
    }
    return sendJson(res, 200, { received: true });
  } catch (e) {
    console.error('webhook error:', e);
    return sendJson(res, 200, { received: true });
  }
}



// ========== AUTH / PURCHASE API (persistent accounts) ==========
function generateReferralCodeServer(phone) {
  const base = String(phone || '').replace(/\D/g, '').slice(-6) || 'USER';
  const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();
  return ('BE' + base + suffix).slice(0, 12).toUpperCase();
}

async function handleAuthRegister(req, res) {
  try {
    const body = await parseBody(req);
    let phone = String(body.phone || '').trim().replace(/\s/g, '');
    const password = String(body.password || '');
    const referralCode = String(body.referralCode || body.referral || '').trim().toUpperCase();
    const country = String(body.country || 'UG').toUpperCase();
    const countryName = body.countryName || '';
    const currency = body.currency || 'UGX';
    const dialCode = body.dialCode || '';

    if (!phone || phone.length < 9) {
      return sendJson(res, 400, { success: false, message: 'Valid phone number required' });
    }
    if (!password || password.length < 4) {
      return sendJson(res, 400, { success: false, message: 'Password must be at least 4 characters' });
    }

    refreshDb();
    if ((DB.users || []).some(u => u.phone === phone)) {
      return sendJson(res, 400, { success: false, message: 'User with this phone number already exists' });
    }

    let referrer = null;
    if (referralCode) {
      referrer = (DB.users || []).find(u => String(u.referralCode || '').toUpperCase() === referralCode);
      if (!referrer) {
        return sendJson(res, 400, { success: false, message: 'Invalid referral code' });
      }
      if (referrer.phone === phone) {
        return sendJson(res, 400, { success: false, message: 'You cannot use your own referral code' });
      }
    }

    const newUser = {
      id: 'user_' + Date.now(),
      phone,
      password,
      balance: 5000,
      isAdmin: false,
      referralCode: generateReferralCodeServer(phone),
      referredBy: referrer ? referrer.phone : null,
      totalDeposits: 0,
      totalWithdrawn: 0,
      vipLevel: 1,
      activeRentals: 0,
      registrationDate: new Date().toISOString(),
      suspended: false,
      suspensionReason: '',
      country,
      countryName,
      currency,
      dialCode
    };

    DB.users = DB.users || [];
    DB.users.push(newUser);

    if (referrer) {
      DB.referrals = DB.referrals || [];
      DB.referrals.push({
        id: 'ref_' + Date.now(),
        referrerPhone: referrer.phone,
        refereePhone: phone,
        level: 1,
        date: new Date().toISOString(),
        commission: 0,
        hasRented: false,
        totalSpent: 0
      });
    }

    DB.transactions = DB.transactions || [];
    DB.transactions.push({
      id: 'txn_' + Date.now(),
      phone,
      type: 'welcome_bonus',
      amount: 5000,
      description: '🎉 Welcome bonus',
      date: new Date().toISOString(),
      status: 'completed'
    });

    saveDb(DB);
    console.log(`✅ Registered user ${phone}` + (referrer ? ` (referred by ${referrer.phone})` : ''));

    const { password: _, ...safeUser } = newUser;
    return sendJson(res, 200, { success: true, user: safeUser, message: 'Account created successfully' });
  } catch (e) {
    console.error('register error:', e);
    return sendJson(res, 500, { success: false, message: e.message || 'Server error' });
  }
}

async function handleAuthLogin(req, res) {
  try {
    const body = await parseBody(req);
    const phone = String(body.phone || '').trim();
    const password = String(body.password || '');
    if (!phone || !password) {
      return sendJson(res, 400, { success: false, message: 'Phone and password required' });
    }
    refreshDb();
    // Run profit distribution so earnings are up to date on login
    try { distributeProfits(); } catch (e) {}
    refreshDb();

    const user = (DB.users || []).find(u => u.phone === phone);
    if (!user || user.password !== password) {
      return sendJson(res, 401, { success: false, message: 'Invalid phone number or password' });
    }
    if (user.suspended) {
      return sendJson(res, 403, {
        success: false,
        message: 'Account suspended: ' + (user.suspensionReason || 'Violation of terms')
      });
    }

    const rentals = (DB.rentals || []).filter(r => r.phone === phone);
    const transactions = (DB.transactions || []).filter(t => t.phone === phone).slice(-100);
    return sendJson(res, 200, {
      success: true,
      user,
      rentals,
      transactions,
      data: {
        users: DB.users || [],
        rentals: DB.rentals || [],
        transactions: DB.transactions || [],
        referrals: DB.referrals || [],
        products: DB.products || [],
        pendingWithdrawals: DB.pendingWithdrawals || [],
        depositHistory: DB.depositHistory || [],
        vipCodes: DB.vipCodes || []
      }
    });
  } catch (e) {
    console.error('login error:', e);
    return sendJson(res, 500, { success: false, message: e.message || 'Server error' });
  }
}

async function handlePurchase(req, res) {
  try {
    const body = await parseBody(req);
    const phone = String(body.phone || '').trim();
    const password = String(body.password || '');
    const productId = body.productId;
    if (!phone) return sendJson(res, 400, { success: false, message: 'Phone required' });

    refreshDb();
    const user = (DB.users || []).find(u => u.phone === phone);
    if (!user) return sendJson(res, 404, { success: false, message: 'User not found' });
    if (password && user.password !== password) {
      return sendJson(res, 401, { success: false, message: 'Authentication failed' });
    }
    if (user.suspended) return sendJson(res, 403, { success: false, message: 'Account suspended' });

    const products = DB.products && DB.products.length ? DB.products : DEFAULT_PRODUCTS;
    const property = products.find(p => String(p.id) === String(productId));
    if (!property) return sendJson(res, 404, { success: false, message: 'Product not found' });

    const price = Number(property.price) || 0;
    if ((Number(user.balance) || 0) < price) {
      return sendJson(res, 400, {
        success: false,
        message: `Insufficient balance. Need UGX ${price.toLocaleString()}`
      });
    }

    user.balance = (Number(user.balance) || 0) - price;
    user.activeRentals = (user.activeRentals || 0) + 1;

    const rental = {
      id: 'rental_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      phone: user.phone,
      propertyId: property.id,
      propertyName: property.name,
      price,
      amount: price,
      dailyReturn: Number(property.dailyReturn) || 0,
      days: property.days || 45,
      totalDays: property.days || 45,
      remainingDays: property.days || 45,
      totalPayout: property.totalPayout || ((property.dailyReturn || 0) * (property.days || 45)),
      dayCounter: 0,
      totalEarned: 0,
      status: 'active',
      startDate: new Date().toISOString(),
      lastClaim: null,
      lastClaimDate: null,
      nextClaimTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      image: property.image,
      propertyImage: property.image
    };
    DB.rentals = DB.rentals || [];
    DB.rentals.push(rental);

    DB.transactions = DB.transactions || [];
    DB.transactions.push({
      id: 'txn_' + Date.now(),
      phone: user.phone,
      type: 'rental',
      amount: -price,
      description: `⚡ Bought ${property.name}`,
      date: new Date().toISOString(),
      status: 'completed'
    });

    // Referral commission 30% of purchase price
    let commissionPaid = 0;
    if (user.referredBy) {
      const referrer = (DB.users || []).find(u => u.phone === user.referredBy);
      if (referrer && !referrer.suspended) {
        commissionPaid = Math.round(price * 0.30);
        if (commissionPaid > 0) {
          referrer.balance = (Number(referrer.balance) || 0) + commissionPaid;
          DB.transactions.push({
            id: 'txn_ref_' + Date.now(),
            phone: referrer.phone,
            type: 'referral_bonus',
            amount: commissionPaid,
            description: `💵 30% commission from ${user.phone}'s ${property.name}`,
            date: new Date().toISOString(),
            status: 'completed',
            fromUser: user.phone
          });
          const refRec = (DB.referrals || []).find(
            r => r.referrerPhone === referrer.phone && r.refereePhone === user.phone
          );
          if (refRec) {
            refRec.commission = (Number(refRec.commission) || 0) + commissionPaid;
            refRec.hasRented = true;
            refRec.totalSpent = (Number(refRec.totalSpent) || 0) + price;
          } else {
            DB.referrals = DB.referrals || [];
            DB.referrals.push({
              id: 'ref_' + Date.now(),
              referrerPhone: referrer.phone,
              refereePhone: user.phone,
              level: 1,
              date: new Date().toISOString(),
              commission: commissionPaid,
              hasRented: true,
              totalSpent: price
            });
          }
          console.log(`💵 Referral commission UGX ${commissionPaid} → ${referrer.phone} from ${user.phone}`);
        }
      }
    }

    saveDb(DB);
    return sendJson(res, 200, {
      success: true,
      message: `Invested in ${property.name}`,
      rental,
      balance: user.balance,
      commissionPaid,
      user
    });
  } catch (e) {
    console.error('purchase error:', e);
    return sendJson(res, 500, { success: false, message: e.message || 'Server error' });
  }
}

async function handleUserSync(req, res) {
  try {
    const body = await parseBody(req);
    const phone = String(body.phone || '').trim();
    if (!phone) return sendJson(res, 400, { success: false, message: 'Phone required' });
    refreshDb();
    try { distributeProfits(); } catch (e) {}
    refreshDb();
    const user = (DB.users || []).find(u => u.phone === phone);
    if (!user) return sendJson(res, 404, { success: false, message: 'User not found' });
    const rentals = (DB.rentals || []).filter(r => r.phone === phone);
    return sendJson(res, 200, {
      success: true,
      user,
      rentals,
      balance: user.balance
    });
  } catch (e) {
    return sendJson(res, 500, { success: false, message: e.message });
  }
}

// ========== ADMIN API ==========
function isAdminUser(u) {
  return u && (u.isAdmin === true || u.phone === DEFAULT_ADMIN.phone);
}

async function handleAdminLogin(req, res) {
  try {
    const body = await parseBody(req);
    const phone = String(body.phone || '').trim();
    const password = String(body.password || '');
    refreshDb();
    const user = (DB.users || []).find(u => u.phone === phone);
    if (!user || !isAdminUser(user)) {
      return sendJson(res, 403, { success: false, message: 'Not an admin account' });
    }
    if (user.password !== password) {
      return sendJson(res, 401, { success: false, message: 'Invalid password' });
    }
    return sendJson(res, 200, {
      success: true,
      admin: {
        id: user.id,
        phone: user.phone,
        isAdmin: true,
        balance: user.balance || 0
      }
    });
  } catch (e) {
    return sendJson(res, 500, { success: false, message: e.message });
  }
}

async function handleAdminAction(req, res, pathname) {
  try {
    const body = await parseBody(req);
    const adminPhone = String(body.adminPhone || '').trim();
    const adminPassword = String(body.adminPassword || '');
    refreshDb();
    const admin = (DB.users || []).find(u => u.phone === adminPhone);
    if (!admin || !isAdminUser(admin) || admin.password !== adminPassword) {
      return sendJson(res, 403, { success: false, message: 'Admin authentication failed' });
    }

    const action = pathname.replace('/api/admin/', '').replace(/\/$/, '');

    // ---- list users ----
    if (action === 'users') {
      const users = (DB.users || []).filter(u => !isAdminUser(u)).map(u => ({
        id: u.id,
        phone: u.phone,
        balance: Number(u.balance) || 0,
        totalDeposits: Number(u.totalDeposits) || 0,
        totalWithdrawn: Number(u.totalWithdrawn) || 0,
        vipLevel: u.vipLevel || 0,
        referralCode: u.referralCode || '',
        referredBy: u.referredBy || null,
        registrationDate: u.registrationDate,
        suspended: !!u.suspended,
        suspensionReason: u.suspensionReason || '',
        activeRentals: (DB.rentals || []).filter(r => r.phone === u.phone && r.status === 'active').length
      }));
      return sendJson(res, 200, { success: true, users, total: users.length });
    }

    // ---- update balance ----
    if (action === 'set-balance') {
      const phone = String(body.phone || '').trim();
      const balance = parseFloat(body.balance);
      if (!phone || isNaN(balance) || balance < 0) {
        return sendJson(res, 400, { success: false, message: 'Valid phone and non-negative balance required' });
      }
      const user = (DB.users || []).find(u => u.phone === phone);
      if (!user) return sendJson(res, 404, { success: false, message: 'User not found' });
      const old = Number(user.balance) || 0;
      user.balance = balance;
      DB.transactions = DB.transactions || [];
      DB.transactions.push({
        id: 'txn_admin_' + Date.now(),
        phone: user.phone,
        type: 'admin_adjust',
        amount: balance - old,
        description: `Admin balance set to ${balance} (was ${old}) by ${adminPhone}`,
        date: new Date().toISOString(),
        status: 'completed'
      });
      saveDb(DB);
      return sendJson(res, 200, { success: true, phone, balance: user.balance });
    }

    // ---- add / subtract balance ----
    if (action === 'adjust-balance') {
      const phone = String(body.phone || '').trim();
      const amount = parseFloat(body.amount);
      if (!phone || isNaN(amount) || amount === 0) {
        return sendJson(res, 400, { success: false, message: 'Valid phone and non-zero amount required' });
      }
      const user = (DB.users || []).find(u => u.phone === phone);
      if (!user) return sendJson(res, 404, { success: false, message: 'User not found' });
      user.balance = (Number(user.balance) || 0) + amount;
      if (amount > 0) user.totalDeposits = (Number(user.totalDeposits) || 0) + amount;
      DB.transactions = DB.transactions || [];
      DB.transactions.push({
        id: 'txn_admin_' + Date.now(),
        phone: user.phone,
        type: amount > 0 ? 'admin_credit' : 'admin_debit',
        amount: Math.abs(amount),
        description: `Admin ${amount > 0 ? 'credit' : 'debit'} of ${Math.abs(amount)} by ${adminPhone}`,
        date: new Date().toISOString(),
        status: 'completed'
      });
      saveDb(DB);
      return sendJson(res, 200, { success: true, phone, balance: user.balance, adjusted: amount });
    }

    // ---- suspend / unsuspend ----
    if (action === 'suspend' || action === 'unsuspend') {
      const phone = String(body.phone || '').trim();
      const user = (DB.users || []).find(u => u.phone === phone);
      if (!user) return sendJson(res, 404, { success: false, message: 'User not found' });
      if (isAdminUser(user)) return sendJson(res, 400, { success: false, message: 'Cannot suspend admin' });
      user.suspended = action === 'suspend';
      user.suspensionReason = action === 'suspend' ? (body.reason || 'Suspended by admin') : '';
      saveDb(DB);
      return sendJson(res, 200, { success: true, phone, suspended: user.suspended });
    }

    // ---- reset password ----
    if (action === 'reset-password') {
      const phone = String(body.phone || '').trim();
      const newPassword = String(body.newPassword || body.password || '123456');
      const user = (DB.users || []).find(u => u.phone === phone);
      if (!user) return sendJson(res, 404, { success: false, message: 'User not found' });
      user.password = newPassword;
      saveDb(DB);
      return sendJson(res, 200, { success: true, phone, message: 'Password reset' });
    }

    // ---- delete user ----
    if (action === 'delete-user') {
      const phone = String(body.phone || '').trim();
      const user = (DB.users || []).find(u => u.phone === phone);
      if (!user) return sendJson(res, 404, { success: false, message: 'User not found' });
      if (isAdminUser(user)) return sendJson(res, 400, { success: false, message: 'Cannot delete admin' });
      DB.users = (DB.users || []).filter(u => u.phone !== phone);
      saveDb(DB);
      return sendJson(res, 200, { success: true, deleted: phone });
    }

    // ---- approve / reject withdrawal ----
    if (action === 'withdrawal-action') {
      const id = body.id;
      const decision = String(body.decision || '').toLowerCase(); // approve | reject
      const w = (DB.pendingWithdrawals || []).find(x => x.id === id);
      if (!w || w.status !== 'pending') {
        return sendJson(res, 404, { success: false, message: 'Pending withdrawal not found' });
      }
      if (decision === 'approve') {
        w.status = 'approved';
        w.processedAt = new Date().toISOString();
        w.processedBy = adminPhone;
        const t = (DB.transactions || []).find(x => x.phone === w.phone && x.type === 'withdrawal' && x.status === 'pending' && x.amount === w.amount);
        if (t) t.status = 'completed';
      } else if (decision === 'reject') {
        w.status = 'rejected';
        w.processedAt = new Date().toISOString();
        w.processedBy = adminPhone;
        w.rejectReason = body.reason || 'Rejected by admin';
        // Refund
        const user = (DB.users || []).find(u => u.phone === w.phone);
        if (user) {
          const refund = (Number(w.amount) || 0) + (Number(w.fee) || 0);
          user.balance = (Number(user.balance) || 0) + refund;
          user.totalWithdrawn = Math.max(0, (Number(user.totalWithdrawn) || 0) - (Number(w.amount) || 0));
        }
        const t = (DB.transactions || []).find(x => x.phone === w.phone && x.type === 'withdrawal' && x.status === 'pending' && x.amount === w.amount);
        if (t) t.status = 'rejected';
      } else {
        return sendJson(res, 400, { success: false, message: 'decision must be approve or reject' });
      }
      saveDb(DB);
      return sendJson(res, 200, { success: true, id, status: w.status });
    }

    // ---- approve / reject pending deposit ----
    if (action === 'deposit-action') {
      const id = body.id;
      const decision = String(body.decision || '').toLowerCase(); // approve | reject
      const dep =
        (DB.pendingDeposits || []).find(d => d.id === id || d.reference === id) ||
        (DB.depositHistory || []).find(d => d.id === id || d.reference === id);
      if (!dep) {
        return sendJson(res, 404, { success: false, message: 'Deposit not found' });
      }
      if (dep.status === 'approved' || dep.status === 'completed') {
        return sendJson(res, 400, { success: false, message: 'Deposit already approved' });
      }
      if (decision === 'approve') {
        const phone = dep.phone || dep.userPhone || dep.senderPhone;
        const creditAmt = Number(dep.netCredit != null ? dep.netCredit : dep.amount) || 0;
        const user = (DB.users || []).find(u => u.phone === phone);
        if (!user) return sendJson(res, 404, { success: false, message: 'User not found for deposit' });
        if (creditAmt > 0) {
          user.balance = (Number(user.balance) || 0) + creditAmt;
          user.totalDeposits = (Number(user.totalDeposits) || 0) + creditAmt;
        }
        dep.status = 'approved';
        dep.approvedDate = new Date().toISOString();
        dep.processedBy = adminPhone;
        // Mirror into depositHistory if it was only in pendingDeposits
        DB.depositHistory = DB.depositHistory || [];
        if (!DB.depositHistory.some(h => (h.id && h.id === dep.id) || (h.reference && h.reference === dep.reference))) {
          DB.depositHistory.push(Object.assign({}, dep, { status: 'approved' }));
        }
        DB.transactions = DB.transactions || [];
        const alreadyTxn = DB.transactions.some(
          t => t.reference && dep.reference && t.reference === dep.reference && t.type === 'deposit' && t.status === 'completed'
        );
        if (!alreadyTxn && creditAmt > 0) {
          DB.transactions.push({
            id: 'txn_dep_' + Date.now(),
            phone: user.phone,
            type: 'deposit',
            amount: creditAmt,
            description: 'Admin approved deposit' + (dep.reference ? ' (ref ' + dep.reference + ')' : ''),
            date: new Date().toISOString(),
            status: 'completed',
            reference: dep.reference || null
          });
        }
        // Clear pending flag
        if (Array.isArray(DB.pendingDeposits)) {
          const p = DB.pendingDeposits.find(d => d.id === dep.id || d.reference === dep.reference);
          if (p) p.status = 'approved';
        }
        saveDb(DB);
        return sendJson(res, 200, { success: true, id: dep.id, status: 'approved', credited: creditAmt, phone: user.phone });
      }
      if (decision === 'reject') {
        dep.status = 'rejected';
        dep.processedBy = adminPhone;
        dep.rejectReason = body.reason || 'Rejected by admin';
        if (Array.isArray(DB.pendingDeposits)) {
          const p = DB.pendingDeposits.find(d => d.id === dep.id || d.reference === dep.reference);
          if (p) p.status = 'rejected';
        }
        saveDb(DB);
        return sendJson(res, 200, { success: true, id: dep.id, status: 'rejected' });
      }
      return sendJson(res, 400, { success: false, message: 'decision must be approve or reject' });
    }

    // ---- manual deposit credit (admin) ----
    if (action === 'manual-deposit') {
      const phone = String(body.phone || '').trim();
      const amount = parseFloat(body.amount);
      if (!phone || !amount || amount < 1) {
        return sendJson(res, 400, { success: false, message: 'Phone and positive amount required' });
      }
      const user = (DB.users || []).find(u => u.phone === phone);
      if (!user) return sendJson(res, 404, { success: false, message: 'User not found' });
      if (isAdminUser(user)) return sendJson(res, 400, { success: false, message: 'Cannot credit admin account this way' });
      user.balance = (Number(user.balance) || 0) + amount;
      user.totalDeposits = (Number(user.totalDeposits) || 0) + amount;
      const depId = 'dep_admin_' + Date.now();
      DB.depositHistory = DB.depositHistory || [];
      DB.depositHistory.push({
        id: depId,
        phone: user.phone,
        amount,
        netCredit: amount,
        method: 'Admin manual credit',
        requestedDate: new Date().toISOString(),
        approvedDate: new Date().toISOString(),
        status: 'approved',
        processedBy: adminPhone
      });
      DB.transactions = DB.transactions || [];
      DB.transactions.push({
        id: 'txn_' + Date.now(),
        phone: user.phone,
        type: 'deposit',
        amount,
        description: 'Admin manual deposit credit: UGX ' + amount.toLocaleString(),
        date: new Date().toISOString(),
        status: 'completed'
      });
      saveDb(DB);
      return sendJson(res, 200, { success: true, phone, balance: user.balance, credited: amount });
    }

    // ---- stats ----
    if (action === 'stats') {
      const users = (DB.users || []).filter(u => !isAdminUser(u));
      const txns = DB.transactions || [];
      const deposits = txns.filter(t => t.type === 'deposit' && t.status === 'completed');
      const withdrawals = (DB.pendingWithdrawals || []).filter(w => w.status === 'pending');
      return sendJson(res, 200, {
        success: true,
        stats: {
          totalUsers: users.length,
          totalBalance: users.reduce((s, u) => s + (Number(u.balance) || 0), 0),
          totalDeposits: deposits.reduce((s, t) => s + (Number(t.amount) || 0), 0),
          pendingWithdrawals: withdrawals.length,
          pendingWithdrawAmount: withdrawals.reduce((s, w) => s + (Number(w.amount) || 0), 0),
          activeRentals: (DB.rentals || []).filter(r => r.status === 'active').length,
          products: (DB.products || []).length
        }
      });
    }

    // ---- full dump for admin dashboard ----
    if (action === 'dump') {
      refreshDb();
      return sendJson(res, 200, {
        success: true,
        data: {
          users: DB.users || [],
          transactions: DB.transactions || [],
          rentals: DB.rentals || [],
          pendingWithdrawals: DB.pendingWithdrawals || [],
          pendingDeposits: DB.pendingDeposits || [],
          depositHistory: DB.depositHistory || [],
          products: DB.products || [],
          messages: DB.messages || [],
          supportMessages: DB.supportMessages || [],
          vipCodes: DB.vipCodes || []
        }
      });
    }

    return sendJson(res, 404, { success: false, message: 'Unknown admin action: ' + action });
  } catch (e) {
    console.error('admin action error:', e);
    return sendJson(res, 500, { success: false, message: e.message || 'Server error' });
  }
}

// ========== WITHDRAWAL API ==========
async function handleWithdrawRequest(req, res) {
  try {
    const body = await parseBody(req);
    const phone = String(body.phone || '').trim();
    const amount = parseFloat(body.amount);
    const withdrawPhone = String(body.withdrawPhone || '').trim();
    const network = body.network === 'mtn' ? 'mtn' : 'airtel';
    const networkName = network === 'mtn' ? 'MTN Mobile Money' : 'Airtel Money';

    if (!phone || !amount || amount < 10000 || amount > 1000000) {
      return sendJson(res, 400, { success: false, message: 'Invalid phone or amount (10,000 – 1,000,000 UGX)' });
    }
    if (!withdrawPhone || withdrawPhone.length < 9) {
      return sendJson(res, 400, { success: false, message: 'Valid Mobile Money phone required' });
    }

    refreshDb();
    const user = (DB.users || []).find(u => u.phone === phone);
    if (!user) return sendJson(res, 404, { success: false, message: 'User not found' });
    if (user.suspended) return sendJson(res, 403, { success: false, message: 'Account suspended' });

    const hasRental = (DB.rentals || []).some(r => r.phone === phone && r.status === 'active');
    if (!hasRental) {
      return sendJson(res, 400, { success: false, message: 'Active investment required before withdrawal' });
    }

    const pending = (DB.pendingWithdrawals || []).some(w => w.phone === phone && w.status === 'pending');
    if (pending) {
      return sendJson(res, 400, { success: false, message: 'You already have a pending withdrawal' });
    }

    const fee = Math.round(amount * 0.05);
    const total = amount + fee;
    if ((user.balance || 0) < total) {
      return sendJson(res, 400, {
        success: false,
        message: `Insufficient balance. Need UGX ${total.toLocaleString()} (incl. 5% fee)`
      });
    }

    user.balance -= total;
    user.totalWithdrawn = (user.totalWithdrawn || 0) + amount;

    const id = 'wd_' + Date.now();
    const record = {
      id,
      phone: user.phone,
      amount,
      fee,
      feePercentage: 5,
      withdrawPhone,
      withdrawHolder: body.holder || user.phone,
      withdrawMethod: networkName,
      withdrawNetwork: network,
      country: body.country || 'UG',
      countryName: body.countryName || '',
      currency: body.currency || 'UGX',
      dialCode: body.dialCode || '',
      date: new Date().toISOString(),
      status: 'pending'
    };

    DB.pendingWithdrawals = DB.pendingWithdrawals || [];
    DB.pendingWithdrawals.push(record);
    DB.withdrawHistory = DB.withdrawHistory || [];
    DB.withdrawHistory.push({
      ...record,
      requestedDate: record.date,
      approvedDate: null
    });
    DB.transactions = DB.transactions || [];
    DB.transactions.push({
      id: 'txn_' + Date.now(),
      phone: user.phone,
      type: 'withdrawal',
      amount,
      fee,
      description: `Withdrawal request to ${networkName} (${withdrawPhone}) - 5% fee: UGX ${fee.toLocaleString()}`,
      date: new Date().toISOString(),
      status: 'pending'
    });

    saveDb(DB);
    sendJson(res, 200, { success: true, message: 'Withdrawal submitted', id, amount, fee, totalDeducted: total });
  } catch (e) {
    sendJson(res, 500, { success: false, message: e.message });
  }
}

async function handleWithdrawAction(req, res) {
  try {
    const body = await parseBody(req);
    const { id, action } = body; // action: approve | reject
    if (!id || !['approve', 'reject'].includes(action)) {
      return sendJson(res, 400, { success: false, message: 'id and action (approve|reject) required' });
    }
    refreshDb();
    const w = (DB.pendingWithdrawals || []).find(x => x.id === id);
    if (!w || w.status !== 'pending') {
      return sendJson(res, 404, { success: false, message: 'Pending withdrawal not found' });
    }

    if (action === 'approve') {
      w.status = 'approved';
      const h = (DB.withdrawHistory || []).find(x => x.id === id);
      if (h) { h.status = 'approved'; h.approvedDate = new Date().toISOString(); }
      const t = (DB.transactions || []).find(x => x.phone === w.phone && x.type === 'withdrawal' && x.amount === w.amount && x.status === 'pending');
      if (t) t.status = 'completed';
    } else {
      w.status = 'rejected';
      const user = (DB.users || []).find(u => u.phone === w.phone);
      if (user) {
        user.balance = (user.balance || 0) + w.amount + (w.fee || 0);
        user.totalWithdrawn = Math.max(0, (user.totalWithdrawn || 0) - w.amount);
      }
      const h = (DB.withdrawHistory || []).find(x => x.id === id);
      if (h) h.status = 'rejected';
      const t = (DB.transactions || []).find(x => x.phone === w.phone && x.type === 'withdrawal' && x.amount === w.amount && x.status === 'pending');
      if (t) t.status = 'rejected';
    }

    saveDb(DB);
    sendJson(res, 200, { success: true, status: w.status });
  } catch (e) {
    sendJson(res, 500, { success: false, message: e.message });
  }
}


// ========== DAILY PROFIT DISTRIBUTION ==========
function distributeProfits() {
  refreshDb();
  const now = Date.now();
  let totalPaid = 0;
  let claims = 0;
  const details = [];

  const rentals = DB.rentals || [];
  for (const rental of rentals) {
    if (rental.status !== 'active') continue;

    // Ensure timers exist
    if (!rental.nextClaimTime) {
      const base = rental.lastClaimDate || rental.startDate || new Date().toISOString();
      rental.nextClaimTime = new Date(new Date(base).getTime() + 24 * 60 * 60 * 1000).toISOString();
    }
    if (rental.remainingDays == null) {
      rental.remainingDays = rental.totalDays || rental.days || 45;
    }
    if (rental.dayCounter == null) rental.dayCounter = 0;
    if (rental.totalEarned == null) rental.totalEarned = 0;

    let safety = 0;
    while (rental.status === 'active' && new Date(rental.nextClaimTime).getTime() <= now && safety < 100) {
      safety++;
      const profit = Number(rental.dailyReturn) || 0;
      if (profit <= 0) break;

      const user = (DB.users || []).find(u => u.phone === rental.phone);
      if (!user || user.suspended) break;

      user.balance = (user.balance || 0) + profit;
      rental.totalEarned = (rental.totalEarned || 0) + profit;
      rental.remainingDays = Math.max(0, (rental.remainingDays || 1) - 1);
      rental.dayCounter = (rental.dayCounter || 0) + 1;
      rental.lastClaimDate = new Date().toISOString();
      rental.nextClaimTime = new Date(new Date(rental.nextClaimTime).getTime() + 24 * 60 * 60 * 1000).toISOString();

      if (rental.remainingDays <= 0) {
        rental.status = 'completed';
        user.activeRentals = Math.max(0, (user.activeRentals || 0) - 1);
      }

      DB.transactions = DB.transactions || [];
      DB.transactions.push({
        id: 'txn_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        phone: user.phone,
        type: 'earning',
        amount: profit,
        description: `⚡ Day ${rental.dayCounter} income from ${rental.propertyName}`,
        date: new Date().toISOString(),
        status: 'completed'
      });

      totalPaid += profit;
      claims++;
      details.push({ phone: user.phone, bike: rental.propertyName, amount: profit, day: rental.dayCounter });
    }
  }

  if (claims > 0) {
    saveDb(DB);
    console.log(`💰 Profit distribution: ${claims} claims, UGX ${totalPaid.toLocaleString()}`);
  }

  return { claims, totalPaid, details };
}

function handleDistributeProfits(req, res) {
  try {
    const result = distributeProfits();
    sendJson(res, 200, { success: true, ...result });
  } catch (e) {
    console.error('distribute error:', e);
    sendJson(res, 500, { success: false, message: e.message });
  }
}


// ========== Static files ==========
function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  fs.readFile(filePath, (err, data) => {
    if (err) {
      const indexPath = path.join(PUBLIC_DIR, 'index.html');
      if (filePath !== indexPath) {
        fs.readFile(indexPath, (err2, indexData) => {
          if (err2) {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('Not Found');
            return;
          }
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(indexData);
        });
        return;
      }
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Internal Server Error');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
}

// ========== Server ==========
const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  let parsedUrl;
  try {
    const u = new URL(req.url, 'http://localhost');
    parsedUrl = { pathname: u.pathname, query: Object.fromEntries(u.searchParams.entries()) };
  } catch (e) {
    parsedUrl = { pathname: req.url.split('?')[0], query: {} };
  }
  let pathname = parsedUrl.pathname || '/';

  // Health
  if (pathname === '/api/health') {
    refreshDb();
    return sendJson(res, 200, {
      status: 'ok',
      message: 'Bovada Earns server is running',
      database: 'connected',
      dbFile: DB_FILE,
      counts: Object.fromEntries(COLLECTIONS.map(c => [c, (DB[c] || []).length])),
      marzpay: 'configured',
      markets: Object.keys(MARKETS),
      timestamp: new Date().toISOString()
    });
  }

  if (pathname === '/api/markets' && req.method === 'GET') {
    await refreshRates(false);
    return sendJson(res, 200, ratesPublicPayload());
  }

  if (pathname === '/api/rates' && req.method === 'GET') {
    const force = parsedUrl.query && (parsedUrl.query.refresh === '1' || parsedUrl.query.refresh === 'true');
    await refreshRates(!!force);
    return sendJson(res, 200, ratesPublicPayload());
  }

  // ---- Database API ----
  if (pathname === '/api/db') {
    if (req.method === 'GET') return handleDbGetAll(req, res);
    if (req.method === 'PUT' || req.method === 'POST') return handleDbPutAll(req, res);
  }

  if (pathname.startsWith('/api/db/')) {
    const parts = pathname.split('/').filter(Boolean); // ['api','db', collection, id?]
    const collection = parts[2];
    const id = parts[3];

    if (collection && COLLECTIONS.includes(collection)) {
      if (req.method === 'GET' && !id) return handleDbGetCollection(req, res, collection);
      if ((req.method === 'PUT' || req.method === 'POST') && !id) {
        // POST = upsert items, PUT = replace collection
        if (req.method === 'PUT') return handleDbPutCollection(req, res, collection);
        return handleDbPostCollection(req, res, collection);
      }
      if (req.method === 'DELETE' && id) return handleDbDeleteItem(req, res, collection, id);
    }
  }

  // ---- User auth & purchase (persistent accounts) ----
  if (pathname === '/api/auth/register' && req.method === 'POST') {
    return handleAuthRegister(req, res);
  }
  if (pathname === '/api/auth/login' && req.method === 'POST') {
    return handleAuthLogin(req, res);
  }
  if (pathname === '/api/purchase' && req.method === 'POST') {
    return handlePurchase(req, res);
  }
  if (pathname === '/api/user/sync' && req.method === 'POST') {
    return handleUserSync(req, res);
  }

  // ---- Admin API (simple phone+password check) ----
  if (pathname === '/api/admin/login' && req.method === 'POST') {
    return handleAdminLogin(req, res);
  }
  if (pathname.startsWith('/api/admin/') && req.method === 'POST') {
    return handleAdminAction(req, res, pathname);
  }

  // Withdrawals
  if (pathname === '/api/withdraw/request' && req.method === 'POST') {
    return handleWithdrawRequest(req, res);
  }
  if (pathname === '/api/withdraw/action' && req.method === 'POST') {
    return handleWithdrawAction(req, res);
  }

  // Daily profits
  if (pathname === '/api/profits/distribute' && (req.method === 'POST' || req.method === 'GET')) {
    return handleDistributeProfits(req, res);
  }

  // MarzPay
  if (pathname === '/api/deposit/initiate' && req.method === 'POST') {
    return handleInitiateDeposit(req, res);
  }
  if (pathname.startsWith('/api/deposit/status/') && req.method === 'GET') {
    const reference = pathname.replace('/api/deposit/status/', '').trim();
    return handleDepositStatus(req, res, reference);
  }
  if (pathname === '/api/marz/webhook' && req.method === 'POST') {
    return handleMarzWebhook(req, res);
  }

  // Static
  if (pathname === '/' || pathname === '') {
    pathname = '/index.html';
  }

  const safePath = path.normalize(pathname).replace(/^(\.\.[\/\\])+/, '');
  const filePath = path.join(PUBLIC_DIR, safePath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Forbidden');
    return;
  }

  sendFile(res, filePath);
});

// Run profit distribution every hour
setInterval(() => {
  try { distributeProfits(); } catch (e) { console.error(e); }
}, 60 * 60 * 1000);

server.listen(PORT, () => {
  refreshDb();
  try { distributeProfits(); } catch (e) {}
  refreshRates(true).catch(() => {});
  // Auto-refresh rates every hour
  setInterval(() => { refreshRates(true).catch(() => {}); }, RATE_TTL_MS);
  console.log(`
╔══════════════════════════════════════════════════════════╗
║         Bovada Earns Server Started                      ║
╠══════════════════════════════════════════════════════════╣
║  Local:     http://localhost:${PORT}                         ║
║  Database:  ${DB_FILE}
║  Collections: ${COLLECTIONS.join(', ')}
║  MarzPay:   Integrated (Collections)                     ║
║  Fee:       ${DEPOSIT_FEE_PERCENT}% | Min deposit: ${MIN_DEPOSIT.toLocaleString()} UGX              ║
║  API:       GET/PUT /api/db  |  /api/db/:collection      ║
║  Webhook:   /api/marz/webhook                            ║
╚══════════════════════════════════════════════════════════╝
  `);
});
