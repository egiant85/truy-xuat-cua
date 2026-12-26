// Tiền hàng: giá, thành tiền, loại tiền, tỉ giá, trả tiền, công nợ, bảng giá.
// Khâu trong nước chỉ dùng tiền Việt (đồng). Việc xuất khẩu, nhập khẩu được chọn loại tiền và nhập tỉ giá.
// Tiền là thông tin nội bộ: không lên trang công khai, không vào tệp nạp cổng.
import ExcelJS from 'exceljs';
import { one, all, insert, run, tx, audit, getSettings, eventRow, KHUC } from './db.js';
import { STAGE, STAGES, evDef, stageName, TRA_NGAY, LOAI_CUA } from './stages.js';
import { num, round, nowIso, normIso, rid, todayYmd, fmtNum, UserError } from './util.js';
import { ancestors, descendants } from './trace.js';

const fail = (m, s) => { throw new UserError(m, s); };
const s200 = (v) => (v == null ? '' : String(v).trim().slice(0, 200));
export const decOf = (cur) => (cur === 'VND' ? 0 : 2);
export const curName = (cur) => (cur === 'VND' ? 'đ' : cur);
// Tiền Việt không có số lẻ; ngoại tệ luôn hiện đủ 2 số lẻ (327,70 USD).
export const fmtMoney = (x, cur) => `${cur === 'VND' ? fmtNum(x, 0) : Number(x).toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${curName(cur)}`;

export function currencies(S = getSettings()) {
  const out = (Array.isArray(S.currencies) ? S.currencies : []).filter((c) => c && /^[A-Z]{3}$/.test(c.code));
  if (!out.find((c) => c.code === 'VND')) out.unshift({ code: 'VND', name: 'Đồng Việt Nam', rate: 1 });
  return out;
}
export function cleanCurrencies(list) {
  const seen = new Set();
  const out = [{ code: 'VND', name: 'Đồng Việt Nam', rate: 1, date: '' }];
  seen.add('VND');
  for (const c of Array.isArray(list) ? list : []) {
    const code = String(c?.code || '').trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(code) || seen.has(code)) continue;
    seen.add(code);
    const rate = num(c.rate);
    out.push({ code, name: s200(c.name).slice(0, 40) || code, rate: rate > 0 ? rate : null, date: /^\d{4}-\d\d-\d\d$/.test(c.date || '') ? c.date : rate > 0 ? todayYmd() : '' });
  }
  return out.slice(0, 12);
}

// Các việc có tiền (để hiện bảng giá).
export function moneyEvents() {
  const out = [];
  for (const st of STAGES) for (const ev of st.evs) if (ev.money) out.push({ role: st.id, stage: st.name, ev: ev.name, side: ev.money.side, fx: !!ev.money.fx });
  return out;
}

// Tên bên ghi trong sổ tiền. Công ty (xưởng) ghi thì là tên công ty.
export function whoOf(user, role, S = getSettings(), input = {}) {
  if (user.kind === 'admin') return s200(input.byName) || S.company || 'Công ty';
  if (role === 'xk') return S.company || user.name;
  return user.name;
}

// Tính tiền cho một lần ghi mua bán. data đã qua bước làm sạch ô. Trả về data có thêm
// thành tiền, quy ra đồng, bên trả, bên nhận. Không ghi giá thì bỏ các ô tiền.
// Hoa hồng mua hộ: gõ số là số đồng cho 1 kg (5.000); gõ kèm dấu % là phần trăm tiền hàng (2%).
export function parseHh(v) {
  const t = String(v ?? '').replace(/\s/g, '');
  if (!t) return null;
  if (!/^\d[\d.,]*%?$/.test(t)) return { bad: true };
  if (t.endsWith('%')) { const pt = num(t.slice(0, -1)); return pt > 0 && pt <= 100 ? { pt } : { bad: true }; }
  const gia = num(t);
  return gia > 0 ? { gia } : { bad: true };
}

