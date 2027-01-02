// Hàm dùng chung cho giao diện: gọi máy chủ, định dạng, hộp thoại, ô nhập, vị trí, ảnh.

export const S = { me: null, stage: {}, tok: 0, render: null };
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const enc = encodeURIComponent;
export const fmt = (n, d = 2) => (n == null || n === '' || Number.isNaN(Number(n)) ? '' : Number(n).toLocaleString('vi-VN', { maximumFractionDigits: d }));
export const live = (t) => t === S.tok;
// Số thập phân lưu kiểu máy (4.2) hiện kiểu Việt Nam (4,2); mã, chữ giữ nguyên.
export const showVal = (v) => (/^-?\d+\.\d+$/.test(String(v)) ? fmt(Number(v), 3) : v);
// Đọc số kiểu Việt Nam giống máy chủ: "12,5" → 12.5; "1.250,5" → 1250.5.
export function vnNum(v) {
  if (v === null || v === undefined || v === '') return null;
  let s = String(v).trim().replace(/\s/g, '');
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(',', '.');
  const x = parseFloat(s);
  return Number.isFinite(x) ? x : null;
}

export function go(path, replace = false) {
  history[replace ? 'replaceState' : 'pushState']({}, '', path);
  S.render?.();
}

// ---------- thời gian, theo giờ Việt Nam ----------
const TZ = 'Asia/Ho_Chi_Minh';
function parts(d) {
  return Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map((x) => [x.type, x.value]));
}
export function showT(iso, dateOnly = false) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const p = parts(d);
  return `${p.day}/${p.month}/${p.year}${dateOnly ? '' : ` ${p.hour}:${p.minute}`}`;
}
export function localInput(d = new Date()) {
  const p = parts(d);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
export const todayVN = () => localInput().slice(0, 10);
export const fromLocalInput = (v) => (/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v || '') ? `${v}:00+07:00` : null);

// Mã lần ghi tạo từ máy (để gửi lại khi mất sóng không bị ghi đôi).
export function cid(prefix = 'c') {
  const a = new Uint8Array(15);
  crypto.getRandomValues(a);
  return prefix + [...a].map((x) => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join('');
}

// ---------- gọi máy chủ ----------
export async function api(path, { method = 'GET', body, raw, type } = {}) {
  const opt = { method, credentials: 'same-origin', headers: {} };
  if (method !== 'GET') opt.headers['x-txc'] = '1';
  if (raw !== undefined) { opt.body = raw; opt.headers['Content-Type'] = type || 'application/octet-stream'; }
  else if (body !== undefined) { opt.body = JSON.stringify(body); opt.headers['Content-Type'] = 'application/json'; }
  let r;
  try { r = await fetch('/api' + path, opt); } catch {
    const e = new Error('Mất mạng, chưa gửi được.'); e.offline = true; throw e;
  }
  const ct = r.headers.get('content-type') || '';
  if (!ct.includes('json')) {
    if (!r.ok) throw Object.assign(new Error(`Máy chủ báo lỗi ${r.status}.`), { status: r.status });
    return r;
  }
  const j = await r.json();
  // Máy chủ có thể gửi kèm thông tin để màn hình hỏi lại người ghi (ví dụ chênh khối lượng).
  if (!r.ok) throw Object.assign(new Error(j.error || `Máy chủ báo lỗi ${r.status}.`), { status: r.status, needConfirm: j.needConfirm, kind: j.kind, ref: j.ref, diff: j.diff });
  return j;
}
// Gọi máy chủ cho việc có ô khối lượng. Máy chủ thấy số kg lệch nhiều so với lần ghi trước thì dừng lại hỏi:
// người ghi xem lại; nếu đúng thì chọn lý do rồi lưu, app gửi lại kèm lý do. Bấm "Sửa lại số" thì thôi.
export async function apiKg(path, opt) {
  try { return await api(path, opt); } catch (e) {
    if (e.needConfirm !== 'kg') throw e;
    const why = await lechDialog(e);
    if (why == null) throw Object.assign(new Error('Chưa lưu. Sửa lại số rồi lưu.'), { cancelled: true });
    return api(path, { ...opt, body: { ...opt.body, okLech: true, lyDoLech: why } });
  }
}
export function lechDialog(e) {
  const sug = (e.kind === 'tang' ? S.me?.lyDo?.tang : S.me?.lyDo?.giam) || [];
  const d = openDialog(`<form id="lechF" novalidate><h3 style="margin-top:0">${e.kind === 'tang' ? 'Khối lượng nhiều hơn lần ghi trước' : 'Hao hụt nhiều'}</h3>
    <p style="font-size:17px" id="lechMsg">${esc(e.message)}</p>
    <div class="f"><span>Nếu số vừa nhập là đúng, chọn lý do <i>*</i></span><div class="chips" role="radiogroup" aria-label="Lý do">${sug.map((o) => `<label><input type="radio" name="ld" value="${esc(o)}">${esc(o)}</label>`).join('')}</div></div>
    <label class="f"><span>Lý do khác</span><input name="khac" autocomplete="off"></label>
    <p class="errmsg" id="lechErr" hidden>Chọn hoặc gõ lý do rồi mới lưu được.</p>
    <div class="acts" style="margin-top:12px"><button class="pri" type="submit">Vẫn lưu</button><button type="button" data-close>Sửa lại số</button></div></form>`);
  const f = d.el.querySelector('#lechF');
  f.onsubmit = (ev) => {
    ev.preventDefault();
    const why = f.khac.value.trim() || f.querySelector('input[name=ld]:checked')?.value || '';
    if (why.length < 2) { d.el.querySelector('#lechErr').hidden = false; return; }
    d.close('ok:' + why);
  };
  return d.closed.then((v) => (String(v).startsWith('ok:') ? String(v).slice(3) : null));
}
export async function download(path, name, { method = 'GET', body } = {}) {
  const opt = { method, credentials: 'same-origin', headers: {} };
  if (method !== 'GET') opt.headers['x-txc'] = '1';
  if (body !== undefined) { opt.body = JSON.stringify(body); opt.headers['Content-Type'] = 'application/json'; }
  let r;
  try { r = await fetch('/api' + path, opt); } catch { throw new Error('Mất mạng, chưa tải được.'); }
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || `Máy chủ báo lỗi ${r.status}.`); }
  const blob = await r.blob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
export async function uploadBlob(blob) {
  const r = await api('/photos', { method: 'POST', raw: blob, type: blob.type || 'image/jpeg' });
  return r.id;
}

