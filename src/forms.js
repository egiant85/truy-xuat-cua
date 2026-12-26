// Biểu mẫu in ra giấy khổ A4 để các bên ký: biên bản giao nhận hàng, bảng kê nguồn gốc
// nguyên liệu, phiếu theo dõi lô. Số liệu lấy thẳng từ các lần ghi trong app.
// Đây là MẪU CHUNG của app, chưa phải mẫu do cơ quan nhà nước ban hành hay mẫu riêng của công ty.
// Khi công ty có mẫu riêng thì sửa bố cục trong tệp này cho khớp.
// Biểu mẫu không in giá mua bán, không in họ tên hộ nuôi (cột họ tên để trống cho ghi tay).
import { all, one, lotRow, getSettings, KHUC } from './db.js';
import { ancestors, descendants, lotsByIds, eventsOf } from './trace.js';
import { stageName, evDef, fieldLabel, isPrivateField, KIEM_SOAT, SUA_KG, SYSTEM_TYPES } from './stages.js';
import { curKg } from './service.js';
import { controlReport } from './control.js';
import { qrSvg, qrUrl } from './render.js';
import { esc, fmtNum, showT, num, round, nowIso, xaLabel } from './util.js';

const KIND = { ho: 'Lô hộ nuôi', gom: 'Lô thu gom', lo: 'Lô hàng', thung: 'Thùng', xuat: 'Lô xuất' };
export const FORMS = {
  'giao-nhan': 'Biên bản giao nhận hàng',
  'bang-ke': 'Bảng kê nguồn gốc nguyên liệu',
  'phieu-lo': 'Phiếu theo dõi lô',
};
const kg2 = (x) => (x == null ? '' : fmtNum(x, 2));
const BL = (w = 60) => `<span class="bl" style="min-width:${w}mm"></span>`;
// Mã lô, mã thùng trong ô hẹp: chỉ cho xuống dòng sau dấu gạch nối, không ngắt giữa chừng.
const MA = (c) => esc(c).replace(/-/g, '-<wbr>');
const dmyNow = () => { const [y, m, d] = nowIso().slice(0, 10).split('-'); return `ngày ${d} tháng ${m} năm ${y}`; };

const CSS = `@page{size:A4;margin:14mm 13mm 15mm}
*{box-sizing:border-box}body{margin:0;font:11pt/1.45 "Be Vietnam Pro",Arial,Helvetica,sans-serif;color:#000;background:#e9eeed}
.bar{position:sticky;top:0;background:#0f4c45;color:#fff;padding:10px 12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;font-size:15px;z-index:2}
.bar a,.bar button{background:#fff;color:#0f4c45;border:0;border-radius:10px;padding:10px 14px;font:inherit;font-weight:700;text-decoration:none;cursor:pointer;min-height:44px;display:inline-flex;align-items:center}
.bar a.on{background:#e4572e;color:#fff}.bar .big{background:#e4572e;color:#fff;font-size:17px}
.bar .hint{flex-basis:100%;font-size:13.5px;opacity:.92}
.paper{background:#fff;max-width:210mm;margin:10px auto;padding:13mm}
.head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}
.head .co{font-size:10.5pt}.head .co b{font-size:12pt}
.head .qr{font-size:8pt;text-align:center;flex:none}.head .qr svg{width:25mm;height:25mm;display:block;margin:0 auto 2px}
h1{font-size:16pt;text-align:center;margin:10px 0 2px;text-transform:uppercase}
.sub{text-align:center;margin:0 0 10px;font-size:10.5pt}
h2{font-size:11.5pt;margin:12px 0 4px}
table{border-collapse:collapse;width:100%;margin:6px 0}
th,td{border:1px solid #000;padding:3px 5px;font-size:10pt;vertical-align:top;overflow-wrap:anywhere}
th{background:#eee;text-align:center;font-weight:700;overflow-wrap:normal}
td.n{text-align:right;white-space:nowrap}td.c{text-align:center}td.ma{overflow-wrap:normal}
tr{break-inside:avoid}
.kv{display:grid;grid-template-columns:1fr 1fr;gap:3px 18px;margin:6px 0}
.kv .full{grid-column:1/-1}
.bl{display:inline-block;border-bottom:1px dotted #000;height:1em;vertical-align:baseline}
.box{display:inline-block;width:3.6mm;height:3.6mm;border:1px solid #000;vertical-align:-0.5mm;margin:0 1.5mm 0 3mm}
.ck{white-space:nowrap}.ck:first-child .box{margin-left:0}
.sign{display:grid;gap:10px;text-align:center;margin-top:16px;break-inside:avoid}
.sign div{min-height:34mm}.sign b{display:block}.sign small{display:block;font-style:italic;font-size:9.5pt}
.note{font-size:9.5pt;color:#222;margin:4px 0}
.date{text-align:right;font-style:italic;margin-top:12px}
.scr{background:#fff7e0;border:1px solid #e0c060;border-radius:8px;padding:8px 10px;font-size:10pt;margin-bottom:10px}
@media print{body{background:#fff}.bar,.scr{display:none}.paper{margin:0;padding:0;max-width:none}}
@media screen and (max-width:700px){.paper{padding:5mm;margin:0}.kv{grid-template-columns:1fr}.head{flex-wrap:wrap}}`;

