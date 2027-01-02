// Truy vết lô: cây cha con, hành trình, đối chiếu, trang công khai, tệp nạp cổng.
import { all, one, lotRow, eventRow, placeRow, getSettings, KHUC } from './db.js';
import { STAGES, STAGE, stageName, fieldLabel, isPublicField, isPrivateField, BIZSTEP, evDef, KIEM_SOAT, SUA_KG, laChuyenKg } from './stages.js';
import { fmtNum, num, nowIso, parseJson, round } from './util.js';
import { hoAn, cheMaHo } from './cong-khai.js';
import { thuTruocNgung, giayCuaLanGhi } from './canh-bao.js';

// Khối lượng hiện tại của một lô do src/service.js tính (tệp đó nạp tệp này, nên hàm được đưa vào lúc nạp).
let kgHienTai = (l) => num(l?.kg);
export const datKgHienTai = (fn) => { kgHienTai = fn; };

export function ancestors(id) {
  return all(`WITH RECURSIVE a(id) AS (
      SELECT parent FROM lot_links WHERE child = ?
      UNION SELECT l.parent FROM lot_links l JOIN a ON l.child = a.id)
    SELECT id FROM a`, id).map((r) => r.id);
}
export function descendants(id) {
  return all(`WITH RECURSIVE d(id) AS (
      SELECT child FROM lot_links WHERE parent = ?
      UNION SELECT l.child FROM lot_links l JOIN d ON l.parent = d.id)
    SELECT id FROM d`, id).map((r) => r.id);
}
// Tên nơi hiện trên trang công khai. Ao nuôi chỉ hiện "Ao hộ <mã hộ>" (tên ao có thể
// chứa tên chủ hộ). Tên nơi gõ tay không hiện công khai, chỉ công ty xem được.
function pubPlace(e) {
  const p = e.placeId ? placeRow(one('SELECT * FROM places WHERE id=?', e.placeId)) : null;
  if (p) return p.kind === 'ao' ? (p.maHo ? `Ao hộ ${p.maHo}` : 'Ao nuôi') : p.name;
  if (e.role === 'ho' && e.maHo) return `Ao hộ ${e.maHo}`;
  return null;
}
export const parentsOf = (id) => all('SELECT parent FROM lot_links WHERE child=?', id).map((r) => r.parent);
export const childrenOf = (id) => all('SELECT child FROM lot_links WHERE parent=?', id).map((r) => r.child);

export function lotsByIds(ids) {
  if (!ids.length) return {};
  const out = {};
  // Chia nhỏ để không vượt giới hạn tham số của SQLite.
  for (let i = 0; i < ids.length; i += KHUC) {
    const part = ids.slice(i, i + KHUC);
    for (const r of all(`SELECT * FROM lots WHERE id IN (${part.map(() => '?').join(',')})`, ...part)) out[r.id] = lotRow(r);
  }
  return out;
}
export function eventsOf(ids, { includeVoid = false } = {}) {
  if (!ids.length) return [];
  const out = [];
  for (let i = 0; i < ids.length; i += KHUC) {
    const part = ids.slice(i, i + KHUC);
    out.push(...all(`SELECT rowid AS seq_, * FROM events WHERE lot_id IN (${part.map(() => '?').join(',')})${includeVoid ? '' : ' AND void=0'}`, ...part).map((r) => ({ ...eventRow(r), seq: r.seq_ })));
  }
  // Cùng giờ thì theo thứ tự lưu, để kết quả luôn ổn định.
  return out.sort((a, b) => String(a.at).localeCompare(String(b.at)) || a.seq - b.seq);
}
// Các lần ghi của chuỗi hàng dẫn tới một lô: lô đó, các lô nguồn và (nếu cần) các lô con.
// Lô nguồn chỉ góp một phần kg thì phần còn lại của nó còn đi đường khác: việc ghi cho lô nguồn
// sau lúc lấy kg là việc của phần còn lại, không thuộc hành trình của lô đang xem.
export function eventsChuoi(lotId, { anc = ancestors(lotId), desc = [], includeVoid = false } = {}) {
  const evs = eventsOf([...anc, lotId, ...desc], { includeVoid });
  if (!anc.length) return evs;
  const trong = new Set([...anc, lotId]), moc = new Map();
  for (let i = 0; i < anc.length; i += KHUC) {
    const part = anc.slice(i, i + KHUC);
    for (const k of all(`SELECT k.parent, k.child, k.lay, l.ev_seq, l.created_at FROM lot_links k JOIN lots l ON l.id=k.child WHERE k.parent IN (${part.map(() => '?').join(',')})`, ...part)) {
      if (!trong.has(k.child)) continue;
      const cu = moc.get(k.parent);
      if (!k.lay) moc.set(k.parent, null);
      else if (cu !== null && (!cu || k.ev_seq > cu.seq)) moc.set(k.parent, { seq: k.ev_seq, at: k.created_at });
    }
  }
  return evs.filter((e) => { const m = moc.get(e.lotId); return !m || e.seq <= m.seq || (!laChuyenKg(e) && String(e.at) < String(m.at)); });
}