// ---------- thông báo, hộp thoại ----------
let toastT = 0;
export function toast(msg, ms = 3500) {
  const el = $('#toast');
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(toastT);
  toastT = setTimeout(() => { el.style.display = 'none'; }, ms);
}
export function openDialog(html) {
  const d = document.createElement('dialog');
  d.innerHTML = `<div class="in">${html}</div>`;
  document.body.appendChild(d);
  let done;
  const closed = new Promise((ok) => { done = ok; });
  d.addEventListener('close', () => { d.remove(); done(d.returnValue); });
  d.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) d.close(''); });
  d.showModal();
  return { el: d, close: (v = '') => d.close(v), closed };
}
export function confirmBox(text, okText = 'Đồng ý') {
  const d = openDialog(`<p style="font-size:18px">${esc(text)}</p><div class="acts"><button class="pri" data-ok>${esc(okText)}</button><button data-close>Thôi</button></div>`);
  d.el.querySelector('[data-ok]').onclick = () => d.close('ok');
  return d.closed.then((v) => v === 'ok');
}
export function ask(label, { value = '', placeholder = '', okText = 'Đồng ý', area = false } = {}) {
  const d = openDialog(`<form method="dialog"><label class="f"><span>${esc(label)}</span>${area ? `<textarea name="v" rows="3" placeholder="${esc(placeholder)}">${esc(value)}</textarea>` : `<input name="v" value="${esc(value)}" placeholder="${esc(placeholder)}">`}</label>
    <div class="acts" style="margin-top:12px"><button class="pri" value="ok">${esc(okText)}</button><button type="button" data-close>Thôi</button></div></form>`);
  const inp = d.el.querySelector('[name=v]');
  inp.focus();
  return d.closed.then((v) => (v === 'ok' ? inp.value.trim() : null));
}

export const ICON = {
  cam: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.4"/></svg>',
  scan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M7 12h10"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>',
  merge: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4v5a5 5 0 0 0 5 5h7M18 4v4M14 10l4 4-4 4"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/></svg>',
  box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 8l9-4 9 4v8l-9 4-9-4z"/><path d="M3 8l9 4 9-4M12 12v8"/></svg>',
  money: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6.5 9.5v5M17.5 9.5v5"/></svg>',
  print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M7 9V4h10v5M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><path d="M7 14h10v6H7z"/></svg>',
  crab: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><ellipse cx="12" cy="14" rx="6" ry="4.5"/><path d="M6 12C3 11 2.5 7 4 5M18 12c3-1 3.5-5 2-7M7 18l-2 2M17 18l2 2M9 9.8V8M15 9.8V8"/></svg>',
};

// Máy cầm tay (điện thoại, máy tính bảng) hay máy tính có chuột.
export const tayCam = () => matchMedia('(pointer: coarse)').matches;

// ---------- khâu, quyền ----------
export const stageName = (id) => S.stage[id]?.name || id || '';
export const stagesOn = () => S.me.stages.filter((s) => !(S.me.stagesOff || []).includes(s.id));
export function canDo(flag) {
  const u = S.me?.user;
  if (!u) return false;
  if (u.kind === 'admin') return true;
  return u.kind === 'worker' && !!S.stage[u.role]?.[flag];
}
export const KIND = { giong: 'Lô cua giống', ho: 'Lô hộ nuôi', gom: 'Lô thu gom', lo: 'Lô hàng', thung: 'Thùng', xuat: 'Lô xuất' };
export const STATUS = { 'dang-theo-doi': 'Đang theo dõi', 'da-gop': 'Đã gộp vào lô khác', 'da-tach': 'Đã tách', huy: 'Đã hủy' };

