// Trang dựng sẵn trên máy chủ: trang công khai khi quét tem, trang in tem.
import QRCode from 'qrcode';
import { esc, fmtNum, showT, xaLabel } from './util.js';
import { config } from './config.js';

// Số thập phân trong dữ liệu ghi (10.2) hiện theo kiểu Việt Nam (10,2). Mã số nguyên giữ nguyên.
const val = (v) => (/^\d+\.\d+$/.test(String(v)) ? fmtNum(Number(v)) : v);

const page = (title, body, { css = '/static/pub.css', script = '', noindex = true } = {}) => `<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${noindex ? '<meta name="robots" content="noindex">' : ''}
<meta name="theme-color" content="#0f4c45">
<link rel="icon" href="/static/icons/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${css}">
</head><body>${body}${script ? `<script src="${script}" defer></script>` : ''}</body></html>`;

export const qrSvg = (text, opts = {}) => QRCode.toString(text, { type: 'svg', margin: opts.margin ?? 1, errorCorrectionLevel: opts.ecl || 'M', color: { dark: '#000000', light: '#ffffff' } });
export const qrUrl = (code) => `${config.baseUrl}/q/${encodeURIComponent(code)}`;

export function publicPage(v) {
  const S = v.settings || {};
  const bar = `<div class="pbar"><b>${esc(v.owner || S.company || 'Truy xuất nguồn gốc')}</b></div>`;
  if (!v.found) {
    return page('Chưa có thông tin', `${bar}<main class="pw"><div class="phero"><h1>${v.blank ? 'Tem chưa gán vào hàng' : 'Không tìm thấy mã'}</h1>
      <p class="big">Mã <b>${esc(v.code)}</b></p>
      <p>${v.blank ? 'Tem này còn trống. Người đóng thùng quét tem để gán vào lô hàng.' : 'Mã chưa có trong hệ thống. Kiểm tra lại mã in dưới QR, hoặc liên hệ đơn vị bán hàng.'}</p>
      <p><a class="btn" href="/app/ghi/${encodeURIComponent(v.code)}">Ghi nhận khâu của tôi</a></p></div></main>`);
  }
  const fact = (k, val) => (val ? `<div><span>${esc(k)}</span><strong>${esc(val)}</strong></div>` : '');
  const vung = v.xas.length ? `${v.xas.map(xaLabel).join(', ')}${v.origin ? ' · ' + v.origin : ''}` : v.origin;
  const tl = v.groups.map((g) => `<li>
      <h3>${esc(g.types.join(', '))}</h3>
      <div class="note">${esc(g.name)} · ${showT(g.from, g.dateOnly)}${g.to && g.to.slice(0, 10) !== String(g.from).slice(0, 10) ? ' đến ' + showT(g.to, true) : ''}</div>
      ${g.places.map((p) => `<p class="pl">${esc(p)}</p>`).join('')}
      ${g.info.length ? `<p class="note">${g.info.map((i) => `${esc(i.label)}: ${esc(val(i.value))}`).join(' · ')}</p>` : ''}
      ${g.households?.length ? `<p class="hh-t">Nguyên liệu dùng: ${g.households.length} lô từ hộ nuôi</p>${g.households.slice(0, 30).map((h) => `<div class="hh">Hộ ${esc(h.maHo)}${h.xa ? ' · ' + esc(xaLabel(h.xa)) : ''} · ${fmtNum(h.kg)} kg</div>`).join('')}${g.households.length > 30 ? `<p class="note">và ${g.households.length - 30} lô khác</p>` : ''}` : ''}
      ${g.soHo ? `<p class="hh-t">Gom từ ${fmtNum(g.soHo, 0)} hộ theo sổ thu mua</p>` : ''}
      ${g.mapLink && !['ho', 'lai'].includes(g.id) ? `<a class="lnk" href="https://www.google.com/maps?q=${g.mapLink.lat},${g.mapLink.lng}" target="_blank" rel="noopener">Xem vị trí trên bản đồ</a>` : ''}
    </li>`).join('') + v.plan.map((p) => `<li class="plan"><h3>${esc(p.name)}</h3><div class="note">Chờ ghi nhận</div></li>`).join('');
  const diary = v.diary.length ? `<section><h2>Nhật ký ao nuôi</h2><ul class="dl">${v.diary.map((d) => `<li><b>${esc(d.type)}</b> · hộ ${esc(d.maHo)} · ${showT(d.at, true)}${d.info.length ? `<br><span class="note">${d.info.map((i) => `${esc(i.label)}: ${esc(val(i.value))}`).join(' · ')}</span>` : ''}</li>`).join('')}</ul></section>` : '';
  const body = `${bar}<main class="pw">
  <div class="phero">
    <span class="chip">Thủy sản</span>
    <h1>${esc(v.product)}</h1>
    ${v.sci ? `<p class="sci">${esc(v.sci)}</p>` : ''}
    ${v.productPhoto ? `<img class="pimg" src="/cong-khai/anh-san-pham" alt="Ảnh sản phẩm ${esc(v.product)}">` : ''}
    ${v.verified
      ? `<div class="okcard"><div class="ic" aria-hidden="true">✓</div><div><b>Nguồn gốc rõ ràng</b>${esc(v.owner)}${v.docs.length ? `<br><span class="note">${v.docs.length} chứng từ đi kèm</span>` : ''}</div></div>`
      : `<div class="okcard wait"><div class="ic" aria-hidden="true">…</div><div><b>Đang cập nhật hành trình</b>${esc(v.owner || '')}</div></div>`}
    ${v.status === 'huy' ? '<p class="warn">Lô này đã bị hủy trong hệ thống.</p>' : ''}
  </div>
  <div class="pf">
    ${fact(v.isBox ? 'Mã thùng' : 'Mã lô', v.code)}
    ${fact('Khối lượng', v.kg != null ? fmtNum(v.kg) + ' kg' + (v.boxes ? ' · ' + fmtNum(v.boxes, 0) + ' thùng' : '') : '')}
    ${fact('Ngày ghi gần nhất', v.lastAt ? showT(v.lastAt, true) : '')}
    ${fact('Vùng nuôi', vung)}
    ${fact('Số hộ nuôi', v.soHo ? fmtNum(v.soHo, 0) + ' hộ' : '')}
    ${fact('Đại lý đóng thùng', v.packer)}
    ${fact('Khách mua', v.buyer)}
    ${fact('Lô xuất', v.xuat)}
  </div>
  <section><h2>Hành trình</h2>${tl ? `<ul class="ptl">${tl}</ul>` : '<p>Chưa có lần ghi nào được xác nhận.</p>'}</section>
  ${diary}
  <section><h2>Chứng từ</h2>${v.docs.length ? `<ul class="dl">${v.docs.map((d) => `<li>${esc(d.ten)}</li>`).join('')}</ul>` : '<p>Chưa có chứng từ.</p>'}</section>
  ${v.certs?.length ? `<section><h2>Giấy chứng nhận của cơ sở</h2><ul class="dl">${v.certs.map((c) => `<li><b>${esc(c.ten)}</b>${c.so ? ' · số ' + esc(c.so) : ''}<br><span class="note">${esc(c.coSo)}${c.noiCap ? ' · cấp bởi ' + esc(c.noiCap) : ''}${c.hetHan ? ' · hết hạn ' + esc(c.hetHan.split('-').reverse().join('/')) : ''}</span></li>`).join('')}</ul></section>` : ''}
  <section><h2>Cơ sở chịu trách nhiệm</h2><p><b>${esc(v.owner || 'Chưa khai báo')}</b>${v.address ? '<br>' + esc(v.address) : ''}${v.hotline ? `<br>Liên hệ: <a href="tel:${esc(v.hotline.replace(/[^\d+]/g, ''))}">${esc(v.hotline)}</a>` : ''}</p></section>
  <p class="note priv">Trang này chỉ hiện mã hộ, xã và số kg. Không hiện họ tên, giấy tờ cá nhân hay giá mua của hộ nuôi. Phần hộ, lái tự gửi chỉ hiện sau khi công ty xác nhận.</p>
  <p class="acts"><a class="btn" href="/app/ghi/${encodeURIComponent(v.code)}">Ghi nhận khâu của tôi</a></p>
  <p class="note foot">Mã truy vết ${esc(v.code)}</p>
</main>`;
  return page(`${v.product} · ${v.code}`, body);
}

