// Thay express bằng một bộ định tuyến nhỏ chạy trong trang: đủ cho src/api.js và src/auth.js.
// Không có mạng ở giữa: giao diện gọi thẳng hàm chay() và nhận lại mã trạng thái, tiêu đề, nội dung.
import fs from 'node:fs';

const LOAI = { html: 'text/html; charset=utf-8', json: 'application/json; charset=utf-8', txt: 'text/plain; charset=utf-8', csv: 'text/csv; charset=utf-8' };
const DUOI = { '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml' };

// '/export/:id.csv' → biểu thức khớp và tên tham số.
function bienDich(mau) {
  const ten = [];
  const re = String(mau).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/:([A-Za-z_][A-Za-z0-9_]*)/g, (m, k) => { ten.push(k); return '([^/]+?)'; });
  return { re: new RegExp(`^${re}/?$`), ten };
}
const gioiHan = (v) => {
  if (typeof v === 'number') return v;
  const m = /^(\d+(?:\.\d+)?)\s*(kb|mb)?$/i.exec(String(v || ''));
  return m ? Number(m[1]) * (m[2]?.toLowerCase() === 'mb' ? 1048576 : m[2] ? 1024 : 1) : 1048576;
};

function taoReq(vao) {
  const u = new URL(vao.url, 'http://trong-trang');
  const headers = {};
  for (const [k, v] of Object.entries(vao.headers || {})) headers[k.toLowerCase()] = String(v);
  const query = {};
  for (const [k, v] of u.searchParams) query[k] = k in query ? [].concat(query[k], v) : v;
  return {
    method: String(vao.method || 'GET').toUpperCase(), url: u.pathname + u.search, originalUrl: u.pathname + u.search,
    path: u.pathname, baseUrl: '', query, params: {}, headers, body: undefined, tho: vao.body ?? null,
    ip: vao.ip || 'trong-trang', secure: true, user: null,
    get(ten) { return headers[String(ten).toLowerCase()]; },
  };
}

function taoRes() {
  let xong;
  const cho = new Promise((ok) => { xong = ok; });
  return {
    statusCode: 200, headers: {}, body: null, finished: false, headersSent: false, cho,
    status(ma) { this.statusCode = ma; return this; },
    setHeader(k, v) { this.headers[String(k).toLowerCase()] = String(v); return this; },
    set(k, v) { return this.setHeader(k, v); },
    getHeader(k) { return this.headers[String(k).toLowerCase()]; },
    type(t) { return this.setHeader('content-type', LOAI[t] || t); },
    json(o) { if (!this.headers['content-type']) this.type('json'); return this.ket(JSON.stringify(o)); },
    send(b) {
      if (b == null) return this.ket(null);
      if (typeof b === 'string') { if (!this.headers['content-type']) this.type('html'); return this.ket(b); }
      if (!(b instanceof Uint8Array)) return this.json(b);
      if (!this.headers['content-type']) this.type('application/octet-stream');
      return this.ket(b);
    },
    end(b) { return this.ket(b ?? null); },
    redirect(a, b) { this.statusCode = b === undefined ? 302 : a; this.setHeader('location', b === undefined ? a : b); return this.ket(null); },
    // Gửi một tệp trong kho tệp của trang. Tệp không còn trong bộ nhớ (trang vừa tải lại, hoặc máy khác chụp)
    // thì trả về địa chỉ của tệp ở nơi lưu ngoài, trong tiêu đề x-txc-tep-ngoai, để giao diện tự nạp ảnh từ đó.
    sendFile(p) {
      if (!this.headers['content-type']) this.type(DUOI[String(p).slice(String(p).lastIndexOf('.')).toLowerCase()] || 'application/octet-stream');
      try { return this.ket(fs.readFileSync(p)); } catch { /* không có trong bộ nhớ */ }
      const ngoai = tepNgoai ? tepNgoai(String(p)) : null;
      if (!ngoai) { this.statusCode = 404; return this.ket(null); }
      this.setHeader('x-txc-tep-ngoai', ngoai);
      return this.ket(null);
    },
    ket(b) {
      if (this.finished) return this;
      this.body = b; this.finished = true; this.headersSent = true; xong();
      return this;
    },
  };
}
let tepNgoai = null;
export const datTepNgoai = (fn) => { tepNgoai = fn; };

