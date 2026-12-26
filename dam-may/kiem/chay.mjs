// Chạy bộ kiểm thử của app (test/*.test.js) trên máy chủ đám mây chạy tại chỗ. Chạy: npm run may:kiem
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const day = path.dirname(fileURLToPath(import.meta.url));
const goc = path.resolve(day, '../..');
await import('../dung.mjs');
const tam = path.join(day, 'ket-qua/bo-kiem');
fs.rmSync(tam, { recursive: true, force: true });
fs.mkdirSync(tam, { recursive: true });
const tep = [];
for (const t of fs.readdirSync(path.join(goc, 'test')).filter((x) => x.endsWith('.test.js'))) {
  let s = fs.readFileSync(path.join(goc, 'test', t), 'utf8');
  if (!s.includes("import('../server.js')")) throw new Error(`${t}: không thấy chỗ nhập máy chủ`);
  s = s.replaceAll("import('../server.js')", `import(${JSON.stringify(pathToFileURL(path.join(day, 'vao.mjs')).href)})`)
    .replaceAll("import('../src/", `import('${pathToFileURL(path.join(goc, 'src')).href}/`);
  const ra = path.join(tam, t.replace('.test.js', '.test.mjs'));
  fs.writeFileSync(ra, s);
  tep.push(ra);
}
const kq = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', '--test', ...tep], { stdio: 'inherit', cwd: goc });
fs.rmSync(tam, { recursive: true, force: true });
process.exit(kq.status ?? 1);
