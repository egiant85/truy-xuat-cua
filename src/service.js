// Nghiệp vụ ghi dữ liệu: tạo lô, ghi khâu, gộp, tách, tạo thùng, tem, phiếu ngày, duyệt.
import { one, all, run, insert, update, tx, audit, newCode, newTagCode, uniqueCode, codeTaken, codePrefix, CODE_SAFE_RE, lotRow, eventRow, getSettings, placeRow } from './db.js';
import { STAGE, evDef, SYSTEM_TYPES, KIEM_SOAT, SUA_KG, LAY_GHEP, TRA_GHEP, laChuyenKg } from './stages.js';
import { nowIso, num, round, rid, normIso, distM, todayYmd, ymd6, randCode, fmtNum, parseJson, showT, xaLabel, UserError, coSoCanCuoc, LOI_CAN_CUOC } from './util.js';
import { resolveCode, parentsOf, datKgHienTai } from './trace.js';
import { hoAn } from './cong-khai.js';
import { thuTruocNgung } from './canh-bao.js';
import { applyMoney, whoOf } from './money.js';

export { UserError };
const fail = (m, s, extra) => { throw new UserError(m, s, extra); };

const ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
// Mã lô gửi kèm khi tạo, gộp lô. Tài khoản công ty được tự đặt mã lô sản xuất theo cách của mình;
// khâu khác chỉ được dùng mã đúng dạng app tự đánh. Không hợp lệ thì trả null để app tự đánh mã.
function wantedCode(input, user) {
  const code = String(input.code || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!code) return null;
  if (user.kind === 'admin') {
    if (!CODE_SAFE_RE.test(code)) fail('Mã lô tự đặt chỉ gồm chữ in hoa không dấu, số và dấu gạch ngang, dài 5 đến 40 ký tự.');
    if (codeTaken(code) || (getSettings().crabTypes || []).some((t) => t.code === code)) fail(`Mã ${code} đã có. Đặt mã khác.`);
    return code;
  }
  return new RegExp(`^${codePrefix()}-\\d{6}-[A-Z0-9]{3,8}$`).test(code) && !codeTaken(code) ? code : null;
}
const KIND_BY_ROLE = { giong: 'giong', ho: 'ho', lai: 'ho', gom: 'gom', vua: 'lo', cb: 'lo', goi: 'lo', xk: 'xuat' };
const s200 = (v) => (v == null ? '' : String(v).trim().slice(0, 300));

// Quyền theo khâu.
export function allowedRole(user, role) {
  if (!STAGE[role]) return false;
  if (user.kind === 'admin') return true;
  if (user.kind === 'farmer' || user.kind === 'helper') return role === 'ho';
  return user.role === role;
}
export function canDo(user, flag) {
  if (user.kind === 'admin') return true;
  if (user.kind !== 'worker') return false;
  return !!STAGE[user.role]?.[flag];
}
// Mã hộ mà người này được ghi.
function allowedMaHo(user, maHo) {
  if (user.kind === 'farmer') return user.maHo;
  if (user.kind === 'helper') {
    const h = (user.households || []).find((x) => x.maHo === String(maHo || '').toUpperCase());
    if (!h) fail('Hộ này không nằm trong danh sách được ghi giúp.');
    return h.maHo;
  }
  return String(maHo || '').trim().toUpperCase() || null;
}
function xaOf(user, maHo) {
  if (user.kind === 'farmer') return user.xa || '';
  if (user.kind === 'helper') return (user.households || []).find((x) => x.maHo === maHo)?.xa || '';
  return '';
}

// Xã và ao nuôi của một mã hộ theo dữ liệu công ty đã đăng ký (điểm ao, tài khoản hộ, danh sách hộ của người ghi giúp).
function registeredHo(maHo) {
  const ao = one("SELECT id, xa FROM places WHERE kind='ao' AND ma_ho=?", maHo);
  let xa = ao?.xa || one("SELECT xa FROM users WHERE kind='farmer' AND ma_ho=? AND xa IS NOT NULL AND xa<>''", maHo)?.xa || '';
  if (!xa) for (const u of all("SELECT households FROM users WHERE kind='helper' AND households IS NOT NULL")) {
    let hh = []; try { hh = JSON.parse(u.households) || []; } catch { hh = []; }
    xa = hh.find((h) => h.maHo === maHo)?.xa || '';
    if (xa) break;
  }
  return { xa, aoId: ao?.id || null };
}

// Làm sạch ô dữ liệu theo khai báo của khâu.
function cleanData(role, type, data, { batch = false } = {}) {
  const def = evDef(role, type);
  const out = {};
  if (!def) {
    if (!SYSTEM_TYPES.includes(type)) fail(`Việc "${type}" không có ở khâu ${STAGE[role]?.name || role}.`);
    for (const [k, v] of Object.entries(data || {})) if (/^[a-zA-Z]{1,20}$/.test(k) && s200(v)) out[k] = s200(v);
    return out;
  }
  for (const f of def.f) {
    let v = data?.[f.k];
    if (v == null || String(v).trim() === '') {
      if (f.req) fail(`Thiếu ô "${f.label}".`);
      continue;
    }
    if (f.type === 'n') {
      const x = num(v);
      if (x == null) fail(`Ô "${f.label}" phải là số.`);
      if (f.k === 'nhietDo') { if (x < -60 || x > 60) fail(`Ô "${f.label}" phải trong khoảng âm 60 đến 60 độ.`); }
      else if (x < 0) fail(`Ô "${f.label}" không được âm.`);
      if (KG_KEYS.includes(f.k) && x > MAX_KG) fail(`Ô "${f.label}" quá lớn (hơn ${fmtNum(MAX_KG, 0)} kg một lần ghi). Xem lại số vừa gõ.`);
      if (x > 1e12) fail(`Ô "${f.label}" quá lớn. Xem lại số vừa gõ.`);
      if (COUNT_KEYS.includes(f.k) && !Number.isInteger(x)) fail(`Ô "${f.label}" phải là số nguyên.`);
      v = String(round(x, 3));
    } else if (f.type === 'd') {
      if (!/^\d{4}-\d\d-\d\d$/.test(String(v)) || Number.isNaN(Date.parse(String(v)))) fail(`Ô "${f.label}" phải là ngày.`);
      if (PAST_DATE_KEYS.includes(f.k) && String(v) > todayYmd()) fail(`Ô "${f.label}" không được là ngày chưa tới.`);
    } else if (f.type === 's' && f.k !== 'loai' && !f.money) {
      if (!f.opts.includes(String(v))) fail(`Ô "${f.label}" chỉ chọn một trong: ${f.opts.join(', ')}.`);
    } else {
      v = s200(v);
      if (coSoCanCuoc(v)) fail(`Ô "${f.label}": ${LOI_CAN_CUOC}`);
    }
    out[f.k] = String(v);
  }
  if (out.ngayDung && out.ngayNgung && out.ngayNgung < out.ngayDung) fail('Ngày ngưng dùng phải sau ngày dùng.');
  if (out.ngayVao && out.ngayRa && out.ngayRa < out.ngayVao) fail('Ngày hết giữ phải sau ngày bắt đầu giữ.');
  if (out.doPH != null && Number(out.doPH) > 14) fail('Độ pH phải từ 0 đến 14.');
  return out;
}

// ---------- kiểm soát khối lượng ----------
const KG_KEYS = ['kg', 'kgVao', 'kgLoi', 'kgBi', 'kgKeKhai', 'luong'];
const COUNT_KEYS = ['thung', 'soHo', 'conChet', 'soKien', 'soLuong', 'soCon'];
const PAST_DATE_KEYS = ['ngayTha', 'ngayDung', 'ngayCap', 'ngayXuat', 'ngayVao', 'ngayKN'];
const MAX_KG = 100000;
const TOL_FLOOR = 0.1; // kg: chênh nhỏ hơn mức này coi như sai số cân

// Khối lượng hiện tại của một lô: số kg ở lần ghi gần nhất có ô kg (không tính lần đã hủy);
// chưa có lần nào thì là kg lúc tạo lô. Lần ghi nhiều thùng mang tổng kg cả chuyến,
// phần của từng thùng chia theo kg của thùng.
export function curKg(l) {
  if (!l) return null;
  const rows = all('SELECT data, via, grp, role, type FROM events WHERE lot_id=? AND void=0 ORDER BY at DESC, saved_at DESC, rowid DESC', l.id);
  for (const r of rows) {
    // Lần chia thùng do app ghi chỉ mô tả việc đóng thùng, không phải lần cân lại lô.
    // Lần bán lẻ từng phần ghi số kg bán ra, cũng không phải cân lại.
    if (r.via === 'tao-thung' || evDef(r.role, r.type)?.part) continue;
    const kg = num(parseJson(r.data, {}).kg);
    if (kg == null) continue;
    if (r.via !== 'nhieu-thung') return kg;
    // Chuyến có lô đã lấy bớt kg đi ghép: phần của từng mã được ghi sẵn lúc lưu.
    const phan = num(parseJson(r.data, {}).phanKg);
    if (phan != null) return phan;
    const sum = all('SELECT l.kg FROM events e JOIN lots l ON l.id=e.lot_id WHERE e.grp=? AND e.void=0', r.grp).reduce((a, m) => a + (num(m.kg) || 0), 0);
    if (sum > 0 && num(l.kg) != null) return round(l.kg * kg / sum, 3);
  }
  return num(l.kg);
}

datKgHienTai((l) => curKg(l));

