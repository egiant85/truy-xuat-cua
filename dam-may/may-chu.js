// Máy chủ đám mây (Cloudflare Workers): nguyên mã máy chủ của app (src/) và giao diện (public/), một dữ liệu chung.
// - Tệp tĩnh (giao diện, phông chữ, biểu tượng) trả ngay ở máy chủ gần người dùng.
// - Mọi việc còn lại chuyển về một "kho chung" duy nhất (Durable Object có SQLite), nên ai mở bằng điện thoại,
//   app hay máy tính đều thấy cùng một dữ liệu, ngay khi vừa lưu.
import { DurableObject } from 'cloudflare:workers';
import TEP from 'tep-tinh';
import { chay } from 'express';
import { config } from '../src/config.js';
import { TIEU_DE } from '../src/tieu-de.js';
import { openDb } from '../src/db.js';
import { ensureAdmin } from '../src/auth.js';
import { lapApp } from '../ban-thu-claude/may-chu/lap.js';
import { datKho } from './lop/kho.js';
import { dem } from './lop/sqlite.js';

const TOI_DA = 10 * 1024 * 1024; // tệp Excel lớn nhất app nhận
const co = (h) => { for (const [k, v] of Object.entries(TIEU_DE)) h.set(k, v); return h; };

function tepTinh(req, duong) {
  const t = Object.hasOwn(TEP, duong) ? TEP[duong] : null;
  if (!t) return null;
  const h = co(new Headers({ 'Content-Type': t.kieu, 'Cache-Control': t.giu, ETag: t.dau }));
  if (req.headers.get('if-none-match')?.includes(t.dau)) return new Response(null, { status: 304, headers: h });
  if (t.b64) { t.tho = Uint8Array.from(atob(t.b64), (c) => c.charCodeAt(0)); t.b64 = null; }
  return new Response(req.method === 'HEAD' ? null : t.tho ?? t.chu, { headers: h });
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    // Máy ảnh và vị trí chỉ chạy trên https; ai gõ http thì đưa sang https.
    if (u.protocol === 'http:' && !/^(localhost|127\.0\.0\.1|\[::1\]|.*\.test)$/.test(u.hostname)) { u.protocol = 'https:'; return Response.redirect(u.href, 301); }
    const doc = req.method === 'GET' || req.method === 'HEAD';
    if (doc) {
      const p = u.pathname.replace(/\/+$/, '') || '/';
      const t = tepTinh(req, p === '/app' || p.startsWith('/app/') ? '/app' : p);
      if (t) return t;
      if (p === '/') return new Response(null, { status: 302, headers: co(new Headers({ Location: '/app' })) });
      if (p === '/suc-khoe') return Response.json({ ok: true });
      if (p.startsWith('/static/')) return new Response('Không có tệp này.', { status: 404, headers: co(new Headers({ 'Content-Type': 'text/plain; charset=utf-8' })) });
    }
    if (Number(req.headers.get('content-length') || 0) > TOI_DA) return Response.json({ error: 'Tệp quá lớn.' }, { status: 413 });
    // Chưa đặt mật khẩu quản trị thì chưa mở kho: nếu mở, app tự tạo một mật khẩu ngẫu nhiên không ai biết.
    if (!env.ADMIN_PASSWORD) return Response.json({ error: 'Máy chủ chưa đặt mật khẩu quản trị (ADMIN_PASSWORD).' }, { status: 503 });
    const kho = env.KHO.get(env.KHO.idFromName('chung'), { locationHint: 'apac' });
    return kho.fetch(req);
  },
};

export class KhoChung extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    datKho(ctx.storage);
    openDb(':memory:');
    ensureAdmin();
    this.app = lapApp();
  }

  async fetch(req) {
    const u = new URL(req.url);
    // Chưa đặt địa chỉ trong BASE_URL: dùng chính địa chỉ người dùng đang mở để in vào mã QR.
    if (!this.env.BASE_URL) config.baseUrl = u.origin;
    if (this.env.DO_DEM && u.pathname === '/dem') return Response.json({ ...dem, dungLuong: this.ctx.storage.sql.databaseSize });
    const than = req.method === 'GET' || req.method === 'HEAD' ? null : new Uint8Array(await req.arrayBuffer());
    if (than && than.length > TOI_DA) return Response.json({ error: 'Tệp quá lớn.' }, { status: 413 });
    const ra = await chay(this.app, {
      method: req.method === 'HEAD' ? 'GET' : req.method, url: u.pathname + u.search, headers: Object.fromEntries(req.headers),
      body: than?.length ? than : null, ip: req.headers.get('cf-connecting-ip') || 'khong-ro',
    });
    return new Response(req.method === 'HEAD' ? null : ra.body, { status: ra.status, headers: co(new Headers(ra.headers)) });
  }
}