function shell(title, body, { form, lotId, q = '' } = {}) {
  const link = (k) => (lotId ? `<a href="/in/${k}?lot=${encodeURIComponent(lotId)}" class="${k === form ? 'on' : ''}">${esc(FORMS[k])}</a>` : '');
  const bar = `<div class="bar"><button id="inNgay" class="big" type="button">In ra giấy</button>${Object.keys(FORMS).map(link).join('')}
    <span class="hint">Bấm In ra giấy, chọn khổ A4. Muốn lưu tệp thì chọn "Lưu thành PDF" trong hộp in. Các ô có dòng chấm để ghi tay khi ký.</span></div>`;
  return `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title><link rel="stylesheet" href="/static/fonts.css"><style>${CSS}</style></head><body>${bar}<div class="paper">
    <div class="scr">Mẫu chung của app, dùng nội bộ để giao nhận và đối chiếu. Chưa phải mẫu do cơ quan nhà nước ban hành. Công ty có mẫu riêng thì gửi để chỉnh bố cục cho khớp.${q ? ' ' + esc(q) : ''}</div>
    ${body}</div><script src="/static/in-bieu-mau.js" defer></script></body></html>`;
}
async function header(S, code, soPhieu) {
  const svg = code ? await qrSvg(qrUrl(code), { margin: 0 }) : '';
  return `<div class="head"><div class="co"><b>${esc(S.company || 'Tên công ty: ....................................')}</b><br>${esc(S.address || 'Địa chỉ: ....................................')}${S.hotline ? '<br>Điện thoại: ' + esc(S.hotline) : ''}${S.packerCode ? '<br>Mã số cơ sở: ' + esc(S.packerCode) : ''}</div>
    <div class="qr">${svg}${code ? esc(code) : ''}<br>Số: ${esc(soPhieu)}</div></div>`;
}
// Ô đánh dấu đi liền với chữ của nó, không bị xuống dòng tách đôi.
const CK = (t) => `<span class="ck"><span class="box"></span>${esc(t)}</span>`;
const sign = (...names) => `<div class="sign" style="grid-template-columns:repeat(${names.length},1fr)">${names.map((n) => `<div><b>${esc(n)}</b><small>(Ký, ghi rõ họ tên)</small></div>`).join('')}</div>`;

// Phần hàng của lô gốc chảy vào lô đang xem (lô gốc có thể đã tách, chỉ một phần đi vào lô này).
function fractions(target, ids, lots) {
  const set = new Set([...ids, target]);
  const kids = new Map();
  for (const r of ids.length ? chunked(ids, (p) => all(`SELECT parent, child FROM lot_links WHERE parent IN (${p.map(() => '?').join(',')})`, ...p)) : []) {
    (kids.get(r.parent) || kids.set(r.parent, []).get(r.parent)).push(r.child);
  }
  const kidLots = lotsByIds([...new Set([...kids.values()].flat())].filter((i) => !lots[i]));
  const kgOf = (i) => num((lots[i] || kidLots[i])?.kg) || 0;
  const alive = (i) => (lots[i] || kidLots[i]) && (lots[i] || kidLots[i]).status !== 'huy';
  const memo = new Map([[target, 1]]);
  const frac = (id, depth = 0) => {
    if (memo.has(id)) return memo.get(id);
    if (depth > 30) return 0;
    const cs = (kids.get(id) || []).filter(alive);
    const total = cs.reduce((a, c) => a + kgOf(c), 0);
    let f = 0;
    for (const c of cs) if (set.has(c)) f += (total > 0 ? kgOf(c) / total : 1 / cs.length) * frac(c, depth + 1);
    memo.set(id, f);
    return f;
  };
  return frac;
}
function chunked(ids, fn) { const out = []; for (let i = 0; i < ids.length; i += KHUC) out.push(...fn(ids.slice(i, i + KHUC))); return out; }

