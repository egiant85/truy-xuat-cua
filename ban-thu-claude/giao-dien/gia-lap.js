// Lớp giả lập cho giao diện khi chạy trong trang Claude.
// Mã giao diện gốc (public/) viết cho trình duyệt thường: đổi địa chỉ trang, gọi máy chủ qua mạng, in, tải tệp.
// Khung trang của Claude không cho những việc đó, nên công cụ đóng gói trỏ các tên dưới đây về lớp này:
//   location, history, fetch, localStorage, sessionStorage, window.print, window.open, navigator.serviceWorker.
// Tệp này KHÔNG nhập mã giao diện gốc (để không vòng tròn); phần còn lại nằm ở thu.js và móc vào qua "moc".
const W = globalThis;
const fetchThat = W['fetch'].bind(W);
// Kiểu của bản đang chạy, ghi ở thẻ <html> lúc đóng gói:
//   'claude'  trang trong Claude, dữ liệu chung trên đám mây;  'link'  trang ai có link cũng mở được, dữ liệu trong máy người mở;
//   'android' app cài trên điện thoại Android, dữ liệu trong máy, có cầu nối TxcMay (xem ban-thu-android/) để lưu tệp và in.
export const KIEU = document.documentElement.dataset.kieu || 'claude';
export const mayAndroid = KIEU === 'android' ? (W.TxcMay || null) : null;
// Vị trí của máy: khung trang của Claude không cho, app Android thì dùng được.
export const __txcGeo = mayAndroid ? W.navigator['geolocation'] : undefined;
// Lời nhắc khi máy ảnh bị từ chối, đúng với nơi đang chạy.
export const __txcLoiMayAnh = {
  claude: 'Chưa cho phép dùng máy ảnh. Bấm biểu tượng ổ khóa cạnh địa chỉ trang, chọn cho phép Máy ảnh, rồi mở lại. Hoặc dùng nút Chụp ảnh mã.',
  link: 'Mở bằng link dùng thử thì không quét trực tiếp được. Bấm Chụp ảnh mã rồi chụp tem, hoặc bấm Gõ mã.',
  android: 'Chưa cho phép dùng máy ảnh. Mở Cài đặt của điện thoại, chọn Ứng dụng, Truy xuất cua, Quyền, bật Máy ảnh. Hoặc dùng nút Chụp ảnh mã.',
}[KIEU];
export const DIA_CHI_THU = 'https://ban-thu-chua-co-dia-chi.invalid';

// Các việc thu.js đảm nhận: vẽ lại app, hiện trang máy chủ dựng, tải tệp về, báo cho người dùng.
export const moc = { veLai() {}, hienTrang() {}, dongTrang() {}, taiVe() {}, inTrang() {}, khiDoiDuong() {} };

// ---------- bộ nhớ của máy: có thể không dùng được trong khung trang, khi đó giữ tạm trong bộ nhớ ----------
function boNho(ten) {
  let that = null;
  try { that = W[ten]; that.setItem('__txc_thu', '1'); that.removeItem('__txc_thu'); } catch { that = null; }
  const tam = new Map();
  return {
    getItem(k) { try { if (that) return that.getItem(k); } catch { /* dùng bản tạm */ } return tam.has(k) ? tam.get(k) : null; },
    setItem(k, v) { try { if (that) { that.setItem(k, String(v)); return; } } catch { /* dùng bản tạm */ } tam.set(k, String(v)); },
    removeItem(k) { try { if (that) that.removeItem(k); } catch { /* bỏ qua */ } tam.delete(k); },
  };
}
export const __txcLS = boNho('localStorage');
export const __txcSS = boNho('sessionStorage');

