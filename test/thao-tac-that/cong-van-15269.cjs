// Kịch bản thao tác thật cho 9 mục bổ sung theo 8 nhóm dữ liệu truy xuất toàn trình:
// trại giống xuất giống, in tem; hộ quét mã lô giống, ghi đủ nhật ký, chọn ẩn mã hộ; vựa ghép lô lấy một phần kg;
// công ty xem cảnh báo, bảng 8 nhóm, tải gói, nhập mã GS1; cơ sở đứng tên mã chỉ xem; trang người mua ba thứ tiếng.
// Toàn bộ tên, mã, số giấy là dữ liệu giả định.
//
// Cách chạy giống kiem-soat.cjs: mở app trên một thư mục dữ liệu TRỐNG, cổng 3100, mật khẩu matkhau-thu-123, rồi:
//   node test/thao-tac-that/cong-van-15269.cjs
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const B = process.env.B || 'http://localhost:3100';
const PW = process.env.ADMIN_PASSWORD || 'matkhau-thu-123';
const SH = path.join((process.env.OUT || path.join(__dirname, 'ket-qua')), 'anh-15269') + '/';
fs.mkdirSync(SH, { recursive: true });

let dat = 0, hong = 0;
const loi = [], tran = [];
const sec = (n) => console.log('\n=== ' + n);
const buoc = async (ten, fn) => {
  try { const g = await fn(); dat++; console.log(`  OK   ${ten}${g ? '  → ' + g : ''}`); }
  catch (e) { hong++; console.log(`  FAIL ${ten}  — ${String(e.message).split('\n').slice(0, 4).join(' | ')}`); }
};
const phai = (c, m) => { if (!c) throw new Error(m); };
const bang = (a, b, m) => { if (a !== b) throw new Error(`${m}: được ${JSON.stringify(a)}, cần ${JSON.stringify(b)}`); };
const co = (t, re) => { if (!re.test(t)) throw new Error(`thiếu ${re} trong: ${phang(t).slice(0, 400)}`); };
const khong = (t, re) => { if (re.test(t)) throw new Error(`không được có ${re}: ${phang(t.match(new RegExp('.{0,60}' + re.source + '.{0,60}', 's'))?.[0])}`); };
const phang = (t) => String(t || '').replace(/\s+/g, ' ').trim();
const ymd = (d) => new Date(Date.now() + 7 * 3600e3 + d * 864e5).toISOString().slice(0, 10);

function canh(p, ai) {
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) loi.push(`${ai}: ${m.text()}`); });
  p.on('pageerror', (e) => loi.push(`${ai} lỗi trang: ${e.message}`));
}
const DT = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh', permissions: ['geolocation'], geolocation: { latitude: 9.176, longitude: 105.15 }, acceptDownloads: true };
const chup = async (p, ten) => {
  const du = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (du > 1) tran.push(`${ten}: tràn ngang ${du} điểm ảnh`);
  await p.screenshot({ path: `${SH}${ten}.png`, fullPage: true });
};
async function toast(p, act) {
  await p.evaluate(() => { const t = document.querySelector('#toast'); t.style.display = 'none'; t.textContent = ''; });
  await act();
  await p.waitForFunction(() => { const t = document.querySelector('#toast'); return t.style.display === 'block' && t.textContent; }, null, { timeout: 6000 });
  return phang(await p.textContent('#toast'));
}
async function dien(p, v, goc = '#fields') {
  for (const [k, x] of Object.entries(v)) {
    const dong = p.locator(`${goc} details.more:not([open])`).filter({ has: p.locator(`[data-k="${k}"]`) });
    if (await dong.count()) await dong.locator('summary').click();
    const chips = p.locator(`${goc} [data-k="${k}"] .chips`);
    if (await chips.count()) await chips.locator('label', { hasText: x }).first().click(); else await p.fill(`${goc} [name="${k}"]`, x);
  }
}
async function luu(p, nut) { await p.click(nut); await p.waitForSelector('.card.ok', { timeout: 8000 }); return phang(await p.innerText('#main')); }
// Khung quét: bấm Gõ mã. Dùng cho máy thử không có máy ảnh.
async function goMa(p, nut, ds, nhieu = true) {
  await p.click(nut); await p.waitForSelector('.scan');
  const ra = [];
  for (const m of ds) {
    p.once('dialog', (d) => d.accept(m));
    await p.click('.scan [data-a="type"]');
    const o = p.locator('dialog[open] input');
    if (await o.count()) { await o.fill(m); await p.keyboard.press('Enter'); }
    await p.waitForTimeout(350);
    if (nhieu) ra.push(phang(await p.innerText('.scan .msg')));
  }
  if (nhieu) await p.click('.scan [data-a="done"]');
  await p.waitForSelector('.scan', { state: 'detached' });
  return ra;
}