// Phần của từng lô nguồn nằm trong lô đang xem. Lần ghép có ghi kg thì tính theo đúng số kg đã lấy;
// dữ liệu cũ chưa ghi kg, và phần chia ra thùng, tính theo tỉ lệ khối lượng.
// Trả về { phan(id): tỉ lệ 0..1, kg(id): số kg của lô nguồn đó trong lô đang xem (null nếu không biết), uoc: có bước tính theo tỉ lệ }.
export function phanGop(target, ids, lots, kgHienTai) {
  const set = new Set([...ids, target]);
  const kids = new Map();
  for (let i = 0; i < ids.length; i += KHUC) {
    const part = ids.slice(i, i + KHUC);
    for (const r of all(`SELECT parent, child, kg, lay FROM lot_links WHERE parent IN (${part.map(() => '?').join(',')})`, ...part)) (kids.get(r.parent) || kids.set(r.parent, []).get(r.parent)).push(r);
  }
  const kidLots = lotsByIds([...new Set([...kids.values()].flat().map((k) => k.child))].filter((i) => !lots[i]));
  const lo = (i) => lots[i] || kidLots[i];
  const song = (k) => lo(k.child) && lo(k.child).status !== 'huy';
  const kgCua = (k) => k.kg ?? (num(lo(k.child)?.kg) || 0);
  const nho = new Map([[target, { f: 1, kg: null }]]);
  let uoc = false;
  const tinh = (id, sau = 0) => {
    if (nho.has(id)) return nho.get(id);
    if (sau > 30) return { f: 0, kg: 0 };
    const cs = (kids.get(id) || []).filter(song);
    // Lô nguồn còn kg chưa ghép: phần còn lại đó cũng nằm trong tổng.
    const con = lo(id)?.status === 'dang-theo-doi' && cs.some((k) => k.lay) ? num(kgHienTai(lo(id))) || 0 : 0;
    const tong = cs.reduce((a, k) => a + kgCua(k), 0) + con;
    let f = 0, kg = 0, ro = true;
    for (const k of cs) if (set.has(k.child)) {
      const t = tinh(k.child, sau + 1);
      f += (tong > 0 ? kgCua(k) / tong : 1 / cs.length) * t.f;
      if (k.kg == null) ro = false; else kg += k.kg * t.f;
      if (t.f < 0.999 || (cs.length > 1 && !k.lay)) uoc = true;
    }
    const r = { f, kg: ro && cs.length ? kg : null };
    nho.set(id, r);
    return r;
  };
  return { phan: (id) => tinh(id).f, kg: (id) => tinh(id).kg, get uoc() { return uoc; } };
}
export function lotByCode(code) {
  return lotRow(one('SELECT * FROM lots WHERE code=?', code));
}
// Một mã có thể là mã lô/thùng hoặc mã tem (tem trống in sẵn, sau mới gán).
export function resolveCode(code) {
  code = String(code || '').trim().toUpperCase();
  if (!code) return { kind: 'none', code };
  const tag = one('SELECT * FROM tags WHERE code=?', code);
  let lot = lotByCode(code);
  if (!lot && tag?.lot_id) lot = lotRow(one('SELECT * FROM lots WHERE id=?', tag.lot_id));
  if (lot) return { kind: 'lot', code, lot, tag };
  if (tag) return { kind: 'blank-tag', code, tag };
  return { kind: 'none', code };
}

export function stageInfo(lotId) {
  // Việc công ty kiểm soát, sửa khối lượng là việc nội bộ, không tính là hàng đã tới khâu xuất khẩu.
  const evs = eventsChuoi(lotId).filter((e) => e.type !== KIEM_SOAT && e.type !== SUA_KG && !laChuyenKg(e));
  const done = [...new Set(evs.map((e) => e.role))];
  const last = evs[evs.length - 1] || null;
  return { done, cur: last ? last.role : null, last: last ? { at: last.at, dateOnly: last.dateOnly, type: last.type, role: last.role } : null };
}

// Lấy giá trị đầu tiên có trong danh sách lô theo thứ tự.
function pickFrom(ids, lots, f) {
  for (const i of ids) if (lots[i] && lots[i][f]) return lots[i][f];
  return '';
}

