// Cảnh báo cho công ty: giấy tờ hết hạn hoặc còn dưới 30 ngày; thu hoạch trước ngày ngưng thuốc.
import { all, one, eventRow, placeRow, lotRow } from './db.js';
import { STAGES } from './stages.js';
import { nowIso, todayYmd, parseJson } from './util.js';

export const SO_NGAY_BAO = 30;
const dmy = (d) => String(d || '').slice(0, 10).split('-').reverse().join('/');
const laNgay = (d) => /^\d{4}-\d\d-\d\d$/.test(String(d || ''));
export const soNgay = (tu, den) => Math.round((Date.parse(den + 'T00:00:00Z') - Date.parse(tu + 'T00:00:00Z')) / 864e5);

// Các ô "có hạn đến" ở mọi khâu: việc nào, ô ngày nào, ô tên giấy nào.
const O_HAN = STAGES.flatMap((s) => s.evs.flatMap((e) => e.f.filter((f) => f.han).map((f) => ({ role: s.id, type: e.name, han: f.k, giay: f.han, nhan: e.f.find((x) => x.k === f.han).label.replace(/ \(.*\)$/, '') }))));

// Giấy ghi ở một lần ghi khâu: [{ ten, hetHan }]
export function giayCuaLanGhi(e) {
  return O_HAN.filter((o) => o.role === e.role && o.type === e.type && laNgay(e.data?.[o.han])).map((o) => ({ ten: e.data[o.giay] ? (o.giay === 'soChungThu' ? `Chứng thư số ${e.data[o.giay]}` : e.data[o.giay]) : o.nhan, hetHan: e.data[o.han], o }));
}

// Danh sách giấy đã hết hạn hoặc còn dưới 30 ngày, hết hạn sớm nhất lên trước.
// Cùng một nơi, cùng một loại giấy thì lấy hạn mới nhất (giấy đã cấp lại thì không báo giấy cũ nữa).
export function giaySapHet(homNay = todayYmd()) {
  const moi = new Map();
  const them = (khoa, g) => { const cu = moi.get(khoa); if (!cu || g.hetHan > cu.hetHan) moi.set(khoa, g); };
  for (const p of all('SELECT * FROM places WHERE certs IS NOT NULL').map(placeRow)) {
    for (const c of p.certs || []) if (laNgay(c.hetHan)) them(`${p.id}|${c.ten.toLowerCase().replace(/[\d\s]+/g, ' ').trim()}`, { ten: c.ten, so: c.so || '', noi: p.name, hetHan: c.hetHan, placeId: p.id });
  }
  const loai = [...new Set(O_HAN.map((o) => o.type))];
  const tu = nowIso(new Date(Date.now() - 400 * 864e5));
  for (const r of all(`SELECT e.*, l.code AS lot_code, l.status AS lot_status FROM events e LEFT JOIN lots l ON l.id=e.lot_id WHERE e.void=0 AND e.at>=? AND e.type IN (${loai.map(() => '?').join(',')}) ORDER BY e.at`, tu, ...loai)) {
    const e = eventRow(r);
    for (const g of giayCuaLanGhi(e)) {
      // Chứng thư gắn với một lô: lô đã đi xong hoặc đã hủy thì không cần báo nữa.
      const theoLo = g.o.giay === 'soChungThu';
      if (theoLo && r.lot_status !== 'dang-theo-doi') continue;
      const noi = theoLo ? `Lô ${r.lot_code}` : e.role === 'giong' ? `Trại giống ${e.data.maTrai}` : e.role === 'ho' ? `Hộ ${e.data.maHo || e.maHo}` : (e.place || e.by || 'Vựa');
      const loaiGiay = theoLo ? e.data[g.o.giay] || '' : String(e.data[g.o.giay] || '').toLowerCase().replace(/[^\p{L}]+/gu, ' ').trim();
      them(`${e.role}|${noi}|${g.o.han}|${loaiGiay}`, { ten: g.ten, so: '', noi, hetHan: g.hetHan, lotId: e.lotId || null, lot: r.lot_code || '' });
    }
  }
  return [...moi.values()].map((g) => ({ ...g, con: soNgay(homNay, g.hetHan) })).filter((g) => g.con < SO_NGAY_BAO)
    .map((g) => ({ ...g, het: g.con < 0, t: g.con < 0 ? `${g.noi}: ${g.ten} đã hết hạn ngày ${dmy(g.hetHan)}` : g.con === 0 ? `${g.noi}: ${g.ten} hết hạn hôm nay` : `${g.noi}: ${g.ten} còn ${g.con} ngày là hết hạn (${dmy(g.hetHan)})` }))
    .sort((a, b) => a.hetHan.localeCompare(b.hetHan) || a.noi.localeCompare(b.noi));
}

// Lô thu hoạch của hộ rơi vào lúc thuốc, chế phẩm chưa tới ngày ngưng.
// Thuốc dùng sau ngày thu hoạch là của vụ sau, không tính.
export function thuTruocNgung(l) {
  if (!l?.maHo || l.kind !== 'ho' || l.status === 'huy') return [];
  const e = one("SELECT at, data FROM events WHERE lot_id=? AND void=0 AND type IN ('Thu hoạch','Mua tại ao') ORDER BY rowid LIMIT 1", l.id);
  const ngay = String(e?.at || l.createdAt).slice(0, 10), aoThu = parseJson(e?.data, {}).ao || '';
  const out = [];
  for (const r of all("SELECT * FROM events WHERE lot_id IS NULL AND ma_ho=? AND role='ho' AND type='Dùng thuốc, chế phẩm' AND void=0 ORDER BY at", l.maHo)) {
    const d = parseJson(r.data, {});
    if (!laNgay(d.ngayNgung) || d.ngayNgung <= ngay) continue;
    if ((laNgay(d.ngayDung) ? d.ngayDung : String(r.at).slice(0, 10)) > ngay) continue;
    const ao = d.ao || '';
    out.push({ lot: l.code, lotId: l.id, maHo: l.maHo, ngayThu: ngay, ngayNgung: d.ngayNgung, tenSP: d.tenSP || 'thuốc, chế phẩm',
      t: `Hộ ${l.maHo} thu hoạch ngày ${dmy(ngay)}${aoThu ? ` (${aoThu})` : ''}, trước ngày ngưng ${d.tenSP || 'thuốc, chế phẩm'} là ${dmy(d.ngayNgung)}${ao ? ` (${ao})` : ''}.` });
  }
  return out;
}
// Mọi lô của hộ thu hoạch trong 120 ngày gần đây, cho trang Tổng quan.
export function dsThuTruocNgung() {
  const tu = nowIso(new Date(Date.now() - 120 * 864e5));
  return all("SELECT l.* FROM lots l WHERE l.kind='ho' AND l.status!='huy' AND l.created_at>=? AND EXISTS (SELECT 1 FROM events e WHERE e.ma_ho=l.ma_ho AND e.lot_id IS NULL AND e.type='Dùng thuốc, chế phẩm' AND e.void=0) ORDER BY l.created_at DESC LIMIT 1000", tu).map(lotRow).flatMap(thuTruocNgung);
}