// Tổng số kg đã ghi bán lẻ từng phần của một thùng, một lô.
export function soldKg(l) {
  if (!l) return 0;
  let s = 0;
  for (const r of all('SELECT data, role, type FROM events WHERE lot_id=? AND void=0', l.id)) if (evDef(r.role, r.type)?.part) s += num(parseJson(r.data, {}).kg) || 0;
  return round(s, 3);
}

// Số kg của lô còn lấy đi ghép được: khối lượng hiện tại trừ phần đã bán lẻ. Lô đã gộp hết thì còn 0.
export function kgCon(l) {
  if (!l || l.status !== 'dang-theo-doi') return 0;
  const cur = curKg(l);
  return cur == null ? null : Math.max(0, round(cur - soldKg(l), 3));
}
// Người ghi đã xác nhận chênh khối lượng thì phải kèm lý do.
function lechReason(input) {
  const r = s200(input?.lyDoLech);
  if (r.length < 2) fail('Ghi lý do chênh khối lượng (ví dụ: cua chết, cân lại, giao thiếu).');
  return r;
}
// So số kg vừa nhập với khối lượng đang ghi của lô (các thùng). Tăng quá sai số cân, hoặc hao hụt
// quá mức công ty đặt: dừng lại hỏi. Người ghi xem lại; nếu đúng thì gửi lại kèm okLech và lý do.
// Trả về các ô ghi thêm vào lần ghi (kg trước đó, lý do) khi có chênh đã được xác nhận.
function kgGate(S, ref, entered, input, { loi = 0, what = 'Lô', noLoss = false, label = 'bạn nhập', hint = '' } = {}) {
  if (entered == null || ref == null) return {};
  const tol = Math.max(ref * (num(S.kgTolerancePct) ?? 0.5) / 100, TOL_FLOOR);
  const ask = Math.max(ref * (num(S.lossAskPct) ?? 3) / 100, TOL_FLOOR);
  const diff = round(entered + loi - ref, 3);
  const kind = diff > tol ? 'tang' : (!noLoss && -diff > ask ? 'giam' : null);
  if (!kind) return {};
  if (input?.okLech) return { kgTruoc: String(ref), lyDoLech: lechReason(input) };
  const pct = ref > 0 ? fmtNum(Math.abs(diff) / ref * 100, 1) : '100';
  const msg = kind === 'tang'
    ? `${what} đang ghi ${fmtNum(ref, 2)} kg, ${label} ${fmtNum(entered + loi, 2)} kg, nhiều hơn ${fmtNum(diff, 2)} kg. Hàng không tự nặng thêm. Xem lại số kg hoặc mã vừa quét.${hint ? ' ' + hint : ''} Nếu cân đúng như vậy thì ghi lý do rồi lưu.`
    : `${what} đang ghi ${fmtNum(ref, 2)} kg, ${label} ${fmtNum(entered, 2)} kg${loi ? ` và loại ra ${fmtNum(loi, 2)} kg` : ''}, thiếu ${fmtNum(-diff, 2)} kg (${pct}%). Hao hụt nhiều, ghi lý do rồi lưu.`;
  fail(msg, 409, { needConfirm: 'kg', kind, ref, kg: entered, diff });
}
// Kiểm kg của một lần ghi khâu trên các lô đã có.
function eventKgGate(def, targets, data, input, S) {
  // Lô nào cũng có kg lúc tạo; lô đã ghi về 0 kg (loại hết) vẫn kiểm: ghi thêm kg vào là tăng.
  const cur = targets.map((l) => curKg(l));
  if (cur.some((x) => x == null)) return {};
  const ref = round(cur.reduce((a, x) => a + x, 0), 3);
  const what = targets.length > 1 ? `${targets.length} thùng` : (targets[0].kind === 'thung' ? 'Thùng' : 'Lô');
  const loi = num(data.kgLoi) || 0;
  if (loi - ref > TOL_FLOOR) fail(`Kg loại ra (${fmtNum(loi, 2)} kg) nhiều hơn khối lượng đang ghi của ${what.toLowerCase()} (${fmtNum(ref, 2)} kg). Xem lại.`);
  // Sơ chế, chế biến: kg vào so với lô; kg ra không được nhiều hơn kg vào.
  if (def.f.some((f) => f.k === 'kgVao')) {
    const vao = num(data.kgVao), ra = num(data.kg);
    if (vao != null && ra != null && ra - vao > TOL_FLOOR && !input?.okLech) fail(`Kg ra (${fmtNum(ra, 2)}) nhiều hơn kg vào (${fmtNum(vao, 2)}). Xem lại hai số. Nếu đúng thì ghi lý do rồi lưu.`, 409, { needConfirm: 'kg', kind: 'tang', ref: vao, kg: ra, diff: round(ra - vao, 3) });
    const a = kgGate(S, ref, vao, input, { what, label: 'kg vào bạn nhập' });
    const b = vao == null ? kgGate(S, ref, ra, input, { what, noLoss: true, label: 'kg ra bạn nhập' }) : (ra != null && ra - vao > TOL_FLOOR ? { kgTruoc: String(ref), lyDoLech: lechReason(input) } : {});
    return { ...a, ...b };
  }
  // Bán lẻ từng phần: cộng dồn các lần bán không được vượt số kg của thùng. Bán ít hơn là bình thường.
  if (def.part) {
    const kg = num(data.kg);
    if (kg == null) return {};
    const sold = round(targets.reduce((a, l) => a + soldKg(l), 0), 3), left = round(ref - sold, 3);
    const tol = Math.max(ref * (num(S.kgTolerancePct) ?? 0.5) / 100, TOL_FLOOR);
    if (kg - left <= tol) return {};
    if (input?.okLech) return { kgTruoc: String(left), lyDoLech: lechReason(input) };
    fail(`${what} có ${fmtNum(ref, 2)} kg, đã ghi bán ${fmtNum(sold, 2)} kg, còn ${fmtNum(Math.max(left, 0), 2)} kg. Lần này ghi bán ${fmtNum(kg, 2)} kg là nhiều hơn số còn lại. Xem lại số kg hoặc mã vừa quét. Nếu đúng thì ghi lý do rồi lưu.`, 409, { needConfirm: 'kg', kind: 'tang', ref: left, kg, diff: round(kg - left, 3) });
  }
  const hint = targets.length === 1 && targets[0].kind === 'thung' ? 'Nếu số kg là của cả chuyến thì quét thêm các thùng cùng chuyến.' : '';
  return kgGate(S, ref, num(data.kg), input, { loi, what, hint });
}
// Giờ ghi phải hợp lý: không ở tương lai quá một ngày, không lùi về trước năm 2020 (đồng hồ máy sai).
function checkAt(at) {
  const t = Date.parse(normIso(at) || '');
  if (!Number.isFinite(t)) return;
  if (t - Date.now() > 864e5) fail('Thời gian ghi ở tương lai. Xem lại ngày giờ.');
  if (t < Date.parse('2020-01-01T00:00:00+07:00')) fail('Ngày giờ ghi quá cũ. Xem lại ngày giờ trên máy.');
}

// Lúc lô, thùng có mặt trong sổ: giờ của lần ghi đầu tiên (lô ghi bù ngày cũ) hoặc giờ tạo, lấy mốc sớm hơn.
function bornAt(l) {
  const first = one('SELECT at FROM events WHERE lot_id=? AND void=0 ORDER BY rowid LIMIT 1', l.id)?.at;
  return [l.createdAt, first].filter(Boolean).sort()[0] || null;
}
// Trước sau: không ghi một việc lên lô vào giờ sớm hơn lúc lô được tạo.
// Đồng hồ hai máy lệch nhau vài phút thì lấy đúng giờ tạo lô, để lần ghi vẫn nằm sau lần tạo.
const CLOCK_SKEW_MS = 10 * 60e3;
function orderedAt(at, lots) {
  const v = normIso(at);
  if (!v) return at;
  let late = null;
  for (const l of lots) { const b = bornAt(l); if (b && (!late || b > late.t)) late = { t: b, l }; }
  if (!late || v >= late.t) return v;
  if (Date.parse(late.t) - Date.parse(v) > CLOCK_SKEW_MS) fail(`Giờ ghi (${showT(v)}) sớm hơn lúc ${late.l.kind === 'thung' ? 'thùng' : 'lô'} ${late.l.code} được tạo (${showT(late.t)}). Xem lại ngày giờ; nếu ghi bù thì chọn giờ sau lúc tạo.`);
  return late.t;
}

// Tìm điểm đăng ký gần tọa độ nhất (ưu tiên điểm của đúng khâu).
export function matchPlace(lat, lng, role) {
  if (lat == null || lng == null) return null;
  const S = getSettings();
  const r = num(S.placeRadiusM) || 1500;
  let best = null;
  for (const p of all('SELECT * FROM places WHERE lat IS NOT NULL AND lng IS NOT NULL').map(placeRow)) {
    const d = distM({ lat, lng }, p) - (p.role === role ? 200 : 0);
    if (d <= r && (!best || d < best.d)) best = { ...p, d };
  }
  return best;
}

