// Phần riêng của bản chạy thử trong Claude: thanh "bản chạy thử", chọn vai không cần mật khẩu,
// xem trang máy chủ dựng (hành trình công khai, trang in) ngay trong trang, tải tệp về, tình trạng lưu.
/* global __TXC_PUB_CSS, __TXC_APP_CSS, __TXC_IN_TEM, __TXC_IN_BIEU_MAU */
import { S, api, toast, esc, openDialog, confirmBox, ask } from '/static/ui.js';
import { moc, mo, goiMayChu, coTheLui, duongHienTai, __txcHist, KIEU, mayAndroid } from './gia-lap.js';
import { mt, khiMayTinhDoi, caiHoacMo, inCuaSo } from './may-tinh.js';

const W = globalThis;
const $ = (s, el = document) => el.querySelector(s);
const taoUrlThat = URL.createObjectURL.bind(URL);
const bamThat = HTMLAnchorElement.prototype.click;
const luc = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 16).replace(/[-:T]/g, '');

// ---------- tải tệp về máy ----------
let capTaiP = null;
const capTai = () => (capTaiP ||= (async () => { try { return W.claude?.use ? await W.claude.use('downloads') : null; } catch { return null; } })());
const LOI_TAI = {
  declined: 'Đã bỏ qua, chưa tải tệp.',
  rate_limited: 'Đang có một hộp hỏi tải tệp khác. Trả lời hộp đó rồi bấm lại.',
  host_unavailable: 'App Claude trên máy này không lưu được tệp. Mở trang bằng trình duyệt hoặc máy tính để tải.',
  rejected_extension: 'Loại tệp này không tải được trong Claude.',
  too_large: 'Tệp quá lớn, chưa tải được.',
};
// App Android: cầu nối của app ghi tệp vào thư mục Tải xuống của điện thoại.
async function luuTepAndroid(ten, duLieu) {
  const b = duLieu instanceof Blob ? duLieu : new Blob([duLieu]);
  const url = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(b); });
  const loi = mayAndroid.luuTep(ten, String(url).split(',')[1] || '');
  toast(loi || `Đã lưu tệp ${ten} vào thư mục Tải xuống của điện thoại.`, 7000);
  return !loi;
}
async function luuTep(ten, duLieu) {
  if (mayAndroid) return luuTepAndroid(ten, duLieu).catch(() => { toast('Chưa lưu được tệp.', 5000); return false; });
  const dl = await capTai();
  if (!dl) {
    if (W.claude?.use) { toast(KIEU === 'link' ? 'Mở bằng link dùng thử thì không lưu được tệp về máy. Dùng app Android để lưu tệp và in.' : 'Trang này chưa được phép tải tệp về máy.', 7000); return false; }
    // Chạy ngoài Claude: tải theo cách thường của trình duyệt.
    const a = document.createElement('a');
    a.href = taoUrlThat(duLieu instanceof Blob ? duLieu : new Blob([duLieu]));
    a.download = ten;
    document.body.appendChild(a);
    bamThat.call(a);
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    return true;
  }
  try {
    await dl.save({ filename: ten, data: duLieu });
    toast(`Đã tải tệp ${ten}.`, 5000);
    return true;
  } catch (e) {
    toast(LOI_TAI[e?.code] || 'Chưa tải được tệp.', 5000);
    return false;
  }
}
// Giao diện gốc tải tệp bằng cách tạo thẻ <a download> rồi bấm: khung trang Claude chặn, nên đón ở đây.
const blobTheoUrl = new Map();
URL.createObjectURL = (o) => { const u = taoUrlThat(o); if (o instanceof Blob) blobTheoUrl.set(u, o); return u; };
const thuHoiThat = URL.revokeObjectURL.bind(URL);
URL.revokeObjectURL = (u) => { setTimeout(() => blobTheoUrl.delete(u), 60000); thuHoiThat(u); };
HTMLAnchorElement.prototype.click = function bam() {
  const blob = this.hasAttribute('download') ? blobTheoUrl.get(this.href) : null;
  if (blob) { luuTep(this.download || 'tep', blob); return; }
  const h = this.getAttribute('href') || '';
  if (h.startsWith('/') && !h.startsWith('//')) { mo(h); return; }
  bamThat.call(this);
};
moc.taiVe = async (duong) => {
  const ra = await goiMayChu({ url: duong });
  if (ra.status !== 200 || ra.body == null) {
    let loi = 'Chưa tải được tệp.';
    try { loi = JSON.parse(ra.body).error || loi; } catch { /* không phải lời báo dạng JSON */ }
    toast(loi, 5000);
    return;
  }
  const m = /filename="?([^";]+)"?/i.exec(ra.headers['content-disposition'] || '');
  const ten = m ? m[1] : decodeURIComponent(duong.split('?')[0].split('/').pop() || 'tep');
  await luuTep(ten, ra.body);
};

