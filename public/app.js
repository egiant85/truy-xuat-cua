// App chính: đăng nhập, trang của từng khâu, quét mã và ghi khâu, hộ nuôi báo thu hoạch.
import {
  S, $, $$, esc, enc, fmt, showT, api, toast, cid, go, live, vnNum, ICON, stageName, stagesOn, canDo, KIND, STATUS,
  fromLocalInput, fieldsHtml, readFields, markFields, apiKg, uploadBlob, currentValues, autoHtml, autoWire, locWidget, photoWidget, confirmBox, tayCam,
  moneyWidget, remember, fmtMoney, TRA, moneyRowHtml, payDialog,
} from '/static/ui.js';
import { openScanner, parseCode } from '/static/scan.js';
import * as Q from '/static/queue.js';

const main = $('#main');
const admin = () => import('/static/admin.js');

const ROUTES = [
  [/^\/app$/, home],
  [/^\/app\/ghi\/([^/]+)$/, (m, t) => recordPage(decodeURIComponent(m[1]).toUpperCase(), t)],
  [/^\/app\/tao$/, createPage],
  [/^\/app\/nhat-ky$/, diaryPage],
  [/^\/app\/cua-toi$/, minePage],
  [/^\/app\/gop$/, mergePage],
  [/^\/app\/dong-thung$/, packPage],
  [/^\/app\/so-tien$/, myMoneyPage],
  [/^\/app\/(tong-quan|kiem-soat|lo|phieu|tien|tem|nguoi|xuat|cai-dat)(?:\/([^/]+))?$/, async (m, t) => {
    if (!S.me.user) return landing();
    if (S.me.user.kind !== 'admin') { go('/app', true); return; }
    (await admin()).page(m[1], m[2], main, t);
  }],
];
const TABS = [['tong-quan', 'Tổng quan'], ['kiem-soat', 'Kiểm soát'], ['lo', 'Lô hàng'], ['phieu', 'Phiếu ngày'], ['tien', 'Tiền hàng'], ['tem', 'Tem QR'], ['nguoi', 'Người dùng và điểm'], ['xuat', 'Xuất dữ liệu'], ['cai-dat', 'Cài đặt']];

// App mở lâu (cả ngày trên điện thoại): mỗi phút làm mới bảng giá, tỉ giá, quyền của người dùng.
let meAt = Date.now();
async function refreshMe() {
  if (!navigator.onLine || Date.now() - meAt < 60e3) return;
  meAt = Date.now();
  try {
    const me = await api('/me');
    S.me = me;
    S.stage = Object.fromEntries(me.stages.map((s) => [s.id, s]));
    localStorage.setItem('txc-me', JSON.stringify(me));
    drawWho();
  } catch { /* mất sóng: dùng bản đang có */ }
}

async function render() {
  const t = ++S.tok;
  refreshMe();
  const path = location.pathname.replace(/\/+$/, '') || '/app';
  drawTabs(path);
  drawFab(path);
  window.scrollTo(0, 0);
  for (const [re, fn] of ROUTES) {
    const m = path.match(re);
    if (!m) continue;
    try { await fn(m, t); } catch (e) {
      if (live(t)) main.innerHTML = `<div class="card"><h3>Chưa mở được</h3><p>${esc(e.message)}</p><div class="acts"><button class="dark" id="again">Thử lại</button><a class="btn" href="/app" data-go>Về trang chính</a></div></div>`;
      $('#again')?.addEventListener('click', render);
    }
    return;
  }
  main.innerHTML = '<h2>Không có trang này</h2><p><a href="/app" data-go>Về trang chính</a></p>';
}
S.render = render;

function drawTabs(path) {
  const nav = $('#tabs');
  if (S.me.user?.kind !== 'admin') { nav.classList.add('hide'); return; }
  nav.classList.remove('hide');
  nav.firstElementChild.innerHTML = TABS.map(([k, l]) => `<a href="/app/${k}" data-go class="${path.startsWith('/app/' + k) ? 'on' : ''}">${l}</a>`).join('');
  nav.querySelector('.on')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
}
function drawFab(path) {
  let f = $('#fab');
  const show = S.me.user && S.me.user.kind !== 'farmer' && S.me.user.kind !== 'helper' && path !== '/app' && !/^\/app\/(ghi\/|tao$|nhat-ky$|gop$|dong-thung$)/.test(path);
  if (!show) { f?.remove(); return; }
  if (!f) {
    f = document.createElement('button');
    f.id = 'fab'; f.className = 'fab'; f.type = 'button';
    f.innerHTML = `${ICON.scan}<span>Quét</span>`;
    f.setAttribute('aria-label', 'Quét mã QR');
    f.addEventListener('click', scanAndGo);
    document.body.appendChild(f);
  }
}
async function drawWho() {
  const u = S.me?.user;
  const n = (await Q.list()).length;
  const role = !u ? '' : u.kind === 'admin' ? 'Công ty' : u.kind === 'farmer' ? `Hộ ${u.maHo || ''}` : u.kind === 'helper' ? `Ghi giúp ${u.households.length} hộ` : stageName(u.role);
  $('#who').innerHTML = `${u ? `<b>${esc(u.name)}</b>${esc(role)}` : ''}${!navigator.onLine ? '<span class="net">Mất sóng</span>' : ''}${n ? `<span class="net">Chờ gửi ${n}</span>` : ''}`;
}

// Chrome, Edge trên điện thoại và máy tính cho phép cài app bằng một lần bấm: giữ lại lời mời để hiện nút ở trang chính.
let moiCai = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  moiCai = e;
  const cu = $('#cai');
  if (cu) cu.innerHTML = installHint();
});
window.addEventListener('appinstalled', () => { moiCai = null; const cu = $('#cai'); if (cu) cu.innerHTML = ''; });
document.addEventListener('click', async (e) => {
  if (!e.target.closest('[data-cai]') || !moiCai) return;
  const m = moiCai;
  moiCai = null;
  m.prompt();
  await m.userChoice.catch(() => {});
  const cu = $('#cai');
  if (cu) cu.innerHTML = installHint();
});

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-go]');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  go(a.getAttribute('href'));
});
window.addEventListener('popstate', render);

export async function scanAndGo() {
  const c = await openScanner({ title: 'Quét tem thùng, mã lô' });
  if (c) go(`/app/ghi/${enc(c)}`);
}

async function boot() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  try {
    S.me = await api('/me');
    localStorage.setItem('txc-me', JSON.stringify(S.me));
  } catch (e) {
    const c = localStorage.getItem('txc-me');
    if (!c) { main.innerHTML = `<div class="card"><h3>Chưa kết nối được</h3><p>${esc(e.message)} Kiểm tra sóng điện thoại rồi mở lại.</p></div>`; return; }
    S.me = JSON.parse(c);
  }
  S.stage = Object.fromEntries(S.me.stages.map((s) => [s.id, s]));
  Q.onChange(drawWho);
  window.addEventListener('online', () => { drawWho(); Q.flush(); });
  window.addEventListener('offline', drawWho);
  drawWho();
  Q.flush();
  render();
}

