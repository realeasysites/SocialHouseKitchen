// Social House Kitchen — Saco, Maine
// Built by Real Easy Sites (getrealeasysites.com)
const express = require('express');
const Database = require('better-sqlite3');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const views = require('./views/pages');

const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'changeme';
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.createHash('sha256').update('shk:' + ADMIN_PASSWORD).digest('hex');
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'shk.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

// ---------- database ----------
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.exec(`
  CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE, note TEXT DEFAULT '', sort INTEGER DEFAULT 0);
  CREATE TABLE IF NOT EXISTS menu_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT, category TEXT NOT NULL, name TEXT NOT NULL,
    description TEXT DEFAULT '', price TEXT DEFAULT '', tags TEXT DEFAULT '',
    soldout INTEGER DEFAULT 0, sort INTEGER DEFAULT 0);
  CREATE TABLE IF NOT EXISTS requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT DEFAULT (datetime('now')),
    name TEXT, phone TEXT, email TEXT, kind TEXT, date TEXT, headcount TEXT,
    message TEXT, status TEXT DEFAULT 'new');
`);

// seed once from data/*.json
if (!db.prepare('SELECT COUNT(*) c FROM settings').get().c) {
  const site = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/site.json'), 'utf8'));
  const ins = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(site)) ins.run(k, JSON.stringify(v));
}
if (!db.prepare('SELECT COUNT(*) c FROM menu_items').get().c) {
  const menu = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/menu.json'), 'utf8'));
  const insC = db.prepare('INSERT OR REPLACE INTO categories (name, note, sort) VALUES (?, ?, ?)');
  const insI = db.prepare('INSERT INTO menu_items (category, name, description, price, tags, sort) VALUES (?, ?, ?, ?, ?, ?)');
  db.transaction(() => {
    menu.forEach((c, ci) => {
      insC.run(c.name, c.note || '', ci);
      c.items.forEach(([n, d, p, t], ii) => insI.run(c.name, n, d || '', p || '', t || '', ii));
    });
  })();
}

const getSettings = () => {
  const out = {};
  for (const r of db.prepare('SELECT key, value FROM settings').all()) {
    try { out[r.key] = JSON.parse(r.value); } catch { out[r.key] = r.value; }
  }
  // "closed today" switch expires on its own after the day it was set (Saco time)
  if (out.closedToday && out.closedToday.on && out.closedToday.date !== todayME()) out.closedToday.on = false;
  return out;
};
const setSetting = (k, v) => db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(k, JSON.stringify(v));
const getMenu = () => {
  const cats = db.prepare('SELECT * FROM categories ORDER BY sort, id').all();
  const items = db.prepare('SELECT * FROM menu_items ORDER BY sort, id').all();
  const named = cats.map(c => ({ ...c, items: items.filter(i => i.category === c.name) }));
  const orphan = [...new Set(items.map(i => i.category))].filter(n => !cats.find(c => c.name === n))
    .map(n => ({ name: n, note: '', items: items.filter(i => i.category === n) }));
  return named.concat(orphan).filter(c => c.items.length);
};
function todayME() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

// ---------- asset versions (cache busting) ----------
const ver = {};
for (const f of ['css/site.css', 'js/site.js', 'css/admin.css', 'js/admin.js']) {
  try { ver[f] = crypto.createHash('md5').update(fs.readFileSync(path.join(__dirname, 'public', f))).digest('hex').slice(0, 8); }
  catch { ver[f] = Date.now().toString(36); }
}
views.setVersions(ver);