function loadLot(lotId) {
  const l = lotRow(one('SELECT * FROM lots WHERE id=?', String(lotId || '')));
  if (!l) return null;
  const anc = ancestors(l.id);
  const lots = lotsByIds([...anc, l.id]);
  return { l, anc, lots };
}

// ---------- biên bản giao nhận hàng ----------
// Nguồn: ?lot=<id> (lô và các thùng của lô), ?codes=A,B (các mã vừa quét), ?ev=<id lần ghi> (các thùng của lần ghi đó).
export async function giaoNhanPage(query, user) {
  const S = getSettings();
  let items = [], main = null;
  if (query.ev) {
    const e = one('SELECT id, grp FROM events WHERE id=? AND void=0', String(query.ev));
    if (e) items = all(`SELECT l.* FROM events e JOIN lots l ON l.id=e.lot_id WHERE e.void=0 AND ${e.grp ? 'e.grp=?' : 'e.id=?'} ORDER BY l.code`, e.grp || e.id).map(lotRow);
  } else if (query.codes) {
    const cs = [...new Set(String(query.codes).split(',').map((c) => c.trim().toUpperCase()).filter(Boolean))].slice(0, 500);
    for (const c of cs) {
      const l = lotRow(one('SELECT * FROM lots WHERE code=?', c)) || lotRow(one('SELECT l.* FROM tags t JOIN lots l ON l.id=t.lot_id WHERE t.code=?', c));
      if (l && !items.some((x) => x.id === l.id)) items.push(l);
    }
  } else if (query.lot) {
    main = lotRow(one('SELECT * FROM lots WHERE id=?', String(query.lot)));
    if (main) {
      const boxes = all("SELECT l.* FROM lots l JOIN lot_links k ON k.child=l.id WHERE k.parent=? AND l.kind='thung' AND l.status!='huy' ORDER BY l.code", main.id).map(lotRow);
      items = boxes.length ? boxes : [main];
    }
  }
  items = items.filter((l) => l.status !== 'huy');
  if (!items.length) return null;
  main = main || items[0];
  const allIds = [...new Set(items.flatMap((l) => [...ancestors(l.id), l.id]))];
  const lots = lotsByIds(allIds);
  // Điền sẵn từ các lần ghi: tài khoản công ty thấy mọi lần ghi; người ở khâu chỉ lấy lần ghi của chính mình.
  const evs = eventsOf(allIds).filter((e) => user.kind === 'admin' || e.byUser === user.id);
  const lastWith = (k) => { for (let i = evs.length - 1; i >= 0; i--) if (evs[i].data?.[k] && !isPrivateField(evs[i].role, k)) return evs[i].data[k]; return ''; };
  const hos = [...new Set(Object.values(lots).map((l) => l.maHo).filter(Boolean))];
  const xas = [...new Set(Object.values(lots).map((l) => l.xa).filter(Boolean))];
  const rows = items.map((l) => ({ code: l.code, kind: KIND[l.kind] || 'Lô', kg: curKg(l) }));
  const total = round(rows.reduce((a, r) => a + (r.kg || 0), 0), 2);
  const soPhieu = `GN-${main.code}-${nowIso().slice(2, 10).replace(/-/g, '')}`;
  const val = (v, w = 55) => (v ? `<b>${esc(v)}</b>` : BL(w));
  const body = `${await header(S, items.length === 1 || query.lot ? main.code : '', soPhieu)}
    <h1>Biên bản giao nhận hàng</h1>
    <p class="sub">Sản phẩm: <b>${esc(main.product || S.product || '')}</b>${S.sci ? ` (<i>${esc(S.sci)}</i>)` : ''}</p>
    <div class="kv">
      <div class="full">Thời gian giao nhận: ${BL(22)} giờ ${BL(12)}, ${dmyNow()}. Tại: ${BL(70)}</div>
      <div><b>Bên giao:</b> ${BL(62)}</div><div><b>Bên nhận:</b> ${val(lastWith('giaoCho'), 62)}</div>
      <div>Địa chỉ: ${BL(64)}</div><div>Địa chỉ: ${BL(64)}</div>
      <div>Người giao: ${BL(58)}</div><div>Người nhận: ${BL(58)}</div>
      <div>Phương tiện, biển số: ${val(lastWith('bienSo'), 42)}</div><div>Số niêm phong: ${val(lastWith('niemPhong'), 50)}</div>
      <div>Đi từ: ${val(lastWith('diemDi'), 66)}</div><div>Đến: ${val(lastWith('diemDen'), 70)}</div>
    </div>
    <h2>1. Hàng giao nhận</h2>
    <table><thead><tr><th style="width:11mm">STT</th><th>Mã thùng, mã lô</th><th style="width:24mm">Loại</th><th style="width:26mm">Kg theo app</th><th style="width:28mm">Kg thực nhận</th><th style="width:38mm">Ghi chú</th></tr></thead>
      <tbody>${rows.map((r, i) => `<tr><td class="c">${i + 1}</td><td>${esc(r.code)}</td><td>${esc(r.kind)}</td><td class="n">${kg2(r.kg)}</td><td></td><td></td></tr>`).join('')}
      <tr><td colspan="3"><b>Cộng: ${rows.length} ${rows.every((r) => r.kind === 'Thùng') ? 'thùng' : 'mã'}</b></td><td class="n"><b>${kg2(total)}</b></td><td></td><td></td></tr></tbody></table>
    <h2>2. Tình trạng hàng khi giao nhận</h2>
    <p>${CK('Sống khỏe')} ${CK('Có con yếu')} ${CK('Có con chết:')} ${BL(14)} con, ${BL(14)} kg. Nhiệt độ thùng: ${lastWith('nhietDo') ? `<b>${esc(fmtNum(num(lastWith('nhietDo')), 1))}</b>` : BL(12)} °C</p>
    <p>Hàng loại ra (không nhận): ${BL(16)} kg. Cách xử lý: ${CK('Trả lại bên giao')} ${CK('Bán loại hai')} ${CK('Hủy bỏ')}</p>
    <p>Chênh lệch so với số trên app và lý do: ${BL(92)}</p>
    <h2>3. Nguồn gốc</h2>
    <p>${hos.length ? `Hàng thu từ <b>${hos.length}</b> hộ nuôi${xas.length ? ` tại ${esc(xas.map(xaLabel).join(', '))}` : ''}.` : 'Xem nguồn gốc trên trang truy xuất.'} Quét mã QR trên biên bản hoặc trên tem thùng để xem hành trình. Sau khi ký, bên nhận ghi số kg thực nhận vào app để hai bên khớp số.</p>
    <p class="date">${BL(30)}, ${dmyNow()}</p>
    ${sign('Bên giao', 'Bên vận chuyển', 'Bên nhận')}`;
  return shell(`Biên bản giao nhận ${main.code}`, body, { form: 'giao-nhan', lotId: query.lot ? main.id : (items.length === 1 ? main.id : null) });
}