// Nhật ký ao (thả giống, cho ăn, dùng thuốc) của các hộ trong lô, trong 12 tháng trước thu hoạch.
// Tính theo ngày: ghi trong ngày thu hoạch thì vẫn của lô này. Hộ ghi bù sau đó mà ngày thả, ngày dùng
// không muộn hơn ngày thu hoạch thì cũng của lô này; không có ngày riêng thì là của vụ sau.
const ngayViec = (e) => [e.data?.ngayTha, e.data?.ngayDung].find((d) => /^\d{4}-\d\d-\d\d$/.test(String(d || ''))) || String(e.at).slice(0, 10);
export function diaryFor(hoLots) {
  const out = [];
  for (const l of hoLots) {
    if (!l.maHo) continue;
    const to = one("SELECT at FROM events WHERE lot_id=? AND void=0 AND type IN ('Thu hoạch','Mua tại ao') ORDER BY rowid LIMIT 1", l.id)?.at || l.createdAt || nowIso(); // ngày thu hoạch hộ khai, không phải lúc bấm lưu
    const from = nowIso(new Date(Date.parse(to) - 365 * 864e5));
    const ngay = to.slice(0, 10);
    const evs = all(`SELECT * FROM events WHERE lot_id IS NULL AND ma_ho=? AND void=0 AND at>=? AND (at<=? OR instr(data,'"ngayTha"')>0 OR instr(data,'"ngayDung"')>0) ORDER BY at`, l.maHo, from, `${ngay}T99`).map(eventRow).filter((e) => ngayViec(e) <= ngay);
    for (const e of evs) if (!out.find((x) => x.id === e.id)) out.push(e);
  }
  return out;
}

// Lô cua giống mà các hộ trong chuỗi đã ghi thả (quét mã lô giống ở việc Thả giống).
// Hộ có ghi tên ao ở cả hai lần ghi thì ưu tiên lần thả đúng ao đó.
const tenAo = (v) => String(v || '').toLowerCase().replace(/\s+/g, ' ').trim();
export function giongCua(hoLots) {
  const out = [];
  for (const l of hoLots) {
    if (!l.maHo) continue;
    let tha = diaryFor([l]).filter((e) => e.type === 'Thả giống' && e.data?.maLoGiong);
    const ao = tenAo(parseJson(one("SELECT data FROM events WHERE lot_id=? AND type='Thu hoạch' AND void=0 LIMIT 1", l.id)?.data, {}).ao);
    const dung = ao ? tha.filter((e) => tenAo(e.data.ao) === ao) : [];
    if (dung.length) tha = dung;
    for (const e of tha) {
      const g = lotByCode(e.data.maLoGiong);
      if (g && g.kind === 'giong' && g.status !== 'huy') out.push({ lot: g, tha: e, maHo: l.maHo, lotHo: l.code });
    }
  }
  return out;
}