export function applyMoney(role, type, data, who, S = getSettings()) {
  const m = evDef(role, type)?.money;
  if (!m) return data;
  const out = { ...data };
  // Mua hộ: bên nhờ mua là bên trả tiền hàng; người ghi chỉ trả thay và được hoa hồng.
  const muaHo = m.agent ? s200(out.muaHo).slice(0, 80) : '';
  const hh = m.agent ? parseHh(out.hhGia) : null;
  for (const k of ['muaHo', 'hhGia', 'hoaHong', 'traThay']) delete out[k];
  if (hh?.bad) fail('Hoa hồng: gõ số đồng cho 1 kg (ví dụ 5.000) hoặc phần trăm tiền hàng (ví dụ 2%).');
  if (hh && !muaHo) fail('Hoa hồng chỉ ghi khi mua hộ bên khác. Nhập tên bên nhờ mua, hoặc bỏ trống ô hoa hồng.');
  if (muaHo && muaHo.toLowerCase() === String(who || '').toLowerCase()) fail('Bên nhờ mua phải khác người ghi. Tự mua thì chọn "Tôi tự mua".');
  const agentData = (tien) => {
    if (!muaHo) return {};
    const o = { muaHo, traThay: who };
    if (hh) {
      const kgH = num(out.kg);
      if (hh.gia && !(kgH > 0)) fail('Nhập khối lượng (kg) để tính hoa hồng.');
      if (hh.pt && tien == null) fail('Hoa hồng theo phần trăm cần có giá để tính. Nhập giá, hoặc gõ hoa hồng theo số đồng cho 1 kg.');
      o.hhGia = hh.pt ? `${fmtNum(hh.pt, 2)}%` : String(hh.gia);
      o.hoaHong = String(hh.pt ? round(tien * hh.pt / 100, 0) : round(kgH * hh.gia, 0));
    }
    return o;
  };
  const gia = num(out.gia);
  if (gia == null) {
    if (num(out.daTra) > 0 || out.traNgay === 'mot-phan') fail('Nhập giá để tính số tiền.');
    for (const k of ['loaiTien', 'tiGia', 'traNgay', 'daTra']) delete out[k];
    return Object.assign(out, agentData(null));
  }
  if (!(gia > 0)) fail('Giá phải lớn hơn 0.');
  const asked = String(out.loaiTien || 'VND').trim().toUpperCase();
  if (!m.fx && asked !== 'VND') fail(`${type} là mua bán trong nước, chỉ dùng tiền Việt (đồng).`);
  const cur = m.fx ? asked : 'VND';
  if (!currencies(S).find((c) => c.code === cur)) fail(`Loại tiền ${cur} chưa có. Công ty thêm ở mục Tiền hàng.`);
  let rate = 1;
  if (cur !== 'VND') {
    rate = num(out.tiGia);
    if (!(rate > 0)) fail(`Nhập tỉ giá: 1 ${cur} bằng bao nhiêu đồng.`);
  }
  const kg = num(out.kg);
  if (!(kg > 0)) fail('Nhập khối lượng (kg) để tính thành tiền.');
  const d = decOf(cur);
  const tien = round(kg * gia, d);
  let tra = out.traNgay || '';
  let daTra = out.daTra == null || out.daTra === '' ? null : num(out.daTra);
  if (tra && !TRA_NGAY[tra]) fail('Chọn Trả đủ, Trả một phần hoặc Ghi nợ.');
  if (!tra) tra = daTra == null ? 'no' : daTra >= tien ? 'du' : daTra > 0 ? 'mot-phan' : 'no';
  if (tra === 'du') daTra = tien;
  else if (tra === 'no') daTra = 0;
  else {
    if (!(daTra > 0)) fail('Trả một phần: nhập số tiền đã trả.');
    if (daTra - tien > 1e-9) fail(`Số đã trả lớn hơn thành tiền (${fmtMoney(tien, cur)}).`);
    if (Math.abs(daTra - tien) < 1e-9) tra = 'du';
  }
  let party = String(out[m.party] || '').trim();
  if (m.party === 'tuHo') party = party.toUpperCase();
  const partyName = party ? (m.prefix || '') + party : 'Chưa ghi tên';
  Object.assign(out, {
    gia: String(gia), loaiTien: cur, traNgay: tra, daTra: String(round(daTra, d)),
    tien: String(tien), tienVnd: String(round(tien * rate, 0)),
    nguoiTra: m.side === 'mua' ? (muaHo || who) : partyName,
    nguoiNhan: m.side === 'mua' ? partyName : who,
  }, agentData(tien));
  if (cur === 'VND') delete out.tiGia; else out.tiGia = String(rate);
  return out;
}

