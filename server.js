// Сервер обзвона кружков. Без внешних зависимостей: нужен только Node 22.5+ (встроенный SQLite).
//
// Запуск:            node server.js
// Пользователи:      node server.js user add <логин> <пароль> [Имя для отображения]
//                    node server.js user passwd <логин> <новый пароль>
//                    node server.js user del <логин>
//                    node server.js user list
// Переменные:        PORT (5178), HOST (127.0.0.1; в Docker 0.0.0.0), DATA_DIR (./data),
//                    DB_PATH (DATA_DIR/obzvon.db), SESSION_SECRET (если не задан, создаётся и хранится в базе),
//                    REQUIRE_AUTH=1 (не стартовать без пользователей), ADMIN_LOGIN / ADMIN_PASSWORD (создать первого пользователя),
//                    COOKIE_SECURE=1 (cookie только по https; иначе определяется по X-Forwarded-Proto)
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');

const PORT = Number(process.env.PORT) || 5178;
const HOST = process.env.HOST || '127.0.0.1';
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const DATA = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(ROOT, 'data');
const DB_PATH = process.env.DB_PATH || path.join(DATA, 'obzvon.db');
const REQUIRE_AUTH = process.env.REQUIRE_AUTH === '1';

// города: код -> [название, справочник, старый файл итогов (для переноса)]
const CITIES = {
  moscow: ['Москва', 'clubs.json', 'state.json'],
  spb: ['Санкт-Петербург', 'clubs-spb.json', 'state-spb.json'],
  nnov: ['Нижний Новгород', 'clubs-nnov.json', 'state-nnov.json'],
  ekb: ['Екатеринбург', 'clubs-ekb.json', 'state-ekb.json'],
  krasnodar: ['Краснодар', 'clubs-krasnodar.json', 'state-krasnodar.json'],
  rostov: ['Ростов-на-Дону', 'clubs-rostov.json', 'state-rostov.json'],
  saratov: ['Саратов', 'clubs-saratov.json', 'state-saratov.json'],
  kazan: ['Казань', 'clubs-kazan.json', 'state-kazan.json'],
  novosibirsk: ['Новосибирск', 'clubs-novosibirsk.json', 'state-novosibirsk.json'],
  voronezh: ['Воронеж', 'clubs-voronezh.json', 'state-voronezh.json'],
  ufa: ['Уфа', 'clubs-ufa.json', 'state-ufa.json'],
};
const clubsFile = c => path.join(DATA, CITIES[c][1]);

// ---------- база ----------
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new DatabaseSync(DB_PATH);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;
  CREATE TABLE IF NOT EXISTS users (login TEXT PRIMARY KEY, name TEXT NOT NULL, hash TEXT NOT NULL, created INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS calls (city TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, updated INTEGER NOT NULL, PRIMARY KEY (city, id));
  CREATE INDEX IF NOT EXISTS calls_updated ON calls (city, updated);
  CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL);