// Đối chiếu: danh sách điểm cần kiểm tra của một lô.
export function warningsOf(lotId, ctx) {
  const S = ctx?.settings || getSettings();
  const anc = ctx?.anc || ancestors(lotId);
  const ids = [...anc, lotId];
  const lots = ctx?.lots || lotsByIds(ids);
  const l = lots[lotId];
  const out = [];
  if (!l) return out;
  for (const c of l.checks || []) out.push({ lot: l.code, b: 'Ghi chú kiểm tra', t: c });
  if (l.docs?.length) {
    const kg = l.docs.filter((d) => num(d.kg) != null), ks = [...new Set(kg.map((d) => num(d.kg)))];
    if (ks.length > 1) out.push({ lot: l.code, b: 'Khối lượng tịnh lệch giữa các chứng từ', t: kg.map((d) => `${d.ten}: ${fmtNum(num(d.kg))} kg`).join('; ') + `. Chênh nhiều nhất ${fmtNum(Math.max(...ks) - Math.min(...ks))} kg.` });
    const hs = l.docs.filter((d) => d.hs), hv = [...new Set(hs.map((d) => String(d.hs).replace(/\D/g, '')))];
    if (hv.length > 1) out.push({ lot: l.code, b: 'Mã HS không thống nhất', t: hs.map((d) => `${d.ten}: ${d.hs}`).join('; ') + '.' });
  }
  const evs = ctx?.evs || eventsChuoi(lotId, { anc });
  const tol = (num(S.kgTolerancePct) ?? 0.5) / 100;
  const tolKg = (kg) => Math.max(kg * tol, 0.1);
  // Lần ghi nhiều thùng cùng lúc mang tổng kg cả chuyến, không so với kg từng thùng.
  // Lần chia thùng do app ghi chỉ mô tả việc đóng thùng, kiểm riêng ở dưới.
  const withKg = evs.filter((e) => num(e.data?.kg) != null && e.via !== 'nhieu-thung' && e.via !== 'tao-thung' && e.type !== KIEM_SOAT && !evDef(e.role, e.type)?.part);
  const lastKg = {};
  for (const b of withKg) {
    const ka = lastKg[b.lotId]?.kg ?? num(lots[b.lotId]?.kg), a = lastKg[b.lotId]?.e;
    const kb = num(b.data.kg), loi = num(b.data.kgLoi) || 0;
    lastKg[b.lotId] = { kg: kb, e: b };
    if (b.type === SUA_KG || laChuyenKg(b)) continue; // công ty tự đính chính, đã có lý do; lấy kg ghép lô không phải hao hụt
    if (!ka || Math.abs(ka - kb) <= tolKg(ka)) continue;
    // Giảm đúng bằng số kg loại ra đã ghi: đã rõ, không cần kiểm.
    if (kb < ka && Math.abs(ka - kb - loi) <= tolKg(ka)) continue;
    // Sơ chế, chế biến: kg vào khớp với lô (hoặc không ghi kg vào) thì phần hụt là hao của công đoạn, không cần kiểm.
    if (kb < ka && evDef(b.role, b.type)?.f.some((f) => f.k === 'kgVao')) {
      const vao = num(b.data.kgVao);
      if (vao == null || Math.abs(ka - vao) <= tolKg(ka)) continue;
    }
    const from = a ? `${fmtNum(ka)} kg ở ${stageName(a.role)} (${a.type})` : `${fmtNum(ka)} kg lúc tạo lô`;
    out.push({ lot: lots[b.lotId]?.code, b: kb > ka ? 'Khối lượng tăng giữa hai lần ghi' : 'Khối lượng đổi giữa hai lần ghi', t: `${from} → ${fmtNum(kb)} kg ở ${stageName(b.role)} (${b.type}), ${kb > ka ? '+' : ''}${fmtNum(kb - ka)} kg${loi ? `, có ghi loại ra ${fmtNum(loi)} kg` : ''}. ${b.data.lyDoLech ? `Lý do người ghi nêu: ${b.data.lyDoLech}.` : 'Chưa ghi lý do.'}` });
  }
  // Kg kê khai trên tờ khai khác kg nhập thực tế.
  for (const e of evs) {
    const kk = num(e.data?.kgKeKhai), kg = num(e.data?.kg);
    // Tờ khai có thể ghi cả phần hàng bị loại ra khi nhận: khớp với kg đạt hoặc với kg đạt cộng kg loại ra đều coi là khớp.
    const loi = num(e.data?.kgLoi) || 0;
    if (kk != null && kg != null && Math.abs(kk - kg) > tolKg(kg) && Math.abs(kk - kg - loi) > tolKg(kg)) out.push({ lot: lots[e.lotId]?.code, b: 'Kg kê khai khác kg nhập', t: `${e.type}: nhập ${fmtNum(kg)} kg${loi ? `, loại ra ${fmtNum(loi)} kg` : ''}, tờ khai ghi ${fmtNum(kk)} kg${e.data.toKhai ? ` (tờ khai ${e.data.toKhai})` : ''}.` });
  }
  // Tách lô, chia thùng: các phần cộng lại so với khối lượng của lô lúc chia.
  for (const i of ids) {
    const p = lots[i];
    if (!p || p.status !== 'da-tach') continue;
    const kl = Object.values(lotsByIds(all('SELECT child FROM lot_links WHERE parent=? AND lay=0', i).map((r) => r.child))).filter((k) => k.status !== 'huy');
    if (!kl.length) continue;
    const sum = kl.reduce((s, k) => s + (num(k.kg) || 0), 0);
    const base = lastKg[i]?.kg ?? num(p.kg);
    if (base && Math.abs(sum - base) > Math.max(tolKg(base), base * 0.01)) out.push({ lot: p.code, b: sum > base ? 'Các thùng, phần tách cộng lại nhiều hơn lô' : 'Lô chưa chia hết vào thùng, phần tách', t: `Lô ${fmtNum(base)} kg, ${kl.length} ${kl.some((k) => k.kind === 'thung') ? 'thùng' : 'phần'} cộng lại ${fmtNum(sum)} kg, ${sum > base ? 'thừa' : 'còn'} ${fmtNum(Math.abs(base - sum))} kg.` });
  }
  // An toàn: thu hoạch trước ngày ngưng thuốc; giấy tờ đã hết hạn lúc ghi.
  for (const i of ids) if (lots[i]?.kind === 'ho') for (const w of thuTruocNgung(lots[i])) out.push({ lot: w.lot, b: 'Thu hoạch trước ngày ngưng thuốc', t: w.t, nang: true });
  for (const e of evs) for (const g of giayCuaLanGhi(e)) if (g.hetHan < String(e.at).slice(0, 10)) out.push({ lot: lots[e.lotId]?.code, b: 'Giấy đã hết hạn lúc ghi', t: `${stageName(e.role)} (${e.type}): ${g.ten} hết hạn ngày ${g.hetHan.split('-').reverse().join('/')}.`, nang: true });
  const noLoc = evs.filter((e) => e.lat == null && !e.placeCode && !laChuyenKg(e)).length;
  if (noLoc) out.push({ b: 'Chưa có vị trí', t: `${noLoc} lần ghi chưa có tọa độ hay mã địa điểm. Khâu đó quét lại tem tại chỗ, hoặc công ty gán điểm đăng ký.` });
  const noCode = evs.filter((e) => e.lat != null && !e.placeCode).length;
  if (noCode) out.push({ b: 'Chưa có mã địa điểm', t: `${noCode} lần ghi có tọa độ nhưng không gần điểm đăng ký nào. Thêm điểm (ao, vựa, kho) ở mục Người dùng và điểm để có mã truy vết địa điểm.` });
  const pend = evs.filter((e) => !e.confirmed).length;
  if (pend) out.push({ b: 'Chờ công ty xác nhận', t: `${pend} lần ghi của hộ hoặc lái đang chờ xác nhận, chưa hiện trên trang công khai.` });
  // Phiếu ngày được phép lập trước giờ thực hiện, nên không tính.
  const fut = evs.filter((e) => e.via !== 'phieu' && e.savedAt && Date.parse(e.at) - Date.parse(e.savedAt) > 10 * 60e3).length;
  if (fut) out.push({ b: 'Giờ ghi sau giờ lưu', t: `${fut} lần ghi có giờ muộn hơn lúc máy chủ nhận. Kiểm tra giờ trên điện thoại người ghi.` });
  // Một bước trước: lô gốc phải biết nhận từ đâu.
  const roots = ids.filter((i) => !parentsOf(i).length && lots[i]);
  const noSrc = roots.filter((i) => {
    const x = lots[i];
    if (x.maHo || x.source || x.kind === 'giong') return false;
    return !evs.some((e) => e.lotId === i && (e.data?.tuHo || e.data?.nhanTu || e.data?.maHo));
  });
  if (noSrc.length) out.push({ b: 'Chưa rõ nhận từ đâu', t: `Lô gốc ${noSrc.map((i) => lots[i].code).join(', ')} chưa ghi nguồn nhận (mã hộ, người giao). Nguyên tắc một bước trước cần thông tin này.` });
  return out;
}