// ---------- sổ công nợ ----------
// Mỗi lần ghi mua bán là một dòng (ghi nhiều thùng cùng lúc vẫn là một dòng).
export function moneyRows({ status = '', q = '', from = '', to = '', grp = '', byUser = '', limit = 1000 } = {}) {
  const cond = ["e.void=0", "(e.data LIKE '%\"tien\":%' OR e.data LIKE '%\"hoaHong\":%')"], args = [];
  // Dòng hoa hồng mua hộ dùng mã của lần ghi gốc kèm đuôi ":hh" (để ghi trả hoa hồng riêng).
  const base = grp.replace(/:hh$/, '');
  // Sổ của công ty: đọc hết rồi mới lọc theo ngày, để ghép được lần bên bán và bên mua cùng ghi.
  const pairing = !grp && !byUser;
  if (!pairing && from) { cond.push('e.at>=?'); args.push(from); }
  if (!pairing && to) { cond.push('e.at<=?'); args.push(to); }
  if (grp) { cond.push('COALESCE(e.grp, e.id)=?'); args.push(base); }
  if (byUser) { cond.push('e.by_user=?'); args.push(byUser); }
  const evs = all(`SELECT e.*, e.rowid AS rid, l.code AS lot_code FROM events e LEFT JOIN lots l ON l.id=e.lot_id WHERE ${cond.join(' AND ')} ORDER BY e.at DESC, e.saved_at DESC, e.rowid DESC LIMIT 20000`, ...args);
  const groups = new Map();
  for (const r of evs) {
    const e = eventRow(r);
    const g = groups.get(e.grp);
    if (g) { if (r.lot_code) g.codes.push(r.lot_code); if (e.lotId) g.lotIds.push(e.lotId); continue; }
    groups.set(e.grp, { e, rid: r.rid, codes: r.lot_code ? [r.lot_code] : [], lotIds: e.lotId ? [e.lotId] : [] });
  }
  const keys = [...groups.keys()];
  const pays = {};
  for (let i = 0; i < keys.length; i += KHUC / 2) {
    const part = keys.slice(i, i + KHUC / 2).flatMap((k) => [k, k + ':hh']);
    for (const p of all(`SELECT p.*, u.name AS by_name FROM payments p LEFT JOIN users u ON u.id=p.by_user WHERE p.void=0 AND p.grp IN (${part.map(() => '?').join(',')}) ORDER BY p.at`, ...part)) {
      (pays[p.grp] ||= []).push({ id: p.id, amount: p.amount, at: p.at, method: p.method, note: p.note, by: p.by_name, payer: p.payer || '' });
    }
  }
  const qq = q.trim().toLowerCase();
  let rows = [];
  for (const [g, { e, rid: seq, codes, lotIds }] of groups) {
    const d = e.data, cur = d.loaiTien || 'VND', dec = decOf(cur);
    codes.sort();
    if (d.tien != null) {
      const tien = num(d.tien) || 0, dau = num(d.daTra) || 0;
      const them = round((pays[g] || []).reduce((a, p) => a + p.amount, 0), dec);
      const daTra = round(dau + them, dec);
      const conLai = Math.max(0, round(tien - daTra, dec));
      const rate = cur === 'VND' ? 1 : num(d.tiGia) || 0;
      rows.push({
        grp: g, at: e.at, role: e.role, stage: stageName(e.role), type: e.type, side: evDef(e.role, e.type)?.money?.side || '',
        codes, kg: num(d.kg), loai: d.loai || '', gia: num(d.gia), cur, tiGia: cur === 'VND' ? null : rate,
        tien, tienVnd: num(d.tienVnd) || round(tien * rate, 0), daTraDau: dau, daTra, conLai, conLaiVnd: round(conLai * rate, 0),
        traNgay: conLai <= 0 ? 'du' : daTra > 0 ? 'mot-phan' : 'no',
        nguoiTra: d.nguoiTra || '', nguoiNhan: d.nguoiNhan || '', traThay: d.traThay || '', by: e.by, byUser: e.byUser, payments: pays[g] || [],
        confirmed: e.confirmed, lotIds, seq, // seq: thứ tự lưu, để xếp các lần ghi trùng giờ
      });
    }
    // Hoa hồng mua hộ: bên nhờ mua trả cho người mua hộ. Là một khoản riêng, trả riêng.
    const hhAmt = num(d.hoaHong);
    if (hhAmt > 0) {
      const ps = pays[g + ':hh'] || [];
      const daTra = round(ps.reduce((a, p) => a + p.amount, 0), 0);
      const conLai = Math.max(0, round(hhAmt - daTra, 0));
      rows.push({
        grp: g + ':hh', hh: true, hhGia: d.hhGia || '', at: e.at, role: e.role, stage: stageName(e.role), type: 'Hoa hồng mua hộ', side: 'hh',
        codes, kg: num(d.kg), loai: d.loai || '', gia: /%$/.test(d.hhGia || '') ? null : num(d.hhGia), cur: 'VND', tiGia: null,
        tien: hhAmt, tienVnd: hhAmt, daTraDau: 0, daTra, conLai, conLaiVnd: conLai,
        traNgay: conLai <= 0 ? 'du' : daTra > 0 ? 'mot-phan' : 'no',
        nguoiTra: d.muaHo || '', nguoiNhan: d.traThay || '', traThay: '', by: e.by, byUser: e.byUser, payments: ps,
        confirmed: e.confirmed, lotIds: [], seq,
      });
    }
  }
  if (grp) rows = rows.filter((r) => r.grp === grp);
  if (pairing) {
    pairRows(rows);
    // Lần bên mua ghi lại đã ghép vào dòng của bên bán: không tính thành dòng riêng, không cộng vào tổng.
    rows = rows.filter((r) => !r.ghepVao);
    if (from) rows = rows.filter((r) => r.at >= from);
    if (to) rows = rows.filter((r) => r.at <= to);
  }
  for (const r of rows) delete r.lotIds;
  if (status === 'no') rows = rows.filter((r) => r.conLai > 0);
  if (status === 'du') rows = rows.filter((r) => r.conLai <= 0);
  if (qq) rows = rows.filter((r) => [r.nguoiTra, r.nguoiNhan, r.traThay, r.type, r.loai, ...r.codes, ...r.payments.map((p) => p.payer)].some((x) => String(x || '').toLowerCase().includes(qq)));
  rows = rows.slice(0, limit);
  // Tổng theo cặp bên trả → bên nhận, theo loại tiền.
  const sums = new Map();
  for (const r of rows) {
    const k = `${r.nguoiTra}|${r.nguoiNhan}|${r.cur}|${r.hh ? 'hh' : ''}`;
    const x = sums.get(k) || { nguoiTra: r.nguoiTra, nguoiNhan: r.nguoiNhan, cur: r.cur, hh: !!r.hh, n: 0, kg: 0, tien: 0, daTra: 0, conLai: 0, conLaiVnd: 0, grps: [] };
    x.n++; x.kg = round(x.kg + (r.kg || 0), 3); x.tien = round(x.tien + r.tien, decOf(r.cur)); x.daTra = round(x.daTra + r.daTra, decOf(r.cur));
    x.conLai = round(x.conLai + r.conLai, decOf(r.cur)); x.conLaiVnd += r.conLaiVnd;
    if (r.conLai > 0) x.grps.push(r.grp);
    sums.set(k, x);
  }
  // Tổng tiền hàng theo loại tiền; hoa hồng mua hộ tính riêng, không cộng vào tiền hàng.
  const totals = {};
  const hhTotal = { n: 0, tien: 0, daTra: 0, conLai: 0 };
  for (const r of rows) {
    if (r.hh) { hhTotal.n++; hhTotal.tien += r.tien; hhTotal.daTra += r.daTra; hhTotal.conLai += r.conLai; continue; }
    const t = (totals[r.cur] ||= { cur: r.cur, tien: 0, daTra: 0, conLai: 0 });
    t.tien = round(t.tien + r.tien, decOf(r.cur)); t.daTra = round(t.daTra + r.daTra, decOf(r.cur)); t.conLai = round(t.conLai + r.conLai, decOf(r.cur));
  }
  // Các khoản một bên trả thay bên khác: người mua hộ trả lúc cân mua, hoặc bên khác trả thẳng khi ghi trả tiền.
  // App chỉ liệt kê để hai bên tự hoàn lại hoặc cấn trừ, không tự trừ vào khoản nợ nào khác.
  const thay = new Map();
  const addThay = (ai, cho, nhan, cur, amount) => {
    if (!ai || !(amount > 0)) return;
    const k = `${ai}|${cho}|${cur}`;
    const x = thay.get(k) || { ai, cho, cur, n: 0, tien: 0, nhan: [] };
    x.n++; x.tien = round(x.tien + amount, decOf(cur));
    if (nhan && !x.nhan.includes(nhan) && x.nhan.length < 6) x.nhan.push(nhan);
    thay.set(k, x);
  };
  for (const r of rows) {
    if (r.traThay) addThay(r.traThay, r.nguoiTra, r.nguoiNhan, r.cur, r.daTraDau);
    for (const p of r.payments) addThay(p.payer, r.nguoiTra, r.nguoiNhan, r.cur, p.amount);
  }
  return { rows, sums: [...sums.values()].sort((a, b) => b.conLaiVnd - a.conLaiVnd), totals: Object.values(totals), hhTotal, thay: [...thay.values()].sort((a, b) => b.tien - a.tien) };
}