// ---------- ảnh lấy từ máy chủ trong trang ----------
async function suaAnh(img) {
  const s = img.getAttribute('src') || '';
  if (!s.startsWith('/') || s.startsWith('//') || s.startsWith('/_blob/')) return;
  img.removeAttribute('src');
  try {
    const ra = await goiMayChu({ url: s });
    // Ảnh nằm trên kho tệp của trang (chụp ở lần mở trước hoặc ở máy khác): nạp thẳng từ đó.
    const ngoai = ra.headers['x-txc-tep-ngoai'] || '';
    if (ra.status === 200 && /^\/_blob\/[A-Za-z0-9._~-]+$/.test(ngoai)) img.src = ngoai;
    else if (ra.status === 200 && ra.body != null) img.src = taoUrlThat(new Blob([ra.body], { type: (ra.headers['content-type'] || 'image/jpeg').split(';')[0] }));
  } catch { /* không có ảnh thì để trống */ }
}
// Trang chào của app thật mời đăng nhập bằng mật khẩu và nhắc đường dẫn gửi qua Zalo: bản thử không dùng hai thứ đó.
function suaTrangChao() {
  const lg = document.getElementById('login');
  if (!lg || lg.dataset.thu) return;
  lg.dataset.thu = '1';
  const hop = lg.closest('details');
  if (hop) hop.hidden = true;
  const the = lg.closest('.home')?.querySelector('.card');
  if (the) the.innerHTML = '<h3>Người ghi ở các khâu</h3><p>Ở bản chạy thử: bấm <b>Chọn vai</b> để vào vai công ty hoặc một khâu, không cần mật khẩu. Ở app thật, công ty đăng nhập bằng mật khẩu, mỗi người ở khâu mở đường dẫn riêng công ty gửi.</p><div class="acts"><button type="button" class="dark" data-thu-vai>Chọn vai</button></div>';
}
document.addEventListener('click', (e) => { if (e.target.closest?.('[data-thu-vai]')) chonVai(); });
new MutationObserver((ds) => {
  suaTrangChao();
  for (const d of ds) {
    if (d.type === 'attributes') { if (d.target.tagName === 'IMG') suaAnh(d.target); continue; }
    for (const n of d.addedNodes) {
      if (n.nodeType !== 1) continue;
      if (n.tagName === 'IMG') suaAnh(n);
      n.querySelectorAll?.('img[src^="/"]').forEach(suaAnh);
    }
  }
}).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });

// ---------- đường dẫn trong trang ----------
let xem = null; // trang máy chủ dựng đang mở: { el, url, html, ten }
document.addEventListener('click', (e) => {
  const a = e.composedPath().find((n) => n instanceof HTMLAnchorElement);
  if (!a || a.hasAttribute('data-go')) return;
  const h = a.getAttribute('href') || '';
  if (!(h.startsWith('/') && !h.startsWith('//')) && !h.startsWith('?')) return;
  e.preventDefault();
  e.stopPropagation();
  mo(h, { tu: xem?.url });
}, true);
moc.khiDoiDuong = (viec, url) => {
  if (viec === 'ngoai') { try { W['open'](url, '_blank', 'noopener'); } catch { /* khung trang không cho mở */ } return; }
  veThanh();
};