const MOT_HO = ['loai', 'size', 'hinhThuc', 'vungNuoi', 'tieuChuan', 'hanCN'];
// Khung trang công khai: chỉ dữ liệu được phép hiện.
export function publicView(code) {
  const r = resolveCode(code);
  const S = getSettings();
  if (r.kind !== 'lot') return { found: false, blank: r.kind === 'blank-tag', code: r.code, settings: S };
  const l = r.lot;
  const anc = ancestors(l.id), desc = descendants(l.id);
  const all3 = [...anc, l.id, ...desc];
  const lots = lotsByIds(all3);
  const evs = eventsChuoi(l.id, { anc, desc }).filter((e) => e.confirmed && !e.void && e.type !== KIEM_SOAT && e.type !== SUA_KG && !laChuyenKg(e));
  const upLots = [...anc, l.id].map((i) => lots[i]).filter(Boolean);
  const hos = upLots.filter((x) => (x.kind === 'ho' || x.maHo) && x.confirmed);
  const xas = [...new Set(hos.map((x) => x.xa).filter(Boolean))];
  const gomSoHo = upLots.reduce((a, x) => a + (num(x.soHo) || 0), 0);
  const soHo = new Set(hos.map((x) => x.maHo)).size || gomSoHo;
  const xuat = l.kind === 'xuat' ? l : desc.map((i) => lots[i]).find((x) => x && x.kind === 'xuat') || null;
  const owner = pickFrom([l.id, ...anc, ...desc], lots, 'owner') || S.company;
  const buyer = pickFrom([l.id, ...desc], lots, 'buyer');
  const packer = pickFrom([l.id, ...anc], lots, 'packer') || (evs.find((e) => e.role === 'goi' && e.data?.coSo)?.data.coSo) || '';
  const docs = [...upLots.flatMap((z) => z.docs || []), ...(xuat && xuat.id !== l.id ? xuat.docs || [] : [])].map((d) => ({ ten: d.ten }));
  const last = evs[evs.length - 1];
  // Lô giống của các hộ trong lô: đưa việc xuất giống của trại lên đầu hành trình.
  const giong = giongCua(hos).filter((g) => g.tha.confirmed);
  const idGiong = [...new Set(giong.map((g) => g.lot.id))].filter((i) => i !== l.id);
  const evHien = idGiong.length ? [...eventsOf(idGiong).filter((e) => e.confirmed), ...evs] : evs;
  // Số kg của từng hộ trong lô này: theo đúng số kg đã lấy khi ghép; phần chia ra thùng tính theo tỉ lệ.
  const gop = phanGop(l.id, anc, lots, kgHienTai);
  const kgHo = (z) => { if (z.id === l.id) return z.kg; const k = gop.kg(z.id); return round(k ?? (num(z.kg) || 0) * gop.phan(z.id), 2); };
  const an = hoAn(), anO = [...new Set(hos.map((z) => z.maHo).filter((m) => an.has(m)))];
  const hoCK = () => hos.map((z) => (an.has(z.maHo) ? { an: true, maHo: null, xa: z.xa, kg: kgHo(z) } : { maHo: z.maHo, xa: z.xa, kg: kgHo(z) }));
  const noi = (e) => { const p = pubPlace(e); return p && anO.some((m) => p === `Ao hộ ${m}`) ? 'Ao nuôi' : p; };
  const groups = [];
  const off = new Set(S.stagesOff || []);
  for (const st of STAGES) {
    if (off.has(st.id) && !evHien.some((e) => e.role === st.id)) continue;
    const es = evHien.filter((e) => e.role === st.id);
    if (!es.length) continue;
    const places = [...new Set(es.map(noi).filter(Boolean))].slice(0, 4);
    const types = [...new Set(es.map((e) => e.type))];
    // Mỗi nhãn một dòng; nhiều lần ghi cùng nhãn (ví dụ kg lúc nhận và lúc giao) thì ghép các giá trị khác nhau.
    const byLabel = new Map();
    if (es.length === 1 || st.id !== 'lai') {
      for (const e of es) for (const [k, v] of Object.entries(e.data || {})) {
        if (!isPublicField(e.role, k) || v === '' || v == null) continue;
        // Hộ, lái hiện ở danh sách hộ bên dưới. Chỉ một hộ thì nêu thêm cách nuôi, tiêu chuẩn; nhiều hộ thì không gộp chung vì mỗi hộ mỗi khác.
        if (st.id === 'lai' || (st.id === 'ho' && (es.length > 1 || hos.length > 1 || !MOT_HO.includes(k) || v === 'Chưa có' || (k === 'vungNuoi' && anO.length)))) continue;
        const label = fieldLabel(e.role, k), val = String(v);
        if (!byLabel.has(label)) byLabel.set(label, []);
        if (!byLabel.get(label).includes(val)) byLabel.get(label).push(val);
      }
    }
    const info = [...byLabel].map(([label, vals]) => ({ label, values: vals.slice(0, 4) }));
    const g = { id: st.id, name: st.name, types, from: es[0].at, to: es[es.length - 1].at, dateOnly: es[0].dateOnly, places, info: info.slice(0, 24), mapLink: es[0].lat != null ? { lat: es[0].lat, lng: es[0].lng } : null };
    if (st.id === 'ho' || st.id === 'lai') {
      g.households = hoCK();
      g.uoc = gop.uoc;
    }
    if (st.id === 'gom' && gomSoHo) g.soHo = gomSoHo;
    groups.push(g);
  }
  // Hộ có lô riêng nhưng không có sự kiện hộ/lái (ví dụ nhập từ phiếu ngày qua lái) đã được gộp ở trên.
  if (hos.length && !groups.some((g) => g.households)) {
    groups.unshift({ id: 'lai', name: 'Thu mua tại hộ', types: ['Mua tại ao'], from: hos[0].createdAt, places: [], info: [], households: hoCK(), uoc: gop.uoc });
  }
  const diary = S.pubDiary ? diaryFor(hos).filter((e) => e.confirmed).map((e) => ({
    type: e.type, at: e.at, maHo: an.has(e.maHo) ? null : e.maHo,
    info: Object.entries(e.data || {}).filter(([k, v]) => isPublicField('ho', k) && v !== '' && k !== 'ao').map(([k, v]) => ({ label: fieldLabel('ho', k), values: [String(v)] })),
  })) : [];
  // Giấy chứng nhận của các cơ sở lô hàng đã đi qua (ao chỉ hiện "Ao hộ <mã hộ>").
  const certs = [], seenP = new Set();
  const addCerts = (p) => {
    if (!p || seenP.has(p.id)) return;
    seenP.add(p.id);
    // Giấy của ao thuộc hộ không công khai: số giấy tra ra được chủ hộ nên cũng ẩn.
    const kin = p.kind === 'ao' && an.has(p.maHo);
    for (const c of p.certs || []) certs.push({ ten: c.ten, so: kin ? '' : c.so || '', noiCap: c.noiCap || '', hetHan: c.hetHan || '', coSo: p.kind === 'ao' ? (p.maHo && !kin ? `Ao hộ ${p.maHo}` : 'Ao nuôi') : p.name });
  };
  for (const e of evHien) if (e.placeId) addCerts(placeRow(one('SELECT * FROM places WHERE id=?', e.placeId)));
  for (const h of hos) if (h.aoId) addCerts(placeRow(one('SELECT * FROM places WHERE id=?', h.aoId)));
  const done = new Set(evHien.map((e) => e.role));
  const plan = [...upLots, ...(xuat ? [xuat] : [])].flatMap((z) => z.plan || []).filter((p) => !done.has(p.role)).map((p) => ({ name: stageName(p.role) }));
  const verified = hos.length > 0 && !!(S.company || owner);
  const loaiCua = (S.crabTypes || []).find((t) => t.gtin && evs.some((e) => e.data?.loai === t.name));
  return {
    found: true, soCon: l.kind === 'giong' ? l.soCon : null, gtin: loaiCua?.gtin || S.gtin || '', gln: S.gln || '', code: l.code, isBox: l.kind === 'thung', kind: l.kind,
    product: l.product || S.product, sci: l.sci || S.sci, kg: l.kg, boxes: l.boxes,
    owner, address: S.address, hotline: S.hotline, productPhoto: S.productPhoto ? true : false,
    origin: l.origin || S.origin, xas, soHo, packer: cheMaHo(packer, anO), buyer: cheMaHo(buyer, anO), xuat: xuat && xuat.id !== l.id ? xuat.code : '',
    lastAt: last ? last.at : null, lastDateOnly: last?.dateOnly, docs: cheMaHo(docs, anO), certs: cheMaHo(certs.slice(0, 20), anO), groups: cheMaHo(groups, anO), diary: cheMaHo(diary, anO), plan, verified,
    status: l.status,
  };
}