// Một lần mua bán có thể được cả hai bên ghi: bên bán ghi "Giao khách", "Xuất khẩu"; bên mua (khâu sau) ghi "Nhập kho", "Nhận hàng".
// Ghép các lần bên mua ghi vào dòng của bên bán (cùng lô hàng) để công nợ không bị cộng đôi,
// rồi so kg, số tiền, tình trạng trả tiền của hai bên để báo lệch.
function pairRows(rows) {
  const order = (role) => STAGES.findIndex((x) => x.id === role);
  const sales = rows.filter((r) => r.side === 'ban').map((r) => {
    const fam = new Set(r.lotIds);
    for (const id of r.lotIds) { for (const a of ancestors(id)) fam.add(a); for (const d of descendants(id)) fam.add(d); }
    return { r, fam, muas: [] };
  });
  if (!sales.length) return;
  // Thứ tự ghi: rows đang xếp mới nhất trước (theo giờ ghi rồi giờ lưu), nên số càng lớn là càng mới.
  const seq = new Map(rows.map((r, i) => [r.grp, rows.length - i]));
  for (const b of rows.filter((r) => r.side === 'mua').sort((m, n) => seq.get(m.grp) - seq.get(n.grp))) {
    // Chỉ ghép với lần bán của khâu đứng trước trong chuỗi (xưởng bán → nhà nhập khẩu, cửa hàng nhận).
    const cands = sales.filter((x) => order(b.role) > order(x.r.role) && b.lotIds.some((id) => x.fam.has(id)));
    if (!cands.length) continue;
    // Ưu tiên: lần bán ghi đúng mã bên mua quét; lần bán chưa có bên mua khác ghép; lần bán gần nhất trước lúc bên mua ghi.
    const score = (x) => {
      const exact = b.lotIds.some((id) => x.r.lotIds.includes(id)) ? 0 : 1;
      const free = !x.muas.length || x.muas.every((m) => m.byUser === b.byUser) ? 0 : 1;
      const d = seq.get(b.grp) - seq.get(x.r.grp);
      return [exact, free, d > 0 ? 0 : 1, Math.abs(d)];
    };
    const x = cands.map((c) => ({ c, k: score(c) })).sort((m, n) => m.k[0] - n.k[0] || m.k[1] - n.k[1] || m.k[2] - n.k[2] || m.k[3] - n.k[3])[0].c;
    x.muas.push(b);
    b.ghepVao = x.r.grp;
  }
  for (const { r: x, muas } of sales) {
    if (!muas.length) continue;
    const cur = muas.every((b) => b.cur === muas[0].cur) ? muas[0].cur : '';
    const sum = (k, d) => round(muas.reduce((a, b) => a + (b[k] || 0), 0), d);
    const dec = decOf(cur || 'VND');
    const m = { n: muas.length, grps: muas.map((b) => b.grp), at: muas[0].at, stage: muas[0].stage, type: muas[0].type, ten: muas[0].nguoiTra, kg: sum('kg', 3), cur, gia: muas.length === 1 ? muas[0].gia : null, tien: cur ? sum('tien', dec) : null, tienVnd: sum('tienVnd', 0), daTra: cur ? sum('daTra', dec) : null, conLai: cur ? sum('conLai', dec) : null, conNo: muas.some((b) => b.conLai > 0) };
    const lech = [];
    if (x.kg != null && Math.abs(x.kg - m.kg) > 0.05) lech.push(`khối lượng: bên bán ghi ${fmtNum(x.kg, 2)} kg, bên mua ghi ${fmtNum(m.kg, 2)} kg`);
    if (cur && cur === x.cur) {
      if (Math.abs(x.tien - m.tien) > (cur === 'VND' ? 1 : 0.01)) lech.push(`thành tiền: bên bán ghi ${fmtMoney(x.tien, x.cur)}, bên mua ghi ${fmtMoney(m.tien, cur)}`);
    } else if (x.tienVnd > 0 && Math.abs(x.tienVnd - m.tienVnd) / x.tienVnd > 0.005) {
      lech.push(`quy ra tiền Việt: bên bán ghi ${fmtMoney(x.tienVnd, 'VND')}, bên mua ghi ${fmtMoney(m.tienVnd, 'VND')}`);
    }
    if (x.conLai > 0 && !m.conNo) lech.push('bên bán ghi còn nợ, bên mua ghi đã trả đủ');
    if (x.conLai <= 0 && m.conNo) lech.push('bên bán ghi đã trả đủ, bên mua ghi còn nợ');
    x.benMua = { ...m, lech };
  }
}