`);
try { db.exec('ALTER TABLE users ADD COLUMN settings TEXT'); } catch { /* колонка уже есть */ }
const q = {
  getUser: db.prepare('SELECT * FROM users WHERE login = ?'),
  allUsers: db.prepare('SELECT login, name, created FROM users ORDER BY created'),
  countUsers: db.prepare('SELECT COUNT(*) AS n FROM users'),
  putUser: db.prepare('INSERT INTO users (login, name, hash, created) VALUES (?, ?, ?, ?) ON CONFLICT(login) DO UPDATE SET name = excluded.name, hash = excluded.hash'),
  setHash: db.prepare('UPDATE users SET hash = ? WHERE login = ?'),
  delUser: db.prepare('DELETE FROM users WHERE login = ?'),
  setSettings: db.prepare('UPDATE users SET settings = ? WHERE login = ?'),
  getCall: db.prepare('SELECT data FROM calls WHERE city = ? AND id = ?'),
  putCall: db.prepare('INSERT INTO calls (city, id, data, updated) VALUES (?, ?, ?, ?) ON CONFLICT(city, id) DO UPDATE SET data = excluded.data, updated = excluded.updated'),
  callsSince: db.prepare('SELECT id, data, updated FROM calls WHERE city = ? AND updated > ?'),
  countCalls: db.prepare('SELECT COUNT(*) AS n FROM calls'),
  getMeta: db.prepare('SELECT v FROM meta WHERE k = ?'),
  setMeta: db.prepare('INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)'),
};

// перенос старых JSON-файлов с итогами в базу (один раз, файлы остаются как копия)
if (q.countCalls.get().n === 0) {
  let moved = 0;
  for (const c of Object.keys(CITIES)) {
    const f = path.join(DATA, CITIES[c][2]);
    if (!fs.existsSync(f)) continue;
    try {
      const st = JSON.parse(fs.readFileSync(f, 'utf8'));
      db.exec('BEGIN');
      for (const [id, d] of Object.entries(st)) { q.putCall.run(c, id, JSON.stringify(d), d.at || Date.now()); moved++; }
      db.exec('COMMIT');
    } catch (e) { try { db.exec('ROLLBACK'); } catch (_) {} console.error('Не удалось перенести', f, e.message); }
  }
  if (moved) console.log(`Перенесено из старых файлов: ${moved} записей`);
}

// ---------- пользователи и сессии ----------
const hashPw = pw => { const salt = crypto.randomBytes(16); return salt.toString('hex') + ':' + crypto.scryptSync(pw, salt, 32).toString('hex'); };
const checkPw = (pw, stored) => {
  const [s, h] = String(stored).split(':');
  if (!s || !h) return false;
  const a = crypto.scryptSync(pw, Buffer.from(s, 'hex'), 32), b = Buffer.from(h, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};
let SECRET = process.env.SESSION_SECRET || (q.getMeta.get('secret') || {}).v;
if (!SECRET) { SECRET = crypto.randomBytes(32).toString('hex'); q.setMeta.run('secret', SECRET); }
const SESSION_MS = 30 * 864e5;
const sign = s => crypto.createHmac('sha256', SECRET).update(s).digest('base64url');
const makeToken = login => { const body = login + '.' + (Date.now() + SESSION_MS); return Buffer.from(body).toString('base64url') + '.' + sign(body); };
function readToken(tok) {
  const [b, sig] = String(tok || '').split('.');
  if (!b || !sig) return null;
  const body = Buffer.from(b, 'base64url').toString();
  const want = sign(body);
  if (sig.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
  const i = body.lastIndexOf('.');
  if (Number(body.slice(i + 1)) < Date.now()) return null;
  return body.slice(0, i);
}
const cookies = req => Object.fromEntries((req.headers.cookie || '').split(';').map(s => s.trim().split('=')).filter(a => a[0]).map(a => [a[0], decodeURIComponent(a.slice(1).join('='))]));

// ---------- командная строка ----------
const [cmd, sub, ...args] = process.argv.slice(2);
if (cmd === 'user') {
  if (sub === 'add' && args.length >= 2) {
    q.putUser.run(args[0], args[2] || args[0], hashPw(args[1]), Date.now());
    console.log('Пользователь сохранён:', args[0]);
  } else if (sub === 'passwd' && args.length === 2) {
    console.log(q.getUser.get(args[0]) ? (q.setHash.run(hashPw(args[1]), args[0]), 'Пароль изменён') : 'Нет такого пользователя');
  } else if (sub === 'del' && args.length === 1) {
    q.delUser.run(args[0]); console.log('Удалён:', args[0]);
  } else if (sub === 'list') {
    for (const u of q.allUsers.all()) console.log(u.login + '\t' + u.name);
  } else console.log('Использование: node server.js user add|passwd|del|list ...');
  process.exit(0);
}
if (process.env.ADMIN_LOGIN && process.env.ADMIN_PASSWORD && !q.getUser.get(process.env.ADMIN_LOGIN)) {
  q.putUser.run(process.env.ADMIN_LOGIN, process.env.ADMIN_NAME || process.env.ADMIN_LOGIN, hashPw(process.env.ADMIN_PASSWORD), Date.now());
  console.log('Создан пользователь', process.env.ADMIN_LOGIN);
}
if (!fs.existsSync(clubsFile('moscow'))) { console.error('Нет data/clubs.json. Выполните: python3 tools/make_data.py'); process.exit(1); }
if (REQUIRE_AUTH && q.countUsers.get().n === 0) {
  console.error('Нет ни одного пользователя. Задайте ADMIN_LOGIN и ADMIN_PASSWORD или выполните: node server.js user add <логин> <пароль>');
  process.exit(1);
}
const authOn = () => REQUIRE_AUTH || q.countUsers.get().n > 0;

// ---------- вспомогательное ----------
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.png': 'image/png',
};
const SEC = { 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer' };
function send(req, res, code, body, type, extra) {
  const headers = Object.assign({ 'Content-Type': type, 'Cache-Control': 'no-store' }, SEC, extra || {});
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(body);
  if (buf.length > 1024 && /gzip/.test(req.headers['accept-encoding'] || '')) {
    headers['Content-Encoding'] = 'gzip';
    return zlib.gzip(buf, (e, z) => { res.writeHead(code, headers); res.end(e ? buf : z); });
  }
  res.writeHead(code, headers); res.end(buf);
}
const json = (req, res, code, obj, extra) => send(req, res, code, JSON.stringify(obj), TYPES['.json'], extra);
function readBody(req, limit = 1 << 20) {
  return new Promise((resolve, reject) => {
    let n = 0; const chunks = [];
    req.on('data', c => { n += c.length; if (n > limit) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
const cityOf = url => { const c = url.searchParams.get('city') || 'moscow'; if (!CITIES[c]) throw new Error('unknown city'); return c; };
const isHttps = req => process.env.COOKIE_SECURE === '1' || req.headers['x-forwarded-proto'] === 'https';
const ipOf = req => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();

// кэш справочников: готовый gzip, пересобирается при изменении файла
const clubsCache = {};
function clubsGz(c) {
  const f = clubsFile(c), mt = fs.statSync(f).mtimeMs;
  if (!clubsCache[c] || clubsCache[c].mt !== mt) clubsCache[c] = { mt, gz: zlib.gzipSync(fs.readFileSync(f), { level: 6 }) };
  return clubsCache[c];
}

// допустимые поля итога и слияние истории звонков при одновременной работе
const FIELDS = ['st', 'by', 'at', 'tries', 'cb', 'contact', 'mail', 'note', 'calls', 'ov'];
// правки карточки: только известные поля, строки ограничены по длине
const OV_STR = ['n', 'adr', 'hrs', 'site', 'vk', 'tg', 'wa'], OV_LIST = ['ph', 'em'];
function cleanOv(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const o = {};
  for (const k of OV_STR) if (typeof v[k] === 'string') o[k] = v[k].slice(0, 300);
  for (const k of OV_LIST) if (Array.isArray(v[k])) o[k] = v[k].filter(x => typeof x === 'string').map(x => x.slice(0, 200)).slice(0, 20);
  return Object.keys(o).length ? o : undefined;
}
function sanitize(p, prev, user) {
  const o = {};
  for (const k of FIELDS) if (k in p) o[k] = p[k];
  if ('ov' in o) { const c = cleanOv(o.ov); if (c) o.ov = c; else delete o.ov; }
  const seen = new Set(), merged = [];
  const incoming = Array.isArray(o.calls) ? o.calls : [];
  for (const r of [...((prev && prev.calls) || []), ...incoming]) {
    if (!r || typeof r.t !== 'number') continue;
    const key = r.t + '|' + r.st;
    if (seen.has(key)) continue;
    seen.add(key); merged.push(r);
  }
  merged.sort((a, b) => a.t - b.t);
  o.calls = merged.slice(-50);
  if (user) { // имя оператора ставит сервер, а не браузер
    o.by = user.name;
    const known = new Set(((prev && prev.calls) || []).map(r => r.t + '|' + r.st));
    for (const r of o.calls) if (!known.has(r.t + '|' + r.st)) r.by = user.name;
  }
  return o;
}

const attempts = new Map(); // ip -> [время неудачных входов]
let lastStamp = 0;
const stamp = () => (lastStamp = Math.max(Date.now(), lastStamp + 1)); // строго возрастает, чтобы опрос по since ничего не пропустил

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const p = decodeURIComponent(url.pathname);

    if (p === '/api/health') return json(req, res, 200, { ok: true });

    if (p.startsWith('/api/')) {
      // --- вход ---
      if (p === '/api/login' && req.method === 'POST') {
        const ip = ipOf(req), now = Date.now();
        const recent = (attempts.get(ip) || []).filter(t => now - t < 10 * 60e3);
        if (recent.length >= 10) return json(req, res, 429, { error: 'Слишком много попыток. Подождите несколько минут.' });
        const b = JSON.parse(await readBody(req, 4096));
        const u = q.getUser.get(String(b.login || '').trim());
        if (!u || !checkPw(String(b.password || ''), u.hash)) {
          attempts.set(ip, [...recent, now]);
          return json(req, res, 401, { error: 'Неверный логин или пароль' });
        }
        attempts.delete(ip);
        const cookie = `sid=${encodeURIComponent(makeToken(u.login))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MS / 1000}${isHttps(req) ? '; Secure' : ''}`;
        return json(req, res, 200, { login: u.login, name: u.name }, { 'Set-Cookie': cookie });
      }
      if (p === '/api/logout' && req.method === 'POST') {
        return json(req, res, 200, { ok: true }, { 'Set-Cookie': 'sid=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0' });
      }

      let user = null;
      if (authOn()) {
        const login = readToken(cookies(req).sid);
        user = login ? q.getUser.get(login) : null;
        if (!user) return json(req, res, 401, { error: 'auth' });
      }
      // защита от запросов с чужих сайтов: изменяющие запросы только со своего адреса
      if (req.method !== 'GET' && req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) {
        return json(req, res, 403, { error: 'origin' });
      }

      if (p === '/api/me') {
        let settings = {};
        try { settings = user && user.settings ? JSON.parse(user.settings) : {}; } catch { /* битые настройки игнорируем */ }
        return json(req, res, 200, { login: user ? user.login : '', name: user ? user.name : '', auth: authOn(), settings });
      }
      if (p === '/api/settings' && req.method === 'PUT') {
        if (!user) return json(req, res, 200, { ok: true });
        const b = JSON.parse(await readBody(req, 16384));
        if (!b || typeof b !== 'object' || Array.isArray(b)) return json(req, res, 400, { error: 'bad' });
        q.setSettings.run(JSON.stringify(b), user.login);
        return json(req, res, 200, { ok: true });
      }
      if (p === '/api/cities') {
        return json(req, res, 200, Object.keys(CITIES).filter(c => fs.existsSync(clubsFile(c))).map(c => ({ code: c, name: CITIES[c][0] })));
      }
      if (p === '/api/clubs' && req.method === 'GET') {
        const c = clubsGz(cityOf(url));
        const h = Object.assign({ 'Content-Type': TYPES['.json'], 'Cache-Control': 'private, no-cache' }, SEC);
        if (/gzip/.test(req.headers['accept-encoding'] || '')) { h['Content-Encoding'] = 'gzip'; res.writeHead(200, h); return res.end(c.gz); }
        res.writeHead(200, h); return res.end(zlib.gunzipSync(c.gz));
      }
      if (p === '/api/state' && req.method === 'GET') {
        const since = Number(url.searchParams.get('since')) || 0;
        const items = {}; let max = since;
        for (const r of q.callsSince.all(cityOf(url), since)) { items[r.id] = JSON.parse(r.data); if (r.updated > max) max = r.updated; }
        return json(req, res, 200, { now: max, items });
      }
      const m = /^\/api\/state\/([\w:.@+-]{1,200})$/.exec(p);
      if (m && req.method === 'PUT') {
        const body = JSON.parse(await readBody(req));
        if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('bad body');
        const city = cityOf(url);
        const prevRow = q.getCall.get(city, m[1]);
        const data = sanitize(body, prevRow ? JSON.parse(prevRow.data) : null, user);
        q.putCall.run(city, m[1], JSON.stringify(data), stamp());
        return json(req, res, 200, { ok: true, data });
      }
      return json(req, res, 404, { error: 'not found' });
    }

    // статика (оболочка приложения; данные только через /api после входа)
    const f = p === '/' ? '/index.html' : p;
    const file = path.normalize(path.join(PUBLIC, f));
    if (!file.startsWith(PUBLIC + path.sep) && file !== PUBLIC) return send(req, res, 403, 'Forbidden', 'text/plain');
    fs.readFile(file, (err, buf) => {
      if (err) return send(req, res, 404, 'Not found', 'text/plain; charset=utf-8');
      const hashed = /\/assets\/.+-[\w-]{6,}\.\w+$/.test(file);
      send(req, res, 200, buf, TYPES[path.extname(file)] || 'application/octet-stream',
        hashed ? { 'Cache-Control': 'public, max-age=31536000, immutable' } : undefined);
    });
  } catch (e) {
    send(req, res, 400, JSON.stringify({ error: String(e.message || e) }), TYPES['.json']);
  }
});
server.listen(PORT, HOST, () => {
  console.log(`Обзвон кружков: http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
  console.log(`База: ${DB_PATH}; вход ${authOn() ? 'по логину и паролю' : 'не требуется (пользователей нет)'}`);
});
function shutdown() { try { db.close(); } catch (_) {} process.exit(0); }
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