// Trang in tem. In thẳng (máy tính, điện thoại có máy in) hoặc lưu ảnh tem để in bằng
// app của máy in tem cầm tay. Mẫu: co-ban (tem truy xuất), xk (tem xuất khẩu Việt–Anh),
// loai (mã cố định theo loại cua, buộc vào con cua).
export const LABEL_SIZES = { '100x100': [100, 100], '100x70': [100, 70], '70x50': [70, 50], '50x30': [50, 30] };
const dmy = (iso) => (iso ? String(iso).slice(0, 10).split('-').reverse().join('/') : '');
function labelLines(a, mau, S, h) {
  const L = (t, s, o = {}) => (t ? { t: String(t), s, ...o } : null);
  if (a.loai) {
    return [L(S.company, 6.5, { b: 1 }), L(String(a.typeName).toUpperCase(), 11, { b: 1 }), L(S.productEn, 6, { i: 1, opt: 1 }), L(a.code, 6.5), L('Quét xem nguồn gốc', 5.5, { opt: 1 })];
  }
  if (mau === 'xk') {
    const blank = '________';
    return [
      L(S.company, 9.5, { b: 1 }), L([S.website, S.hotline].filter(Boolean).join(' · '), 6.5, { opt: 1 }),
      L(`CUA SỐNG XUẤT KHẨU · ${String(S.productEn || 'LIVE MUD CRAB').toUpperCase()}`, 9, { b: 1 }), L(S.sci, 7, { i: 1, opt: 1 }),
      L(`${a.kind === 'MÃ THÙNG' ? 'Mã thùng / Box No.' : 'Mã lô / Lot No.'}: ${a.code}`, 8.5, { b: 1 }),
      a.xuat ? L(`Lô xuất / Shipment lot: ${a.xuat}`, 7) : null,
      L(`Ngày đóng / Packing date: ${a.date ? dmy(a.date) : blank}`, 7, { opt: h <= 50 }),
      L(`KL tịnh / Net weight: ${a.blank || a.kg == null ? blank : fmtNum(a.kg)} kg`, 8, { b: 1 }),
      L(`Vùng nuôi / Origin: ${S.origin || blank}`, 7),
      L(`Cơ sở đóng gói / Packer: ${[a.packer, S.packerCode].filter(Boolean).join(' · ') || blank}`, 7),
      L(`Khách / Buyer: ${a.buyer || blank}`, 7),
      L('Quét để truy xuất nguồn gốc / Scan for traceability', 6.5),
      L('XUẤT XỨ VIỆT NAM · PRODUCT OF VIETNAM', 7.5, { b: 1 }),
    ].filter(Boolean);
  }
  return [
    L(S.company, 10, { b: 1 }), L(a.kind, 7.5), L(a.code, 15, { b: 1, code: 1 }), L('QUÉT MÃ XEM NGUỒN GỐC', 7.5),
    L(a.buyer, 12, { b: 1 }), a.packer ? L(`Đại lý đóng thùng: ${a.packer}`, 8.5) : null, a.xuat ? L(`Lô xuất: ${a.xuat}`, 8.5) : null,
    a.blank ? L('KL thùng: ________ kg', 8.5) : a.kg != null ? L(`KL: ${fmtNum(a.kg)} kg`, 8.5) : null, a.blank ? L('Mã khách: ________', 8.5) : null,
  ].filter(Boolean);
}
export async function labelsPage(labels, { size = '100x100', mau = 'co-ban', S = {}, query = {}, sizes } = {}) {
  const allowed = sizes || ['100x100', '100x70', '70x50'];
  if (!allowed.includes(size)) size = allowed[0];
  const [w, h] = LABEL_SIZES[size];
  const f = h <= 30 ? 0.62 : h <= 50 ? 0.72 : h <= 70 ? 0.86 : 1;
  const col = size === '100x100' && mau === 'co-ban';
  const qrMm = col ? 46 : Math.min(h - (h <= 30 ? 4 : 7), w * 0.44);
  const data = [];
  const one = async (a) => {
    const url = a.url || qrUrl(a.code);
    const svg = await qrSvg(url, { margin: 0 });
    const lines = labelLines(a, mau, S, h).filter((x) => !(x.opt && h <= 50));
    const m = QRCode.create(url, { errorCorrectionLevel: 'M' }).modules;
    const rows = [];
    for (let y = 0; y < m.size; y++) { let r = ''; for (let x = 0; x < m.size; x++) r += m.get(y, x) ? '1' : '0'; rows.push(r); }
    data.push({ code: a.code, qr: rows, lines });
    const txt = lines.map((x) => `<div style="font-size:${round1(x.s * f)}pt;${x.b ? 'font-weight:800;' : ''}${x.i ? 'font-style:italic;' : ''}${x.code ? 'word-break:break-all;line-height:1.1;' : ''}">${esc(x.t)}</div>`).join('');
    return `<div class="lb ${col ? 'col' : 'row'}" data-code="${esc(a.code)}"><div class="q">${svg}</div><div class="t">${txt}</div></div>`;
  };
  const items = [];
  for (const a of labels) items.push(await one(a));
  const css = `@page{size:${w}mm ${h}mm;margin:0}
*{box-sizing:border-box}body{margin:0;font-family:Arial,Helvetica,sans-serif;color:#000;background:#e9eeed}
.bar{position:sticky;top:0;background:#0f4c45;color:#fff;padding:10px 12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;font-size:15px;z-index:2}
.bar a,.bar button{background:#fff;color:#0f4c45;border:0;border-radius:10px;padding:10px 14px;font:inherit;font-weight:700;text-decoration:none;cursor:pointer;min-height:44px;display:inline-flex;align-items:center}
.bar a.on{background:#e4572e;color:#fff}.bar .big{background:#e4572e;color:#fff;font-size:17px}
.bar .hint{flex-basis:100%;font-size:13.5px;opacity:.9}
.sheet{display:flex;flex-wrap:wrap;gap:6mm;padding:6mm;justify-content:center}
.lb{width:${w}mm;height:${h}mm;background:#fff;padding:${h <= 30 ? 1.5 : h <= 50 ? 2.5 : 4}mm;display:flex;gap:${h <= 50 ? 2 : 3}mm;align-items:center;overflow:hidden;break-after:page;page-break-after:always;line-height:1.25}
.lb.col{flex-direction:column;justify-content:center;text-align:center;gap:1mm}
.lb.col .t{order:-1;align-items:center}.lb.col .q{order:0}
.lb .t{display:flex;flex-direction:column;gap:0.4mm;min-width:0;flex:1}
.lb.col .t{flex:none}
.q svg{width:${qrMm}mm;height:${qrMm}mm;display:block}
.lb.col .q svg{width:46mm;height:46mm}
@media screen and (max-width:430px){.sheet{padding:3mm;gap:4mm}.lb{zoom:${w > 70 ? 0.86 : 1}}}
@media print{body{background:#fff}.bar{display:none}.sheet{display:block;padding:0}.lb{margin:0;zoom:1}}`;
  const q = (sz) => `?${new URLSearchParams({ ...query, size: sz, mau }).toString()}`;
  const qm = (mm) => `?${new URLSearchParams({ ...query, size, mau: mm }).toString()}`;
  const bar = `<div class="bar"><b>${labels.length} tem · ${w}×${h} mm</b>
    ${allowed.map((sz) => `<a href="${q(sz)}" class="${sz === size ? 'on' : ''}">${sz.replace('x', '×')}</a>`).join('')}
    ${mau !== 'loai' ? `<a href="${qm('co-ban')}" class="${mau === 'co-ban' ? 'on' : ''}">Tem truy xuất</a><a href="${qm('xk')}" class="${mau === 'xk' ? 'on' : ''}">Tem xuất khẩu Việt–Anh</a>` : ''}
    <button id="inNgay" class="big" type="button">In tem</button>
    <button id="luuAnh" type="button">Lưu ảnh tem</button>
    <span class="hint">Máy tính hoặc điện thoại nối máy in: bấm In tem, chọn khổ ${w}×${h} mm, tỉ lệ 100%, không lề. Máy in tem cầm tay (Bluetooth): bấm Lưu ảnh tem rồi mở ảnh trong app của máy in.</span>
    <span id="msg" class="hint" aria-live="polite"></span></div>`;
  const json = JSON.stringify({ w, h, size, items: data }).replace(/</g, '\\u003c');
  return `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>In ${labels.length} tem</title><style>${css}</style></head><body>${bar}<div class="sheet">${items.join('')}</div><script type="application/json" id="temData">${json}</script><script src="/static/in-tem.js" defer></script></body></html>`;
}
const round1 = (x) => Math.round(x * 10) / 10;