export function payMoney(grp, input, user) {
  const r = moneyRows({ grp }).rows[0];
  if (!r) fail('Không thấy lần mua bán này.', 404);
  if (user.kind !== 'admin' && r.byUser !== user.id) fail('Chỉ công ty hoặc người đã ghi lần mua bán này được ghi trả tiền.', 403);
  if (r.conLai <= 0) fail('Lần mua bán này đã trả đủ.');
  const amount = input.all ? r.conLai : num(input.amount);
  if (!(amount > 0)) fail('Nhập số tiền trả.');
  if (amount - r.conLai > 1e-9) fail(`Số trả lớn hơn số còn nợ (${fmtMoney(r.conLai, r.cur)}).`);
  // Bên khác trả thay (ví dụ nhà nhập khẩu trả thẳng cho lái): ghi tên bên thực trả. Trùng tên bên nợ thì coi như bên nợ tự trả.
  let payer = s200(input.payer).slice(0, 80);
  if (payer && payer.toLowerCase() === String(r.nguoiTra).toLowerCase()) payer = '';
  if (payer && payer.toLowerCase() === String(r.nguoiNhan).toLowerCase()) fail('Bên trả thay không thể là chính bên nhận tiền.');
  const id = rid('tt');
  insert('payments', { id, grp, amount: round(amount, decOf(r.cur)), cur: r.cur, at: normIso(input.at) || nowIso(), method: s200(input.method) || null, note: s200(input.note) || null, payer: payer || null, by_user: user.id, created_at: nowIso() });
  audit(user.id, 'tra-tien', grp, { amount, cur: r.cur, ...(payer ? { payer } : {}) });
  return { ok: true, id, row: moneyRows({ grp }).rows[0] };
}
// Trả gộp cho một bên: trả lần lượt các lần nợ cũ nhất trước.
export function payMany(grps, input, user) {
  let left = input.all ? Infinity : num(input.amount);
  if (!(left > 0)) fail('Nhập số tiền trả.');
  const list = grps.map((g) => moneyRows({ grp: g }).rows[0]).filter((r) => r && r.conLai > 0).sort((a, b) => a.at.localeCompare(b.at) || a.seq - b.seq);
  if (!list.length) fail('Không còn khoản nợ nào.');
  if (new Set(list.map((r) => r.cur)).size > 1) fail('Các khoản khác loại tiền, trả từng loại riêng.');
  const total = round(list.reduce((a, r) => a + r.conLai, 0), decOf(list[0].cur));
  if (left !== Infinity && left - total > 1e-9) fail(`Số trả lớn hơn tổng còn nợ (${fmtMoney(total, list[0].cur)}).`);
  return tx(() => {
    let n = 0;
    for (const r of list) {
      if (left <= 0) break;
      const a = Math.min(left, r.conLai);
      payMoney(r.grp, { amount: a, at: input.at, method: input.method, note: input.note, payer: input.payer }, user);
      left = left === Infinity ? Infinity : round(left - a, 2);
      n++;
    }
    return { ok: true, n };
  });
}
export function voidPayment(id, reason, user) {
  const p = one('SELECT * FROM payments WHERE id=? AND void=0', id);
  if (!p) fail('Không thấy lần trả tiền.', 404);
  if (!s200(reason)) fail('Ghi lý do hủy.');
  run('UPDATE payments SET void=1, void_reason=? WHERE id=?', s200(reason), id);
  audit(user.id, 'huy-tra-tien', p.grp, { id, reason });
  return { ok: true };
}