export function distM(a, b) {
  const R = 6371e3, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
export function nearestPlace(lat, lng, role, radius = 1500) {
  let best = null;
  for (const p of S.me.places || []) {
    if (p.lat == null || p.lng == null) continue;
    const d = distM({ lat, lng }, p) - (p.role === role ? 200 : 0);
    if (d <= radius && (!best || d < best.d)) best = { ...p, d: Math.max(0, d) };
  }
  return best;
}

// ---------- ô nhập theo khai báo của khâu ----------
// Ô có gợi ý (sug) hoặc nhớ giá trị đã gõ (mem) hiện danh sách chọn nhanh khi bấm vào ô.
const memKey = (k) => `txc-nho-${k}`;
function memList(k) {
  try { const a = JSON.parse(localStorage.getItem(memKey(k)) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; }
}
export function remember(fields, data) {
  for (const f of fields) {
    if (!f.mem || f.type === 's' || f.type === 'n') continue;
    const v = String(data?.[f.k] || '').trim();
    if (!v || v.length > 80) continue;
    try { localStorage.setItem(memKey(f.k), JSON.stringify([v, ...memList(f.k).filter((x) => x !== v)].slice(0, 8))); } catch { /* đầy bộ nhớ: bỏ qua */ }
  }
}
// Ô chính hiện ngay; ô phụ (more) gom trong mục "Ghi thêm" đóng sẵn, tự mở nếu đã có giá trị.
export function fieldsHtml(fields, { skip = [], values = {} } = {}) {
  const list = fields.filter((f) => !skip.includes(f.k) && !f.money);
  const main = list.filter((f) => !f.more), more = list.filter((f) => f.more);
  const open = more.some((f) => values[f.k] != null && String(values[f.k]).trim() !== '');
  return fieldsOnly(main, values) + (more.length ? `<details class="full more" ${open ? 'open' : ''}><summary>Ghi thêm (không bắt buộc)</summary><div class="grid">${fieldsOnly(more, values)}</div></details>` : '');
}
function fieldsOnly(fields, values) {
  return fields.map((f) => {
    const v = values[f.k] ?? '';
    const lab = `<span>${esc(f.label)}${f.req ? ' <i>*</i>' : ''}</span>`;
    if (f.type === 's') {
      return `<div class="f full" data-k="${f.k}">${lab}<div class="chips" role="radiogroup" aria-label="${esc(f.label)}">${f.opts.map((o) => `<label><input type="radio" name="${f.k}" value="${esc(o)}" ${v === o ? 'checked' : ''}>${esc(o)}</label>`).join('')}</div></div>`;
    }
    const opts = f.sug || f.mem ? [...new Set([...(f.mem ? memList(f.k) : []), ...(f.sug || [])])] : [];
    const dl = opts.length ? `<datalist id="dl-${f.k}">${opts.map((o) => `<option value="${esc(o)}">`).join('')}</datalist>` : '';
    // Ô có mã in sẵn trên tem: thêm nút quét cạnh ô, kết quả tra mã hiện ngay dưới ô.
    if (f.scan) {
      return `<div class="f full" data-k="${f.k}"><label for="q-${f.k}">${lab}</label><div class="acts"><input id="q-${f.k}" name="${f.k}" autocomplete="off" autocapitalize="characters" value="${esc(v)}" style="flex:1;min-width:150px"><button type="button" class="dark" data-quet="${f.k}">${ICON.scan.replace('<svg', '<svg width="22" height="22"')} Quét mã</button></div><small class="note" data-quetkq="${f.k}" aria-live="polite"></small></div>`;
    }
    const attrs = f.type === 'n' ? 'inputmode="decimal" autocomplete="off"' : f.type === 'd' ? 'type="date"' : `autocomplete="off"${opts.length ? ` list="dl-${f.k}"` : ''}`;
    return `<label class="f" data-k="${f.k}">${lab}<input name="${f.k}" ${attrs} value="${esc(v)}" ${f.req ? 'aria-required="true"' : ''}>${dl}</label>`;
  }).join('');
}
export function readFields(root, fields, { skip = [] } = {}) {
  const data = {}, missing = [], invalid = [];
  for (const f of fields) {
    if (skip.includes(f.k)) continue;
    const els = root.querySelectorAll(`[name="${f.k}"]`);
    let v = '';
    if (els[0]?.type === 'radio') v = [...els].find((x) => x.checked)?.value || '';
    else v = (els[0]?.value || '').trim();
    if (v) data[f.k] = v; else if (f.req) missing.push(f);
    // Ô số: gõ chữ, gõ số âm thì báo ngay tại ô.
    if (v && f.type === 'n' && !f.money) {
      const x = /^-?[\d.,\s]+$/.test(v) ? vnNum(v) : null;
      if (x == null) invalid.push({ ...f, why: 'Ô này phải là số, ví dụ 12,5' });
      else if (x < 0 && f.k !== 'nhietDo') invalid.push({ ...f, why: 'Số không được âm' });
    }
  }
  return { data, missing, invalid };
}
// Báo ngay tại ô còn thiếu hoặc gõ sai: tô đỏ ô, ghi dòng nhắc dưới ô, đưa con trỏ tới ô đầu tiên.
// Trả về true nếu có ô cần sửa (màn hình dừng lại, chưa gửi).
export function markFields(root, missing = [], invalid = []) {
  root.querySelectorAll('.f.err').forEach((el) => { el.classList.remove('err'); el.querySelector('.errmsg')?.remove(); });
  const bad = [...missing.map((f) => ({ ...f, why: 'Chưa nhập ô này' })), ...invalid];
  let first = null;
  for (const f of bad) {
    const box = root.querySelector(`[data-k="${f.k}"]`);
    if (!box) continue;
    box.closest('details')?.setAttribute('open', '');
    box.classList.add('err');
    const m = document.createElement('small');
    m.className = 'errmsg'; m.setAttribute('role', 'alert'); m.textContent = f.why;
    box.appendChild(m);
    const inp = box.querySelector('input');
    const clear = () => { box.classList.remove('err'); m.remove(); };
    box.addEventListener('input', clear, { once: true });
    box.addEventListener('change', clear, { once: true });
    first = first || inp || box;
  }
  if (!bad.length) return false;
  toast(`${missing.length ? 'Còn thiếu: ' + missing.map((f) => f.label).join(', ') + '. ' : ''}${invalid.length ? 'Xem lại ô: ' + invalid.map((f) => f.label).join(', ') + '.' : ''}`, 5000);
  first?.scrollIntoView?.({ block: 'center' });
  first?.focus?.();
  return true;
}

// ---------- tiền hàng ----------
// Tiền Việt không có số lẻ; ngoại tệ luôn hiện đủ 2 số lẻ (327,70 USD) cho dễ đối chiếu với hóa đơn.
export const fmtMoney = (x, cur = 'VND') => (x == null || Number.isNaN(Number(x)) ? '' : `${cur === 'VND' ? fmt(x, 0) : Number(x).toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${cur === 'VND' ? 'đ' : cur}`);
export const TRA = { du: 'Trả đủ', 'mot-phan': 'Trả một phần', no: 'Ghi nợ' };
// Giá đang dùng theo bảng giá công ty đặt: ưu tiên đúng loại cua, không có thì giá chung.
export function priceFor(role, evName, loai, cur = 'VND') {
  const ps = (S.me.money?.prices || []).filter((p) => p.role === role && p.ev === evName && p.cur === cur);
  return (loai && ps.find((p) => p.loai === loai)) || ps.find((p) => !p.loai) || null;
}
// Khối nhập tiền cho việc mua bán: giá tự điền theo bảng giá, thành tiền tính ngay,
// chọn Trả đủ / Trả một phần / Ghi nợ. Việc xuất khẩu, nhập khẩu có thêm loại tiền và tỉ giá.
export function moneyWidget(el, { role, ev, form, values = {}, daMuaHo = false }) {
  const m = ev?.money;
  if (!m) { el.innerHTML = ''; return { check: () => null, apply: (d) => d }; }
  const curs = S.me.money?.currencies?.length ? S.me.money.currencies : [{ code: 'VND', name: 'Đồng Việt Nam', rate: 1 }];
  const fx = !!m.fx;
  let cur = fx && curs.find((c) => c.code === values.loaiTien) ? values.loaiTien : 'VND';
  // auto: ô giá còn do app tự điền theo bảng giá. Người dùng đã sửa (kể cả xóa trống) thì app không điền lại.
  let auto = !values.gia;
  // Hàng đã được mua hộ ở khâu trước: tiền hàng đã ghi ở lần mua hộ. Khâu nhận không tự điền giá, tránh tính tiền hai lần.
  const nhacMuaHo = daMuaHo && m.side === 'mua';
  if (nhacMuaHo) auto = false;
  // Mua hộ: người ghi chỉ mua giúp và trả thay bên khác (vựa, đại lý, công ty), được hoa hồng.
  // Máy nhớ lần chọn gần nhất của khâu này để lần sau khỏi gõ lại.
  const agent = !!m.agent;
  const AG_KEY = `txc.muaho.${role}`;
  let last = {};
  if (agent) { try { last = JSON.parse(localStorage.getItem(AG_KEY) || '{}') || {}; } catch { last = {}; } }
  const typed = values.muaKieu != null || values.muaHo != null;
  const ag = agent ? {
    on: typed ? values.muaKieu === 'ho' || (values.muaKieu == null && !!values.muaHo) : !!last.on,
    ten: typed ? values.muaHo || '' : last.ten || '',
    hh: typed ? values.hhGia || '' : last.hh || '',
  } : null;
  el.innerHTML = `<div class="card white money">
    <b>Tiền hàng</b>
    <p class="note">${m.side === 'mua' ? 'Bên nhận hàng trả tiền cho bên giao.' : 'Khách trả tiền cho bên bán.'} Chỉ người ghi và công ty thấy, không hiện cho người mua quét tem. Không mua bán thì để trống ô giá.</p>
    ${nhacMuaHo ? '<p class="bar" id="mDaMuaHo">Lô này có hàng đã được mua hộ, tiền hàng đã ghi lúc mua. Nếu hàng mua hộ cho bạn thì để trống ô giá. Nhập giá lần nữa là tính tiền hai lần.</p>' : ''}
    <div class="grid">
    ${agent ? `<div class="f full" data-k="muaKieu"><span>Ai mua lô này</span><div class="chips" role="radiogroup" aria-label="Ai mua lô này"><label><input type="radio" name="muaKieu" value="tu" ${ag.on ? '' : 'checked'}>Tôi tự mua</label><label><input type="radio" name="muaKieu" value="ho" ${ag.on ? 'checked' : ''}>Mua hộ bên khác</label></div></div>
    <label class="f ag" data-k="muaHo"><span>Mua hộ cho ai (vựa, đại lý, công ty) <i>*</i></span><input name="muaHo" autocomplete="off" maxlength="80" value="${esc(ag.ten)}"></label>
    <label class="f ag" data-k="hhGia"><span>Hoa hồng của tôi (đồng cho 1 kg, hoặc gõ 2%)</span><input name="hhGia" autocomplete="off" inputmode="text" maxlength="12" value="${esc(ag.hh)}"><small class="note">Bên nhờ mua trả tiền hàng, bạn chỉ trả thay. Không có hoa hồng thì để trống.</small></label>` : ''}
    ${fx ? `<div class="f full" data-k="loaiTien"><span>Loại tiền</span><div class="chips" role="radiogroup" aria-label="Loại tiền">${curs.map((c) => `<label><input type="radio" name="loaiTien" value="${esc(c.code)}" ${c.code === cur ? 'checked' : ''}>${esc(c.code === 'VND' ? 'Tiền Việt (đồng)' : `${c.name} (${c.code})`)}</label>`).join('')}</div></div>
    <label class="f" data-k="tiGia" id="mRate"><span id="mRateLab"></span><input name="tiGia" inputmode="decimal" autocomplete="off" value="${esc(values.tiGia || '')}"></label>` : ''}
    <label class="f" data-k="gia"><span id="mGiaLab"></span><input name="gia" inputmode="decimal" autocomplete="off" value="${esc(values.gia || '')}"><small class="note" id="mGiaHint"></small></label>
    <div class="full sum" id="mSum" aria-live="polite"></div>
    <div class="f full" data-k="traNgay"><span>Trả tiền</span><div class="chips" role="radiogroup" aria-label="Trả tiền">${Object.entries(TRA).map(([k, v]) => `<label><input type="radio" name="traNgay" value="${k}" ${values.traNgay === k ? 'checked' : ''}>${v}</label>`).join('')}</div></div>
    <label class="f" data-k="daTra" id="mPaid"><span id="mPaidLab">Số đã trả</span><input name="daTra" inputmode="decimal" autocomplete="off" value="${esc(values.daTra || '')}"></label>
    </div></div>`;
  const q = (n) => el.querySelector(`[name="${n}"]`);
  const kgOf = () => vnNum(form.querySelector('[name="kg"]')?.value);
  const loaiOf = () => form.querySelector('input[name="loai"]:checked')?.value || '';
  const unit = () => (cur === 'VND' ? 'đồng' : cur);
  const agOn = () => agent && el.querySelector('input[name="muaKieu"]:checked')?.value === 'ho';
  // Hoa hồng: số là đồng cho 1 kg; có dấu % là phần trăm tiền hàng. Trả về null nếu trống, {bad} nếu gõ sai.
  const hhOf = (kg, gia) => {
    const tx = (q('hhGia')?.value || '').replace(/\s/g, '');
    if (!tx) return null;
    if (!/^\d[\d.,]*%?$/.test(tx)) return { bad: true };
    if (tx.endsWith('%')) { const pt = vnNum(tx.slice(0, -1)); return pt > 0 && pt <= 100 ? { pt, tien: kg > 0 && gia > 0 ? Math.round(kg * gia * pt / 100) : 0 } : { bad: true }; }
    const g = vnNum(tx);
    return g > 0 ? { gia: g, tien: kg > 0 ? Math.round(kg * g) : 0 } : { bad: true };
  };
  const draw = () => {
    const c = curs.find((x) => x.code === cur);
    $('#mGiaLab', el).textContent = `Giá (${unit()} cho 1 kg)`;
    $('#mPaidLab', el).textContent = `Số đã trả (${unit()})`;
    if (fx) {
      $('#mRate', el).hidden = cur === 'VND';
      $('#mRateLab', el).innerHTML = `Tỉ giá: 1 ${esc(cur)} = ? đồng <i>*</i>`;
    }
    const p = priceFor(role, ev.name, loaiOf(), cur);
    if (auto) q('gia').value = p ? fmt(p.gia, cur === 'VND' ? 0 : 2) : '';
    $('#mGiaHint', el).textContent = p ? `Giá công ty đặt từ ${p.from.split('-').reverse().join('/')}${p.loai ? ` cho ${p.loai}` : ''}: ${fmtMoney(p.gia, cur)}/kg. Sửa được nếu giá thực tế khác.` : '';
    const gia = vnNum(q('gia').value), kg = kgOf();
    const tra = el.querySelector('input[name="traNgay"]:checked')?.value || '';
    $('#mPaid', el).hidden = tra !== 'mot-phan';
    const ho = agOn();
    $$('.ag', el).forEach((x) => { x.hidden = !ho; });
    let t = '';
    if (gia > 0 && kg > 0) {
      const tien = Math.round(kg * gia * (cur === 'VND' ? 1 : 100)) / (cur === 'VND' ? 1 : 100);
      t = `<b>Thành tiền: ${fmtMoney(tien, cur)}</b><span class="note">${fmt(kg)} kg × ${fmtMoney(gia, cur)}</span>`;
      const rate = cur === 'VND' ? 1 : vnNum(q('tiGia')?.value);
      if (cur !== 'VND' && rate > 0) t += `<span class="note">Quy ra tiền Việt: ${fmtMoney(Math.round(tien * rate))} (1 ${esc(cur)} = ${fmt(rate, 4)} đ)</span>`;
      const paid = tra === 'du' ? tien : tra === 'mot-phan' ? vnNum(q('daTra').value) || 0 : 0;
      if (tra) t += `<span class="${tien - paid > 0 ? 'owe' : 'paid'}">${tien - paid > 0 ? `Còn nợ: ${fmtMoney(tien - paid, cur)}` : 'Đã trả đủ'}</span>`;
    } else if (gia > 0) t = '<span class="note">Nhập khối lượng (kg) để tính thành tiền.</span>';
    if (ho) {
      const ten = q('muaHo').value.trim() || 'Bên nhờ mua';
      if (gia > 0 && kg > 0) t += `<span class="note">${esc(ten)} trả tiền hàng, bạn trả thay.</span>`;
      const h = hhOf(kg, gia);
      if (h?.tien > 0) t += `<span><b>Hoa hồng của bạn: ${fmtMoney(h.tien)}</b></span><span class="note">${h.pt ? `${fmt(h.pt, 2)}% tiền hàng` : `${fmt(kg)} kg × ${fmtMoney(h.gia)}`}, ${esc(ten)} trả cho bạn.</span>`;
    }
    $('#mSum', el).innerHTML = t;
  };
  el.addEventListener('input', (e) => {
    if (e.target.name === 'gia') auto = false;
    draw();
  });
  el.addEventListener('change', (e) => {
    if (e.target.name === 'loaiTien') {
      cur = e.target.value;
      const c = curs.find((x) => x.code === cur);
      if (q('tiGia')) q('tiGia').value = cur !== 'VND' && c?.rate ? fmt(c.rate, 4) : '';
      auto = true;
    }
    draw();
  });
  const onForm = (e) => { if (['kg', 'loai'].includes(e.target.name)) draw(); };
  form.addEventListener('input', onForm);
  form.addEventListener('change', onForm);
  // Tỉ giá công ty đặt chỉ điền sẵn lúc mở ô và lúc đổi loại tiền. Người dùng xóa đi để gõ số khác thì app không tự điền lại.
  if (fx && cur !== 'VND' && !q('tiGia').value) { const c0 = curs.find((x) => x.code === cur); if (c0?.rate) q('tiGia').value = fmt(c0.rate, 4); }
  draw();
  return {
    // Phần tiền đang gõ, để giữ lại khi bấm sang việc khác rồi quay lại. Giá do app tự điền theo bảng giá thì không giữ.
    values() {
      const o = currentValues(el);
      if (auto) delete o.gia;
      return o;
    },
    // Ô mua hộ, hoa hồng chỉ gửi đi khi đang chọn "Mua hộ bên khác". Gọi sau check(), trước khi gửi.
    apply(data) {
      if (!agent) return data;
      if (!agOn()) { delete data.muaHo; delete data.hhGia; }
      try { localStorage.setItem(AG_KEY, JSON.stringify(agOn() ? { on: true, ten: q('muaHo').value.trim(), hh: q('hhGia').value.trim() } : { ...last, on: false })); } catch { /* đầy bộ nhớ: bỏ qua */ }
      return data;
    },
    // Trả về câu báo lỗi nếu phần tiền chưa đủ, null nếu ổn.
    check() {
      const gia = q('gia').value.trim();
      const tra = el.querySelector('input[name="traNgay"]:checked')?.value || '';
      if (agOn()) {
        if (!q('muaHo').value.trim()) return 'Mua hộ cho ai? Gõ tên vựa, đại lý hoặc công ty nhờ mua. Tự mua thì chọn "Tôi tự mua".';
        const h = hhOf(kgOf(), vnNum(gia));
        if (h?.bad) return 'Hoa hồng: gõ số đồng cho 1 kg (ví dụ 5.000) hoặc phần trăm (ví dụ 2%).';
        if (h?.pt && !gia) return 'Hoa hồng theo phần trăm cần có giá. Nhập giá, hoặc gõ hoa hồng theo số đồng cho 1 kg.';
        if (h?.gia && !(kgOf() > 0)) return 'Nhập khối lượng (kg) để tính hoa hồng.';
      }
      if (!gia) return tra === 'mot-phan' || q('daTra').value.trim() ? 'Nhập giá để tính tiền, hoặc bỏ trống cả phần trả tiền.' : null;
      if (!(vnNum(gia) > 0)) return 'Giá phải là số lớn hơn 0.';
      if (!(kgOf() > 0)) return 'Nhập khối lượng (kg) để tính thành tiền.';
      if (cur !== 'VND' && !(vnNum(q('tiGia').value) > 0)) return `Nhập tỉ giá: 1 ${cur} bằng bao nhiêu đồng.`;
      if (!tra) return 'Chọn Trả đủ, Trả một phần hoặc Ghi nợ.';
      if (tra === 'mot-phan') {
        const paid = vnNum(q('daTra').value);
        if (!(paid > 0)) return 'Trả một phần: nhập số tiền đã trả.';
        if (paid > kgOf() * vnNum(gia) + 1e-6) return 'Số đã trả lớn hơn thành tiền.';
      }
      return null;
    },
  };
}
export function currentValues(root) {
  const o = {};
  $$('input', root).forEach((i) => { if (i.type === 'radio') { if (i.checked) o[i.name] = i.value; } else if (i.name) o[i.name] = i.value; });
  return o;
}
// Điền giá trị AI đọc được, tô màu cam để người dùng kiểm tra.
export function fillValues(root, fields, values) {
  const keys = [];
  for (const f of fields) {
    const v = values?.[f.k];
    if (v == null || String(v).trim() === '') continue;
    if (f.type === 's') {
      const r = [...root.querySelectorAll(`input[name="${f.k}"]`)].find((i) => i.value.toLowerCase() === String(v).toLowerCase());
      if (r) { r.checked = true; r.closest('.chips')?.classList.add('filled'); r.closest('details')?.setAttribute('open', ''); keys.push(f.k); }
      continue;
    }
    const inp = root.querySelector(`[name="${f.k}"]`);
    if (!inp) continue;
    inp.value = String(v);
    inp.closest('details')?.setAttribute('open', '');
    inp.classList.add('filled');
    inp.addEventListener('input', () => inp.classList.remove('filled'), { once: true });
    keys.push(f.k);
  }
  return keys;
}

// ---------- phần app tự ghi: giờ, vị trí; kèm ô ghi chú. Gom vào một dòng, cần sửa mới bấm mở ----------
export function autoHtml({ at = true, note = true } = {}) {
  return `<details class="more auto" id="auto"><summary><span><b>${at ? '<span data-tom="at"></span>' : 'Vị trí'}</b> · <span data-tom="loc">Đang lấy vị trí…</span><small>${note ? 'App tự ghi. Bấm để sửa hoặc thêm ghi chú' : 'App tự ghi. Bấm để sửa'}</small></span></summary>
    <div class="autoin">${at ? `<label class="f"><span>Thời gian</span><input type="datetime-local" name="at" value="${localInput()}"></label>` : ''}
    <div id="loc"></div>
    ${note ? '<label class="f"><span>Ghi chú</span><textarea name="note" rows="2"></textarea></label>' : ''}</div></details>`;
}
export function autoWire(root = document) {
  const at = root.querySelector('#auto [name="at"]'), tom = root.querySelector('[data-tom="at"]');
  if (!at) return;
  const ve = () => {
    const [d, h] = String(at.value || localInput()).split('T');
    tom.textContent = `${h.slice(0, 5)} ${d === localInput().slice(0, 10) ? 'hôm nay' : 'ngày ' + d.split('-').reverse().join('/')}`;
  };
  at.addEventListener('input', ve);
  ve();
}

// ---------- vị trí ----------
export function locWidget(el, role) {
  const st = { lat: null, lng: null, acc: null, gps: null, placeId: '' };
  const places = S.me.places || [];
  const mine = places.find((p) => p.id === S.me.user?.placeId);
  let msg = 'Đang lấy vị trí…';
  const draw = () => {
    el.innerHTML = `<div class="card white"><b>Vị trí</b><p class="note" aria-live="polite">${msg}</p>
      <div class="acts"><button type="button" class="sm" data-l="retry">Lấy lại vị trí</button>
      ${places.length ? `<select data-l="pick" aria-label="Chọn điểm đã đăng ký" style="flex:1;min-width:200px"><option value="">Chọn điểm đã đăng ký…</option>${places.map((p) => `<option value="${esc(p.id)}" ${st.placeId === p.id ? 'selected' : ''}>${esc(p.name)} · ${esc(p.code)}</option>`).join('')}</select>` : ''}</div></div>`;
  };
  // tom: câu ngắn hiện ở dòng thu gọn; thieu: chưa có vị trí nào, cần người dùng bấm vào.
  const tomEl = el.closest('details')?.querySelector('[data-tom="loc"]');
  const say = (m, tom, thieu = false) => {
    msg = m; draw();
    if (tomEl) { tomEl.textContent = tom; tomEl.classList.toggle('thieu', thieu); }
  };
  const ten = () => { const p = nearestPlace(st.lat, st.lng, role); return p ? `gần ${p.name}` : 'đã có vị trí'; };
  const near = () => {
    const p = nearestPlace(st.lat, st.lng, role);
    return p ? ` Gần ${esc(p.name)} (mã địa điểm ${esc(p.code)}).` : ' Chưa gần điểm đăng ký nào.';
  };
  st.get = () => {
    if (!navigator.geolocation) { say(fallbackMsg('Máy không có định vị.'), ...hut()); return; }
    say('Đang lấy vị trí…', 'Đang lấy vị trí…');
    navigator.geolocation.getCurrentPosition((p) => {
      st.lat = p.coords.latitude; st.lng = p.coords.longitude; st.acc = Math.round(p.coords.accuracy); st.gps = 'thiet-bi';
      say(`Đã lấy vị trí điện thoại${st.acc ? ` (sai số khoảng ${st.acc} m)` : ''}.${near()}`, ten());
    }, (e) => {
      if (st.gps === 'anh') return;
      if (st.placeId) return;
      say(fallbackMsg(e.code === 1 ? 'Chưa cho phép lấy vị trí.' : 'Chưa lấy được vị trí.'), ...hut());
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  };
  const fallbackMsg = (why) => `${why} ${mine ? `Sẽ dùng điểm đăng ký của bạn: ${esc(mine.name)}.` : 'Bật định vị rồi bấm Lấy lại, hoặc chọn điểm đã đăng ký.'}`;
  const hut = () => (mine ? [`tại ${mine.name}`] : ['chưa có vị trí, bấm vào đây', true]);
  st.fromPhoto = (lat, lng) => {
    if (st.gps === 'thiet-bi') return;
    st.lat = lat; st.lng = lng; st.acc = null; st.gps = 'anh';
    say(`Lấy vị trí từ ảnh vừa chụp.${near()}`, ten());
  };
  st.body = () => ({ lat: st.lat, lng: st.lng, acc: st.acc, gps: st.gps, placeId: st.placeId || undefined });
  el.addEventListener('click', (e) => { if (e.target.closest('[data-l="retry"]')) st.get(); });
  el.addEventListener('change', (e) => {
    if (!e.target.matches('[data-l="pick"]')) return;
    st.placeId = e.target.value;
    const p = places.find((x) => x.id === st.placeId);
    say(p ? `Đã chọn điểm ${esc(p.name)} (mã địa điểm ${esc(p.code)}).` : 'Đã bỏ chọn điểm.', ...(p ? [`tại ${p.name}`] : st.lat != null ? [ten()] : hut()));
  });
  draw();
  st.get();
  return st;
}

// ---------- ảnh, đọc chữ ----------
let exifrP = null;
function loadExifr() {
  if (window.exifr) return Promise.resolve(window.exifr);
  if (!exifrP) exifrP = new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = '/static/vendor/exifr.js';
    s.onload = () => ok(window.exifr);
    s.onerror = () => { exifrP = null; no(new Error('exifr')); };
    document.head.appendChild(s);
  });
  return exifrP;
}
export async function shrink(file, max = 1600) {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const sc = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close?.();
    return await new Promise((ok) => c.toBlob((b) => ok(b || file), 'image/jpeg', 0.82));
  } catch { return file; }
}
export function photoWidget(el, { role, type, fields, form, loc, ocr = true }) {
  const st = { ids: [], blobs: [], ocrKeys: [] };
  const canOcr = ocr && S.me.ocr;
  el.innerHTML = `<div class="phbox"><label class="btn pick">${ICON.cam}${tayCam() ? 'Chụp ảnh' : 'Thêm ảnh'}<input type="file" accept="image/*" capture="environment"></label>
    <span class="note" data-p="msg" aria-live="polite">Phiếu cân, biên bản, nhãn thùng.${canOcr ? ' AI đọc chữ, điền sẵn; bạn kiểm tra lại.' : ' Không có cũng được.'}</span>
    ${canOcr ? '<span class="chips"><label><input type="checkbox" data-p="ocr" checked>AI điền sẵn</label></span>' : ''}
    <div class="thumbs"></div></div>`;
  const msg = (t) => { el.querySelector('[data-p="msg"]').textContent = t; };
  el.querySelector('input[type=file]').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (st.ids.length + st.blobs.length >= 12) { msg('Tối đa 12 ảnh mỗi lần ghi.'); return; }
    msg('Đang xử lý ảnh…');
    try {
      const ex = await loadExifr();
      const g = await ex.gps(file);
      if (g && Number.isFinite(g.latitude)) loc?.fromPhoto(g.latitude, g.longitude);
    } catch { /* ảnh không có tọa độ */ }
    const blob = await shrink(file);
    const img = document.createElement('img');
    img.src = URL.createObjectURL(blob);
    img.alt = 'Ảnh vừa chụp';
    el.querySelector('.thumbs').appendChild(img);
    if (!navigator.onLine) { st.blobs.push(blob); msg('Ảnh lưu trong máy, sẽ gửi khi có sóng.'); return; }
    let id;
    try { id = await uploadBlob(blob); st.ids.push(id); } catch (err) {
      if (err.offline) { st.blobs.push(blob); msg('Ảnh lưu trong máy, sẽ gửi khi có sóng.'); } else msg(err.message);
      return;
    }
    const ocrOn = el.querySelector('[data-p="ocr"]')?.checked;
    if (!canOcr || !ocrOn) { msg('Đã gửi ảnh.'); return; }
    msg('AI đang đọc chữ trên ảnh…');
    try {
      const r = await api('/ocr', { method: 'POST', body: { photoId: id, role, type: type() } });
      if (!r.ok) { msg(r.reason || 'AI chưa đọc được ảnh này. Nhập tay giúp.'); return; }
      const keys = fillValues(form(), fields(), r.values || {});
      st.ocrKeys.push(...keys.filter((k) => !st.ocrKeys.includes(k)));
      msg(keys.length ? `AI đã điền ${keys.length} ô, tô màu cam. Kiểm tra lại từng ô trước khi lưu.` : 'AI không thấy số liệu phù hợp trong ảnh. Nhập tay giúp.');
    } catch (err) { msg(err.message); }
  });
  return st;
}