// Trang công khai của mã cố định theo loại cua (buộc vào từng con, không phải mã riêng từng con).
export function crabTypePage(t, S) {
  const body = `<div class="pbar"><b>${esc(S.company || 'Truy xuất nguồn gốc')}</b></div><main class="pw">
  <div class="phero"><span class="chip">Mã theo loại cua</span><h1>${esc(t.name)}</h1>
    <p class="sci">${esc(S.product || '')}${S.sci ? ' · ' + esc(S.sci) : ''}</p>
    ${S.productPhoto ? `<img class="pimg" src="/cong-khai/anh-san-pham" alt="Ảnh sản phẩm">` : ''}
    ${t.note ? `<p>${esc(t.note)}</p>` : ''}</div>
  <div class="pf">
    <div><span>Mã loại</span><strong>${esc(t.code)}</strong></div>
    <div><span>Vùng nuôi</span><strong>${esc(S.origin || '')}</strong></div>
  </div>
  <section><h2>Xem hành trình lô hàng</h2><p>Đây là mã chung của loại cua, giống nhau trên mọi con cùng loại. Để biết cua từ hộ nào, qua những khâu nào, quét tem QR dán trên thùng.</p></section>
  <section><h2>Cơ sở chịu trách nhiệm</h2><p><b>${esc(S.company || 'Chưa khai báo')}</b>${S.address ? '<br>' + esc(S.address) : ''}${S.hotline ? `<br>Liên hệ: <a href="tel:${esc(String(S.hotline).replace(/[^\d+]/g, ''))}">${esc(S.hotline)}</a>` : ''}${S.website ? `<br>${esc(S.website)}` : ''}</p></section>
  <p class="note foot">Mã ${esc(t.code)}</p></main>`;
  return page(`${t.name} · ${S.company || ''}`, body);
}
