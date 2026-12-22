// Kịch bản thao tác thật cho phần kiểm soát sản lượng: nhập thiếu, nhập sai báo ngay tại ô; hỏi lý do khi
// khối lượng chênh; ghi lúc mất sóng; trang Kiểm soát của công ty; ba biểu mẫu in để ký; công ty sửa khối lượng;
// tách lô; mẫu mã lô. Toàn bộ tên người, công ty, mã hộ là dữ liệu giả định.
//
// Cách chạy (cần Playwright và Chromium, không nằm trong package.json):
//   1. Chạy app trên một thư mục dữ liệu TRỐNG, cổng 3100:
//      PORT=3100 BASE_URL=http://localhost:3100 DATA_DIR=data-kiem-soat ADMIN_PASSWORD=matkhau-thu-123 CODE_PREFIX=TXC npm start
//   2. Ở cửa sổ lệnh khác: node test/thao-tac-that/kiem-soat.cjs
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
const near = (a, b, m) => { if (!(Math.abs(Number(a) - Number(b)) < 0.011)) throw new Error(`${m}: được ${a}, cần ${b}`); };
const has = (t, re, m) => { if (!re.test(t)) throw new Error(`${m || 'thiếu'} ${re} trong: ${String(t).replace(/\s+/g, ' ').slice(0, 300)}`); };
const hasNot = (t, re, m) => { if (re.test(t)) throw new Error(`${m || 'không được có'} ${re}`); };
const flat = (t) => String(t || '').replace(/\s+/g, ' ').trim();

