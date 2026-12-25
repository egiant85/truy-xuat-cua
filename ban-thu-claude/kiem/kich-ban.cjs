// Kịch bản thử bản chạy thử trong Claude, thao tác như người dùng thật trên nhiều máy dùng chung một kho dữ liệu.
// Toàn bộ dữ liệu là giả định. Môi trường của Claude (kho dữ liệu, kho tệp, tải tệp) được giả lập bằng kiem/claude-gia.js.
//
// Cách chạy (cần Playwright và trình duyệt Chromium, không nằm trong package.json):
//   npm run thu:dung && node ban-thu-claude/kiem/kich-ban.cjs
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const TRANG = path.join(__dirname, '..', 'trang');
const OUT = process.env.OUT || path.join(__dirname, 'ket-qua');
fs.mkdirSync(OUT, { recursive: true });

// ---------- kho giả lập ở phía Node ----------
const kho = new Map();      // đường dẫn tài liệu → chuỗi JSON
const khoa = new Map();     // đường dẫn → { holder, het }
const tep = new Map();      // mã tệp → { loai, b }
const tai = [];             // tệp các máy đã tải về: { may, ten, b }
const cacTrang = new Set();
const banIn = [];           // bản in các máy in thẳng trong app máy tính: { may, pdf }
const bieuTuong = new Map(); // tên máy → biểu tượng app đã đặt (ảnh PNG dạng data:)
const daCai = [], daMoApp = [];
let soTep = 0;
async function kg(may, viec, a, b) {
  if (viec === 'get') return kho.has(a) ? kho.get(a) : null;
  if (viec === 'set' || viec === 'del') {
    if (viec === 'set') kho.set(a, b); else kho.delete(a);
    for (const p of cacTrang) p.evaluate((d) => window.__kgBao && !window.__diec && window.__kgBao(d), a).catch(() => {});
    return null;
  }
  if (viec === 'khoa') {
    const o = JSON.parse(b), cu = khoa.get(a), nay = Date.now();
    if (cu && cu.het > nay && cu.holder !== o.holder) return { acquired: false, expiresAt: new Date(cu.het).toISOString() };
    const het = nay + Math.min(Math.max(o.ttlMs || 30000, 1000), 600000);
    khoa.set(a, { holder: o.holder, het });
    return { acquired: true, holder: o.holder, expiresAt: new Date(het).toISOString() };
  }
  if (viec === 'tep') { const id = `tep-${++soTep}`; tep.set(id, { loai: a, b: Buffer.from(b, 'base64') }); return id; }
  if (viec === 'xoa-tep') { tep.delete(a); return null; }
  if (viec === 'tai') { tai.push({ may, ten: a, b: Buffer.from(b, 'base64') }); return null; }
  // Hộp in của máy trong app cài trên máy tính: ở đây cho trình duyệt in ra PDF để xem bản in có đúng khổ, đúng số trang.
  if (viec === 'in') { const p = [...cacTrang].find((x) => x.ten === may); banIn.push({ may, pdf: await p.pdf({ preferCSSPageSize: true, printBackground: true }) }); return true; }
  if (viec === 'bieu-tuong') { bieuTuong.set(may, a); return null; }
  if (viec === 'cai') { daCai.push(may); return null; }
  if (viec === 'mo-app') { daMoApp.push(may); return null; }
  throw new Error(`việc lạ: ${viec}`);
}

