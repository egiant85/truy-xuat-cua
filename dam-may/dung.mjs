// Gói app thành một tệp máy chủ đám mây: dam-may/ra/may-chu.js. Chạy: npm run may:dung
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const day = path.dirname(fileURLToPath(import.meta.url));
const goc = path.resolve(day, '..');
const ra = path.join(day, 'ra');

// ---------- tệp tĩnh: cùng địa chỉ và thời gian giữ như server.js ----------
const KIEU = { '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const MOT_GIO = 'public, max-age=3600', BAY_NGAY = 'public, max-age=604800', HOI_LAI = 'no-cache';
const tep = {};
function them(duong, tu, giu) {
  const b = fs.readFileSync(path.join(goc, tu)), duoi = path.extname(tu);
  if (!KIEU[duoi]) throw new Error(`Chưa khai kiểu tệp ${tu}`);
  const chu = /text|json|svg/.test(KIEU[duoi]);
  tep[duong] = { kieu: KIEU[duoi], giu, dau: `"${crypto.createHash('sha256').update(b).digest('hex').slice(0, 16)}"`, ...(chu ? { chu: b.toString('utf8') } : { b64: b.toString('base64') }) };
}
(function duyet(d) {
  for (const f of fs.readdirSync(path.join(goc, 'public', d), { withFileTypes: true })) {
    const p = d ? `${d}/${f.name}` : f.name;
    if (f.isDirectory()) duyet(p); else them(`/static/${p}`, `public/${p}`, MOT_GIO);
  }
})('');
them('/static/vendor/jsQR.js', 'node_modules/jsqr/dist/jsQR.js', BAY_NGAY);
them('/static/vendor/exifr.js', 'node_modules/exifr/dist/lite.umd.js', BAY_NGAY);
for (const m of fs.readFileSync(path.join(goc, 'public/fonts.css'), 'utf8').matchAll(/url\(\/static\/fonts\/([^)]+)\)/g)) them(`/static/fonts/${m[1]}`, `node_modules/@fontsource/be-vietnam-pro/files/${m[1]}`, BAY_NGAY);
them('/sw.js', 'public/sw.js', HOI_LAI);
them('/manifest.webmanifest', 'public/manifest.webmanifest', MOT_GIO);
them('/app', 'public/app.html', HOI_LAI);

// ---------- máy chủ ----------
const thay = {
  'node:sqlite': path.join(day, 'lop/sqlite.js'), 'node:fs': path.join(day, 'lop/fs.js'),
  express: path.join(goc, 'ban-thu-claude/may-chu/express.js'),
};
fs.rmSync(ra, { recursive: true, force: true });
await build({
  entryPoints: [path.join(day, 'may-chu.js')], outfile: path.join(ra, 'may-chu.js'),
  bundle: true, format: 'esm', platform: 'browser', conditions: ['workerd', 'worker', 'browser'], target: 'es2022', charset: 'utf8', legalComments: 'none', logLevel: 'warning', minify: true, keepNames: true,
  external: ['cloudflare:*', 'node:crypto', 'node:path', 'node:url', 'node:buffer'],
  plugins: [{
    name: 'thay-thu-vien',
    setup(b) {
      b.onResolve({ filter: /^(node:sqlite|node:fs|express)$/ }, (a) => ({ path: thay[a.path] }));
      b.onResolve({ filter: /^tep-tinh$/ }, () => ({ path: 'tep-tinh', namespace: 'tep' }));
      b.onLoad({ filter: /.*/, namespace: 'tep' }, () => ({ contents: `export default ${JSON.stringify(tep)}`, loader: 'js' }));
    },
  }],
  define: { 'import.meta.url': '"file:///txc/src/config.js"', global: 'globalThis' },
});
const f = path.join(ra, 'may-chu.js'), b = fs.readFileSync(f);
console.log(`Đã gói ${path.relative(goc, f)}: ${Math.round(b.length / 1024)} KB, nén còn ${Math.round(gzipSync(b).length / 1024)} KB, ${Object.keys(tep).length} tệp tĩnh`);