// ---------- optional email alert on new requests ----------
let mailer = null;
if (process.env.SMTP_HOST && process.env.NOTIFY_EMAIL) {
  try {
    const nodemailer = require('nodemailer');
    mailer = nodemailer.createTransport({
      host: process.env.SMTP_HOST, port: +(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_PORT === '465',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    });
  } catch (e) { console.warn('Mailer disabled:', e.message); }
}

// ---------- app ----------
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(express.json({ limit: '200kb' }));
app.use(express.static(path.join(__dirname, 'public'), {
  setHeaders(res, p) {
    if (/\.(webp|png|jpg|svg|woff2?)$/.test(p)) res.setHeader('Cache-Control', 'public, max-age=604800');
    else res.setHeader('Cache-Control', 'no-cache');
  }
}));
app.use((req, res, next) => { res.setHeader('Cache-Control', 'no-cache'); next(); });

// signed-cookie sessions (password only, no username)
const sign = v => v + '.' + crypto.createHmac('sha256', SESSION_SECRET).update(v).digest('hex');
const cookies = req => Object.fromEntries((req.headers.cookie || '').split(';').map(c => c.trim().split('=').map(decodeURIComponent)).filter(p => p[0]));
const isAuthed = req => {
  const t = cookies(req).shk_admin; if (!t) return false;
  const i = t.lastIndexOf('.'); const v = t.slice(0, i);
  if (sign(v) !== t) return false;
  return Date.now() - +v < 1000 * 60 * 60 * 24 * 14;
};
const requireAdmin = (req, res, next) => isAuthed(req) ? next() : (req.path.startsWith('/api') ? res.status(401).json({ error: 'login' }) : res.redirect('/admin'));
const base = req => `${req.protocol}://${req.get('host')}`;

// ---------- public pages ----------
app.get('/', (req, res) => res.send(views.home(getSettings(), getMenu(), base(req))));
app.get('/menu', (req, res) => res.send(views.menu(getSettings(), getMenu(), base(req))));
app.get('/about', (req, res) => res.send(views.about(getSettings(), base(req))));
app.get('/contact', (req, res) => res.send(views.contact(getSettings(), base(req), { sent: req.query.sent === '1' })));
app.get('/order', (req, res) => res.redirect(302, getSettings().orderUrl));
app.get('/gift-cards', (req, res) => res.redirect(302, getSettings().giftCardUrl));
app.get('/robots.txt', (req, res) => res.type('text').send(`User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: ${base(req)}/sitemap.xml\n`));
app.get('/sitemap.xml', (req, res) => {
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/menu', '/about', '/contact'].map(p => `<url><loc>${base(req)}${p}</loc></url>`).join('')}</urlset>`);
});
app.get('/llms.txt', (req, res) => res.type('text').send(views.llms(getSettings(), getMenu(), base(req))));

// request form → dashboard
const rate = new Map();
app.post('/contact', (req, res) => {
  const b = req.body || {};
  if (b.website) return res.redirect('/contact?sent=1#form'); // honeypot
  const ip = req.ip || req.socket.remoteAddress;
  const now = Date.now(); const hits = (rate.get(ip) || []).filter(t => now - t < 3600e3);
  if (hits.length >= 8) return res.status(429).send('Too many requests. Please call us at (207) 494-7426.');
  rate.set(ip, [...hits, now]);
  const clip = (s, n = 200) => String(s || '').trim().slice(0, n);
  const row = {
    name: clip(b.name, 120), phone: clip(b.phone, 40), email: clip(b.email, 160),
    kind: clip(b.kind, 60), date: clip(b.date, 40), headcount: clip(b.headcount, 40), message: clip(b.message, 2000)
  };
  if (!row.name || (!row.phone && !row.email)) {
    return res.status(400).send(views.contact(getSettings(), base(req), { error: 'Add your name and a phone number or email so we can get back to you.', values: row }));
  }
  db.prepare(`INSERT INTO requests (name, phone, email, kind, date, headcount, message)
              VALUES (@name, @phone, @email, @kind, @date, @headcount, @message)`).run(row);
  if (mailer) {
    mailer.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER, to: process.env.NOTIFY_EMAIL,
      subject: `New Social House Kitchen request: ${row.kind || 'message'} from ${row.name}`,
      text: Object.entries(row).map(([k, v]) => `${k}: ${v}`).join('\n')
    }).catch(e => console.warn('notify failed', e.message));
  }
  res.redirect('/contact?sent=1#form');
});