// ---------- máy chủ tệp tĩnh cho thư mục "trang" và kho tệp giả lập ----------
const LOAI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };
const mayChu = http.createServer((rq, rs) => {
  const u = decodeURIComponent(rq.url.split('?')[0]);
  if (u.startsWith('/_blob/')) {
    const t = tep.get(u.slice(7));
    if (!t) { rs.writeHead(404); rs.end(); return; }
    rs.writeHead(200, { 'content-type': t.loai }); rs.end(t.b); return;
  }
  const p = path.join(TRANG, u.replace(/^\/+/, '') || 'index.html');
  if (!p.startsWith(TRANG) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rs.writeHead(404); rs.end('không có'); return; }
  rs.writeHead(200, { 'content-type': LOAI[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(rs);
});

// ---------- khung kịch bản ----------
const kq = [], loiTrang = [];
let phan = '';
const sec = (n) => { phan = n; console.log(`\n=== ${n}`); };
const step = async (ten, fn) => {
  try { const g = await fn(); kq.push({ phan, ten, ok: true, ghi: g || '' }); console.log(`  OK   ${ten}${g ? `  → ${g}` : ''}`); }
  catch (e) {
    kq.push({ phan, ten, ok: false, ghi: String(e.message).split('\n')[0] }); console.log(`  FAIL ${ten}  — ${String(e.message).split('\n').slice(0, 4).join(' | ')}`);
    // Dọn khung xem và hộp thoại còn mở để bước hỏng không kéo theo các bước sau.
    for (const p of cacTrang) await p.evaluate(() => { document.querySelector('.thu-xem [data-x="dong"]')?.click(); document.querySelectorAll('dialog[open]').forEach((d) => d.close('')); }).catch(() => {});
  }
};
const must = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => { if (a !== b) throw new Error(`${m}: được ${JSON.stringify(a)}, cần ${JSON.stringify(b)}`); };
const has = (t, re, m) => { if (!re.test(t)) throw new Error(`${m || 'thiếu'} ${re} trong: ${String(t).replace(/\s+/g, ' ').slice(0, 300)}`); };
const flat = (t) => String(t || '').replace(/\s+/g, ' ').trim();

let B, GOC;
async function may(ten, { rong = 390, cao = 844, coClaude = true, co = {} } = {}) {
  const c = await B.newContext({ viewport: { width: rong, height: cao }, deviceScaleFactor: 1, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' });
  c.setDefaultTimeout(12000);
  if (coClaude) {
    await c.exposeBinding('__kg', (nguon, viec, a, b) => kg(ten, viec, a, b));
    await c.addInitScript((cacCo) => Object.assign(window, cacCo), co);
    await c.addInitScript({ path: path.join(__dirname, 'claude-gia.js') });
  }
  const p = await c.newPage();
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) loiTrang.push(`${ten}: ${m.text().slice(0, 300)}`); });
  p.on('pageerror', (e) => loiTrang.push(`${ten} lỗi trang: ${String(e.stack || e).slice(0, 500)}`));
  p.on('dialog', (d) => { loiTrang.push(`${ten}: trang gọi hộp thoại của trình duyệt (${d.type()}) - khung trang Claude sẽ chặn`); d.dismiss().catch(() => {}); });
  cacTrang.add(p);
  p.ten = ten;
  await p.goto(GOC);
  await p.waitForFunction(() => window.__txcMayChu && window.__txcMayChu.tinhTrang().che !== 'dang-mo', null, { timeout: 20000 });
  return p;
}
const thanh = async (p) => flat(await p.innerText('#thuBar'));
const hopVai = (p) => p.locator('dialog:has-text("Chọn vai để thử")');
async function moVai(p) {
  if (!(await hopVai(p).count())) await p.click('#thuVai');
  await hopVai(p).waitFor();
}
// Chọn một vai theo tên hiện trên nút (ví dụ "Công ty", "Lái thử", "Người mua").
async function vaoVai(p, ten) {
  await moVai(p);
  await hopVai(p).locator('.thu-vai', { has: p.locator('b', { hasText: new RegExp(`^${ten}$`) }) }).first().click();
  await hopVai(p).waitFor({ state: 'detached' });
  await p.waitForTimeout(250);
}
async function toastOf(p, lam) {
  await p.evaluate(() => { const t = document.querySelector('#toast'); t.style.display = 'none'; t.textContent = ''; });
  await lam();
  await p.waitForFunction(() => { const t = document.querySelector('#toast'); return t.style.display === 'block' && t.textContent; }, null, { timeout: 12000 });
  const t = flat(await p.textContent('#toast'));
  await p.evaluate(() => { document.querySelector('#toast').style.display = 'none'; });
  return t;
}
const daLuu = (p) => p.waitForFunction(() => window.__txcMayChu.tinhTrang().luu === 'da-luu', null, { timeout: 15000 });
async function tab(p, k) {
  await p.click(`#tabs a[href="/app/${k}"]`);
  await p.waitForFunction((x) => document.querySelector(`#tabs a[href="/app/${x}"]`)?.classList.contains('on') && !/Đang mở|Đang tải/.test(document.querySelector('#main').innerText.slice(0, 40)), k);
  await p.waitForTimeout(350);
}
const taiCuoi = (m) => [...tai].reverse().find((t) => t.may === m);
// Đọc số trang và khổ giấy (điểm in, 72 điểm = 1 inch) của một tệp PDF trình duyệt in ra.
function docPdf(buf) {
  const s = buf.toString('latin1');
  const trang = (s.match(/\/Type\s*\/Page(?![a-zA-Z])/g) || []).length;
  const kho = [...s.matchAll(/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/g)].map((m) => [Number(m[3]) - Number(m[1]), Number(m[4]) - Number(m[2])]);
  return { trang, kho };
}
const MM = 72 / 25.4;
const gan = (a, b) => Math.abs(a - b) <= 1.5;
async function inNgay(p) {
  const n0 = banIn.length;
  await p.click('.thu-xem [data-x="in"]');
  for (let i = 0; i < 60 && banIn.length === n0; i++) await p.waitForTimeout(150);
  must(banIn.length === n0 + 1, 'bấm In ngay mà không có bản in nào');
  return docPdf(banIn[banIn.length - 1].pdf);
}
async function dienO(p, gt, goc = '#fields') {
  for (const [k, v] of Object.entries(gt)) {
    const dong = p.locator(`${goc} details.more:not([open])`).filter({ has: p.locator(`[data-k="${k}"]`) });
    if (await dong.count()) await dong.locator('summary').click();
    const chips = p.locator(`${goc} [data-k="${k}"] .chips`);
    if (await chips.count()) await p.locator(`${goc} [data-k="${k}"] .chips label`, { hasText: v }).first().click();
    else await p.fill(`${goc} [name="${k}"]`, v);
  }
}
// Gọi thẳng máy chủ trong trang (đọc số liệu để đối chiếu), dùng phiên của máy đó.
const goi = (p, url) => p.evaluate(async (u) => { const r = await window.__txcKiem.fetch(u); return r.json(); }, url);

(async () => {
  await new Promise((ok) => mayChu.listen(0, '127.0.0.1', ok));
  GOC = `http://127.0.0.1:${mayChu.address().port}/index.html`;
  B = await chromium.launch();

  // ================================================================== 1
  sec('1. Mở lần đầu, kho còn trống');
  const a = await may('A');
  let maLoMoi = '', idLoMoi = '';
  // Ảnh thử: chụp một trang trắng có chữ bằng chính trình duyệt.
  const ANH = path.join(OUT, 'anh-thu.jpg');
  { const c0 = await B.newContext({ viewport: { width: 640, height: 480 } }); const p0 = await c0.newPage(); await p0.setContent('<body style="font:40px sans-serif;padding:40px">PHIẾU CÂN THỬ<br>12,5 kg</body>'); await p0.screenshot({ path: ANH, type: 'jpeg', quality: 70 }); await c0.close(); }
  await step('Mở trang: thanh "Bản chạy thử" báo dữ liệu lưu trên đám mây Claude, bảng chọn vai tự hiện', async () => {
    has(await thanh(a), /BẢN CHẠY THỬ/); has(await thanh(a), /đám mây Claude/);
    await hopVai(a).waitFor();
    has(flat(await hopVai(a).innerText()), /App đang trống/);
    eq(kho.has('kho/dau'), false, 'mới mở mà đã ghi lên kho');
    await a.screenshot({ path: path.join(OUT, '01-chon-vai.png') });
  });
  await step('Trang chào không mời đăng nhập bằng mật khẩu, có nút Chọn vai', async () => {
    eq(await a.locator('#login').isVisible(), false, 'ô đăng nhập mật khẩu còn hiện');
    must(await a.locator('[data-thu-vai]').count() === 1, 'thiếu nút Chọn vai trên trang chào');
  });
  await step('Bấm Nạp dữ liệu mẫu: mỗi khâu có một người, dữ liệu lên kho', async () => {
    await hopVai(a).locator('[data-viec="mau"]').click();
    await a.waitForFunction(() => document.querySelectorAll('dialog .thu-vai').length > 10, null, { timeout: 30000 });
    const n = await hopVai(a).locator('.thu-vai').count();
    must(n >= 14, `chỉ có ${n} vai`);
    must(kho.has('kho/dau'), 'chưa có tài liệu kho/dau');
    const dau = JSON.parse(kho.get('kho/dau'));
    must([...kho.keys()].filter((k) => k.startsWith(`kho/m-${dau.gen}-`)).length === dau.n, 'số khúc không khớp');
    return `${n} vai, bản chụp ${dau.bytes} byte thành ${dau.n} khúc`;
  });

  // ================================================================== 2
  sec('2. Vai Công ty: mọi mục mở được');
  await step('Chọn vai Công ty: vào Tổng quan, đủ 9 mục', async () => {
    await vaoVai(a, 'Công ty');
    await a.waitForSelector('#tabs a.on');
    eq(await a.locator('#tabs a').count(), 9, 'số mục');
    has(await thanh(a), /Đổi vai/);
    has(flat(await a.innerText('#who')), /Công ty/);
  });
  for (const [k, ten] of [['tong-quan', 'Tổng quan'], ['kiem-soat', 'Kiểm soát'], ['lo', 'Lô hàng'], ['phieu', 'Phiếu ngày'], ['tien', 'Tiền hàng'], ['tem', 'Tem QR'], ['nguoi', 'Người dùng và điểm'], ['xuat', 'Xuất dữ liệu'], ['cai-dat', 'Cài đặt']]) {
    await step(`Mục ${ten} mở được, không báo lỗi`, async () => {
      await tab(a, k);
      const t = flat(await a.innerText('#main'));
      must(!/Chưa mở được|Không có trang này/.test(t), `màn hình báo: ${t.slice(0, 120)}`);
      must(t.length > 60, `màn hình gần như trống: ${t}`);
      return t.slice(0, 70);
    });
  }
  let maThung = '';
  await step('Lô hàng: mở một thùng, thấy hành trình', async () => {
    const lots = (await goi(a, '/api/lots?status=&limit=100')).lots;
    const thung = lots.find((l) => l.kind === 'thung');
    must(thung, 'dữ liệu mẫu không có thùng');
    maThung = thung.code;
    await a.evaluate((id) => window.__txcKiem.mo(`/app/lo/${id}`), thung.id);
    await a.waitForFunction((c) => document.querySelector('#main').innerText.includes(c), maThung);
    await a.screenshot({ path: path.join(OUT, '02-lo-hang.png'), fullPage: true });
    return maThung;
  });
  await step('Bấm "xem trang công khai": hiện ngay trong trang, không có họ tên, số điện thoại, giá', async () => {
    await a.locator(`#main a[href^="/xem/"]`).first().click();
    await a.waitForSelector('.thu-xem');
    const t = flat(await a.locator('.thu-xem-than').evaluate((el) => el.shadowRoot.textContent));
    has(t, new RegExp(maThung.replace(/[-]/g, '\\-')));
    must(!/đ\/kg|Thành tiền|0000 000 000x/.test(t), 'trang công khai lộ giá');
    await a.screenshot({ path: path.join(OUT, '03-trang-cong-khai.png') });
    await a.click('.thu-xem [data-x="dong"]');
    eq(await a.locator('.thu-xem').count(), 0, 'chưa đóng khung xem');
  });
  await step('In tem: mở trang tem trong trang, bấm Tải tệp để in, tệp tự chạy được', async () => {
    await a.locator('#main a[href^="/in/tem"]').first().click();
    await a.waitForSelector('.thu-xem [data-x="tai"]');
    const n0 = tai.length;
    await a.click('.thu-xem [data-x="tai"]');
    await a.waitForFunction(() => /Đã tải tệp/.test(document.querySelector('#toast').textContent));
    eq(tai.length, n0 + 1, 'số tệp tải về');
    const t = taiCuoi('A');
    has(t.ten, /^tem-\d+\.html$/);
    const html = t.b.toString('utf8');
    must(!/(src|href)="\/(static|api|in|xem|app)/.test(html), 'tệp in còn trỏ về máy chủ');
    has(html, /id="temData"/); has(html, /window\.print|\.print\(\)/);
    fs.writeFileSync(path.join(OUT, 'tem.html'), html);
    await a.screenshot({ path: path.join(OUT, '04-trang-tem.png') });
    await a.click('.thu-xem [data-x="dong"]');
    return `${t.ten}, ${Math.round(t.b.length / 1024)} KB`;
  });
  await step('Tệp tem tải về mở bằng trình duyệt thường: vẽ đủ tem, nút In gọi hộp in', async () => {
    const c = await B.newContext({ viewport: { width: 900, height: 900 } });
    await c.addInitScript(() => { window.__in = 0; window.print = () => { window.__in++; }; });
    const p = await c.newPage();
    const loi = [];
    p.on('pageerror', (e) => loi.push(String(e)));
    await p.goto(`file://${path.join(OUT, 'tem.html')}`);
    const n = await p.locator('.tem, .label, svg').count();
    must(n > 0, 'tệp tem không có tem nào');
    await p.click('#inNgay');
    eq(await p.evaluate(() => window.__in), 1, 'số lần gọi hộp in');
    eq(loi.length, 0, `lỗi trong tệp: ${loi.join('; ')}`);
    await p.screenshot({ path: path.join(OUT, '05-tep-tem-mo-rieng.png') });
    await c.close();
  });
  await step('Biểu mẫu in: phiếu theo lô mở được, chuyển sang bảng kê ngay trong khung, tải tệp', async () => {
    await a.locator('#main a[href^="/in/phieu-lo"], #main a[href^="/in/giao-nhan"], #main a[href^="/in/bang-ke"]').first().click();
    await a.waitForSelector('.thu-xem [data-x="tai"]');
    const t1 = await a.innerText('.thu-xem-thanh b');
    const link = a.locator('.thu-xem-than').locator('a[href^="/in/"]:not(.on)').first();
    await link.click();
    await a.waitForFunction((x) => document.querySelector('.thu-xem-thanh b').textContent !== x, t1);
    const t2 = await a.innerText('.thu-xem-thanh b');
    await a.click('.thu-xem [data-x="tai"]');
    await a.waitForFunction(() => /Đã tải tệp/.test(document.querySelector('#toast').textContent));
    const t = taiCuoi('A');
    has(t.ten, /^bieu-mau-\d+\.html$/);
    must(!/(src|href)="\/(static|api|in|xem|app)/.test(t.b.toString('utf8')), 'tệp biểu mẫu còn trỏ về máy chủ');
    await a.screenshot({ path: path.join(OUT, '06-bieu-mau.png') });
    await a.click('.thu-xem [data-x="dong"]');
    return `${t1} → ${t2}`;
  });
  await step('Xuất dữ liệu: tải được tệp Excel và tệp JSON của lô', async () => {
    await tab(a, 'xuat');
    const n0 = tai.length;
    await a.locator('#main button:has-text("Excel"), #main a:has-text("Excel")').first().click();
    for (let i = 0; i < 40 && tai.length === n0; i++) await a.waitForTimeout(150);
    must(tai.length > n0, 'không có tệp nào tải về');
    const t = taiCuoi('A');
    has(t.ten, /\.xlsx$/);
    eq(t.b.subarray(0, 2).toString(), 'PK', 'đầu tệp Excel');
    return `${t.ten}, ${Math.round(t.b.length / 1024)} KB`;
  });
  await step('Tiền hàng: tải được sổ tiền Excel', async () => {
    await tab(a, 'tien');
    const n0 = tai.length;
    await a.locator('#main a[href^="/api/money.xlsx"], #main button:has-text("Excel")').first().click();
    for (let i = 0; i < 40 && tai.length === n0; i++) await a.waitForTimeout(150);
    must(tai.length > n0, 'không có tệp nào tải về');
    has(taiCuoi('A').ten, /\.xlsx$/);
    return taiCuoi('A').ten;
  });
  await step('Tải bản sao dữ liệu: tệp zip có tệp cơ sở dữ liệu', async () => {
    await moVai(a);
    await hopVai(a).locator('summary', { hasText: 'Dữ liệu của bản thử' }).click();
    const n0 = tai.length;
    await hopVai(a).locator('[data-viec="sao"]').click();
    for (let i = 0; i < 40 && tai.length === n0; i++) await a.waitForTimeout(150);
    const t = taiCuoi('A');
    has(t.ten, /^truy-xuat-cua-\d{4}-\d{2}-\d{2}\.zip$/);
    eq(t.b.subarray(0, 2).toString(), 'PK', 'đầu tệp zip');
    must(t.b.includes(Buffer.from('truy-xuat.db')), 'trong zip không có tệp cơ sở dữ liệu');
    return `${t.ten}, ${Math.round(t.b.length / 1024)} KB`;
  });

  // ================================================================== 3
  sec('3. Người ở khâu ghi nhận trên điện thoại');
  await step('Đổi sang vai Lái thử: trang chính của lái', async () => {
    await vaoVai(a, 'Lái thử');
    await a.waitForSelector('.home');
    has(flat(await a.innerText('.home')), /Mua tại ao/);
    has(flat(await a.innerText('#who')), /Lái thử/);
    eq(await a.locator('#tabs').isVisible(), false, 'lái mà thấy mục quản lý');
  });
  await step('Lái cân mua 12,5 kg của hộ H01: lưu được, thanh báo đã lưu trên đám mây', async () => {
    await a.click('a.tile:has-text("Mua tại ao")');
    await a.waitForSelector('#fields [name=kg]');
    await dienO(a, { tuHo: 'h01', kg: '12,5' });
    await dienO(a, { traNgay: 'Trả đủ' }, '#money').catch(() => dienO(a, { traNgay: 'Trả đủ' }));
    // Chụp ảnh phiếu cân kèm lần ghi: ảnh phải lên kho tệp của trang.
    await a.locator('#main input[type=file]').first().setInputFiles(ANH);
    await a.waitForFunction(() => /Đã gửi ảnh/.test(document.querySelector('[data-p="msg"]')?.textContent || ''), null, { timeout: 15000 });
    eq(tep.size, 1, 'số ảnh trên kho tệp');
    const gen0 = JSON.parse(kho.get('kho/dau')).gen;
    await a.click('#save');
    await a.waitForSelector('.card.ok', { timeout: 15000 });
    maLoMoi = flat(await a.innerText('.card.white .big'));
    await daLuu(a);
    has(await thanh(a), /Đã lưu trên đám mây Claude lúc \d\d:\d\d/);
    must(JSON.parse(kho.get('kho/dau')).gen !== gen0, 'kho không có bản mới');
    await a.screenshot({ path: path.join(OUT, '07-lai-mua.png'), fullPage: true });
    return `${maLoMoi}; ${flat(await a.innerText('.card.ok')).slice(0, 110)}`;
  });
  await step('Nút Lùi của thanh thử quay lại màn hình trước', async () => {
    await a.evaluate((c) => window.__txcKiem.mo(`/app/ghi/${c}`), maLoMoi);
    await a.waitForSelector('#types button');
    await a.click('#thuLui');
    await a.waitForFunction(() => !window.__txcKiem.duong().startsWith('/app/ghi/'));
    return await a.evaluate(() => window.__txcKiem.duong());
  });
  await step('Vai Người mua: bấm Quét mã, gõ mã bằng hộp trong trang, thấy hành trình', async () => {
    await vaoVai(a, 'Người mua');
    await a.waitForSelector('#pubScan');
    await a.click('#pubScan');
    await a.waitForSelector('.scan [data-a="type"]');
    await a.click('.scan [data-a="type"]');
    const hop = a.locator('dialog:has(input[name=v])');
    await hop.waitFor();
    await hop.locator('input[name=v]').fill(maThung.toLowerCase());
    await hop.locator('button[value=ok]').click();
    await a.waitForSelector('.thu-xem', { timeout: 10000 });
    has(flat(await a.locator('.thu-xem-than').evaluate((el) => el.shadowRoot.textContent)), new RegExp(maThung));
    await a.click('.thu-xem [data-x="dong"]');
  });

  // ================================================================== 4
  sec('4. Máy thứ hai dùng chung dữ liệu');
  const b = await may('B', { rong: 1280, cao: 900 });
  await step('Máy B mở trang: thấy đúng các vai và lô máy A vừa tạo', async () => {
    await hopVai(b).waitFor();
    must(await hopVai(b).locator('.thu-vai').count() >= 14, 'máy B không thấy các vai');
    await vaoVai(b, 'Công ty');
    const lots = (await goi(b, '/api/lots?status=&limit=200')).lots;
    const lo = lots.find((l) => l.code === maLoMoi);
    must(lo, `máy B không thấy lô ${maLoMoi}`);
    idLoMoi = lo.id;
    return `${lots.length} lô`;
  });
  await step('Ảnh máy A chụp hiện được trên máy B (lấy từ kho tệp), bấm vào xem được ảnh to', async () => {
    await b.evaluate((id) => window.__txcKiem.mo(`/app/lo/${id}`), idLoMoi);
    const img = b.locator('#main .thumbs img').first();
    await img.waitFor({ timeout: 10000 });
    await b.waitForFunction(() => { const i = document.querySelector('#main .thumbs img'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 10000 });
    has(await img.getAttribute('src'), /^\/_blob\/tep-\d+$/);
    await b.locator('#main .thumbs a').first().click();
    await b.waitForSelector('.thu-xem-anh img');
    await b.waitForFunction(() => { const i = document.querySelector('.thu-xem-anh img'); return i.complete && i.naturalWidth > 0; });
    await b.screenshot({ path: path.join(OUT, '08-anh-tren-may-b.png') });
    await b.click('.thu-xem [data-x="dong"]');
  });
  await step('Máy A đang xem danh sách: máy B đổi tên công ty, máy A tự cập nhật', async () => {
    await vaoVai(a, 'Công ty');
    await tab(a, 'tong-quan');
    await b.evaluate(async () => {
      const s = await (await window.__txcKiem.fetch('/api/settings')).json();
      const r = await window.__txcKiem.fetch('/api/settings', { method: 'PUT', headers: { 'x-txc': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ ...(s.settings || s), company: 'Công ty mẫu B đổi tên' }) });
      if (!r.ok) throw new Error(`đổi cài đặt: ${r.status} ${await r.text()}`);
    });
    await a.waitForFunction(() => /máy khác/.test(document.querySelector('#thuLuu').textContent), null, { timeout: 10000 });
    const ten = (await goi(a, '/api/me')).settings.company;
    eq(ten, 'Công ty mẫu B đổi tên', 'tên công ty ở máy A');
    return await thanh(a);
  });
  await step('Máy A đang gõ dở một ô: máy B ghi, chữ đang gõ ở máy A không mất', async () => {
    await vaoVai(a, 'Lái thử');
    await a.click('a.tile:has-text("Mua tại ao")');
    await a.waitForSelector('#fields [name=kg]');
    await a.fill('#fields [name=kg]', '7,7');
    await a.focus('#fields [name=kg]');
    const luc0 = await a.evaluate(() => window.__txcMayChu.tinhTrang().luc);
    await b.evaluate(async () => {
      const s = await (await window.__txcKiem.fetch('/api/settings')).json();
      await window.__txcKiem.fetch('/api/settings', { method: 'PUT', headers: { 'x-txc': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ ...(s.settings || s), company: 'Công ty mẫu (dữ liệu thử)' }) });
    });
    await a.waitForFunction((l) => window.__txcMayChu.tinhTrang().luc !== l, luc0, { timeout: 10000 });
    await a.waitForTimeout(400);
    eq(await a.inputValue('#fields [name=kg]'), '7,7', 'ô đang gõ');
  });
  await step('Máy A lưu tiếp sau khi máy B đã ghi: làm trên dữ liệu mới nhất, không mất phần của máy B', async () => {
    await dienO(a, { tuHo: 'h02' });
    await dienO(a, { traNgay: 'Trả đủ' }, '#money').catch(() => dienO(a, { traNgay: 'Trả đủ' }));
    await a.click('#save');
    await a.waitForSelector('.card.ok', { timeout: 15000 });
    await daLuu(a);
    const ma = flat(await a.innerText('.card.white .big'));
    await b.waitForFunction(() => /máy khác/.test(document.querySelector('#thuLuu').textContent), null, { timeout: 10000 });
    const lots = (await goi(b, '/api/lots?status=&limit=200')).lots;
    must(lots.some((l) => l.code === ma), 'máy B không thấy lô mới của máy A');
    eq((await goi(b, '/api/me')).settings.company, 'Công ty mẫu (dữ liệu thử)', 'tên công ty máy B đã đổi bị mất');
    return ma;
  });
  await step('Hai máy bấm lưu cùng lúc: nhờ khóa ghi, cả hai lần ghi đều còn', async () => {
    const ghi = (p, ten) => p.evaluate(async (t) => {
      const s = await (await window.__txcKiem.fetch('/api/settings')).json();
      const r = await window.__txcKiem.fetch('/api/settings', { method: 'PUT', headers: { 'x-txc': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ ...(s.settings || s), address: t }) });
      return r.status;
    }, ten);
    await vaoVai(a, 'Công ty');
    const taoLo = a.evaluate(async () => {
      const r = await window.__txcKiem.fetch('/api/places', { method: 'POST', headers: { 'x-txc': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Điểm thử ghi cùng lúc', role: 'gom', kind: 'diem' }) });
      return r.status;
    });
    const [sa, sb] = await Promise.all([taoLo, ghi(b, 'Địa chỉ B ghi cùng lúc')]);
    must(sa < 300 && sb < 300, `mã trả về: A ${sa}, B ${sb}`);
    await a.waitForTimeout(1500);
    for (const p of [a, b]) {
      eq((await goi(p, '/api/settings')).settings.address, 'Địa chỉ B ghi cùng lúc', `địa chỉ ở máy ${p.ten}`);
      must((await goi(p, '/api/me')).places.some((x) => x.name === 'Điểm thử ghi cùng lúc'), `máy ${p.ten} thiếu điểm máy A vừa tạo`);
    }
  });
  await step('Không dùng được khóa ghi mà hai máy ghi đè nhau: máy bị ghi đè được báo rõ', async () => {
    await a.evaluate(() => { window.__khongKhoa = true; window.__chamDau = 1800; });
    await b.evaluate(() => { window.__khongKhoa = true; });
    const pa = a.evaluate(async () => (await window.__txcKiem.fetch('/api/places', { method: 'POST', headers: { 'x-txc': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Điểm A ghi chậm', role: 'gom', kind: 'diem' }) })).status);
    await a.waitForTimeout(500);
    const sb = await b.evaluate(async () => (await window.__txcKiem.fetch('/api/places', { method: 'POST', headers: { 'x-txc': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Điểm B ghi nhanh', role: 'gom', kind: 'diem' }) })).status);
    const sa = await pa;
    await b.waitForFunction(() => /ghi đè/.test(document.querySelector('#toast').textContent), null, { timeout: 10000 });
    const t = flat(await b.textContent('#toast'));
    await a.evaluate(() => { window.__khongKhoa = false; window.__chamDau = 0; });
    await b.evaluate(() => { window.__khongKhoa = false; });
    const ds = (await goi(b, '/api/me')).places.map((x) => x.name);
    must(ds.includes('Điểm A ghi chậm') && !ds.includes('Điểm B ghi nhanh'), `kho sau cùng: ${ds.join(', ')}`);
    return `A ${sa}, B ${sb}; máy B báo: ${t}`;
  });

  // ================================================================== 5
  sec('5. Mất kết nối, người chỉ xem, tải lại trang');
  await step('Mất kết nối kho khi lưu: báo lỗi rõ, lần ghi không được nhận, không lệch dữ liệu', async () => {
    const n0 = (await goi(a, '/api/me')).places.length;
    await a.evaluate(() => { window.__khoHong = true; });
    const r = await a.evaluate(async () => { const x = await window.__txcKiem.fetch('/api/places', { method: 'POST', headers: { 'x-txc': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Điểm ghi lúc mất mạng', role: 'gom', kind: 'diem' }) }); return { s: x.status, j: await x.json() }; });
    eq(r.s, 503, 'mã trả về');
    has(r.j.error, /Chưa (lưu|nối) được/);
    await a.evaluate(() => { window.__khoHong = false; });
    eq((await goi(a, '/api/me')).places.length, n0, 'số điểm sau lần ghi hỏng');
    const r2 = await a.evaluate(async () => (await window.__txcKiem.fetch('/api/places', { method: 'POST', headers: { 'x-txc': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Điểm ghi lại sau khi có mạng', role: 'gom', kind: 'diem' }) })).status);
    must(r2 < 300, `ghi lại: ${r2}`);
    await daLuu(a);
    eq((await goi(a, '/api/me')).places.length, n0 + 1, 'số điểm sau khi ghi lại');
    return r.j.error;
  });
  await step('Mất kết nối khi đang ở màn hình nhập: người dùng thấy lời báo, chữ đã nhập còn nguyên', async () => {
    await vaoVai(a, 'Lái thử');
    await a.click('a.tile:has-text("Mua tại ao")');
    await a.waitForSelector('#fields [name=kg]');
    await dienO(a, { tuHo: 'h01', kg: '3,3' });
    await dienO(a, { traNgay: 'Trả đủ' }, '#money').catch(() => dienO(a, { traNgay: 'Trả đủ' }));
    await a.evaluate(() => { window.__khoHong = true; });
    const t = await toastOf(a, () => a.click('#save'));
    await a.evaluate(() => { window.__khoHong = false; });
    eq(await a.inputValue('#fields [name=kg]'), '3,3', 'ô kg sau lần lưu hỏng');
    has(await thanh(a), /Chưa (lưu|nối) được/);
    eq(await a.locator('#thuLuu.loi').count(), 1, 'thanh thử không tô đỏ lời báo lỗi');
    await a.click('#save');
    await a.waitForSelector('.card.ok', { timeout: 15000 });
    await daLuu(a);
    return t;
  });
  await step('Tải lại trang ở máy A: vẫn đúng vai, dữ liệu còn', async () => {
    await a.reload();
    await a.waitForFunction(() => window.__txcMayChu && window.__txcMayChu.tinhTrang().che !== 'dang-mo');
    await a.waitForSelector('.home, #fields');
    has(flat(await a.innerText('#who')), /Lái thử/);
    eq(await hopVai(a).count(), 0, 'tải lại mà còn hỏi chọn vai');
    has(await thanh(a), /đám mây Claude/);
  });
  const c = await may('C', { co: { __chiDoc: true } });
  await step('Người chỉ có quyền xem: thanh báo rõ, chỉ vào được vai Người mua, xem được hành trình', async () => {
    await c.waitForFunction(() => /chỉ có quyền xem/.test(document.querySelector('#thuLuu').textContent), null, { timeout: 10000 });
    await moVai(c);
    has(flat(await hopVai(c).innerText()), /chỉ có quyền xem/);
    eq(await hopVai(c).locator('.thu-vai[data-vai="admin"]').isDisabled(), true, 'nút Công ty');
    await vaoVai(c, 'Người mua');
    await c.evaluate((m) => window.__txcKiem.mo(`/xem/${m}`), maThung);
    await c.waitForSelector('.thu-xem');
    has(flat(await c.locator('.thu-xem-than').evaluate((el) => el.shadowRoot.textContent)), new RegExp(maThung));
    const r = await c.evaluate(async () => (await window.__txcKiem.fetch('/thu/vao', { method: 'POST', headers: { 'x-txc': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ id: 'admin' }) })).status);
    eq(r, 403, 'người chỉ xem gọi lệnh ghi');
  });
  const d = await may('D', { coClaude: false });
  await step('Mở ngoài Claude (không có kho của Claude): báo dữ liệu chỉ lưu trong máy, tải lại vẫn còn', async () => {
    has(await thanh(d), /chỉ lưu trong máy này/);
    await hopVai(d).waitFor();
    await hopVai(d).locator('[data-viec="mau"]').click();
    await d.waitForFunction(() => document.querySelectorAll('dialog .thu-vai').length > 10, null, { timeout: 30000 });
    await vaoVai(d, 'Công ty');
    await d.reload();
    await d.waitForFunction(() => window.__txcMayChu && window.__txcMayChu.tinhTrang().che !== 'dang-mo');
    await d.waitForSelector('#tabs a');
    must((await goi(d, '/api/lots?status=&limit=10')).lots.length > 0, 'tải lại thì mất dữ liệu');
  });

  // ================================================================== 6
  sec('6. App cài trên máy tính');
  await step('Nơi không cài được app (điện thoại, trình duyệt): không có nút cài, bảng chọn vai có hướng dẫn cài', async () => {
    eq(await a.locator('#thuCai').isHidden(), true, 'máy A có nút cài app');
    await moVai(a);
    await hopVai(a).locator('summary', { hasText: 'App trên máy tính' }).click();
    has(flat(await hopVai(a).locator('#thuMayTinh').innerText()), /app Claude cho máy tính.*Install as app/);
    eq(await hopVai(a).locator('[data-viec="cai"]').count(), 0, 'có nút cài ở nơi không cài được');
    await hopVai(a).locator('[data-close]').click();
  });
  const e = await may('E', { rong: 1280, cao: 860, co: { __mayTinh: 'available' } });
  await step('Trong app Claude cho máy tính: bấm Cài app máy tính thì Claude cài, sau đó nút đổi thành Mở app máy tính', async () => {
    await e.waitForSelector('#thuCai:not([hidden])', { state: 'attached' });
    eq(flat(await e.textContent('#thuCai')), 'Cài app máy tính', 'chữ trên nút');
    await moVai(e);
    await hopVai(e).locator('summary', { hasText: 'App trên máy tính' }).click();
    has(flat(await hopVai(e).locator('#thuMayTinh').innerText()), /cửa sổ và biểu tượng riêng.*cần có mạng/);
    const t = await toastOf(e, () => hopVai(e).locator('[data-viec="cai"]').click());
    has(t, /Claude đang cài app/);
    eq(daCai.join(','), 'E', 'máy đã gọi lệnh cài');
    await hopVai(e).waitFor({ state: 'detached' });
    eq(flat(await e.textContent('#thuCai')), 'Mở app máy tính', 'chữ trên nút sau khi cài');
    await e.click('#thuCai');
    for (let i = 0; i < 30 && !daMoApp.length; i++) await e.waitForTimeout(100);
    eq(daMoApp.join(','), 'E', 'máy đã gọi lệnh mở app');
    return t;
  });
  const f = await may('F', { rong: 1280, cao: 860, co: { __mayTinh: 'app' } });
  let trangBieuMau = 0;
  await step('Trong cửa sổ app đã cài: app có biểu tượng riêng, không còn nút cài', async () => {
    for (let i = 0; i < 40 && !bieuTuong.has('F'); i++) await f.waitForTimeout(100);
    const u = bieuTuong.get('F') || '';
    has(u.slice(0, 30), /^data:image\/png;base64,/, 'biểu tượng không phải ảnh PNG');
    const png = Buffer.from(u.split(',')[1], 'base64');
    eq(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'đầu tệp PNG');
    eq(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, '256x256', 'cỡ biểu tượng');
    must(png.length < 256 * 1024, `biểu tượng nặng ${png.length} byte, quá 256 KB`);
    fs.writeFileSync(path.join(OUT, 'bieu-tuong-app.png'), png);
    eq(await f.locator('#thuCai').isHidden(), true, 'trong app vẫn còn nút cài');
    await vaoVai(f, 'Công ty');
    await moVai(f);
    await hopVai(f).locator('summary', { hasText: 'App trên máy tính' }).click();
    has(flat(await hopVai(f).locator('#thuMayTinh').innerText()), /đang dùng app cài trên máy tính/);
    await hopVai(f).locator('[data-close]').click();
    return `biểu tượng ${Math.round(png.length / 1024)} KB`;
  });
  await step('Trong app: trang tem có nút In ngay, bản in đúng khổ tem 100×100 mm, mỗi tem một trang, không lẫn màn hình app', async () => {
    await tab(f, 'tem');
    await f.locator('#main a[href^="/in/tem"]').first().click();
    await f.waitForSelector('.thu-xem [data-x="in"]');
    const soTem = await f.locator('.thu-xem-than').evaluate((el) => el.shadowRoot.querySelectorAll('.lb').length);
    must(soTem > 0, 'trang tem không có tem nào');
    await f.emulateMedia({ media: 'print' });
    const an = await f.evaluate(() => ['#thuBar', 'header.top', '#main', '.thu-xem-thanh', '.thu-xem-chu'].filter((q) => { const x = document.querySelector(q); return x && getComputedStyle(x).display !== 'none'; }));
    await f.screenshot({ path: path.join(OUT, '10-ban-in-tem.png') });
    await f.emulateMedia({ media: null });
    eq(an.join(','), '', 'phần còn hiện trên bản in');
    const pdf = await inNgay(f);
    fs.writeFileSync(path.join(OUT, 'tem-in-thang.pdf'), banIn[banIn.length - 1].pdf);
    eq(pdf.trang, soTem, 'số trang của bản in so với số tem');
    must(pdf.kho.length && pdf.kho.every(([w, h]) => gan(w, 100 * MM) && gan(h, 100 * MM)), `khổ giấy bản in tem: ${JSON.stringify(pdf.kho)}`);
    await f.click('.thu-xem [data-x="dong"]');
    eq(await f.locator('#thuInCss').count(), 0, 'khổ giấy của trang tem còn sót lại sau khi đóng');
    return `${soTem} tem, ${pdf.trang} trang, khổ ${pdf.kho[0].map((x) => Math.round(x / MM)).join('×')} mm`;
  });
  await step('Trong app: biểu mẫu In ngay ra khổ A4', async () => {
    const lo = (await goi(f, '/api/lots?status=&limit=50')).lots.find((l) => l.kind === 'thung');
    await f.evaluate((id) => window.__txcKiem.mo(`/in/phieu-lo?lot=${id}`), lo.id);
    await f.waitForSelector('.thu-xem [data-x="in"]');
    const pdf = await inNgay(f);
    fs.writeFileSync(path.join(OUT, 'bieu-mau-in-thang.pdf'), banIn[banIn.length - 1].pdf);
    must(pdf.trang >= 1 && pdf.kho.every(([w, h]) => gan(w, 210 * MM) && gan(h, 297 * MM)), `bản in biểu mẫu: ${JSON.stringify(pdf)}`);
    trangBieuMau = pdf.trang;
    return `${pdf.trang} trang A4`;
  });
  await step('Trong app, hộp in của máy không mở được: báo rõ, vẫn tải tệp để in được', async () => {
    await f.evaluate(() => { window.__inHong = true; });
    const t = await toastOf(f, () => f.click('.thu-xem [data-x="in"]'));
    has(t, /Chưa mở được hộp in của máy/);
    const n0 = tai.length;
    await f.click('.thu-xem [data-x="tai"]');
    for (let i = 0; i < 40 && tai.length === n0; i++) await f.waitForTimeout(150);
    eq(tai.length, n0 + 1, 'số tệp tải về');
    await f.evaluate(() => { window.__inHong = false; });
    await f.click('.thu-xem [data-x="dong"]');
    // Bản in thẳng phải dàn trang giống tệp tải về mở bằng trình duyệt thường (cùng biểu mẫu, cùng lô).
    fs.writeFileSync(path.join(OUT, 'bieu-mau.html'), taiCuoi('F').b);
    const c2 = await B.newContext();
    const p2 = await c2.newPage();
    await p2.goto(`file://${path.join(OUT, 'bieu-mau.html')}`);
    const rieng = docPdf(await p2.pdf({ preferCSSPageSize: true, printBackground: true }));
    await c2.close();
    eq(trangBieuMau, rieng.trang, 'số trang bản in thẳng so với tệp tải về');
    return `${t} | bản in thẳng và tệp tải về đều ${rieng.trang} trang`;
  });
  await step('Trong app: nút In của sổ Kiểm soát in thẳng màn hình đang xem, không tải tệp', async () => {
    await tab(f, 'kiem-soat');
    const n0 = banIn.length, t0 = tai.length;
    await f.click('#prt');
    for (let i = 0; i < 60 && banIn.length === n0; i++) await f.waitForTimeout(150);
    eq(banIn.length, n0 + 1, 'số bản in');
    eq(tai.length, t0, 'số tệp tải về');
    fs.writeFileSync(path.join(OUT, 'kiem-soat-in-thang.pdf'), banIn[banIn.length - 1].pdf);
    const pdf = docPdf(banIn[banIn.length - 1].pdf);
    must(pdf.trang >= 1, 'bản in sổ kiểm soát không có trang nào');
    return `${pdf.trang} trang`;
  });

  // ================================================================== 7
  sec('7. Xóa hết để làm lại');
  await step('Vai Công ty bấm Xóa hết: hỏi lại, xóa xong app trống trên mọi máy', async () => {
    await vaoVai(b, 'Công ty');
    await moVai(b);
    await hopVai(b).locator('summary', { hasText: 'Dữ liệu của bản thử' }).click();
    await hopVai(b).locator('[data-viec="xoa"]').click();
    const hoi = b.locator('dialog:has-text("Xóa toàn bộ dữ liệu")');
    await hoi.waitFor();
    await hoi.locator('[data-ok]').click();
    await hopVai(b).waitFor({ timeout: 20000 });
    has(flat(await hopVai(b).innerText()), /App đang trống/);
    eq(tep.size, 0, 'ảnh trên kho tệp sau khi xóa hết');
    await a.waitForFunction(() => /máy khác/.test(document.querySelector('#thuLuu').textContent), null, { timeout: 10000 });
    const tt = await a.evaluate(async () => (await window.__txcKiem.fetch('/thu/tinh-trang')).json());
    eq(tt.coLo, false, 'máy A còn lô');
    eq(tt.users.length, 0, 'máy A còn người dùng');
  });

  await B.close();
  mayChu.close();
  const hong = kq.filter((x) => !x.ok);
  fs.writeFileSync(path.join(OUT, 'ket-qua.json'), JSON.stringify({ luc: new Date().toISOString(), tong: kq.length, dat: kq.length - hong.length, kq, loiTrang }, null, 1));
  console.log(`\nKẾT QUẢ: ${kq.length - hong.length}/${kq.length} bước đạt.`);
  if (hong.length) console.log('Chưa đạt:\n' + hong.map((x) => `  - [${x.phan}] ${x.ten}: ${x.ghi}`).join('\n'));
  console.log(loiTrang.length ? `Lỗi trình duyệt ghi nhận (${loiTrang.length}):\n${[...new Set(loiTrang)].map((x) => `  - ${x}`).join('\n')}` : 'Không có lỗi trình duyệt nào.');
  process.exit(hong.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