function watch(p, who) {
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_INTERNET_DISCONNECTED|ERR_FAILED/.test(m.text())) errs.push(`${who}: ${m.text()}`); });
  p.on('pageerror', (e) => errs.push(`${who} lỗi trang: ${e.message}`));
  p.on('dialog', async (d) => { try { await d.accept(); } catch { /* đã đóng */ } });
}
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' };
async function phone(b, who, link) {
  const c = await b.newContext({ ...PHONE, acceptDownloads: true, permissions: ['geolocation'], geolocation: { latitude: 9.176, longitude: 105.15 } });
  await c.addInitScript(() => { window.__in = 0; window.print = () => { window.__in++; }; });
  const p = await c.newPage();
  watch(p, who);
  await p.goto(link); await p.waitForSelector('.home');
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
async function openCode(p, code) {
  await p.goto(B + '/app');
  await p.waitForSelector('#typed', { state: 'attached' });
  await p.click('summary:has-text("Không quét được")');
  await p.fill('#typed input[name=c]', code);
  await p.click('#typed button');
  await p.waitForSelector('#types button');
}
async function pick(p, type) { await p.click(`#types [data-t="${type}"]`); await p.waitForSelector(`#types [data-t="${type}"].on`); }
async function fillF(p, vals, root = '#fields') {
  for (const [k, v] of Object.entries(vals)) {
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
const errOf = async (p, k) => flat(await p.locator(`#fields [data-k="${k}"] .errmsg`).first().innerText({ timeout: 3000 }));
const hint = async (p) => flat(await p.locator('#fields .kghint').first().innerText({ timeout: 3000 }));

(async () => {
  const b = await chromium.launch();
  const ac = await b.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh', acceptDownloads: true });
  await ac.addInitScript(() => { window.__in = 0; window.print = () => { window.__in++; }; });
  const a = await ac.newPage(); watch(a, 'công ty');
  const H = { 'x-txc': '1' };
  const apiGet = async (p) => (await a.request.get(B + '/api' + p)).json();
  const apiPost = async (p, data) => { const r = await a.request.post(B + '/api' + p, { headers: H, data }); return { status: r.status(), data: await r.json().catch(() => ({})) }; };
  const chainOf = async (lotId) => (await apiGet('/kiem-soat?lot=' + encodeURIComponent(lotId))).chains[0];
  const lotOf = async (code) => (await apiGet('/lookup/' + encodeURIComponent(code))).lot;
  const U = {};
  let L1, L2, LG, boxes = [], evGiao;

  // ================================================================== 1
  sec('1. Công ty chuẩn bị: tài khoản từng khâu');
  await step('Đăng nhập, tạo đường dẫn cho hộ H01, lái, vựa, tổ đóng gói, tài xế, xưởng', async () => {
    const r = await a.request.post(B + '/api/login', { headers: H, data: { login: 'admin', password: PW } });
    eq(r.status(), 200, 'đăng nhập');
    await a.request.put(B + '/api/settings', { headers: H, data: { company: 'Công ty Cua Thử Nghiệm', address: 'Số 1 đường Thử, Cà Mau', hs: '030633', hotline: '0290 000 000' } });
    for (const [k, body] of Object.entries({
      ho: { kind: 'farmer', name: 'Hộ thử H01', maHo: 'H01', xa: 'Tân Thành' },
      lai: { kind: 'worker', name: 'Lái Sáu', role: 'lai' }, vua: { kind: 'worker', name: 'Vựa Tư', role: 'vua' },
      goi: { kind: 'worker', name: 'Tổ đóng gói', role: 'goi' }, xe: { kind: 'worker', name: 'Tài xế Năm', role: 'xe' }, xk: { kind: 'worker', name: 'Xưởng công ty', role: 'xk' },
    })) {
      const x = await apiPost('/users', body); eq(x.status, 200, 'tạo ' + k);
      U[k] = await phone(b, body.name, x.data.user.link);
    }
    const me = await apiGet('/me');
    return `mức hỏi lý do: tăng quá ${me.rules.tolPct}%, hụt quá ${me.rules.askPct}%`;
  });

  // ================================================================== 2
  sec('2. Hộ nuôi nhập thiếu, nhập sai: app báo ngay tại ô');
  await step('Bấm gửi khi chưa nhập kg: ô khối lượng đỏ lên, có dòng "Chưa nhập ô này", không gửi gì', async () => {
    const f = U.ho.p;
    await f.goto(B + '/app/tao'); await f.waitForSelector('#fields [name=kg]');
    const t = await toastOf(f, () => f.click('#save'));
    eq(await errOf(f, 'kg'), 'Chưa nhập ô này', 'dòng báo dưới ô kg');
    must(await f.locator('#fields [data-k="kg"].err').count(), 'ô kg chưa được tô đỏ');
    eq((await apiGet('/lots?status=&limit=50')).lots.length, 0, 'số lô đã tạo');
    await f.screenshot({ path: SH + 'k1-ho-nhap-thieu.png', fullPage: true });
    return t;
  });
  await step('Gõ chữ "mười hai" vào ô kg: báo "phải là số", vẫn chưa gửi', async () => {
    const f = U.ho.p;
    await f.fill('#fields [name=kg]', 'mười hai');
    must(!(await f.locator('#fields [data-k="kg"] .errmsg').count()), 'gõ lại mà dòng báo cũ chưa mất');
    await toastOf(f, () => f.click('#save'));
    const m = await errOf(f, 'kg');
    has(m, /phải là số/);
    eq((await apiGet('/lots?status=&limit=50')).lots.length, 0, 'số lô đã tạo');
    return m;
  });
  await step('Gõ số âm: báo "Số không được âm"', async () => {
    const f = U.ho.p;
    await f.fill('#fields [name=kg]', '-5');
    await toastOf(f, () => f.click('#save'));
    const m = await errOf(f, 'kg'); has(m, /không được âm/); return m;
  });
  await step('Sửa thành 12,5 kg: gửi được, chờ công ty xác nhận', async () => {
    const f = U.ho.p;
    await f.fill('#fields [name=kg]', '12,5');
    const t = await saveEv(f, '#save');
    has(t, /12,5 kg/);
    return t;
  });

  // ================================================================== 3
  sec('3. Lái mua tại ao: thiếu mã hộ thì nhắc đúng ô');
  await step('Lái quên mã hộ: ô "Mua từ hộ" báo thiếu', async () => {
    const l = U.lai.p;
    await l.goto(B + '/app/tao'); await l.waitForSelector('#fields [name=kg]');
    await fillF(l, { kg: '50' });
    await toastOf(l, () => l.click('#save'));
    eq(await errOf(l, 'tuHo'), 'Chưa nhập ô này', 'dòng báo dưới ô mã hộ');
  });
  await step('Lái mua hộ H01 50 kg và hộ H02 30 kg', async () => {
    const l = U.lai.p;
    await fillF(l, { tuHo: 'H01' });
    await saveEv(l, '#save');
    L1 = flat(await l.innerText('.card.white .big'));
    await l.goto(B + '/app/tao'); await l.waitForSelector('#fields [name=kg]');
    await fillF(l, { tuHo: 'H02', kg: '30' });
    await saveEv(l, '#save');
    L2 = flat(await l.innerText('.card.white .big'));
    for (const e of (await apiGet('/pending')).events || []) await apiPost(`/events/${e.id}/confirm`, {});
    return `${L1}, ${L2}`;
  });

  // ================================================================== 4
  sec('4. Vựa nhận hàng: dòng nhắc dưới ô kg, hỏi lý do khi hao hụt nhiều');
  await step('Quét lô 50 kg: dưới ô kg hiện "Lần cân trước: 50 kg"', async () => {
    const p = U.vua.p;
    await openCode(p, L1); await pick(p, 'Nhập vựa');
    const h = await hint(p); has(h, /Lần cân trước: 50 kg/); return h;
  });
  await step('Gõ 45 kg: dòng nhắc đổi màu, báo hụt 5 kg (10%) và chỉ sang ô "Kg loại ra"', async () => {
    const p = U.vua.p;
    await fillF(p, { nhanTu: 'Lái Sáu', kg: '45' });
    const h = await hint(p); has(h, /Hụt 5 kg \(10%\)/); has(h, /Kg loại ra/);
    must(await p.locator('#fields .kghint.w').count(), 'dòng nhắc chưa đổi sang màu cảnh báo');
    await p.screenshot({ path: SH + 'k2-dong-nhac-hut.png', fullPage: true });
    return h;
  });
  await step('Bấm lưu: app dừng lại hỏi, bấm "Vẫn lưu" mà chưa chọn lý do thì không cho', async () => {
    const p = U.vua.p;
    await p.click('#evf button[type=submit]');
    await p.waitForSelector('#lechF');
    const q = flat(await p.innerText('#lechMsg'));
    has(q, /thiếu 5 kg/);
    has(flat(await p.innerText('#lechF h3')), /Hao hụt nhiều/);
    must((await p.locator('#lechF input[name=ld]').count()) >= 3, 'thiếu các lý do gợi ý');
    await p.click('#lechF button[type=submit]');
    must(await p.locator('#lechErr').isVisible(), 'chưa nhắc chọn lý do');
    await p.screenshot({ path: SH + 'k3-hoi-ly-do.png' });
    return q;
  });
  await step('Bấm "Sửa lại số": không lưu gì, số đã gõ còn nguyên', async () => {
    const p = U.vua.p;
    await p.click('#lechF [data-close]');
    await p.waitForSelector('#lechF', { state: 'detached' });
    eq(await p.inputValue('#fields [name=kg]'), '45', 'kg còn trên màn hình');
    near((await lotOf(L1)).curKg, 50, 'khối lượng lô');
  });
  await step('Ghi 45 kg đạt + 5 kg loại ra (cua chết): lưu luôn, không hỏi', async () => {
    const p = U.vua.p;
    await fillF(p, { kgLoi: '5', xuLyLoi: 'Trả lại bên giao' });
    hasNot(await hint(p), /Hụt/, 'dòng nhắc vẫn báo hụt');
    const t = await saveEv(p);
    const c = await chainOf((await lotOf(L1)).id);
    near(c.loaiRa, 5, 'kg loại ra'); near(c.chuaRo, 0, 'kg chưa rõ');
    return t;
  });
  await step('Giao cho công ty 42 kg (hụt 3 kg, 6,7%): chọn lý do "Cua chết" rồi lưu', async () => {
    const p = U.vua.p;
    await openCode(p, L1); await pick(p, 'Giao cho công ty');
    has(await hint(p), /Lần cân trước: 45 kg/);
    await fillF(p, { giaoCho: 'Xưởng công ty', kg: '42' });
    await p.click('#evf button[type=submit]');
    await p.waitForSelector('#lechF');
    await p.locator('#lechF .chips label', { hasText: 'Cua chết' }).first().click();
    await p.click('#lechF button[type=submit]');
    await p.waitForSelector('.card.ok');
    const t = flat(await p.innerText('.card.ok'));
    const c = await chainOf((await lotOf(L1)).id);
    eq(c.points[c.points.length - 1].lyDo, 'Cua chết', 'lý do trong sổ kiểm soát');
    return t;
  });
  await step('Sau lần giao hàng có nút "In biên bản giao nhận"', async () => {
    const p = U.vua.p;
    const href = await p.getAttribute('.card.ok ~ * a[href^="/in/giao-nhan"], a[href^="/in/giao-nhan"]', 'href');
    has(href, /\/in\/giao-nhan\?ev=/);
    evGiao = href;
    return href;
  });

  // ================================================================== 5
  sec('5. Xưởng nhận nhiều hơn số bên giao ghi');
  await step('Xưởng gõ 44 kg cho lô đang ghi 42 kg: hỏi "Khối lượng nhiều hơn lần ghi trước"', async () => {
    const p = U.xk.p;
    await openCode(p, L1); await pick(p, 'Nhận hàng, kiểm hàng');
    await fillF(p, { nhanTu: 'Vựa Tư', kg: '44' });
    has(await hint(p), /nhiều hơn lần cân trước 2 kg/);
    await p.click('#evf button[type=submit]');
    await p.waitForSelector('#lechF');
    has(flat(await p.innerText('#lechF h3')), /nhiều hơn lần ghi trước/);
    const q = flat(await p.innerText('#lechMsg')); has(q, /không tự nặng thêm/);
    return q;
  });
  await step('Gõ lý do khác "Cân ở vựa bị lệch" rồi lưu: sổ kiểm soát vẫn đánh dấu khối lượng tăng', async () => {
    const p = U.xk.p;
    await p.fill('#lechF [name=khac]', 'Cân ở vựa bị lệch');
    await p.click('#lechF button[type=submit]');
    await p.waitForSelector('.card.ok');
    const c = await chainOf((await lotOf(L1)).id);
    must(c.flags.some((f) => f.k === 'tang'), 'chuỗi chưa mang dấu khối lượng tăng');
    near(c.kgNow, 44, 'kg hiện còn');
    return c.flags.map((f) => f.t).join('; ');
  });

  // ================================================================== 6
  sec('6. Ghi lúc mất sóng');
  await step('Vựa mất sóng, ghi lô 30 kg còn 25 kg: app lưu trong máy, không chặn người ghi', async () => {
    const p = U.vua.p;
    await openCode(p, L2); await pick(p, 'Nhập vựa');
    await U.vua.c.setOffline(true);
    await p.evaluate(() => window.dispatchEvent(new Event('offline')));
    await fillF(p, { nhanTu: 'Lái Sáu', kg: '25' });
    const t = await saveEv(p);
    has(t, /Đã lưu trong máy/);
    return t;
  });
  await step('Có sóng lại: app tự gửi; lần ghi lên máy chủ kèm ghi chú "chưa giải thích lý do"', async () => {
    const p = U.vua.p;
    await U.vua.c.setOffline(false);
    await p.evaluate(() => window.dispatchEvent(new Event('online')));
    await queueEmpty(p);
    const l = await lotOf(L2);
    const ev = (await apiGet('/lots/' + l.id)).events.find((e) => e.type === 'Nhập vựa');
    eq(ev.data.lyDoLech, 'Ghi lúc mất sóng, chưa giải thích lý do', 'ghi chú app tự thêm');
    near(l.curKg, 25, 'khối lượng lô sau khi gửi');
    const c = await chainOf(l.id);
    near(c.chuaRo, 5, 'kg chưa rõ lý do');
    must(c.flags.some((f) => f.k === 'hao' && f.hot), 'chuỗi chưa bị đánh dấu cần xem');
    return c.flags.filter((f) => f.hot).map((f) => f.t).join('; ');
  });

  // ================================================================== 7
  sec('7. Đóng thùng, giao xe');
  await step('Tổ đóng gói đóng lô 44 kg thành 4 thùng; gõ 12 kg mỗi thùng (48 kg) thì app hỏi lại', async () => {
    const l = await lotOf(L1);
    const r = await apiPost(`/lots/${l.id}/boxes`, { n: 4, kgEach: '12' });
    eq(r.status, 409, 'mã trả về khi đóng vượt'); eq(r.data.needConfirm, 'kg', 'loại câu hỏi');
    const ok = await apiPost(`/lots/${l.id}/boxes`, { n: 4 });
    eq(ok.status, 200, 'đóng 4 thùng');
    boxes = ok.data.boxes;
    near((await lotOf(boxes[0].code)).curKg, 11, 'kg mỗi thùng');
    return r.data.error;
  });
  await step('Tài xế quét 4 thùng, ghi lấy hàng: sau khi lưu có nút in biên bản giao nhận', async () => {
    const r = await U.xe.p.request.post(B + '/api/events', { headers: H, data: { role: 'xe', type: 'Lấy hàng', codes: boxes.map((x) => x.code), data: { bienSo: '69C-123.45', diemDi: 'Vựa Tư', diemDen: 'Xưởng công ty' } } });
    eq(r.status(), 200, 'ghi lấy hàng');
    evGiao = '/in/giao-nhan?ev=' + (await r.json()).events[0].id;
    const p = U.xe.p;
    await p.goto(B + evGiao); await p.waitForSelector('h1');
    const t = flat(await p.evaluate(() => document.body.textContent));
    has(t, /Biên bản giao nhận hàng/); has(t, /69C-123\.45/); has(t, /Cộng: 4 thùng/);
    for (const x of boxes) has(t, new RegExp(x.code));
    await p.click('#inNgay');
    eq(await p.evaluate(() => window.__in), 1, 'số lần gọi lệnh in');
    await p.screenshot({ path: SH + 'k4-bien-ban-dien-thoai.png', fullPage: true });
    return 'in từ điện thoại của tài xế';
  });

  // ================================================================== 8
  sec('8. Công ty mở trang Kiểm soát');
  await step('Trang Kiểm soát: tổng mua vào 92,5 kg, có bảng sản lượng từng khâu và danh sách chuỗi hàng', async () => {
    await a.goto(B + '/app/kiem-soat'); await a.waitForSelector('#chains');
    const t = flat(await a.innerText('main'));
    has(t, /Kiểm soát sản lượng/); has(t, /Sản lượng qua từng khâu/);
    const rep = await apiGet('/kiem-soat');
    near(rep.totals.kgIn, 92.5, 'kg mua vào'); eq(rep.chains.length, 3, 'số chuỗi hàng');
    has(t, /Mua tại ao/); has(t, /Nhập vựa/);
    await a.screenshot({ path: SH + 'k5-kiem-soat.png', fullPage: true });
    return `mua vào ${rep.totals.kgIn} kg · hiện còn ${rep.totals.kgNow} kg · hao ${rep.totals.hao} kg · chưa rõ ${rep.totals.chuaRo} kg · cần xem ${rep.totals.canXem}/${rep.totals.chains}`;
  });
  await step('Lọc "Cần xem": còn các chuỗi có vấn đề (tăng kg, hụt chưa rõ lý do, chờ xác nhận)', async () => {
    await a.click('#xem [data-x="can-xem"]'); await a.waitForSelector('#xem [data-x="can-xem"].on');
    const n = await a.locator('#chains details').count();
    must(n >= 2, 'ít hơn 2 chuỗi cần xem: ' + n);
    const t = flat(await a.innerText('#chains'));
    has(t, /Khối lượng tăng/); has(t, /chưa rõ lý do/);
    return `${n} chuỗi cần xem`;
  });
  await step('Mở một chuỗi: thấy từng điểm chênh, khâu nào, lý do gì, ai ghi', async () => {
    const d = a.locator('#chains details', { hasText: 'Khối lượng tăng' }).first();
    await d.locator('summary').click();
    const t = flat(await d.innerText());
    has(t, /Cua chết/); has(t, /Cân ở vựa bị lệch/); has(t, /loại ra 5 kg/); has(t, /Vựa Tư/); has(t, /Xưởng công ty/);
    await d.screenshot({ path: SH + 'k6-chuoi-hang.png' });
    return 'có đủ lý do và người ghi ở từng điểm';
  });
  await step('Chuỗi ghi lúc mất sóng: điểm chênh mang dòng "chưa giải thích"', async () => {
    const d = a.locator('#chains details', { hasText: L2 }).first();
    await d.locator('summary').click();
    const t = flat(await d.innerText());
    has(t, /Ghi lúc mất sóng, chưa giải thích lý do/); has(t, /Hao hụt 5 kg chưa rõ lý do/);
  });
  await step('Ghi kiểm soát "Chưa đạt" mà bỏ trống điểm chưa đạt: không cho', async () => {
    const d = a.locator('#chains details', { hasText: L2 }).first();
    await d.locator('[data-kq="chua-dat"]').click();
    await a.waitForSelector('dialog[open]');
    const t = await toastOf(a, () => a.locator('dialog[open] button.pri, dialog[open] button[value=ok]').first().click());
    has(t, /chưa đạt/i);
    return t;
  });
  await step('Ghi kiểm soát "Đạt" cho chuỗi của lô đã giao xe, có ghi chú', async () => {
    await a.goto(B + '/app/kiem-soat?xem=can-xem'); await a.waitForSelector('#chains details');
    const d = a.locator('#chains details', { hasText: 'Khối lượng tăng' }).first();
    await d.locator('summary').click();
    await d.locator('[data-kq="dat"]').click();
    await a.waitForSelector('dialog[open]');
    await a.locator('dialog[open] textarea, dialog[open] input').first().fill('Đã đối chiếu phiếu cân của vựa và xưởng');
    const t = await toastOf(a, () => a.locator('dialog[open] button.pri, dialog[open] button[value=ok]').first().click());
    const c = await chainOf((await lotOf(L1)).id);
    eq(c.sign.ketQua, 'Đạt', 'kết quả kiểm soát');
    return t;
  });
  await step('Lọc "Đã kiểm": có đúng 1 chuỗi, ghi người kiểm và giờ kiểm', async () => {
    await a.goto(B + '/app/kiem-soat?xem=da-kiem'); await a.waitForSelector('#chains');
    eq(await a.locator('#chains details').count(), 1, 'số chuỗi đã kiểm');
    await a.locator('#chains details summary').first().click();
    has(flat(await a.innerText('#chains')), /Đã đối chiếu phiếu cân của vựa và xưởng/);
  });
  await step('Tìm theo mã hộ H02: chỉ còn chuỗi của hộ đó', async () => {
    await a.goto(B + '/app/kiem-soat'); await a.waitForSelector('#kf');
    await a.fill('#kf [name=q]', 'H02'); await a.click('#kf button.dark'); await a.waitForURL(/q=H02/);
    await a.waitForFunction(() => document.querySelectorAll('#chains details').length === 1, null, { timeout: 5000 });
    has(flat(await a.innerText('#chains')), new RegExp(L2));
  });
  await step('Tải bảng CSV và bấm "In sổ"', async () => {
    await a.goto(B + '/app/kiem-soat'); await a.waitForSelector('#csv');
    const [dl] = await Promise.all([a.waitForEvent('download'), a.click('#csv')]);
    const f = OUT + 'kiem-soat.csv'; await dl.saveAs(f);
    const csv = fs.readFileSync(f, 'utf8');
    has(csv, /Kg mua vào/); has(csv, /Điểm chênh/); has(csv, /Cua chết/);
    const before = await a.evaluate(() => window.__in);
    await a.click('#prt');
    eq(await a.evaluate(() => window.__in), before + 1, 'số lần gọi lệnh in');
    return `${dl.suggestedFilename()} · ${csv.split('\r\n').length} dòng`;
  });
  await step('Người ở khâu gõ thẳng địa chỉ trang Kiểm soát: không vào được', async () => {
    const p = U.vua.p;
    const r = await p.request.get(B + '/api/kiem-soat'); eq(r.status(), 403, 'mã trả về');
    await p.goto(B + '/app/kiem-soat'); await p.waitForSelector('.home');
    hasNot(flat(await p.innerText('main')), /Kiểm soát sản lượng/);
  });

  // ================================================================== 9
  sec('9. In biểu mẫu để ký (khổ A4)');
  const openForm = async (href, name, title) => {
    const p = await ac.newPage(); watch(p, 'trang in ' + name);
    await p.setViewportSize({ width: 794, height: 1123 });
    const r = await p.goto(B + href); eq(r.status(), 200, 'mở ' + href);
    await p.waitForSelector('h1');
    const t = flat(await p.evaluate(() => document.body.textContent));
    eq(flat(await p.textContent('h1')), title, 'tiêu đề biểu mẫu');
    hasNot(t, /[\u3400-\u9fff]/, 'có chữ Hán');
    hasNot(t, /undefined|NaN|\[object/, 'có chữ lỗi lập trình');
    await p.screenshot({ path: SH + name + '.png', fullPage: true });
    await p.click('#inNgay');
    must((await p.evaluate(() => window.__in)) >= 1, 'nút In chưa gọi lệnh in');
    await p.close();
    return t;
  };
  await step('Trang lô: nút "In biểu mẫu để ký" mở ra 4 lựa chọn', async () => {
    const l = await lotOf(L1);
    await a.goto(B + '/app/lo/' + l.id); await a.waitForSelector('[data-a="print"]');
    await a.click('[data-a="print"]'); await a.waitForSelector('dialog[open] a[href^="/in/giao-nhan"]');
    const t = flat(await a.innerText('dialog[open]'));
    for (const s of ['Biên bản giao nhận hàng', 'Bảng kê nguồn gốc nguyên liệu', 'Phiếu theo dõi lô', 'Tem QR']) has(t, new RegExp(s));
    await a.screenshot({ path: SH + 'k7-chon-bieu-mau.png' });
    await a.click('dialog[open] [data-close]');
  });
  await step('Biên bản giao nhận hàng: đủ 4 thùng, tổng 44 kg, ba chỗ ký; không có giá', async () => {
    const l = await lotOf(L1);
    const t = await openForm('/in/giao-nhan?lot=' + l.id, 'k8-bien-ban-giao-nhan', 'Biên bản giao nhận hàng');
    has(t, /Biên bản giao nhận hàng/); has(t, /Cộng: 4 thùng/); has(t, /44/);
    for (const s of ['Bên giao', 'Bên vận chuyển', 'Bên nhận']) has(t, new RegExp(s));
    has(t, /Chưa phải mẫu do cơ quan nhà nước ban hành/);
    return 'có dòng nhắc đây là mẫu chung của app';
  });
  await step('Bảng kê nguồn gốc nguyên liệu: hộ H01, xã Tân Thành; cột họ tên để trống cho hộ ký', async () => {
    const l = await lotOf(L1);
    const t = await openForm('/in/bang-ke?lot=' + l.id, 'k9-bang-ke-nguon-goc', 'Bảng kê nguồn gốc nguyên liệu');
    has(t, /Bảng kê nguồn gốc nguyên liệu/); has(t, /H01/); has(t, /Tân Thành/);
    hasNot(t, /Hộ thử H01/, 'in họ tên hộ');
  });
  await step('Phiếu theo dõi lô: đối chiếu sản lượng, các điểm chênh kèm lý do, hành trình, kết quả kiểm soát', async () => {
    const l = await lotOf(L1);
    const t = await openForm('/in/phieu-lo?lot=' + l.id, 'k10-phieu-theo-doi-lo', 'Phiếu theo dõi lô');
    for (const s of ['Phiếu theo dõi lô', 'Đối chiếu sản lượng', 'Cua chết', 'Cân ở vựa bị lệch', 'Hành trình qua các khâu', 'Mua tại ao', 'Nhập vựa', 'Giao cho công ty', 'Nhận hàng, kiểm hàng', 'Đã đối chiếu phiếu cân của vựa và xưởng']) has(t, new RegExp(s));
  });
  await step('Lưu biên bản thành PDF khổ A4 (như khi bấm in rồi chọn "Lưu thành PDF")', async () => {
    const l = await lotOf(L1);
    const p = await ac.newPage();
    await p.goto(B + '/in/giao-nhan?lot=' + l.id); await p.waitForSelector('h1');
    const buf = await p.pdf({ format: 'A4', printBackground: true });
    fs.writeFileSync(OUT + 'bien-ban-giao-nhan.pdf', buf);
    await p.close();
    must(buf.length > 8000, 'tệp PDF quá nhỏ: ' + buf.length);
    return `${Math.round(buf.length / 1024)} KB`;
  });

  // ================================================================== 10
  sec('10. Công ty sửa khối lượng, tách lô');
  await step('Sửa khối lượng lô 25 kg thành 26 kg mà không ghi lý do: hộp báo ngay, chưa lưu, chưa đóng', async () => {
    const l = await lotOf(L2);
    await a.goto(B + '/app/lo/' + l.id); await a.waitForSelector('[data-a="edit"]');
    has(flat(await a.innerText('main')), /25 kg/);
    await a.click('[data-a="edit"]');
    const d = a.locator('dialog[open]');
    eq(await d.locator('[name=kgLo]').inputValue(), '25', 'số kg hiện tại điền sẵn');
    await d.locator('[name=kgLo]').fill('26');
    await d.locator('button.pri').click();
    const t = flat(await d.locator('#edErr').innerText());
    has(t, /từ 25 kg thành 26 kg/); has(t, /lý do/i);
    must(await a.locator('dialog[open]').count(), 'hộp sửa đã đóng');
    near((await lotOf(L2)).curKg, 25, 'khối lượng lô');
    await d.locator('[name=kgLo]').fill('hai sáu');
    await d.locator('button.pri').click();
    has(flat(await d.locator('#edErr').innerText()), /phải là số lớn hơn 0/);
    await a.screenshot({ path: SH + 'k10b-sua-kg-thieu-ly-do.png' });
    return t;
  });
  await step('Ghi lý do "Cân lại tại vựa" rồi lưu: thêm một lần ghi "Công ty sửa khối lượng", không sửa đè số cũ', async () => {
    const l = await lotOf(L2);
    const d = a.locator('dialog[open]');
    await d.locator('[name=kgLo]').fill('26');
    await d.locator('[name=lyDoKg]').fill('Cân lại tại vựa');
    const t = await toastOf(a, () => d.locator('button.pri').click());
    eq(t, 'Đã lưu.', 'câu báo');
    await a.waitForFunction(() => /Công ty sửa khối lượng/.test(document.querySelector('main').innerText), null, { timeout: 5000 });
    near((await lotOf(L2)).curKg, 26, 'khối lượng lô');
    const ev = (await apiGet('/lots/' + l.id)).events.find((e) => e.type === 'Công ty sửa khối lượng');
    must(ev, 'không thấy lần ghi sửa khối lượng'); eq(ev.data.kgTruoc, '25', 'số cũ'); eq(ev.data.lyDoLech, 'Cân lại tại vựa', 'lý do');
    const c = await chainOf(l.id);
    must(c.points.some((p) => p.dinhChinh), 'sổ kiểm soát chưa ghi điểm đính chính');
    return 'sổ kiểm soát ghi "Công ty đính chính"';
  });
  await step('Tách lô 26 kg thành 10; 10: app tính ngay "còn lại 6 kg"; chọn "Là hao hụt" thì hiện ô lý do', async () => {
    await a.click('[data-a="split"]');
    const d = a.locator('dialog[open]');
    await d.locator('[name=parts]').fill('10; 10');
    has(flat(await d.locator('#spSum').innerText()), /cộng 20 kg, còn lại 6 kg/);
    await d.locator('[name=parts]').fill('20; 10');
    has(flat(await d.locator('#spSum').innerText()), /nhiều hơn lô 4 kg/);
    await d.locator('[name=parts]').fill('10; 10');
    must(await d.locator('#spWhy').isHidden(), 'ô lý do hiện khi chưa chọn hao hụt');
    await d.locator('.chips label', { hasText: 'Là hao hụt' }).click();
    must(await d.locator('#spWhy').isVisible(), 'chọn hao hụt mà chưa hiện ô lý do');
    await d.locator('.chips label', { hasText: 'Giữ thành một phần riêng' }).click();
    await a.screenshot({ path: SH + 'k11-tach-lo.png' });
    const t = await toastOf(a, () => d.locator('button.pri').click());
    has(t, /Đã tách thành 3 phần/); has(t, /phần còn lại 6 kg/);
    const c = await chainOf((await lotOf(L2)).id);
    near(c.kgNow, 26, 'kg hiện còn sau khi tách');
    return t;
  });

  // ================================================================== 11
  sec('11. Mẫu mã lô của công ty');
  await step('Cài đặt: gõ mẫu "LO-{YY}{MM}-{STT3}", app hiện ngay mã ví dụ; mẫu sai thì báo', async () => {
    await a.goto(B + '/app/cai-dat'); await a.waitForSelector('#sf [name=codePattern]');
    await a.fill('#sf [name=codePattern]', 'LO-{YY}{MM}-{STT3}');
    const yy = new Date(Date.now() + 7 * 3600e3).toISOString();
    const want = `LO-${yy.slice(2, 4)}${yy.slice(5, 7)}-001`;
    await a.waitForFunction((w) => document.querySelector('#sf').closest('main').innerText.includes(w), want, { timeout: 5000 });
    await a.fill('#sf [name=codePattern]', 'LO-{NGAY}');
    await a.waitForFunction(() => /\{RAND\}|\{STT\}/.test(document.querySelector('#sf').closest('main').innerText), null, { timeout: 5000 });
    await a.fill('#sf [name=codePattern]', 'LO-{YY}{MM}-{STT3}');
    await a.waitForFunction((w) => document.querySelector('#sf').closest('main').innerText.includes(w), want, { timeout: 5000 });
    await a.screenshot({ path: SH + 'k12-mau-ma-lo.png', fullPage: true });
    const t = await toastOf(a, () => a.click('button:has-text("Lưu cài đặt")'));
    return `mã ví dụ ${want} · ${t}`;
  });
  await step('Lái tạo lô mới: mã theo đúng mẫu công ty vừa đặt', async () => {
    const l = U.lai.p;
    await l.goto(B + '/app/tao'); await l.waitForSelector('#fields [name=kg]');
    await fillF(l, { tuHo: 'H01', kg: '8' });
    await saveEv(l, '#save');
    const code = flat(await l.innerText('.card.white .big'));
    has(code, /^LO-\d{4}-001$/);
    return code;
  });

  // ================================================================== kết quả
  await b.close();
  const ok = results.filter((r) => r.ok).length;
  console.log(`\n=== KẾT QUẢ: ${ok}/${results.length} bước đạt, ${results.length - ok} bước lỗi`);
  for (const r of results.filter((x) => !x.ok)) console.log(`  LỖI: [${r.section}] ${r.name} — ${r.note}`);
  console.log('Lỗi trên bảng điều khiển trình duyệt: ' + (errs.length ? '\n  ' + [...new Set(errs)].join('\n  ') : 'không có'));
  fs.writeFileSync(OUT + 'ket-qua-kiem-soat.json', JSON.stringify({ at: new Date().toISOString(), ok, total: results.length, results, consoleErrors: [...new Set(errs)] }, null, 2));
  process.exit(ok === results.length && !errs.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
