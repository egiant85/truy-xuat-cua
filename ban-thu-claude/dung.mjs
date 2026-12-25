// Đóng gói bản chạy thử trong Claude: lấy mã máy chủ (src/) và giao diện (public/) của app,
// thêm các lớp thay thế trong thư mục này, ghi ra thư mục "trang" để xuất bản thành một trang của Claude.
// Chạy: npm run thu:dung
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const day = path.dirname(fileURLToPath(import.meta.url));
const goc = path.resolve(day, '..');
const ra = path.join(day, 'trang');
const doc = (p) => fs.readFileSync(path.join(goc, p), 'utf8');
const mc = (t) => path.join(day, 'may-chu', t);
// Đổi một đoạn mã gốc; không thấy đoạn đó thì dừng, để mã gốc thay đổi là biết ngay.
function doi(chu, cu, moi, ten) {
  if (!chu.includes(cu)) throw new Error(`Không thấy đoạn cần đổi trong ${ten}: ${cu.slice(0, 60)}`);
  return chu.replace(cu, () => moi);
}

fs.rmSync(ra, { recursive: true, force: true });
fs.mkdirSync(path.join(ra, 'fonts'), { recursive: true });

// ---------- máy chủ chạy trong trang ----------
const thay = {
  'node:sqlite': mc('sqlite.js'), 'node:fs': mc('fs.js'), 'node:path': mc('path.js'), 'node:url': mc('url.js'), 'node:crypto': mc('crypto.js'),
  express: mc('express.js'), '@anthropic-ai/sdk': mc('khong.js'), '@anthropic-ai/sdk/helpers/beta/json-schema': mc('khong.js'),
};
await build({
  entryPoints: [mc('vao.js')], outfile: path.join(ra, 'may-chu.js'),
  bundle: true, format: 'iife', platform: 'browser', target: 'es2020', charset: 'utf8', legalComments: 'none', logLevel: 'warning',
  plugins: [{ name: 'thay-thu-vien', setup(b) { b.onResolve({ filter: /^(node:|express$|@anthropic-ai\/sdk)/ }, (a) => (thay[a.path] ? { path: thay[a.path] } : null)); } }],
  inject: [mc('moi-truong.js')],
  define: { 'import.meta.url': '"file:///txc/src/config.js"', global: 'globalThis' },
});