function locate(input, user, role) {
  let lat = num(input.lat), lng = num(input.lng);
  if (lat != null && (lat < -90 || lat > 90)) lat = null;
  if (lng != null && (lng < -180 || lng > 180)) lng = null;
  let gps = ['thiet-bi', 'anh', 'diem', 'tay'].includes(input.gps) ? input.gps : lat != null ? 'tay' : null;
  let place = null;
  if (input.placeId) place = placeRow(one('SELECT * FROM places WHERE id=?', input.placeId));
  if (!place && lat != null) place = matchPlace(lat, lng, role);
  if (!place && lat == null && user.placeId) { place = placeRow(one('SELECT * FROM places WHERE id=?', user.placeId)); if (place) gps = 'diem'; }
  if (place && lat == null && place.lat != null) { lat = place.lat; lng = place.lng; gps = 'diem'; }
  return {
    lat: lat == null ? null : round(lat, 6), lng: lng == null ? null : round(lng, 6), gps, acc: num(input.acc),
    place_id: place?.id || null, place_code: place?.code || null, place_name: s200(input.placeName) || place?.name || null,
  };
}

function checkPhotos(ids) {
  const out = [];
  for (const p of (Array.isArray(ids) ? ids : []).slice(0, 12)) {
    if (typeof p === 'string' && one('SELECT 1 FROM photos WHERE id=?', p)) out.push(p);
  }
  return out;
}

function eventObj({ id, lotId, maHo, role, type, at, data, input, user, confirmed, via, loc }) {
  const now = nowIso();
  return {
    id: id || rid('e'), lot_id: lotId || null, ma_ho: maHo || null, role, type,
    at: normIso(at) || now, date_only: input?.dateOnly ? 1 : 0,
    lat: loc?.lat ?? null, lng: loc?.lng ?? null, gps: loc?.gps ?? null, acc: loc?.acc ?? null,
    place_id: loc?.place_id ?? null, place_code: loc?.place_code ?? null, place_name: loc?.place_name ?? null,
    data: data || {}, photos: checkPhotos(input?.photos), ocr_keys: Array.isArray(input?.ocrKeys) ? input.ocrKeys.slice(0, 30).map(String) : [],
    note: s200(input?.note) || null, by_user: user.id,
    by_name: (user.kind === 'admin' && s200(input?.byName)) || user.name, how: s200(input?.how) || null, via: via || null,
    confirmed: confirmed ? 1 : 0, confirmed_by: confirmed ? user.id : null, confirmed_at: confirmed ? now : null,
    saved_at: now,
  };
}

function touch(lotId, role) {
  run('UPDATE lots SET updated_at=?, last_role=? WHERE id=?', nowIso(), role, lotId);
}

// Tạo lô mới ở khâu đầu (thu hoạch, mua tại ao, nhận gom, nhập vựa…).
export function createLot(input, user) {
  const role = input.role || user.role || 'ho';
  if (!allowedRole(user, role)) fail('Bạn không ghi được khâu này.', 403);
  if (!STAGE[role].canCreate && user.kind !== 'admin') fail('Khâu này không tạo lô mới, hãy quét tem có sẵn.');
  const ev = input.event || {};
  const type = ev.type || STAGE[role].evs.find((e) => e.creates)?.name || 'Tạo lô';
  if (input.id && !ID_RE.test(input.id)) fail('Mã lần ghi không hợp lệ.');
  if (input.id) {
    const ex = one('SELECT * FROM lots WHERE id=?', input.id);
    if (ex) return { lot: lotRow(ex), duplicate: true };
  }
  const S = getSettings();
  // Hộ nuôi và người ghi giúp: mã hộ lấy theo tài khoản, không phụ thuộc ô gửi lên.
  const raw = { ...(ev.data || {}) };
  let maHo = null, xa = s200(input.xa) || '';
  if (role === 'ho') { maHo = allowedMaHo(user, raw.maHo || input.maHo); if (maHo) raw.maHo = maHo; }
  const data = applyMoney(role, type, cleanData(role, type, raw), whoOf(user, role, S, ev), S);
  if (role === 'ho') { if (maHo) data.maHo = maHo; xa = xa || xaOf(user, maHo); }
  if (role === 'lai' && data.tuHo) { maHo = String(data.tuHo).toUpperCase(); data.tuHo = maHo; }
  // Lái chỉ gõ mã hộ: xã và ao nuôi lấy theo hộ công ty đã đăng ký, để trang công khai có xã, giấy chứng nhận của ao.
  const reg = role !== 'ho' && maHo ? registeredHo(maHo) : null;
  if (reg && !xa) xa = reg.xa;
  const giong = !!evDef(role, type)?.giong;
  const kg = giong ? null : num(data.kg ?? input.kg);
  if (giong && !(num(data.soCon) > 0)) fail('Nhập số con giống, phải lớn hơn 0.');
  if (!giong && (kg == null || kg <= 0)) fail('Nhập khối lượng (kg), phải lớn hơn 0.');
  if (kg > MAX_KG) fail(`Khối lượng quá lớn (hơn ${fmtNum(MAX_KG, 0)} kg một lần ghi). Xem lại số vừa gõ.`);
  checkAt(ev.at);
  const confirmed = !user.needsApproval;
  return tx(() => {
    const code = wantedCode(input, user) || newCode();
    const id = input.id || rid('l');
    const t = nowIso();
    const loc = locate(ev, user, role);
    insert('lots', {
      id, code, kind: KIND_BY_ROLE[role] || 'lo', product: giong ? 'Cua giống' : s200(input.product) || S.product, sci: S.sci, kg, so_con: giong ? num(data.soCon) : null, boxes: num(input.boxes) || null,
      ma_ho: maHo, xa: xa || null, ao_id: loc.place_id && one("SELECT 1 FROM places WHERE id=? AND kind='ao'", loc.place_id) ? loc.place_id : reg?.aoId || null,
      so_ho: num(data.soHo) || null, source: s200(input.source) || (giong ? `Trại ${data.maTrai}, lứa ${data.maLua}` : maHo ? `Hộ ${maHo}${xa ? ', ' + xa : ''}` : data.nhanTu ? `Nhận từ ${data.nhanTu}` : ''),
      owner: S.company || null, origin: S.origin || null, status: 'dang-theo-doi', confirmed: confirmed ? 1 : 0,
      created_by: user.id, created_role: role, created_at: t, updated_at: t, last_role: role,
    });
    const e = eventObj({ id: ev.id, lotId: id, role, type, at: ev.at, data, input: ev, user, confirmed, loc });
    insert('events', e);
    audit(user.id, 'tao-lo', code, { role, type });
    const lot = lotRow(one('SELECT * FROM lots WHERE id=?', id));
    // Báo ngay khi thu hoạch trước ngày ngưng thuốc. Lái, người mua chỉ thấy câu chung, không thấy tên thuốc của hộ.
    const som = thuTruocNgung(lot);
    const canhBao = !som.length ? undefined : user.kind === 'worker' ? [`Hộ ${maHo} còn trong thời gian ngưng thuốc. Hỏi công ty trước khi giao hàng đi.`] : [...new Set(som.map((x) => x.t))];
    return { lot, event: eventRow(one('SELECT * FROM events WHERE id=?', e.id)), ...(canhBao ? { canhBao } : {}) };
  });
}

// ---------- lô cua giống ----------
// Số con của lô giống đã được các hộ ghi thả (không tính lần đã hủy).
export function giongDaTha(code) {
  let n = 0;
  for (const r of all("SELECT data FROM events WHERE role='ho' AND type='Thả giống' AND void=0 AND lot_id IS NULL AND instr(data, ?) > 0", code)) {
    const d = parseJson(r.data, {});
    if (d.maLoGiong === code) n += num(d.soLuong) || 0;
  }
  return n;
}
// Thông tin lô giống trả cho người quét mã: không có tên người, không có giá.
export function thongTinGiong(l) {
  const d = parseJson(one("SELECT data FROM events WHERE lot_id=? AND role='giong' ORDER BY rowid LIMIT 1", l.id)?.data, {});
  return { maTrai: d.maTrai || '', maLua: d.maLua || '', ngayXuat: d.ngayXuat || '', kiemDich: d.kiemDich || '', xetNghiem: d.xetNghiem || '', soCon: l.soCon, conLai: Math.max(0, (l.soCon || 0) - giongDaTha(l.code)) };
}
// Việc Thả giống có mã lô giống: mã phải là lô giống có trong app, số con không quá số còn lại.
function kiemThaGiong(data) {
  if (!data.maLoGiong) return;
  const r = resolveCode(data.maLoGiong);
  if (r.kind !== 'lot') fail(`Không thấy mã lô giống ${r.code}. Quét lại tem của trại giống, hoặc để trống ô này.`, 404);
  const l = r.lot;
  if (l.kind !== 'giong') fail(`Mã ${l.code} không phải lô giống. Quét tem của trại giống.`);
  if (l.status === 'huy') fail(`Lô giống ${l.code} đã hủy.`);
  const g = thongTinGiong(l), n = num(data.soLuong);
  if (n != null && n > g.conLai) fail(`Lô giống ${l.code} còn ${fmtNum(g.conLai, 0)} con, bạn ghi thả ${fmtNum(n, 0)} con. Xem lại số con.`);
  if (data.ngayTha && g.ngayXuat && data.ngayTha < g.ngayXuat) fail(`Ngày thả sớm hơn ngày trại xuất giống (${g.ngayXuat.split('-').reverse().join('/')}). Xem lại ngày.`);
  data.maLoGiong = l.code;
  if (!data.nguonGiong) data.nguonGiong = l.source;
}