// ---------- bảng giá ----------
const priceRow = (r) => ({ id: r.id, role: r.role, stage: stageName(r.role), ev: r.ev, loai: r.loai, cur: r.cur, gia: r.gia, from: r.from_date, note: r.note, createdAt: r.created_at });
export function listPrices(role) {
  return all(`SELECT * FROM prices ${role ? 'WHERE role=?' : ''} ORDER BY role, ev, loai, cur, from_date DESC, created_at DESC`, ...(role ? [role] : [])).map(priceRow);
}
// Giá đang dùng hôm nay: mỗi (khâu, việc, loại cua, loại tiền) lấy dòng mới nhất đã tới ngày áp dụng.
export function currentPrices(role, day = todayYmd()) {
  const out = new Map();
  for (const p of listPrices(role)) {
    if (p.from > day) continue;
    const k = `${p.role}|${p.ev}|${p.loai}|${p.cur}`;
    if (!out.has(k)) out.set(k, p);
  }
  return [...out.values()];
}
export function addPrice(b, user) {
  const role = String(b.role || '');
  const def = evDef(role, String(b.ev || ''));
  if (!STAGE[role] || !def?.money) fail('Chọn khâu và việc mua bán.');
  const loai = s200(b.loai);
  if (loai && !LOAI_CUA.includes(loai)) fail('Loại cua không có trong danh sách.');
  const cur = def.money.fx ? String(b.cur || 'VND').toUpperCase() : 'VND';
  if (!def.money.fx && b.cur && String(b.cur).toUpperCase() !== 'VND') fail('Mua bán trong nước chỉ dùng tiền Việt (đồng).');
  if (!currencies().find((c) => c.code === cur)) fail(`Loại tiền ${cur} chưa có.`);
  const gia = num(b.gia);
  if (!(gia > 0)) fail('Nhập giá lớn hơn 0.');
  const from = /^\d{4}-\d\d-\d\d$/.test(b.from || '') ? b.from : todayYmd();
  const id = rid('g');
  insert('prices', { id, role, ev: def.name, loai, cur, gia: round(gia, decOf(cur)), from_date: from, note: s200(b.note) || null, by_user: user.id, created_at: nowIso() });
  audit(user.id, 'dat-gia', `${role}/${def.name}`, { loai, cur, gia, from });
  return { price: priceRow(one('SELECT * FROM prices WHERE id=?', id)) };
}
export function delPrice(id, user) {
  const p = one('SELECT * FROM prices WHERE id=?', id);
  if (!p) fail('Không thấy giá.', 404);
  run('DELETE FROM prices WHERE id=?', id);
  audit(user.id, 'xoa-gia', `${p.role}/${p.ev}`, { gia: p.gia, from: p.from_date });
  return { ok: true };
}

