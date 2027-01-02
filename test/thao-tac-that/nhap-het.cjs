// Kịch bản "nhập hết mọi ô": vào từng khâu bằng điện thoại, mở từng việc, điền MỌI ô của việc đó
// (kể cả các ô trong mục "Ghi thêm", phần tiền hàng, ghi chú), bấm Lưu, rồi đối chiếu TỪNG Ô với dữ liệu
// máy chủ đã lưu. Danh sách khâu, việc, ô lấy thẳng từ app (/api/me), nên thêm khâu hay thêm ô thì kịch bản tự thử theo.
// Cuối cùng mở trang công khai để chắc rằng các ô nội bộ (giá, tên bên giao nhận, số tờ khai…) không lộ ra.
// Toàn bộ tên người, công ty, mã hộ, số chứng từ là dữ liệu giả định.
//
// Cách chạy (cần Playwright và Chromium, không nằm trong package.json):
//   1. Chạy app trên một thư mục dữ liệu TRỐNG, cổng 3100:
//      PORT=3100 BASE_URL=http://localhost:3100 DATA_DIR=data-nhap-het ADMIN_PASSWORD=matkhau-thu-123 CODE_PREFIX=TXC npm start
//   2. Ở cửa sổ lệnh khác: node test/thao-tac-that/nhap-het.cjs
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
const flat = (t) => String(t || '').replace(/\s+/g, ' ').trim();
// Đọc số kiểu Việt: 1.200 là một nghìn hai, 12,5 là mười hai rưỡi.
const vn = (v) => {
  let s = String(v ?? '').trim().replace(/\s/g, '');
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(',', '.');
  const x = parseFloat(s);
  return Number.isFinite(x) ? x : null;
};
const vnStr = (x) => String(Math.round(x * 100) / 100).replace('.', ',');
const ymd = (plus = 0) => new Date(Date.now() + 7 * 3600e3 + plus * 864e5).toISOString().slice(0, 10);

function watch(p, who) {
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(`${who}: ${m.text()}`); });
  p.on('pageerror', (e) => errs.push(`${who} lỗi trang: ${e.message}`));
  p.on('dialog', async (d) => { try { await d.accept(); } catch { /* đã đóng */ } });
}
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' };
async function phone(b, who, link) {
  const c = await b.newContext({ ...PHONE, permissions: ['geolocation'], geolocation: { latitude: 9.176, longitude: 105.15 } });
  const p = await c.newPage();
  watch(p, who);
  await p.goto(link); await p.waitForSelector('.home');
  return { c, p };
}
async function openCode(p, code) {
  await p.goto(B + '/app');
  await p.waitForSelector('#typed, .home a.tile', { state: 'attached' }); // trại giống không có ô gõ mã thùng
  await p.click('summary:has-text("Không quét được")');
  await p.fill('#typed input[name=c]', code);
  await p.click('#typed button');
  await p.waitForSelector('#types button');
}
// Điền một ô: ô chọn thì bấm vào lựa chọn, ô chữ, số, ngày thì gõ. Ô nằm trong "Ghi thêm" thì mở mục đó trước.
// Ô ghi chú nằm trong dòng "App tự ghi": bấm mở rồi mới gõ, như người dùng.
async function ghiChu(p, root, chu) {
  if (!(await p.locator(`${root} #auto`).getAttribute('open').then((v) => v !== null))) await p.click(`${root} #auto > summary`);
  await p.fill(`${root} [name=note]`, chu);
}
async function fillOne(p, k, v, root = '#fields') {
  const closed = p.locator(`${root} details.more:not([open])`).filter({ has: p.locator(`[data-k="${k}"]`) });
  if (await closed.count()) await closed.locator('summary').click();
  const chips = p.locator(`${root} [data-k="${k}"] .chips`);
  if (await chips.count()) await p.locator(`${root} [data-k="${k}"] .chips label`, { hasText: v }).first().click();
  else await p.fill(`${root} [name="${k}"]`, v);
}
// Bấm Lưu. Nếu app hỏi lý do chênh khối lượng thì chọn lý do đầu tiên rồi lưu tiếp, và ghi lại là app đã hỏi.
async function save(p, sel) {
  await p.click(sel);
  await p.waitForSelector('.card.ok, #lechF', { timeout: 8000 });
  let asked = '';
  if (await p.locator('#lechF').count()) {
    asked = flat(await p.innerText('#lechMsg'));
    await p.locator('#lechF .chips label').first().click();
    await p.click('#lechF button[type=submit]');
    await p.waitForSelector('.card.ok', { timeout: 8000 });
  }
  return { text: flat(await p.innerText('.card.ok')), asked };
}