// Thông tin tối thiểu và tệp nạp cổng (cấu trúc sự kiện kiểu TCVN 12850:2019 / GS1 EPCIS, bản rút gọn).
export function bundle(lotId) {
  const S = getSettings();
  const anc = ancestors(lotId), desc = descendants(lotId);
  const ids = [...anc, lotId, ...desc];
  const lots = lotsByIds(ids);
  const l = lots[lotId];
  if (!l) return null;
  const evs = eventsChuoi(lotId, { anc, desc }).filter((e) => !e.void && !laChuyenKg(e));
  const hs = (l.docs || []).map((d) => d.hs).filter(Boolean)[0] || evs.map((e) => e.data?.hs).filter(Boolean)[0] || S.hs || '';
  const owner = pickFrom([lotId, ...anc, ...desc], lots, 'owner') || S.company;
  const buyer = pickFrom([lotId, ...desc], lots, 'buyer') || evs.filter((e) => e.data?.giaoCho).map((e) => e.data.giaoCho).pop() || '';
  const cleanData = (e) => Object.fromEntries(Object.entries(e.data || {}).filter(([k]) => !isPrivateField(e.role, k)));
  const b = {
    chuan: 'Sự kiện chuỗi cung ứng theo hướng TCVN 12850:2019, cấu trúc gần GS1 EPCIS 2.0 (bản rút gọn)',
    taoLuc: nowIso(),
    maTruyXuat: l.code,
    sanPham: { ten: l.product || S.product, tenKhoaHoc: l.sci || S.sci, maHS: hs, khoiLuongKg: l.kg, soThung: l.boxes || null, coAnh: !!S.productPhoto },
    coSo: { ten: owner, diaChi: S.address },
    xuatXu: l.origin || S.origin,
    nhanTu: [...new Set(ids.filter((i) => !parentsOf(i).length).map((i) => lots[i]).filter(Boolean).map((x) => x.maHo ? `Hộ ${x.maHo}${x.xa ? ', ' + x.xa : ''}` : x.source).filter(Boolean))],
    giaoCho: buyer,
    lo: ids.map((i) => lots[i]).filter(Boolean).map((x) => ({ maLo: x.code, loai: x.kind || '', kg: x.kg, maHo: x.maHo || null, xa: x.xa || null, loCha: parentsOf(x.id).map((p) => lots[p]?.code).filter(Boolean), loCon: childrenOf(x.id).map((c) => lots[c]?.code).filter(Boolean), soHo: x.soHo || null })),
    suKien: evs.map((e) => ({
      maSuKien: e.id,
      loaiSuKien: e.type === 'Gộp lô' || e.type === 'Đóng thùng' ? 'AggregationEvent' : e.type === 'Tách lô' || e.type === 'Chế biến' || e.type === 'Sơ chế' ? 'TransformationEvent' : 'ObjectEvent',
      buoc: BIZSTEP[e.type] || 'other', tenViec: e.type, khau: stageName(e.role), maKhau: e.role,
      thoiGian: e.at, chiCoNgay: e.dateOnly, maLo: lots[e.lotId]?.code || '',
      viTri: e.lat != null || e.placeCode ? { maDiaDiem: e.placeCode || '', ten: e.place || '', viDo: e.lat, kinhDo: e.lng, nguon: e.gps } : null,
      daXacNhan: e.confirmed, nguoiXacNhan: e.by || '', duLieu: cleanData(e), soAnh: (e.photos || []).length,
    })),
  };
  b.kiemTra = minimumCheck(b, S);
  b.canKiemTra = warningsOf(lotId).map((w) => (w.b ? w.b + ': ' : '') + w.t);
  return b;
}