// Ghi phần của một khâu cho một hoặc nhiều lô/thùng (quét nhiều thùng cùng chuyến).
export function recordEvent(input, user) {
  const role = input.role || user.role;
  if (!allowedRole(user, role)) fail('Bạn không ghi được khâu này.', 403);
  const type = String(input.type || '');
  const def = evDef(role, type);
  if (!def) fail(`Việc "${type}" không có ở khâu ${STAGE[role].name}.`);
  // Nhật ký ao: không gắn lô.
  if (def.diary) {
    const maHo = allowedMaHo(user, input.maHo || input.data?.maHo);
    if (!maHo) fail('Thiếu mã hộ.');
    if (input.id && one('SELECT 1 FROM events WHERE id=?', input.id)) return { events: [eventRow(one('SELECT * FROM events WHERE id=?', input.id))], duplicate: true };
    const data = cleanData(role, type, input.data);
    if (type === 'Thả giống') kiemThaGiong(data);
    checkAt(input.at);
    const loc = locate(input, user, role);
    const e = eventObj({ id: input.id && ID_RE.test(input.id) ? input.id : null, maHo, role, type, at: input.at, data, input, user, confirmed: !user.needsApproval, loc });
    insert('events', e);
    return { events: [eventRow(one('SELECT * FROM events WHERE id=?', e.id))] };
  }
  const codes = [...new Set([...(input.codes || []), input.code].filter(Boolean).map((c) => String(c).trim().toUpperCase()))];
  const lotIds = [...new Set([...(input.lotIds || []), input.lotId].filter(Boolean))];
  if (!codes.length && !lotIds.length) fail('Chưa có mã lô hoặc mã thùng.');
  if (codes.length + lotIds.length > 500) fail('Tối đa 500 thùng mỗi lần ghi.');
  const targets = [];
  const missing = [];
  for (const c of codes) {
    const r = resolveCode(c);
    if (r.kind === 'lot') targets.push(r.lot); else missing.push(c);
  }
  for (const i of lotIds) { const l = lotRow(one('SELECT * FROM lots WHERE id=?', i)); if (l) targets.push(l); else missing.push(i); }
  if (missing.length) fail(`Không thấy ${missing.length === 1 ? 'mã' : 'các mã'}: ${missing.slice(0, 5).join(', ')}${missing.length > 5 ? '…' : ''}. Tem trống phải gán vào lô trước.`, 404);
  const uniq = [...new Map(targets.map((l) => [l.id, l])).values()];
  if (uniq.some((l) => l.status === 'huy')) fail('Có lô đã hủy trong danh sách.');
  const lg = uniq.find((l) => l.kind === 'giong');
  if (lg) fail(`Mã ${lg.code} là lô cua giống. Chỉ hộ nuôi quét mã này, ở việc Thả giống.`);
  const batch = uniq.length > 1;
  const S = getSettings();
  const data = applyMoney(role, type, cleanData(role, type, input.data, { batch }), whoOf(user, role, S, input), S);
  const confirmed = !user.needsApproval;
  if (input.id && !ID_RE.test(input.id)) fail('Mã lần ghi không hợp lệ.');
  checkAt(input.at);
  // Gửi lại lần ghi đã nhận (mất sóng gửi hai lần): trả lại bản đã lưu, không kiểm lại.
  const resent = input.id && one('SELECT 1 FROM events WHERE id=?', input.id);
  const at = resent ? input.at : orderedAt(input.at, uniq);
  if (!resent) Object.assign(data, eventKgGate(def, uniq, data, input, S));
  // Chuyến có mã đã lấy bớt kg đi ghép: chia kg cả chuyến theo số kg đang có của từng mã, ghi sẵn vào từng lần ghi.
  const phan = batch && num(data.kg) != null && uniq.some((l) => daLayGhep(l.id)) ? chiaKg(num(data.kg), uniq.map((l) => curKg(l) || 0)) : null;
  // Một lần ghi nhiều thùng: mỗi thùng một sự kiện, chung một nhóm (tiền chỉ tính một lần).
  const grp = batch ? (input.id || rid('g')) : null;
  const saleTo = def.money?.side === 'ban' && def.f.find((f) => f.k === def.money.party)?.pub ? s200(data[def.money.party]) : '';
  return tx(() => {
    const loc = locate(input, user, role);
    const out = [];
    uniq.forEach((l, i) => {
      const eid = input.id ? (i === 0 ? input.id : `${input.id}-${i}`) : null;
      if (eid) { const ex = one('SELECT * FROM events WHERE id=?', eid); if (ex) { out.push(eventRow(ex)); return; } }
      const e = { ...eventObj({ id: eid, lotId: l.id, role, type, at, data: phan ? { ...data, phanKg: String(phan[i]) } : data, input, user, confirmed, loc, via: batch ? 'nhieu-thung' : null }), grp };
      insert('events', e);
      touch(l.id, role);
      // Bán cho khách cuối (giao khách trong nước, xuất khẩu): tên khách thành "Khách mua" của lô, thay tên ghi tạm lúc đóng thùng.
      if (saleTo && confirmed) run('UPDATE lots SET buyer=? WHERE id=?', saleTo, l.id);
      out.push(eventRow(one('SELECT * FROM events WHERE id=?', e.id)));
    });
    audit(user.id, 'ghi-khau', uniq.map((l) => l.code).slice(0, 20).join(','), { role, type, n: uniq.length });
    return { events: out, lots: uniq.map((l) => ({ id: l.id, code: l.code })) };
  });
}

const daLayGhep = (lotId) => !!one("SELECT 1 FROM events WHERE lot_id=? AND void=0 AND via IN ('lay-ghep','tra-ghep') LIMIT 1", lotId);
// Chia một số kg theo tỉ lệ các phần, phần cuối nhận số dư để tổng khớp.
function chiaKg(kg, phan) {
  const tong = phan.reduce((a, b) => a + b, 0);
  const out = phan.map((p) => round(tong > 0 ? kg * p / tong : kg / phan.length, 3));
  out[out.length - 1] = round(out[out.length - 1] + kg - out.reduce((a, b) => a + b, 0), 3);
  return out;
}

// Ghép nhiều lô thành một. input.lay = { <id lô nguồn>: số kg lấy }: bỏ trống thì lấy hết số kg còn.
// Lấy một phần thì lô nguồn vẫn theo dõi tiếp với số kg còn lại; lấy hết thì lô nguồn đóng lại như trước.
export function mergeLots(input, user, { force = false } = {}) {
  if (!force && !canDo(user, 'canMerge')) fail('Khâu của bạn không gộp lô.', 403);
  const ids = [...new Set(input.ids || [])];
  if (ids.length < 2) fail('Chọn ít nhất 2 lô để gộp.');
  const ls = ids.map((i) => lotRow(one('SELECT * FROM lots WHERE id=?', i)));
  if (ls.some((l) => !l)) fail('Có lô không tồn tại.');
  if (ls.some((l) => l.status === 'huy')) fail('Có lô đã hủy.');
  // Lô đã gộp hoặc đã chia thùng mà gộp lần nữa thì khối lượng bị tính hai lần.
  const used = ls.filter((l) => l.status !== 'dang-theo-doi');
  if (used.length) fail(`${used.slice(0, 3).map((l) => l.code).join(', ')} đã ${used[0].status === 'da-gop' ? 'gộp vào lô khác' : 'tách, chia thùng'} rồi, không gộp lần nữa được. Chọn lô, thùng đang theo dõi.`);
  if (ls.some((l) => l.kind === 'giong')) fail('Lô cua giống không ghép với lô cua thương phẩm được.');
  const role = user.kind === 'admin' ? (STAGE[input.role] ? input.role : 'vua') : user.role;
  // Số kg lấy từ từng lô: không quá số kg còn của lô đó (lần cân gần nhất, trừ phần đã bán lẻ, đã ghép đi nơi khác).
  const nhap = input.lay && typeof input.lay === 'object' ? input.lay : {};
  const lay = ls.map((l) => {
    const con = kgCon(l) ?? 0, raw = nhap[l.id];
    if (raw == null || String(raw).trim() === '') {
      if (con <= 0) fail(`Lô ${l.code} không còn kg để ghép.`);
      return { l, con, kg: con };
    }
    const x = num(raw);
    if (x == null || x <= 0) fail(`Lô ${l.code}: số kg lấy phải là số lớn hơn 0.`);
    const kg = round(x, 3);
    if (kg - con > 0.0005) fail(`Lô ${l.code} còn ${fmtNum(con, 2)} kg, không lấy ${fmtNum(kg, 2)} kg được. Nhập số không quá số kg còn.`);
    if (l.kind === 'thung' && con - kg > 0.0005) fail(`Thùng ${l.code} chỉ ghép nguyên thùng (${fmtNum(con, 2)} kg). Muốn lấy một phần thì tách thùng trước.`);
    return { l, con, kg };
  });
  return tx(() => {
    const t = nowIso(), id = rid('l'), code = wantedCode(input, user) || newCode();
    const kg = round(lay.reduce((s, x) => s + x.kg, 0), 2);
    const kind = ['thung', 'xuat', 'lo', 'gom'].includes(input.kind) ? input.kind : 'lo';
    insert('lots', {
      id, code, kind, product: ls[0].product, sci: ls[0].sci, kg, boxes: kind === 'xuat' ? ls.filter((l) => l.kind === 'thung').length || null : null,
      owner: ls.find((l) => l.owner)?.owner || null, origin: ls[0].origin, buyer: s200(input.buyer) || null, packer: s200(input.packer) || null,
      source: `Gộp ${ls.length} lô`, status: 'dang-theo-doi', created_by: user.id, created_role: role, created_at: t, updated_at: t, last_role: role,
    });
    const loc = locate(input, user, role);
    for (const { l, kg: k } of lay) {
      const cur = curKg(l) ?? 0, motPhan = cur - k > 0.0005;
      insert('lot_links', { parent: l.id, child: id, kg: k, lay: motPhan ? 1 : 0 });
      if (!motPhan) { run("UPDATE lots SET status='da-gop', updated_at=? WHERE id=?", t, l.id); continue; }
      ghiChuyenKg(l, LAY_GHEP, 'lay-ghep', round(cur - k, 3), k, code, role, user, t);
    }
    insert('events', eventObj({ lotId: id, role, type: 'Gộp lô', at: t, data: { kg: String(kg), tuLo: lay.map((x) => `${x.l.code} (${fmtNum(x.kg, 2)} kg)`).join(', ') }, input, user, confirmed: true, loc, via: 'gop' }));
    audit(user.id, 'gop-lo', code, { from: lay.map((x) => `${x.l.code}: ${x.kg} kg`) });
    return { lot: lotRow(one('SELECT * FROM lots WHERE id=?', id)) };
  });
}

