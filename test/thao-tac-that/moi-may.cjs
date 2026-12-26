// Kịch bản "mọi máy như nhau": cùng một địa chỉ, mở bằng điện thoại và bằng máy tính, làm cùng những việc
// quét mã bằng camera, ghi, in tem, in biên bản, tải tệp Excel, chụp ảnh kèm; máy này ghi thì máy kia thấy ngay.
// Chạy sau kich-ban.cjs, dùng dữ liệu giả định kịch bản đó đã tạo. Chạy được với máy chủ thường và bản đám mây (npm run may:thu).
const { chromium, devices } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const QRCode = require('qrcode');
const B = process.env.B || 'http://localhost:3100';
const PW = process.env.ADMIN_PASSWORD || 'matkhau-thu-123';
const S = (process.env.OUT || path.join(__dirname, 'ket-qua')).replace(/\/?$/, '/');

let dat = 0, hong = 0;
const buoc = async (ten, fn) => {
  try { const g = await fn(); dat++; console.log(`  OK   ${ten}${g ? '  → ' + g : ''}`); }
  catch (e) { hong++; console.log(`  FAIL ${ten}  — ${String(e.message).split('\n').slice(0, 3).join(' | ')}`); }
};
const phai = (c, m) => { if (!c) throw new Error(m); };