// Kiểm đủ thông tin tối thiểu. Căn cứ: xem docs/04-can-cu-phap-ly.md.
export function minimumCheck(b, S) {
  const ev = b.suKien;
  return [
    { muc: 'Tên sản phẩm', dat: !!b.sanPham.ten },
    { muc: 'Hình ảnh sản phẩm', dat: !!b.sanPham.coAnh, goiY: 'Tải ảnh sản phẩm ở mục Cài đặt.' },
    { muc: 'Tên cơ sở sản xuất, kinh doanh', dat: !!b.coSo.ten, goiY: 'Điền tên công ty ở mục Cài đặt.' },
    { muc: 'Địa chỉ cơ sở', dat: !!b.coSo.diaChi, goiY: 'Điền địa chỉ ở mục Cài đặt.' },
    { muc: 'Mã truy vết sản phẩm (mã lô, mã thùng)', dat: !!b.maTruyXuat },
    { muc: 'Các công đoạn có thời gian sự kiện', dat: ev.length > 0 && ev.every((s) => !!s.thoiGian) },
    { muc: 'Mỗi công đoạn có mã truy vết địa điểm', dat: ev.length > 0 && ev.every((s) => s.viTri && s.viTri.maDiaDiem), goiY: 'Đăng ký điểm (ao, vựa, kho, cửa khẩu) để lần ghi tự nhận mã địa điểm.' },
    { muc: 'Một bước trước: biết nhận từ đâu', dat: b.nhanTu.length > 0 },
    { muc: 'Một bước sau: biết giao cho ai', dat: !!b.giaoCho || ev.some((s) => s.duLieu?.giaoCho), goiY: 'Ghi việc Giao khách hoặc điền khách mua.' },
    { muc: 'Mã HS (hàng xuất khẩu)', dat: !!b.sanPham.maHS, goiY: 'Ghi ở chứng từ hoặc mục Cài đặt.' },
  ];
}