// App tự ghi vào lô nguồn số kg còn lại sau khi lấy đi ghép, hoặc sau khi hủy ghép.
function ghiChuyenKg(l, type, via, con, chuyen, vaoLo, role, user, t) {
  const sau = one('SELECT MAX(at) m FROM events WHERE lot_id=? AND void=0', l.id)?.m;
  insert('events', eventObj({ lotId: l.id, role, type, at: [t, sau].filter(Boolean).sort().pop(), data: { kg: String(con), layRa: String(chuyen), vaoLo }, input: {}, user, confirmed: true, via, loc: null }));
  run('UPDATE lots SET updated_at=? WHERE id=?', t, l.id);
}

export function splitLot(id, input, user) {
  if (!canDo(user, 'canMerge')) fail('Khâu của bạn không tách lô.', 403);
  const l = lotRow(one('SELECT * FROM lots WHERE id=?', id));
  if (!l) fail('Không thấy lô.', 404);
  if (l.kind === 'giong') fail('Lô cua giống tính bằng số con, không tách theo kg được.');
  const parts = (input.parts || []).map(num).filter((x) => x != null && x > 0);
  if (parts.length < 2) fail('Cần ít nhất 2 phần, mỗi phần một số kg.');
  if (parts.length > 200) fail('Tối đa 200 phần.');
  if (l.status === 'da-tach') fail(`Lô ${l.code} đã tách rồi. Mở từng phần con để xem hoặc tách tiếp.`);
  if (l.status === 'da-gop') fail(`Lô ${l.code} đã gộp vào lô lớn hơn, không tách được nữa.`);
  if (l.status === 'huy') fail(`Lô ${l.code} đã hủy, không tách được.`);
  const sum = round(parts.reduce((a, b) => a + b, 0), 2);
  const cur = curKg(l);
  if (cur != null && sum - cur > 0.01) fail(`Tổng các phần là ${fmtNum(sum, 2)} kg, nhiều hơn khối lượng của lô (${fmtNum(cur, 2)} kg). Xem lại số kg từng phần.`);
  // Phần chưa chia: mặc định giữ lại thành một phần riêng để không mất kg. Chỉ ghi hao hụt khi người tách chọn rõ.
  const rest = cur != null ? round(cur - sum, 3) : 0;
  const extra = {};
  if (rest > 0.01) {
    if (input.conLai === 'hao-hut') {
      const S = getSettings();
      if (rest > Math.max(cur * (num(S.lossAskPct) ?? 3) / 100, TOL_FLOOR)) extra.lyDoLech = lechReason(input);
      else if (s200(input.lyDoLech)) extra.lyDoLech = s200(input.lyDoLech);
      extra.haoHut = `${fmtNum(rest, 2)} kg`;
    } else parts.push(rest);
  }
  const role = user.kind === 'admin' ? (STAGE[input.role] ? input.role : 'vua') : user.role;
  return tx(() => {
    const t = nowIso(), kids = [];
    for (const kg of parts) {
      const cid = rid('l'), code = newCode();
      insert('lots', { id: cid, code, kind: input.kind === 'thung' ? 'thung' : 'lo', product: l.product, sci: l.sci, kg, owner: l.owner, origin: l.origin, ma_ho: l.maHo, xa: l.xa, ao_id: l.aoId, source: `Tách từ ${l.code}`, status: 'dang-theo-doi', created_by: user.id, created_role: role, created_at: t, updated_at: t, last_role: role });
      insert('lot_links', { parent: l.id, child: cid, kg });
      kids.push({ id: cid, code, kg });
    }
    run("UPDATE lots SET status='da-tach', updated_at=? WHERE id=?", t, l.id);
    const loc = locate(input, user, role);
    if (rest > 0.01 && !extra.haoHut) extra.conLai = `${kids[kids.length - 1].code} (${fmtNum(rest, 2)} kg)`;
    insert('events', eventObj({ lotId: l.id, role, type: 'Tách lô', at: t, data: { thanhLo: kids.map((k) => `${k.code} (${k.kg} kg)`).join(', '), ...extra }, input, user, confirmed: true, loc, via: 'tach' }));
    audit(user.id, 'tach-lo', l.code, { parts });
    return { children: kids, conLai: rest > 0.01 && !extra.haoHut ? kids[kids.length - 1] : null, haoHut: extra.haoHut ? rest : 0 };
  });
}

// Tạo N mã thùng từ một lô, mỗi thùng một tem QR nối về lô.
export function makeBoxes(id, input, user) {
  if (!canDo(user, 'canBox')) fail('Khâu của bạn không tạo tem thùng.', 403);
  const l = lotRow(one('SELECT * FROM lots WHERE id=?', id));
  if (!l) fail('Không thấy lô.', 404);
  if (l.status === 'huy') fail(`Lô ${l.code} đã hủy, không đóng thùng được.`);
  if (l.status === 'da-gop') fail(`Lô ${l.code} đã gộp vào lô lớn hơn. Đóng thùng từ lô gộp.`);
  if (l.kind === 'thung') fail('Mã này là thùng, không chia thùng tiếp được.');
  if (l.kind === 'giong') fail('Lô cua giống không đóng thùng được.');
  const n = Math.round(num(input.n) || 0);
  if (n < 1 || n > 500) fail('Số thùng từ 1 đến 500.');
  // Phần còn lại của lô sau các lần đóng thùng, tách trước đó.
  const cur = curKg(l);
  const kidsKg = all('SELECT c.kg FROM lot_links k JOIN lots c ON c.id=k.child WHERE k.parent=? AND k.lay=0 AND c.status!=?', id, 'huy').reduce((a, c) => a + (num(c.kg) || 0), 0);
  const left = cur != null ? round(cur - kidsKg, 3) : null;
  let kgEach = num(input.kgEach);
  if (kgEach != null && kgEach <= 0) fail('Kg mỗi thùng phải lớn hơn 0.');
  if (kgEach != null && kgEach > MAX_KG) fail('Kg mỗi thùng quá lớn. Xem lại số vừa gõ.');
  if (left != null && left <= 0.01) fail(`Lô ${l.code} đã chia hết ${fmtNum(cur, 2)} kg vào các thùng trước. Nếu còn hàng thì cân lại, ghi khối lượng mới cho lô rồi đóng tiếp.`);
  if (kgEach == null && left != null) kgEach = round(left / n, 2);
  // Đóng nhiều hơn phần còn lại của lô: dừng lại hỏi (xem kgGate).
  const S = getSettings();
  const lech = kgEach != null && left != null ? kgGate(S, left, round(kgEach * n, 3), input, { what: kidsKg > 0 ? 'Phần còn lại của lô' : 'Lô', noLoss: true, label: `${n} thùng cộng lại` }) : {};
  const role = user.kind === 'admin' ? 'goi' : user.role;
  const existing = all('SELECT child FROM lot_links WHERE parent=?', id).length;
  return tx(() => {
    const t = nowIso(), boxes = [];
    const batch = s200(input.batch) || `Thùng lô ${l.code}`;
    for (let i = 1; i <= n; i++) {
      const cid = rid('l'), code = uniqueCode(`${l.code}-T${String(existing + i).padStart(3, '0')}`);
      insert('lots', { id: cid, code, kind: 'thung', product: l.product, sci: l.sci, kg: kgEach, owner: l.owner, origin: l.origin, packer: s200(input.packer) || l.packer, buyer: s200(input.buyer) || l.buyer, source: `Thùng ${existing + i} của lô ${l.code}`, status: 'dang-theo-doi', created_by: user.id, created_role: role, created_at: t, updated_at: t, last_role: role });
      insert('lot_links', { parent: l.id, child: cid, kg: kgEach });
      insert('tags', { id: rid('t'), code, lot_id: cid, batch, created_at: t, assigned_at: t });
      boxes.push({ id: cid, code });
    }
    run("UPDATE lots SET status=CASE WHEN status='dang-theo-doi' THEN 'da-tach' ELSE status END, boxes=COALESCE(boxes,0)+?, updated_at=? WHERE id=?", n, t, l.id);
    const loc = locate(input, user, role);
    insert('events', eventObj({ lotId: l.id, role, type: 'Đóng thùng', at: t, data: { thung: String(n), kg: kgEach != null ? String(round(kgEach * n, 2)) : '', coSo: s200(input.packer) || '', ...lech }, input, user, confirmed: true, loc, via: 'tao-thung' }));
    audit(user.id, 'tao-thung', l.code, { n });
    return { boxes, batch };
  });
}