// Gọi một hàm xử lý kiểu express: kết thúc khi hàm gọi next(), trả lời xong, hoặc báo lỗi.
function goi(fn, req, res) {
  return new Promise((ok, loi) => {
    let da = false;
    const het = (kq, e) => { if (da) return; da = true; e ? loi(e) : ok(kq); };
    res.cho.then(() => het('xong'));
    let kq;
    try { kq = fn(req, res, (e) => het('tiep', e)); } catch (e) { het(null, e); return; }
    Promise.resolve(kq).then(async () => {
      await Promise.resolve();
      if (!res.finished) het('treo');
    }, (e) => het(null, e));
  });
}

export function Router() {
  const lop = [];
  const r = (req, res, next) => r.xuLy(req, res, next);
  r.use = (...a) => {
    let goc = '';
    if (typeof a[0] === 'string') goc = a.shift().replace(/\/+$/, '');
    for (const fn of a.flat()) lop.push({ goc, fn });
    return r;
  };
  for (const pt of ['get', 'post', 'put', 'patch', 'delete']) {
    r[pt] = (mau, ...fns) => {
      for (const p of [].concat(mau)) lop.push({ pt: pt.toUpperCase(), ...bienDich(p), fns: fns.flat() });
      return r;
    };
  }
  r.set = r.disable = r.enable = () => r;
  r.xuLy = async (req, res, next) => {
    try {
      for (const l of lop) {
        if (res.finished) return;
        if (l.fn) {
          if (l.fn.length === 4) continue; // hàm xử lý lỗi: chay() lo
          if (l.goc && req.path !== l.goc && !req.path.startsWith(`${l.goc}/`)) continue;
          const cu = { path: req.path, url: req.url, baseUrl: req.baseUrl };
          if (l.goc) { req.path = req.path.slice(l.goc.length) || '/'; req.url = req.url.slice(l.goc.length) || '/'; req.baseUrl = cu.baseUrl + l.goc; }
          const kq = await goi(l.fn, req, res);
          Object.assign(req, cu);
          if (kq !== 'tiep') return;
        } else {
          if (l.pt !== req.method) continue;
          const m = l.re.exec(req.path);
          if (!m) continue;
          req.params = {};
          l.ten.forEach((k, i) => { req.params[k] = decodeURIComponent(m[i + 1]); });
          for (const fn of l.fns) { if ((await goi(fn, req, res)) !== 'tiep') return; }
        }
      }
    } catch (e) {
      if (next) return next(e);
      throw e;
    }
    if (next) next();
  };
  return r;
}

const json = () => (req, res, next) => {
  if (req.tho != null && /json/i.test(req.headers['content-type'] || '')) {
    try { req.body = JSON.parse(typeof req.tho === 'string' ? req.tho : new TextDecoder().decode(req.tho)); } catch { return res.status(400).json({ error: 'Dữ liệu gửi lên không đọc được.' }); }
  }
  next();
};
const raw = ({ type, limit } = {}) => (req, res, next) => {
  if (req.body !== undefined || req.tho == null) return next();
  const ct = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  const khop = typeof type === 'function' ? type(req) : [].concat(type || 'application/octet-stream').includes(ct);
  if (!khop) return next();
  const b = typeof req.tho === 'string' ? Buffer.from(req.tho, 'utf8') : Buffer.from(req.tho);
  if (b.length > gioiHan(limit)) return next(Object.assign(new Error('Tệp quá lớn'), { type: 'entity.too.large' }));
  req.body = b;
  next();
};

// Chạy một yêu cầu qua app, trả về { status, headers, body } (body là chuỗi, Uint8Array hoặc null).
export async function chay(app, vao) {
  const req = taoReq(vao), res = taoRes();
  try { await app.xuLy(req, res); } catch (e) {
    console.error(e);
    if (!res.finished) {
      if (e?.type === 'entity.too.large') res.status(413).json({ error: 'Tệp quá lớn.' });
      else res.status(500).json({ error: 'App gặp lỗi. Thử lại sau.' });
    }
  }
  if (!res.finished) res.status(404).json({ error: 'Không có đường này.' });
  return { status: res.statusCode, headers: res.headers, body: res.body };
}

function express() { return Router(); }
express.Router = Router;
express.json = json;
express.raw = raw;
export default express;