// ---------- xem trang máy chủ dựng: hành trình công khai, trang in tem, biểu mẫu ----------
const doiCss = (css) => css.replace(/@import[^;]+;/g, '').replace(/:root\b/g, ':host').replace(/(^|[\s,{}])(?:html|body)(?=[\s,{.:#>[])/g, '$1.trang');
moc.dongTrang = () => { xem?.el.remove(); xem = null; document.getElementById('thuInCss')?.remove(); };
moc.hienTrang = (ra) => {
  moc.dongTrang();
  // Bấm vào ảnh chứng từ: hiện ảnh to trong trang (app thật mở ảnh ở thẻ mới).
  const loai = (ra.headers['content-type'] || '').split(';')[0];
  if (loai.startsWith('image/') && ra.status === 200) {
    const ngoai = ra.headers['x-txc-tep-ngoai'] || '';
    const el = document.createElement('div');
    el.className = 'thu-xem';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Ảnh');
    el.innerHTML = '<div class="thu-xem-thanh"><button type="button" data-x="dong">‹ Về app</button><b>Ảnh</b></div><div class="thu-xem-than thu-xem-anh"><img alt="Ảnh chứng từ"></div>';
    el.querySelector('img').src = /^\/_blob\/[A-Za-z0-9._~-]+$/.test(ngoai) ? ngoai : taoUrlThat(new Blob([ra.body || new Uint8Array()], { type: loai }));
    el.addEventListener('click', (e) => { if (e.target.closest?.('[data-x="dong"]')) moc.dongTrang(); });
    document.body.appendChild(el);
    xem = { el, url: ra.url };
    el.querySelector('[data-x="dong"]').focus();
    veThanh();
    return;
  }
  const html = typeof ra.body === 'string' ? ra.body : new TextDecoder().decode(ra.body || new Uint8Array());
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const trangIn = ra.url.startsWith('/in/') && ra.status === 200;
  let css = [...doc.querySelectorAll('style')].map((s) => s.textContent).join('\n');
  if (doc.querySelector('link[href*="pub.css"]')) css = `${__TXC_PUB_CSS}\n${css}`;
  let maTem = [];
  try { maTem = (JSON.parse(doc.getElementById('temData')?.textContent || '{}').items || []).map((x) => x.code); } catch { /* không phải trang tem */ }
  doc.body.querySelectorAll('script').forEach((s) => s.remove());

  const el = document.createElement('div');
  el.className = 'thu-xem';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', doc.title || 'Trang xem');
  // Trong cửa sổ app cài trên máy tính thì in thẳng được bằng hộp in của máy; ở chỗ khác chỉ có cách tải tệp.
  const inThang = trangIn && mt.trongApp;
  const nutIn = !trangIn ? '' : inThang
    ? '<button type="button" class="pri" data-x="in">In ngay</button><button type="button" data-x="tai">Tải tệp để in</button>'
    : '<button type="button" class="pri" data-x="tai">Tải tệp để in</button>';
  const chuIn = mayAndroid
    ? 'Bấm In ngay để chọn máy in hoặc lưu thành tệp PDF. Tải tệp để in: lưu tệp vào điện thoại để gửi cho người khác in.'
    : inThang
    ? 'Bấm In ngay để mở hộp in của máy. Không in được thì bấm Tải tệp để in, mở tệp vừa tải bằng trình duyệt rồi in.'
    : KIEU === 'link' ? 'Link dùng thử chỉ xem được trang này, không in và không lưu tệp được. Muốn in thì dùng app Android.'
    : 'Bản chạy thử trong Claude không mở được hộp in. Bấm Tải tệp để in, mở tệp vừa tải bằng trình duyệt rồi in như bình thường (trong tệp có cả nút lưu ảnh tem).';
  el.innerHTML = `<div class="thu-xem-thanh"><button type="button" data-x="dong">‹ Về app</button><b></b>${nutIn}</div>
    ${trangIn ? `<p class="thu-xem-chu">${chuIn}</p>` : ''}
    <div class="thu-xem-than"></div>`;
  if (inThang) {
    // Khi in chỉ còn lại nội dung trang in (kiểu in nằm ở thu.css). Khổ giấy của trang in phải đặt ở cấp trang mới có tác dụng.
    el.classList.add('thu-xem-in');
    const kho = document.createElement('style');
    kho.id = 'thuInCss';
    kho.textContent = (css.match(/@page\s*\{[^}]*\}/g) || []).join('\n');
    document.head.appendChild(kho);
  }
  $('b', el).textContent = doc.title || '';
  const than = $('.thu-xem-than', el).attachShadow({ mode: 'open' });
  than.innerHTML = `<style>${doiCss(css)}\n:host{display:block}.trang{min-height:100%}#inNgay,#luuAnh{display:none!important}</style><div class="trang">${doc.body.innerHTML}</div>`;
  than.querySelectorAll('img[src^="/"]').forEach(suaAnh);
  const coTem = ra.url.startsWith('/in/tem') || ra.url.startsWith('/in/loai');
  // Tem đã in hoặc đã tải về để in thì đánh dấu "đã in", như khi bấm In tem ở app thật.
  const danhDauDaIn = () => {
    const ds = maTem.filter((c) => !/-L\d+$/.test(c));
    if (coTem && ds.length) api('/tags/printed', { method: 'POST', body: { codes: ds } }).catch(() => {});
  };
  el.addEventListener('click', async (e) => {
    const nut = e.target.closest?.('[data-x]');
    const v = nut?.dataset.x;
    if (v === 'dong') moc.dongTrang();
    if (v === 'tai' && await luuTep(`${coTem ? 'tem' : 'bieu-mau'}-${luc()}.html`, tepIn(html))) danhDauDaIn();
    if (v === 'in') {
      nut.disabled = true;
      try {
        if (await inCuaSo(khoGiay(css))) danhDauDaIn(); // gọi ngay trong cú bấm: Claude chỉ cho in khi người dùng vừa bấm
      } catch {
        toast('Chưa mở được hộp in của máy. Bấm Tải tệp để in, mở tệp vừa tải bằng trình duyệt rồi in.', 8000);
      } finally { nut.disabled = false; }
    }
  });
  document.body.appendChild(el);
  xem = { el, url: ra.url, html };
  $('[data-x="dong"]', el).focus();
};
// Khổ giấy của trang in, đọc từ kiểu in của chính trang đó: "@page{size:100mm 100mm..." là khổ tem, còn lại là A4.
function khoGiay(css) {
  const m = /@page\s*\{[^}]*size:\s*([\d.]+)mm\s+([\d.]+)mm/.exec(css);
  return m ? { rong: Number(m[1]), cao: Number(m[2]) } : null;
}
// Trang in thành một tệp tự chạy được: kiểu chữ và mã nút bấm nằm ngay trong tệp, bỏ các đường dẫn về app.
function tepIn(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const the = (ten, noiDung) => { const e = doc.createElement(ten); e.textContent = noiDung; return e; };
  doc.querySelectorAll('link[rel="stylesheet"]').forEach((l) => {
    if ((l.getAttribute('href') || '').endsWith('/pub.css')) l.replaceWith(the('style', __TXC_PUB_CSS.replace(/@import[^;]+;/g, '')));
    else l.remove();
  });
  doc.querySelectorAll('link[rel="icon"], link[rel="manifest"]').forEach((l) => l.remove());
  doc.querySelectorAll('script[src]').forEach((sc) => {
    const src = sc.getAttribute('src') || '';
    const ma = src.endsWith('/in-tem.js') ? __TXC_IN_TEM : src.endsWith('/in-bieu-mau.js') ? __TXC_IN_BIEU_MAU : '';
    if (ma) sc.replaceWith(the('script', ma)); else sc.remove();
  });
  doc.querySelectorAll('a[href^="/"], a[href^="?"]').forEach((l) => l.remove());
  doc.querySelectorAll('img[src^="/"]').forEach((i) => i.remove());
  return `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`;
}
// Nút "In" trên màn hình của app (ví dụ sổ kiểm soát): tải màn hình đang xem thành tệp để in.
moc.inTrang = async () => {
  if (mt.trongApp) {
    // App cài trên máy tính: in thẳng màn hình đang xem, như app thật. Không in được thì xuống cách tải tệp.
    try { await inCuaSo(); return; } catch { /* cửa sổ đang không in được */ }
  }
  const than = $('#main')?.innerHTML || '';
  const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bản in</title><style>${__TXC_APP_CSS.replace(/@import[^;]+;/g, '')}</style><style>.acts,.fab,button{display:none!important}</style></head><body><main class="wrap">${than}</main><script>window.print()</script></body></html>`;
  if (await luuTep(`ban-in-${luc()}.html`, html)) toast('Bản chạy thử không mở được hộp in. Mở tệp vừa tải bằng trình duyệt để in.', 7000);
};

// Hộp gõ mã thay cho hộp hỏi của trình duyệt (khung trang Claude chặn hộp đó).
W.__txcHoi = (cauHoi) => ask(cauHoi, { okText: 'Dùng mã này' });

// ---------- thanh "bản chạy thử" ----------
const thanh = $('#thuBar');
thanh.innerHTML = `<button type="button" id="thuLui" aria-label="Quay lại màn hình trước">‹ Lùi</button>
  <b class="thu-chip">BẢN CHẠY THỬ</b>
  <button type="button" id="thuVai">Đổi vai</button>
  <button type="button" id="thuCai" hidden>Cài app máy tính</button>
  <span class="thu-luu" id="thuLuu" role="status" aria-live="polite">Đang mở dữ liệu…</span>`;
$('#thuLui').onclick = () => { if (xem) moc.dongTrang(); else __txcHist.back(); };
$('#thuVai').onclick = () => chonVai();
$('#thuCai').onclick = async () => { const m = await caiHoacMo(); if (m) toast(m, 9000); };

// ---------- app cài trên máy tính ----------
const TEN_NUT_CAI = () => (mt.cai === 'installed' ? 'Mở app máy tính' : 'Cài app máy tính');
// Có nút khi cài được ngay, hoặc máy đã cài và Claude cho mở app từ trang (đang ở trong app thì không cần nút mở).
const coNutCai = () => mt.cai === 'available' || (mt.cai === 'installed' && !mt.trongApp && !!mt.cap?.install?.open);
function khoiMayTinh() {
  const nut = coNutCai() ? `<div class="acts"><button type="button" class="sm" data-viec="cai">${TEN_NUT_CAI()}</button></div>` : '';
  if (mt.cai === 'available') return `<p class="note">Cài trang này thành một app trên máy tính, có cửa sổ và biểu tượng riêng. Dữ liệu vẫn lưu trên đám mây của Claude, chung với link của trang, nên app cần có mạng.</p>${nut}`;
  if (mt.trongApp) return '<p class="note">Bạn đang dùng app cài trên máy tính. Dữ liệu vẫn lưu trên đám mây của Claude, chung với link của trang. Trang tem và biểu mẫu có nút In ngay.</p>';
  if (mt.cai === 'installed') return `<p class="note">Máy này đã cài app. ${nut ? 'Bấm nút dưới để mở.' : 'Mở app Truy xuất cua từ danh sách ứng dụng của máy.'}</p>${nut}`;
  return '<p class="note">Muốn cài thành app trên máy tính: mở trang này trong app Claude cho máy tính, bấm menu của trang rồi chọn Install as app. Trên điện thoại và trên trình duyệt không cài được.</p>';
}
khiMayTinhDoi(() => {
  const b = $('#thuCai');
  b.hidden = !coNutCai();
  b.textContent = TEN_NUT_CAI();
  const khoi = document.querySelector('dialog[open] #thuMayTinh');
  if (khoi) khoi.innerHTML = khoiMayTinh();
});

const gio = (iso) => { const d = new Date(Date.parse(iso) + 7 * 3600e3); return Number.isFinite(d.getTime()) ? d.toISOString().slice(11, 16) : ''; };
function chuLuu(tt) {
  if (tt.che === 'dang-mo' && KIEU !== 'claude') return 'Đang mở dữ liệu trong máy…';
  if (tt.che === 'dang-mo') return tt.cham ? 'Chưa nối được dữ liệu trên đám mây của Claude, vẫn đang thử…' : 'Đang mở dữ liệu trên đám mây của Claude…';
  if (tt.chiDoc) return 'Bạn chỉ có quyền xem: không ghi được';
  if (tt.luu === 'dang-luu') return 'Đang lưu…';
  if (tt.luu === 'loi') return tt.loi || 'Chưa lưu được';
  if (tt.che === 'dam-may' && tt.tuMayKhac && tt.luc) return `Đã nhận dữ liệu mới từ máy khác lúc ${gio(tt.luc)}`;
  if (tt.che === 'dam-may') return tt.luc ? `Đã lưu trên đám mây Claude lúc ${gio(tt.luc)}` : 'Dữ liệu lưu trên đám mây Claude';
  if (tt.che === 'trong-may') return tt.luc ? `Đã lưu trong máy này lúc ${gio(tt.luc)}` : 'Dữ liệu chỉ lưu trong máy này';
  return 'Không lưu được: đóng trang là mất dữ liệu';
}
let ttCuoi = null;
function veThanh() {
  $('#thuLui').disabled = !xem && !coTheLui();
  const u = S.me?.user;
  $('#thuVai').textContent = u ? 'Đổi vai' : 'Chọn vai';
  if (ttCuoi) {
    const el = $('#thuLuu');
    el.textContent = chuLuu(ttCuoi);
    el.classList.toggle('loi', ttCuoi.luu === 'loi' || ttCuoi.chiDoc || ttCuoi.che === 'tam');
  }
}

// App thật tải lại cả trang sau khi đăng nhập, đăng xuất. Ở đây chỉ lấy lại thông tin người dùng rồi vẽ lại.
async function khoiDongLai() {
  try {
    S.me = await api('/me');
    S.stage = Object.fromEntries(S.me.stages.map((s) => [s.id, s]));
  } catch { /* giữ thông tin đang có */ }
  W.dispatchEvent(new Event('online')); // app vẽ lại tên người dùng ở đầu trang khi nhận tín hiệu này
  await S.render?.();
  veThanh();
}
moc.veLai = ({ khoiDong } = {}) => (khoiDong ? khoiDongLai() : S.render?.());

// ---------- chọn vai ----------
async function thu(duong, than) {
  const r = await fetch(`/thu${duong}`, than === undefined ? {} : { method: 'POST', headers: { 'x-txc': '1', 'Content-Type': 'application/json' }, body: JSON.stringify(than) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Chưa làm được, thử lại.');
  return j;
}
let dangChon = false;
async function chonVai() {
  if (dangChon) return;
  let tt;
  try { tt = await thu('/tinh-trang'); } catch (e) { toast(e.message); return; }
  dangChon = true;
  const chiXem = !!ttCuoi?.chiDoc;
  const trongMay = KIEU !== 'claude';
  const loai = (u) => (u.kind === 'farmer' ? `Hộ nuôi${u.maHo ? ` ${u.maHo}` : ''}` : u.kind === 'helper' ? 'Người ghi giúp hộ nuôi' : u.khau);
  const d = openDialog(`<h3 style="margin-top:0">Chọn vai để thử</h3>
    <p class="note">Bản chạy thử không cần mật khẩu: bấm một vai là vào. Ở app thật, công ty đăng nhập bằng mật khẩu, mỗi người ở khâu có đường dẫn riêng.</p>
    ${trongMay ? '<p class="note"><b>Dữ liệu nằm trong máy này.</b> Người khác mở app trên máy của họ có dữ liệu riêng, hai bên không thấy của nhau. Muốn thử cả chuỗi thì đổi vai ngay trên máy này.</p>' : ''}
    <div class="thu-ds">
      ${chiXem ? '<p class="errmsg">Bạn chỉ có quyền xem trang này nên chỉ vào được vai Người mua. Muốn nhập thử, nhờ chủ trang cấp quyền đóng góp.</p>' : ''}
      <button type="button" class="thu-vai dark" data-vai="admin"${chiXem ? ' disabled' : ''}><b>Công ty</b><small>Tạo người và điểm, kiểm soát sản lượng, tiền hàng, in tem</small></button>
      ${tt.users.map((u) => `<button type="button" class="thu-vai" data-vai="${esc(u.id)}"${chiXem ? ' disabled' : ''}><b>${esc(u.name)}</b><small>${esc([loai(u), u.diem].filter(Boolean).join(' · '))}</small></button>`).join('')}
      <button type="button" class="thu-vai" data-vai=""><b>Người mua</b><small>Không đăng nhập, quét hoặc gõ mã tem để xem hành trình</small></button>
    </div>
    ${tt.coLo || chiXem ? '' : `<div class="card"><b>App đang trống.</b><p class="note">Muốn xem ngay cả chuỗi thì nạp dữ liệu mẫu (toàn dữ liệu giả): mỗi khâu một người, vài hộ, một phiếu ngày, giá thử. Muốn tự nhập từ đầu thì vào vai Công ty.</p><div class="acts"><button type="button" class="pri" data-viec="mau">Nạp dữ liệu mẫu</button></div></div>`}
    <details class="thu-them"><summary>Dữ liệu của bản thử</summary>
      <p class="note">${esc(chuLuu(ttCuoi || { che: 'dang-mo' }))}. ${ttCuoi?.che === 'dam-may' ? 'Mọi máy mở cùng trang này thấy cùng dữ liệu.' : trongMay ? 'Gỡ app hoặc xóa dữ liệu trình duyệt là mất dữ liệu thử.' : ''} Hai việc dưới đây cần vào vai Công ty trước.</p>
      <div class="acts"><button type="button" class="sm" data-viec="sao">Tải bản sao dữ liệu</button><button type="button" class="sm" data-viec="xoa">Xóa hết, làm lại từ đầu</button></div>
    </details>
    ${trongMay ? '' : `<details class="thu-them"><summary>App trên máy tính</summary><div id="thuMayTinh">${khoiMayTinh()}</div></details>`}
    <p class="errmsg" id="thuLoi" hidden></p>
    <div class="acts" style="margin-top:12px"><button type="button" data-close>Đóng</button></div>`);
  d.closed.then(() => { dangChon = false; });
  const baoLoi = (m) => { const p = $('#thuLoi', d.el); p.textContent = m; p.hidden = false; };
  d.el.addEventListener('click', async (e) => {
    const nut = e.target.closest('[data-vai],[data-viec]');
    if (!nut || nut.disabled) return;
    nut.disabled = true;
    try {
      if (nut.dataset.vai !== undefined) {
        if (nut.dataset.vai) await thu('/vao', { id: nut.dataset.vai });
        else if (tt.toi) await thu('/ra', {});
        d.close('');
        await mo('/app');
        return;
      }
      if (nut.dataset.viec === 'mau') {
        nut.textContent = 'Đang nạp…';
        await thu('/nap-mau', {});
        d.close('');
        await khoiDongLai();
        toast('Đã nạp dữ liệu mẫu. Chọn một vai để thử.');
        setTimeout(chonVai, 50);
        return;
      }
      if (nut.dataset.viec === 'cai') {
        const m = await caiHoacMo(); // gọi ngay trong cú bấm, trước mọi việc khác
        d.close('');
        if (m) toast(m, 9000);
        return;
      }
      if (nut.dataset.viec === 'sao') { d.close(''); await mo('/thu/sao-luu.zip'); return; }
      if (nut.dataset.viec === 'xoa') {
        if (S.me?.user?.kind !== 'admin') { baoLoi('Vào vai Công ty rồi mới xóa được.'); return; }
        d.close('');
        if (!(await confirmBox(`Xóa toàn bộ dữ liệu của bản thử${trongMay ? ' trong máy này' : ', trên mọi máy'}? Không khôi phục được.`, 'Xóa hết'))) return;
        await thu('/xoa-het', {});
        await thu('/ra', {}).catch(() => {});
        await mo('/app');
        toast('Đã xóa hết dữ liệu thử.');
        setTimeout(chonVai, 50);
      }
    } catch (err) { baoLoi(err.message); } finally { nut.disabled = false; }
  });
}

// Nút quay lại của điện thoại (app Android gọi): đóng thứ đang mở trên cùng, rồi lùi màn hình.
// Trả về false khi không còn gì để lùi, lúc đó app thu nhỏ như mọi app khác.
W.__txcLui = () => {
  const hop = [...document.querySelectorAll('dialog[open]')].pop();
  if (hop) { hop.close(''); return true; }
  const quet = document.querySelector('.scan [data-a="close"]');
  if (quet) { quet.click(); return true; }
  if (xem) { moc.dongTrang(); veThanh(); return true; }
  if (coTheLui()) { __txcHist.back(); return true; }
  return false;
};

// Cửa để kịch bản thử tự động (kiem/kich-ban.cjs) gọi máy chủ trong trang và mở màn hình.
W.__txcKiem = { fetch: (u, o) => fetch(u, o), mo, duong: duongHienTai };

// ---------- tình trạng lưu, dữ liệu mới từ máy khác ----------
W.__txcMayChu.khiDoi((tt, viec) => {
  ttCuoi = tt;
  veThanh();
  if (viec === 'anh-tam') toast(tt.che === 'dam-may' ? 'Ảnh chưa gửi được lên đám mây của Claude: chỉ giữ trong lần mở trang này.' : 'Ảnh chưa lưu được vào máy: chỉ giữ trong lần mở này.', 7000);
  if (viec === 'bi-de') toast('Máy khác vừa ghi cùng lúc và đã ghi đè lên lần ghi gần nhất của máy này. Xem lại, thiếu thì nhập lại.', 12000);
  if ((viec === 'tai-lai' || viec === 'bi-de') && S.me) {
    // Chỉ vẽ lại khi đang xem danh sách. Đang nhập dở thì giữ nguyên màn hình, không làm mất chữ đang gõ.
    const dangNhap = !!document.querySelector('dialog[open]') || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
    const dsach = /^\/app(\/(tong-quan|lo|tien|kiem-soat|nhat-ky|cua-toi|so-tien))?$/.test(duongHienTai().split('?')[0]);
    if (!dangNhap && dsach && !xem) khoiDongLai();
  }
});
// Mở trang lần đầu mà chưa có vai: hiện bảng chọn vai.
W.__txcMayChu.sanSang.then(async () => {
  try { const tt = await thu('/tinh-trang'); if (!tt.toi) chonVai(); } catch { /* app tự báo lỗi kết nối */ }
  veThanh();
}, () => {
  const el = $('#thuLuu');
  el.textContent = 'Không mở được dữ liệu. Tải lại trang để thử lại.';
  el.classList.add('loi');
});
