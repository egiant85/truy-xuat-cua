// Chạy bộ kiểm thử của app thật (test/*.test.js) trên "máy chủ chạy trong trang".
// Chạy: npm run thu:kiem
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { build } from 'esbuild';

const day = path.dirname(fileURLToPath(import.meta.url));
const goc = path.resolve(day, '../..');
const mc = (t) => path.join(day, '..', 'may-chu', t);
const tam = fs.mkdtempSync(path.join(os.tmpdir(), 'txc-thu-kiem-'));
const goi = path.join(tam, 'may-chu-kiem.mjs');
const thay = {
  'node:sqlite': mc('sqlite.js'), 'node:fs': mc('fs.js'), 'node:path': mc('path.js'), 'node:url': mc('url.js'), 'node:crypto': mc('crypto.js'),
  express: mc('express.js'), '@anthropic-ai/sdk': mc('khong.js'), '@anthropic-ai/sdk/helpers/beta/json-schema': mc('khong.js'),
};
await build({
  entryPoints: [path.join(day, 'vao.js')], outfile: goi,
  // Đóng gói như cho trình duyệt (để các thư viện chọn bản trình duyệt, giống trang thật); chỉ node:http là của Node.
  bundle: true, format: 'esm', platform: 'browser', target: 'es2022', charset: 'utf8', legalComments: 'none', logLevel: 'warning',
  external: ['node:http'],
  plugins: [{ name: 'thay-thu-vien', setup(b) { b.onResolve({ filter: /^(node:|express$|@anthropic-ai\/sdk)/ }, (a) => (thay[a.path] ? { path: thay[a.path] } : null)); } }],
  inject: [path.join(day, 'moi-truong.js')],
  define: { 'import.meta.url': '"file:///txc/src/config.js"', global: 'globalThis' },
});
const tep = [];
for (const t of fs.readdirSync(path.join(goc, 'test')).filter((x) => x.endsWith('.test.js'))) {
  let s = fs.readFileSync(path.join(goc, 'test', t), 'utf8');
  if (!s.includes("import('../server.js')")) throw new Error(`${t}: không thấy chỗ nhập máy chủ`);
  s = s.replaceAll("import('../server.js')", `import(${JSON.stringify(pathToFileURL(goi).href)})`)
    .replaceAll("import('../src/", `import('${pathToFileURL(path.join(goc, 'src')).href}/`)
    .replaceAll("import('exceljs')", `import(${JSON.stringify(pathToFileURL(path.join(goc, 'node_modules/exceljs/excel.js')).href)})`);
  const ra = path.join(tam, t.replace('.test.js', '.test.mjs'));
  fs.writeFileSync(ra, s);
  tep.push(ra);
}
const kq = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', '--test', ...tep], { stdio: 'inherit', cwd: goc });
fs.rmSync(tam, { recursive: true, force: true });
process.exit(kq.status ?? 1);