// ---------- bảng kê nguồn gốc nguyên liệu ----------
export async function bangKePage(query) {
  const S = getSettings();
  const x = loadLot(query.lot);
  if (!x) return null;
  const { l, anc, lots } = x;
  const ids = [...anc, l.id];
  const hasParent = new Set(chunked(ids, (p) => all(`SELECT DISTINCT child FROM lot_links WHERE child IN (${p.map(() => '?').join(',')})`, ...p)).map((r) => r.child));
  const roots = ids.filter((i) => !hasParent.has(i) && lots[i] && lots[i].status !== 'huy').map((i) => lots[i]);
  const evs = eventsOf(roots.map((r) => r.id));
  const frac = fractions(l.id, ids, lots);
  const rows = roots.map((r) => {
    const mine = evs.filter((e) => e.lotId === r.id);
    const first = mine.find((e) => evDef(e.role, e.type)) || mine[0];
    // Số kg mua: số lúc tạo lô, cộng phần công ty đã đính chính (nếu có).
    const adj = mine.filter((e) => e.type === SUA_KG).reduce((a, e) => a + ((num(e.data?.kg) || 0) - (num(e.data?.kgTruoc) || 0)), 0);
    const kgMua = round((num(r.kg) || 0) + adj, 2), f = frac(r.id);
    return { code: r.code, maHo: r.maHo || first?.data?.tuHo || '', xa: r.xa || '', at: first?.at || r.createdAt, loai: first?.data?.loai || '', kgMua, f, kgGop: round(kgMua * f, 2), khau: stageName(first?.role || r.lastRole || ''), nguon: r.maHo ? '' : (r.source || '') };
  }).sort((a, b) => String(a.at).localeCompare(String(b.at)) || a.code.localeCompare(b.code));
  const partial = rows.some((r) => r.f < 0.999);
  const tongMua = round(rows.reduce((a, r) => a + r.kgMua, 0), 2), tongGop = round(rows.reduce((a, r) => a + r.kgGop, 0), 2);
  const now = curKg(l);
  const hos = new Set(rows.map((r) => r.maHo).filter(Boolean));
  const body = `${await header(S, l.code, `BK-${l.code}`)}
    <h1>Bảng kê nguồn gốc nguyên liệu</h1>
    <p class="sub">${esc(KIND[l.kind] || 'Lô')} <b>${esc(l.code)}</b> · ${esc(l.product || S.product || '')}${S.sci ? ` (<i>${esc(S.sci)}</i>)` : ''}${l.buyer ? ` · khách: ${esc(l.buyer)}` : ''}</p>
    <table><thead><tr><th style="width:11mm">STT</th><th style="width:20mm">Mã hộ nuôi</th><th style="width:36mm">Họ tên chủ hộ<br><span style="font-weight:400">(ghi tay nếu cần)</span></th><th>Xã, nơi nuôi</th><th style="width:21mm">Ngày thu mua</th><th style="width:30mm">Mã lô gốc</th><th style="width:18mm">Loại cua</th><th style="width:19mm">Kg mua</th>${partial ? '<th style="width:21mm">Kg vào lô này</th>' : ''}</tr></thead>
      <tbody>${rows.map((r, i) => `<tr><td class="c">${i + 1}</td><td>${esc(r.maHo || '')}</td><td>${r.maHo ? '' : esc(r.nguon)}</td><td>${esc(r.xa ? xaLabel(r.xa) : '')}</td><td class="c">${esc(showT(r.at, true))}</td><td class="ma">${MA(r.code)}</td><td>${esc(r.loai)}</td><td class="n">${kg2(r.kgMua)}</td>${partial ? `<td class="n">${kg2(r.kgGop)}</td>` : ''}</tr>`).join('')}
      <tr><td colspan="7"><b>Cộng: ${rows.length} lô gốc${hos.size ? `, ${hos.size} hộ nuôi` : ''}</b></td><td class="n"><b>${kg2(tongMua)}</b></td>${partial ? `<td class="n"><b>${kg2(tongGop)}</b></td>` : ''}</tr></tbody></table>
    ${partial ? '<p class="note">Cột "Kg vào lô này" tính theo tỉ lệ chia khi lô gốc được tách hoặc đóng vào nhiều thùng (số ước tính theo khối lượng từng phần).</p>' : ''}
    <div class="kv">
      <div>Tổng nguyên liệu vào lô: <b>${kg2(partial ? tongGop : tongMua)} kg</b></div>
      <div>Khối lượng lô hiện tại: <b>${kg2(now)} kg</b></div>
      <div class="full">Chênh lệch (hao hụt, loại ra trong quá trình): <b>${kg2(round((partial ? tongGop : tongMua) - (now || 0), 2))} kg</b>. Chi tiết từng điểm chênh xem ở Phiếu theo dõi lô.</div>
    </div>
    <p class="note">Bảng kê lập từ các lần ghi thu mua trên app (mã hộ, ngày, số kg). Không in giá mua. Mã hộ nuôi là mã công ty đặt cho từng hộ; họ tên và giấy tờ của hộ do công ty lưu riêng.</p>
    <p class="date">${BL(30)}, ${dmyNow()}</p>
    ${sign('Người lập bảng kê', 'Đại diện cơ sở thu mua', 'Đại diện công ty')}`;
  return shell(`Bảng kê nguồn gốc ${l.code}`, body, { form: 'bang-ke', lotId: l.id });
}

