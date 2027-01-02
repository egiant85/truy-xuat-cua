// Sổ kiểm soát sản lượng của công ty chủ chuỗi.
// Gom các lô có liên kết cha con thành từng chuỗi hàng, so khối lượng mua vào với khối lượng
// hiện còn (hoặc đã giao), chỉ ra từng điểm chênh: lần cân lại, hàng loại ra, đóng thùng thiếu.
import { all, getSettings, lotRow, eventRow, KHUC } from './db.js';
import { STAGES, STAGE, stageName, evDef, KIEM_SOAT, LY_DO_CHUA_RO, laChuyenKg } from './stages.js';
import { num, round, nowIso } from './util.js';

const STAGE_IX = Object.fromEntries(STAGES.map((s, i) => [s.id, i]));
const isSale = (e) => evDef(e.role, e.type)?.money?.side === 'ban';
const inChunks = (ids, fn) => { const out = []; for (let i = 0; i < ids.length; i += KHUC) out.push(...fn(ids.slice(i, i + KHUC))); return out; };

export function controlReport({ from = '', to = '', q = '', lotId = '' } = {}) {
  const S = getSettings();
  const tolPct = num(S.kgTolerancePct) ?? 0.5, askPct = num(S.lossAskPct) ?? 3, staleDays = num(S.staleDays) ?? 2;
  const tolOf = (kg) => Math.max((kg || 0) * tolPct / 100, 0.1);
  const askOf = (kg) => Math.max((kg || 0) * askPct / 100, 0.1);

  // 1. Lô và liên kết cha con (bỏ lô đã hủy), gom thành chuỗi.
  // Lô cua giống tính bằng số con, không có kg, nên không nằm trong sổ sản lượng.
  const lots = all("SELECT * FROM lots WHERE status!='huy' AND kind!='giong'").map(lotRow);
  const byId = new Map(lots.map((l) => [l.id, l]));
  const par = new Map(), kid = new Map(), layMotPhan = new Set();
  const up = new Map(lots.map((l) => [l.id, l.id]));
  const find = (x) => { let r = x; while (up.get(r) !== r) r = up.get(r); while (up.get(x) !== r) { const n = up.get(x); up.set(x, r); x = n; } return r; };
  for (const k of all('SELECT parent, child, lay FROM lot_links')) {
    if (!byId.has(k.parent) || !byId.has(k.child)) continue;
    if (k.lay) layMotPhan.add(k.parent + ' ' + k.child);
    (par.get(k.child) || par.set(k.child, []).get(k.child)).push(k.parent);
    (kid.get(k.parent) || kid.set(k.parent, []).get(k.parent)).push(k.child);
    up.set(find(k.parent), find(k.child));
  }
  const groups = new Map();
  for (const l of lots) { const r = find(l.id); (groups.get(r) || groups.set(r, []).get(r)).push(l); }

  // 2. Chọn chuỗi theo kỳ: có lô gốc tạo trong kỳ (hoặc chứa lô đang xem, hoặc khớp ô tìm).
  const qq = String(q || '').trim().toUpperCase();
  const picked = [...groups.values()].filter((g) => {
    if (lotId) return g.some((l) => l.id === lotId);
    const roots = g.filter((l) => !par.has(l.id));
    if (!roots.some((l) => (!from || l.createdAt >= from) && (!to || l.createdAt <= to))) return false;
    return !qq || g.some((l) => l.code.includes(qq) || String(l.maHo || '').toUpperCase() === qq || String(l.buyer || '').toUpperCase().includes(qq));
  });
  const ids = picked.flatMap((g) => g.map((l) => l.id));
  const evs = inChunks(ids, (part) => all(`SELECT rowid AS seq_, * FROM events WHERE void=0 AND lot_id IN (${part.map(() => '?').join(',')})`, ...part)
    .map((r) => ({ ...eventRow(r), seq: r.seq_ })));
  evs.sort((a, b) => String(a.at).localeCompare(String(b.at)) || String(a.savedAt).localeCompare(String(b.savedAt)) || a.seq - b.seq);
  const evByLot = new Map();
  for (const e of evs) (evByLot.get(e.lotId) || evByLot.set(e.lotId, []).get(e.lotId)).push(e);
  // Tổng kg các thùng trong một lần ghi nhiều thùng (để chia tổng kg cả chuyến về từng thùng).
  const grpSum = new Map(all("SELECT e.grp g, SUM(l.kg) s FROM events e JOIN lots l ON l.id=e.lot_id WHERE e.void=0 AND e.via='nhieu-thung' GROUP BY e.grp").map((r) => [r.g, r.s]));

  const now = Date.now();
  const chains = picked.map((g) => chainOf(g)).filter(Boolean);
  chains.sort((a, b) => (b.flags.length ? 1 : 0) - (a.flags.length ? 1 : 0) || String(b.last).localeCompare(String(a.last)));

  // 3. Sản lượng qua từng khâu (mỗi lần ghi nhiều thùng tính một lần).
  const stageRows = new Map(), seenGrp = new Set();
  for (const e of evs) {
    const kg = num(e.data?.kg);
    if (kg == null || e.via === 'tao-thung' || e.via === 'gop' || e.via === 'sua-kg' || !evDef(e.role, e.type)) continue;
    if (e.via === 'nhieu-thung') { if (seenGrp.has(e.grp)) continue; seenGrp.add(e.grp); }
    const k = `${e.role}|${e.type}`;
    const r = stageRows.get(k) || stageRows.set(k, { role: e.role, name: stageName(e.role), type: e.type, n: 0, kg: 0, kgLoi: 0 }).get(k);
    r.n++; r.kg += kg; r.kgLoi += num(e.data?.kgLoi) || 0;
  }
  const stages = [...stageRows.values()].map((r) => ({ ...r, kg: round(r.kg, 2), kgLoi: round(r.kgLoi, 2) }))
    .sort((a, b) => STAGE_IX[a.role] - STAGE_IX[b.role] || STAGE[a.role].evs.findIndex((x) => x.name === a.type) - STAGE[b.role].evs.findIndex((x) => x.name === b.type));

  const sum = (f) => round(chains.reduce((a, c) => a + (c[f] || 0), 0), 2);
  const flagCount = {};
  for (const c of chains) for (const f of c.flags) flagCount[f.k] = (flagCount[f.k] || 0) + 1;
  const kgIn = sum('kgIn');
  return {
    from, to, rules: { tolPct, askPct, staleDays },
    totals: { chains: chains.length, kgIn, kgNow: sum('kgNow'), hao: sum('hao'), haoPct: kgIn ? round(sum('hao') / kgIn * 100, 1) : 0, loaiRa: sum('loaiRa'), haoCB: sum('haoCB'), chuaRo: sum('chuaRo'), canXem: chains.filter((c) => c.flags.some((f) => f.hot)).length, daKiem: chains.filter((c) => c.sign && !c.flags.some((f) => f.k === 'doi-sau-kiem')).length, flags: flagCount },
    stages, chains: chains.slice(0, 300), more: Math.max(0, chains.length - 300),
  };

  // ---- một chuỗi hàng ----
  function chainOf(g) {
    const roots = g.filter((l) => !par.has(l.id)), leaves = g.filter((l) => !kid.has(l.id));
    const points = [], byGrp = new Map();
    let kgNow = 0, loaiRa = 0, pending = 0, last = '', sign = null, saleEv = null, far = -1, lastOther = 0, kgInAdj = 0;
    const seenLoi = new Set();
    for (const l of g) {
      const k0 = num(l.kg) || 0;
      // Lô con chỉ lấy một phần kg: số còn lại của lô nguồn đã ghi lại ngay lúc lấy, vẫn tính là hàng hiện còn của lô nguồn.
      const kids = (kid.get(l.id) || []).filter((i) => !layMotPhan.has(l.id + ' ' + i)).map((i) => byId.get(i));
      // Lần ghi có trước hay sau khi lô được gộp, chia thùng: so theo thứ tự lưu (lô cũ chưa có thì so theo giờ).
      const before = (e, c) => (c.evSeq != null ? e.seq <= c.evSeq : String(e.savedAt) <= String(c.createdAt));
      let prev = k0, atLast = k0;
      for (const e of evByLot.get(l.id) || []) {
        if (!e.confirmed) pending++;
        if (String(e.savedAt) > last) last = e.savedAt;
        if (e.type === KIEM_SOAT) { if (!sign || e.seq > sign.seq) sign = e; continue; }
        if (e.seq > lastOther) lastOther = e.seq;
        if (isSale(e) || e.role === 'nk') saleEv = e;
        if (STAGE_IX[e.role] > far && evDef(e.role, e.type)) far = STAGE_IX[e.role];
        const loi = num(e.data?.kgLoi) || 0;
        if (loi && !(e.via === 'nhieu-thung' && seenLoi.has(e.grp))) { loaiRa += loi; if (e.via === 'nhieu-thung') seenLoi.add(e.grp); }
        let v = num(e.data?.kg);
        // Đóng thùng do app ghi và bán lẻ từng phần không phải lần cân lại.
        if (v == null || e.via === 'tao-thung' || evDef(e.role, e.type)?.part) continue;
        // Chuyển kg sang lô ghép, hoặc trả lại khi hủy ghép: không phải hao hụt, không phải tăng.
        if (laChuyenKg(e)) { prev = v; if (kids.some((c) => before(e, c))) atLast = v; continue; }
        const batch = e.via === 'nhieu-thung';
        if (batch && num(e.data?.phanKg) != null) v = num(e.data.phanKg);
        else if (batch) { const s = grpSum.get(e.grp); if (!(s > 0)) continue; v = k0 * v / s; }
        const delta = v - prev;
        if (Math.abs(delta) > 0.005) {
          const p = { lotId: l.id, code: l.code, role: e.role, khau: stageName(e.role), type: e.type, at: e.at, by: e.by, before: prev, after: v, delta, kgLoi: loi, lyDo: e.data?.lyDoLech || '', n: 1 };
          // Sơ chế, chế biến: phần hụt giữa kg vào và kg ra là hao của công đoạn, app đã cho lưu không hỏi,
          // nên sổ kiểm soát xếp riêng một mục, không tính vào "chưa rõ lý do".
          if (delta < 0 && !batch && evDef(e.role, e.type)?.f.some((f) => f.k === 'kgVao')) {
            const vao = num(e.data?.kgVao);
            p.haoCB = Math.min(-delta, vao != null ? Math.max(vao - v, 0) : -delta);
          }
          // Công ty đính chính: ở lô gốc thì coi như sửa số mua vào (không phải hao hụt, không phải tăng).
          if (e.via === 'sua-kg') { p.dinhChinh = true; if (!par.has(l.id)) { p.goc = true; kgInAdj += delta; } }
          if (batch) {
            const o = byGrp.get(e.grp);
            if (o) { o.before += p.before; o.after += p.after; o.delta += p.delta; o.n++; o.code = `${o.n} thùng`; } else { byGrp.set(e.grp, p); points.push(p); }
          } else points.push(p);
        }
        prev = v;
        if (kids.some((c) => before(e, c))) atLast = v;
      }
      // Lô đã gộp, đã chia: chỉ tính phần thay đổi ghi sau lần gộp, chia cuối (phần trước đó đã nằm trong lô con).
      if (!kids.length) kgNow += prev; else kgNow += prev - atLast;
      // Chia thùng, tách lô: các phần cộng lại so với lô lúc chia.
      if (kids.length && l.status === 'da-tach') {
        const parts = kids.reduce((a, c) => a + (num(c.kg) || 0), 0);
        const sys = (evByLot.get(l.id) || []).filter((e) => e.via === 'tao-thung' || e.via === 'tach' || e.type === 'Tách lô').pop();
        if (Math.abs(parts - atLast) > 0.01) points.push({ lotId: l.id, code: l.code, role: sys?.role || l.lastRole, khau: stageName(sys?.role || l.lastRole), type: kids.some((c) => c.kind === 'thung') ? 'Chia thùng' : 'Tách lô', at: sys?.at || kids[kids.length - 1].createdAt, by: sys?.by || '', before: atLast, after: parts, delta: parts - atLast, kgLoi: 0, lyDo: sys?.data?.lyDoLech || '', n: kids.length, struct: true });
      }
    }
    const kgIn = round(roots.reduce((a, l) => a + (num(l.kg) || 0), 0) + kgInAdj, 2);
    kgNow = round(kgNow, 2);
    const hao = round(kgIn - kgNow, 2);
    // Phần hao hụt đã có giải thích: có ghi lý do, có ghi kg loại ra, hoặc là hao của công đoạn sơ chế, chế biến.
    let explained = 0, gain = 0, haoCB = 0;
    for (const p of points) {
      p.before = round(p.before, 2); p.after = round(p.after, 2); p.delta = round(p.delta, 2);
      if (p.haoCB != null) { p.haoCB = round(p.haoCB, 2); if (p.haoCB > 0) haoCB += p.haoCB; else delete p.haoCB; }
      if (p.goc) continue;
      if (p.delta > tolOf(p.before) && !p.dinhChinh) { gain += p.delta; p.tang = true; }
      // Lý do app tự điền lúc mất sóng không tính là đã giải thích.
      const coLyDo = p.lyDo && p.lyDo !== LY_DO_CHUA_RO;
      if (!coLyDo && p.lyDo) p.chuaRo = true;
      if (p.delta < 0) explained += coLyDo ? -p.delta : Math.min((p.kgLoi || 0) + (p.haoCB || 0), -p.delta);
    }
    const other = round(kgNow - kgIn - points.reduce((a, p) => a + (p.goc ? 0 : p.delta), 0), 2);
    const chuaRo = round(Math.max(0, hao - explained), 2);
    // Mã đại diện của chuỗi: lô xuất nếu có; nếu các thùng cùng chia ra từ một lô thì lấy lô đó (dễ nhận hơn mã thùng đầu tiên).
    const leafPar = new Set(leaves.flatMap((l) => par.get(l.id) || []));
    const main = g.find((l) => l.kind === 'xuat' && !kid.has(l.id))
      || (leaves.length > 1 && leafPar.size === 1 ? byId.get([...leafPar][0]) : null)
      || [...leaves].sort((a, b) => (num(b.kg) || 0) - (num(a.kg) || 0))[0] || g[0];
    const first = roots.map((l) => l.createdAt).sort()[0] || g[0].createdAt;
    const stale = !saleEv && last && now - Date.parse(last) > staleDays * 864e5;
    const changed = sign && lastOther > sign.seq;
    const flags = [];
    if (points.some((p) => p.tang)) flags.push({ k: 'tang', hot: true, t: `Khối lượng tăng ${fmtKg(gain)} kg` });
    if (chuaRo > askOf(kgIn)) flags.push({ k: 'hao', hot: true, t: `Hao hụt ${fmtKg(chuaRo)} kg chưa rõ lý do` });
    if (Math.abs(other) > tolOf(kgIn)) flags.push({ k: 'gop', hot: true, t: `Gộp, đóng thùng lệch ${fmtKg(other)} kg` });
    if (pending) flags.push({ k: 'cho', hot: true, t: `${pending} lần ghi chờ xác nhận` });
    if (stale) flags.push({ k: 'dung', hot: true, t: `Đứng yên hơn ${staleDays} ngày` });
    if (sign?.data?.ketQua === 'Chưa đạt') flags.push({ k: 'chua-dat', hot: true, t: 'Kiểm soát: chưa đạt' });
    if (changed) flags.push({ k: 'doi-sau-kiem', hot: true, t: 'Có lần ghi mới sau khi kiểm' });
    if (!sign) flags.push({ k: 'chua-kiem', hot: false, t: 'Chưa kiểm soát' });
    return {
      id: main.id, code: main.code, kind: main.kind,
      codes: leaves.slice(0, 4).map((l) => l.code), soLo: g.length, soThung: g.filter((l) => l.kind === 'thung').length,
      soHo: new Set(g.map((l) => l.maHo).filter(Boolean)).size, buyer: g.map((l) => l.buyer).find(Boolean) || '',
      first, last, khau: far >= 0 ? STAGES[far].name : '', daGiao: !!saleEv,
      kgIn, kgNow, hao, haoPct: kgIn ? round(hao / kgIn * 100, 1) : 0, loaiRa: round(loaiRa, 2), haoCB: round(haoCB, 2), chuaRo, khac: other, pending,
      flags, sign: sign ? { ketQua: sign.data?.ketQua || '', ghiChu: sign.data?.ghiChu || '', by: sign.by, at: sign.at } : null,
      points: points.sort((a, b) => String(a.at).localeCompare(String(b.at))),
    };
  }
}
const fmtKg = (x) => Number(x).toLocaleString('vi-VN', { maximumFractionDigits: 2 });

// Mốc mặc định của kỳ xem: 30 ngày gần đây.
export function defaultRange() {
  const to = nowIso().slice(0, 10);
  const from = nowIso(new Date(Date.now() - 30 * 864e5)).slice(0, 10);
  return { from, to };
}
