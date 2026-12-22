import crypto from 'node:crypto';

// Lỗi do người dùng nhập sai: trả về câu báo tiếng Việt, không phải lỗi máy chủ.
export class UserError extends Error {
  // extra: thông tin kèm cho màn hình (ví dụ cần người ghi xác nhận chênh khối lượng).
  constructor(msg, status = 400, extra = null) { super(msg); this.status = status; this.extra = extra; }
}

// Giờ Việt Nam cố định +07:00 (không có giờ mùa hè).
export function nowIso(d = new Date()) {
  const t = new Date(d.getTime() + 7 * 3600e3).toISOString();
  return t.slice(0, 19) + '+07:00';
}
export const todayYmd = () => nowIso().slice(0, 10);
export const ymd6 = (isoDate) => isoDate.slice(2, 4) + isoDate.slice(5, 7) + isoDate.slice(8, 10);

// Bảng chữ không có 0, O, 1, I, L để đọc mã bằng mắt không nhầm.
const ALPHA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export function randCode(n) {
  const b = crypto.randomBytes(n);
  let s = '';
  for (let i = 0; i < n; i++) s += ALPHA[b[i] % ALPHA.length];
  return s;
}
export const rid = (p = '') => p + Date.now().toString(36) + crypto.randomBytes(5).toString('hex');
export const token = (n = 24) => crypto.randomBytes(n).toString('base64url');

// Số kiểu Việt Nam: "9,9" hoặc "1.234,5" hoặc "1234.5".
export function num(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  let s = String(v).trim().replace(/\s/g, '');
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(',', '.');
  const x = parseFloat(s);
  return Number.isFinite(x) ? x : null;
}
export const round = (x, d = 2) => (x == null ? null : Math.round(x * 10 ** d) / 10 ** d);

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function fmtNum(n, d = 1) {
  if (n == null || n === '') return '';
  return Number(n).toLocaleString('vi-VN', { maximumFractionDigits: d });
}
export function showT(iso, dateOnly) {
  if (!iso) return '';
  const m = String(iso).match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/);
  if (!m) return String(iso);
  return (dateOnly ? '' : `${m[4]}:${m[5]} `) + `${m[3]}/${m[2]}/${m[1]}`;
}
export function parseJson(s, d) {
  if (s == null || s === '') return d;
  try { return JSON.parse(s); } catch { return d; }
}
// Khoảng cách mét giữa hai tọa độ.
export function distM(a, b) {
  const R = 6371000, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
// Chuỗi giờ ISO hợp lệ có múi giờ; chuẩn về +07:00.
export function normIso(v) {
  if (!v) return null;
  const s = String(v);
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(s)) return null;
  const t = Date.parse(/([+-]\d\d:\d\d|Z)$/.test(s) ? s : s + '+07:00');
  if (!Number.isFinite(t)) return null;
  return nowIso(new Date(t));
}
export function hashPw(pw) {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(String(pw), salt, 32);
  return `s1$${salt.toString('base64')}$${key.toString('base64')}`;
}
export function checkPw(pw, stored) {
  if (!stored || !stored.startsWith('s1$')) return false;
  const [, s, k] = stored.split('$');
  const key = crypto.scryptSync(String(pw), Buffer.from(s, 'base64'), 32);
  const want = Buffer.from(k, 'base64');
  return want.length === key.length && crypto.timingSafeEqual(key, want);
}

// "Tân Thành" → "xã Tân Thành"; "Xã Tân Thành", "phường 5" giữ nguyên.
export function xaLabel(x) {
  const v = String(x || '').trim();
  if (!v) return '';
  return /^(xã|phường|thị trấn|đặc khu)\s/i.test(v) ? v : 'xã ' + v;
}