(async () => {
  const b = await chromium.launch();
  const ac = await b.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh', acceptDownloads: true });
  ac.setDefaultTimeout(8000);
  const a = await ac.newPage(); canh(a, 'công ty');
  const H = { 'x-txc': '1' };
  const lay = async (p) => (await a.request.get(B + '/api' + p)).json();
  const gui = async (p, data) => { const r = await a.request.post(B + '/api' + p, { headers: H, data }); phai(r.ok(), `${p}: ${r.status()} ${await r.text()}`); return r.json(); };
  const U = {}; let LG, L1, L2, L3, LM;
  const may = async (ai, link) => { const c = await b.newContext(DT); c.setDefaultTimeout(8000); await c.addInitScript(() => { window.print = () => {}; }); const p = await c.newPage(); canh(p, ai); await p.goto(link); await p.waitForSelector('.home'); return p; };

  sec('1. Công ty: thêm người, nhập mã GS1');
  await buoc('Đăng nhập, thêm trại giống bằng biểu mẫu, nhận đường dẫn', async () => {
    await a.goto(B + '/app'); await a.click('summary:has-text("Đăng nhập")');
    await a.fill('[name=login]', 'admin'); await a.fill('[name=password]', PW); await a.click('#login button'); await a.waitForSelector('.figs');
    await a.goto(B + '/app/nguoi'); await a.click('#addU');
    await a.selectOption('dialog [name=role]', 'giong'); await a.fill('dialog [name=name]', 'Trại giống thử');
    phai(await a.isChecked('dialog [name=needsApproval]'), 'trại giống mặc định chờ công ty duyệt');
    await a.uncheck('dialog [name=needsApproval]'); await a.click('dialog button[value=ok]');
    await a.waitForSelector('#msg'); U.giong = (await a.inputValue('#msg')).match(/https?:\/\/\S+/)[0];
    await a.click('dialog [data-close]');
    const mk = async (k, d) => { U[k] = (await gui('/users', d)).user.link; };
    await mk('ho', { kind: 'farmer', name: 'Hộ thử một', maHo: 'HA01', xa: 'Xã A', needsApproval: false });
    await mk('giup', { kind: 'helper', name: 'Người ghi giúp thử', households: [{ maHo: 'HA02', xa: 'Xã A' }, { maHo: 'HA03', xa: 'Xã B' }], needsApproval: false });
    await mk('vua', { kind: 'worker', name: 'Vựa thử', role: 'vua' });
    await mk('goi', { kind: 'worker', name: 'Đóng gói thử', role: 'goi' });
  });
  await buoc('Thêm tài khoản cơ sở đứng tên mã: hiện ô tên đăng nhập, mật khẩu, ẩn ô điểm và duyệt', async () => {
    await a.goto(B + '/app/nguoi'); await a.click('#addU'); await a.selectOption('dialog [name=kind]', 'coso');
    phai(await a.isVisible('dialog [name=login]') && await a.isVisible('dialog [name=password]'), 'thiếu ô đăng nhập');
    phai(!(await a.isVisible('dialog [name=needsApproval]')) && !(await a.isVisible('dialog [name=placeId]')), 'còn ô thừa');
    await a.fill('dialog [name=name]', 'Cơ sở đứng tên thử'); await a.fill('dialog [name=login]', 'coso-thu'); await a.fill('dialog [name=password]', 'matkhau-coso-1');
    await chup(a, '01-them-co-so'); await a.click('dialog button[value=ok]');
    await a.waitForSelector('td:has-text("chỉ xem")');
  });
  await buoc('Cài đặt: mã GTIN sai số cuối bị từ chối, mã đúng thì lưu; công ty, địa chỉ', async () => {
    await a.goto(B + '/app/cai-dat'); await a.waitForSelector('#sf');
    await a.fill('#sf [name=company]', 'Công ty Thử Nghiệm'); await a.fill('#sf [name=address]', 'Số 1 đường Thử');
    await a.fill('#sf [name=gtin]', '0000000000018');
    co(await toast(a, () => a.click('#sf button.pri')), /GTIN/);
    await a.fill('#sf [name=gtin]', '0000000000017'); await a.fill('#sf [name=gln]', '0000000000024');
    co(await toast(a, () => a.click('#sf button.pri')), /Đã lưu/);
  });
  await buoc('Thêm điểm: mã GLN sai bị từ chối; đúng thì lưu, giấy còn 10 ngày', async () => {
    await a.goto(B + '/app/nguoi');
    const them = async (gln) => {
      await a.click('#addP'); await a.fill('dialog [name=name]', 'Xưởng thử'); await a.selectOption('dialog [name=role]', 'goi'); await a.fill('dialog [name=gln]', gln);
      await a.click('#addCert'); await a.fill('dialog [data-ck=ten]', 'Giấy thử của xưởng'); await a.fill('dialog [data-ck=hetHan]', ymd(10));
      return toast(a, () => a.click('dialog button[value=ok]'));
    };
    co(await them('0000000000030'), /GLN/); co(await them('0000000000031'), /Đã lưu/);
    await a.waitForSelector('td:has-text("GLN 0000000000031")');
  });
  await buoc('Tem QR: ô mã GTIN theo loại cua kiểm số cuối', async () => {
    await a.goto(B + '/app/tem'); await a.click('#addT');
    await a.fill('#loai [data-t=name]', 'Cua gạch'); await a.fill('#loai [data-t=gtin]', '0000000000049');
    co(await toast(a, () => a.click('#saveT')), /GTIN/);
    await a.fill('#loai [data-t=gtin]', '0000000000048'); co(await toast(a, () => a.click('#saveT')), /Đã lưu/);
  });

  sec('2. Trại giống trên điện thoại');
  const tg = await may('trại giống', U.giong);
  await buoc('Trang chính chỉ có Xuất giống và Lần ghi của tôi, không có quét thùng', async () => {
    co(await tg.innerText('#main'), /Xuất giống/); phai(!(await tg.$('#scan')) && !(await tg.$('#fab')), 'còn nút quét'); await chup(tg, '02-trai-giong');
  });
  await buoc('Thiếu ô bắt buộc báo ngay tại ô; điền đủ thì ra mã lô giống và nút in tem', async () => {
    await tg.click('a.tile.pri'); await tg.waitForSelector('#cf');
    phai(!(await tg.$('#fields [name=kg]')), 'lô giống không có ô kg');
    await dien(tg, { maTrai: 'TG-01' }); await tg.click('#save'); await tg.waitForSelector('[data-k=maLua] .errmsg'); await tg.waitForSelector('[data-k=soCon] .errmsg');
    await dien(tg, { maLua: 'LUA-01', ngayXuat: ymd(-70), soCon: '5.000', giayTrai: 'Giấy thử của trại', hanGiay: ymd(15), kiemDich: 'KDG-THU-1', xetNghiem: 'Đạt', soXN: 'XN-1', noiXN: 'Phòng thử', coGiong: '2 cm' });
    await chup(tg, '03-xuat-giong');
    const t = await luu(tg, '#save'); co(t, /5\.000 con/); co(t, /In tem lô giống/); await chup(tg, '04-xuat-xong');
    LG = (await lay('/lots?kind=giong')).lots[0]; bang(LG.soCon, 5000, 'số con');
    const [w] = await Promise.all([tg.context().waitForEvent('page'), tg.click('a:has-text("In tem lô giống")')]); await w.waitForLoadState();
    co(await w.innerText('body'), /MÃ LÔ GIỐNG/); await w.close();
    return LG.code;
  });
  await buoc('Lần ghi của tôi có nút in lại tem', async () => { await tg.goto(B + '/app/cua-toi'); await tg.waitForSelector('a:has-text("In lại tem")'); co(await tg.innerText('#main'), /5\.000 con · lứa LUA-01/); });

  sec('3. Hộ nuôi trên điện thoại');
  const ho = await may('hộ', U.ho);
  await buoc('Thả giống: nút quét mã điền mã lô, hiện trại, lứa, số con còn', async () => {
    await ho.click('a[href="/app/nhat-ky"]'); await ho.click('#types [data-t="Thả giống"]');
    await goMa(ho, '[data-quet]', [LG.code], false);
    await ho.waitForFunction(() => /Trại TG-01 · lứa LUA-01/.test(document.querySelector('[data-quetkq]').textContent)); co(await ho.textContent('[data-quetkq]'), /còn 5\.000 con/);
    await dien(ho, { ao: 'Ao 1', ngayTha: ymd(-69), soLuong: '6000' }); await chup(ho, '05-tha-giong');
    co(await toast(ho, () => ho.click('#df button.pri')), /còn 5\.000 con/);
    await dien(ho, { soLuong: '2000' }); await luu(ho, '#df button.pri');
  });
  await buoc('Gõ sai mã lô giống thì báo ngay dưới ô', async () => {
    await ho.goto(B + '/app/nhat-ky?giong=TXC-SAI-MA'); await ho.waitForFunction(() => /Không thấy mã lô giống/.test(document.querySelector('[data-quetkq]')?.textContent || ''));
    await ho.fill('[name=maLoGiong]', LG.code); await ho.press('[name=maLoGiong]', 'Tab'); await ho.waitForFunction(() => /còn 3\.000 con/.test(document.querySelector('[data-quetkq]').textContent));
  });
  await buoc('Quét tem giống từ máy ảnh điện thoại: mở thẳng việc thả giống với mã điền sẵn', async () => {
    await ho.goto(`${B}/app/ghi/${LG.code}`); await ho.click('a.tile.pri'); await ho.waitForSelector('#df'); bang(await ho.inputValue('[name=maLoGiong]'), LG.code, 'mã điền sẵn');
  });
  await buoc('Cho ăn, dùng thuốc, nhật ký nuôi: điền đủ mọi ô', async () => {
    for (const [v, d] of [['Cho ăn', { ao: 'Ao 1', thucAn: 'Cá tạp', luong: '12,5', soLoTA: 'TA-01' }], ['Dùng thuốc, chế phẩm', { ao: 'Ao 1', tenSP: 'Chế phẩm thử', soLoSP: 'CP-01', lieuLuong: '2 lít', ngayDung: ymd(-5), ngayNgung: ymd(6), loaiSP: 'Chế phẩm sinh học' }], ['Nhật ký nuôi', { ao: 'Ao 1', tinhTrang: 'Khỏe', viecLam: 'Thay nước', doMan: '15', doPH: '7,8', conChet: '0' }]]) {
      await ho.goto(B + '/app/nhat-ky'); await ho.click(`#types [data-t="${v}"]`); await dien(ho, d); await luu(ho, '#df button.pri');
    }
  });
  await buoc('Báo thu hoạch trước ngày ngưng: lưu được và báo ngay trên màn hình', async () => {
    await ho.goto(B + '/app/tao'); await dien(ho, { kg: '50', ao: 'Ao 1', tieuChuan: 'VietGAP', hanCN: ymd(-3), loai: 'Cua gạch', hinhThuc: 'Nuôi' });
    const t = await luu(ho, '#save'); co(t, /Cần chú ý/); co(t, /trước ngày ngưng Chế phẩm thử/); await chup(ho, '06-bao-ngung-thuoc');
    L1 = (await lay('/lots?q=HA01')).lots[0];
  });
  await buoc('Hộ chọn ẩn mã hộ: trang người mua không còn mã hộ', async () => {
    co(await (await a.request.get(`${B}/xem/${L1.code}`)).text(), /Hộ HA01/);
    await ho.goto(B + '/app'); await ho.waitForSelector('#ckd'); co(await ho.innerText('#ckd summary'), /chưa chọn/);
    await ho.click('#ckd summary'); await chup(ho, '07-chon-an-ma');
    co(await toast(ho, () => ho.click('[data-ck="0"]')), /Đã ẩn mã hộ HA01/);
    const t = (await (await a.request.get(`${B}/xem/${L1.code}`)).text()).replaceAll(L1.code, ''); khong(t, /HA01/); co(t, /Hộ không công khai mã/);
  });
  await buoc('Người ghi giúp thấy đúng hai hộ của mình, chọn riêng từng hộ', async () => {
    const g = await may('ghi giúp', U.giup); await g.waitForSelector('#ckd'); await g.click('#ckd summary'); bang(await g.locator('#ckd [data-ck]').count(), 4, 'số nút');
    await toast(g, () => g.click('[data-ck="1"][data-ho="HA02"]')); co(await g.innerText('#ckd'), /Hộ HA02 Đã đồng ý/); await g.context().close();
  });

  sec('4. Vựa ghép lô lấy một phần kg');
  L2 = (await gui('/lots', { role: 'ho', event: { type: 'Thu hoạch', data: { maHo: 'HA02', kg: '30' } } })).lot;
  L3 = (await gui('/lots', { role: 'ho', event: { type: 'Thu hoạch', data: { maHo: 'HA03', kg: '20' } } })).lot;
  const vu = await may('vựa', U.vua);
  await buoc('Quét hai lô, lô giống bị từ chối; sửa số kg lấy, quá số còn thì báo tại ô', async () => {
    await vu.goto(B + '/app/gop');
    const m = await goMa(vu, '#scanM', [L1.code, LG.code, L2.code]); co(m[1], /lô cua giống, không gộp/);
    co(await vu.innerText('#mTong'), /2 lô · lấy 80 kg/);
    await vu.fill(`[data-lay="${L1.id}"]`, '60'); await vu.click('#mf button.pri'); await vu.waitForSelector('#list .errmsg'); co(await vu.innerText('#list .errmsg'), /chỉ còn 50 kg/);
    await vu.fill(`[data-lay="${L1.id}"]`, '12,5'); co(await vu.innerText('#mTong'), /lấy 42,5 kg/); await chup(vu, '08-ghep-lo');
    const t = await luu(vu, '#mf button.pri'); co(t, /42,5 kg/);
    const d = await lay('/lookup/' + L1.code); bang(d.lot.kgCon, 37.5, 'kg còn của lô nguồn');
    LM = (await lay('/lots?status=active&kind=lo')).lots[0];
  });
  await buoc('Việc Giữ cua tại vựa: điền đủ mọi ô', async () => {
    await vu.goto(`${B}/app/ghi/${LM.code}`); await vu.click('#types [data-t="Giữ cua tại vựa"]');
    const ks = await vu.$$eval('#fields [data-k]', (x) => x.map((i) => i.dataset.k));
    for (const k of ['ngayVao', 'ngayRa', 'cachGiu', 'hoaChat', 'giayVua', 'hanGiay']) phai(ks.includes(k), 'thiếu ô ' + k);
    await dien(vu, { ngayVao: ymd(-1), ngayRa: ymd(0), cachGiu: 'Thả bể nước', hoaChat: 'Không', giayVua: 'Giấy vựa thử', hanGiay: ymd(40) }); await chup(vu, '09-giu-cua'); await luu(vu, '#evf .luu button');
  });
  const go = await may('đóng gói', U.goi);
  await buoc('Đóng gói: kiểm tra chất lượng; kiểm dịch, chứng thư', async () => {
    for (const [v, d] of [['Kiểm tra chất lượng', { chatLuong: 'Đạt', noiDungKiem: 'Cua khỏe, sạch bùn' }], ['Kiểm dịch, chứng thư', { soGiay: 'KD-1', coQuan: 'Cơ quan thử', ngayCap: ymd(0), soChungThu: 'CT-1', hanGiay: ymd(20) }]]) { await go.goto(`${B}/app/ghi/${LM.code}`); await go.click(`#types [data-t="${v}"]`); await dien(go, d); await luu(go, '#evf .luu button'); }
  });

  sec('5. Công ty: cảnh báo, bảng 8 nhóm, ghép lô, hủy ghép');
  await buoc('Tổng quan báo thuốc và giấy tờ', async () => {
    await a.goto(B + '/app/tong-quan'); await a.waitForSelector('#thuoc'); co(await a.innerText('#thuoc'), /HA01.*trước ngày ngưng/s);
    const g = await a.innerText('#giay'); for (const re of [/Xưởng thử: Giấy thử của xưởng còn 10 ngày/, /Trại giống TG-01: .*còn 15 ngày/, /Hộ HA01: VietGAP đã hết hạn/, /CT-1 còn 20 ngày/]) co(g, re); await chup(a, '10-tong-quan');
  });
  await buoc('Trang lô: bảng 8 nhóm nêu chỗ thiếu; cây nguồn ghi kg lấy; có lô giống; tải gói hai kiểu tệp', async () => {
    await a.goto(`${B}/app/lo/${LM.id}`); await a.waitForSelector('#n8'); bang(await a.locator('#n8 tbody tr').count(), 8, 'số nhóm');
    const t = await a.innerText('#n8'); co(t, /Hộ HA02/); co(t, /bản nháp/); co(await a.innerText('.tree'), /lấy 12,5 kg trong/); co(await a.innerText('#main'), /Lô cua giống[\s\S]*TG-01/);
    for (const [k, re] of [['JSON', /BẢN NHÁP/], ['CSV', /BẢN NHÁP/]]) { const [d] = await Promise.all([a.waitForEvent('download'), a.click(`#n8 a:has-text("(${k})")`)]); co(d.suggestedFilename(), /ban-nhap/); const n = fs.readFileSync(await d.path(), 'utf8'); co(n, re); khong(n, /HA01/); }
    await chup(a, '11-bang-8-nhom');
  });
  await buoc('Gộp từ danh sách lô: hộp hỏi kg từng lô, lấy một phần', async () => {
    await a.goto(B + '/app/lo'); for (const l of [L1, L3]) await a.check(`#ll [data-id="${l.id}"]`); await a.click('#mg'); await a.waitForSelector('#mLay');
    bang(await a.inputValue(`[data-lay="${L1.id}"]`), '37,5', 'số kg còn'); await a.fill(`[data-lay="${L1.id}"]`, '40'); await a.click('dialog button[value=ok]'); await a.waitForSelector('#mLay .errmsg');
    await a.fill(`[data-lay="${L1.id}"]`, '7,5'); await chup(a, '12-hop-ghep'); await a.click('dialog button[value=ok]'); await a.waitForURL(/\/app\/lo\/./); await a.waitForSelector('#tl');
    bang((await lay('/lookup/' + L1.code)).lot.kgCon, 30, 'còn');
  });
  await buoc('Hủy lần gộp: kg trả lại đúng từng lô', async () => {
    await a.click('#tl li:has-text("Gộp lô") [data-void]'); await a.fill('dialog [name=v]', 'Ghép nhầm'); await a.click('dialog button[value=ok]'); await a.waitForSelector('.tag.r:has-text("Đã hủy")');
    bang((await lay('/lookup/' + L1.code)).lot.kgCon, 37.5, 'lô HA01'); bang((await lay('/lookup/' + L3.code)).lot.kgCon, 20, 'lô HA03');
  });
  await buoc('Trang lô giống: số con xuất, chưa thả; không có nút chia thùng, tách', async () => {
    await a.goto(`${B}/app/lo/${LG.id}`); await a.waitForSelector('.lothead'); const t = await a.innerText('.lothead'); co(t, /5\.000/); co(t, /3\.000/); phai(!(await a.$('[data-a=boxes]')) && !(await a.$('#n8')), 'còn nút thừa'); await chup(a, '13-lo-giong');
  });
  await buoc('Bảng mã hộ: thấy hộ đã ẩn; công ty ghi thay cho hộ khác', async () => {
    await a.goto(B + '/app/nguoi'); await a.waitForSelector('#ckt'); bang(await a.inputValue('[data-ck=HA01]'), '0', 'HA01'); co(await toast(a, () => a.selectOption('[data-ck=HA03]', '0')), /HA03: đã ẩn/); await a.waitForTimeout(300); await chup(a, '14-nguoi-dung');
  });
  await buoc('Xuất dữ liệu: có nút tải gói 8 nhóm', async () => { await a.goto(B + '/app/xuat'); await a.click('#pick'); await a.click(`dialog [data-id="${LM.id}"]`); await a.waitForSelector('#chk a:has-text("Tải gói 8 nhóm (JSON)")'); });

  sec('6. Cơ sở đứng tên mã: chỉ xem');
  const cc = await b.newContext({ ...DT }); cc.setDefaultTimeout(8000); const cs = await cc.newPage(); canh(cs, 'cơ sở');
  await buoc('Đăng nhập bằng mật khẩu, chỉ có ba mục', async () => {
    await cs.goto(B + '/app'); await cs.click('summary:has-text("Đăng nhập")'); await cs.fill('[name=login]', 'coso-thu'); await cs.fill('[name=password]', 'matkhau-coso-1'); await cs.click('#login button'); await cs.waitForSelector('.figs');
    bang(phang((await cs.locator('#tabs a').allInnerTexts()).join('|')), 'Tổng quan|Kiểm soát|Lô hàng', 'mục'); khong(await cs.innerText('#main'), /Chờ công ty xác nhận/); await chup(cs, '15-co-so');
  });
  await buoc('Trang lô, kiểm soát: thấy hành trình và 8 nhóm, không có nút ghi, không có tiền', async () => {
    await cs.goto(`${B}/app/lo/${LM.id}`); await cs.waitForSelector('#n8'); bang(await cs.locator('[data-void],[data-ok],[data-sign],[data-a=edit],[data-a=boxes],[data-a=split]').count(), 0, 'nút ghi'); khong(await cs.innerText('#main'), /Ghi khâu|In tem|Giá cho 1 kg/); await chup(cs, '16-co-so-lo');
    await cs.goto(B + '/app/kiem-soat'); await cs.waitForSelector('#chains'); bang(await cs.locator('[data-sign]').count(), 0, 'nút ký'); await cs.goto(B + '/app/lo'); await cs.waitForSelector('#ll .lot'); bang(await cs.locator('#mg,#ll input').count(), 0, 'nút gộp');
  });
  await buoc('Gõ thẳng địa chỉ trang tiền, người dùng, cài đặt, tạo lô, gộp lô: bị đưa về Tổng quan', async () => {
    for (const x of ['tien', 'nguoi', 'cai-dat', 'phieu', 'tem', 'xuat', 'tao', 'gop', 'dong-thung', 'nhat-ky', 'so-tien']) { await cs.goto(B + '/app/' + x); await cs.waitForURL('**/app/tong-quan'); }
  });
  await buoc('Quét mã thì mở trang lô để xem; đăng xuất được', async () => {
    await cs.goto(`${B}/app/ghi/${LM.code}`); await cs.waitForURL(`**/app/lo/${LM.id}`); await cs.goto(B + '/app'); await cs.click('#out'); await cs.waitForSelector('#login', { state: 'attached' });
  });

  sec('7. Trang người mua ba thứ tiếng');
  const kc = await b.newContext({ ...DT }), kh = await kc.newPage(); canh(kh, 'người mua');
  await buoc('Bấm đổi sang tiếng Anh, tiếng Trung rồi về tiếng Việt', async () => {
    await kh.goto(`${B}/xem/${LM.code}`); co(await kh.innerText('body'), /không phải chứng nhận chất lượng/); await chup(kh, '17-nguoi-mua-vi');
    await kh.click('a[href*="lang=en"]'); await kh.waitForURL(/lang=en/); co(await kh.innerText('body'), /not been reviewed by a person/); await chup(kh, '18-nguoi-mua-en');
    await kh.click('a[href*="lang=zh"]'); await kh.waitForURL(/lang=zh/); bang(await kh.getAttribute('html', 'lang'), 'zh-CN', 'tiếng'); await chup(kh, '19-nguoi-mua-zh');
    khong((await kh.innerText('body')).replaceAll(LM.code, ''), /HA01|HA03/);
  });

  await buoc('Không có lỗi trên các trang', async () => { phai(!loi.length, loi.slice(0, 5).join(' ; ')); });
  await buoc('Không trang nào tràn ngang', async () => { phai(!tran.length, tran.join(' ; ')); });
  console.log(`\nKẾT QUẢ: ${dat}/${dat + hong} bước đạt`);
  await b.close();
  process.exit(hong ? 1 : 0);
})();