// ---------- gọi máy chủ chạy trong trang ----------
let cookie = __txcLS.getItem('txc-thu-phien') || '';
export async function goiMayChu({ method = 'GET', url, headers = {}, body = null }) {
  let b = body;
  if (b instanceof Blob) b = new Uint8Array(await b.arrayBuffer());
  else if (b instanceof ArrayBuffer) b = new Uint8Array(b);
  else if (ArrayBuffer.isView(b)) b = new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
  const h = {};
  if (headers instanceof Headers) headers.forEach((v, k) => { h[k] = v; }); else Object.assign(h, headers);
  let pt = method, duong = url;
  for (let i = 0; i < 6; i++) {
    if (cookie) h.cookie = cookie; else delete h.cookie;
    const ra = await W.__txcMayChu.xuLy({ method: pt, url: duong, headers: h, body: b });
    const sc = ra.headers['set-cookie'];
    if (sc) {
      const m = /^([^=;]+)=([^;]*)/.exec(sc);
      cookie = m && m[2] && !/Max-Age=0/i.test(sc) ? `${m[1]}=${m[2]}` : '';
      if (cookie) __txcLS.setItem('txc-thu-phien', cookie); else __txcLS.removeItem('txc-thu-phien');
    }
    // Máy chủ bảo chuyển sang địa chỉ khác (ví dụ quét tem): đi theo như trình duyệt.
    if (ra.status >= 300 && ra.status < 400 && ra.headers.location) {
      const x = new URL(ra.headers.location, `http://x${duong}`);
      duong = x.pathname + x.search; pt = 'GET'; b = null;
      continue;
    }
    return { ...ra, url: duong };
  }
  return { status: 508, headers: {}, body: null, url: duong };
}
export async function __txcFetch(vao, tuy = {}) {
  const url = typeof vao === 'string' ? vao : vao.url;
  if (!url.startsWith('/') || url.startsWith('//')) return fetchThat(vao, tuy);
  const ra = await goiMayChu({ method: tuy.method || 'GET', url, headers: tuy.headers || {}, body: tuy.body ?? null });
  const khongThan = ra.status === 204 || ra.status === 304 || ra.body == null;
  return new Response(khongThan ? null : ra.body, { status: ra.status, headers: ra.headers });
}

// ---------- địa chỉ trang và lịch sử ảo ----------
let duong = '/app', tim = '';
const chong = [];
function dat(u) {
  const x = new URL(u, `http://x${duong}${tim}`);
  duong = x.pathname; tim = x.search;
  __txcSS.setItem('txc-thu-duong', duong + tim);
}
// Trang bị tải lại (bản mới, hoặc vừa cho phép camera): mở lại đúng màn hình đang xem.
{
  const cu = __txcSS.getItem('txc-thu-duong') || '';
  if (/^\/app(\/|\?|$)/.test(cu)) dat(cu);
}
export const duongHienTai = () => duong + tim;
export const coTheLui = () => chong.length > 0;

// Mở một địa chỉ: màn hình của app, trang máy chủ dựng (xem hành trình, trang in), tệp tải về, hoặc trang ngoài.
export async function mo(u, { tu } = {}) {
  let s = String(u);
  if (s.startsWith(DIA_CHI_THU)) s = s.slice(DIA_CHI_THU.length) || '/';
  if (/^[a-z][a-z0-9+.-]*:/i.test(s) || s.startsWith('//')) { moc.khiDoiDuong('ngoai', s); return; }
  const x = new URL(s, `http://x${tu || duong + tim}`);
  const p = x.pathname + x.search;
  if (p === '/' || p.startsWith('/app')) {
    moc.dongTrang();
    chong.push(duong + tim);
    dat(p === '/' ? '/app' : p);
    await moc.veLai({ khoiDong: true });
    return;
  }
  if (/^\/(api|thu)\//.test(p)) { await moc.taiVe(p); return; }
  const ra = await goiMayChu({ url: p });
  if (ra.url.startsWith('/app')) { await mo(ra.url); return; }
  moc.hienTrang(ra);
}

export const __txcLoc = {
  get pathname() { return duong; },
  get search() { return tim; },
  get hash() { return ''; },
  get origin() { return DIA_CHI_THU; },
  get host() { return DIA_CHI_THU.slice(8); },
  get hostname() { return DIA_CHI_THU.slice(8); },
  get protocol() { return 'https:'; },
  get href() { return DIA_CHI_THU + duong + tim; },
  set href(v) { mo(v); },
  assign(v) { mo(v); },
  replace(v) { mo(v); },
  reload() { moc.veLai({ khoiDong: true }); },
  toString() { return DIA_CHI_THU + duong + tim; },
};
export const __txcHist = {
  state: null,
  get length() { return chong.length + 1; },
  pushState(s, t, u) { chong.push(duong + tim); if (u != null) dat(u); moc.khiDoiDuong('doi'); },
  replaceState(s, t, u) { if (u != null) dat(u); moc.khiDoiDuong('doi'); },
  back() {
    if (!chong.length) return;
    dat(chong.pop());
    W.dispatchEvent(new PopStateEvent('popstate'));
    moc.khiDoiDuong('doi');
  },
  forward() {},
  go(n) { if (n < 0) this.back(); },
};

// ---------- những thứ khung trang không cho ----------
export const __txcKhongSW = { register: () => Promise.reject(new Error('Bản chạy thử không dùng.')) };
export const __txcIn = () => moc.inTrang();
export const __txcMo = (u) => { mo(u); return null; };