// ---------- chưa đăng nhập ----------
function landing() {
  main.innerHTML = `<div class="home">
    <h2>Truy xuất nguồn gốc cua</h2>
    <button class="tile pri" id="pubScan"><span class="ic">${ICON.scan}</span><span><b>Quét mã trên thùng</b><small>Xem cua từ hộ nào, qua những khâu nào</small></span></button>
    <div class="card"><h3>Người ghi ở các khâu</h3><p>Mở đường dẫn công ty gửi qua Zalo. Bấm vào là dùng được, không cần mật khẩu. Đường dẫn hỏng hoặc mất thì báo công ty gửi đường dẫn mới.</p></div>
    <details class="card white"><summary>Đăng nhập tài khoản công ty</summary>
      <form id="login" class="grid" style="margin-top:10px">
        <label class="f full"><span>Tên đăng nhập</span><input name="login" autocomplete="username" required></label>
        <label class="f full"><span>Mật khẩu</span><input name="password" type="password" autocomplete="current-password" required></label>
        <div class="full acts"><button class="dark">Đăng nhập</button><span class="note" id="lmsg" aria-live="polite"></span></div>
      </form></details></div>`;
  $('#pubScan').onclick = async () => {
    const c = await openScanner({ title: 'Quét mã trên thùng' });
    if (c) location.href = `/xem/${enc(c)}`;
  };
  $('#login').onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    try {
      await api('/login', { method: 'POST', body: { login: f.get('login'), password: f.get('password') } });
      S.me = await api('/me');
      localStorage.setItem('txc-me', JSON.stringify(S.me));
      drawWho();
      go('/app/tong-quan', true);
    } catch (err) { $('#lmsg').textContent = err.message; }
  };
}

// ---------- trang chính ----------
async function home(m, t) {
  const u = S.me.user;
  if (!u) return landing();
  if (u.kind === 'admin') return go('/app/tong-quan', true);
  if (u.kind === 'farmer' || u.kind === 'helper') return farmerHome(t);
  const st = S.stage[u.role];
  const cre = st?.evs.find((e) => e.creates) || st?.evs.find((e) => !e.diary);
  main.innerHTML = `<div class="home">
    <div><div class="hello">Chào ${esc(u.name)}</div><div class="stage">${esc(st?.name || '')}</div><div class="note">${esc(st?.desc || '')}</div></div>
    ${u.needsApproval ? '<div class="bar info">Phần bạn ghi sẽ chờ công ty xác nhận rồi mới hiện cho người mua xem.</div>' : ''}
    <button class="tile pri" id="scan"><span class="ic">${ICON.scan}</span><span><b>Quét mã QR</b><small>Quét tem trên thùng, lô hàng để ghi phần việc của bạn</small></span></button>
    ${st?.canCreate && cre ? `<a class="tile dark" href="/app/tao" data-go><span class="ic">${ICON.plus}</span><span><b>${esc(cre.creates ? cre.name : 'Tạo lô mới')}</b><small>Hàng chưa có tem, chưa có mã: tạo lô mới</small></span></a>` : ''}
    ${st?.canBox ? `<a class="tile dark" href="/app/dong-thung" data-go><span class="ic">${ICON.box}</span><span><b>Đóng thùng, in tem</b><small>Chọn lô, nhập số thùng, app tạo mã và tem cho từng thùng</small></span></a>` : ''}
    ${st?.canMerge ? `<a class="tile light" href="/app/gop" data-go><span class="ic">${ICON.merge}</span><span><b>Gộp lô</b><small>Quét nhiều lô, gộp thành một lô hoặc một thùng</small></span></a>` : ''}
    <div id="qcard"></div>
    ${st?.evs.some((e) => e.money) ? `<a class="tile light" href="/app/so-tien" data-go><span class="ic">${ICON.money}</span><span><b>Sổ tiền hàng</b><small>Tiền đã trả, còn nợ; ghi trả nợ</small></span></a>` : ''}
    <a class="tile light" href="/app/cua-toi" data-go><span class="ic">${ICON.list}</span><span><b>Lần ghi của tôi</b><small>Xem lại các lần đã ghi</small></span></a>
    <details class="card white" ${tayCam() ? '' : 'open'}><summary>Không quét được? Gõ mã</summary>
      <form id="typed" class="acts" style="margin-top:8px"><input name="c" placeholder="Mã in dưới QR" aria-label="Mã in dưới QR" style="flex:1;min-width:180px"><button class="dark">Mở</button></form></details>
    <div id="cai">${installHint()}</div>
  </div>`;
  $('#scan').onclick = scanAndGo;
  $('#typed').onsubmit = (e) => { e.preventDefault(); const c = parseCode(e.target.c.value); if (c) go(`/app/ghi/${enc(c)}`); else toast('Mã không đúng dạng.'); };
  queueCard($('#qcard'));
}
function farmerHome() {
  const u = S.me.user;
  main.innerHTML = `<div class="home">
    <div><div class="hello">Chào ${esc(u.name)}</div><div class="stage">${u.kind === 'farmer' ? `Hộ ${esc(u.maHo || '')}` : 'Ghi giúp hộ nuôi'}</div>
    <div class="note">${u.kind === 'helper' ? `Ghi giúp ${u.households.length} hộ: ${esc(u.households.map((h) => h.maHo).join(', '))}` : esc(u.xa ? (/^(xã|phường|thị trấn|đặc khu)\s/i.test(u.xa) ? u.xa : 'Xã ' + u.xa) : '')}</div></div>
    <a class="tile pri" href="/app/tao" data-go><span class="ic">${ICON.crab}</span><span><b>Báo thu hoạch</b><small>Ghi số kg cua vừa bắt, gửi cho công ty</small></span></a>
    <a class="tile dark" href="/app/nhat-ky" data-go><span class="ic">${ICON.book}</span><span><b>Nhật ký ao</b><small>Cho ăn, thả giống, dùng thuốc, chế phẩm</small></span></a>
    <div id="qcard"></div>
    <a class="tile light" href="/app/cua-toi" data-go><span class="ic">${ICON.list}</span><span><b>Lần gửi của tôi</b><small>Xem lần nào công ty đã xác nhận</small></span></a>
    <p class="note">Phần hộ gửi chỉ hiện cho người mua sau khi công ty xác nhận. App không hỏi họ tên, số căn cước hay số điện thoại.</p>
    <div id="cai">${installHint()}</div>
  </div>`;
  queueCard($('#qcard'));
}
function installHint() {
  if (matchMedia('(display-mode: standalone)').matches) return '';
  if (moiCai) return `<button type="button" class="tile light" data-cai><span class="ic">${ICON.plus}</span><span><b>Cài app vào máy này</b><small>Bấm một lần, lần sau mở bằng biểu tượng, không cần tìm lại đường dẫn</small></span></button>`;
  return '<details class="card white"><summary>Đưa app ra màn hình chính</summary><p>Điện thoại Android (Chrome): bấm dấu ba chấm góc trên, chọn "Thêm vào màn hình chính".<br>iPhone (Safari): bấm nút Chia sẻ, chọn "Thêm vào MH chính".<br>Lần sau bấm biểu tượng là vào thẳng, không cần mở lại Zalo.</p></details>';
}
async function queueCard(el) {
  const items = await Q.list();
  if (!items.length) { el.innerHTML = ''; return; }
  const bad = items.filter((i) => i.error);
  el.innerHTML = `<div class="card confirm"><b>${items.length} lần ghi đang chờ gửi</b>
    <p class="note">${navigator.onLine ? 'Đang có sóng, bấm Gửi ngay.' : 'Đang mất sóng. Có sóng app tự gửi, không cần ghi lại.'}</p>
    ${bad.map((i) => `<div class="bar">${esc(i.label || 'Lần ghi')}: ${esc(i.error)} <button class="sm danger" data-del="${esc(i.id)}">Bỏ lần ghi này</button></div>`).join('')}
    <button class="dark" id="flush">Gửi ngay</button></div>`;
  $('#flush', el).onclick = async () => { const r = await Q.flush(); toast(r.sent ? `Đã gửi ${r.sent} lần ghi.` : 'Chưa gửi được, thử lại sau.'); queueCard(el); };
  $$('[data-del]', el).forEach((b) => { b.onclick = async () => { if (await confirmBox('Bỏ lần ghi này? Dữ liệu chưa gửi sẽ mất.', 'Bỏ')) { await Q.remove(b.dataset.del); queueCard(el); } }; });
}