// ---------- sổ tiền: một dòng mua bán, hộp ghi trả tiền ----------
export function moneyRowHtml(x, canPay) {
  return `<div class="mrow${x.hh ? ' hh' : ''}"><span class="a">${esc(x.nguoiTra)} → ${esc(x.nguoiNhan)}${x.hh ? ' <em class="tag">hoa hồng mua hộ</em>' : x.traThay ? ` <em class="tag">${esc(x.traThay)} mua hộ, trả thay</em>` : ''}</span><span class="x ${x.conLai > 0 ? 'owe' : ''}">${x.conLai > 0 ? 'Còn nợ ' + fmtMoney(x.conLai, x.cur) : 'Đã trả đủ'}</span>
    <span class="d">${showT(x.at)} · ${esc(x.type)}${x.loai ? ' · ' + esc(x.loai) : ''} · ${x.hh ? (x.gia != null ? `${fmt(x.kg)} kg × ${fmtMoney(x.gia)}` : `${esc(x.hhGia)} tiền hàng`) : `${fmt(x.kg)} kg × ${fmtMoney(x.gia, x.cur)}`} = <b>${fmtMoney(x.tien, x.cur)}</b>${x.tiGia ? ` · tỉ giá ${fmt(x.tiGia, 4)} · quy ra ${fmtMoney(x.tienVnd)}` : ''}${x.daTra > 0 && x.conLai > 0 ? ` · đã trả ${fmtMoney(x.daTra, x.cur)}` : ''}<br>${esc(x.codes.slice(0, 4).join(', '))}${x.codes.length > 4 ? ` và ${x.codes.length - 4} mã khác` : ''}${x.payments.length ? '<br>' + x.payments.map((p) => `Trả ${fmtMoney(p.amount, x.cur)} ngày ${showT(p.at, true)}${p.method ? ' (' + esc(p.method) + ')' : ''}${p.payer ? ` · <b>${esc(p.payer)} trả thay</b>` : ''}`).join('; ') : ''}</span>
    ${x.benMua ? `<span class="d pair ${x.benMua.lech.length ? 'bad' : ''}">${benMuaHtml(x.benMua)}</span>` : ''}
    ${canPay && x.conLai > 0 ? `<span class="d"><button type="button" class="sm dark" data-pay="${esc(x.grp)}">Ghi trả tiền</button></span>` : ''}</div>`;
}
// Bên mua cũng ghi lần mua bán này: hiện ngay dưới dòng của bên bán, báo khớp hay lệch. Không cộng thêm vào tổng.
function benMuaHtml(m) {
  const tien = m.cur ? fmtMoney(m.tien, m.cur) : `≈ ${fmtMoney(m.tienVnd)}`;
  return `<b>Bên mua cũng ghi</b> (${esc(m.ten || 'bên mua')}, ${esc(m.type)}${m.n > 1 ? `, ${m.n} lần` : ''}): ${fmt(m.kg)} kg${m.gia != null && m.cur ? ` × ${fmtMoney(m.gia, m.cur)}` : ''} = ${tien}${m.cur && m.cur !== 'VND' ? ` (≈ ${fmtMoney(m.tienVnd)})` : ''}, ${m.conNo ? (m.cur ? `còn nợ ${fmtMoney(m.conLai, m.cur)}` : 'còn nợ') : 'đã trả đủ'}.
    ${m.lech.length ? `<br><b>Hai bên ghi lệch:</b> ${esc(m.lech.join('; '))}. Hỏi lại hai bên rồi sửa cho khớp.` : ' Hai bên ghi khớp.'} Chỉ tính một lần vào công nợ.`;
}
// Ai đưa tiền: mặc định là bên nợ. Bên khác trả thẳng (ví dụ nhà nhập khẩu trả luôn cho lái,
// lái trả thay cho vựa) thì chọn "Bên khác trả thay" và gõ tên bên đó.
export function payerHtml(x) {
  // Lần mua hộ: người mua hộ thường là người đưa tiền, nên chọn sẵn "Bên khác trả thay" với tên người mua hộ.
  const thay = !!x.traThay;
  return `<div class="f"><span>Ai đưa tiền</span><div class="chips" role="radiogroup" aria-label="Ai đưa tiền"><label><input type="radio" name="payKieu" value="no" ${thay ? '' : 'checked'}>${esc(x.nguoiTra || 'Bên nợ')}</label><label><input type="radio" name="payKieu" value="thay" ${thay ? 'checked' : ''}>Bên khác trả thay</label></div></div>
    <label class="f" data-payer ${thay ? '' : 'hidden'}><span>Tên bên trả thay <i>*</i></span><input name="payer" autocomplete="off" maxlength="80" value="${esc(x.traThay || '')}"><small class="note">Khoản này vẫn trừ vào nợ của ${esc(x.nguoiTra || 'bên nợ')}. Hai bên tự hoàn lại hoặc cấn trừ với nhau.</small></label>`;
}
export function payerWire(f) {
  const box = f.querySelector('[data-payer]');
  f.querySelectorAll('input[name="payKieu"]').forEach((r) => { r.onchange = () => { box.hidden = f.payKieu.value !== 'thay'; if (!box.hidden) f.payer.focus(); }; });
}
// Tên bên trả thay; '' nếu bên nợ tự trả; null nếu chọn trả thay mà chưa gõ tên.
export function payerOf(f) {
  if (f.payKieu?.value !== 'thay') return '';
  return f.payer.value.trim() || null;
}
// Hộp ghi trả tiền cho một lần mua bán. Trả về true nếu đã ghi.
export async function payDialog(x) {
  const d = openDialog(`<form method="dialog" class="home"><h3>Ghi trả tiền</h3>
    <p>${esc(x.nguoiTra)} trả cho ${esc(x.nguoiNhan)}<br><b>Còn nợ ${fmtMoney(x.conLai, x.cur)}</b></p>
    <label class="f"><span>Số tiền trả lần này (${x.cur === 'VND' ? 'đồng' : esc(x.cur)})</span><input name="amount" inputmode="decimal" autocomplete="off" value="${fmt(x.conLai, x.cur === 'VND' ? 0 : 2)}"></label>
    <div class="f"><span>Cách trả</span><div class="chips" role="radiogroup" aria-label="Cách trả"><label><input type="radio" name="method" value="Tiền mặt" checked>Tiền mặt</label><label><input type="radio" name="method" value="Chuyển khoản">Chuyển khoản</label></div></div>
    ${payerHtml(x)}
    <label class="f"><span>Ghi chú</span><input name="note" autocomplete="off"></label>
    <div class="acts"><button class="pri" value="ok">Lưu lần trả</button><button type="button" data-close>Thôi</button></div></form>`);
  const f = d.el.querySelector('form');
  payerWire(f);
  const v = await d.closed;
  if (v !== 'ok') return false;
  const amount = vnNum(f.amount.value);
  if (!(amount > 0)) { toast('Số tiền trả phải lớn hơn 0.'); return false; }
  const payer = payerOf(f);
  if (payer === null) { toast('Bên khác trả thay: gõ tên bên đã trả tiền.', 5000); return false; }
  try {
    await api(`/money/${enc(x.grp)}/pay`, { method: 'POST', body: { amount, method: f.method.value, note: f.note.value, payer } });
    toast('Đã ghi lần trả tiền.');
    return true;
  } catch (e) { toast(e.message, 6000); return false; }
}