// ---------- phiếu theo dõi lô ----------
export async function phieuLoPage(query) {
  const S = getSettings();
  const x = loadLot(query.lot);
  if (!x) return null;
  const { l, anc, lots } = x;
  const evs = eventsOf([...anc, l.id]);
  const c = controlReport({ lotId: l.id }).chains[0] || null;
  const desc = descendants(l.id).length;
  const codeOf = (e) => (e.n > 1 ? `${fmtNum(e.n, 0)} ${lots[e.lotId]?.kind === 'thung' ? 'thùng' : 'mã'} (từ ${lots[e.lotId]?.code || ''})` : lots[e.lotId]?.code || '');
  const info = (e) => {
    const out = [];
    for (const [k, v] of Object.entries(e.data || {})) {
      if (['kg', 'kgLoi', 'kgTruoc'].includes(k) || isPrivateField(e.role, k) || v == null || v === '') continue;
      const t = String(v);
      out.push(`${fieldLabel(e.role, k)}: ${/^\d{4}-\d\d-\d\d$/.test(t) ? t.split('-').reverse().join('/') : /^\d+\.\d+$/.test(t) ? fmtNum(Number(t), 2) : t}`);
    }
    if (e.note) out.push(`Ghi chú: ${e.note}`);
    const s = out.join('; ');
    return s.length > 230 ? s.slice(0, 228) + '…' : s;
  };
  // Kết quả kiểm soát tính cho cả chuỗi hàng (công ty có thể ghi ở lô này hoặc ở thùng chia ra từ lô).
  // Các bước sau khi lô được chia thùng, tách, gộp tiếp: một lần ghi nhiều thùng in thành một dòng.
  const descIds = descendants(l.id);
  Object.assign(lots, lotsByIds(descIds.filter((i) => !lots[i])));
  const tail = [], seen = new Map();
  for (const e of eventsOf(descIds)) {
    if (e.type === KIEM_SOAT) continue;
    const g = seen.get(e.grp);
    if (g) { g.n++; continue; }
    const row = { ...e, n: 1 };
    seen.set(e.grp, row); tail.push(row);
  }
  const MAX_ROWS = 300;
  const kq = c?.sign ? { at: c.sign.at, data: { ketQua: c.sign.ketQua, ghiChu: c.sign.ghiChu } } : evs.filter((e) => e.type === KIEM_SOAT).pop();
  const full = [...evs.filter((e) => e.type !== KIEM_SOAT), ...tail].sort((a, b) => String(a.at).localeCompare(String(b.at)) || a.seq - b.seq);
  const rows = full.slice(0, MAX_ROWS);
  const body = `${await header(S, l.code, `PL-${l.code}`)}
    <h1>Phiếu theo dõi lô</h1>
    <p class="sub">${esc(KIND[l.kind] || 'Lô')} <b>${esc(l.code)}</b> · ${esc(l.product || S.product || '')}${S.sci ? ` (<i>${esc(S.sci)}</i>)` : ''}</p>
    <div class="kv">
      <div>Ngày tạo: <b>${esc(showT(l.createdAt))}</b></div><div>Khối lượng hiện tại: <b>${kg2(curKg(l))} kg</b>${l.boxes ? ` · ${fmtNum(l.boxes, 0)} thùng` : ''}</div>
      <div>Khách mua: ${l.buyer ? `<b>${esc(l.buyer)}</b>` : BL(50)}</div><div>Nơi đóng thùng: ${l.packer ? `<b>${esc(l.packer)}</b>` : BL(44)}</div>
      <div>Số lô gốc đi vào lô này: <b>${anc.length || 1}</b></div><div>Số thùng, phần chia ra từ lô: <b>${desc}</b></div>
    </div>
    ${c ? `<h2>1. Đối chiếu sản lượng của chuỗi hàng</h2>
    <table><thead><tr><th>Mua vào (kg)</th><th>${c.daGiao ? 'Đã giao' : 'Hiện còn'} (kg)</th><th>Hao hụt (kg)</th><th>Tỉ lệ hao hụt</th><th>Đã ghi loại ra (kg)</th>${c.haoCB > 0.005 ? '<th>Hao khi sơ chế, chế biến (kg)</th>' : ''}<th>Chưa rõ lý do (kg)</th></tr></thead>
      <tbody><tr><td class="n">${kg2(c.kgIn)}</td><td class="n">${kg2(c.kgNow)}</td><td class="n">${kg2(c.hao)}</td><td class="n">${fmtNum(c.haoPct, 1)}%</td><td class="n">${kg2(c.loaiRa)}</td>${c.haoCB > 0.005 ? `<td class="n">${kg2(c.haoCB)}</td>` : ''}<td class="n">${kg2(c.chuaRo)}</td></tr></tbody></table>
    ${c.points.length ? `<table><thead><tr><th style="width:27mm">Lúc</th><th>Khâu, việc</th><th style="width:28mm">Mã</th><th style="width:17mm">Trước</th><th style="width:17mm">Sau</th><th style="width:17mm">Chênh</th><th>Lý do, kg loại ra</th></tr></thead>
      <tbody>${c.points.map((p) => `<tr><td>${esc(showT(p.at))}</td><td>${esc(p.khau)} · ${esc(p.type)}</td><td class="ma">${MA(p.code)}</td><td class="n">${kg2(p.before)}</td><td class="n">${kg2(p.after)}</td><td class="n">${p.delta > 0 ? '+' : ''}${kg2(p.delta)}</td><td>${esc([p.goc ? 'Công ty đính chính số mua vào' : p.dinhChinh ? 'Công ty đính chính' : '', p.lyDo, p.kgLoi ? `loại ra ${kg2(p.kgLoi)} kg` : '', p.haoCB ? `hao khi sơ chế, chế biến ${kg2(p.haoCB)} kg` : ''].filter(Boolean).join('; ') || 'Chưa có lý do')}</td></tr>`).join('')}</tbody></table>`
      : '<p class="note">Không có điểm chênh khối lượng nào giữa các lần ghi.</p>'}
    ${c.flags.filter((f) => f.hot).length ? `<p class="note"><b>Điểm cần xem:</b> ${esc(c.flags.filter((f) => f.hot).map((f) => f.t).join('; '))}.</p>` : ''}` : ''}
    <h2>${c ? '2' : '1'}. Hành trình qua các khâu</h2>
    <table><thead><tr><th style="width:11mm">STT</th><th style="width:24mm">Thời gian</th><th style="width:24mm">Khâu</th><th style="width:26mm">Việc</th><th style="width:28mm">Mã</th><th style="width:15mm">Kg</th><th style="width:14mm">Loại ra</th><th>Nội dung ghi</th></tr></thead>
      <tbody>${rows.map((e, i) => `<tr><td class="c">${i + 1}</td><td>${esc(showT(e.at, e.dateOnly))}</td><td>${esc(SYSTEM_TYPES.includes(e.type) && e.via === 'sua-kg' ? 'Công ty' : stageName(e.role))}</td><td>${esc(e.type)}${e.confirmed ? '' : ' (chờ xác nhận)'}</td><td class="ma">${MA(codeOf(e))}</td><td class="n">${kg2(num(e.data?.kg))}</td><td class="n">${kg2(num(e.data?.kgLoi))}</td><td>${esc(info(e))}${e.place ? `${info(e) ? '. ' : ''}Tại: ${esc(e.place)}` : ''}</td></tr>`).join('') || '<tr><td colspan="8">Chưa có lần ghi.</td></tr>'}</tbody></table>
    ${full.length > rows.length ? `<p class="note">Còn ${fmtNum(full.length - rows.length, 0)} lần ghi nữa chưa in ở đây. Xem đủ trên trang lô trong app.</p>` : ''}
    <h2>${c ? '3' : '2'}. Kết quả kiểm soát của công ty</h2>
    <p>${kq ? `Đã kiểm lúc ${esc(showT(kq.at))}: <b>${esc(kq.data?.ketQua || '')}</b>${kq.data?.ghiChu ? `. ${esc(kq.data.ghiChu)}` : ''}` : `${CK('Đạt')} ${CK('Chưa đạt.')} Nhận xét: ${BL(110)}`}</p>
    <p class="note">Phiếu in từ app lúc ${esc(showT(nowIso()))}. Không in giá mua bán. Số kg lấy theo các lần ghi của từng khâu; lần ghi đã hủy không in.</p>
    <p class="date">${BL(30)}, ${dmyNow()}</p>
    ${sign('Người lập phiếu', 'Người kiểm soát', 'Đại diện công ty')}`;
  return shell(`Phiếu theo dõi lô ${l.code}`, body, { form: 'phieu-lo', lotId: l.id });
}