// Đóng thùng trên điện thoại: chọn hoặc quét các lô nguyên liệu, nhập số thùng, app tạo mã thùng
// và giữ liên kết về từng hộ. Nhiều lô thì gộp trước rồi chia thùng.
export function packBoxes(input, user) {
  if (!canDo(user, 'canBox')) fail('Khâu của bạn không đóng thùng.', 403);
  const ids = [...new Set((input.lotIds || []).map(String))].slice(0, 300);
  if (!ids.length) fail('Chọn hoặc quét ít nhất một lô hàng.');
  const n = Math.round(num(input.n) || 0);
  if (n < 1 || n > 500) fail('Số thùng từ 1 đến 500.');
  const ls = ids.map((i) => lotRow(one('SELECT * FROM lots WHERE id=?', i)));
  if (ls.some((l) => !l)) fail('Có lô không tồn tại.');
  if (ls.some((l) => l.status === 'huy')) fail('Có lô đã hủy.');
  if (ls.some((l) => l.kind === 'thung')) fail('Trong danh sách có mã thùng. Chỉ chọn lô nguyên liệu để đóng thùng.');
  if (ls.some((l) => l.kind === 'giong')) fail('Trong danh sách có lô cua giống. Chỉ chọn lô cua thương phẩm để đóng thùng.');
  if (ls.some((l) => l.status !== 'dang-theo-doi')) fail('Có lô đã gộp hoặc đã chia thùng rồi.');
  return tx(() => {
    let lotId = ids[0];
    if (ids.length > 1) lotId = mergeLots({ ...input, ids, kind: 'lo' }, user, { force: true }).lot.id;
    const r = makeBoxes(lotId, input, user);
    const l = lotRow(one('SELECT * FROM lots WHERE id=?', lotId));
    return { lot: { id: l.id, code: l.code, kg: l.kg }, boxes: r.boxes, batch: r.batch };
  });
}

export function createTagBatch(input, user) {
  const n = Math.round(num(input.n) || 0);
  if (n < 1 || n > 2000) fail('Mỗi đợt từ 1 đến 2000 tem.');
  const name = s200(input.name) || `Tem in sẵn ${todayYmd()}`;
  if (one('SELECT 1 FROM tags WHERE batch=?', name)) fail('Tên đợt đã có, đặt tên khác.');
  return tx(() => {
    const t = nowIso(), codes = [];
    for (let i = 0; i < n; i++) {
      const code = newTagCode();
      insert('tags', { id: rid('t'), code, lot_id: null, batch: name, created_at: t });
      codes.push(code);
    }
    audit(user.id, 'tao-dot-tem', name, { n });
    return { batch: name, n, codes };
  });
}

export function assignTag(code, lotId, user) {
  if (!canDo(user, 'canBox') && !canDo(user, 'canCreate')) fail('Khâu của bạn không gán tem.', 403);
  const t = one('SELECT * FROM tags WHERE code=?', String(code).toUpperCase());
  if (!t) fail('Không thấy tem.', 404);
  if (t.lot_id) fail('Tem này đã gán vào hàng rồi.');
  const l = one('SELECT * FROM lots WHERE id=?', lotId);
  if (!l) fail('Không thấy lô.', 404);
  if (l.status === 'huy') fail('Lô này đã hủy, không gán tem được.');
  run('UPDATE tags SET lot_id=?, assigned_at=? WHERE id=?', lotId, nowIso(), t.id);
  audit(user.id, 'gan-tem', t.code, { lot: l.code });
  return { code: t.code, lot: { id: l.id, code: l.code } };
}

export function confirmEvent(id, user) {
  const e = one('SELECT * FROM events WHERE id=?', id);
  if (!e) fail('Không thấy lần ghi.', 404);
  tx(() => {
    run('UPDATE events SET confirmed=1, confirmed_by=?, confirmed_at=? WHERE id=?', user.id, nowIso(), id);
    if (e.lot_id) run('UPDATE lots SET confirmed=1 WHERE id=?', e.lot_id);
  });
  audit(user.id, 'xac-nhan', id);
  return { ok: true };
}
// Hủy ghép: trả lại cho lô nguồn đúng số kg đã lấy.
function traKgGhep(link, lotGhep, user, t) {
  const src = lotRow(one('SELECT * FROM lots WHERE id=?', link.parent));
  const moc = one("SELECT rowid AS r, id FROM events WHERE lot_id=? AND void=0 AND via='lay-ghep' AND instr(data, ?) > 0 ORDER BY rowid DESC LIMIT 1", src.id, `"vaoLo":"${lotGhep.code}"`);
  const sauDo = moc && all('SELECT data FROM events WHERE lot_id=? AND void=0 AND rowid>?', src.id, moc.r).some((e) => num(parseJson(e.data, {}).kg) != null);
  // Phần còn lại đã được lô khác lấy hết: lô nguồn đang đóng. Mở lại với đúng số kg vừa trả,
  // và đổi lần lấy hết đó thành "lấy một phần" để sau này hủy cũng trả đúng số của nó.
  const het = src.status === 'da-gop';
  if (moc && !sauDo && !het) run('UPDATE events SET void=1, void_reason=? WHERE id=?', `Hủy ghép lô ${lotGhep.code}`, moc.id);
  else {
    const con = round((het ? 0 : curKg(src) ?? 0) + link.kg, 3);
    if (het) run('UPDATE lot_links SET lay=1 WHERE parent=? AND lay=0', src.id);
    ghiChuyenKg(src, TRA_GHEP, 'tra-ghep', con, link.kg, lotGhep.code, user.kind === 'admin' ? (lotGhep.created_role || 'vua') : user.role, user, t);
  }
  run("UPDATE lots SET status=CASE WHEN status='da-gop' THEN 'dang-theo-doi' ELSE status END, updated_at=? WHERE id=?", t, src.id);
}
export function voidEvent(id, reason, user) {
  const e = one('SELECT * FROM events WHERE id=?', id);
  if (!e) fail('Không thấy lần ghi.', 404);
  if (!s200(reason)) fail('Ghi lý do hủy.');
  if (e.void) return { ok: true, already: true };
  const undone = { lots: 0 };
  tx(() => {
    const t = nowIso();
    const lot = e.lot_id ? one('SELECT * FROM lots WHERE id=?', e.lot_id) : null;
    if (laChuyenKg(e)) fail(`Lần này do app ghi khi ghép lô. Muốn trả lại kg thì hủy lần Gộp lô ở lô ${parseJson(e.data, {}).vaoLo || 'ghép'}.`);
    const sauLay = lot && num(parseJson(e.data, {}).kg) != null && one("SELECT data FROM events WHERE lot_id=? AND void=0 AND via IN ('lay-ghep','tra-ghep') AND rowid>(SELECT rowid FROM events WHERE id=?) LIMIT 1", lot.id, id);
    if (sauLay) fail(`Sau lần ghi này, lô ${lot.code} đã lấy kg ghép vào lô ${parseJson(sauLay.data, {}).vaoLo}. Hủy lần ghép đó trước, hoặc dùng mục sửa khối lượng của lô.`);
    const kids = lot ? all("SELECT c.*, k.lay AS mot_phan FROM lot_links k JOIN lots c ON c.id=k.child WHERE k.parent=? AND c.status!='huy'", lot.id) : [];
    const busy = (c) => one('SELECT COUNT(*) n FROM events WHERE lot_id=? AND void=0', c.id).n > 0 || one("SELECT COUNT(*) n FROM lot_links k JOIN lots x ON x.id=k.child WHERE k.parent=? AND x.status!='huy'", c.id).n > 0;
    if (lot && e.via === 'gop') {
      // Hủy gộp lô: lô gộp bị hủy, các lô nguồn trở lại "đang theo dõi".
      if (kids.length) fail(`Lô ${lot.code} đã đóng thùng hoặc gộp tiếp. Hủy các bước sau trước rồi mới hủy gộp.`);
      const others = one('SELECT COUNT(*) n FROM events WHERE lot_id=? AND void=0 AND id!=?', lot.id, id).n;
      if (others) fail(`Lô gộp ${lot.code} còn ${others} lần ghi khác. Hủy các lần ghi đó trước rồi mới hủy gộp.`);
      for (const p of all('SELECT parent, kg, lay FROM lot_links WHERE child=?', lot.id)) {
        if (p.lay) traKgGhep(p, lot, user, t);
        else run("UPDATE lots SET status='dang-theo-doi', updated_at=? WHERE id=? AND status='da-gop'", t, p.parent);
      }
      run('DELETE FROM lot_links WHERE child=?', lot.id);
      run("UPDATE lots SET status='huy', updated_at=? WHERE id=?", t, lot.id);
      undone.lots = 1;
    } else if (lot && (e.via === 'tao-thung' || e.via === 'tach')) {
      // Hủy đóng thùng, hủy tách lô: các thùng, phần của lần đó bị hủy; lô trở lại để chia lại.
      const mine = kids.filter((c) => c.created_at === e.at);
      const used = mine.filter(busy);
      if (used.length) fail(`${used.slice(0, 3).map((c) => c.code).join(', ')} đã có lần ghi hoặc đã gộp vào lô khác. Hủy các bước sau trước.`);
      for (const c of mine) {
        run("UPDATE lots SET status='huy', updated_at=? WHERE id=?", t, c.id);
        run('DELETE FROM lot_links WHERE parent=? AND child=?', lot.id, c.id);
      }
      const left = kids.filter((c) => !c.mot_phan).length - mine.length;
      run('UPDATE lots SET status=?, boxes=?, updated_at=? WHERE id=?', left ? lot.status : 'dang-theo-doi', e.via === 'tao-thung' ? (Math.max(0, (lot.boxes || 0) - mine.length) || null) : lot.boxes, t, lot.id);
      undone.lots = mine.length;
    }
    // Lần ghi tạo lô: chỉ hủy được khi lô chưa đi tiếp. Nếu không, hàng vẫn chạy trong sổ mà mất gốc (mua của ai, bao nhiêu kg).
    if (lot && !e.via && !parentsOf(lot.id).length && one('SELECT id FROM events WHERE lot_id=? ORDER BY rowid LIMIT 1', lot.id)?.id === id) {
      if (kids.length) fail(`Lô ${lot.code} đã gộp hoặc đóng thùng. Hủy các bước sau trước rồi mới hủy lần ghi tạo lô.`);
      const after = one('SELECT COUNT(*) n FROM events WHERE lot_id=? AND void=0 AND id!=?', lot.id, id).n;
      if (after) fail(`Lô ${lot.code} còn ${after} lần ghi sau lần tạo lô. Hủy các lần ghi đó trước rồi mới hủy lần ghi tạo lô.`);
    }
    if (lot?.kind === 'giong' && !e.via && giongDaTha(lot.code) > 0) fail(`Đã có hộ ghi thả giống từ lô ${lot.code}. Hủy các lần thả giống đó trước.`);
    run('UPDATE events SET void=1, void_reason=? WHERE id=?', s200(reason), id);
    // Lô gốc không còn lần ghi nào: hủy luôn lô để khối lượng của nó không còn nằm trong sổ.
    if (lot && !undone.lots) {
      const left = one('SELECT COUNT(*) n FROM events WHERE lot_id=? AND void=0', lot.id).n;
      if (!left && !parentsOf(lot.id).length) {
        if (kids.length) fail(`Lô ${lot.code} đã gộp hoặc đóng thùng. Hủy các bước sau trước rồi mới hủy lần ghi tạo lô.`);
        run("UPDATE lots SET status='huy', updated_at=? WHERE id=?", t, lot.id);
        undone.lots = 1;
      }
    }
  });
  audit(user.id, 'huy-lan-ghi', id, { reason, ...(undone.lots ? { huyLo: undone.lots } : {}) });
  return { ok: true, huyLo: undone.lots };
}