// Giá trị gõ vào ô chữ, theo khóa của ô. Ô không có trong bảng thì gõ "<tên ô> thử".
const TEXT = {
  ao: 'Ao số 2, 3.000 m2', size: '3-4 con/kg', banCho: 'Lái Sáu Thử', vungNuoi: 'VN-CM-T001', thucAn: 'Cá tạp, ốc',
  nguonGiong: 'Trại giống Thử', tenSP: 'Vôi bột, men vi sinh', lieuLuong: '2 kg cho 1.000 m2', tuHo: 'H31', maLai: 'L31',
  xe: 'Vỏ lãi 15 mã lực', giaoCho: 'Bên nhận Thử', nhanTu: 'Bên giao Thử', diem: 'Điểm gom Thử', vua: 'Vựa Tư Thử',
  toKhai: 'TK-T-0001', phanLoai: 'Cỡ 3-4 con/kg, buộc dây', coSo: 'Xưởng Thử, mã CS-T01', cachLam: 'Rửa sạch, buộc dây',
  kho: 'Kho mát số 1', quyCach: 'Thùng xốp 20 kg, có lỗ thở', nhan: 'TXC-T-0001', bienSo: '69C-000.00', diemDi: 'Vựa Tư Thử, Cà Mau',
  diemDen: 'Xưởng Thử, TP.HCM', niemPhong: 'NP-000123', lyDo: 'Tài xế nghỉ, châm nước đá', sanBayDi: 'Cà Mau', sanBayDen: 'Nội Bài (Hà Nội)',
  chuyenBay: 'VN-T123', vanDon: 'VD-T-00000000', maNoiBo: 'NB-0001', soGiay: 'KD-T-000123', coQuan: 'Cơ quan kiểm dịch Thử',
  hopDong: 'HD-T-01', invoice: 'HDTM-T-0001', hs: '030633', toKhaiHQ: 'TKHQ-T-000001', dieuKien: 'Giao tại cửa khẩu',
  nuocNhap: 'Trung Quốc', cuaKhau: 'Móng Cái', donVi: 'Đơn vị nhận Thử', cuaKhauXuat: 'Móng Cái', cuaKhauNhap: 'Cửa khẩu nhập Thử',
  ghiChuNhan: 'Hàng đủ, cua khỏe', diemBan: 'Cửa hàng Thử số 1',
};
const NUM = { soCon: '5.000', doMan: '15', doPH: '7,8', thung: '3', soKien: '3', soHo: '2', conChet: '2', nhietDo: '18,5', luong: '2,5', soLuong: '1.200' };
let stt = 0;
// Soạn giá trị cho mọi ô của một việc. cur: số kg đang có của lô (để số kg gõ vào khớp trước sau, không bị hỏi lý do).
function build(ev, { cur = null, kgNew = null, skip = [] } = {}) {
  const out = [];
  const has = (k) => ev.f.some((f) => f.k === k);
  const loi = has('kgLoi') ? 0.5 : 0;
  const base = cur ?? kgNew;
  const kg = ev.part ? 5 : has('kgVao') ? base - 1 : base - loi;
  for (const f of ev.f) {
    if (f.money || skip.includes(f.k)) continue;
    let v;
    if (f.type === 's') v = f.opts[(++stt) % f.opts.length];
    else if (f.type === 'd') v = ymd(f.han ? 200 : f.k === 'ngayXuat' ? -130 : f.k === 'hanDung' ? 30 : f.k === 'ngayNgung' ? -10 : f.k === 'ngayDung' ? -20 : f.k === 'ngayTha' ? -120 : 0);
    else if (f.type === 'n') v = f.k === 'kg' ? vnStr(kg) : f.k === 'kgVao' ? vnStr(base) : f.k === 'kgLoi' ? '0,5' : f.k === 'kgBi' ? vnStr(kg + 1.5) : f.k === 'kgKeKhai' ? vnStr(kg + loi) : NUM[f.k] || '7';
    else {
      v = TEXT[f.k] || `${f.label.replace(/\s*\(.*$/, '')} thử`;
      // Ô nội bộ: thêm số thứ tự để mỗi giá trị là duy nhất, lát nữa dò trên trang công khai.
      if (!f.pub && !['tuHo'].includes(f.k)) v += ` ${++stt}`;
    }
    out.push({ f, v });
  }
  return { fields: out, kg };
}
// Phần tiền hàng: thay phiên trả đủ, trả một phần, ghi nợ; khâu xuất nhập khẩu thử ngoại tệ; điểm gom thử "mua hộ".
let lanTien = 0;
async function fillMoney(p, ev, role, kg) {
  if (!ev.money) return null;
  const m = { loaiTien: 'VND' };
  const lab = (k, val) => p.locator(`#money [data-k="${k}"] .chips label`).filter({ has: p.locator(`input[value="${val}"]`) });
  if (ev.money.agent && role === 'gom') {
    await lab('muaKieu', 'ho').click();
    await p.fill('#money [name=muaHo]', 'Vựa Tư Thử'); await p.fill('#money [name=hhGia]', '3.000');
    m.muaHo = 'Vựa Tư Thử'; m.hhGia = 3000; m.hoaHong = Math.round(kg * 3000);
  } else if (ev.money.agent) await lab('muaKieu', 'tu').click();
  if (ev.money.fx && await lab('loaiTien', 'USD').count()) {
    await lab('loaiTien', 'USD').click();
    await p.fill('#money [name=tiGia]', '25.450'); await p.fill('#money [name=gia]', '14,5');
    Object.assign(m, { loaiTien: 'USD', tiGia: 25450, gia: 14.5 });
  } else { await p.fill('#money [name=gia]', '180.000'); m.gia = 180000; }
  m.tien = Math.round(kg * m.gia * 100) / 100;
  m.traNgay = ['du', 'mot-phan', 'no'][lanTien++ % 3];
  await lab('traNgay', m.traNgay).click();
  if (m.traNgay === 'mot-phan') {
    const half = m.loaiTien === 'VND' ? Math.round(m.tien / 2000) * 1000 : Math.round(m.tien / 2);
    await p.fill('#money [name=daTra]', m.loaiTien === 'VND' ? half.toLocaleString('vi-VN') : vnStr(half));
    m.daTra = half;
  }
  return m;
}

