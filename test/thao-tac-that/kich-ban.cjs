// Kịch bản thao tác như người dùng thật, từ hộ nuôi đến nhà nhập khẩu và cửa hàng (112 bước, 17 phần).
// Toàn bộ tên người, công ty, mã hộ, số giấy là dữ liệu giả định.
//
// Cách chạy (cần cài thêm Playwright và trình duyệt Chromium, không nằm trong package.json):
//   1. Chạy app trên một thư mục dữ liệu TRỐNG, cổng 3100:
//      PORT=3100 BASE_URL=http://localhost:3100 DATA_DIR=data-kich-ban ADMIN_PASSWORD=matkhau-thu-123 CODE_PREFIX=TXC npm start
//   2. Ở cửa sổ lệnh khác: node test/thao-tac-that/kich-ban.cjs
//   3. Thử quét tem bằng camera giả: node test/thao-tac-that/camera.cjs
// Kết quả từng bước in ra màn hình; ảnh chụp màn hình và tệp ket-qua.json nằm trong test/thao-tac-that/ket-qua/.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const B = process.env.B || 'http://localhost:3100';
const PW = process.env.ADMIN_PASSWORD || 'matkhau-thu-123';
const OUT = (process.env.OUT || path.join(__dirname, 'ket-qua')).replace(/\/?$/, '/');
const SH = OUT + 'anh/';
fs.mkdirSync(SH, { recursive: true });

const results = [], errs = [];
let section = '';
const sec = (n) => { section = n; console.log('\n=== ' + n); };
const step = async (name, fn) => {
  try { const note = await fn(); results.push({ section, name, ok: true, note: note || '' }); console.log('  OK   ' + name + (note ? '  → ' + note : '')); }
  catch (e) { results.push({ section, name, ok: false, note: String(e.message).split('\n')[0] }); console.log('  FAIL ' + name + '  — ' + String(e.message).split('\n').slice(0, 4).join(' | ')); }
};
const must = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => { if (a !== b) throw new Error(`${m}: được ${JSON.stringify(a)}, cần ${JSON.stringify(b)}`); };
const has = (t, re, m) => { if (!re.test(t)) throw new Error(`${m || 'thiếu'} ${re} trong: ${String(t).replace(/\s+/g, ' ').slice(0, 260)}`); };
const hasNot = (t, re, m) => { if (re.test(t)) throw new Error(`${m || 'không được có'} ${re}`); };
const flat = (t) => String(t || '').replace(/\s+/g, ' ').trim();

function watch(p, who) {
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_INTERNET_DISCONNECTED|ERR_FAILED/.test(m.text())) errs.push(`${who}: ${m.text()}`); });
  p.on('pageerror', (e) => errs.push(`${who} lỗi trang: ${e.message}`));
  p.codes = [];
  p.on('dialog', async (d) => { try { if (d.type() === 'prompt') await d.accept(p.codes.shift() || ''); else await d.accept(); } catch { /* đã đóng */ } });
}
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' };
async function phone(b, who, link, geo) {
  const c = await b.newContext({ ...PHONE, acceptDownloads: true, ...(geo ? { permissions: ['geolocation'], geolocation: { latitude: geo[0], longitude: geo[1] } } : {}) });
  await c.addInitScript(() => { window.__in = 0; window.print = () => { window.__in++; }; });
  const p = await c.newPage();
  watch(p, who);
  if (link) { await p.goto(link); await p.waitForSelector('.home'); }
  return { c, p };
}
async function toastOf(p, act) {
  await p.evaluate(() => { const t = document.querySelector('#toast'); if (t) { t.style.display = 'none'; t.textContent = ''; } });
  await act();
  await p.waitForFunction(() => { const t = document.querySelector('#toast'); return t && t.style.display === 'block' && t.textContent; }, null, { timeout: 6000 });
  const t = flat(await p.textContent('#toast'));
  await p.evaluate(() => { document.querySelector('#toast').style.display = 'none'; });
  return t;
}
async function gps(p) { await p.waitForSelector('#loc p:has-text("Đã lấy vị trí")', { timeout: 8000, state: 'attached' }); }
// Gõ mã ở trang chính (thay cho quét camera).
async function openCode(p, code) {
  await p.goto(B + '/app');
  await p.waitForSelector('#typed', { state: 'attached' });
  await p.click('summary:has-text("Không quét được")');
  await p.fill('#typed input[name=c]', code);
  await p.click('#typed button');
  await p.waitForSelector('#types button, .home h2');
}
// Trong khung quét nhiều mã: bấm "Gõ mã" lần lượt từng mã, trả về câu app báo sau mỗi mã.
async function typeInScanner(p, openSel, codes) {
  await p.click(openSel);
  await p.waitForSelector('.scan [data-a="type"]');
  const msgs = [];
  for (const c of codes) {
    p.codes.push(c);
    await p.click('.scan [data-a="type"]');
    await p.waitForTimeout(200);
    await p.waitForFunction(() => !document.querySelector('.scan .msg').textContent.startsWith('Đang kiểm tra'), null, { timeout: 6000 });
    msgs.push(flat(await p.textContent('.scan .msg')));
  }
  await p.click('.scan [data-a="done"]');
  await p.waitForSelector('.scan', { state: 'detached' });
  return msgs;
}
async function pick(p, type) { await p.click(`#types [data-t="${type}"]`); await p.waitForSelector(`#types [data-t="${type}"].on`); }
async function fillF(p, vals, root = '#fields') {
  for (const [k, v] of Object.entries(vals)) {
    // Ô phụ nằm trong mục "Ghi thêm (không bắt buộc)": bấm mở như người dùng thật.
    const closed = p.locator(`${root} details.more:not([open])`).filter({ has: p.locator(`[data-k="${k}"]`) });
    if (await closed.count()) await closed.locator('summary').click();
    const chips = p.locator(`${root} [data-k="${k}"] .chips`);
    if (await chips.count()) await p.locator(`${root} [data-k="${k}"] .chips label`, { hasText: v }).first().click();
    else await p.fill(`${root} [name="${k}"]`, v);
  }
}
async function saveEv(p, sel = '#evf button[type=submit]') {
  await p.click(sel);
  await p.waitForSelector('.card.ok', { timeout: 8000 });
  return flat(await p.innerText('.card.ok'));
}
const typeNow = (p) => p.getAttribute('#types button.on', 'data-t');
// Chờ hàng chờ gửi trong máy về 0 (hỏi lại nhiều lần, không dựa vào một lần đọc).
async function queueEmpty(p, ms = 10000) {
  const t0 = Date.now();
  for (;;) {
    const n = await p.evaluate(async () => (await (await import('/static/queue.js')).list()).length);
    if (!n) return;
    if (Date.now() - t0 > ms) throw new Error(`còn ${n} lần ghi chưa gửi sau ${ms / 1000} giây`);
    await p.waitForTimeout(150);
  }
}

