// Hộ nuôi đồng ý hay không đồng ý cho hiện mã hộ trên trang người mua.
// Chưa trả lời thì giữ như trước (hiện mã hộ). Trả lời "không" thì trang người mua và gói dữ liệu ẩn mã hộ.
import { all, one, run } from './db.js';
import { nowIso } from './util.js';

export const MA_AN = 'Hộ không công khai mã';
export const hoAn = () => new Set(all('SELECT ma_ho FROM ho_cong_khai WHERE dong_y=0').map((r) => r.ma_ho));
export const dongY = (maHo) => { const r = one('SELECT dong_y, at FROM ho_cong_khai WHERE ma_ho=?', maHo); return r ? { maHo, dongY: !!r.dong_y, at: r.at } : { maHo, dongY: null, at: null }; };
export function ghiDongY(maHo, yes, userId) {
  run('INSERT INTO ho_cong_khai (ma_ho, dong_y, by_user, at) VALUES (?,?,?,?) ON CONFLICT(ma_ho) DO UPDATE SET dong_y=excluded.dong_y, by_user=excluded.by_user, at=excluded.at', maHo, yes ? 1 : 0, userId, nowIso());
  return dongY(maHo);
}

// Thay mã hộ không công khai trong mọi chuỗi chữ của một đối tượng (ô ghi tay có thể chứa mã hộ).
export function cheMaHo(v, ds) {
  if (!ds.length) return v;
  const re = new RegExp(`(^|[^\\p{L}\\p{N}-])(?:hộ\\s+)?(?:${ds.map((m) => m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}\\p{N}-])`, 'giu');
  const di = (x) => (typeof x === 'string' ? x.replace(re, `$1${MA_AN.toLowerCase()}`) : Array.isArray(x) ? x.map(di) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, di(y)])) : x);
  return di(v);
}