(async () => {
  const b = await chromium.launch();
  const ac = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' });
  const a = await ac.newPage(); watch(a, 'công ty');
  const H = { 'x-txc': '1' };
  const apiGet = async (p) => (await a.request.get(B + '/api' + p)).json();
  const apiPost = async (p, data) => { const r = await a.request.post(B + '/api' + p, { headers: H, data }); return { status: r.status(), data: await r.json().catch(() => ({})) }; };
  const lotOf = async (code) => (await apiGet('/lookup/' + encodeURIComponent(code))).lot;
  const confirmAll = async () => { for (const e of (await apiGet('/pending')).events || []) await apiPost(`/events/${e.id}/confirm`, {}); };
  const U = {}, typedAll = [];
  let stages = [], nO = 0, nViec = 0, hoLot = null, V = null;
  const ST = (id) => stages.find((s) => s.id === id);

  // Đối chiếu từng ô đã gõ với lần ghi máy chủ lưu. Trả về số ô khớp; ô nào lệch thì báo lỗi kèm tên ô.
  const verify = (e, fields, money, note) => {
    must(e, 'không thấy lần ghi trên máy chủ');
    const bad = [];
    for (const { f, v } of fields) {
      const s = e.data?.[f.k];
      const ok = f.type === 'n' ? s != null && Math.abs(vn(s) - vn(v)) < 0.001 : String(s ?? '') === v;
      if (!ok) bad.push(`${f.label}: gõ "${v}", máy chủ lưu "${s ?? ''}"`);
    }
    let n = fields.length;
    if (money) {
      for (const [k, v] of Object.entries(money)) {
        const s = e.data?.[k];
        const ok = typeof v === 'number' ? s != null && Math.abs(Number(s) - v) < 0.011 : String(s ?? '') === v;
        if (!ok) bad.push(`tiền hàng, ${k}: cần "${v}", máy chủ lưu "${s ?? ''}"`);
        n++;
      }
    }
    if (note != null) { if ((e.note || '') !== note) bad.push(`Ghi chú: gõ "${note}", máy chủ lưu "${e.note || ''}"`); n++; }
    must(e.at, 'lần ghi không có thời gian');
    must(!bad.length, bad.join('; '));
    for (const x of fields) typedAll.push(x);
    nO += n; nViec++;
    return n;
  };
  const lastEv = async (lotId, role, type) => (await apiGet('/lots/' + lotId)).events.filter((e) => e.role === role && e.type === type && !e.void).sort((x, y) => y.seq - x.seq)[0];

  // Một việc ghi vào lô đã có: mở mã, chọn việc, điền hết, lưu, đối chiếu.
  const ghi = async (role, code, ev, shot) => {
    const p = U[role].p;
    const lot = await lotOf(code);
    const cur = lot.curKg ?? lot.kg;
    await openCode(p, code);
    await p.click(`#types [data-t="${ev.name}"]`); await p.waitForSelector(`#types [data-t="${ev.name}"].on`);
    const { fields, kg } = build(ev, { cur });
    for (const { f, v } of fields) await fillOne(p, f.k, v);
    const money = await fillMoney(p, ev, role, kg);
    const note = `Ghi chú thử: ${ev.name}`;
    await ghiChu(p, '#evf', note);
    // Mọi ô của việc đều phải có mặt trên màn hình và đang mang đúng giá trị vừa gõ.
    for (const { f, v } of fields) {
      const got = f.type === 's' ? await p.locator(`#fields input[name="${f.k}"]:checked`).getAttribute('value') : await p.inputValue(`#fields [name="${f.k}"]`);
      eq(got, v, `ô "${f.label}" trên màn hình`);
    }
    if (shot) await p.screenshot({ path: SH + shot, fullPage: true });
    const r = await save(p, '#evf button[type=submit]');
    await confirmAll();
    const n = verify(await lastEv(lot.id, role, ev.name), fields, money, note);
    return `${n} ô khớp${money ? `, tiền ${money.loaiTien} ${money.traNgay}` : ''}${r.asked ? ' · app có hỏi lý do: ' + r.asked : ''}`;
  };
  // Việc tạo lô mới: mở trang tạo lô của khâu, điền hết, lưu, lấy mã lô, đối chiếu.
  const tao = async (role, kgNew, shot) => {
    const p = U[role].p, ev = ST(role).evs.find((e) => e.creates);
    await p.goto(B + '/app/tao'); await p.waitForSelector(ev.giong ? '#fields [name=soCon]' : '#fields [name=kg]');
    const { fields, kg } = build(ev, { kgNew });
    for (const { f, v } of fields) await fillOne(p, f.k, v);
    const money = await fillMoney(p, ev, role, kg);
    const note = `Ghi chú thử: ${ev.name}`;
    await ghiChu(p, '#cf', note);
    if (shot) await p.screenshot({ path: SH + shot, fullPage: true });
    const r = await save(p, '#save');
    const code = flat(await p.innerText('.card.white .big'));
    await confirmAll();
    const lot = await lotOf(code);
    must(lot, 'không tra được lô vừa tạo ' + code);
    const n = verify(await lastEv(lot.id, role, ev.name), fields, money, note);
    return { code, lot, note: `${code} · ${ev.giong ? NUM.soCon + ' con' : vnStr(kg) + ' kg'} · ${n} ô khớp${money ? `, tiền ${money.loaiTien} ${money.traNgay}` : ''}${r.asked ? ' · app có hỏi lý do' : ''}` };
  };

  // ================================================================== 1
  sec('1. Công ty chuẩn bị');
  await step('Đăng nhập, lấy danh sách khâu, việc, ô từ app; tạo đường dẫn cho hộ H31 và từng khâu', async () => {
    const r = await a.request.post(B + '/api/login', { headers: H, data: { login: 'admin', password: PW } });
    eq(r.status(), 200, 'đăng nhập');
    await a.request.put(B + '/api/settings', { headers: H, data: { company: 'Công ty Cua Thử Nghiệm', address: 'Số 1 đường Thử, Cà Mau' } });
    stages = (await apiGet('/me')).stages;
    const x = await apiPost('/users', { kind: 'farmer', name: 'Hộ thử H31', maHo: 'H31', xa: 'Tân Thành' }); eq(x.status, 200, 'tạo hộ');
    U.ho = await phone(b, 'hộ H31', x.data.user.link);
    for (const s of stages.filter((s) => s.id !== 'ho')) {
      const y = await apiPost('/users', { kind: 'worker', name: `${s.name} thử`, role: s.id }); eq(y.status, 200, 'tạo ' + s.id);
      U[s.id] = await phone(b, s.name, y.data.user.link);
    }
    const viec = stages.reduce((n, s) => n + s.evs.length, 0), o = stages.reduce((n, s) => n + s.evs.reduce((m, e) => m + e.f.length, 0), 0);
    return `${stages.length} khâu, ${viec} việc, ${o} ô (gồm cả ô tiền hàng)`;
  });

  // ================================================================== 2
  sec('2. Trại giống xuất giống; hộ nuôi ghi nhật ký ao và báo thu hoạch');
  await step('Trại giống · Xuất giống: điền đủ mọi ô, lấy mã lô giống cho hộ', async () => {
    const r = await tao('giong', 0); TEXT.maLoGiong = r.code; return r.note;
  });
  for (const ev of (ST('ho')?.evs || []).filter((e) => e.diary)) {
    await step(`Nhật ký ao · ${ev.name}: điền đủ ${ev.f.length} ô`, async () => {
      const p = U.ho.p;
      await p.goto(B + '/app/nhat-ky'); await p.waitForSelector('#types button');
      await p.click(`#types [data-t="${ev.name}"]`); await p.waitForSelector(`#types [data-t="${ev.name}"].on`);
      const { fields } = build(ev, { kgNew: 0 });
      for (const { f, v } of fields) await fillOne(p, f.k, v);
      const note = `Ghi chú thử: ${ev.name}`;
      await ghiChu(p, '#df', note);
      await save(p, '#df button[type=submit]');
      await confirmAll();
      ev.__typed = { fields, note };
      return fields.map((x) => `${x.f.label}: ${x.v}`).join(' · ');
    });
  }
  await step('Báo thu hoạch 12,5 kg: điền đủ mọi ô, kể cả mục "Ghi thêm"', async () => {
    const p = U.ho.p, ev = ST('ho').evs.find((e) => e.creates);
    await p.goto(B + '/app/tao'); await p.waitForSelector('#fields [name=kg]');
    must(!(await p.locator('#fields [name=maHo]').count()), 'hộ không phải gõ lại mã hộ của mình');
    const { fields } = build(ev, { kgNew: 12.5, skip: ['maHo'] });
    for (const { f, v } of fields) await fillOne(p, f.k, v);
    const note = 'Ghi chú thử: Thu hoạch';
    await ghiChu(p, '#cf', note);
    await p.screenshot({ path: SH + 'n1-ho-thu-hoach-du-o.png', fullPage: true });
    await save(p, '#save');
    await confirmAll();
    hoLot = (await apiGet('/lots?status=&limit=50')).lots.find((l) => l.maHo === 'H31');
    must(hoLot, 'không thấy lô của hộ H31');
    const e = await lastEv(hoLot.id, 'ho', ev.name);
    eq(e.data.maHo, 'H31', 'mã hộ app tự điền');
    return `${hoLot.code} · ${verify(e, fields, null, note) + 1} ô khớp (mã hộ app tự điền)`;
  });
  await step('Mọi lần ghi nhật ký ao nằm đúng trong hồ sơ lô của hộ, khớp từng ô', async () => {
    const d = await apiGet('/lots/' + hoLot.id);
    let n = 0;
    for (const ev of ST('ho').evs.filter((e) => e.diary)) {
      must(ev.__typed, `chưa ghi được ${ev.name}`);
      n += verify(d.diary.find((e) => e.type === ev.name), ev.__typed.fields, null, ev.__typed.note);
    }
    return `${d.diary.length} lần ghi nhật ký, ${n} ô khớp`;
  });

  // ================================================================== 3
  sec('3. Các khâu tạo lô: lái, điểm gom, vựa');
  const made = {};
  for (const [role, kgNew] of [['lai', 40], ['gom', 60.5], ['vua', 80]]) {
    const s = ST(role); if (!s) continue;
    await step(`${s.name} · ${s.evs.find((e) => e.creates).name}: điền đủ mọi ô và phần tiền hàng`, async () => {
      const r = await tao(role, kgNew, role === 'vua' ? 'n2-vua-nhap-vua-du-o.png' : null);
      made[role] = r; return r.note;
    });
    for (const ev of s.evs.filter((e) => !e.creates && !e.diary)) {
      await step(`${s.name} · ${ev.name}: điền đủ ${ev.f.filter((f) => !f.money).length} ô`, async () => {
        must(made[role], 'chưa tạo được lô ở bước trước');
        return ghi(role, made[role].code, ev);
      });
    }
  }
  V = made.vua;

  // ================================================================== 4
  sec('4. Các khâu sau ghi vào cùng một lô của vựa');
  for (const s of stages.filter((x) => !['giong', 'ho', 'lai', 'gom', 'vua'].includes(x.id))) {
    for (const ev of s.evs.filter((e) => !e.diary)) {
      await step(`${s.name} · ${ev.name}: điền đủ ${ev.f.filter((f) => !f.money).length} ô${ev.money ? ' và phần tiền hàng' : ''}`, async () => {
        must(V, 'chưa có lô của vựa');
        return ghi(s.id, V.code, ev, s.id === 'xk' && /Nhận hàng/.test(ev.name) ? 'n3-cong-ty-nhan-hang-du-o.png' : s.id === 'xk' && ev.name === 'Xuất khẩu' ? 'n4-xuat-khau-du-o.png' : null);
      });
    }
  }

  // ================================================================== 5
  sec('5. Sau khi nhập hết: số liệu trước sau khớp nhau, trang công khai không lộ ô nội bộ');
  await step('Khối lượng của lô vựa sau mọi lần ghi khớp với các số đã gõ, sổ kiểm soát không có điểm chưa rõ lý do', async () => {
    const d = await apiGet('/lots/' + V.lot.id);
    const c = d.control;
    must(c, 'không có sổ kiểm soát cho lô');
    eq(c.chuaRo || 0, 0, 'số kg chưa rõ lý do');
    // Hao hụt phải bằng đúng kg loại ra ghi sau lúc nhập vựa cộng hao khi sơ chế, chế biến: không mất kg nào không có giải thích.
    // (Kg loại ra ngay lúc nhập vựa không nằm trong số mua vào, nên không tính là hao hụt.)
    const loiLucNhap = vn(d.events.find((e) => e.type === 'Nhập vựa' && !e.void)?.data?.kgLoi) || 0;
    must(Math.abs(c.hao - ((c.loaiRa || 0) - loiLucNhap) - (c.haoCB || 0)) < 0.011, `hao ${c.hao} kg khác (loại ra ${c.loaiRa} - ${loiLucNhap} lúc nhập) + hao chế biến ${c.haoCB}`);
    must(Math.abs(c.kgIn - c.hao - c.kgNow) < 0.011, 'mua vào trừ hao hụt khác hiện còn');
    const w = d.warnings.filter((x) => /Khối lượng|kê khai/.test(x.b));
    must(!w.length, 'phần đối chiếu của lô còn nhắc: ' + w.map((x) => x.b + ' ' + x.t).join('; '));
    return `mua vào ${vnStr(c.kgIn)} kg · hiện còn ${vnStr(c.kgNow)} kg · hao ${vnStr(c.hao || 0)} kg = loại ra sau lúc nhập ${vnStr((c.loaiRa || 0) - loiLucNhap)} kg + hao sơ chế, chế biến ${vnStr(c.haoCB || 0)} kg · ${d.events.filter((e) => !e.void).length} lần ghi`;
  });
  await step('Trang công khai của lô: không hiện giá, tên bên giao nhận, số chứng từ nội bộ; có hiện các ô công khai', async () => {
    const pub = await (await b.newContext({ ...PHONE })).newPage(); watch(pub, 'người mua');
    await pub.goto(`${B}/xem/${encodeURIComponent(V.code)}`);
    await pub.waitForSelector('body');
    for (const sm of await pub.locator('details:not([open]) > summary').all()) await sm.click().catch(() => {});
    const t = flat(await pub.innerText('body'));
    const leak = typedAll.filter((x) => !x.f.pub && x.f.type === 't' && t.includes(x.v)).map((x) => `${x.f.label}: ${x.v}`);
    must(!leak.length, 'ô nội bộ lộ ra trang công khai: ' + leak.join('; '));
    for (const bad of ['180.000', '14,5 USD', '25.450', 'Vựa Tư Thử trả', 'Ghi chú thử']) must(!t.includes(bad), `trang công khai có "${bad}"`);
    await pub.screenshot({ path: SH + 'n5-trang-cong-khai.png', fullPage: true });
    const seen = typedAll.filter((x) => x.f.pub && x.f.type === 't' && t.includes(x.v)).length;
    return `không lộ ô nội bộ nào trong ${typedAll.filter((x) => !x.f.pub && x.f.type === 't').length} ô chữ nội bộ đã gõ; thấy ${seen} giá trị công khai`;
  });
  await step('Tổng kết: mọi việc của mọi khâu đã được điền hết và lưu đúng', async () => {
    const viec = stages.reduce((n, s) => n + s.evs.length, 0);
    eq(nViec, viec, 'số việc đã điền hết và đối chiếu');
    return `${nViec}/${viec} việc, ${nO} ô đã gõ khớp với dữ liệu lưu`;
  });

  await b.close();
  const ok = results.filter((r) => r.ok).length;
  fs.writeFileSync(OUT + 'ket-qua-nhap-het.json', JSON.stringify({ at: new Date().toISOString(), ok, total: results.length, viec: nViec, o: nO, results, consoleErrors: errs }, null, 2));
  console.log(`\nKẾT QUẢ: ${ok}/${results.length} bước đạt · ${nViec} việc · ${nO} ô khớp · lỗi trên trình duyệt: ${errs.length}`);
  for (const e of errs.slice(0, 20)) console.log('  ! ' + e);
  process.exit(ok === results.length && !errs.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