(async () => {
  const b = await chromium.launch();
  const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  const yest = new Date(Date.now() + 7 * 3600e3 - 86400e3).toISOString().slice(0, 10);

  // ================================================================== 1. CÔNG TY CHUẨN BỊ
  sec('1. Công ty chuẩn bị trên máy tính');
  const ac = await b.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh', permissions: ['geolocation'], geolocation: { latitude: 9.176, longitude: 105.15 }, acceptDownloads: true });
  await ac.addInitScript(() => { window.__in = 0; window.print = () => { window.__in++; }; });
  const a = await ac.newPage(); watch(a, 'công ty');
  const apiGet = async (path) => (await a.request.get(B + '/api' + path)).json();
  const money = async (q = '') => apiGet('/money?status=' + q);

  await step('Đăng nhập sai mật khẩu thì báo lỗi, đúng thì vào Tổng quan', async () => {
    await a.goto(B + '/app');
    await a.click('summary:has-text("Đăng nhập")');
    await a.fill('input[name=login]', 'admin');
    await a.fill('input[name=password]', 'sai-mat-khau');
    await a.click('#login button');
    await a.waitForFunction(() => document.querySelector('#lmsg').textContent.length > 0);
    const m = await a.textContent('#lmsg');
    await a.fill('input[name=password]', PW);
    await a.click('#login button');
    await a.waitForURL('**/app/tong-quan');
    await a.waitForSelector('.figs');
    return 'báo: ' + m;
  });
  await step('Cài đặt: tên công ty, địa chỉ, mã HS, website, mã cơ sở đóng gói', async () => {
    await a.goto(B + '/app/cai-dat'); await a.waitForSelector('#sf');
    for (const [k, v] of Object.entries({ company: 'Công ty Cua Thử Nghiệm', address: 'Số 1 đường Thử, phường Thử, Cà Mau', hotline: '0290 000 000', hs: '030633', website: 'cuathu.example', packerCode: 'CS-THU-001', productEn: 'Live mud crab' })) await a.fill(`#sf [name=${k}]`, v);
    return toastOf(a, () => a.click('button:has-text("Lưu cài đặt")'));
  });
  await step('Tiền hàng: nhập tỉ giá USD 25.450 và CNY 3.560', async () => {
    await a.goto(B + '/app/tien'); await a.waitForSelector('#curs [data-ck="rate"]');
    await a.locator('#curs [data-ck="rate"]').nth(0).fill('25.450');
    await a.locator('#curs [data-ck="rate"]').nth(1).fill('3.560');
    const t = await toastOf(a, () => a.click('#saveCur'));
    await a.waitForTimeout(500);
    const cs = (await apiGet('/me')).money.currencies;
    eq(cs.find((c) => c.code === 'USD').rate, 25450, 'tỉ giá USD'); eq(cs.find((c) => c.code === 'CNY').rate, 3560, 'tỉ giá CNY');
    return t;
  });
  const setPrice = async (label, loai, cur, gia) => {
    await a.waitForSelector('#pf');
    await a.selectOption('#pf select[name=ev]', { label });
    await a.selectOption('#pf select[name=loai]', loai ? { label: loai } : '');
    if (cur) await a.selectOption('#pf select[name=cur]', cur);
    await a.fill('#pf [name=gia]', gia);
    const t = await toastOf(a, () => a.click('#pf button.pri'));
    await a.waitForTimeout(500);
    return t;
  };
  await step('Bảng giá: mua tại ao 180.000 (mọi loại), 260.000 (cua gạch); xuất khẩu 14,5 USD', async () => {
    await setPrice('Thương lái · Mua tại ao', '', '', '180.000');
    await setPrice('Thương lái · Mua tại ao', 'Cua gạch', '', '260.000');
    const hidden = await a.evaluate(() => { const f = document.querySelector('#pf'); f.ev.value = [...f.ev.options].find((o) => o.textContent.includes('Mua tại ao')).value; f.ev.dispatchEvent(new Event('change')); return document.querySelector('#pcurBox').hidden; });
    must(hidden, 'việc trong nước vẫn hiện ô loại tiền');
    await setPrice('Xưởng tập kết, công ty · Xuất khẩu (có ngoại tệ)', '', 'USD', '14,5');
    const pr = (await apiGet('/prices')).current;
    eq(pr.length, 3, 'số giá đang dùng');
    await a.screenshot({ path: SH + 'c1-bang-gia.png', fullPage: true });
    return 'việc trong nước không cho chọn loại tiền';
  });
  await step('Điểm đăng ký: ao hộ H01, vựa, xưởng công ty kèm giấy chứng nhận', async () => {
    await a.goto(B + '/app/nguoi'); await a.waitForSelector('#addP');
    const add = async (o, cert) => {
      await a.click('#addP');
      const d = a.locator('dialog');
      await d.locator('input[name=name]').fill(o.name);
      await d.locator('select[name=role]').selectOption(o.role);
      await d.locator('select[name=kind]').selectOption(o.kind);
      if (o.maHo) await d.locator('input[name=maHo]').fill(o.maHo);
      if (o.xa) await d.locator('input[name=xa]').fill(o.xa);
      await d.locator('input[name=lat]').fill(o.lat); await d.locator('input[name=lng]').fill(o.lng);
      if (cert) {
        await d.locator('#addCert').click();
        await d.locator('[data-ck=ten]').fill(cert.ten); await d.locator('[data-ck=so]').fill(cert.so);
        await d.locator('[data-ck=noiCap]').fill(cert.noiCap); await d.locator('[data-ck=hetHan]').fill(cert.hetHan);
      }
      await d.locator('button:has-text("Lưu điểm")').click();
      await a.waitForSelector(`td:has-text("${o.name}")`);
    };
    await add({ name: 'Ao ông Tám (thử)', role: 'ho', kind: 'ao', maHo: 'H01', xa: 'Xã Thử Một', lat: '9.1770', lng: '105.1525' }, { ten: 'Giấy xác nhận đăng ký nuôi (giả định)', so: 'GXN-0001', noiCap: 'Cơ quan thử', hetHan: '2027-12-31' });
    await add({ name: 'Vựa Bến Thử', role: 'vua', kind: 'diem', lat: '9.1900', lng: '105.1700' });
    await add({ name: 'Xưởng công ty', role: 'xk', kind: 'diem', lat: '10.8000', lng: '106.6500' }, { ten: 'Chứng nhận cơ sở đủ điều kiện an toàn thực phẩm (giả định)', so: 'ATTP-0002', noiCap: 'Cơ quan thử', hetHan: '2028-06-30' });
  });
  const links = {};
  await step('Tạo 12 người dùng, lấy đường dẫn riêng của từng người', async () => {
    const add = async (kind, name, extra) => {
      await a.click('#addU');
      const d = a.locator('dialog');
      await d.locator('select[name=kind]').selectOption(kind);
      await d.locator('input[name=name]').fill(name);
      await extra(d);
      await d.locator('button.pri').click();
      await a.waitForSelector('dialog textarea#msg');
      links[name] = (await a.inputValue('dialog textarea#msg')).match(/http\S+/)[0];
      await a.click('dialog button:has-text("Đóng")');
      await a.waitForSelector('dialog', { state: 'detached' });
    };
    const w = (role) => async (d) => { await d.locator('select[name=role]').selectOption(role); };
    await add('farmer', 'Hộ H01', async (d) => { await d.locator('input[name=maHo]').fill('H01'); await d.locator('input[name=xa]').fill('Xã Thử Một'); });
    await add('helper', 'Cô Năm ghi giúp', async (d) => { await d.locator('textarea[name=hh]').fill('H02, Xã Thử Một\nH03, Xã Thử Hai'); });
    for (const [n, r] of [['Lái Sáu', 'lai'], ['Điểm gom Bảy', 'gom'], ['Vựa Tư', 'vua'], ['Tổ đóng gói', 'goi'], ['Tài xế Ba', 'xe'], ['Giao nhận sân bay', 'bay'], ['Kho xưởng', 'xk'], ['Giao nhận cửa khẩu', 'ck'], ['Khách nhập Minh Long', 'nk'], ['Cửa hàng Chợ Thử', 'ban']]) await add('worker', n, w(r));
    eq(Object.keys(links).length, 12, 'số đường dẫn');
    await a.screenshot({ path: SH + 'c2-nguoi-dung.png', fullPage: true });
  });
  let blankTags = [];
  await step('Tem QR: tạo đợt 5 tem trống in sẵn', async () => {
    await a.goto(B + '/app/tem'); await a.waitForSelector('#tb');
    await a.fill('#tb input[name=n]', '5'); await a.fill('#tb input[name=name]', 'Tem thử tháng 12');
    await a.click('#tb button'); await a.waitForSelector('#tbr a');
    blankTags = (await apiGet('/tags?q=')).tags.filter((t) => !t.lotId).map((t) => t.code);
    eq(blankTags.length, 5, 'số tem trống');
  });

  // ================================================================== 2. HỘ NUÔI
  sec('2. Hộ nuôi H01 (điện thoại, mở đường dẫn công ty gửi)');
  const ho = await phone(b, 'hộ H01', links['Hộ H01'], [9.17702, 105.15248]);
  const f = ho.p;
  await step('Trang chính của hộ chỉ có 3 nút lớn', async () => {
    const t = flat(await f.innerText('.home'));
    has(t, /Báo thu hoạch/); has(t, /Nhật ký ao/); has(t, /Lần gửi của tôi/);
    hasNot(t, /Sổ tiền|Quét mã QR/, 'hộ không thấy');
    await f.screenshot({ path: SH + 'h1-ho-trang-chinh.png' });
  });
  await step('Nhật ký ao: ghi cho ăn (cá tạp, 3,5 kg)', async () => {
    await f.click('a:has-text("Nhật ký ao")'); await f.waitForSelector('#fields');
    eq(await typeNow(f), 'Cho ăn', 'việc chọn sẵn');
    await fillF(f, { ao: 'Ao 1', thucAn: 'Cá tạp', luong: '3,5' });
    return saveEv(f, '#df button[type=submit]');
  });
  await step('Nhật ký ao: bấm lưu khi chưa điền gì thì app nhắc', async () => {
    await f.goto(B + '/app/nhat-ky'); await f.waitForSelector('#fields');
    return toastOf(f, () => f.click('#df button[type=submit]'));
  });
  await step('Báo thu hoạch: quên nhập kg thì app nhắc đúng ô', async () => {
    await f.goto(B + '/app/tao'); await f.waitForSelector('#fields [name=kg]'); await gps(f);
    must(!(await f.locator('#fields [name=maHo]').count()), 'hộ không phải gõ mã hộ');
    must(!(await f.locator('#money .money').count()), 'hộ không thấy ô giá');
    return toastOf(f, () => f.click('#save'));
  });
  await step('Báo thu hoạch 15,5 kg cua gạch, gửi cho công ty', async () => {
    await fillF(f, { kg: '15,5', size: '3', loai: 'Cua gạch', hinhThuc: 'Nuôi kết hợp rừng', banCho: 'Lái Sáu' });
    await f.screenshot({ path: SH + 'h2-bao-thu-hoach.png', fullPage: true });
    const t = await saveEv(f, '#save');
    has(t, /Đã gửi cho công ty/); has(t, /15,5 kg/); has(t, /hộ H01/);
    return t;
  });
  await step('Hộ gõ nhầm 155 kg rồi gửi (công ty sẽ hủy ở bước sau)', async () => {
    await f.goto(B + '/app/tao'); await f.waitForSelector('#fields [name=kg]');
    await fillF(f, { kg: '155' });
    return saveEv(f, '#save');
  });
  await step('Lần gửi của tôi: 3 lần đang chờ công ty xác nhận', async () => {
    await f.goto(B + '/app/cua-toi'); await f.waitForSelector('.lot');
    eq(await f.locator('.lot .tag.w').count(), 3, 'số lần chờ xác nhận');
  });
  await step('Hộ mở nhầm trang công ty, trang đóng thùng: app đưa về trang chính', async () => {
    for (const u of ['/app/tien', '/app/dong-thung', '/app/so-tien', '/app/phieu']) {
      await f.goto(B + u); await f.waitForSelector('.home .hello');
      eq(new URL(f.url()).pathname, '/app', 'trang sau khi mở ' + u);
    }
    for (const u of ['/api/money', '/api/lots-open', '/api/users']) {
      const r = await f.request.get(B + u);
      must(r.status() === 403, `${u} trả ${r.status()}, cần 403`);
    }
    const mine = await (await f.request.get(B + '/api/money/mine')).json();
    eq(mine.rows.length, 0, 'số dòng tiền hộ xem được');
    const pr = await (await f.request.get(B + '/api/prices')).json();
    eq(pr.current.length + pr.prices.length, 0, 'số dòng bảng giá hộ xem được');
    return 'dữ liệu tiền, lô chờ đóng thùng, người dùng: bị từ chối (403); sổ tiền và bảng giá của hộ: trống';
  });

  sec('3. Cô Năm ghi giúp hộ H02, H03');
  const nam = await phone(b, 'cô Năm', links['Cô Năm ghi giúp'], [9.165, 105.17]);
  const g = nam.p;
  await step('Quên chọn hộ thì app nhắc', async () => {
    await g.click('a:has-text("Báo thu hoạch")'); await g.waitForSelector('#fields [name=kg]');
    await fillF(g, { kg: '8.5' });
    return toastOf(g, () => g.click('#save'));
  });
  await step('Chọn hộ H02, gõ 8.5 (dấu chấm) vẫn hiểu là 8,5 kg', async () => {
    await g.click('.chips label:has-text("H02")');
    const t = await saveEv(g, '#save');
    has(t, /hộ H02/);
    const l = (await apiGet('/lots?status=&limit=50')).lots.find((x) => x.maHo === 'H02');
    eq(l.kg, 8.5, 'kg lô H02');
    return t;
  });

  // ================================================================== 4. THƯƠNG LÁI
  sec('4. Lái Sáu cân mua tại ao, trả tiền hộ');
  const lai = await phone(b, 'lái Sáu', links['Lái Sáu'], [9.1771, 105.1526]);
  const l = lai.p;
  let L1, L2, L3, LM;
  await step('Trang chính của lái: Mua tại ao, Gộp lô, Sổ tiền hàng', async () => {
    const t = flat(await l.innerText('.home'));
    has(t, /Mua tại ao/); has(t, /Gộp lô/); has(t, /Sổ tiền hàng/); has(t, /chờ công ty xác nhận/);
    await l.screenshot({ path: SH + 'l1-lai-trang-chinh.png', fullPage: true });
  });
  await step('Mua hộ H01 15,5 kg cua gạch: app tự điền giá 260.000, tính 4.030.000 đ', async () => {
    await l.click('a.tile:has-text("Mua tại ao")'); await l.waitForSelector('#fields [name=kg]'); await gps(l);
    eq(await l.inputValue('#money [name=gia]'), '180.000', 'giá chung điền sẵn');
    await fillF(l, { tuHo: 'h01', kg: '15,5', loai: 'Cua gạch' });
    eq(await l.inputValue('#money [name=gia]'), '260.000', 'giá theo loại cua gạch');
    has(flat(await l.innerText('#mSum')), /Thành tiền: 4\.030\.000 đ/);
    must(!(await l.locator('#money [name=loaiTien]').count()), 'mua trong nước không được hiện chọn loại tiền');
  });
  await step('Chưa chọn cách trả tiền thì app nhắc', async () => toastOf(l, () => l.click('#save')));
  await step('Chọn Trả một phần mà chưa nhập số đã trả thì app nhắc', async () => {
    await fillF(l, { traNgay: 'Trả một phần' });
    return toastOf(l, () => l.click('#save'));
  });
  await step('Nhập số đã trả lớn hơn thành tiền thì app chặn', async () => {
    await fillF(l, { daTra: '5.000.000' });
    return toastOf(l, () => l.click('#save'));
  });
  await step('Trả trước 2.000.000 đ, còn nợ 2.030.000 đ; mã hộ gõ thường tự thành chữ hoa', async () => {
    await fillF(l, { daTra: '2.000.000' });
    has(flat(await l.innerText('#mSum')), /Còn nợ: 2\.030\.000 đ/);
    await l.screenshot({ path: SH + 'l2-mua-tai-ao.png', fullPage: true });
    const t = await saveEv(l, '#save');
    has(t, /Thành tiền 4\.030\.000 đ · đã trả 2\.000\.000 đ, còn nợ 2\.030\.000 đ/);
    L1 = flat(await l.innerText('.card.white .big'));
    const r = (await money('')).rows[0];
    eq(r.nguoiNhan, 'Hộ H01', 'bên nhận tiền'); eq(r.nguoiTra, 'Lái Sáu', 'bên trả tiền');
    return L1 + ' · ' + t;
  });
  await step('Mua hộ H02 8.5 kg cua thịt, sửa giá thành 175.000, trả đủ; bấm Lưu hai lần liền', async () => {
    await l.goto(B + '/app/tao'); await l.waitForSelector('#fields [name=kg]'); await gps(l);
    await fillF(l, { tuHo: 'H02', kg: '8.5', loai: 'Cua thịt' });
    eq(await l.inputValue('#money [name=gia]'), '180.000', 'giá chung cho cua thịt');
    await fillF(l, { gia: '175.000', traNgay: 'Trả đủ' });
    has(flat(await l.innerText('#mSum')), /Thành tiền: 1\.487\.500 đ.*Đã trả đủ/);
    await l.dblclick('#save');
    await l.waitForSelector('.card.ok');
    L2 = flat(await l.innerText('.card.white .big'));
    await l.waitForTimeout(400);
    const n = (await apiGet('/lots?status=&limit=100')).lots.filter((x) => x.maHo === 'H02' && x.code === L2).length;
    eq(n, 1, 'số lô tạo ra khi bấm hai lần');
    eq((await money('')).rows.filter((x) => x.nguoiNhan === 'Hộ H02').length, 1, 'số dòng tiền hộ H02');
    return L2 + ' · bấm hai lần chỉ tạo 1 lô, 1 dòng tiền';
  });
  await step('Mua hộ H03 12 kg nhưng chưa chốt giá: xóa ô giá, app không tự điền lại, lưu không tính tiền', async () => {
    await l.goto(B + '/app/tao'); await l.waitForSelector('#fields [name=kg]'); await gps(l);
    await fillF(l, { tuHo: 'H03', kg: '12', gia: '' });
    await fillF(l, { loai: 'Cua y' });
    eq(await l.inputValue('#money [name=gia]'), '', 'ô giá sau khi xóa và đổi loại cua');
    const t = await saveEv(l, '#save');
    hasNot(t, /Thành tiền/, 'không tính tiền');
    L3 = flat(await l.innerText('.card.white .big'));
    return L3 + ' · ' + t;
  });
  await step('Gõ kg sai (chữ, số âm, số 0) thì app không cho lưu', async () => {
    await l.goto(B + '/app/tao'); await l.waitForSelector('#fields [name=kg]');
    await fillF(l, { tuHo: 'H04' });
    const out = [];
    for (const v of ['abc', '-5', '0']) { await fillF(l, { kg: v }); out.push(`${v} → ${await toastOf(l, () => l.click('#save'))}`); }
    return out.join(' | ');
  });
  await step('Sổ tiền hàng của lái: thấy còn nợ hộ H01 2.030.000 đ', async () => {
    await l.goto(B + '/app/so-tien'); await l.waitForSelector('.mrow');
    const t = flat(await l.innerText('.home'));
    has(t, /Còn nợ \(1\)/); has(t, /Lái Sáu → Hộ H01/); has(t, /Còn nợ 2\.030\.000 đ/);
    await l.screenshot({ path: SH + 'l3-so-tien.png', fullPage: true });
  });
  await step('Ghi trả nợ quá số còn nợ (5.000.000) thì app chặn', async () => {
    await l.click('[data-pay]'); await l.waitForSelector('dialog [name=amount]');
    eq(await l.inputValue('dialog [name=amount]'), '2.030.000', 'số gợi ý trả');
    await l.fill('dialog [name=amount]', '5.000.000');
    return toastOf(l, () => l.click('dialog button.pri'));
  });
  await step('Ghi trả 1.000.000 đ chuyển khoản, còn nợ 1.030.000 đ', async () => {
    await l.waitForSelector('dialog', { state: 'detached' });
    await l.click('[data-pay]'); await l.waitForSelector('dialog [name=amount]');
    await l.fill('dialog [name=amount]', '1.000.000');
    await l.click('dialog label:has-text("Chuyển khoản")');
    const t = await toastOf(l, () => l.click('dialog button.pri'));
    await l.waitForSelector('.mrow .x.owe:has-text("1.030.000")');
    return t;
  });
  await step('Gộp 3 lô vừa mua; gõ nhầm một mã không có thì app báo ngay', async () => {
    await l.goto(B + '/app/gop'); await l.waitForSelector('#scanM');
    const m = await typeInScanner(l, '#scanM', [L1, 'TXC-000000-KHONG', L2, L1, L3]);
    has(m[1], /không phải lô hàng/); has(m[3], /Đã có/);
    has(flat(await l.innerText('#list')), /3 lô · lấy 36 kg/);
    await l.click('#mf button[type=submit]');
    await l.waitForSelector('.card.ok');
    const t = flat(await l.innerText('.card.ok'));
    LM = t.match(/→ (\S+)/)[1];
    return `${t} · báo mã lạ: "${m[1]}" · báo mã trùng: "${m[3]}"`;
  });
  await step('Gộp khi mới quét 1 lô thì app nhắc', async () => {
    await l.goto(B + '/app/gop'); await l.waitForSelector('#scanM');
    await typeInScanner(l, '#scanM', [LM]);
    return toastOf(l, () => l.click('#mf button[type=submit]'));
  });
  await step('Quét lô gộp: app chọn sẵn "Giao cho điểm gom"; quên tên người nhận thì nhắc', async () => {
    await openCode(l, LM); await gps(l);
    eq(await typeNow(l), 'Giao cho điểm gom', 'việc chọn sẵn');
    const t = await toastOf(l, () => l.click('#evf button[type=submit]'));
    await fillF(l, { giaoCho: 'Điểm gom Bảy', kg: '36' });
    return t + ' · ' + await saveEv(l);
  });

  // ================================================================== 5. CÔNG TY XÁC NHẬN, HỦY
  sec('5. Công ty xác nhận phần hộ và lái ghi, hủy lần ghi nhầm');
  await step('Hủy lần hộ gõ nhầm 155 kg: bắt buộc ghi lý do', async () => {
    await a.goto(B + '/app/tong-quan'); await a.waitForSelector('#pend li');
    const li = a.locator('#pend li', { hasText: '155' }).first();
    await li.locator('[data-void]').click();
    await a.waitForSelector('dialog [name=v]');
    await a.click('dialog button.pri');
    await a.waitForTimeout(300);
    const still = await a.locator('#pend li', { hasText: '155' }).count();
    must(still === 1, 'không ghi lý do mà vẫn hủy');
    await li.locator('[data-void]').click();
    await a.fill('dialog [name=v]', 'Hộ gõ nhầm số kg (155 thay vì 15,5)');
    const t = await toastOf(a, () => a.click('dialog button.pri'));
    return t + ' · bỏ trống lý do thì không hủy';
  });
  await step('Xác nhận toàn bộ lần ghi đang chờ', async () => {
    await a.goto(B + '/app/tong-quan'); await a.waitForSelector('.figs');
    await a.screenshot({ path: SH + 'c3-cho-xac-nhan.png', fullPage: true });
    let n = 0;
    while (await a.locator('#pend [data-ok]').count()) { await a.locator('#pend [data-ok]').first().click(); await a.waitForTimeout(350); n++; if (n > 40) break; }
    eq((await apiGet('/pending')).events.length, 0, 'còn chờ xác nhận');
    return `đã xác nhận ${n} lần ghi`;
  });
  await step('Hộ H01 xem lại: thấy lần bị hủy kèm lý do', async () => {
    await f.goto(B + '/app/cua-toi'); await f.waitForSelector('.lot');
    const t = flat(await f.innerText('.home'));
    has(t, /Đã hủy/); has(t, /Lý do hủy: Hộ gõ nhầm số kg/); has(t, /Đã xác nhận/);
    await f.screenshot({ path: SH + 'h3-lan-gui.png', fullPage: true });
  });

  // ================================================================== 6. ĐIỂM GOM, VỰA
  sec('6. Điểm gom Bảy và Vựa Tư nhận hàng, trả tiền, giao tiếp');
  const gom = await phone(b, 'điểm gom', links['Điểm gom Bảy'], [9.185, 105.16]);
  const vua = await phone(b, 'vựa', links['Vựa Tư'], [9.19, 105.17]);
  let LV;
  await step('Điểm gom quét lô của lái: app chọn sẵn "Nhận gom", hiện 3 lần ghi gần nhất', async () => {
    const p = gom.p;
    await openCode(p, LM); await gps(p);
    eq(await typeNow(p), 'Nhận gom', 'việc chọn sẵn');
    must(await p.locator('.recent li').count() >= 2, 'thiếu danh sách lần ghi gần đây');
    hasNot(flat(await p.innerText('.card')), /260\.000|175\.000|Lái Sáu/, 'lộ giá hoặc tên người ở khâu trước');
    await fillF(p, { nhanTu: 'Lái Sáu', kg: '35,6', soHo: '3', tinhTrang: 'Sống khỏe', gia: '200.000', traNgay: 'Ghi nợ' });
    has(flat(await p.innerText('#mSum')), /Thành tiền: 7\.120\.000 đ.*Còn nợ: 7\.120\.000 đ/);
    return saveEv(p);
  });
  await step('Điểm gom quét lại: app tự chuyển sang "Giao cho vựa"', async () => {
    const p = gom.p;
    await openCode(p, LM); await gps(p);
    eq(await typeNow(p), 'Giao cho vựa', 'việc chọn sẵn');
    await fillF(p, { giaoCho: 'Vựa Tư', kg: '35,6' });
    return saveEv(p);
  });
  await step('Vựa nhập hàng 35,6 kg giá 215.000 trả đủ; đổi qua lại giữa các việc vẫn giữ số đã gõ', async () => {
    const p = vua.p;
    await openCode(p, LM); await gps(p);
    eq(await typeNow(p), 'Nhập vựa', 'việc chọn sẵn');
    await fillF(p, { nhanTu: 'Điểm gom Bảy', kg: '35,6' });
    await pick(p, 'Giao cho công ty'); await pick(p, 'Nhập vựa');
    eq(await p.inputValue('#fields [name=kg]'), '35,6', 'kg sau khi đổi việc');
    eq(await p.inputValue('#fields [name=nhanTu]'), 'Điểm gom Bảy', 'người giao sau khi đổi việc');
    await fillF(p, { gia: '215.000', traNgay: 'Trả đủ' });
    const t = await saveEv(p);
    has(t, /Thành tiền 7\.654\.000 đ · đã trả đủ/);
    return t;
  });
  await step('Vựa phân loại, buộc dây rồi giao cho công ty', async () => {
    const p = vua.p;
    await openCode(p, LM); await gps(p);
    eq(await typeNow(p), 'Phân loại, buộc dây', 'việc chọn sẵn');
    await fillF(p, { phanLoai: 'Gạch 15 kg, thịt và y 20,6 kg', kg: '35,6' });
    await saveEv(p);
    await openCode(p, LM); await gps(p);
    eq(await typeNow(p), 'Giao cho công ty', 'việc chọn sẵn');
    await fillF(p, { giaoCho: 'Công ty Cua Thử Nghiệm', kg: '35,6' });
    return saveEv(p);
  });
  await step('Vựa mua thêm 10 kg của người bán lẻ (hàng chưa có mã): tạo lô mới, ghi nợ', async () => {
    const p = vua.p;
    await p.goto(B + '/app'); await p.click('a.tile:has-text("Nhập vựa")'); await p.waitForSelector('#fields [name=kg]'); await gps(p);
    eq(await p.inputValue('#money [name=gia]'), '', 'vựa chưa có bảng giá thì ô giá trống');
    await fillF(p, { nhanTu: 'Người bán lẻ chợ Thử', kg: '10', loai: 'Lẫn loại', gia: '190000', traNgay: 'Ghi nợ' });
    const t = await saveEv(p, '#save');
    LV = flat(await p.innerText('.card.white .big'));
    return LV + ' · ' + t;
  });

  // ================================================================== 7. ĐÓNG GÓI
  sec('7. Tổ đóng gói chia thùng, in tem trên điện thoại');
  const goi = await phone(b, 'đóng gói', links['Tổ đóng gói'], [9.1901, 105.1701]);
  let boxes = [], packLot = null;
  await step('Mở "Đóng thùng, in tem": thấy sẵn 2 lô đang chờ', async () => {
    const p = goi.p;
    await p.click('a.tile:has-text("Đóng thùng")'); await p.waitForSelector('#olist .lot');
    const t = flat(await p.innerText('#olist'));
    has(t, new RegExp(LM)); has(t, new RegExp(LV));
    hasNot(t, new RegExp(L1), 'lô đã gộp không còn trong danh sách');
  });
  await step('Chưa chọn lô, số thùng bằng 0, số thùng là chữ: app nhắc từng lỗi', async () => {
    const p = goi.p;
    const m1 = await toastOf(p, () => p.click('#pf button[type=submit]'));
    await p.click(`#olist .lot:has-text("${LM}")`); await p.click(`#olist .lot:has-text("${LV}")`);
    has(flat(await p.innerText('#psum')), /Đã chọn 2 lô · 45,6 kg/); // 35,6 kg vựa cân lại + 10 kg mua thêm: lấy số cân mới nhất, không lấy 36 kg lúc lái gộp
    await p.fill('#pf [name=n]', '0');
    const m2 = await toastOf(p, () => p.click('#pf button[type=submit]'));
    await p.fill('#pf [name=n]', 'bốn');
    const m3 = await toastOf(p, () => p.click('#pf button[type=submit]'));
    return [m1, m2, m3].join(' | ');
  });
  await step('Tạo 4 thùng từ 2 lô (45,6 kg theo lần cân mới nhất), app hỏi lại trước khi tạo', async () => {
    const p = goi.p;
    await p.fill('#pf [name=n]', '4'); await p.fill('#pf [name=buyer]', 'Công ty Cua Thử Nghiệm'); await p.fill('#pf [name=packer]', 'Vựa Bến Thử');
    await p.screenshot({ path: SH + 'g1-dong-thung.png', fullPage: true });
    await p.click('#pf button[type=submit]');
    await p.waitForSelector('dialog [data-ok]');
    const q = flat(await p.innerText('dialog'));
    await p.click('dialog [data-ok]');
    await p.waitForSelector('.card.ok');
    const t = flat(await p.innerText('.card.ok'));
    const ls = (await apiGet('/lots?status=&limit=200')).lots;
    boxes = ls.filter((x) => x.kind === 'thung').sort((x, y) => x.code.localeCompare(y.code));
    eq(boxes.length, 4, 'số thùng'); eq(boxes[0].kg, 11.4, 'kg mỗi thùng');
    packLot = (await p.getAttribute('a.tile.pri[href^="/in/tem"]', 'href')).match(/lot=([^&]+)/)[1];
    await p.screenshot({ path: SH + 'g2-da-tao-thung.png', fullPage: true });
    return `hỏi: "${q.slice(0, 70)}…" · ${t}`;
  });
  let pngPhone = null;
  await step('In tem trên điện thoại: 4 tem, bấm "In tem" gọi lệnh in và đánh dấu đã in', async () => {
    const p = await goi.c.newPage(); watch(p, 'in tem điện thoại');
    await p.goto(`${B}/in/tem?lot=${packLot}`);
    await p.waitForSelector('.lb');
    eq(await p.locator('.lb').count(), 4, 'số tem');
    const w = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    must(w <= 2, `trang in tem bị tràn ngang ${w}px trên điện thoại`);
    await p.screenshot({ path: SH + 'g3-in-tem-dien-thoai.png', fullPage: true });
    await p.click('#inNgay');
    await p.waitForTimeout(600);
    eq(await p.evaluate(() => window.__in), 1, 'số lần gọi lệnh in');
    const tg = (await apiGet('/tags?q=')).tags.filter((t) => boxes.some((x) => x.id === t.lotId));
    eq(tg.filter((t) => t.printed).length, 4, 'số tem đã đánh dấu in');
    goi.temPage = p;
  });
  await step('"Lưu ảnh tem" trên điện thoại: tải về 4 ảnh PNG để in bằng máy in tem cầm tay', async () => {
    const p = goi.temPage;
    const got = [];
    p.on('download', (d) => got.push(d));
    await p.click('#luuAnh');
    await p.waitForFunction(() => /Đã lưu|Đã chia sẻ|ảnh/.test(document.querySelector('#msg')?.textContent || ''), null, { timeout: 15000 }).catch(() => {});
    await p.waitForTimeout(1500);
    must(got.length === 4, `tải về ${got.length} ảnh, cần 4`);
    pngPhone = SH + 'tem-dien-thoai-1.png';
    await got[0].saveAs(pngPhone);
    const buf = fs.readFileSync(pngPhone);
    must(buf[0] === 0x89 && buf.slice(1, 4).toString() === 'PNG', 'tệp không phải PNG');
    const wpx = buf.readUInt32BE(16), hpx = buf.readUInt32BE(20);
    await p.close();
    return `${got.map((d) => d.suggestedFilename()).join(', ')} · ảnh ${wpx}×${hpx} điểm`;
  });
  await step('Quét thùng 1: app chọn sẵn "Dán nhãn"; ghi thêm quy cách thùng ở "Đóng thùng", rồi "Dán nhãn"', async () => {
    const p = goi.p;
    await openCode(p, boxes[0].code); await gps(p);
    // Lúc tạo thùng app đã tự ghi "Đóng thùng" cho cả lô, nên việc chọn sẵn là "Dán nhãn". Muốn ghi thêm quy cách riêng của thùng thì bấm "Đóng thùng".
    eq(await typeNow(p), 'Dán nhãn', 'việc chọn sẵn sau khi tạo thùng');
    await pick(p, 'Đóng thùng');
    await fillF(p, { coSo: 'Vựa Bến Thử', thung: '1', kg: '11,4', kgBi: '1,2', quyCach: 'Thùng xốp, lót khăn ẩm' });
    await saveEv(p);
    await openCode(p, boxes[0].code); await gps(p);
    eq(await typeNow(p), 'Dán nhãn', 'việc chọn sẵn');
    await fillF(p, { nhan: 'Tem QR và nhãn xuất khẩu' });
    return saveEv(p);
  });
  let tagLot = null;
  await step('Quét tem trống in sẵn: app hỏi gán vào lô nào; tạo lô mới 12 kg với tem đó', async () => {
    const p = goi.p;
    await openCode(p, blankTags[0]);
    has(flat(await p.innerText('.home')), /Tem còn trống/);
    await p.click('a.tile:has-text("Tạo lô mới với tem này")'); await p.waitForSelector('#fields [name=kg]'); await gps(p);
    await fillF(p, { coSo: 'Vựa Bến Thử', kg: '12', thung: '1' });
    const t = await saveEv(p, '#save');
    const r = await apiGet('/lookup/' + blankTags[0]);
    eq(r.kind, 'lot', 'tem sau khi gán'); tagLot = r.lot;
    return t;
  });
  await step('Gán tem trống thứ hai vào thùng 2 đã có', async () => {
    const p = goi.p;
    await openCode(p, blankTags[1]);
    p.codes.push(boxes[1].code);
    await p.click('#toLot'); await p.waitForSelector('.scan [data-a="type"]'); await p.click('.scan [data-a="type"]');
    await p.waitForSelector('dialog [data-ok]');
    const q = flat(await p.innerText('dialog'));
    await p.click('dialog [data-ok]');
    await p.waitForSelector('#types button');
    const r = await apiGet('/lookup/' + blankTags[1]);
    eq(r.lot.code, boxes[1].code, 'tem trỏ về thùng 2');
    return q;
  });

  // ================================================================== 8. VẬN CHUYỂN
  sec('8. Tài xế Ba chở 4 thùng, có lúc mất sóng');
  const xe = await phone(b, 'tài xế', links['Tài xế Ba'], [9.1902, 105.1702]);
  const codes4 = () => boxes.map((x) => x.code);
  await step('Quét thùng 1, quét thêm 3 thùng cùng chuyến; mã trùng, tem trống, mã lạ đều bị báo', async () => {
    const p = xe.p;
    await openCode(p, boxes[0].code); await gps(p);
    eq(await typeNow(p), 'Lấy hàng', 'việc chọn sẵn');
    const m = await typeInScanner(p, '#more', [boxes[1].code, boxes[0].code, blankTags[2], 'TXC-999999-ZZZZZ', boxes[2].code, boxes[3].code]);
    has(m[1], /đã có/); has(m[2], /còn trống/); has(m[3], /Không thấy/);
    has(flat(await p.innerText('#batch')), /Thùng trong lần ghi này: 4/);
    return `báo: "${m[1]}" | "${m[2]}" | "${m[3]}"`;
  });
  await step('Ghi "Lấy hàng" cho cả 4 thùng một lần', async () => {
    const p = xe.p;
    await fillF(p, { bienSo: '00X-000.00', diemDi: 'Vựa Bến Thử', diemDen: 'Xưởng công ty', nhietDo: '18', niemPhong: 'NP-0001' });
    await p.screenshot({ path: SH + 'x1-lay-hang-4-thung.png', fullPage: true });
    const t = await saveEv(p);
    has(t, /4 thùng/);
    return t;
  });
  await step('Mất sóng giữa đường: ghi "Dừng giữa đường", app lưu trong máy', async () => {
    const p = xe.p;
    await openCode(p, boxes[0].code); await gps(p);
    eq(await typeNow(p), 'Đến nơi, giao hàng', 'việc chọn sẵn (bỏ qua việc không bắt buộc)');
    await xe.c.setOffline(true);
    await p.evaluate(() => window.dispatchEvent(new Event('offline')));
    await pick(p, 'Dừng giữa đường');
    await fillF(p, { lyDo: 'Chờ phà', nhietDo: '19' });
    const t = await saveEv(p);
    has(t, /Đã lưu trong máy/); has(t, /mất sóng/i);
    has(flat(await p.innerText('#who')), /Mất sóng|Chờ gửi 1/);
    await p.screenshot({ path: SH + 'x2-mat-song.png', fullPage: true });
    return t;
  });
  await step('Có sóng lại: app tự gửi, không phải ghi lại', async () => {
    const p = xe.p;
    await xe.c.setOffline(false);
    await p.evaluate(() => window.dispatchEvent(new Event('online')));
    await queueEmpty(p);
    const d = await apiGet('/lots/' + boxes[0].id);
    must(d.events.some((e) => e.type === 'Dừng giữa đường'), 'lần ghi lúc mất sóng chưa lên máy chủ');
    return 'hàng chờ gửi về 0, máy chủ đã có lần ghi';
  });
  await step('Đến nơi: quên ghi giao cho ai thì app nhắc (kể cả khi ghi nhiều thùng)', async () => {
    const p = xe.p;
    await openCode(p, boxes[0].code); await gps(p);
    await typeInScanner(p, '#more', [boxes[1].code, boxes[2].code, boxes[3].code]);
    const t = await toastOf(p, () => p.click('#evf button[type=submit]'));
    await fillF(p, { giaoCho: 'Kho xưởng công ty', nhietDo: '18', niemPhong: 'Còn nguyên' });
    return t + ' · ' + await saveEv(p);
  });
  await step('Tài xế mở sổ tiền, trang đóng thùng: không có (khâu vận chuyển không mua bán, không đóng thùng)', async () => {
    const p = xe.p;
    await p.goto(B + '/app'); await p.waitForSelector('.home');
    hasNot(flat(await p.innerText('.home')), /Sổ tiền hàng|Đóng thùng|Gộp lô/);
    await p.goto(B + '/app/dong-thung'); await p.waitForSelector('.home .hello');
    eq(new URL(p.url()).pathname, '/app', 'trang sau khi mở đóng thùng');
    const r = await p.request.get(B + '/api/money/mine');
    return 'sổ tiền của tài xế: ' + (await r.json()).rows.length + ' dòng';
  });

  // ================================================================== 9. XƯỞNG
  sec('9. Kho xưởng công ty: nhận, kiểm hàng, kiểm dịch, bán trong nước và xuất khẩu');
  const xk = await phone(b, 'kho xưởng', links['Kho xưởng'], [10.8001, 106.6501]);
  await step('Nhận, kiểm 4 thùng: 45,2 kg, có 3 con chết, giá 240.000 ghi nợ vựa', async () => {
    const p = xk.p;
    await openCode(p, boxes[0].code); await gps(p);
    eq(await typeNow(p), 'Nhận hàng, kiểm hàng', 'việc chọn sẵn');
    await typeInScanner(p, '#more', boxes.slice(1).map((x) => x.code));
    await fillF(p, { nhanTu: 'Vựa Tư', kg: '45,2', tinhTrang: 'Có con chết', conChet: '3', maNoiBo: 'NB-001', gia: '240.000', traNgay: 'Ghi nợ' });
    has(flat(await p.innerText('#mSum')), /Thành tiền: 10\.848\.000 đ/);
    const t = await saveEv(p);
    const r = (await money('')).rows.find((x) => x.type === 'Nhận hàng, kiểm hàng');
    eq(r.codes.length, 4, 'số mã trong một dòng tiền'); eq(r.tien, 10848000, 'thành tiền');
    eq(r.nguoiTra, 'Công ty Cua Thử Nghiệm', 'bên trả là công ty'); eq(r.nguoiNhan, 'Vựa Tư', 'bên nhận');
    return t + ' · 4 thùng nhưng tiền chỉ tính 1 lần';
  });
  await step('Gắn giấy kiểm dịch cho thùng 1 và 2: quên số giấy thì app nhắc', async () => {
    const p = xk.p;
    await openCode(p, boxes[0].code); await gps(p);
    eq(await typeNow(p), 'Gắn giấy kiểm dịch', 'việc chọn sẵn');
    await typeInScanner(p, '#more', [boxes[1].code]);
    const t = await toastOf(p, () => p.click('#evf button[type=submit]'));
    await fillF(p, { soGiay: 'KD-0001/THU', coQuan: 'Cơ quan kiểm dịch (giả định)', ngayCap: today, kg: '22,6' });
    return t + ' · ' + await saveEv(p);
  });
  await step('Lập chứng từ cho thùng 1 và 2 (hợp đồng, hóa đơn, mã HS)', async () => {
    const p = xk.p;
    await openCode(p, boxes[0].code); await gps(p);
    eq(await typeNow(p), 'Lập chứng từ', 'việc chọn sẵn');
    await typeInScanner(p, '#more', [boxes[1].code]);
    await fillF(p, { hopDong: 'HD-THU-001', invoice: 'INV-THU-001', hs: '030633', kg: '22,6', toKhaiHQ: '000000000000', dieuKien: 'DAP' });
    return saveEv(p);
  });
  await step('Xuất khẩu thùng 1, 2: chọn USD thì app điền tỉ giá 25.450 và giá 14,5; đổi sang CNY rồi quay lại USD vẫn đúng', async () => {
    const p = xk.p;
    await openCode(p, boxes[0].code); await gps(p);
    await typeInScanner(p, '#more', [boxes[1].code]);
    await pick(p, 'Xuất khẩu');
    await fillF(p, { giaoCho: 'Công ty nhập khẩu Minh Long (giả định)', nuocNhap: 'Trung Quốc', cuaKhau: 'Móng Cái', kg: '22,6', thung: '2' });
    must(await p.locator('#mRate').isHidden(), 'tiền Việt mà vẫn hiện ô tỉ giá');
    await fillF(p, { loaiTien: 'Đô la Mỹ (USD)' });
    eq(await p.inputValue('#money [name=tiGia]'), '25.450', 'tỉ giá USD điền sẵn');
    eq(await p.inputValue('#money [name=gia]'), '14,5', 'giá USD điền sẵn');
    await fillF(p, { loaiTien: 'Nhân dân tệ (CNY)' });
    eq(await p.inputValue('#money [name=tiGia]'), '3.560', 'tỉ giá CNY điền sẵn');
    eq(await p.inputValue('#money [name=gia]'), '', 'chưa có giá CNY thì ô giá trống');
    await fillF(p, { loaiTien: 'Đô la Mỹ (USD)' });
    eq(await p.inputValue('#money [name=gia]'), '14,5', 'giá USD sau khi đổi lại');
    has(flat(await p.innerText('#mSum')), /Thành tiền: 327,70 USD.*Quy ra tiền Việt: 8\.339\.965 đ/);
  });
  await step('Xóa tỉ giá thì app không cho lưu', async () => {
    const p = xk.p;
    await fillF(p, { tiGia: '', traNgay: 'Trả một phần', daTra: '100' });
    return toastOf(p, () => p.click('#evf button[type=submit]'));
  });
  await step('Sửa tỉ giá thực tế 25.500, khách trả trước 100 USD, còn nợ 227,70 USD', async () => {
    const p = xk.p;
    await fillF(p, { tiGia: '25.500' });
    has(flat(await p.innerText('#mSum')), /Quy ra tiền Việt: 8\.356\.350 đ.*Còn nợ: 227,70 USD/);
    await p.screenshot({ path: SH + 'k1-xuat-khau-usd.png', fullPage: true });
    const t = await saveEv(p);
    has(t, /Thành tiền 327,70 USD · đã trả 100,00 USD, còn nợ 227,70 USD/);
    const r = (await money('')).rows.find((x) => x.type === 'Xuất khẩu');
    eq(r.cur, 'USD', 'loại tiền'); eq(r.tiGia, 25500, 'tỉ giá lưu'); eq(r.tienVnd, 8356350, 'quy ra đồng'); eq(r.conLai, 227.7, 'còn nợ');
    eq(r.nguoiNhan, 'Công ty Cua Thử Nghiệm', 'bên nhận tiền');
    return t;
  });
  await step('Giao khách trong nước thùng 3: không có ô chọn loại tiền, chỉ tiền Việt', async () => {
    const p = xk.p;
    await openCode(p, boxes[2].code); await gps(p);
    await pick(p, 'Giao khách trong nước');
    must(!(await p.locator('#money [name=loaiTien]').count()), 'bán trong nước mà hiện chọn loại tiền');
    must(!(await p.locator('#money [name=tiGia]').count()), 'bán trong nước mà hiện ô tỉ giá');
    await fillF(p, { giaoCho: 'Cửa hàng Chợ Thử', kg: '11,3', thung: '1', gia: '320.000', traNgay: 'Ghi nợ' });
    const t = await saveEv(p);
    has(t, /Thành tiền 3\.616\.000 đ · ghi nợ/);
    const api = await p.request.post(B + '/api/events', { headers: { 'x-txc': '1' }, data: { role: 'xk', type: 'Giao khách trong nước', codes: [boxes[3].code], data: { giaoCho: 'X', kg: '1', gia: '10', loaiTien: 'USD', tiGia: '25000', traNgay: 'no' } } });
    eq(api.status(), 400, 'gửi thẳng ngoại tệ cho việc trong nước');
    return t + ' · gửi thẳng USD lên máy chủ cũng bị từ chối: ' + (await api.json()).error;
  });
  await step('Sổ tiền hàng của kho xưởng: 3 dòng (mua của vựa, bán xuất khẩu, bán trong nước)', async () => {
    const p = xk.p;
    await p.goto(B + '/app/so-tien'); await p.waitForSelector('.mrow');
    eq(await p.locator('.mrow').count(), 3, 'số dòng');
    const t = flat(await p.innerText('.home'));
    has(t, /227,70 USD/); has(t, /tỉ giá 25\.500/);
    await p.screenshot({ path: SH + 'k2-so-tien-xuong.png', fullPage: true });
  });

  // ================================================================== 10. SÂN BAY, CỬA KHẨU, NHÀ NHẬP KHẨU, CỬA HÀNG
  sec('10. Sân bay, cửa khẩu, nhà nhập khẩu, cửa hàng');
  const bay = await phone(b, 'sân bay', links['Giao nhận sân bay'], [10.8188, 106.6519]);
  await step('Gửi 2 kiện tại sân bay (chuyến bay, số vận đơn), rồi nhận ở sân bay đến', async () => {
    const p = bay.p;
    await openCode(p, boxes[0].code); await gps(p);
    eq(await typeNow(p), 'Gửi hàng tại sân bay', 'việc chọn sẵn');
    await typeInScanner(p, '#more', [boxes[1].code]);
    await fillF(p, { sanBayDi: 'Tân Sơn Nhất (TP.HCM)', sanBayDen: 'Nội Bài (Hà Nội)', chuyenBay: 'VN0000', vanDon: '000-00000000', soKien: '2' });
    await saveEv(p);
    await openCode(p, boxes[0].code); await gps(p);
    eq(await typeNow(p), 'Nhận hàng tại sân bay', 'việc chọn sẵn');
    await typeInScanner(p, '#more', [boxes[1].code]);
    await fillF(p, { sanBayDen: 'Nội Bài (Hà Nội)', soKien: '2', tinhTrang: 'Nguyên vẹn' });
    return saveEv(p);
  });
  const ck = await phone(b, 'cửa khẩu', links['Giao nhận cửa khẩu'], [21.53, 107.97]);
  await step('Cửa khẩu: nhận hàng, thông quan xuất, qua biên (3 lần ghi cho 2 thùng)', async () => {
    const p = ck.p;
    const each = async (want, vals) => {
      await openCode(p, boxes[0].code); await gps(p);
      eq(await typeNow(p), want, 'việc chọn sẵn');
      await typeInScanner(p, '#more', [boxes[1].code]);
      await fillF(p, vals);
      return saveEv(p);
    };
    await each('Nhận tại cửa khẩu', { donVi: 'Đơn vị giao nhận Thử', cuaKhauXuat: 'Móng Cái', kenh: 'Đường bộ', kg: '22,6' });
    await each('Thông quan xuất', { cuaKhauXuat: 'Móng Cái', toKhaiHQ: '000000000000', niemPhong: 'Còn nguyên' });
    return each('Qua biên', { cuaKhauNhap: 'Đông Hưng', giaoCho: 'Công ty nhập khẩu Minh Long (giả định)' });
  });
  const nk = await phone(b, 'nhà nhập khẩu', links['Khách nhập Minh Long'], [21.54, 107.98]);
  await step('Nhà nhập khẩu nhận 22,1 kg, trả bằng nhân dân tệ: tỉ giá 3.560 điền sẵn, giá 105, trả đủ', async () => {
    const p = nk.p;
    await openCode(p, boxes[0].code); await gps(p);
    await typeInScanner(p, '#more', [boxes[1].code]);
    await fillF(p, { nhanTu: 'Công ty Cua Thử Nghiệm', kg: '22,1', tinhTrang: 'Sống khỏe', loaiTien: 'Nhân dân tệ (CNY)', gia: '105', traNgay: 'Trả đủ' });
    eq(await p.inputValue('#money [name=tiGia]'), '3.560', 'tỉ giá CNY điền sẵn');
    has(flat(await p.innerText('#mSum')), /Thành tiền: 2\.320,50 CNY.*Quy ra tiền Việt: 8\.260\.980 đ.*Đã trả đủ/);
    await p.screenshot({ path: SH + 'n1-nhap-khau-cny.png', fullPage: true });
    const t = await saveEv(p);
    // Sổ riêng của nhà nhập khẩu có lần vừa ghi; trong sổ công ty lần này ghép vào dòng "Xuất khẩu" của bên bán.
    const r = (await (await p.request.get(B + '/api/money/mine')).json()).rows[0];
    eq(r.nguoiTra, 'Khách nhập Minh Long', 'bên trả'); eq(r.tienVnd, 8260980, 'quy ra đồng');
    must(!(await money('')).rows.some((x) => x.role === 'nk'), 'lần nhà nhập khẩu ghi vẫn thành dòng riêng trong sổ công ty');
    return t;
  });
  const ban = await phone(b, 'cửa hàng', links['Cửa hàng Chợ Thử'], [10.78, 106.7]);
  await step('Cửa hàng nhập kho thùng 3 (ghi nợ công ty), bán lẻ 2 kg trả đủ', async () => {
    const p = ban.p;
    await openCode(p, boxes[2].code); await gps(p);
    eq(await typeNow(p), 'Nhập kho', 'việc chọn sẵn');
    await fillF(p, { nhanTu: 'Công ty Cua Thử Nghiệm', diemBan: 'Cửa hàng Chợ Thử', kg: '11,3', gia: '320.000', traNgay: 'Ghi nợ' });
    await saveEv(p);
    await openCode(p, boxes[2].code); await gps(p);
    eq(await typeNow(p), 'Bán cho khách', 'việc chọn sẵn');
    await fillF(p, { giaoCho: 'Khách lẻ', kg: '2', gia: '450.000', traNgay: 'Trả đủ' });
    const t = await saveEv(p);
    has(t, /Thành tiền 900\.000 đ · đã trả đủ/);
    return t;
  });

  // ================================================================== 11. CÔNG TY THEO DÕI TIỀN
  sec('11. Công ty theo dõi tiền hàng, công nợ; đổi giá, đổi tỉ giá giữa chừng');
  await step('Trang Tiền hàng: tổng theo từng loại tiền khớp số đã ghi; hai bên cùng ghi thì không cộng đôi, có báo lệch', async () => {
    await a.goto(B + '/app/tien?status='); await a.waitForSelector('#mrows .mrow');
    const m = await money('');
    const vnd = m.totals.find((x) => x.cur === 'VND'), usd = m.totals.find((x) => x.cur === 'USD'), cny = m.totals.find((x) => x.cur === 'CNY');
    // Cửa hàng ghi "Nhập kho" 3.616.000 đ và nhà nhập khẩu ghi "Nhận hàng" 2.320,50 CNY là ghi lại lần công ty đã bán:
    // app ghép vào dòng của bên bán, không cộng lần hai.
    // VND: 4.030.000 + 1.487.500 + 7.120.000 + 7.654.000 + 1.900.000 + 10.848.000 + 3.616.000 + 900.000
    eq(vnd.tien, 37555500, 'tổng thành tiền VND');
    // đã trả: 3.000.000 + 1.487.500 + 7.654.000 + 900.000
    eq(vnd.daTra, 13041500, 'tổng đã trả VND'); eq(vnd.conLai, 24514000, 'tổng còn nợ VND');
    eq(usd.tien, 327.7, 'tổng USD'); eq(usd.conLai, 227.7, 'còn nợ USD');
    must(!cny, 'lần nhà nhập khẩu ghi bằng CNY vẫn bị cộng thành tổng riêng');
    eq(m.rows.length, 9, 'số lần mua bán');
    const xkRow = m.rows.find((x) => x.type === 'Xuất khẩu'), nnRow = m.rows.find((x) => x.type === 'Giao khách trong nước');
    must(xkRow.benMua && xkRow.benMua.cur === 'CNY' && xkRow.benMua.tien === 2320.5, 'lần xuất khẩu chưa ghép với lần nhà nhập khẩu ghi');
    eq(xkRow.benMua.lech.length, 3, 'số điểm lệch giữa công ty và nhà nhập khẩu (kg, số tiền quy đồng, đã trả)');
    must(nnRow.benMua && nnRow.benMua.lech.length === 0, 'lần giao khách trong nước và lần cửa hàng nhập kho phải khớp');
    const sumShop = m.sums.filter((x) => x.nguoiTra === 'Cửa hàng Chợ Thử');
    eq(sumShop.length, 1, 'số dòng công nợ của cửa hàng'); eq(sumShop[0].conLai, 3616000, 'cửa hàng nợ công ty');
    const pg = flat(await a.innerText('#mrows'));
    has(pg, /Bên mua cũng ghi/); has(pg, /Hai bên ghi lệch: khối lượng: bên bán ghi 22,6 kg, bên mua ghi 22,1 kg/); has(pg, /Hai bên ghi khớp/);
    await a.screenshot({ path: SH + 'c4-tien-hang.png', fullPage: true });
    return `VND ${vnd.tien.toLocaleString('vi-VN')} đ, đã trả ${vnd.daTra.toLocaleString('vi-VN')}, còn nợ ${vnd.conLai.toLocaleString('vi-VN')}; USD 327,70 còn nợ 227,70 · hai bên cùng ghi một lần mua bán: chỉ tính một lần; xuất khẩu lệch: ${xkRow.benMua.lech.join(' | ')}`;
  });
  await step('Công nợ theo từng bên: công ty trả vựa 5.000.000 đ, còn 5.848.000 đ', async () => {
    await a.goto(B + '/app/tien'); await a.waitForSelector('[data-paysum]');
    const row = a.locator('tr', { hasText: 'Vựa Tư' }).filter({ hasText: 'Công ty Cua Thử Nghiệm' });
    await row.locator('[data-paysum]').click();
    await a.waitForSelector('dialog [name=amount]');
    eq(await a.inputValue('dialog [name=amount]'), '10.848.000', 'số gợi ý');
    await a.fill('dialog [name=amount]', '5.000.000');
    const t = await toastOf(a, () => a.click('dialog button.pri'));
    await a.waitForTimeout(500);
    eq((await money('no')).sums.find((x) => x.nguoiNhan === 'Vựa Tư').conLai, 5848000, 'còn nợ vựa');
    return t;
  });
  await step('Hủy lần trả 1.000.000 đ của lái (ghi nhầm): bắt buộc lý do, nợ hộ H01 quay về 2.030.000 đ', async () => {
    await a.goto(B + '/app/tien?status='); await a.waitForSelector('[data-voidpay]');
    await a.locator('[data-voidpay]', { hasText: '1.000.000' }).click();
    await a.waitForSelector('dialog [name=v]');
    await a.fill('dialog [name=v]', 'Lái ghi nhầm, chưa chuyển khoản');
    const t = await toastOf(a, () => a.click('dialog button.pri'));
    await a.waitForTimeout(500);
    eq((await money('')).rows.find((x) => x.nguoiNhan === 'Hộ H01').conLai, 2030000, 'nợ hộ H01');
    return t;
  });
  await step('Đổi tỉ giá USD thành 26.000 và giá mua tại ao thành 190.000: các lần đã ghi không đổi', async () => {
    await a.goto(B + '/app/tien'); await a.waitForSelector('#curs [data-ck="rate"]');
    await a.locator('#curs [data-ck="rate"]').nth(0).fill('26.000');
    await toastOf(a, () => a.click('#saveCur'));
    await a.waitForTimeout(500);
    await setPrice('Thương lái · Mua tại ao', '', '', '190.000');
    const m = await money('');
    const x = m.rows.find((r) => r.type === 'Xuất khẩu');
    eq(x.tiGia, 25500, 'tỉ giá của lần xuất khẩu đã ghi'); eq(x.tienVnd, 8356350, 'quy đổi của lần đã ghi');
    eq(m.rows.find((r) => r.nguoiNhan === 'Hộ H02').gia, 175000, 'giá của lần mua đã ghi');
    return 'lần xuất khẩu vẫn tỉ giá 25.500; lần mua hộ H02 vẫn 175.000';
  });
  await step('Lái mở phiếu mua mới: thấy giá mới 190.000 (không cần cài lại app)', async () => {
    await l.goto(B + '/app/tao'); await l.waitForSelector('#fields [name=kg]');
    eq(await l.inputValue('#money [name=gia]'), '190.000', 'giá mới điền sẵn');
  });
  await step('Kho xưởng mở việc xuất khẩu mới: chọn USD thấy tỉ giá mới 26.000', async () => {
    const p = xk.p;
    await openCode(p, boxes[3].code); await pick(p, 'Xuất khẩu');
    await fillF(p, { loaiTien: 'Đô la Mỹ (USD)' });
    eq(await p.inputValue('#money [name=tiGia]'), '26.000', 'tỉ giá mới điền sẵn');
  });
  await step('Tải Excel công nợ', async () => {
    await a.goto(B + '/app/tien?status='); await a.waitForSelector('#mf');
    const [d] = await Promise.all([a.waitForEvent('download'), a.click('a:has-text("Tải Excel công nợ")')]);
    const pth = OUT + 'cong-no.xlsx'; await d.saveAs(pth);
    must(fs.statSync(pth).size > 3000, 'tệp Excel quá nhỏ');
    return d.suggestedFilename() + ' · ' + fs.statSync(pth).size + ' byte';
  });
  await step('Hủy lần "Bán cho khách" ghi nhầm ở cửa hàng: dòng tiền 900.000 đ biến mất khỏi sổ', async () => {
    await a.goto(B + '/app/lo/' + boxes[2].id); await a.waitForSelector('#tl');
    const li = a.locator('#tl li', { hasText: 'Bán cho khách' });
    await li.locator('[data-void]').click();
    await a.fill('dialog [name=v]', 'Ghi nhầm thùng');
    await toastOf(a, () => a.click('dialog button.pri'));
    await a.waitForTimeout(500);
    const m = await money('');
    must(!m.rows.some((r) => r.type === 'Bán cho khách'), 'dòng tiền của lần đã hủy vẫn còn');
    eq(m.totals.find((x) => x.cur === 'VND').tien, 36655500, 'tổng VND sau khi hủy');
  });

  // ================================================================== 12. LÔ HÀNG, TÁCH LÔ
  sec('12. Công ty xem lô, tách lô, sửa thông tin');
  await step('Trang thùng 1: đủ hành trình các khâu, cây nguồn gốc về 3 hộ, tiền chỉ hiện nội bộ', async () => {
    await a.goto(B + '/app/lo/' + boxes[0].id); await a.waitForSelector('#tl');
    const t = flat(await a.innerText('#main'));
    for (const re of [/Mua tại ao/, /Nhận gom/, /Nhập vựa/, /Đóng thùng/, /Lấy hàng/, /Dừng giữa đường/, /Nhận hàng, kiểm hàng/, /Gắn giấy kiểm dịch/, /Xuất khẩu/, /Gửi hàng tại sân bay/, /Thông quan xuất/, /Qua biên/, /hộ H01/, /hộ H02/, /hộ H03/]) has(t, re);
    has(t, /Thành tiền/); has(t, /25\.500/);
    await a.screenshot({ path: SH + 'c5-lo-thung-1.png', fullPage: true });
    const d = await apiGet('/lots/' + boxes[0].id);
    return `${d.events.length} lần ghi · cảnh báo: ${d.warnings.map((w) => w.b).join('; ') || 'không'}`;
  });
  await step('Tách lô 12 kg thành 5 kg và 7 kg; gõ tổng sai (5; 9) thì app báo', async () => {
    await a.goto(B + '/app/lo/' + tagLot.id); await a.waitForSelector('[data-a="split"]');
    await a.click('[data-a="split"]'); await a.fill('dialog [name=parts]', '5; 9');
    const bad = await toastOf(a, () => a.click('dialog button.pri'));
    await a.waitForSelector('dialog', { state: 'detached' });
    await a.click('[data-a="split"]'); await a.fill('dialog [name=parts]', '5; 7');
    const okT = await toastOf(a, () => a.click('dialog button.pri'));
    await a.waitForTimeout(400);
    const d = await apiGet('/lots/' + tagLot.id);
    eq(d.children.length, 2, 'số phần sau khi tách');
    return `sai: "${bad}" · đúng: "${okT}"`;
  });
  await step('Sửa thông tin thùng 4: thêm chứng từ lệch kg để xem app đối chiếu', async () => {
    await a.goto(B + '/app/lo/' + boxes[3].id); await a.waitForSelector('[data-a="edit"]');
    await a.click('[data-a="edit"]');
    const d = a.locator('dialog');
    await d.locator('#docs [name=ten]').first().fill('Phiếu cân (thử)'); await d.locator('#docs [name=kg]').first().fill('11,4'); await d.locator('#docs [name=hs]').first().fill('030633');
    await d.locator('#addDoc').click();
    await d.locator('#docs [name=ten]').nth(1).fill('Hóa đơn (thử)'); await d.locator('#docs [name=kg]').nth(1).fill('11,2'); await d.locator('#docs [name=hs]').nth(1).fill('0306.33');
    await toastOf(a, () => d.locator('button.pri').click());
    await a.waitForTimeout(400);
    const w = (await apiGet('/lots/' + boxes[3].id)).warnings.map((x) => x.b);
    must(w.some((x) => /Khối lượng tịnh lệch/.test(x)), 'không báo lệch kg giữa chứng từ');
    must(!w.some((x) => /Mã HS không thống nhất/.test(x)), 'mã HS 030633 và 0306.33 là một mã, không được báo lệch');
    return w.join('; ');
  });

  // ================================================================== 13. PHIẾU NGÀY
  sec('13. Phiếu ngày có giá mua, giá bán, xuất khẩu (máy tính)');
  let phieu = null;
  await step('Nhập phiếu: 3 hộ, giá chung 185.000, dòng 2 giá riêng 250.000 ghi nợ, bán xuất khẩu 13 USD', async () => {
    await a.goto(B + '/app/phieu'); await a.waitForSelector('#thu .prow');
    await a.fill('[data-p=date]', yest);
    await a.fill('[data-p=lai]', 'L09'); await a.fill('[data-p=daiLy]', 'Vựa Bến Thử'); await a.fill('[data-p=khach]', 'Công ty nhập khẩu Minh Long (giả định)');
    await a.fill('[data-p=giaMua]', '185.000');
    must(await a.locator('#tgBox').isHidden(), 'bán trong nước mà hiện ô tỉ giá');
    await a.selectOption('[data-p=thiTruong]', 'xuat-khau');
    await a.selectOption('[data-p=loaiTien]', 'USD');
    eq(await a.inputValue('[data-p=tiGia]'), '26000', 'tỉ giá điền sẵn theo bảng');
    await a.fill('[data-p=giaBan]', '13'); await a.fill('[data-p=nuocNhap]', 'Trung Quốc'); await a.fill('[data-p=cuaKhau]', 'Móng Cái');
    const rows = [['P01', 'Xã Thử Một', '10', '', 'du'], ['P02', 'Xã Thử Một', '20,5', '250.000', 'no'], ['P03', 'Xã Thử Hai', '5', '', 'du']];
    for (let i = 0; i < 3; i++) {
      const r = a.locator('#thu .prow[data-i]').nth(i);
      await r.locator('[data-f=maHo]').fill(rows[i][0]); await r.locator('[data-f=xa]').fill(rows[i][1]); await r.locator('[data-f=kg]').fill(rows[i][2]);
      if (rows[i][3]) await r.locator('[data-f=gia]').fill(rows[i][3]);
      await r.locator('[data-f=tra]').selectOption(rows[i][4]);
    }
    await a.locator('#dong .prow[data-i]').nth(0).locator('[data-f=tu]').fill('1-2');
    await a.click('#addDong');
    await a.locator('#dong .prow[data-i]').nth(1).locator('[data-f=tu]').fill('3');
    const s = flat(await a.textContent('#moneySum'));
    // mua: 10×185.000 + 20,5×250.000 + 5×185.000 = 7.900.000; nợ 5.125.000; bán 35,5×13 = 461,50 USD ≈ 11.999.000
    has(s, /Tiền mua: 7\.900\.000 đ \(còn nợ hộ 5\.125\.000 đ\)/); has(s, /Tiền bán: 461,50 USD ≈ 11\.999\.000 đ/); has(s, /Chênh lệch bán trừ mua: 4\.099\.000 đ/);
    await a.screenshot({ path: SH + 'c6-phieu-ngay.png', fullPage: true });
    return s;
  });
  await step('Xuất phiếu đang nhập ra Excel rồi nhập lại: giữ nguyên tên khách, giá, tỉ giá, cách trả', async () => {
    const [d] = await Promise.all([a.waitForEvent('download'), a.click('#xout')]);
    const pth = OUT + 'phieu-thu.xlsx'; await d.saveAs(pth);
    await a.click('#clear'); await a.click('dialog [data-ok]'); await a.waitForTimeout(300);
    eq(await a.inputValue('[data-p=khach]'), '', 'phiếu mới phải trống');
    await a.setInputFiles('#xin', pth);
    await a.waitForFunction(() => document.querySelector('[data-p=khach]')?.value.includes('Minh Long'), null, { timeout: 8000 });
    eq(await a.inputValue('[data-p=giaMua]'), '185000', 'giá mua chung');
    eq(await a.inputValue('[data-p=thiTruong]'), 'xuat-khau', 'thị trường');
    eq(await a.inputValue('[data-p=loaiTien]'), 'USD', 'loại tiền');
    eq(await a.inputValue('[data-p=tiGia]'), '26000', 'tỉ giá');
    eq(await a.inputValue('[data-p=giaBan]'), '13', 'giá bán');
    eq(await a.locator('#thu .prow[data-i]').nth(1).locator('[data-f=gia]').inputValue(), '250000', 'giá riêng dòng 2');
    eq(await a.locator('#thu .prow[data-i]').nth(1).locator('[data-f=tra]').inputValue(), 'no', 'cách trả dòng 2');
    eq(await a.locator('#thu .prow[data-i]').count(), 3, 'số dòng thu mua');
    return 'tệp ' + d.suggestedFilename();
  });
  await step('Xóa tỉ giá rồi lưu thì app nhắc; nhập lại và lưu phiếu', async () => {
    await a.fill('[data-p=tiGia]', '');
    const t = await toastOf(a, () => a.click('#save'));
    await a.fill('[data-p=tiGia]', '26.000');
    await a.click('#save'); await a.waitForSelector('dialog [data-ok]');
    const q = flat(await a.innerText('dialog'));
    await a.click('dialog [data-ok]');
    await a.waitForSelector('#res .card.ok');
    const r = flat(await a.innerText('#res'));
    phieu = { xuat: r.match(/TXC-\S+-GK/)[0], id: (await a.getAttribute('#res a[href^="/in/tem"]', 'href')).match(/phieu=([^&]+)/)[1] };
    const m = await money('');
    eq(m.rows.find((x) => x.nguoiNhan === 'Hộ P02').conLai, 5125000, 'nợ hộ P02');
    eq(m.rows.find((x) => x.nguoiNhan === 'Hộ P01').conLai, 0, 'hộ P01 đã trả đủ');
    const x = m.rows.find((y) => y.codes.includes(phieu.xuat));
    eq(x.type, 'Xuất khẩu', 'việc giao khách'); eq(x.tien, 461.5, 'tiền bán'); eq(x.tienVnd, 11999000, 'quy ra đồng');
    await a.screenshot({ path: SH + 'c7-phieu-da-luu.png', fullPage: true });
    return `nhắc: "${t}" · ${r.slice(0, 90)}`;
  });
  await step('"Dùng lại" phiếu cũ cho hôm nay: giữ hộ, giá, khách; để trống kg', async () => {
    await a.waitForSelector('[data-again]');
    await a.click('[data-again]'); await a.click('dialog [data-ok]');
    await a.waitForFunction(() => document.querySelector('[data-p=khach]')?.value.includes('Minh Long'));
    eq(await a.inputValue('[data-p=date]'), today, 'ngày phiếu');
    eq(await a.locator('#thu .prow[data-i]').nth(0).locator('[data-f=maHo]').inputValue(), 'P01', 'mã hộ dòng 1');
    eq(await a.locator('#thu .prow[data-i]').nth(0).locator('[data-f=kg]').inputValue(), '', 'kg dòng 1');
    eq(await a.locator('#thu .prow[data-i]').nth(1).locator('[data-f=gia]').inputValue(), '250.000', 'giá riêng dòng 2');
    const t = await toastOf(a, () => a.click('#save'));
    await a.click('#clear'); await a.click('dialog [data-ok]');
    return 'bấm lưu khi chưa có kg: ' + t;
  });

  // ================================================================== 14. IN TEM TRÊN MÁY TÍNH
  sec('14. In tem trên máy tính, tem xuất khẩu Việt–Anh, mã theo loại cua');
  let pngPc = null;
  await step('Trang in tem của phiếu: đổi khổ 100×100, 100×70, 70×50 và mẫu xuất khẩu', async () => {
    const p = await ac.newPage(); watch(p, 'in tem máy tính');
    const out = [];
    for (const [size, mau] of [['100x100', ''], ['100x70', ''], ['70x50', ''], ['100x70', 'xk']]) {
      const r = await p.goto(`${B}/in/tem?phieu=${phieu.id}&size=${size}${mau ? '&mau=' + mau : ''}`);
      eq(r.status(), 200, 'trạng thái trang in');
      eq(await p.locator('.lb').count(), 2, 'số tem');
      const html = await p.content();
      if (mau === 'xk') { has(html, /PRODUCT OF VIETNAM/); has(html, /CS-THU-001/); has(html, /LIVE MUD CRAB/); }
      hasNot(html, /[\u3400-\u9fff]/, 'tem có chữ Hán');
      out.push(size + (mau ? ' xuất khẩu' : ''));
    }
    await p.screenshot({ path: SH + 'c8-tem-xuat-khau.png' });
    const got = [];
    p.on('download', (d) => got.push(d));
    await p.click('#luuAnh');
    await p.waitForTimeout(2500);
    eq(got.length, 2, 'số ảnh tem tải về trên máy tính');
    pngPc = SH + 'tem-xuat-khau-1.png'; await got[0].saveAs(pngPc);
    await p.click('#inNgay'); await p.waitForTimeout(300);
    eq(await p.evaluate(() => window.__in), 1, 'số lần gọi lệnh in');
    await p.close();
    return out.join(', ') + ' · lưu được 2 ảnh PNG';
  });
  await step('Mã cố định theo loại cua: thêm các loại thường gặp, lưu, mở trang in tem theo loại', async () => {
    await a.goto(B + '/app/tem'); await a.waitForSelector('#loai #addT');
    await a.click('#addCommon');
    await toastOf(a, () => a.click('#saveT'));
    await a.waitForSelector('#printT');
    const types = (await apiGet('/settings')).settings.crabTypes;
    eq(types.length, 4, 'số loại'); eq(types[0].code, 'TXC-L01', 'mã loại đầu');
    await a.fill('#nT', '3');
    const [pop] = await Promise.all([ac.waitForEvent('page'), a.click('#printT')]);
    await pop.waitForSelector('.lb');
    eq(await pop.locator('.lb').count(), 12, 'số tem theo loại');
    await pop.screenshot({ path: SH + 'c9-tem-loai.png' });
    await pop.close();
    return types.map((t) => `${t.code} ${t.name}`).join(', ');
  });

  // ================================================================== 15. NGƯỜI MUA QUÉT TEM
  sec('15. Người mua quét tem (không đăng nhập)');
  const pub = await phone(b, 'người mua', null);
  const q = pub.p;
  await step('Quét tem thùng 1: thấy 3 mã hộ, các khâu, giấy chứng nhận, số giấy kiểm dịch', async () => {
    await q.goto(B + '/q/' + boxes[0].code);
    await q.waitForURL('**/xem/**');
    const t = flat(await q.innerText('body'));
    for (const re of [/H01/, /H02/, /H03/, /Xã Thử Một/, /Xã Thử Hai/, /Công ty Cua Thử Nghiệm/, /Vận chuyển hàng không/, /KD-0001\/THU/, /Giấy chứng nhận của cơ sở/, /GXN-0001/, /ATTP-0002/, /Trung Quốc/, /Móng Cái/, /Cho ăn/, /Khách mua Công ty nhập khẩu Minh Long/, /Ngày cấp: \d\d\/\d\d\/\d{4}/]) has(t, re);
    await q.screenshot({ path: SH + 'p1-cong-khai.png', fullPage: true });
    return 'đủ các mục';
  });
  await step('Trang công khai không lộ giá, tiền, tỉ giá, tên người ghi, số vận đơn, biển số', async () => {
    const html = await q.content();
    for (const re of [/Thành tiền/, /260\.?000/, /175\.?000/, /240\.?000/, /215\.?000/, /14,5/, /25\.?500/, /327,7/, /Ghi nợ/, /Trả đủ/, /Còn nợ/, /Lái Sáu/, /Tài xế Ba/, /Vựa Tư/, /Kho xưởng/, /000-00000000/, /VN0000/, /00X-000\.00/, /NB-001/, /HD-THU-001/, /ông Tám/]) hasNot(html, re, 'lộ thông tin nội bộ');
    return 'không lộ';
  });
  await step('Quét mã loại cua: ra trang loại; mã lạ: báo không thấy; mã lô đã hủy/không có: không lỗi trang', async () => {
    await q.goto(B + '/q/TXC-L01'); await q.waitForURL('**/sp/TXC-L01');
    const t = flat(await q.innerText('body'));
    has(t, /Cua gạch/); has(t, /Công ty Cua Thử Nghiệm/);
    await q.screenshot({ path: SH + 'p2-ma-loai.png', fullPage: true });
    const r = await q.goto(B + '/xem/TXC-000000-KHONG');
    const t2 = flat(await q.innerText('body'));
    return `mã loại: có trang · mã lạ: trạng thái ${r.status()}, "${t2.slice(0, 80)}"`;
  });
  await step('Người mua quét tem trống chưa gán: trang báo rõ, không lỗi', async () => {
    const r = await q.goto(B + '/q/' + blankTags[4]);
    return `trạng thái ${r.status()} · "${flat(await q.innerText('body')).slice(0, 90)}"`;
  });
  await step('Người chưa đăng nhập mở trang ghi của một mã: được mời mở đường dẫn công ty gửi', async () => {
    await q.goto(B + '/app/ghi/' + boxes[0].code); await q.waitForSelector('.home');
    const t = flat(await q.innerText('.home'));
    has(t, /chưa vào app/);
    const r = await q.request.post(B + '/api/events', { headers: { 'x-txc': '1' }, data: { role: 'xe', type: 'Lấy hàng', codes: [boxes[0].code], data: {} } });
    eq(r.status(), 401, 'ghi khi chưa đăng nhập');
    return t.slice(0, 80);
  });

  // ================================================================== 16. MUA HỘ, HOA HỒNG, TRẢ THAY
  sec('16. Lái mua hộ vựa ăn hoa hồng; bên khác trả thay');
  let vndTruoc = 0, MH1 = '';
  const gomLai = (m) => m.rows.find((x) => x.nguoiTra === 'Điểm gom Bảy' && x.nguoiNhan === 'Lái Sáu');
  await step('Lái mở phiếu mua: chọn sẵn "Tôi tự mua", ô mua hộ và hoa hồng ẩn', async () => {
    vndTruoc = (await money('')).totals.find((x) => x.cur === 'VND').tien;
    await l.goto(B + '/app/tao'); await l.waitForSelector('#fields [name=kg]'); await gps(l);
    must(await l.isChecked('#money input[name=muaKieu][value=tu]'), 'chưa chọn sẵn Tôi tự mua');
    must(await l.locator('#money [data-k=muaHo]').isHidden(), 'ô mua hộ phải ẩn khi tự mua');
    must(await l.locator('#money [data-k=hhGia]').isHidden(), 'ô hoa hồng phải ẩn khi tự mua');
  });
  await step('Chọn "Mua hộ bên khác" mà chưa gõ tên bên nhờ mua thì app nhắc', async () => {
    await fillF(l, { tuHo: 'H06', kg: '20', muaKieu: 'Mua hộ bên khác', traNgay: 'Trả đủ' });
    must(await l.locator('#money [data-k=muaHo]').isVisible(), 'ô mua hộ chưa hiện');
    return toastOf(l, () => l.click('#save'));
  });
  await step('Gõ hoa hồng bằng chữ ("nam nghin") thì app nhắc cách gõ', async () => {
    await fillF(l, { muaHo: 'Vựa Tư', hhGia: 'nam nghin' });
    return toastOf(l, () => l.click('#save'));
  });
  await step('Mua hộ Vựa Tư 20 kg của hộ H06, giá 190.000, hoa hồng 5.000 đ/kg, trả đủ: Vựa Tư là bên trả, lái trả thay, hoa hồng 100.000 đ', async () => {
    await fillF(l, { hhGia: '5.000' });
    const s = flat(await l.innerText('#mSum'));
    has(s, /Thành tiền: 3\.800\.000 đ/); has(s, /Vựa Tư trả tiền hàng, bạn trả thay/); has(s, /Hoa hồng của bạn: 100\.000 đ/); has(s, /20 kg × 5\.000 đ/);
    await l.screenshot({ path: SH + 'l4-mua-ho.png', fullPage: true });
    const t = await saveEv(l, '#save');
    has(t, /mua hộ Vựa Tư, hoa hồng 100\.000 đ/);
    MH1 = flat(await l.innerText('.card.white .big'));
    const m = await money('');
    const r = m.rows.find((x) => x.nguoiNhan === 'Hộ H06');
    eq(r.nguoiTra, 'Vựa Tư', 'bên trả tiền hàng'); eq(r.traThay, 'Lái Sáu', 'người trả thay'); eq(r.conLai, 0, 'còn nợ hộ H06');
    const h = m.rows.find((x) => x.hh && x.codes.includes(MH1));
    eq(h.nguoiTra, 'Vựa Tư', 'bên trả hoa hồng'); eq(h.nguoiNhan, 'Lái Sáu', 'bên nhận hoa hồng'); eq(h.tien, 100000, 'hoa hồng'); eq(h.conLai, 100000, 'hoa hồng chưa nhận');
    return MH1 + ' · ' + t;
  });
  await step('Lần mua kế tiếp: máy nhớ "Mua hộ bên khác", tên Vựa Tư, hoa hồng 5.000; gõ hoa hồng 2% mà chưa có giá thì app nhắc', async () => {
    await l.goto(B + '/app/tao'); await l.waitForSelector('#fields [name=kg]'); await gps(l);
    must(await l.isChecked('#money input[name=muaKieu][value=ho]'), 'máy không nhớ lần chọn mua hộ');
    eq(await l.inputValue('#money [name=muaHo]'), 'Vựa Tư', 'tên bên nhờ mua nhớ sẵn');
    eq(await l.inputValue('#money [name=hhGia]'), '5.000', 'hoa hồng nhớ sẵn');
    await fillF(l, { tuHo: 'H07', kg: '10', gia: '', hhGia: '2%' });
    return toastOf(l, () => l.click('#save'));
  });
  await step('Mua hộ 10 kg của hộ H07 giá 200.000, hoa hồng 2% tiền hàng, ghi nợ: hoa hồng 40.000 đ, Vựa Tư nợ hộ 2.000.000 đ', async () => {
    await fillF(l, { gia: '200.000', traNgay: 'Ghi nợ' });
    const s = flat(await l.innerText('#mSum'));
    has(s, /Thành tiền: 2\.000\.000 đ/); has(s, /Hoa hồng của bạn: 40\.000 đ/); has(s, /2% tiền hàng/);
    const t = await saveEv(l, '#save');
    const m = await money('');
    const r = m.rows.find((x) => x.nguoiNhan === 'Hộ H07');
    eq(r.nguoiTra, 'Vựa Tư', 'bên trả'); eq(r.conLai, 2000000, 'còn nợ hộ H07');
    eq(m.hhTotal.tien, 140000, 'tổng hoa hồng'); eq(m.hhTotal.n, 2, 'số lần có hoa hồng');
    return t;
  });
  await step('Sổ tiền hàng của lái: hoa hồng chưa nhận 140.000 đ; dòng Vựa Tư → Hộ H07 ghi rõ lái mua hộ, trả thay', async () => {
    await l.goto(B + '/app/so-tien'); await l.waitForSelector('#hhSum');
    has(flat(await l.innerText('#hhSum')), /140\.000 đ Hoa hồng mua hộ chưa nhận/);
    const row = flat(await l.locator('.mrow', { hasText: 'Hộ H07' }).innerText());
    has(row, /Vựa Tư → Hộ H07/); has(row, /Lái Sáu mua hộ, trả thay/); has(row, /Còn nợ 2\.000\.000 đ/);
    eq(await l.locator('.mrow.hh').count(), 2, 'số dòng hoa hồng');
    await l.screenshot({ path: SH + 'l5-so-tien-hoa-hong.png', fullPage: true });
  });
  await step('Lái trả hộ H07 1.200.000 đ: hộp ghi trả chọn sẵn "Bên khác trả thay", tên Lái Sáu; còn nợ 800.000 đ', async () => {
    await l.locator('.mrow', { hasText: 'Hộ H07' }).locator('[data-pay]').click();
    await l.waitForSelector('dialog [name=amount]');
    has(flat(await l.innerText('dialog')), /Vựa Tư trả cho Hộ H07/);
    must(await l.isChecked('dialog input[name=payKieu][value=thay]'), 'chưa chọn sẵn Bên khác trả thay');
    eq(await l.inputValue('dialog [name=payer]'), 'Lái Sáu', 'tên bên trả thay điền sẵn');
    await l.fill('dialog [name=amount]', '1.200.000');
    await l.screenshot({ path: SH + 'l6-ghi-tra-thay.png' });
    const t = await toastOf(l, () => l.click('dialog button.pri'));
    await l.waitForSelector('.mrow .x.owe:has-text("800.000")');
    const r = (await money('')).rows.find((x) => x.nguoiNhan === 'Hộ H07');
    eq(r.conLai, 800000, 'còn nợ hộ H07'); eq(r.payments[0].payer, 'Lái Sáu', 'người đưa tiền');
    return t;
  });
  await step('Vựa đưa lái 100.000 đ hoa hồng lần đầu: lái ghi đã nhận, còn 40.000 đ chưa nhận', async () => {
    await l.locator('.mrow.hh', { hasText: '100.000' }).locator('[data-pay]').click();
    await l.waitForSelector('dialog [name=amount]');
    has(flat(await l.innerText('dialog')), /Vựa Tư trả cho Lái Sáu/);
    must(await l.isChecked('dialog input[name=payKieu][value=no]'), 'hoa hồng: phải chọn sẵn bên nợ tự trả');
    eq(await l.inputValue('dialog [name=amount]'), '100.000', 'số gợi ý');
    const t = await toastOf(l, () => l.click('dialog button.pri'));
    await l.waitForFunction(() => /^\s*40\.000/.test(document.querySelector('#hhSum')?.textContent || ''));
    const s = flat(await l.innerText('#hhSum'));
    has(s, /40\.000 đ Hoa hồng mua hộ chưa nhận/); has(s, /100\.000 đ Hoa hồng đã nhận/);
    return t;
  });
  await step('Lần sau lái tự mua: bấm "Tôi tự mua", ô mua hộ ẩn, lần ghi không còn mua hộ; máy nhớ lại là tự mua', async () => {
    await l.goto(B + '/app/tao'); await l.waitForSelector('#fields [name=kg]'); await gps(l);
    await fillF(l, { muaKieu: 'Tôi tự mua', tuHo: 'H08', kg: '5', traNgay: 'Trả đủ' });
    must(await l.locator('#money [data-k=muaHo]').isHidden(), 'ô mua hộ phải ẩn');
    hasNot(flat(await l.innerText('#mSum')), /trả thay|Hoa hồng/, 'tự mua mà còn hiện mua hộ');
    const t = await saveEv(l, '#save');
    hasNot(t, /mua hộ/, 'lần tự mua mà ghi mua hộ');
    const r = (await money('')).rows.find((x) => x.nguoiNhan === 'Hộ H08');
    eq(r.nguoiTra, 'Lái Sáu', 'bên trả'); eq(r.traThay, '', 'không có trả thay'); eq(r.tien, 950000, 'thành tiền');
    await l.goto(B + '/app/tao'); await l.waitForSelector('#fields [name=kg]');
    must(await l.isChecked('#money input[name=muaKieu][value=tu]'), 'máy không nhớ lần chọn tự mua');
    return t;
  });
  await step('Vựa Tư nhận lô lái đã mua hộ: app nhắc tiền hàng đã ghi lúc mua, không tự điền giá 210.000; lưu không tính tiền lần hai', async () => {
    await a.goto(B + '/app/tien'); await a.waitForSelector('#pf');
    await setPrice('Đại lý, vựa · Nhập vựa', '', '', '210.000');
    const n0 = (await money('')).rows.length;
    const p = vua.p;
    // Lô vựa tự mua (không qua mua hộ): app vẫn điền sẵn giá công ty đặt.
    await p.goto(B + '/app/tao'); await p.waitForSelector('#money [name=gia]');
    eq(await p.inputValue('#money [name=gia]'), '210.000', 'giá điền sẵn khi vựa tự mua');
    must(!(await p.locator('#mDaMuaHo').count()), 'lô mới mà hiện lời nhắc mua hộ');
    // Lô lái đã mua hộ: có lời nhắc, ô giá để trống.
    await openCode(p, MH1); await gps(p);
    eq(await typeNow(p), 'Nhập vựa', 'việc chọn sẵn');
    has(flat(await p.innerText('#mDaMuaHo')), /đã được mua hộ.*để trống ô giá/);
    eq(await p.inputValue('#money [name=gia]'), '', 'ô giá phải để trống với lô đã mua hộ');
    hasNot(flat(await p.innerText('.card')), /Lái Sáu|190\.000|5\.000 đ|100\.000/, 'lộ tên, giá hoặc hoa hồng của khâu trước');
    await p.screenshot({ path: SH + 'v1-nhan-lo-mua-ho.png', fullPage: true });
    await fillF(p, { nhanTu: 'Lái Sáu', kg: '20' });
    const t = await saveEv(p);
    hasNot(t, /Thành tiền/, 'nhận lô mua hộ mà vẫn tính tiền');
    eq((await money('')).rows.length, n0, 'số dòng tiền không đổi sau khi vựa nhận lô mua hộ');
    return t;
  });
  await step('Nhà nhập khẩu trả thẳng cho lái thay điểm gom: chọn "Bên khác trả thay" mà chưa gõ tên thì app nhắc', async () => {
    await a.goto(B + '/app/tien?status=no'); await a.waitForSelector('#mrows .mrow');
    await a.locator('#mrows .mrow', { hasText: 'Điểm gom Bảy → Lái Sáu' }).locator('[data-pay]').click();
    await a.waitForSelector('dialog [name=amount]');
    must(await a.isChecked('dialog input[name=payKieu][value=no]'), 'phải chọn sẵn bên nợ tự trả');
    must(await a.locator('dialog [data-payer]').isHidden(), 'ô tên bên trả thay phải ẩn');
    await a.fill('dialog [name=amount]', '3.000.000');
    await a.click('dialog label:has-text("Bên khác trả thay")');
    must(await a.locator('dialog [data-payer]').isVisible(), 'ô tên bên trả thay chưa hiện');
    return toastOf(a, () => a.click('dialog button.pri'));
  });
  await step('Ghi "Khách nhập Minh Long" chuyển khoản thẳng cho lái 3.000.000 đ: nợ của điểm gom còn 4.120.000 đ', async () => {
    await a.waitForSelector('dialog', { state: 'detached' });
    await a.locator('#mrows .mrow', { hasText: 'Điểm gom Bảy → Lái Sáu' }).locator('[data-pay]').click();
    await a.waitForSelector('dialog [name=amount]');
    await a.fill('dialog [name=amount]', '3.000.000');
    await a.click('dialog label:has-text("Chuyển khoản")');
    await a.click('dialog label:has-text("Bên khác trả thay")');
    await a.fill('dialog [name=payer]', 'Khách nhập Minh Long');
    await a.screenshot({ path: SH + 'c9-ben-khac-tra-thay.png' });
    const t = await toastOf(a, () => a.click('dialog button.pri'));
    await a.waitForTimeout(600);
    const m = await money('');
    eq(gomLai(m).conLai, 4120000, 'điểm gom còn nợ lái'); eq(gomLai(m).payments[0].payer, 'Khách nhập Minh Long', 'bên đưa tiền');
    const th = m.thay.find((x) => x.ai === 'Khách nhập Minh Long');
    eq(th.cho, 'Điểm gom Bảy', 'trả thay cho'); eq(th.tien, 3000000, 'số tiền trả thay');
    return t;
  });
  await step('Gõ bên trả thay trùng chính bên nhận tiền (lái sáu) thì app chặn, nợ không đổi', async () => {
    await a.goto(B + '/app/tien?status=no'); await a.waitForSelector('#mrows .mrow');
    await a.locator('#mrows .mrow', { hasText: 'Điểm gom Bảy → Lái Sáu' }).locator('[data-pay]').click();
    await a.waitForSelector('dialog [name=amount]');
    await a.fill('dialog [name=amount]', '1.000.000');
    await a.click('dialog label:has-text("Bên khác trả thay")');
    await a.fill('dialog [name=payer]', 'lái sáu');
    const t = await toastOf(a, () => a.click('dialog button.pri'));
    eq(gomLai(await money('')).conLai, 4120000, 'nợ của điểm gom');
    return t;
  });
  await step('Công nợ theo từng bên: Vựa Tư tự chuyển 800.000 đ cho hộ H07 (không qua lái), hộ H07 hết nợ', async () => {
    await a.goto(B + '/app/tien'); await a.waitForSelector('[data-paysum]');
    const row = a.locator('tr', { hasText: 'Vựa Tư' }).filter({ hasText: 'Hộ H07' });
    await row.locator('[data-paysum]').click();
    await a.waitForSelector('dialog [name=amount]');
    eq(await a.inputValue('dialog [name=amount]'), '800.000', 'số gợi ý');
    must(await a.isChecked('dialog input[name=payKieu][value=no]'), 'phải chọn sẵn Vựa Tư tự trả');
    const t = await toastOf(a, () => a.click('dialog button.pri'));
    await a.waitForTimeout(600);
    const r = (await money('')).rows.find((x) => x.nguoiNhan === 'Hộ H07');
    eq(r.conLai, 0, 'nợ hộ H07'); eq(r.payments.length, 2, 'số lần trả');
    must(r.payments.some((p) => !p.payer), 'lần Vựa Tư tự trả không được ghi là trả thay');
    return t;
  });
  await step('Trang Tiền hàng của công ty: hoa hồng tách riêng, không cộng vào tiền hàng; bảng "Các khoản trả thay" đủ hai bên', async () => {
    await a.goto(B + '/app/tien?status='); await a.waitForSelector('#thay');
    const m = await money('');
    // Lái ghi thêm 3 lần mua: 20×190.000 + 10×200.000 + 5×190.000 = 6.750.000 đ. Hoa hồng 140.000 đ không cộng vào.
    eq(m.totals.find((x) => x.cur === 'VND').tien, vndTruoc + 6750000, 'tổng tiền hàng VND');
    eq(m.hhTotal.tien, 140000, 'tổng hoa hồng'); eq(m.hhTotal.daTra, 100000, 'hoa hồng đã trả'); eq(m.hhTotal.conLai, 40000, 'hoa hồng còn nợ');
    has(flat(await a.innerText('.figs[data-cur="hh"]')), /140\.000 đ Hoa hồng mua hộ \(2 lần, không cộng vào tiền hàng\)/);
    const lai = m.thay.find((x) => x.ai === 'Lái Sáu' && x.cho === 'Vựa Tư');
    // Lái trả thay vựa: 3.800.000 đ lúc cân mua hộ H06 + 1.200.000 đ trả hộ H07.
    eq(lai.tien, 5000000, 'lái đã trả thay vựa'); eq(lai.n, 2, 'số lần lái trả thay');
    const t = flat(await a.innerText('#thay'));
    has(t, /Lái Sáu Vựa Tư .*5\.000\.000 đ/); has(t, /Khách nhập Minh Long Điểm gom Bảy Lái Sáu 1 3\.000\.000 đ/);
    has(flat(await a.locator('tr', { hasText: 'hoa hồng mua hộ' }).innerText()), /Vựa Tư Lái Sáu hoa hồng mua hộ .*40\.000 đ/);
    const pg = flat(await a.innerText('#mrows'));
    has(pg, /Vựa Tư → Hộ H06 Lái Sáu mua hộ, trả thay/); has(pg, /Vựa Tư → Lái Sáu hoa hồng mua hộ/); has(pg, /Khách nhập Minh Long trả thay/);
    await a.screenshot({ path: SH + 'c10-tien-hang-tra-thay.png', fullPage: true });
    return 'lái trả thay vựa 5.000.000 đ; nhà nhập khẩu trả thay điểm gom 3.000.000 đ; hoa hồng 140.000 đ, đã nhận 100.000 đ';
  });
  await step('Excel công nợ: có tờ "Trả thay", có dòng hoa hồng, tên bên trả thay', async () => {
    const xl = await a.request.get(`${B}/api/money.xlsx?status=`);
    eq(xl.status(), 200, 'tải Excel công nợ');
    const wb = new (require('exceljs')).Workbook();
    await wb.xlsx.load(await xl.body());
    const names = wb.worksheets.map((w) => w.name);
    must(names.includes('Trả thay'), 'thiếu tờ Trả thay: ' + names.join(', '));
    let all = '';
    wb.eachSheet((ws) => ws.eachRow((row) => row.eachCell((c) => { all += ' ' + String(c.text || ''); })));
    has(all, /Hoa hồng/); has(all, /Khách nhập Minh Long/); has(all, /Lái Sáu/);
    return 'các tờ: ' + names.join(', ');
  });
  await step('Phiếu ngày: có hoa hồng mà chưa ghi lái mua hộ cho ai thì app nhắc', async () => {
    await a.goto(B + '/app/phieu'); await a.waitForSelector('#thu .prow');
    await a.fill('[data-p=date]', today);
    await a.fill('[data-p=lai]', 'L10'); await a.fill('[data-p=giaMua]', '180.000'); await a.fill('[data-p=hoaHong]', '3.000');
    const rows = [['Q01', 'Xã Thử Hai', '10'], ['Q02', 'Xã Thử Hai', '6']];
    for (let i = 0; i < 2; i++) {
      const r = a.locator('#thu .prow[data-i]').nth(i);
      await r.locator('[data-f=maHo]').fill(rows[i][0]); await r.locator('[data-f=xa]').fill(rows[i][1]); await r.locator('[data-f=kg]').fill(rows[i][2]);
    }
    return toastOf(a, () => a.click('#save'));
  });
  await step('Phiếu ngày lái L10 mua hộ Vựa Bến Thử, hoa hồng 3.000 đ/kg: phiếu ghi rõ bên trả và hoa hồng 48.000 đ', async () => {
    await a.fill('[data-p=muaHo]', 'Vựa Bến Thử');
    const s = flat(await a.textContent('#moneySum'));
    has(s, /Tiền mua: 2\.880\.000 đ, Vựa Bến Thử trả, lái trả thay/); has(s, /Hoa hồng của lái: 48\.000 đ/);
    await a.screenshot({ path: SH + 'c11-phieu-mua-ho.png', fullPage: true });
    await a.click('#save'); await a.waitForSelector('dialog [data-ok]'); await a.click('dialog [data-ok]');
    await a.waitForSelector('#res .card.ok');
    const m = await money('');
    const r = m.rows.find((x) => x.nguoiNhan === 'Hộ Q01');
    eq(r.nguoiTra, 'Vựa Bến Thử', 'bên trả'); eq(r.traThay, 'L10', 'người trả thay'); eq(r.conLai, 0, 'hộ Q01 đã nhận đủ');
    eq(m.rows.filter((x) => x.hh && x.nguoiNhan === 'L10').reduce((t2, x) => t2 + x.tien, 0), 48000, 'hoa hồng của lái L10');
    return s;
  });
  await step('Công ty xác nhận các lần lái vừa ghi; người mua quét mã lô lái mua hộ: thấy mã hộ H06, không thấy bên nhờ mua, hoa hồng, giá; tệp JSON cũng không có', async () => {
    await a.goto(B + '/app/tong-quan'); await a.waitForSelector('.figs');
    let n = 0;
    while (await a.locator('#pend [data-ok]').count()) { await a.locator('#pend [data-ok]').first().click(); await a.waitForTimeout(350); n++; if (n > 40) break; }
    eq((await apiGet('/pending')).events.length, 0, 'còn chờ xác nhận');
    await q.goto(B + '/q/' + MH1); await q.waitForURL('**/xem/**');
    has(flat(await q.innerText('body')), /H06/);
    const html = await q.content();
    for (const re of [/Vựa Tư/, /mua hộ/i, /hoa hồng/i, /trả thay/i, /Thành tiền/, /190\.000/, /3\.800\.000/, /Lái Sáu/]) hasNot(html, re, 'trang công khai lộ');
    const lot = (await apiGet('/lots?status=&limit=100')).lots.find((x) => x.code === MH1);
    must(lot, 'không tìm thấy lô ' + MH1);
    const js = JSON.stringify(await apiGet(`/export/${lot.id}.json`));
    // Tên Vựa Tư chỉ được có ở vai trò người ghi việc "Nhập vựa" của chính vựa, không có ở vai trò bên nhờ mua hay bên trả tiền.
    for (const k of ['"muaHo"', '"hhGia"', '"hoaHong"', '"traThay"', '"nguoiTra"', '"nguoiNhan"', '"gia"', '"tien"']) must(!js.includes(k), 'tệp JSON có ' + k);
    return 'trang công khai và tệp JSON chỉ có mã hộ, kg, các khâu';
  });

  // ================================================================== 17. XUẤT DỮ LIỆU, TẮT NGƯỜI DÙNG
  sec('17. Xuất dữ liệu, tắt người dùng, đổi đường dẫn');
  await step('Tệp JSON, CSV của thùng 1 và Excel các lần ghi: không có giá, tiền, tỉ giá', async () => {
    const js = JSON.stringify(await apiGet(`/export/${boxes[0].id}.json`));
    for (const k of ['"gia"', '"tien"', '"tienVnd"', '"loaiTien"', '"tiGia"', '"daTra"', '"traNgay"', '"nguoiTra"', '"nguoiNhan"']) must(!js.includes(k), 'tệp JSON có ' + k);
    const csv = await (await a.request.get(`${B}/api/export/${boxes[0].id}.csv`)).text();
    hasNot(csv, /gia=|tien=|tiGia=|nguoiTra=|260000|25500/, 'CSV lộ tiền');
    const ck = (await apiGet(`/export/${boxes[0].id}.json`)).kiemTra;
    const xl = await a.request.get(`${B}/api/export-excel?from=${yest}&to=${today}`);
    eq(xl.status(), 200, 'tải Excel lần ghi');
    // Đọc từng ô của tệp Excel: không được có nhãn hay số liệu tiền.
    const wb = new (require('exceljs')).Workbook();
    await wb.xlsx.load(await xl.body());
    let cells = 0; const lo = [];
    wb.eachSheet((ws) => ws.eachRow((row) => row.eachCell((c) => { cells++; const t = String(c.text || ''); if (/Giá|Thành tiền|Tỉ giá|Loại tiền|đã trả|Trả tiền|nguoiTra|nguoiNhan|tienVnd|loaiTien|tiGia|traNgay|daTra|260000|25500/.test(t)) lo.push(t.slice(0, 80)); })));
    must(cells > 50, 'tệp Excel lần ghi gần như trống');
    must(!lo.length, 'Excel lần ghi lộ tiền: ' + lo.slice(0, 3).join(' | '));
    return `Excel ${cells} ô không có tiền · kiểm thông tin tối thiểu: đạt ${ck.filter((x) => x.dat).length}/${ck.length}` + (ck.some((x) => !x.dat) ? ' · thiếu: ' + ck.filter((x) => !x.dat).map((x) => x.muc).join('; ') : '');
  });
  await step('Tắt người dùng Lái Sáu: lái không ghi tiếp được, dữ liệu cũ vẫn giữ', async () => {
    await l.goto(B + '/app/tao'); await l.waitForSelector('#fields [name=kg]');
    await fillF(l, { tuHo: 'H05', kg: '3', gia: '', });
    await a.goto(B + '/app/nguoi'); await a.waitForSelector('[data-act]');
    await a.locator('tr', { hasText: 'Lái Sáu' }).locator('[data-act]').click();
    await a.click('dialog [data-ok]'); await a.waitForTimeout(500);
    const t = await toastOf(l, () => l.click('#save'));
    const n = (await money('')).rows.filter((x) => x.nguoiTra === 'Lái Sáu').length;
    eq(n, 3, 'các lần lái tự mua vẫn còn');
    await l.goto(links['Lái Sáu']); await l.waitForLoadState('networkidle');
    const page = flat(await l.innerText('body'));
    hasNot(page, /Chào Lái Sáu/, 'người dùng đã tắt vẫn vào được');
    return `khi bấm lưu: "${t}" · mở lại đường dẫn: "${page.slice(0, 90)}"`;
  });
  await step('Đổi đường dẫn của Tài xế Ba: đường dẫn cũ hết dùng, đường dẫn mới vào được', async () => {
    await a.goto(B + '/app/nguoi'); await a.waitForSelector('[data-relink]');
    await a.locator('tr', { hasText: 'Tài xế Ba' }).locator('[data-relink]').click();
    await a.click('dialog [data-ok]');
    await a.waitForSelector('dialog textarea#msg');
    const nl = (await a.inputValue('dialog textarea#msg')).match(/http\S+/)[0];
    await a.click('dialog button:has-text("Đóng")');
    must(nl !== links['Tài xế Ba'], 'đường dẫn không đổi');
    const x2 = await phone(b, 'tài xế (đường dẫn cũ)', null);
    await x2.p.goto(links['Tài xế Ba']); await x2.p.waitForLoadState('networkidle');
    const old = flat(await x2.p.innerText('body'));
    hasNot(old, /Chào Tài xế Ba/, 'đường dẫn cũ vẫn vào được');
    await x2.p.goto(nl); await x2.p.waitForSelector('.home .hello');
    has(flat(await x2.p.innerText('.home')), /Chào Tài xế Ba/);
    return 'đường dẫn cũ: "' + old.slice(0, 70) + '"';
  });
  await step('Tài xế đang mở app bằng đường dẫn cũ bấm lưu: app báo rõ, không mất lần ghi im lặng', async () => {
    const p = xe.p;
    await p.goto(B + '/app/ghi/' + boxes[3].code); await p.waitForSelector('#main');
    return flat(await p.innerText('#main')).slice(0, 120);
  });

  // ================================================================== kết quả
  const fail = results.filter((r) => !r.ok);
  console.log(`\n=== KẾT QUẢ: ${results.length - fail.length}/${results.length} bước đạt, ${fail.length} bước lỗi`);
  for (const r of fail) console.log('  LỖI: [' + r.section + '] ' + r.name + ' — ' + r.note);
  console.log('Lỗi trên bảng điều khiển trình duyệt:', errs.length ? errs : 'không có');
  fs.writeFileSync(OUT + 'ket-qua.json', JSON.stringify({ at: new Date().toISOString(), results, errs, links, codes: { L1, L2, L3, LM, LV, boxes: boxes.map((x) => x.code), phieu } }, null, 2));
  await b.close();
})().catch((e) => { console.error('KỊCH BẢN DỪNG:', e); process.exit(1); });
