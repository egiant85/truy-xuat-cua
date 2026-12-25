// Kịch bản thử hai bản lưu dữ liệu trong máy người dùng: app Android (trang-android/) và link dùng thử (trang-link/).
// Phần vỏ Android được giả bằng một cầu nối TxcMay; phần vỏ thật (ban-thu-android/) phải thử trên máy Android.
// Dữ liệu đều là giả định. Chạy: npm run thu:dung && node ban-thu-claude/kiem/dien-thoai.cjs
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const QRCode = require('qrcode');

const OUT = process.env.OUT || path.join(__dirname, 'ket-qua');
fs.mkdirSync(OUT, { recursive: true });
const HO_SO = fs.mkdtempSync(path.join(os.tmpdir(), 'txc-dt-')); // bộ nhớ của "điện thoại", giữ qua các lần tắt mở app
const LOAI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };
const phucVu = (ten) => new Promise((ok) => {
  const goc = path.join(__dirname, '..', ten);
  const s = http.createServer((rq, rs) => {
    const p = path.join(goc, decodeURIComponent(rq.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
    if (!p.startsWith(goc) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rs.writeHead(404); rs.end(); return; }
    rs.writeHead(200, { 'content-type': LOAI[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(rs);
  }).listen(0, '127.0.0.1', () => ok({ s, url: `http://127.0.0.1:${s.address().port}/index.html` }));
});

const kq = [], loiTrang = [], yeuCauLa = [];
// App Android và link không phụ thuộc nhau nên chạy cùng lúc; mỗi phần có sổ ghi riêng để kết quả in ra không lẫn.
const moSo = () => {
  let phan = '';
  const dong = [];
  return {
    dong,
    sec: (n) => { phan = n; dong.push(`\n=== ${n}`); },
    step: async (ten, fn) => {
      try { const g = await fn(); kq.push({ phan, ten, ok: true, ghi: g || '' }); dong.push(`  OK   ${ten}${g ? `  → ${g}` : ''}`); }
      catch (e) { kq.push({ phan, ten, ok: false, ghi: String(e.message).split('\n')[0] }); dong.push(`  FAIL ${ten}  — ${String(e.message).split('\n').slice(0, 4).join(' | ')}`); }
    },
  };
};
const must = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => { if (a !== b) throw new Error(`${m}: được ${JSON.stringify(a)}, cần ${JSON.stringify(b)}`); };
const has = (t, re) => { if (!re.test(t)) throw new Error(`thiếu ${re} trong: ${String(t).slice(0, 260)}`); };
const flat = (t) => String(t || '').replace(/\s+/g, ' ').trim();
const thanh = async (p) => flat(await p.innerText('#thuBar'));
const hopVai = (p) => p.locator('dialog:has-text("Chọn vai để thử")');
const goi = (p, url) => p.evaluate(async (u) => (await window.__txcKiem.fetch(u)).json(), url);
const daLuu = (p) => p.waitForFunction(() => window.__txcMayChu.tinhTrang().luu === 'da-luu', null, { timeout: 15000 });
const lui = (p) => p.evaluate(() => window.__txcLui());
const nhatKy = (p) => p.evaluate(() => window.__nhat.splice(0));

async function sanSang(p, ten, url) {
  p.setDefaultTimeout(12000);
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) loiTrang.push(`${ten}: ${m.text().slice(0, 300)}`); });
  p.on('pageerror', (e) => loiTrang.push(`${ten} lỗi trang: ${String(e.stack || e).slice(0, 500)}`));
  p.on('dialog', (d) => { loiTrang.push(`${ten}: trang gọi hộp thoại của trình duyệt (${d.type()})`); d.dismiss().catch(() => {}); });
  p.on('request', (r) => { if (!r.url().startsWith(new URL(url).origin) && !/^(data|blob):/.test(r.url())) yeuCauLa.push(`${ten}: ${r.url().slice(0, 120)}`); });
  await p.goto(url);
  await p.waitForFunction(() => window.__txcMayChu && window.__txcMayChu.tinhTrang().che !== 'dang-mo', null, { timeout: 20000 });
  return p;
}
async function vaoVai(p, ten) {
  if (!(await hopVai(p).count())) await p.click('#thuVai');
  await hopVai(p).locator('.thu-vai', { has: p.locator('b', { hasText: new RegExp(`^${ten}$`) }) }).first().click();
  await hopVai(p).waitFor({ state: 'detached' });
  await p.waitForTimeout(250);
}
async function napMau(p) {
  await hopVai(p).locator('[data-viec="mau"]').click();
  await p.waitForFunction(() => document.querySelectorAll('dialog .thu-vai').length > 10, null, { timeout: 30000 });
}
async function toastOf(p, lam) {
  await p.evaluate(() => { const t = document.querySelector('#toast'); t.style.display = 'none'; t.textContent = ''; });
  await lam();
  await p.waitForFunction(() => { const t = document.querySelector('#toast'); return t.style.display === 'block' && t.textContent; });
  return flat(await p.textContent('#toast'));
}
async function dienO(p, gt, goc = '#fields') {
  for (const [k, v] of Object.entries(gt)) {
    const dong = p.locator(`${goc} details.more:not([open])`).filter({ has: p.locator(`[data-k="${k}"]`) });
    if (await dong.count()) await dong.locator('summary').click();
    if (await p.locator(`${goc} [data-k="${k}"] .chips`).count()) await p.locator(`${goc} [data-k="${k}"] .chips label`, { hasText: v }).first().click();
    else await p.fill(`${goc} [name="${k}"]`, v);
  }
}
async function laiMua(p, { ho, kg, anh }) {
  await p.click('a.tile:has-text("Mua tại ao")');
  await p.waitForSelector('#fields [name=kg]');
  await dienO(p, { tuHo: ho, kg });
  await dienO(p, { traNgay: 'Trả đủ' }, '#money').catch(() => dienO(p, { traNgay: 'Trả đủ' }));
  if (anh) {
    await p.locator('#main input[type=file]').first().setInputFiles(anh);
    await p.waitForFunction(() => /Đã gửi ảnh/.test(document.querySelector('[data-p="msg"]')?.textContent || ''), null, { timeout: 15000 });
  }
  await p.click('#save');
  await p.waitForSelector('.card.ok', { timeout: 15000 });
  await daLuu(p);
  return flat(await p.innerText('.card.white .big'));
}
const anhLo = async (p, id) => {
  await p.evaluate((x) => window.__txcKiem.mo(`/app/lo/${x}`), id);
  await p.locator('#main .thumbs img').first().scrollIntoViewIfNeeded(); // ảnh chỉ tải khi cuộn tới
  await p.waitForFunction(() => { const i = document.querySelector('#main .thumbs img'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 10000 });
  return p.evaluate(() => { const i = document.querySelector('#main .thumbs img'); return `${i.naturalWidth}x${i.naturalHeight}`; });
};

// Cầu nối giả: ghi lại điều trang nhờ, trả về chuỗi rỗng (xong) hoặc lời báo lỗi như vỏ Android thật.
const CAU_GIA = () => {
  window.__nhat = [];
  window.TxcMay = {
    luuTep(ten, b64) { window.__nhat.push({ viec: 'luu', ten, dau: atob(b64.slice(0, 8)), dai: Math.floor(b64.length * 3 / 4) }); return window.__loiLuu || ''; },
    inTrang(ten, rong, cao) {
      const khung = document.querySelector('.thu-xem-in');
      window.__nhat.push({ viec: 'in', rong, cao, coKhung: !!khung });
      return window.__loiIn || '';
    },
  };
};
// Mở app trên "điện thoại". video: tệp hình cho máy ảnh giả.
async function moApp(url, video, quyen = ['geolocation', 'camera']) {
  const c = await chromium.launchPersistentContext(HO_SO, {
    channel: 'chromium', // bản trình duyệt rút gọn không có máy ảnh giả
    viewport: { width: 393, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh',
    geolocation: { latitude: 9.0123, longitude: 105.0456, accuracy: 12 }, permissions: quyen,
    args: ['--use-fake-device-for-media-stream', ...(video ? [`--use-file-for-fake-video-capture=${video}`] : [])],
  });
  await c.addInitScript(CAU_GIA);
  return { c, p: await sanSang(c.pages()[0] || await c.newPage(), 'Android', url) };
}

(async () => {
  const an = await phucVu('trang-android'), lk = await phucVu('trang-link');
  const B = await chromium.launch();
  const ANH = path.join(OUT, 'anh-thu-dt.jpg');
  { const p0 = await B.newPage({ viewport: { width: 640, height: 480 } }); await p0.setContent('<body style="font:40px sans-serif;padding:40px">PHIẾU CÂN THỬ<br>12,5 kg</body>'); await p0.screenshot({ path: ANH, type: 'jpeg' }); await p0.close(); }

  const soA = moSo(), soL = moSo();
  const phanAndroid = async ({ sec, step }) => {
  sec('1. App Android: mở lần đầu và ghi nhận');
  let { c, p } = await moApp(an.url);
  let maLo = '', idLo = '', maThung = '';
  await step('Mở app: báo đang ở máy này, hộp chọn vai nói rõ dữ liệu nằm trong máy, không nhắc đám mây hay app máy tính', async () => {
    await hopVai(p).waitFor();
    const t = flat(await hopVai(p).innerText()) + (await thanh(p));
    has(t, /Dữ liệu nằm trong máy này/);
    must(!/đám mây|App trên máy tính|Claude/i.test(t), `còn chữ của bản trong Claude: ${t.slice(0, 300)}`);
    await p.screenshot({ path: path.join(OUT, '20-android-mo-lan-dau.png') });
  });
  await step('Nạp dữ liệu mẫu, vào vai Công ty, có đủ vai và lô', async () => {
    await napMau(p);
    const n = await hopVai(p).locator('.thu-vai').count();
    must(n >= 14, `chỉ có ${n} vai`);
    await vaoVai(p, 'Công ty');
    const lots = (await goi(p, '/api/lots?status=&limit=100')).lots;
    maThung = lots.find((l) => l.kind === 'thung').code;
    has(await thanh(p), /Đã lưu trong máy này lúc \d\d:\d\d/);
    return `${n} vai, ${lots.length} lô`;
  });
  await step('Lái cân mua, chụp ảnh phiếu, lấy được vị trí điện thoại', async () => {
    await vaoVai(p, 'Lái thử');
    maLo = await laiMua(p, { ho: 'h01', kg: '12,5', anh: ANH });
    await p.screenshot({ path: path.join(OUT, '21-android-lai-mua.png') });
    await vaoVai(p, 'Công ty');
    const lo = (await goi(p, '/api/lots?status=&limit=200')).lots.find((l) => l.code === maLo);
    idLo = lo.id;
    const ct = await goi(p, `/api/lots/${idLo}`);
    const s = JSON.stringify(ct);
    has(s, /9\.0123/); has(s, /thiet-bi/);
    return `${maLo}, vị trí từ máy; ảnh ${await anhLo(p, idLo)}`;
  });

  sec('2. App Android: lưu tệp, in, nút quay lại');
  await step('Tải Excel: app nhận đúng tệp Excel, báo đã vào thư mục Tải xuống', async () => {
    await p.evaluate(() => window.__txcKiem.mo('/app/xuat'));
    await nhatKy(p);
    const t = await toastOf(p, () => p.locator('#main button:has-text("Excel"), #main a:has-text("Excel")').first().click());
    has(t, /Đã lưu tệp .+\.xlsx vào thư mục Tải xuống/);
    const [g] = await nhatKy(p);
    eq(g.dau.slice(0, 2), 'PK', 'đầu tệp');
    return `${g.ten}, ${Math.round(g.dai / 1024)} KB`;
  });
  await step('Máy hết chỗ hoặc chưa cho quyền: hiện đúng lời báo của app, không nói là đã lưu', async () => {
    await p.evaluate(() => { window.__loiLuu = 'Bấm Cho phép để app lưu được tệp, rồi bấm tải lại lần nữa.'; });
    const t = await toastOf(p, () => p.locator('#main button:has-text("Excel"), #main a:has-text("Excel")').first().click());
    await p.evaluate(() => { window.__loiLuu = ''; });
    eq(t, 'Bấm Cho phép để app lưu được tệp, rồi bấm tải lại lần nữa.', 'lời báo');
  });
  await step('In tem: gọi hộp in với khổ 100×100 mm; biểu mẫu: khổ A4', async () => {
    const lo = (await goi(p, '/api/lots?status=&limit=100')).lots.find((l) => l.code === maThung);
    await p.evaluate((id) => window.__txcKiem.mo(`/app/lo/${id}`), lo.id);
    await p.locator('#main a[href^="/in/tem"]').first().click();
    await p.waitForSelector('.thu-xem [data-x="in"]');
    await nhatKy(p);
    await p.click('.thu-xem [data-x="in"]');
    const [tem] = await nhatKy(p);
    await p.screenshot({ path: path.join(OUT, '22-android-tem.png') });
    must(await lui(p) === true, 'nút quay lại không đóng trang tem');
    eq(await p.locator('.thu-xem').count(), 0, 'trang tem còn mở sau khi bấm quay lại');
    await p.evaluate((id) => window.__txcKiem.mo(`/in/phieu-lo?lot=${id}`), lo.id);
    await p.waitForSelector('.thu-xem [data-x="in"]');
    await p.click('.thu-xem [data-x="in"]');
    const [a4] = await nhatKy(p);
    await p.evaluate(() => { window.__loiIn = 'Không mở được hộp in.'; });
    const t = await toastOf(p, () => p.click('.thu-xem [data-x="in"]'));
    has(t, /Chưa mở được hộp in/);
    await p.evaluate(() => { window.__loiIn = ''; });
    await lui(p);
    eq(JSON.stringify([tem.rong, tem.cao, tem.coKhung, a4.rong, a4.cao, a4.coKhung]), '[100,100,true,210,297,true]', 'khổ giấy');
  });
  await step('Nút quay lại: đóng hộp thoại, đóng khung quét, lùi màn hình; hết chỗ lùi thì báo để app thu nhỏ', async () => {
    await p.click('#thuVai'); await hopVai(p).waitFor();
    eq(await lui(p), true, 'lùi khi mở hộp thoại');
    await hopVai(p).waitFor({ state: 'detached', timeout: 2000 });
    await vaoVai(p, 'Lái thử');
    await p.waitForSelector('.home');
    await p.click('a.tile:has-text("Mua tại ao")');
    await p.waitForSelector('#fields [name=kg]');
    eq(await lui(p), true, 'lùi từ màn hình ghi');
    await p.waitForSelector('.home');
    let n = 0;
    while (await lui(p) && n < 60) { n++; await p.waitForTimeout(30); }
    eq(await lui(p), false, 'không còn gì để lùi');
    return `lùi thêm ${n} lần thì hết`;
  });

  sec('3. App Android: tắt app, mở lại, quét mã bằng máy ảnh');
  // Hình cho máy ảnh giả: tem QR của lô vừa ghi, đặt giữa khung 1280x720.
  const VIDEO = path.join(OUT, 'qr.mjpeg');
  const veQr = async (ma, f) => {
    const p0 = await B.newPage({ viewport: { width: 1280, height: 720 } });
    const qr = await QRCode.toDataURL(ma, { width: 420, margin: 4 });
    await p0.setContent(`<body style="margin:0;background:#cfc8bb;display:grid;place-items:center;height:100vh"><img src="${qr}"></body>`);
    await p0.screenshot({ path: f, type: 'jpeg', quality: 90 }); await p0.close();
  };
  await veQr(maThung, path.join(OUT, 'qr.jpg'));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-loop', '1', '-i', path.join(OUT, 'qr.jpg'), '-t', '2', '-r', '10', '-pix_fmt', 'yuvj420p', VIDEO]);
  await c.close();
  ({ c, p } = await moApp(an.url, VIDEO));
  await step('Tắt hẳn app rồi mở lại: lô và ảnh đã ghi vẫn còn', async () => {
    if (await hopVai(p).count()) await hopVai(p).locator('[data-close]').click();
    await vaoVai(p, 'Công ty');
    const lo = (await goi(p, '/api/lots?status=&limit=200')).lots.find((l) => l.code === maLo);
    must(lo, `mất lô ${maLo}`);
    return `${maLo}, ảnh ${await anhLo(p, idLo)}`;
  });
  await step('Quét mã bằng máy ảnh: nhận đúng thùng, mở hành trình', async () => {
    await vaoVai(p, 'Người mua');
    await p.click('#pubScan');
    await p.waitForSelector('.thu-xem', { timeout: 15000 }).catch(async (e) => { await p.screenshot({ path: path.join(OUT, 'loi-quet.png') }); await lui(p); throw e; });
    has(flat(await p.locator('.thu-xem-than').evaluate((el) => el.shadowRoot.textContent)), new RegExp(maThung));
    await p.screenshot({ path: path.join(OUT, '23-android-quet-ra-hanh-trinh.png') });
    await lui(p);
    return maThung;
  });
  await step('Xóa hết: app trống, ảnh trong máy cũng mất', async () => {
    await vaoVai(p, 'Công ty');
    await p.click('#thuVai');
    await hopVai(p).locator('summary', { hasText: 'Dữ liệu của bản thử' }).click();
    await hopVai(p).locator('[data-viec="xoa"]').click();
    const hoi = p.locator('dialog:has([data-ok])');
    has(flat(await hoi.innerText()), /trong máy này\?/);
    await hoi.locator('[data-ok]').click();
    await hopVai(p).waitFor();
    has(flat(await hopVai(p).innerText()), /App đang trống/);
    await p.waitForFunction(() => new Promise((ok) => { const r = indexedDB.open('txc-ban-thu'); r.onsuccess = () => { const d = r.result; const q = d.transaction('anh').objectStore('anh').count(); q.onsuccess = () => { d.close(); ok(q.result === 0); }; }; }), null, { timeout: 10000 });
  });
  await c.close();
  ({ c, p } = await moApp(an.url, null, []));
  await step('Không cho quyền vị trí và máy ảnh: vẫn ghi được, có lời báo cách làm khác', async () => {
    await hopVai(p).waitFor();
    await napMau(p);
    await vaoVai(p, 'Công ty');
    const thung = (await goi(p, '/api/lots?status=&limit=100')).lots.find((l) => l.kind === 'thung').code;
    await veQr(thung, path.join(OUT, 'qr-moi.jpg'));
    await vaoVai(p, 'Lái thử');
    const ma = await laiMua(p, { ho: 'h02', kg: '3' });
    await vaoVai(p, 'Người mua');
    await p.click('#pubScan');
    await p.waitForFunction(() => /Chưa cho phép dùng máy ảnh/.test(document.querySelector('.scan .msg')?.textContent || ''));
    const t = flat(await p.innerText('.scan .msg'));
    has(t, /Cài đặt của điện thoại.*Quyền.*Chụp ảnh mã/);
    // Chụp ảnh mã bằng ứng dụng máy ảnh của điện thoại: đường dự phòng khi không quét trực tiếp được.
    await p.locator('.scan input[type=file]').setInputFiles(path.join(OUT, 'qr-moi.jpg'));
    await p.waitForSelector('.scan', { state: 'detached' });
    return `${ma}; ${t.slice(0, 60)}…`;
  });
  await c.close();

  };

  const phanLink = async ({ sec, step }) => {
  sec('4. Link dùng thử: mở là dùng, không cần tải');
  const nguoiXem = async (ten, them) => {
    const x = await B.newContext({ viewport: { width: 393, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' });
    // Trong trang của Claude: người ngoài không dùng được kho dữ liệu, tải tệp, máy ảnh.
    await x.addInitScript(() => { window.__hoi = []; window.claude = { use: async (t) => { window.__hoi.push(t); return null; } }; });
    if (them) await x.addInitScript(them);
    return sanSang(await x.newPage(), ten, lk.url);
  };
  const m = await nguoiXem('Link 1');
  await step('Người lạ mở link: chọn vai, nạp mẫu, ghi được, tải lại trang vẫn còn cả ảnh', async () => {
    await hopVai(m).waitFor();
    has(flat(await hopVai(m).innerText()), /Dữ liệu nằm trong máy này/);
    await napMau(m);
    await vaoVai(m, 'Lái thử');
    const ma = await laiMua(m, { ho: 'h01', kg: '5', anh: ANH });
    await m.reload();
    await m.waitForFunction(() => window.__txcMayChu && window.__txcMayChu.tinhTrang().che === 'trong-may');
    if (await hopVai(m).count()) await hopVai(m).locator('[data-close]').click();
    await vaoVai(m, 'Công ty');
    const lo = (await goi(m, '/api/lots?status=&limit=200')).lots.find((l) => l.code === ma);
    must(lo, `mất lô ${ma}`);
    const kt = await anhLo(m, lo.id);
    must(!(await m.evaluate(() => window.__hoi)).some((x) => ['db', 'assets', 'desktop', 'camera'].includes(x)), 'link có hỏi tới kho của Claude');
    await m.screenshot({ path: path.join(OUT, '24-link-lo.png') });
    return `${ma}, ảnh ${kt}`;
  });
  await step('Link: bấm in hoặc tải Excel thì báo rõ là không làm được và chỉ sang app Android', async () => {
    const lo = (await goi(m, '/api/lots?status=&limit=100')).lots.find((l) => l.kind === 'thung');
    await m.evaluate((id) => window.__txcKiem.mo(`/app/lo/${id}`), lo.id);
    await m.locator('#main a[href^="/in/tem"]').first().click();
    await m.waitForSelector('.thu-xem-chu');
    has(flat(await m.innerText('.thu-xem-chu')), /không in.*app Android/);
    await m.click('.thu-xem [data-x="dong"]');
    await m.evaluate(() => window.__txcKiem.mo('/app/xuat'));
    const t = await toastOf(m, () => m.locator('#main button:has-text("Excel"), #main a:has-text("Excel")').first().click());
    has(t, /không lưu được tệp về máy.*app Android/);
    return t;
  });
  await step('Hai thẻ cùng mở một link trên một máy: ghi ở thẻ này không đè mất phần của thẻ kia', async () => {
    const m2 = await sanSang(await m.context().newPage(), 'Link 1 thẻ 2', lk.url);
    if (await hopVai(m2).count()) await hopVai(m2).locator('[data-close]').click();
    await vaoVai(m2, 'Lái thử');
    const ma2 = await laiMua(m2, { ho: 'h02', kg: '6' });
    await vaoVai(m, 'Lái thử');
    const ma1 = await laiMua(m, { ho: 'h01', kg: '7' });
    must(ma1 !== ma2, `hai thẻ cấp trùng mã ${ma1}`);
    await vaoVai(m, 'Công ty');
    const ds = (await goi(m, '/api/lots?status=&limit=200')).lots.map((l) => l.code);
    must(ds.includes(ma1) && ds.includes(ma2), `thiếu lô: có ${ds.includes(ma1)} / ${ds.includes(ma2)}`);
    return `${ma2}, ${ma1}`;
  });
  await step('Người thứ hai mở link: thấy app trống, không thấy dữ liệu của người thứ nhất', async () => {
    const n = await nguoiXem('Link 2');
    has(flat(await hopVai(n).innerText()), /App đang trống/);
  });
  await step('Trình duyệt cấm lưu (chế độ ẩn danh khắt khe): vẫn dùng được, thanh trên báo đóng trang là mất', async () => {
    const n = await nguoiXem('Link 3', () => { Object.defineProperty(window, 'indexedDB', { value: { open() { throw new Error('bị cấm'); } } }); });
    await napMau(n);
    await vaoVai(n, 'Công ty');
    const t = await thanh(n);
    must((await goi(n, '/api/lots?status=&limit=5')).lots.length > 0, 'không dùng được');
    has(t, /đóng|mất|chưa lưu/i);
    return t;
  });

  };

  await Promise.all([phanAndroid(soA), phanLink(soL)]);
  await soL.step('Cả hai bản không gọi ra máy chủ nào bên ngoài', async () => { eq(yeuCauLa.join('\n'), '', 'địa chỉ lạ'); });
  console.log([...soA.dong, ...soL.dong].join('\n'));
  await B.close(); an.s.close(); lk.s.close();
  fs.rmSync(HO_SO, { recursive: true, force: true });
  const hong = kq.filter((k) => !k.ok);
  fs.writeFileSync(path.join(OUT, 'dien-thoai.json'), JSON.stringify({ luc: new Date().toISOString(), kq, loiTrang }, null, 1));
  console.log(`\n${kq.length - hong.length}/${kq.length} bước đạt. Lỗi trong trình duyệt: ${loiTrang.length}`);
  loiTrang.slice(0, 12).forEach((l) => console.log('  !', l));
  process.exit(hong.length || loiTrang.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