// Công ty ghi kết quả kiểm soát một lô (đã đối chiếu sản lượng, chứng từ).
// Công ty đính chính khối lượng của lô (gõ nhầm, cân lại). Không sửa đè số lúc tạo:
// ghi một lần ghi mới có số cũ, số mới và lý do, để sổ kiểm soát còn thấy.
export function adjustKg(lotId, input, user) {
  if (user.kind !== 'admin') fail('Chỉ tài khoản công ty sửa khối lượng của lô.', 403);
  const l = lotRow(one('SELECT * FROM lots WHERE id=?', lotId));
  if (!l) fail('Không thấy lô.', 404);
  if (l.status === 'huy') fail('Lô đã hủy, không sửa khối lượng được.');
  if (l.kind === 'giong') fail('Lô cua giống tính bằng số con, không có khối lượng để sửa.');
  const kg = num(input.kg);
  if (!(kg > 0)) fail('Khối lượng phải lớn hơn 0.');
  if (kg > MAX_KG) fail(`Khối lượng quá lớn (trên ${MAX_KG} kg). Kiểm tra lại số.`);
  const cur = curKg(l);
  if (cur != null && Math.abs(kg - cur) < 0.005) return { changed: false };
  const why = s200(input.lyDo);
  if (why.length < 2) fail('Ghi lý do sửa khối lượng (ví dụ: gõ nhầm lúc tạo lô, cân lại).');
  // Giờ đính chính không sớm hơn lần ghi gần nhất của lô (máy ghi trước đó có thể chạy nhanh), để số đính chính là số hiện tại.
  const lastAt = one('SELECT MAX(at) m FROM events WHERE lot_id=? AND void=0', l.id)?.m;
  const at = [nowIso(), lastAt].filter(Boolean).sort().pop();
  const e = eventObj({ lotId: l.id, role: 'xk', type: SUA_KG, at, data: { kg: String(round(kg, 2)), kgTruoc: String(cur ?? 0), lyDoLech: why }, input: {}, user, confirmed: true, via: 'sua-kg', loc: null });
  insert('events', e);
  audit(user.id, 'sua-kg', l.code, { tu: cur, thanh: kg, lyDo: why });
  return { changed: true, event: eventRow(one('SELECT * FROM events WHERE id=?', e.id)) };
}

export function controlSign(lotId, input, user) {
  if (user.kind !== 'admin') fail('Chỉ tài khoản công ty ghi kiểm soát.', 403);
  const l = lotRow(one('SELECT * FROM lots WHERE id=?', lotId));
  if (!l) fail('Không thấy lô.', 404);
  if (l.kind === 'giong') fail('Lô cua giống không nằm trong sổ sản lượng.');
  const ketQua = input.ketQua === 'chua-dat' ? 'Chưa đạt' : 'Đạt';
  const note = s200(input.ghiChu);
  if (ketQua === 'Chưa đạt' && note.length < 2) fail('Ghi rõ điểm chưa đạt.');
  const t = nowIso();
  const e = eventObj({ lotId: l.id, role: 'xk', type: KIEM_SOAT, at: t, data: { ketQua, ...(note ? { ghiChu: note } : {}) }, input: {}, user, confirmed: true, via: 'kiem-soat', loc: null });
  insert('events', e);
  audit(user.id, 'kiem-soat', l.code, { ketQua });
  return { event: eventRow(one('SELECT * FROM events WHERE id=?', e.id)) };
}