// ---------- quét mã xong: ghi khâu ----------
async function lookup(code) {
  return api(`/lookup/${enc(code)}`);
}
function needLogin(code) {
  main.innerHTML = `<div class="home"><h2>Mã ${esc(code)}</h2>
    <p>Bạn chưa vào app nên chưa ghi được. Mở đường dẫn công ty gửi qua Zalo trước, rồi quét lại tem.</p>
    <a class="btn pri big" href="/xem/${enc(code)}">Xem nguồn gốc mã này</a></div>`;
}

async function recordPage(code, t) {
  const u = S.me.user;
  if (!u) return needLogin(code);
  main.innerHTML = '<p>Đang tra mã…</p>';
  let info = null, offline = false;
  try { info = await api(`/lookup/${enc(code)}?scan=1`); } catch (e) { if (e.offline) offline = true; else throw e; }
  if (!live(t)) return;
  if (info?.kind === 'none') {
    main.innerHTML = `<div class="home"><h2>Không thấy mã</h2><p class="big">${esc(code)}</p><p>Mã chưa có trong hệ thống. Kiểm tra mã in dưới QR, hoặc tem này không phải của công ty.</p><button class="tile pri" id="again"><span class="ic">${ICON.scan}</span><span><b>Quét lại</b></span></button></div>`;
    $('#again').onclick = scanAndGo;
    return;
  }
  if (info?.kind === 'blank-tag') return blankTag(code);
  if (u.kind === 'farmer' || u.kind === 'helper') {
    main.innerHTML = `<div class="home"><h2>Mã ${esc(code)}</h2><p>Hộ nuôi không cần ghi vào tem thùng. Để báo cua vừa bắt, dùng nút Báo thu hoạch.</p>
      <a class="tile pri" href="/app/tao" data-go><span class="ic">${ICON.crab}</span><span><b>Báo thu hoạch</b></span></a><a class="btn ghost" href="/xem/${enc(code)}">Xem nguồn gốc mã này</a></div>`;
    return;
  }
  const lot = info?.lot;
  if (lot?.status === 'huy') {
    main.innerHTML = `<div class="home"><h2>Lô đã hủy</h2><p class="big">${esc(code)}</p><p>Lô này đã bị công ty hủy, không ghi thêm được. Báo công ty nếu thấy sai.</p></div>`;
    return;
  }
  const roles = u.kind === 'admin' ? stagesOn() : [S.stage[u.role]].filter(Boolean);
  if (!roles.length) { main.innerHTML = '<p>Tài khoản chưa được giao khâu. Báo công ty.</p>'; return; }
  let role = u.kind === 'admin' ? (S.stage[info?.stage?.cur] ? info.stage.cur : 'xk') : u.role;
  const codes = [code];
  const nowKg = (l) => (l?.curKg ?? l?.kg ?? null);
  const labels = { [code]: lot ? `${code}${nowKg(lot) ? ' · ' + fmt(nowKg(lot)) + ' kg' : ''}` : code };
  // Số kg đang có của từng mã (lần cân gần nhất), để nhắc ngay khi số vừa gõ lệch nhiều.
  const kgOf = { [code]: nowKg(lot) }, soldOf = { [code]: lot?.daBan || 0 };

  main.innerHTML = `<div class="home" style="max-width:660px">
    <div class="card">
      <div class="note">Mã đang ghi</div><div class="big">${esc(code)}</div>
      ${lot ? `<div>${esc(KIND[lot.kind] || 'Lô')}${nowKg(lot) ? ` · ${fmt(nowKg(lot))} kg` : ''}${lot.curKg != null && lot.kg && Math.abs(lot.curKg - lot.kg) > 0.05 ? ` <span class="note">(lúc tạo ${fmt(lot.kg)} kg)</span>` : ''}${lot.boxes ? ` · ${fmt(lot.boxes, 0)} thùng` : ''}${lot.maHo ? ` · hộ ${esc(lot.maHo)}` : ''}</div>
      <div class="note">${info.stage?.last ? `Vừa qua: ${esc(stageName(info.stage.last.role))}, ${esc(info.stage.last.type)}, ${showT(info.stage.last.at, info.stage.last.dateOnly)}` : 'Chưa có khâu nào ghi.'}</div>
      ${lot.status === 'da-gop' ? '<div class="note">Thùng, lô này đã gộp vào lô lớn hơn. Vẫn ghi được cho riêng nó.</div>' : ''}
      ${info.recent?.length > 1 ? `<details class="truoc"><summary>Xem các lần ghi trước</summary><ul class="recent" aria-label="Các lần ghi gần đây">${info.recent.map((r) => `<li>${showT(r.at, r.dateOnly)} · ${esc(stageName(r.role))} · ${esc(r.type)}${r.kg != null ? ` · ${fmt(r.kg)} kg` : ''}${r.confirmed ? '' : ' · chờ xác nhận'}</li>`).join('')}</ul></details>` : ''}` : '<div class="bar">Mất sóng: chưa kiểm tra được mã. Vẫn ghi được, app tự gửi khi có sóng.</div>'}
    </div>
    ${u.kind === 'admin' ? `<label class="f"><span>Ghi thay khâu</span><select id="role">${roles.map((s) => `<option value="${s.id}" ${s.id === role ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>` : ''}
    <div id="batch"></div>
    <div><h3>Việc vừa làm</h3><div class="seg" id="types"></div></div>
    <form id="evf" class="home" novalidate>
      <div id="fields" class="grid"></div>
      <div id="ph"></div>
      ${autoHtml()}
      <div id="appr"></div>
      <div class="luu"><button class="pri big" type="submit">Lưu</button></div>
    </form></div>`;

  let type = null, loc = null, ph = null, mw = null;
  // Số đã gõ được giữ khi bấm nhầm sang việc khác rồi bấm lại (kể cả ô mà việc kia không có).
  // Phần tiền (giá, cách trả) giữ riêng theo từng việc vì mỗi việc một giá.
  const kept = {}, keptMoney = {};
  const MONEY_KEYS = ['loaiTien', 'tiGia', 'gia', 'traNgay', 'daTra', 'muaKieu', 'muaHo', 'hhGia'];
  const fieldsEl = $('#fields');
  const def = () => S.stage[role].evs.find((e) => e.name === type);
  const drawApproval = () => { $('#appr').innerHTML = u.needsApproval ? '<div class="bar info">Phần này chờ công ty xác nhận rồi mới hiện công khai.</div>' : ''; };
  const drawBatch = () => {
    const el = $('#batch');
    if (!S.stage[role].batch) { el.innerHTML = ''; return; }
    const nut = `<button type="button" class="${codes.length > 1 ? 'dark' : 'ghost'}" id="more">${ICON.scan.replace('<svg', '<svg width="22" height="22"')} Quét thêm thùng cùng chuyến</button>`;
    el.innerHTML = codes.length === 1 ? nut : `<div class="card white"><b>Thùng trong lần ghi này: ${codes.length}</b>
      <p class="note">Ghi nhiều thùng một lần: ô khối lượng, số kiện là tổng của cả chuyến.</p>
      <div class="lots" style="margin:8px 0">${codes.map((c) => `<div class="lot" style="cursor:default"><span class="c">${esc(labels[c] || c)}</span><span class="k"><button type="button" class="sm ghost" data-rm="${esc(c)}" aria-label="Bỏ ${esc(c)}">Bỏ</button></span></div>`).join('')}</div>
      ${nut}</div>`;
    $('#more').onclick = async () => {
      const got = await openScanner({
        title: 'Quét các thùng cùng chuyến', multi: true, hint: 'Quét lần lượt từng thùng, xong bấm Xong',
        check: async (c) => {
          if (codes.includes(c)) return { error: `${c} đã có trong danh sách.` };
          if (!navigator.onLine) return { label: c };
          const r = await lookup(c);
          if (r.kind === 'none') return { error: `Không thấy mã ${c}.` };
          if (r.kind === 'blank-tag') return { error: `Tem ${c} còn trống, chưa gán vào hàng.` };
          kgOf[c] = nowKg(r.lot); soldOf[c] = r.lot.daBan || 0;
          labels[c] = `${c}${nowKg(r.lot) ? ' · ' + fmt(nowKg(r.lot)) + ' kg' : ''}`;
          return { label: labels[c] };
        },
      });
      for (const c of got || []) if (!codes.includes(c)) { codes.push(c); labels[c] = labels[c] || c; }
      drawBatch(); drawHint();
    };
    $$('[data-rm]', el).forEach((b) => { b.onclick = () => { codes.splice(codes.indexOf(b.dataset.rm), 1); drawBatch(); drawHint(); }; });
  };
  // Dòng nhắc dưới ô khối lượng: lần cân trước bao nhiêu, số vừa gõ lệch bao nhiêu.
  const drawHint = () => {
    fieldsEl.querySelectorAll('.kghint').forEach((x) => x.remove());
    const d = def();
    if (!d) return;
    const hasIn = d.f.some((f) => f.k === 'kgVao');
    const box = fieldsEl.querySelector(`[data-k="${hasIn ? 'kgVao' : 'kg'}"]`);
    if (!box) return;
    const known = codes.every((c) => kgOf[c] != null);
    if (!known) return;
    const all = codes.reduce((a, c) => a + Number(kgOf[c]), 0);
    // Bán lẻ từng phần: so với số kg còn lại chưa bán của thùng.
    const sold = d.part ? codes.reduce((a, c) => a + Number(soldOf[c] || 0), 0) : 0;
    const ref = Math.round((all - sold) * 1000) / 1000;
    const el = document.createElement('small');
    el.className = 'kghint';
    box.appendChild(el);
    const base = d.part ? `Thùng có ${fmt(all)} kg${sold ? `, đã bán ${fmt(sold)} kg, còn ${fmt(Math.max(ref, 0))} kg` : ''}. Ghi số kg bán lần này.` : hasIn ? `Lô đang có ${fmt(ref)} kg.` : codes.length > 1 ? `Lần cân trước, ${codes.length} thùng cộng lại: ${fmt(ref)} kg.` : `Lần cân trước: ${fmt(ref)} kg.`;
    const tol = Math.max(ref * (S.me.rules?.tolPct ?? 0.5) / 100, 0.1), askAt = Math.max(ref * (S.me.rules?.askPct ?? 3) / 100, 0.1);
    const upd = () => {
      const v = vnNum(fieldsEl.querySelector(`[name="${hasIn ? 'kgVao' : 'kg'}"]`)?.value);
      const loi = hasIn ? 0 : vnNum(fieldsEl.querySelector('[name="kgLoi"]')?.value) || 0;
      el.classList.remove('w');
      if (v == null || !(v >= 0)) { el.textContent = base; return; }
      const diff = Math.round((v + loi - ref) * 100) / 100;
      if (diff > tol) { el.textContent = `${base} Số vừa nhập nhiều hơn ${d.part ? 'số còn lại' : 'lần cân trước'} ${fmt(diff)} kg. Xem lại số; nếu đúng, khi lưu app hỏi lý do.`; el.classList.add('w'); }
      else if (!hasIn && !d.part && -diff > askAt) { el.textContent = `${base} Hụt ${fmt(-diff)} kg (${fmt(-diff / ref * 100, 1)}%). Có hàng chết, yếu thì ghi vào ô "Kg loại ra"; khi lưu app hỏi lý do.`; el.classList.add('w'); }
      else el.textContent = base;
    };
    fieldsEl.querySelectorAll('[name="kg"],[name="kgVao"],[name="kgLoi"]').forEach((i) => i.addEventListener('input', upd));
    upd();
  };
  // Việc chọn sẵn: khâu mình chưa ghi gì vào mã này thì là việc đầu tiên (thường là nhận hàng);
  // đã ghi rồi thì là việc kế tiếp. Người dùng bấm đổi được.
  const guess = (r) => {
    const evs = S.stage[r].evs.filter((e) => !e.diary);
    const i = evs.findIndex((e) => e.name === info?.lastByRole?.[r]);
    if (i < 0) return evs[0].name;
    return (evs.slice(i + 1).find((e) => !e.opt) || evs[i]).name;
  };
  const drawTypes = () => {
    const evs = S.stage[role].evs.filter((e) => !e.diary);
    if (!evs.find((e) => e.name === type)) type = guess(role);
    $('#types').innerHTML = evs.map((e) => `<button type="button" class="${e.name === type ? 'on' : ''}" data-t="${esc(e.name)}" aria-pressed="${e.name === type}">${esc(e.name)}</button>`).join('');
    $$('#types button').forEach((b) => {
      b.onclick = () => {
        const cur = currentValues(fieldsEl);
        for (const k of MONEY_KEYS) delete cur[k];
        Object.assign(kept, cur);
        keptMoney[type] = mw?.values?.() || {};
        type = b.dataset.t; drawTypes(); drawFields({ ...kept, ...(keptMoney[type] || {}) });
      };
    });
  };
  const drawFields = (values = {}) => {
    fieldsEl.innerHTML = fieldsHtml(def().f, { values }) + '<div class="full" id="money"></div>';
    mw = moneyWidget($('#money'), { role, ev: def(), form: fieldsEl, values, daMuaHo: !!info?.daMuaHo });
    drawHint();
  };
  const setRole = (r) => {
    role = r;
    drawTypes(); drawFields(); drawBatch(); drawApproval();
    loc = locWidget($('#loc'), role);
    ph = photoWidget($('#ph'), { role, type: () => type, fields: () => def().f, form: () => fieldsEl, loc });
  };
  $('#role')?.addEventListener('change', (e) => setRole(e.target.value));
  autoWire();
  setRole(role);

  $('#evf').onsubmit = async (e) => {
    e.preventDefault();
    const btn = e.submitter || $('#evf button[type=submit]');
    const { data, missing, invalid } = readFields(fieldsEl, def().f);
    if (markFields(fieldsEl, missing, invalid)) return;
    if (!Object.keys(data).length && !e.target.note.value.trim() && !ph.ids.length && !ph.blobs.length) {
      toast('Chưa nhập gì. Điền ít nhất một ô, hoặc ghi chú, hoặc chụp ảnh rồi lưu.', 5000);
      return;
    }
    const bad = mw.check();
    if (bad) { toast(bad, 5000); $('#money').scrollIntoView({ block: 'center' }); return; }
    mw.apply(data);
    const body = {
      id: cid('e'), role, type, codes: [...codes], data, at: fromLocalInput(e.target.at.value),
      ...loc.body(), photos: ph.ids, ocrKeys: ph.ocrKeys, note: e.target.note.value.trim() || undefined,
    };
    btn.disabled = true;
    const label = `${type} · ${codes.length > 1 ? codes.length + ' thùng' : code}`;
    const res = await send('event', body, ph, label);
    btn.disabled = false;
    if (!res) return;
    remember(def().f, data);
    doneView({
      title: res.queued ? 'Đã lưu trong máy' : 'Đã ghi xong',
      lines: [`${type} · ${stageName(role)}`, codes.length > 1 ? `${codes.length} thùng: ${codes.slice(0, 6).join(', ')}${codes.length > 6 ? '…' : ''}` : code, moneyLine(res.events?.[0]?.data || data), lechLine(res.events?.[0]?.data)].filter(Boolean),
      queued: res.queued, approve: u.needsApproval, code,
      // Việc giao, nhận hàng: in được biên bản giao nhận để hai bên ký ngay.
      extra: !res.queued && res.events?.[0]?.id && /giao|nhận|lấy hàng|gửi hàng|xuất khẩu|nhập kho|nhập vựa/i.test(type)
        ? `<a class="tile light" href="/in/giao-nhan?ev=${enc(res.events[0].id)}" target="_blank" rel="noopener"><span class="ic">${ICON.print}</span><span><b>In biên bản giao nhận</b><small>Khổ A4, có chỗ ký của bên giao, bên vận chuyển, bên nhận</small></span></a>` : '',
    });
  };
}

// Một dòng tóm tắt tiền của lần ghi (nếu có ghi giá).
function moneyLine(d) {
  // Mua hộ: ghi rõ ai trả tiền hàng và hoa hồng của người mua hộ.
  const ho = d?.muaHo ? ` · mua hộ ${d.muaHo}${d.hoaHong ? `, hoa hồng ${fmtMoney(Number(d.hoaHong))}` : d.hhGia ? `, hoa hồng ${d.hhGia}${/%$/.test(d.hhGia) ? '' : ' đ/kg'}` : ''}` : '';
  if (!d?.gia) return ho ? ho.slice(3) : '';
  const cur = d.loaiTien || 'VND';
  if (d.tien == null) return `Giá ${fmtMoney(vnNum(d.gia), cur)}/kg · ${TRA[d.traNgay] || ''}${ho}`;
  const tien = Number(d.tien), paid = Number(d.daTra) || 0;
  return `Thành tiền ${fmtMoney(tien, cur)} · ${tien - paid > 0 ? (paid > 0 ? `đã trả ${fmtMoney(paid, cur)}, còn nợ ${fmtMoney(tien - paid, cur)}` : 'ghi nợ') : 'đã trả đủ'}${ho}`;
}

// Một dòng nhắc lại phần chênh khối lượng đã được người ghi xác nhận.
function lechLine(d) {
  if (!d?.lyDoLech || d.kgTruoc == null) return '';
  return `Khối lượng lần trước ${fmt(Number(d.kgTruoc))} kg · lý do chênh: ${d.lyDoLech}`;
}

// Gửi lên máy chủ; mất sóng thì đưa vào hàng chờ.
// Có sóng: gửi thẳng để máy chủ kiểm tra ngay (thiếu ô, số kg lệch) và người ghi sửa tại chỗ.
// ph là phần ảnh của màn hình ghi (ids: ảnh đã gửi, blobs: ảnh chụp lúc mất sóng còn nằm trong máy).
async function send(kind, body, ph = null, label = '', tag = null) {
  const url = kind === 'lot' ? '/lots' : '/events';
  const blobs = ph?.blobs || [];
  const queue = async () => {
    await Q.enqueue({ id: body.id, kind, body, blobs: [...blobs], label, tag });
    if (navigator.onLine) Q.flush();
    return { queued: true };
  };
  if (!navigator.onLine) return queue();
  try {
    const tgt = kind === 'lot' ? body.event : body;
    while (blobs.length) {
      const id = await uploadBlob(blobs[0]);
      blobs.shift();
      if (tgt.photos === ph.ids) ph.ids.push(id); else { ph.ids.push(id); tgt.photos = [...(tgt.photos || []), id]; }
    }
    const r = await apiKg(url, { method: 'POST', body });
    if (kind === 'lot' && tag && r.lot) await api(`/tags/${enc(tag)}/assign`, { method: 'POST', body: { lotId: r.lot.id } }).catch((e) => toast(`Lô đã tạo nhưng chưa gán được tem: ${e.message}`, 6000));
    return r;
  } catch (e) {
    if (e.offline) return queue();
    if (!e.cancelled) toast(e.message, 7000);
    return null;
  }
}

function doneView({ title, lines = [], queued, approve, code, extra = '' }) {
  const u = S.me.user;
  const isHo = u.kind === 'farmer' || u.kind === 'helper';
  main.innerHTML = `<div class="home">
    <div class="card ok"><h2>${esc(title)}</h2>${lines.map((l) => `<p>${esc(l)}</p>`).join('')}
      ${queued ? '<p><b>Đang mất sóng.</b> Lần ghi nằm trong máy, có sóng app tự gửi. Không cần ghi lại.</p>' : ''}
      ${approve ? '<p class="note">Công ty sẽ xác nhận rồi mới hiện cho người mua xem.</p>' : ''}</div>
    ${extra}
    ${isHo ? `<a class="tile pri" href="/app" data-go><span class="ic">${ICON.list}</span><span><b>Về trang chính</b></span></a>`
      : `<button class="tile pri" id="next"><span class="ic">${ICON.scan}</span><span><b>Quét mã tiếp</b></span></button>
         <a class="tile light" href="/app" data-go><span class="ic">${ICON.list}</span><span><b>Về trang chính</b></span></a>`}
    ${code && !queued && !isHo ? `<a class="btn ghost" href="/xem/${enc(code)}" target="_blank" rel="noopener">Xem trang người mua thấy</a>` : ''}
  </div>`;
  $('#next')?.addEventListener('click', scanAndGo);
}

// Tem trống: gán vào lô có sẵn hoặc tạo lô mới với tem này.
function blankTag(code) {
  const can = canDo('canBox') || canDo('canCreate');
  main.innerHTML = `<div class="home"><h2>Tem còn trống</h2><p class="big">${esc(code)}</p>
    ${can ? `<p>Tem này chưa gán vào hàng nào. Chọn cách gán:</p>
      <button class="tile pri" id="toLot"><span class="ic">${ICON.scan}</span><span><b>Gán vào lô có sẵn</b><small>Quét mã lô, mã thùng cần dán tem này</small></span></button>
      ${canDo('canCreate') ? `<a class="tile dark" href="/app/tao?tem=${enc(code)}" data-go><span class="ic">${ICON.plus}</span><span><b>Tạo lô mới với tem này</b><small>Hàng chưa có mã nào</small></span></a>` : ''}`
      : '<p>Tem này chưa gán vào hàng. Báo người đóng thùng hoặc công ty gán tem trước.</p>'}</div>`;
  $('#toLot')?.addEventListener('click', async () => {
    const c = await openScanner({ title: 'Quét mã lô cần dán tem' });
    if (!c) return;
    try {
      const r = await lookup(c);
      if (r.kind !== 'lot') { toast('Mã vừa quét không phải lô hàng.'); return; }
      if (!(await confirmBox(`Gán tem ${code} vào ${KIND[r.lot.kind] || 'lô'} ${r.lot.code}${r.lot.kg ? ' (' + fmt(r.lot.kg) + ' kg)' : ''}?`, 'Gán tem'))) return;
      await api(`/tags/${enc(code)}/assign`, { method: 'POST', body: { lotId: r.lot.id } });
      toast('Đã gán tem.');
      go(`/app/ghi/${enc(code)}`, true);
    } catch (e) { toast(e.message, 6000); }
  });
}

// ---------- tạo lô mới (báo thu hoạch, mua tại ao, nhập vựa…) ----------
async function createPage(m, t) {
  const u = S.me.user;
  if (!u) return landing();
  const q = new URLSearchParams(location.search);
  const tem = parseCode(q.get('tem') || '');
  const isHo = u.kind === 'farmer' || u.kind === 'helper';
  const creatable = stagesOn().filter((s) => s.canCreate);
  let role = isHo ? 'ho' : u.kind === 'admin' ? (S.stage[q.get('khau')]?.canCreate ? q.get('khau') : 'lai') : u.role;
  if (!isHo && u.kind !== 'admin' && !S.stage[role]?.canCreate) {
    main.innerHTML = '<div class="home"><h2>Khâu của bạn không tạo lô mới</h2><p>Hàng đến khâu bạn đã có tem. Bấm Quét mã QR để ghi.</p><a class="btn dark" href="/app" data-go>Về trang chính</a></div>';
    return;
  }
  const hh = u.kind === 'helper' ? u.households : [];
  main.innerHTML = `<div class="home" style="max-width:660px">
    <h2 id="ttl"></h2>
    ${u.kind === 'admin' ? `<label class="f"><span>Khâu</span><select id="role">${creatable.map((s) => `<option value="${s.id}" ${s.id === role ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>` : ''}
    ${u.kind === 'farmer' ? `<div class="card">Hộ <b>${esc(u.maHo || '')}</b>${u.xa ? ' · ' + esc(/^(xã|phường|thị trấn|đặc khu)\s/i.test(u.xa) ? u.xa : 'xã ' + u.xa) : ''}</div>` : ''}
    ${u.kind === 'helper' ? `<div class="f"><span class="note" style="font-weight:600">Ghi cho hộ <i style="color:var(--acc2);font-style:normal">*</i></span><div class="chips" role="radiogroup" aria-label="Chọn hộ">${hh.map((h, i) => `<label><input type="radio" name="hh" value="${esc(h.maHo)}" ${i === 0 && hh.length === 1 ? 'checked' : ''}>${esc(h.maHo)}${h.xa ? ' · ' + esc(h.xa) : ''}</label>`).join('')}</div></div>` : ''}
    ${tem ? `<div class="card">Tem <b>${esc(tem)}</b> sẽ gán vào lô này.</div>` : ''}
    <form id="cf" class="home" novalidate>
      <div id="fields" class="grid"></div>
      <div id="ph"></div>
      ${autoHtml()}
      ${u.needsApproval ? '<div class="bar info">Phần này chờ công ty xác nhận rồi mới hiện công khai.</div>' : ''}
      <div class="luu"><button class="pri big" type="submit" id="save"></button></div>
    </form></div>`;
  const fieldsEl = $('#fields');
  let ev, loc, ph, mw;
  const skip = isHo ? ['maHo'] : [];
  const setRole = (r) => {
    role = r;
    ev = S.stage[role].evs.find((e) => e.creates) || S.stage[role].evs.find((e) => !e.diary);
    $('#ttl').textContent = isHo ? 'Báo thu hoạch' : ev.creates ? ev.name : `Tạo lô mới: ${ev.name}`;
    $('#save').textContent = isHo ? 'Gửi cho công ty' : 'Lưu, tạo lô';
    fieldsEl.innerHTML = fieldsHtml(ev.f, { skip }) + '<div class="full" id="money"></div>';
    mw = moneyWidget($('#money'), { role, ev, form: fieldsEl });
    loc = locWidget($('#loc'), role);
    ph = photoWidget($('#ph'), { role, type: () => ev.name, fields: () => ev.f, form: () => fieldsEl, loc });
  };
  $('#role')?.addEventListener('change', (e) => setRole(e.target.value));
  autoWire();
  setRole(role);

  $('#cf').onsubmit = async (e) => {
    e.preventDefault();
    const { data, missing, invalid } = readFields(fieldsEl, ev.f, { skip });
    let maHo = null;
    if (u.kind === 'farmer') maHo = u.maHo;
    if (u.kind === 'helper') {
      maHo = $('input[name=hh]:checked')?.value;
      if (!maHo) { toast('Chọn hộ cần ghi.'); return; }
    }
    if (isHo) data.maHo = maHo;
    // Ô khối lượng: phải có và phải lớn hơn 0 thì mới tạo được lô.
    const kgF = ev.f.find((f) => f.k === 'kg');
    if (kgF && !missing.includes(kgF) && !invalid.some((f) => f.k === 'kg') && !(vnNum(data.kg) > 0)) invalid.push({ ...kgF, why: 'Khối lượng phải lớn hơn 0' });
    if (markFields(fieldsEl, missing, invalid)) return;
    const bad = mw.check();
    if (bad) { toast(bad, 5000); $('#money').scrollIntoView({ block: 'center' }); return; }
    mw.apply(data);
    const body = {
      id: cid('l'), role, maHo: maHo || undefined,
      event: { id: cid('e'), type: ev.name, data, at: fromLocalInput(e.target.at.value), ...loc.body(), photos: ph.ids, ocrKeys: ph.ocrKeys, note: e.target.note.value.trim() || undefined },
    };
    $('#save').disabled = true;
    const res = await send('lot', body, ph, `${ev.name} · ${data.kg || ''} kg`, tem);
    $('#save').disabled = false;
    if (!res) return;
    remember(ev.f, data);
    const code = res.lot?.code;
    const extra = code && !isHo ? `<div class="card white"><div class="note">Mã lô</div><div class="big">${esc(code)}</div>
      ${tem ? `<p>Đã gán tem ${esc(tem)}.</p>` : canDo('canBox') ? `<p><a class="btn dark" href="/in/tem?lot=${enc(res.lot.id)}" target="_blank" rel="noopener">In tem cho lô này</a></p>` : '<p class="note">Ghi mã này lên bao, sọt hoặc phiếu cân để khâu sau quét hoặc gõ mã.</p>'}</div>` : '';
    doneView({
      title: res.queued ? 'Đã lưu trong máy' : isHo ? 'Đã gửi cho công ty' : 'Đã tạo lô',
      lines: [`${ev.name}${data.kg ? ' · ' + fmt(vnNum(data.kg)) + ' kg' : ''}${maHo ? ' · hộ ' + maHo : ''}`, moneyLine(res.event?.data || data)].filter(Boolean),
      queued: res.queued, approve: u.needsApproval, code: tem || code, extra,
    });
  };
}

// ---------- nhật ký ao (hộ nuôi) ----------
async function diaryPage() {
  const u = S.me.user;
  if (!u) return landing();
  if (!['farmer', 'helper', 'admin'].includes(u.kind)) { go('/app', true); return; }
  const evs = S.stage.ho.evs.filter((e) => e.diary);
  let type = evs[0].name;
  const hh = u.kind === 'helper' ? u.households : [];
  main.innerHTML = `<div class="home" style="max-width:660px"><h2>Nhật ký ao</h2>
    ${u.kind === 'helper' ? `<div class="chips" role="radiogroup" aria-label="Chọn hộ">${hh.map((h, i) => `<label><input type="radio" name="hh" value="${esc(h.maHo)}" ${i === 0 && hh.length === 1 ? 'checked' : ''}>${esc(h.maHo)}</label>`).join('')}</div>` : ''}
    ${u.kind === 'admin' ? '<label class="f"><span>Mã hộ <i>*</i></span><input id="maHo" autocomplete="off"></label>' : ''}
    <div class="seg" id="types"></div>
    <form id="df" class="home" novalidate><div id="fields" class="grid"></div>
      <div id="ph"></div>
      ${autoHtml()}
      <div class="luu"><button class="pri big" type="submit">Lưu nhật ký</button></div></form></div>`;
  const fieldsEl = $('#fields');
  const def = () => evs.find((e) => e.name === type);
  const draw = () => {
    $('#types').innerHTML = evs.map((e) => `<button type="button" class="${e.name === type ? 'on' : ''}" data-t="${esc(e.name)}" aria-pressed="${e.name === type}">${esc(e.name)}</button>`).join('');
    $$('#types button').forEach((b) => { b.onclick = () => { type = b.dataset.t; draw(); }; });
    fieldsEl.innerHTML = fieldsHtml(def().f);
  };
  draw();
  autoWire();
  const loc = locWidget($('#loc'), 'ho');
  const ph = photoWidget($('#ph'), { role: 'ho', type: () => type, fields: () => def().f, form: () => fieldsEl, loc });
  $('#df').onsubmit = async (e) => {
    e.preventDefault();
    const maHo = u.kind === 'farmer' ? u.maHo : u.kind === 'helper' ? $('input[name=hh]:checked')?.value : $('#maHo').value.trim().toUpperCase();
    if (!maHo) { toast('Chọn hộ.'); return; }
    const { data, missing, invalid } = readFields(fieldsEl, def().f);
    if (markFields(fieldsEl, missing, invalid)) return;
    if (!Object.keys(data).length) { toast('Điền ít nhất một ô.'); fieldsEl.querySelector('input')?.focus(); return; }
    const body = { id: cid('e'), role: 'ho', type, maHo, data, at: fromLocalInput(e.target.at.value), ...loc.body(), photos: ph.ids, ocrKeys: ph.ocrKeys, note: e.target.note.value.trim() || undefined };
    const res = await send('event', body, ph, `${type} · hộ ${maHo}`);
    if (res) remember(def().f, data);
    if (res) doneView({ title: res.queued ? 'Đã lưu trong máy' : 'Đã lưu nhật ký', lines: [`${type} · hộ ${maHo}`], queued: res.queued, approve: u.needsApproval });
  };
}

// ---------- lần ghi của tôi ----------
async function minePage(m, t) {
  if (!S.me.user) return landing();
  main.innerHTML = '<p>Đang tải…</p>';
  const items = await Q.list();
  let evs = [];
  try { evs = (await api('/mine')).events; } catch (e) { if (!e.offline) throw e; }
  if (!live(t)) return;
  main.innerHTML = `<div class="home" style="max-width:700px"><h2>Lần ghi của tôi</h2>
    ${items.length ? `<h3>Chờ gửi (${items.length})</h3><div class="lots">${items.map((i) => `<div class="lot" style="cursor:default"><span class="c">${esc(i.label || 'Lần ghi')}</span><span class="k"><span class="tag w">Chờ sóng</span></span><span class="s">Lưu lúc ${showT(i.queuedAt)}${i.error ? ' · ' + esc(i.error) : ''}</span></div>`).join('')}</div>` : ''}
    <h3>Đã gửi</h3>
    ${evs.length ? `<div class="lots">${evs.map((e) => `<div class="lot" style="cursor:default">
      <span class="c">${esc(e.type)}${e.lotCode ? ' · ' + esc(e.lotCode) : e.maHo ? ' · hộ ' + esc(e.maHo) : ''}</span>
      <span class="k">${e.void ? '<span class="tag r">Đã hủy</span>' : e.confirmed ? '<span class="tag g">Đã xác nhận</span>' : '<span class="tag w">Chờ xác nhận</span>'}</span>
      <span class="s">${showT(e.at, e.dateOnly)}${e.data?.kg ? ' · ' + fmt(vnNum(e.data.kg)) + ' kg' : ''}${e.place ? ' · ' + esc(e.place) : ''}${moneyLine(e.data) ? ' · ' + esc(moneyLine(e.data)) : ''}${e.void && e.voidReason ? ' · Lý do hủy: ' + esc(e.voidReason) : ''}</span></div>`).join('')}</div>` : '<p>Chưa có lần ghi nào.</p>'}
  </div>`;
}

// ---------- gộp lô ----------
async function mergePage() {
  const u = S.me.user;
  if (!u) return landing();
  if (!canDo('canMerge')) { go('/app', true); return; }
  const picked = new Map();
  main.innerHTML = `<div class="home" style="max-width:660px"><h2>Gộp lô</h2>
    <p class="note">Quét các lô (hoặc thùng) cần gộp. App giữ liên kết về từng hộ của mỗi lô.</p>
    <div id="list"></div>
    <button class="tile dark" id="scanM"><span class="ic">${ICON.scan}</span><span><b>Quét các lô cần gộp</b></span></button>
    <form id="mf" class="home">
      <label class="f"><span>Gộp thành</span><select name="kind"><option value="lo">Một lô hàng</option><option value="thung">Một thùng</option><option value="xuat">Một lô xuất (nhiều thùng)</option></select></label>
      <div class="grid"><label class="f"><span>Khách mua (nếu có)</span><input name="buyer"></label><label class="f"><span>Nơi đóng (nếu có)</span><input name="packer"></label>
      ${u.kind === 'admin' ? `<label class="f full"><span>Mã lô tự đặt (để trống: app tự đánh mã)</span><input name="code" autocomplete="off" placeholder="Ví dụ ${esc(S.me.codeSample || 'LO-2026-001')}"></label>` : ''}</div>
      ${autoHtml({ at: false, note: false })}
      <div class="luu"><button class="pri big" type="submit">Gộp lô</button></div></form></div>`;
  const loc = locWidget($('#loc'), u.role || 'vua');
  const draw = () => {
    const kg = [...picked.values()].reduce((a, l) => a + (Number(l.curKg ?? l.kg) || 0), 0);
    $('#list').innerHTML = picked.size ? `<div class="card white"><b>${picked.size} lô · ${fmt(kg)} kg</b><div class="lots" style="margin-top:8px">${[...picked.values()].map((l) => `<div class="lot" style="cursor:default"><span class="c">${esc(l.code)}</span><span class="k">${fmt(l.curKg ?? l.kg)} kg <button type="button" class="sm ghost" data-rm="${esc(l.id)}">Bỏ</button></span></div>`).join('')}</div></div>` : '';
    $$('[data-rm]').forEach((b) => { b.onclick = () => { picked.delete(b.dataset.rm); draw(); }; });
  };
  $('#scanM').onclick = async () => {
    await openScanner({
      title: 'Quét các lô cần gộp', multi: true,
      check: async (c) => {
        const r = await lookup(c);
        if (r.kind !== 'lot') return { error: `Mã ${c} không phải lô hàng.` };
        if (r.lot.status === 'huy') return { error: `Lô ${c} đã hủy.` };
        if (r.lot.status === 'da-gop') return { error: `${c} đã gộp vào lô khác rồi, không gộp lần nữa được.` };
        if (r.lot.status === 'da-tach') return { error: `${c} đã chia thành thùng, phần tách. Quét mã từng thùng, từng phần.` };
        picked.set(r.lot.id, r.lot);
        return { label: `${r.lot.code} · ${fmt(r.lot.curKg ?? r.lot.kg)} kg` };
      },
    });
    draw();
  };
  $('#mf').onsubmit = async (e) => {
    e.preventDefault();
    if (picked.size < 2) { toast('Quét ít nhất 2 lô.'); return; }
    const f = e.target;
    try {
      const r = await api('/lots/merge', { method: 'POST', body: { ids: [...picked.keys()], kind: f.kind.value, buyer: f.buyer.value, packer: f.packer.value, code: f.code?.value.trim() || undefined, role: u.kind === 'admin' ? 'vua' : u.role, ...loc.body() } });
      doneView({
        title: 'Đã gộp lô', lines: [`${picked.size} lô → ${r.lot.code} · ${fmt(r.lot.kg)} kg`], code: r.lot.code,
        extra: canDo('canBox') ? `<a class="btn dark" href="/in/tem?lot=${enc(r.lot.id)}" target="_blank" rel="noopener">In tem cho lô mới</a>` : `<div class="card white"><div class="note">Mã lô mới</div><div class="big">${esc(r.lot.code)}</div></div>`,
      });
    } catch (err) { toast(err.message, 6000); }
  };
}

// ---------- đóng thùng, in tem (khâu đóng gói, xưởng) ----------
async function packPage(m, t) {
  const u = S.me.user;
  if (!u) return landing();
  if (!canDo('canBox')) { go('/app', true); return; }
  main.innerHTML = '<p>Đang tải lô hàng…</p>';
  let open = [];
  try { open = (await api('/lots-open')).lots; } catch (e) { if (!e.offline) throw e; }
  if (!live(t)) return;
  const picked = new Map();
  main.innerHTML = `<div class="home" style="max-width:660px"><h2>Đóng thùng, in tem</h2>
    <p class="note">Bước 1: chọn lô hàng đem đóng thùng. Bước 2: nhập số thùng. Bước 3: in tem, dán lên từng thùng.</p>
    <div id="olist"></div>
    <button class="tile dark" id="scanP" type="button"><span class="ic">${ICON.scan}</span><span><b>Quét mã lô</b><small>Lô không có trong danh sách thì quét mã trên bao, sọt, phiếu cân</small></span></button>
    <form id="pf" class="home" novalidate>
      <div class="card white" id="psum"></div>
      <div class="grid">
        <label class="f"><span>Số thùng <i>*</i></span><input name="n" inputmode="numeric" autocomplete="off"></label>
        <label class="f"><span>Kg mỗi thùng (để trống: chia đều)</span><input name="kgEach" inputmode="decimal" autocomplete="off"></label>
        <label class="f"><span>Khách mua (nếu đã biết)</span><input name="buyer" autocomplete="off"></label>
        <label class="f"><span>Nơi đóng thùng</span><input name="packer" autocomplete="off" value="${esc((S.me.places || []).find((p) => p.id === u.placeId)?.name || '')}"></label>
      </div>
      ${autoHtml({ at: false, note: false })}
      <div class="luu"><button class="pri big" type="submit">Tạo thùng và tem</button></div></form></div>`;
  const loc = locWidget($('#loc'), u.kind === 'admin' ? 'goi' : u.role);
  const draw = () => {
    $('#olist').innerHTML = open.length ? `<h3>Lô đang chờ đóng thùng</h3><div class="lots">${open.map((l) => `<button type="button" class="lot ${picked.has(l.id) ? 'sel' : ''}" data-id="${esc(l.id)}" aria-pressed="${picked.has(l.id)}">
      <span class="c">${esc(l.code)}</span><span class="k">${fmt(l.curKg ?? l.kg)} kg</span><span class="s">${esc(KIND[l.kind] || 'Lô')}${l.maHo ? ' · hộ ' + esc(l.maHo) : ''}${l.source && !l.maHo ? ' · ' + esc(l.source) : ''} · ${showT(l.updatedAt)}</span></button>`).join('')}</div>` : '<p class="note">Chưa có lô nào đang chờ. Quét mã lô để chọn.</p>';
    $$('#olist [data-id]').forEach((b) => { b.onclick = () => { const l = open.find((x) => x.id === b.dataset.id); if (picked.has(l.id)) picked.delete(l.id); else picked.set(l.id, l); draw(); }; });
    const kg = [...picked.values()].reduce((a, l) => a + (Number(l.curKg ?? l.kg) || 0), 0);
    $('#psum').innerHTML = picked.size ? `<b>Đã chọn ${picked.size} lô · ${fmt(kg)} kg</b><div class="note">${[...picked.values()].map((l) => esc(l.code)).join(', ')}</div>` : '<b>Chưa chọn lô nào</b>';
  };
  draw();
  $('#scanP').onclick = async () => {
    await openScanner({
      title: 'Quét các lô đem đóng thùng', multi: true,
      check: async (c) => {
        const r = await lookup(c);
        if (r.kind !== 'lot') return { error: `Mã ${c} không phải lô hàng.` };
        if (r.lot.kind === 'thung') return { error: `${c} là mã thùng, không phải lô nguyên liệu.` };
        if (r.lot.status !== 'dang-theo-doi') return { error: `Lô ${c} đã gộp, đã chia thùng hoặc đã hủy.` };
        picked.set(r.lot.id, r.lot);
        if (!open.find((x) => x.id === r.lot.id)) open.unshift({ ...r.lot, updatedAt: null });
        return { label: `${r.lot.code} · ${fmt(r.lot.curKg ?? r.lot.kg)} kg` };
      },
    });
    draw();
  };
  $('#pf').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    if (!picked.size) { toast('Chọn hoặc quét ít nhất một lô.'); return; }
    const n = Math.round(vnNum(f.n.value) || 0);
    if (!(n >= 1 && n <= 500)) { toast('Nhập số thùng từ 1 đến 500.'); f.n.focus(); return; }
    const kg = [...picked.values()].reduce((a, l) => a + (Number(l.curKg ?? l.kg) || 0), 0);
    const each = vnNum(f.kgEach.value);
    if (f.kgEach.value.trim() && !(each > 0)) { toast('Kg mỗi thùng phải là số lớn hơn 0, hoặc để trống để chia đều.', 5000); f.kgEach.focus(); return; }
    if (!(await confirmBox(`Tạo ${n} thùng từ ${picked.size} lô (${fmt(kg)} kg)${each > 0 ? `, mỗi thùng ${fmt(each)} kg, cộng ${fmt(each * n)} kg` : `, mỗi thùng khoảng ${fmt(kg / n)} kg`}? Sau khi tạo, các lô này chuyển thành thùng.`, 'Tạo thùng'))) return;
    const btn = f.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      const r = await apiKg('/dong-thung', { method: 'POST', body: { lotIds: [...picked.keys()], n, kgEach: f.kgEach.value, buyer: f.buyer.value, packer: f.packer.value, ...loc.body() } });
      doneView({
        title: 'Đã tạo thùng', lines: [`${r.boxes.length} thùng từ lô ${r.lot.code} · ${fmt(r.lot.kg)} kg`, `Mã thùng: ${r.boxes[0].code}${r.boxes.length > 1 ? ' đến ' + r.boxes[r.boxes.length - 1].code.slice(-4) : ''}`],
        code: r.boxes[0].code,
        extra: `<a class="tile pri" href="/in/tem?lot=${enc(r.lot.id)}" target="_blank" rel="noopener"><span class="ic">${ICON.print}</span><span><b>In tem ${r.boxes.length} thùng</b><small>In thẳng, hoặc lưu ảnh tem để in bằng máy in tem cầm tay</small></span></a>`,
      });
    } catch (err) { if (!err.cancelled) toast(err.message, 7000); btn.disabled = false; }
  };
}

// ---------- sổ tiền hàng của người ở khâu ----------
async function myMoneyPage(m, t) {
  const u = S.me.user;
  if (!u) return landing();
  if (u.kind === 'admin') { go('/app/tien', true); return; }
  if (u.kind !== 'worker') { go('/app', true); return; }
  main.innerHTML = '<p>Đang tải…</p>';
  const r = await api('/money/mine');
  if (!live(t)) return;
  const owe = r.rows.filter((x) => x.conLai > 0);
  main.innerHTML = `<div class="home" style="max-width:700px"><h2>Sổ tiền hàng</h2>
    <p class="note">Các lần mua bán bạn đã ghi có giá. Chỉ bạn và công ty thấy.</p>
    ${r.totals.length ? `<div class="figs sm">${r.totals.map((x) => `<div class="${x.conLai > 0 ? 'hot' : ''}"><b>${fmtMoney(x.conLai, x.cur)}</b><span>Còn nợ</span></div><div><b>${fmtMoney(x.daTra, x.cur)}</b><span>Đã trả</span></div>`).join('')}</div>` : ''}
    ${r.hhTotal?.n ? `<div class="figs sm" id="hhSum"><div class="${r.hhTotal.conLai > 0 ? 'hot' : ''}"><b>${fmtMoney(r.hhTotal.conLai)}</b><span>Hoa hồng mua hộ chưa nhận</span></div><div><b>${fmtMoney(r.hhTotal.daTra)}</b><span>Hoa hồng đã nhận</span></div></div>` : ''}
    <h3>Còn nợ (${owe.length})</h3>
    ${owe.length ? owe.map((x) => moneyRowHtml(x, true)).join('') : '<p>Không còn khoản nợ nào.</p>'}
    <h3>Đã trả đủ</h3>
    ${r.rows.filter((x) => x.conLai <= 0).slice(0, 50).map((x) => moneyRowHtml(x, false)).join('') || '<p>Chưa có.</p>'}
  </div>`;
  $$('[data-pay]').forEach((b) => { b.onclick = async () => { if (await payDialog(r.rows.find((x) => x.grp === b.dataset.pay))) render(); }; });
}
boot();
