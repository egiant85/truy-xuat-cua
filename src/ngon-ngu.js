// Ba thứ tiếng của trang người mua. Tiếng Việt là bản gốc; Anh, Trung là bản dịch chưa có người duyệt.
import en from './dich-en.js';
import zh from './dich-zh.js';
import { fmtNum } from './util.js';

export const TIENG = { vi: { html: 'vi', nut: 'VI · Tiếng Việt' }, en: { html: 'en', nut: 'EN · English' }, zh: { html: 'zh-CN', nut: 'CN · Tiếng Trung' } };
const KHO = { en, zh };
export const chonTieng = (v) => (TIENG[String(v || '').toLowerCase()] ? String(v).toLowerCase() : 'vi');

// Bộ chữ của một thứ tiếng: t(chữ tiếng Việt, { n, ma, ten }), ngay(ngày giờ), so(số), giaTri(ô dữ liệu).
export function bo(lang) {
  const kho = KHO[lang] || null;
  const t = (s, thay) => {
    let x = (kho && kho[s]) ?? s;
    if (thay) for (const [k, v] of Object.entries(thay)) x = x.replaceAll(`{${k}}`, v);
    return x;
  };
  const so = (n, d = 1) => (kho ? Number(n).toLocaleString('en-US', { maximumFractionDigits: d }) : fmtNum(n, d));
  const ngay = (iso, chiNgay) => {
    const m = String(iso || '').match(/^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d))?/);
    if (!m) return String(iso || '');
    const gio = chiNgay || !m[4] ? '' : `${m[4]}:${m[5]}`;
    return kho ? `${m[1]}-${m[2]}-${m[3]}${gio ? ' ' + gio : ''}` : `${gio ? gio + ' ' : ''}${m[3]}/${m[2]}/${m[1]}`;
  };
  // Giá trị của ô: ngày, số lẻ theo cách viết từng thứ tiếng; lựa chọn có sẵn thì dịch; chữ người ghi tự gõ giữ nguyên.
  const giaTri = (v) => {
    const s = String(v);
    if (/^\d{4}-\d\d-\d\d$/.test(s)) return ngay(s);
    if (/^\d+\.\d+$/.test(s)) return so(Number(s), 2);
    return t(s);
  };
  return { lang, t, so, ngay, giaTri, dich: !!kho };
}