export function toCsv(b) {
  const h = ['maLo', 'thoiGian', 'khau', 'tenViec', 'buoc', 'maDiaDiem', 'tenDiaDiem', 'viDo', 'kinhDo', 'nguonViTri', 'daXacNhan', 'nguoiXacNhan', 'duLieu'];
  const q = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  return [h.join(','), ...b.suKien.map((s) => [s.maLo, s.thoiGian, s.khau, s.tenViec, s.buoc, s.viTri?.maDiaDiem, s.viTri?.ten, s.viTri?.viDo, s.viTri?.kinhDo, s.viTri?.nguon, s.daXacNhan ? 'có' : 'chưa', s.nguoiXacNhan, Object.entries(s.duLieu).map(([k, v]) => `${k}=${v}`).join('; ')].map(q).join(','))].join('\r\n');
}

// Chi tiết lô cho trang quản lý.
export function lotDetail(id) {
  const l = lotRow(one('SELECT * FROM lots WHERE id=?', id));
  if (!l) return null;
  const anc = ancestors(id), desc = descendants(id);
  const lots = lotsByIds([...anc, id, ...desc]);
  const evs = eventsChuoi(id, { anc, includeVoid: true });
  const tags = all('SELECT * FROM tags WHERE lot_id=?', id).map((t) => ({ code: t.code, printed: !!t.printed, scans: t.scans }));
  const layKg = Object.fromEntries(all('SELECT child, kg, lay FROM lot_links WHERE parent=?', id).map((r) => [r.child, r]));
  const tree = (lid, d = 0) => (d > 8 ? [] : all('SELECT parent, kg, lay FROM lot_links WHERE child=?', lid).map(({ parent: p, kg: kgLay, lay }) => ({ id: p, kgLay, motPhan: !!lay, code: lots[p]?.code, kg: lots[p]?.kg, kind: lots[p]?.kind, maHo: lots[p]?.maHo, xa: lots[p]?.xa, source: lots[p]?.source, parents: tree(p, d + 1) })));
  const kids = childrenOf(id).map((c) => lots[c]).filter(Boolean).map((k) => ({ id: k.id, code: k.code, kg: k.kg, kind: k.kind, status: k.status, ...(layKg[k.id] ? { kgLay: layKg[k.id].kg, motPhan: !!layKg[k.id].lay } : {}) }));
  const hos = [...anc, id].map((i) => lots[i]).filter((x) => x && x.maHo);
  const places = Object.fromEntries(all('SELECT * FROM places').map((p) => [p.id, placeRow(p)]));
  return {
    lot: l, tree: tree(id), children: kids, tags,
    events: evs.map((e) => ({ ...e, lotCode: lots[e.lotId]?.code || '' })),
    diary: diaryFor(hos),
    giong: giongCua(hos).map((g) => ({ id: g.lot.id, code: g.lot.code, source: g.lot.source, soCon: g.lot.soCon, maHo: g.maHo, soTha: num(g.tha.data.soLuong), ngayTha: g.tha.data.ngayTha || '' })),
    warnings: warningsOf(id, { anc, lots, evs: evs.filter((e) => !e.void) }),
    stage: stageInfo(id), hoCount: new Set(hos.map((h) => h.maHo)).size,
    places: Object.values(places),
  };
}

export function evLabel(e) {
  const d = evDef(e.role, e.type);
  return d ? d.name : e.type;
}