// Phiếu ngày: thu mua tại hộ → đóng thùng tại đại lý → giao khách, lưu một lần.
export function parseRange(s, max) {
  const o = new Set();
  String(s || '').split(/[,; ]+/).forEach((p) => {
    const m = p.match(/^(\d+)(?:-(\d+))?$/);
    if (!m) return;
    const a = +m[1], b = m[2] ? +m[2] : a;
    for (let i = Math.min(a, b); i <= Math.max(a, b) && i - Math.min(a, b) < 1000; i++) if (i >= 1 && i <= max) o.add(i);
  });
  return [...o];
}
// Phiếu ngày: mỗi thùng lấy bao nhiêu kg từ từng dòng thu mua, sao cho không dòng nào bị lấy quá số đã mua.
// Thùng ít nguồn chia trước, thùng nhiều nguồn chia theo phần còn lại của từng dòng.
function chiaPhieu(dong, kgOf) {
  const con = { ...kgOf }, out = {};
  for (const d of [...dong].sort((a, b) => a.src.length - b.src.length || a.i - b.i)) {
    const kg = d.kg ?? d.src.reduce((a, k) => a + kgOf[k], 0), co = d.src.map((k) => Math.max(0, con[k]));
    const phan = chiaKg(kg, co.some((x) => x > 0) ? co : d.src.map((k) => kgOf[k]));
    out[d.i] = {};
    d.src.forEach((k, j) => { out[d.i][k] = phan[j]; con[k] = round(con[k] - phan[j], 3); });
  }
  return out;
}
export function savePhieu(P, user) {
  if (!P || !/^\d{4}-\d\d-\d\d$/.test(P.date || '')) fail('Chọn ngày phiếu.');
  const thu = (P.thu || []).map((r, i) => ({ ...r, i: i + 1, maHo: String(r.maHo || '').trim().toUpperCase().replace(/\s+/g, ''), kgN: num(r.kg) }));
  const rows = thu.filter((r) => r.maHo && r.kgN > 0);
  if (!rows.length) fail('Phiếu chưa có dòng thu mua nào có mã hộ và kg.');
  const bad = thu.find((r) => r.maHo && !(r.kgN > 0) && String(r.kg ?? '').trim() !== '');
  if (bad) fail(`Dòng ${bad.i}: kg phải là số lớn hơn 0.`);
  if (thu.length > 2000) fail('Tối đa 2000 dòng thu mua.');
  const S = getSettings();
  const big = rows.find((r) => r.kgN > MAX_KG);
  if (big) fail(`Dòng ${big.i}: khối lượng quá lớn. Xem lại số kg.`);
  // Sản lượng đóng thùng không được nhiều hơn sản lượng thu mua của các dòng đem đóng.
  const kgOf = Object.fromEntries(rows.map((r) => [r.i, r.kgN]));
  const dong = (P.dong || []).map((r, i) => ({ i: i + 1, src: parseRange(r.tu, thu.length).filter((k) => kgOf[k] != null), kg: num(r.kg), raw: r.kg })).filter((d) => d.src.length);
  const uses = {};
  for (const d of dong) for (const k of d.src) uses[k] = (uses[k] || 0) + 1;
  const badBox = dong.find((d) => (d.kg != null && d.kg <= 0) || (d.kg == null && String(d.raw ?? '').trim() !== ''));
  if (badBox) fail(`Thùng ${badBox.i}: kg phải là số lớn hơn 0.`);
  const shared = dong.find((d) => d.kg == null && d.src.some((k) => uses[k] > 1));
  if (shared) fail(`Thùng ${shared.i}: dòng thu mua đem đóng nhiều thùng thì phải ghi kg của từng thùng.`);
  const srcKg = round(Object.keys(uses).reduce((a, k) => a + kgOf[k], 0), 3);
  const boxKg = round(dong.reduce((a, d) => a + (d.kg ?? d.src.reduce((x, k) => x + kgOf[k], 0)), 0), 3);
  if (dong.length && boxKg - srcKg > Math.max(srcKg * (num(S.kgTolerancePct) ?? 0.5) / 100, TOL_FLOOR)) fail(`Tổng kg các thùng (${fmtNum(boxKg, 2)} kg) nhiều hơn tổng kg thu mua của các dòng đem đóng (${fmtNum(srcKg, 2)} kg). Xem lại kg từng thùng.`);
  // Tiền: lái (hoặc công ty) trả cho hộ; khách trả cho công ty. Lỗi giá báo kèm số dòng.
  const laiName = s200(P.lai) || S.company || 'Công ty';
  const muaData = (r) => {
    const d = { tuHo: r.maHo, kg: String(r.kgN), ...(P.lai ? { maLai: String(P.lai).slice(0, 60) } : {}), ...(r.loai ? { loai: s200(r.loai) } : {}) };
    // Lái mua hộ cho đại lý hoặc công ty và được hoa hồng: bên nhờ mua là bên trả tiền hộ.
    if (s200(P.muaHo)) Object.assign(d, { muaHo: s200(P.muaHo), ...(s200(P.hoaHong) ? { hhGia: s200(P.hoaHong) } : {}) });
    else if (s200(P.hoaHong)) fail('Phiếu có hoa hồng của lái nhưng chưa ghi lái mua hộ cho ai.');
    const g = num(r.gia) ?? num(P.giaMua);
    if (g != null) Object.assign(d, { gia: String(g), traNgay: r.tra || (num(r.daTra) != null ? '' : 'du'), ...(num(r.daTra) != null ? { daTra: String(num(r.daTra)) } : {}) });
    try { return applyMoney('lai', 'Mua tại ao', cleanData('lai', 'Mua tại ao', d), laiName, S); } catch (e) { fail(`Dòng ${r.i} (hộ ${r.maHo}): ${e.message}`); }
  };
  const xkType = P.thiTruong === 'xuat-khau' ? 'Xuất khẩu' : 'Giao khách trong nước';
  const gio = (g, d) => (/^\d\d:\d\d$/.test(g || '') ? g : d);
  const at = (g) => `${P.date}T${g}:00+07:00`;
  const dd = ymd6(P.date);
  const pcode = randCode(3);
  const muas = Object.fromEntries(rows.map((r) => [r.i, muaData(r)]));
  return tx(() => {
    const t = nowIso(), hoId = {}, pid = rid('p'), an = hoAn();
    for (const r of rows) {
      const id = rid('l');
      hoId[r.i] = id;
      const xa = String(r.xa || '').trim();
      const ao = one("SELECT * FROM places WHERE kind='ao' AND ma_ho=?", r.maHo);
      // Mã lô từ phiếu có mã hộ cho dễ nhận. Hộ không đồng ý công khai thì mã lô không mang mã hộ.
      insert('lots', { id, code: uniqueCode(`${codePrefix()}-${dd}-${an.has(r.maHo) ? `${pcode}-${String(r.i).padStart(3, '0')}` : r.maHo.replace(/[^A-Z0-9]/g, '').slice(0, 10)}`), kind: 'ho', product: S.product, sci: S.sci, kg: r.kgN, ma_ho: r.maHo, xa: xa || ao?.xa || null, ao_id: ao?.id || null, source: `Hộ ${r.maHo}${xa ? ', ' + xa : ''}`, owner: S.company || null, origin: S.origin, status: 'dang-theo-doi', phieu_id: pid, created_by: user.id, created_role: 'lai', created_at: t, updated_at: t, last_role: 'lai' });
      const loc = ao ? { lat: ao.lat, lng: ao.lng, gps: 'diem', place_id: ao.id, place_code: ao.code, place_name: ao.name } : { place_name: xa ? xaLabel(xa).replace(/^x/, 'X') : null };
      insert('events', eventObj({ lotId: id, role: 'lai', type: 'Mua tại ao', at: at(gio(r.gio, '08:00')), data: muas[r.i], input: {}, user, confirmed: true, via: 'phieu', loc }));
    }
    const pk = P.daiLy ? one('SELECT * FROM places WHERE name=?', String(P.daiLy).trim()) : null;
    const pkLoc = pk ? { lat: pk.lat, lng: pk.lng, gps: 'diem', place_id: pk.id, place_code: pk.code, place_name: pk.name } : { place_name: s200(P.daiLy) || null };
    const boxes = [], used = new Set(), phanBo = chiaPhieu(dong, kgOf);
    (P.dong || []).forEach((r, i) => {
      const src = parseRange(r.tu, thu.length).map((k) => hoId[k]).filter(Boolean);
      if (!src.length) return;
      const lay = phanBo[i + 1] || {}, dongCua = Object.fromEntries(Object.entries(hoId).map(([k, v]) => [v, k]));
      src.forEach((s) => used.add(s));
      const kg = num(r.kg) ?? round(src.reduce((a, sid) => a + (num(one('SELECT kg FROM lots WHERE id=?', sid).kg) || 0), 0), 2);
      const id = rid('l'), code = uniqueCode(`${codePrefix()}-${dd}-${pcode}-T${String(boxes.length + 1).padStart(3, '0')}`);
      insert('lots', { id, code, kind: 'thung', product: S.product, sci: S.sci, kg, packer: s200(P.daiLy) || null, buyer: s200(P.khach) || null, owner: S.company || null, origin: S.origin, source: `Thùng đóng tại ${s200(P.daiLy) || 'đại lý'}`, status: 'dang-theo-doi', phieu_id: pid, created_by: user.id, created_role: 'goi', created_at: t, updated_at: t, last_role: 'goi' });
      for (const s of src) insert('lot_links', { parent: s, child: id, kg: lay[dongCua[s]] ?? null });
      insert('events', eventObj({ lotId: id, role: 'goi', type: 'Đóng thùng', at: at(gio(P.gioDong, '12:00')), data: { coSo: s200(P.daiLy), kg: String(kg), thung: '1' }, input: {}, user, confirmed: true, via: 'phieu', loc: pkLoc }));
      insert('tags', { id: rid('t'), code, lot_id: id, batch: `Phiếu ngày ${P.date.split('-').reverse().join('/')} (${pcode})`, created_at: t, assigned_at: t });
      boxes.push({ id, code, kg });
    });
    for (const s of used) run("UPDATE lots SET status='da-gop' WHERE id=?", s);
    let xuat = null;
    if (s200(P.khach) && boxes.length) {
      const xid = rid('l'), kg = round(boxes.reduce((a, b) => a + (num(b.kg) || 0), 0), 2);
      const code = uniqueCode(`${codePrefix()}-${dd}-${pcode}-GK`);
      insert('lots', { id: xid, code, kind: 'xuat', product: S.product, sci: S.sci, kg, boxes: boxes.length, buyer: s200(P.khach), packer: s200(P.daiLy) || null, owner: S.company || null, origin: S.origin, source: `Giao ${s200(P.khach)}`, status: 'dang-theo-doi', phieu_id: pid, created_by: user.id, created_role: 'xk', created_at: t, updated_at: t, last_role: 'xk' });
      for (const b of boxes) { insert('lot_links', { parent: b.id, child: xid, kg: b.kg }); run("UPDATE lots SET status='da-gop' WHERE id=?", b.id); }
      const gk = { giaoCho: s200(P.khach), kg: String(kg), thung: String(boxes.length) };
      if (xkType === 'Xuất khẩu') { if (s200(P.nuocNhap)) gk.nuocNhap = s200(P.nuocNhap); if (s200(P.cuaKhau)) gk.cuaKhau = s200(P.cuaKhau); }
      if (num(P.giaBan) != null) Object.assign(gk, { gia: String(num(P.giaBan)), loaiTien: xkType === 'Xuất khẩu' ? String(P.loaiTien || 'VND') : 'VND', ...(num(P.tiGia) != null ? { tiGia: String(num(P.tiGia)) } : {}), traNgay: P.traBan || (num(P.daTraBan) != null ? '' : 'no'), ...(num(P.daTraBan) != null ? { daTra: String(num(P.daTraBan)) } : {}) });
      let gkData;
      try { gkData = applyMoney('xk', xkType, cleanData('xk', xkType, gk), S.company || 'Công ty', S); } catch (e) { fail(`Giao khách: ${e.message}`); }
      insert('events', eventObj({ lotId: xid, role: 'xk', type: xkType, at: at(gio(P.gioGiao, '14:00')), data: gkData, input: {}, user, confirmed: true, via: 'phieu', loc: pkLoc }));
      xuat = { id: xid, code };
    }
    const result = { rows: rows.length, boxes: boxes.map((b) => b.code), xuat: xuat?.code || null, unused: rows.filter((r) => !used.has(hoId[r.i])).map((r) => r.i), kgMua: srcKg, kgThung: boxKg, haoHut: dong.length ? round(srcKg - boxKg, 2) : 0 };
    insert('phieu', { id: pid, code: pcode, date: P.date, data: P, result, by_user: user.id, created_at: t });
    audit(user.id, 'luu-phieu', pid, result);
    return { id: pid, ...result };
  });
}

