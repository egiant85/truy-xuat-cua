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

// ---------- mã GS1 ----------
// Kiểm mã GS1 do người dùng nhập: GTIN (sản phẩm) 8, 12, 13 hoặc 14 số; GLN (cơ sở) 13 số.
// Chữ số cuối là số kiểm tra. Trả về mã đã bỏ dấu cách, dấu gạch. Sai thì báo lỗi.
// App không tự tạo mã và không gợi ý số cuối: mã phải chép từ giấy do tổ chức GS1 cấp.
export const gs1SoCuoiDung = (code) => {
  const d = [...code].map(Number), cuoi = d.pop();
  const tong = d.reverse().reduce((a, x, i) => a + x * (i % 2 ? 1 : 3), 0);
  return (10 - (tong % 10)) % 10 === cuoi;
};
export function maGs1(v, loai) {
  const code = String(v ?? '').replace(/[\s.-]/g, '');
  if (!code) return '';
  const ten = loai === 'gln' ? 'Mã GS1 của cơ sở (GLN)' : 'Mã GS1 của sản phẩm (GTIN)';
  if (!/^\d+$/.test(code)) throw new UserError(`${ten} chỉ gồm chữ số.`);
  const dai = loai === 'gln' ? [13] : [8, 12, 13, 14];
  if (!dai.includes(code.length)) throw new UserError(`${ten} phải có ${dai.join(', ').replace(/, (\d+)$/, ' hoặc $1')} chữ số, mã vừa nhập có ${code.length}.`);
  if (/^0+$/.test(code) || !gs1SoCuoiDung(code)) throw new UserError(`${ten} sai số cuối (số kiểm tra). Xem lại mã trên giấy do tổ chức GS1 cấp, app không tự tạo mã.`);
  return code;
}

// Số căn cước công dân: 12 chữ số, ba số đầu là mã tỉnh (001 đến 096). App không lưu số này ở bất kỳ ô nào.
// Dãy bắt đầu bằng 000 không phải căn cước nên không chặn.
export const coSoCanCuoc = (v) => /(^|\D)0(?!00)(?:\d{11}|\d\d([ .-])\d{3}\2\d{3}\2\d{3}|\d{3}([ .-])\d{4}\3\d{4})(?!\d)/.test(String(v ?? ''));
export const LOI_CAN_CUOC = 'Không ghi số căn cước vào app. Chỉ dùng mã hộ, mã trại, mã cơ sở.';