// ---------- Excel công nợ ----------
// Câu tóm tắt phần bên mua ghi, dùng cho Excel.
export function benMuaText(m) {
  const tien = m.cur ? fmtMoney(m.tien, m.cur) : `≈ ${fmtMoney(m.tienVnd, 'VND')}`;
  return `${m.ten || 'Bên mua'} (${m.type}${m.n > 1 ? `, ${m.n} lần` : ''}): ${fmtNum(m.kg, 2)} kg${m.gia != null && m.cur ? ` × ${fmtMoney(m.gia, m.cur)}` : ''} = ${tien}${m.conNo ? (m.cur ? `, còn nợ ${fmtMoney(m.conLai, m.cur)}` : ', còn nợ') : ', đã trả đủ'}`;
}

export async function moneyXlsx(opts) {
  const { rows, sums, thay } = moneyRows(opts);
  const wb = new ExcelJS.Workbook();
  const head = (ws, cols) => {
    ws.columns = cols.map(([header, key, width]) => ({ header, key, width: width || 16 }));
    ws.getRow(1).font = { bold: true };
    ws.views = [{ state: 'frozen', ySplit: 1 }];
  };
  const a = wb.addWorksheet('Tổng theo bên');
  head(a, [['Bên trả', 'nguoiTra', 24], ['Bên nhận', 'nguoiNhan', 24], ['Khoản', 'khoan', 12], ['Loại tiền', 'cur', 10], ['Số lần', 'n', 8], ['Kg', 'kg', 10], ['Thành tiền', 'tien', 16], ['Đã trả', 'daTra', 16], ['Còn nợ', 'conLai', 16], ['Còn nợ quy ra đồng', 'conLaiVnd', 20]]);
  sums.forEach((x) => a.addRow({ ...x, khoan: x.hh ? 'Hoa hồng' : 'Tiền hàng' }));
  if (thay.length) {
    const tt = wb.addWorksheet('Trả thay');
    head(tt, [['Bên trả thay', 'ai', 24], ['Trả thay cho', 'cho', 24], ['Người nhận tiền', 'nhan', 34], ['Loại tiền', 'cur', 10], ['Số lần', 'n', 8], ['Số tiền', 'tien', 16]]);
    thay.forEach((x) => tt.addRow({ ...x, nhan: x.nhan.join(', ') }));
  }
  const ws = wb.addWorksheet('Từng lần mua bán');
  head(ws, [['Thời gian', 'at', 20], ['Khâu', 'stage', 18], ['Việc', 'type', 22], ['Mã lô, thùng', 'codes', 30], ['Loại cua', 'loai', 12], ['Kg', 'kg', 10], ['Đơn giá', 'gia', 12], ['Loại tiền', 'cur', 9], ['Tỉ giá', 'tiGia', 10], ['Thành tiền', 'tien', 15], ['Quy ra đồng', 'tienVnd', 15], ['Đã trả', 'daTra', 15], ['Còn nợ', 'conLai', 15], ['Bên trả', 'nguoiTra', 22], ['Bên nhận', 'nguoiNhan', 22], ['Người mua hộ, trả thay', 'traThay', 22], ['Người ghi', 'by', 18]]);
  ws.columns = [...ws.columns.map((c) => ({ header: c.header, key: c.key, width: c.width })), { header: 'Bên mua cũng ghi', key: 'benMuaGhi', width: 44 }, { header: 'Lệch giữa hai bên', key: 'lech', width: 50 }];
  ws.getRow(1).font = { bold: true };
  rows.forEach((r) => ws.addRow({ ...r, codes: r.codes.join(', '), benMuaGhi: r.benMua ? benMuaText(r.benMua) : '', lech: r.benMua ? (r.benMua.lech.join('; ') || 'Khớp') : '' }));
  const p = wb.addWorksheet('Các lần trả');
  head(p, [['Ngày trả', 'at', 20], ['Bên trả', 'nguoiTra', 22], ['Bên nhận', 'nguoiNhan', 22], ['Khoản', 'khoan', 12], ['Bên khác trả thay', 'payer', 22], ['Số tiền', 'amount', 15], ['Loại tiền', 'cur', 9], ['Cách trả', 'method', 14], ['Ghi chú', 'note', 30], ['Người ghi', 'by', 18]]);
  for (const r of rows) for (const x of r.payments) p.addRow({ ...x, cur: r.cur, nguoiTra: r.nguoiTra, nguoiNhan: r.nguoiNhan, khoan: r.hh ? 'Hoa hồng' : 'Tiền hàng' });
  return wb.xlsx.writeBuffer();
}