// ---------- admin ----------
app.get('/admin', (req, res) => res.send(isAuthed(req) ? views.admin() : views.login()));
app.post('/admin/login', (req, res) => {
  const pw = String((req.body || {}).password || '');
  const ok = pw.length === ADMIN_PASSWORD.length && crypto.timingSafeEqual(Buffer.from(pw), Buffer.from(ADMIN_PASSWORD));
  if (!ok) return res.status(401).send(views.login('That password didn’t work.'));
  res.setHeader('Set-Cookie', `shk_admin=${encodeURIComponent(sign(String(Date.now())))}; HttpOnly; Path=/; SameSite=Lax; Max-Age=1209600${req.secure ? '; Secure' : ''}`);
  res.redirect('/admin');
});
app.post('/admin/logout', (req, res) => { res.setHeader('Set-Cookie', 'shk_admin=; Path=/; Max-Age=0'); res.redirect('/admin'); });

app.get('/api/admin/data', requireAdmin, (req, res) => res.json({
  settings: getSettings(), menu: getMenu(), today: todayME(),
  requests: db.prepare('SELECT * FROM requests ORDER BY id DESC').all()
}));
app.post('/api/admin/requests/:id/status', requireAdmin, (req, res) => {
  const s = ['new', 'contacted', 'done'].includes(req.body.status) ? req.body.status : 'new';
  db.prepare('UPDATE requests SET status = ? WHERE id = ?').run(s, +req.params.id); res.json({ ok: true });
});
app.delete('/api/admin/requests/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM requests WHERE id = ?').run(+req.params.id); res.json({ ok: true });
});

const str = (v, n) => String(v ?? '').slice(0, n);
app.post('/api/admin/settings', requireAdmin, (req, res) => {
  const b = req.body || {};
  for (const k of ['announcement', 'phone', 'email', 'orderUrl', 'giftCardUrl', 'facebookUrl', 'instagram']) if (k in b) setSetting(k, str(b[k], 400));
  if ('announcementOn' in b) setSetting('announcementOn', !!b.announcementOn);
  if (b.closedToday && typeof b.closedToday === 'object') {
    setSetting('closedToday', { on: !!b.closedToday.on, message: str(b.closedToday.message, 200), date: todayME() });
  }
  if (b.hours && typeof b.hours === 'object') {
    const cur = getSettings().hours;
    for (const d of Object.keys(cur)) {
      if (!(d in b.hours)) continue;
      const h = b.hours[d]; cur[d] = Array.isArray(h) && h[0] && h[1] ? [str(h[0], 12), str(h[1], 12)] : [];
    }
    setSetting('hours', cur);
  }
  res.json({ ok: true, settings: getSettings() });
});
app.post('/api/admin/menu', requireAdmin, (req, res) => {
  const b = req.body || {}; const cat = str(b.category || 'Specials', 60);
  const r = db.prepare('INSERT INTO menu_items (category, name, description, price, tags, sort) VALUES (?, ?, ?, ?, ?, ?)')
    .run(cat, str(b.name || 'New item', 120), str(b.description, 400), str(b.price, 60), str(b.tags, 120), 999);
  db.prepare('INSERT OR IGNORE INTO categories (name, note, sort) VALUES (?, ?, ?)').run(cat, '', 998);
  res.json({ ok: true, id: r.lastInsertRowid });
});
app.put('/api/admin/menu/:id', requireAdmin, (req, res) => {
  const b = req.body || {};
  db.prepare('UPDATE menu_items SET name = ?, description = ?, price = ?, tags = ?, soldout = ? WHERE id = ?')
    .run(str(b.name, 120), str(b.description, 400), str(b.price, 60), str(b.tags, 120), b.soldout ? 1 : 0, +req.params.id);
  res.json({ ok: true });
});
app.delete('/api/admin/menu/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM menu_items WHERE id = ?').run(+req.params.id); res.json({ ok: true });
});

app.use((req, res) => res.status(404).send(views.notFound(getSettings(), base(req))));

app.listen(PORT, () => console.log(`Social House Kitchen site on :${PORT}`));
