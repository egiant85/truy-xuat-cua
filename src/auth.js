// Đăng nhập: công ty dùng tên + mật khẩu; người ở các khâu dùng đường dẫn riêng (không mật khẩu).
import { one, run, insert, update, audit } from './db.js';
import { config } from './config.js';
import { nowIso, token, hashPw, checkPw, rid } from './util.js';
import { STAGE } from './stages.js';

const COOKIE = 'txc';
const DAY = 864e5;

export function ensureAdmin() {
  const has = one("SELECT id FROM users WHERE kind='admin' AND active=1");
  if (has) return null;
  const pw = config.adminPassword || token(9);
  insert('users', { id: rid('u'), kind: 'admin', name: 'Quản trị', login: config.adminLogin, pw: hashPw(pw), active: 1, created_at: nowIso() });
  return { login: config.adminLogin, password: config.adminPassword ? '(đặt trong ADMIN_PASSWORD)' : pw };
}

function parseCookies(req) {
  const out = {};
  for (const p of String(req.headers.cookie || '').split(';')) {
    const i = p.indexOf('=');
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  }
  return out;
}

// Công ty và cơ sở đứng tên mã vào bằng tên đăng nhập, mật khẩu. Người khác dùng đường dẫn riêng.
export const coMatKhau = (kind) => kind === 'admin' || kind === 'coso';

export function startSession(req, res, user) {
  const days = coMatKhau(user.kind) ? 30 : 180;
  const id = token(32);
  const exp = new Date(Date.now() + days * DAY);
  insert('sessions', { id, user_id: user.id, created_at: nowIso(), expires_at: exp.toISOString() });
  const secure = req.secure || config.baseUrl.startsWith('https://');
  res.setHeader('Set-Cookie', `${COOKIE}=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${days * 86400}${secure ? '; Secure' : ''}`);
  run('UPDATE users SET last_seen=? WHERE id=?', nowIso(), user.id);
}
export function endSession(req, res) {
  const sid = parseCookies(req)[COOKIE];
  if (sid) run('DELETE FROM sessions WHERE id=?', sid);
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

// Gắn req.user nếu có phiên hợp lệ.
export function loadUser(req, _res, next) {
  const sid = parseCookies(req)[COOKIE];
  req.user = null;
  if (sid) {
    const s = one('SELECT * FROM sessions WHERE id=?', sid);
    if (s && Date.parse(s.expires_at) > Date.now()) {
      const u = one('SELECT * FROM users WHERE id=? AND active=1', s.user_id);
      if (u) req.user = publicUser(u);
    }
  }
  next();
}

export function publicUser(u) {
  return {
    id: u.id, kind: u.kind, name: u.name, role: u.role, placeId: u.place_id,
    maHo: u.ma_ho, xa: u.xa, households: u.households ? JSON.parse(u.households) : [],
    needsApproval: !coMatKhau(u.kind) && !!u.needs_approval,
  };
}

// Mặc định cần công ty duyệt: hộ nuôi, người ghi giúp, và khâu được đánh dấu needsApproval (hộ, lái).
export const defaultNeedsApproval = (kind, role) => (kind === 'farmer' || kind === 'helper' ? 1 : kind === 'worker' && STAGE[role]?.needsApproval ? 1 : 0);

// Chặn gửi biểu mẫu từ trang khác: mọi lệnh ghi phải có tiêu đề X-TXC do app tự gắn.
export function csrf(req, res, next) {
  if (req.method === 'GET' || req.method === 'HEAD') return next();
  if (req.get('x-txc') !== '1') return res.status(403).json({ error: 'Yêu cầu không hợp lệ.' });
  next();
}

export const needLogin = (req, res, next) => (req.user ? next() : res.status(401).json({ error: 'Cần đăng nhập. Mở lại đường dẫn riêng công ty gửi.' }));
// Cơ sở đứng tên mã (đơn vị đứng tên mã số xuất khẩu): xem được mọi lô, không ghi, không sửa gì.
// Chặn theo danh sách cho phép: đường nào không có ở đây thì bị từ chối, kể cả đường thêm sau này.
const COSO_XEM = [/^\/lookup\/[^/]+$/, /^\/lots$/, /^\/lots\/[^/]+$/, /^\/dashboard$/, /^\/kiem-soat$/, /^\/export\/[^/]+\.(json|csv)$/, /^\/export\/[^/]+\/8-nhom\.(json|csv)$/];
export const chanCoSo = (req, res, next) => {
  if (req.user?.kind !== 'coso' || (req.method === 'GET' && COSO_XEM.some((re) => re.test(req.path)))) return next();
  res.status(403).json({ error: 'Tài khoản cơ sở đứng tên mã chỉ xem lô hàng, không ghi, không sửa và không xem người dùng, tiền hàng, cài đặt.' });
};
export const needXem = (req, res, next) => (req.user?.kind === 'admin' || req.user?.kind === 'coso' ? next() : res.status(403).json({ error: 'Chỉ công ty và cơ sở đứng tên mã được xem phần này.' }));
export const needAdmin = (req, res, next) => (req.user?.kind === 'admin' ? next() : res.status(403).json({ error: 'Chỉ công ty được làm việc này.' }));

// Hạn chế đoán mật khẩu: 10 lần sai trong 15 phút mỗi địa chỉ.
const fails = new Map();
export function login(req, res) {
  const ip = req.ip || 'x';
  const f = fails.get(ip) || { n: 0, t: Date.now() };
  if (Date.now() - f.t > 15 * 60e3) { f.n = 0; f.t = Date.now(); }
  if (f.n >= 10) return res.status(429).json({ error: 'Sai quá nhiều lần. Thử lại sau 15 phút.' });
  const { login: name, password } = req.body || {};
  const u = one("SELECT * FROM users WHERE login=? AND kind IN ('admin','coso') AND active=1", String(name || '').trim());
  if (!u || !checkPw(password, u.pw)) {
    f.n++; fails.set(ip, f);
    return res.status(401).json({ error: 'Sai tên đăng nhập hoặc mật khẩu.' });
  }
  fails.delete(ip);
  startSession(req, res, u);
  audit(u.id, 'dang-nhap', u.id);
  res.json({ ok: true, user: publicUser(u) });
}

// Mở đường dẫn riêng: /k/<mã> (người ở khâu) hoặc /h/<mã> (hộ nuôi, người ghi giúp).
export function linkLogin(req, res) {
  const t = String(req.params.token || '');
  const u = t.length >= 16 ? one("SELECT * FROM users WHERE token=? AND active=1 AND kind NOT IN ('admin','coso')", t) : null;
  if (!u) {
    res.status(404).type('html').send(`<!DOCTYPE html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Đường dẫn không dùng được</title><body style="font:18px/1.5 system-ui;padding:24px;max-width:520px;margin:auto"><h1 style="font-size:24px">Đường dẫn này không dùng được</h1><p>Đường dẫn có thể đã được công ty đổi hoặc khóa. Liên hệ công ty để xin đường dẫn mới qua Zalo.</p></body></html>`);
    return;
  }
  startSession(req, res, u);
  const next = String(req.query.next || '');
  res.redirect(next.startsWith('/app') ? next : '/app');
}

export function makeLinkToken(userId) {
  const t = token(18);
  update('users', userId, { token: t });
  return t;
}
export const linkUrl = (u) => (u.token ? `${config.baseUrl}/${u.kind === 'worker' ? 'k' : 'h'}/${u.token}` : '');