// ---------- ghép lô: số kg lấy từ từng lô nguồn ----------
// Mặc định lấy hết số còn lại; sửa số nhỏ hơn thì phần dư vẫn ở lô cũ.
const layCon = (l) => l.kgCon ?? l.curKg ?? l.kg ?? null;
export function layHtml(lots, bo = false) {
  return `<div class="lots" style="margin-top:8px">${lots.map((l) => `<div class="lot" style="cursor:default"><span class="c">${esc(l.code)}</span><span class="k">${bo ? `<button type="button" class="sm ghost" data-rm="${esc(l.id)}">Bỏ</button>` : ''}</span>
    <span class="s">${esc(KIND[l.kind] || 'Lô')}${l.maHo ? ' · hộ ' + esc(l.maHo) : ''}${layCon(l) != null ? ` · còn ${fmt(layCon(l))} kg` : ''}</span>
    ${layCon(l) != null ? `<label class="f" data-k="lay-${esc(l.id)}" style="grid-column:1/-1"><span>Lấy bao nhiêu kg</span><input name="lay-${esc(l.id)}" data-lay="${esc(l.id)}" inputmode="decimal" autocomplete="off" value="${esc(l.layKg ?? fmt(layCon(l)))}"></label>` : ''}</div>`).join('')}</div>`;
}
export function layWire(root, lots, tong) {
  const tinh = () => tong(lots.length, lots.reduce((a, l) => a + (vnNum(root.querySelector(`[data-lay="${l.id}"]`)?.value) || 0), 0));
  root.querySelectorAll('[data-lay]').forEach((i) => i.addEventListener('input', () => { const l = lots.find((x) => x.id === i.dataset.lay); if (l) l.layKg = i.value; tinh(); }));
  tinh();
}
// Trả về { <mã lô nguồn>: kg } cho các lô chỉ lấy một phần; null nếu có ô sai (đã báo tại ô).
export function layRead(root, lots) {
  const lay = {}, sai = [];
  for (const l of lots) {
    const con = layCon(l), i = root.querySelector(`[data-lay="${l.id}"]`);
    if (!i) continue;
    const v = /^-?[\d.,\s]+$/.test(i.value.trim()) ? vnNum(i.value) : null;
    const f = { k: `lay-${l.id}`, label: l.code };
    if (!(v > 0)) sai.push({ ...f, why: 'Số kg lấy phải lớn hơn 0' });
    else if (v > con + 0.005) sai.push({ ...f, why: `Lô này chỉ còn ${fmt(con)} kg` });
    else if (Math.abs(v - con) > 0.005) lay[l.id] = i.value.trim();
  }
  return markFields(root, [], sai) ? null : lay;
}