// ---------- giao diện ----------
const gd = (t) => path.join(day, 'giao-dien', t);
await build({
  entryPoints: [gd('vao.js')], outfile: path.join(ra, 'giao-dien.js'),
  bundle: true, format: 'iife', platform: 'browser', target: 'es2020', charset: 'utf8', legalComments: 'none', logLevel: 'warning',
  plugins: [{
    name: 'giao-dien-goc',
    setup(b) {
      // Giao diện gốc nhập nhau bằng địa chỉ /static/...: trỏ về thư mục public.
      b.onResolve({ filter: /^\/static\// }, (a) => ({ path: path.join(goc, 'public', a.path.slice('/static/'.length)) }));
      // Hộp hỏi của trình duyệt bị khung trang chặn: đổi sang hộp gõ mã nằm trong trang.
      b.onLoad({ filter: /public[\\/]scan\.js$/ }, (a) => ({
        loader: 'js',
        contents: doi(doi(fs.readFileSync(a.path, 'utf8'), "'Chưa cho phép dùng máy ảnh. Bấm biểu tượng ổ khóa cạnh địa chỉ trang, chọn cho phép Máy ảnh, rồi mở lại. Hoặc dùng nút Chụp ảnh mã.'", '__txcLoiMayAnh', 'public/scan.js'), "const v = window.prompt('Gõ mã in dưới QR (ví dụ TXC-261219-AB3CD):');", "const v = await window.__txcHoi('Gõ mã in dưới QR (ví dụ TXC-261219-AB3CD)');", 'public/scan.js'),
      }));
    },
  }],
  inject: [gd('gia-lap.js')],
  define: {
    location: '__txcLoc', 'window.location': '__txcLoc', history: '__txcHist', 'window.history': '__txcHist',
    fetch: '__txcFetch', 'window.fetch': '__txcFetch', localStorage: '__txcLS', sessionStorage: '__txcSS',
    'navigator.onLine': 'true', 'navigator.geolocation': '__txcGeo', 'navigator.share': 'undefined', 'navigator.canShare': 'undefined',
    'navigator.serviceWorker': '__txcKhongSW', 'window.print': '__txcIn', 'window.open': '__txcMo',
    __TXC_PUB_CSS: JSON.stringify(doc('public/pub.css')), __TXC_APP_CSS: JSON.stringify(doc('public/app.css')),
    __TXC_IN_TEM: JSON.stringify(doc('public/in-tem.js')), __TXC_IN_BIEU_MAU: JSON.stringify(doc('public/in-bieu-mau.js')),
  },
});

// Thư viện Excel mang sẵn bảng định dạng ngày của vài nước, trong đó có chữ Hán (không bao giờ hiện ra màn hình).
// Dự án không để chữ Hán trong tệp nào, nên đổi các chữ đó sang dạng mã \\uXXXX: chương trình chạy y như cũ.
for (const t of ['may-chu.js', 'giao-dien.js']) {
  const f = path.join(ra, t), goc0 = fs.readFileSync(f, 'utf8');
  const moi0 = goc0.replace(/[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
  if (moi0 !== goc0) fs.writeFileSync(f, moi0);
}

// ---------- kiểu chữ, phông chữ, bộ máy cơ sở dữ liệu ----------
const phong = doc('public/fonts.css').replace(/url\(\/static\/fonts\//g, 'url(fonts/');
fs.writeFileSync(path.join(ra, 'app.css'), `${phong}\n${doi(doc('public/app.css'), '@import url(/static/fonts.css);', '', 'public/app.css')}`);
fs.copyFileSync(gd('thu.css'), path.join(ra, 'thu.css'));
for (const m of phong.matchAll(/url\(fonts\/([^)]+)\)/g)) fs.copyFileSync(path.join(goc, 'node_modules/@fontsource/be-vietnam-pro/files', m[1]), path.join(ra, 'fonts', m[1]));
fs.copyFileSync(path.join(goc, 'node_modules/sql.js/dist/sql-asm.js'), path.join(ra, 'sql-asm.js'));

// ---------- trang ----------
let html = doc('public/app.html');
html = doi(html, '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">', '<meta name="viewport" content="width=device-width, initial-scale=1">', 'app.html');
html = doi(html, '<title>Truy xuất cua</title>', `<title>Truy xuất cua - bản chạy thử</title>
<meta name="claude:search" content="Bản chạy thử của ứng dụng truy xuất nguồn gốc cua sống theo lô và theo thùng. Người dùng chọn một vai (công ty, hộ nuôi, lái, vựa, đóng gói, vận chuyển, xuất khẩu, nhập khẩu), ghi nhận phần việc của từng khâu, quét hoặc gõ mã tem QR để xem hành trình, in tem và biểu mẫu, theo dõi sản lượng và tiền hàng. Giao diện tiếng Việt, chữ to, nút lớn, dùng được trên điện thoại. Còn gọi là app truy xuất nguồn gốc thủy sản, sổ theo dõi lô hàng.">`, 'app.html');
html = doi(html, '<link rel="manifest" href="/manifest.webmanifest">\n', '', 'app.html');
html = doi(html, '<link rel="icon" href="/static/icons/icon.svg" type="image/svg+xml">\n', '', 'app.html');
html = doi(html, '<link rel="apple-touch-icon" href="/static/icons/icon-192.png">\n', '', 'app.html');
html = doi(html, '<link rel="stylesheet" href="/static/app.css">', '<link rel="stylesheet" href="app.css">\n<link rel="stylesheet" href="thu.css">', 'app.html');
html = doi(html, '<script type="module" src="/static/app.js"></script>\n', '', 'app.html');
html = doi(html, '<body>', '<body>\n<div class="thu-bar" id="thuBar"></div>', 'app.html');
html = doi(html, '<p>Đang mở…</p>', '<p>Đang mở dữ liệu…</p>', 'app.html');
html = doi(html, '</body>', '<script src="sql-asm.js"></script>\n<script src="may-chu.js"></script>\n<script src="giao-dien.js"></script>\n</body>', 'app.html');
fs.writeFileSync(path.join(ra, 'index.html'), html);

// ---------- hai bản lưu dữ liệu trong máy người dùng: link dùng thử và app Android ----------
// Cùng một bộ mã, chỉ khác dấu data-kieu ở thẻ <html> (xem giao-dien/gia-lap.js) và phần đầu trang.
for (const [kieu, ten] of [['link', 'Truy xuất cua - dùng thử'], ['android', 'Truy xuất cua']]) {
  const noi = path.join(day, `trang-${kieu}`);
  fs.rmSync(noi, { recursive: true, force: true });
  fs.cpSync(ra, noi, { recursive: true });
  let h = doi(html, '<html lang="vi">', `<html lang="vi" data-kieu="${kieu}">`, 'app.html');
  h = doi(h, '<title>Truy xuất cua - bản chạy thử</title>', `<title>${ten}</title>`, 'app.html');
  if (kieu === 'link') h = doi(h, 'để xem hành trình, in tem và biểu mẫu, theo dõi sản lượng và tiền hàng.', 'để xem hành trình, xem mẫu tem và biểu mẫu, theo dõi sản lượng và tiền hàng. Dữ liệu nằm trong máy của người mở, không gửi đi đâu.', 'app.html');
  if (kieu === 'android') h = h.replace(/<meta name="claude:search"[^>]*>\n/, '');
  fs.writeFileSync(path.join(noi, 'index.html'), h);
}

const kb = (t) => `${Math.round(fs.statSync(path.join(ra, t)).size / 1024)} KB`;
console.log(`Đã đóng gói vào ${path.relative(goc, ra)}: index.html, may-chu.js ${kb('may-chu.js')}, giao-dien.js ${kb('giao-dien.js')}, sql-asm.js ${kb('sql-asm.js')}`);