(async () => {
  const kq = JSON.parse(fs.readFileSync(S + 'ket-qua.json', 'utf8'));
  const code = kq.codes.boxes[2], link = kq.links['Kho xưởng'];
  // Camera giả: phát hình tem QR của thùng.
  const svg = await QRCode.toString(`${B}/q/${code}`, { type: 'svg', margin: 2 });
  const b0 = await chromium.launch();
  const p0 = await b0.newPage({ viewport: { width: 640, height: 480 } });
  await p0.setContent(`<body style="margin:0;background:#888;display:grid;place-items:center;height:480px"><div style="width:300px;background:#fff">${svg}</div></body>`);
  const jpg = await p0.screenshot({ type: 'jpeg', quality: 90 });
  await b0.close();
  fs.mkdirSync(S + 'anh', { recursive: true });
  fs.writeFileSync(S + 'qr-moi-may.mjpeg', Buffer.concat(Array(30).fill(jpg)));
  fs.writeFileSync(S + 'phieu.jpg', jpg);
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${S}qr-moi-may.mjpeg`] });

  const chung = { locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh', permissions: ['camera', 'geolocation'], geolocation: { latitude: 9.19, longitude: 105.17 }, acceptDownloads: true };
  const may = {
    'Điện thoại': { ...devices['Pixel 7'], ...chung },
    'Máy tính': { viewport: { width: 1366, height: 768 }, ...chung },
  };
  const trang = {}, loi = [];
  const moi = async (ten) => {
    const c = await b.newContext(may[ten]);
    await c.addInitScript(() => { window.__in = 0; window.print = () => { window.__in++; }; });
    c.setDefaultTimeout(8000);
    const p = await c.newPage();
    c.on('page', (x) => x.on('pageerror', (e) => loi.push(`${ten}: ${e.message}`)));
    p.on('pageerror', (e) => loi.push(`${ten}: ${e.message}`));
    return p;
  };
  const moRieng = async (p, nut) => { const [w] = await Promise.all([p.context().waitForEvent('page'), p.click(nut)]); await w.waitForLoadState(); return w; };
  let n = 0;
  for (const ten of Object.keys(may)) {
    console.log(`\n=== ${ten}`);
    n++;
    const p = trang[ten] = await moi(ten);
    const so = `KD-THU-${n}`;
    await buoc('Mở đường dẫn riêng, bấm Quét mã QR, camera đọc tem và mở đúng thùng', async () => {
      await p.goto(link);
      await p.click('#scan');
      await p.waitForURL('**/app/ghi/**', { timeout: 15000 });
      await p.waitForSelector('#types button.on');
      phai(decodeURIComponent(p.url()).endsWith(code), p.url());
      return code;
    });
    await buoc('Nút Lưu nằm trong màn hình, không phải kéo xuống', async () => {
      const o = await p.locator('#evf .luu button').boundingBox(), h = p.viewportSize().height;
      phai(o && o.y + o.height <= h + 1, JSON.stringify(o));
      phai(!(await p.locator('.fab:visible').count()), 'còn nút Quét nổi che ô nhập');
      phai(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'trang bị tràn ngang');
    });
    await buoc('Ghi giấy kiểm dịch, kèm ảnh, bấm Lưu', async () => {
      await p.click('#types button:has-text("Gắn giấy kiểm dịch")');
      await p.fill('#fields [data-k="soKd"], #fields input[type=text], #fields input:not([type])', so).catch(async () => { await p.locator('#fields input').first().fill(so); });
      await p.setInputFiles('#ph input[type=file]', S + 'phieu.jpg');
      await p.waitForFunction(() => /Đã gửi ảnh/.test(document.querySelector('#ph [data-p="msg"]').textContent), null, { timeout: 10000 });
      await p.click('#evf .luu button');
      await p.waitForSelector('.card.ok');
      return so;
    });
    await buoc('Ghi nhận hàng rồi mở biên bản giao nhận, bấm in', async () => {
      await p.goto(`${B}/in/giao-nhan?ev=${await p.evaluate(async () => (await (await fetch('/api/mine')).json()).events.find((e) => /nhận hàng/i.test(e.type)).id)}`);
      await p.locator('button').filter({ hasText: /^In/ }).first().click();
      phai(await p.evaluate(() => window.__in) === 1, 'chưa mở hộp in');
      phai(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'trang in bị tràn ngang');
    });
    const a = trang['Quản lý ' + ten] = await moi(ten);
    await buoc('Công ty đăng nhập, mở lô, in tem', async () => {
      await a.goto(B + '/app');
      await a.click('summary:has-text("Đăng nhập")');
      await a.fill('input[name=login]', 'admin');
      await a.fill('input[name=password]', PW);
      await a.click('#login button');
      await a.waitForSelector('nav.tabs a');
      const id = await a.evaluate(async (c) => (await (await fetch('/api/lookup/' + c)).json()).lot.id, code);
      await a.goto(`${B}/app/lo/${id}`);
      await a.waitForSelector('a:has-text("In tem")');
      const w = await moRieng(a, 'a:has-text("In tem")');
      await w.click('#inNgay');
      phai(await w.evaluate(() => window.__in) === 1, 'chưa mở hộp in');
      phai(await w.locator('img, svg').count() > 0, 'tem không có mã QR');
      await w.screenshot({ path: `${S}anh/moi-may-tem-${n}.png` });
      await w.close();
    });
    await buoc('Công ty thấy ngay lần ghi vừa xong', async () => {
      const co = await a.evaluate(async ([c, s]) => { const l = (await (await fetch('/api/lookup/' + c)).json()).lot; return JSON.stringify(await (await fetch('/api/lots/' + l.id)).json()).includes(s); }, [code, so]);
      phai(co, 'chưa thấy ' + so);
    });
    await buoc('Tải tệp Excel công nợ về máy', async () => {
      await a.goto(B + '/app/tien');
      const nut = a.locator('button, a').filter({ hasText: /Excel/ }).first();
      await nut.waitFor();
      const [d] = await Promise.all([a.waitForEvent('download', { timeout: 10000 }), nut.click()]);
      const f = S + 'tai-ve-' + n + '.xlsx';
      await d.saveAs(f);
      phai(fs.readFileSync(f).subarray(0, 2).toString() === 'PK', 'tệp không phải Excel');
      return d.suggestedFilename();
    });
    await buoc('Công ty quét mã bằng camera ngay trên máy này', async () => {
      await a.goto(B + '/app/tong-quan');
      await a.click('.fab');
      await a.waitForURL((u) => !u.pathname.endsWith('/tong-quan'), { timeout: 15000 });
      return new URL(a.url()).pathname;
    });
  }
  console.log('\n=== Dữ liệu giống nhau');
  await buoc('Điện thoại và máy tính cùng thấy đúng một dữ liệu', async () => {
    const doc = (p) => p.evaluate(async (c) => { const l = (await (await fetch('/api/lookup/' + c)).json()).lot; return JSON.stringify(await (await fetch('/api/lots/' + l.id)).json()); }, code);
    const [x, y] = await Promise.all([doc(trang['Quản lý Điện thoại']), doc(trang['Quản lý Máy tính'])]);
    phai(x === y, 'hai máy thấy khác nhau');
    phai(/KD-THU-1/.test(x) && /KD-THU-2/.test(x), 'thiếu lần ghi của một trong hai máy');
    return 'có đủ lần ghi của cả hai máy';
  });
  await buoc('Các mục của công ty trên hai máy giống hệt nhau', async () => {
    const muc = (p) => p.evaluate(() => [...document.querySelectorAll('nav.tabs a')].map((x) => x.textContent.trim()).join(' | '));
    const x = await muc(trang['Quản lý Điện thoại']), y = await muc(trang['Quản lý Máy tính']);
    phai(x && x === y, `${x} khác ${y}`);
    return x;
  });
  console.log(`\nKẾT QUẢ: ${dat}/${dat + hong} bước đạt${loi.length ? ' · lỗi trang: ' + loi.join(' | ') : ' · không có lỗi trang'}`);
  await b.close();
  process.exit(hong || loi.length ? 1 : 0);
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
