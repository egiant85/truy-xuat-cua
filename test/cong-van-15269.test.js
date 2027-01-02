// Kiểm thử phần bổ sung theo 8 nhóm dữ liệu truy xuất toàn trình (9 mục).
// Mọi tên, mã, số giấy trong tệp này là dữ liệu giả định.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'txc-cv-'));
process.env.DATA_DIR = dir;
process.env.ADMIN_PASSWORD = 'matkhau-thu-123';
process.env.BASE_URL = 'http://txc.test';
delete process.env.ANTHROPIC_API_KEY;
delete process.env.ANTHROPIC_AUTH_TOKEN;

let server, base;
class Client {
  constructor() { this.cookie = ''; }
  async req(p, { method = 'GET', body } = {}) {
    const headers = {};
    if (this.cookie) headers.cookie = this.cookie;
    if (method !== 'GET') headers['x-txc'] = '1';
    if (body !== undefined) headers['content-type'] = 'application/json';
    const r = await fetch(base + p, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, redirect: 'manual' });
    const sc = r.headers.get('set-cookie');
    if (sc) this.cookie = sc.split(';')[0];
    const ct = r.headers.get('content-type') || '';
    return { status: r.status, data: ct.includes('json') ? await r.json() : await r.text(), headers: r.headers };
  }
  get(p) { return this.req(p); }
  post(p, body) { return this.req(p, { method: 'POST', body: body ?? {} }); }
  put(p, body) { return this.req(p, { method: 'PUT', body }); }
  patch(p, body) { return this.req(p, { method: 'PATCH', body }); }
  del(p) { return this.req(p, { method: 'DELETE' }); }
}
const admin = new Client(), khach = new Client(), U = {};
const ok = (r, status = 200) => { assert.equal(r.status, status, `được ${r.status}: ${JSON.stringify(r.data).slice(0, 400)}`); return r.data; };
const loi = (r, re, status = 400) => { assert.equal(r.status, status, `được ${r.status}: ${JSON.stringify(r.data).slice(0, 400)}`); assert.match(String(r.data.error), re); };
const ymd = (d) => new Date(Date.now() + 7 * 3600e3 + d * 864e5).toISOString().slice(0, 10);
const dmy = (d) => ymd(d).split('-').reverse().join('/');
const near = (a, b, m = '') => assert.ok(Math.abs(Number(a) - Number(b)) < 0.011, `${m} được ${a}, cần ${b}`);

const taoLo = (c, role, type, data) => c.post('/api/lots', { role, event: { type, data } });
const thu = async (maHo, kg, data = {}, c = admin) => ok(await taoLo(c, 'ho', 'Thu hoạch', { maHo, kg: String(kg), ...data })).lot;
const nhatKy = (maHo, type, data, c = admin) => c.post('/api/events', { role: 'ho', type, maHo, data });
const ghi = (role, type, code, data = {}, c = admin) => c.post('/api/events', { role, type, codes: [].concat(code), data });
const ghep = (ids, lay, x = {}, c = admin) => c.post('/api/lots/merge', { ids, kind: 'lo', role: 'vua', ...(lay ? { lay } : {}), ...x });
const xem = async (code, lang = '') => (await khach.get(`/xem/${code}${lang ? '?lang=' + lang : ''}`)).data;
const chiTiet = async (id, c = admin) => ok(await c.get(`/api/lots/${id}`));
const con = async (code) => ok(await admin.get(`/api/lookup/${code}`)).lot.kgCon;
const giong = async (x = {}, c = admin) => ok(await taoLo(c, 'giong', 'Xuất giống', { maTrai: 'TG-01', maLua: 'LUA-A', ngayXuat: ymd(-90), soCon: '5000', giayTrai: 'Giấy đủ điều kiện TEST-01', hanGiay: ymd(300), kiemDich: 'KDG-TEST-01', xetNghiem: 'Đạt', ...x })).lot;
const nguoi = async (kind, x) => {
  const r = ok(await admin.post('/api/users', { kind, ...x }));
  const c = new Client();
  if (r.user.link) await c.get(new URL(r.user.link).pathname); else ok(await c.post('/api/login', { login: x.login, password: x.password }));
  c.id = r.user.id;
  return c;
};
// Nhật ký đầy đủ của một hộ.
const nhatKyDu = async (maHo, maLoGiong, ao = 'Ao 1') => {
  ok(await nhatKy(maHo, 'Thả giống', { ao, ngayTha: ymd(-80), soLuong: '1000', ...(maLoGiong ? { maLoGiong } : { nguonGiong: 'Trại TG-09' }) }));
  ok(await nhatKy(maHo, 'Cho ăn', { ao, thucAn: 'Cá tạp', luong: '12', soLoTA: 'TA-0101' }));
  ok(await nhatKy(maHo, 'Dùng thuốc, chế phẩm', { ao, loaiSP: 'Chế phẩm sinh học', tenSP: 'Men vi sinh TEST', soLoSP: 'MVS-77', lieuLuong: '2 lít một công', ngayDung: ymd(-40), ngayNgung: ymd(-20) }));
  ok(await nhatKy(maHo, 'Nhật ký nuôi', { ao, tinhTrang: 'Khỏe', viecLam: 'Thay nước', doMan: '15', doPH: '7,8' }));
};

before(async () => {
  const { createApp } = await import('../server.js');
  const { app } = createApp();
  await new Promise((done) => { server = app.listen(0, done); });
  base = `http://127.0.0.1:${server.address().port}`;
  ok(await admin.post('/api/login', { login: 'admin', password: 'matkhau-thu-123' }));
  ok(await admin.put('/api/settings', { company: 'Công ty Thử Nghiệm', address: 'Số 1 đường Thử, Cà Mau', hs: '030633' }));
  U.trai = await nguoi('worker', { name: 'Trại giống thử', role: 'giong', needsApproval: false });
  U.ho = await nguoi('farmer', { name: 'Hộ thử', maHo: 'HK01', xa: 'Tân Ân', needsApproval: false });
  U.giup = await nguoi('helper', { name: 'Người ghi giúp thử', households: [{ maHo: 'HK02', xa: 'Viên An' }], needsApproval: false });
  U.lai = await nguoi('worker', { name: 'Lái thử', role: 'lai', needsApproval: false });
  U.vua = await nguoi('worker', { name: 'Vựa thử', role: 'vua' });
  U.goi = await nguoi('worker', { name: 'Đóng gói thử', role: 'goi' });
  U.xe = await nguoi('worker', { name: 'Tài xế thử', role: 'xe' });
  U.coso = await nguoi('coso', { name: 'Cơ sở đứng tên mã thử', login: 'coso-thu', password: 'matkhau-coso-1' });
});
after(async () => {
  await new Promise((done) => server.close(done));
  const { getDb } = await import('../src/db.js');
  getDb()?.close(); // bản đám mây và bản chạy thử giữ dữ liệu ở chỗ khác
  fs.rmSync(dir, { recursive: true, force: true });
});

// ===================== mục 1 =====================
test('Mục 1. Trại giống là khâu đầu chuỗi, ghi đủ mã trại, giấy và hạn, mã lứa, ngày xuất, số con, kiểm dịch, xét nghiệm', async () => {
  const st = ok(await admin.get('/api/me')).stages;
  assert.equal(st[0].id, 'giong'); assert.equal(st[1].id, 'ho');
  const keys = st[0].evs[0].f.map((f) => f.k);
  for (const k of ['maTrai', 'giayTrai', 'hanGiay', 'maLua', 'ngayXuat', 'soCon', 'kiemDich', 'xetNghiem']) assert.ok(keys.includes(k), k);
  const l = await giong({}, U.trai);
  assert.equal(l.kind, 'giong'); assert.equal(l.soCon, 5000); assert.equal(l.kg, null);
  for (const k of ['maTrai', 'maLua', 'ngayXuat', 'soCon']) {
    const d = { maTrai: 'TG-01', maLua: 'LUA-B', ngayXuat: ymd(-5), soCon: '100' }; delete d[k];
    assert.equal((await taoLo(U.trai, 'giong', 'Xuất giống', d)).status, 400, k);
  }
  loi(await taoLo(U.trai, 'giong', 'Xuất giống', { maTrai: 'TG-01', maLua: 'B', ngayXuat: ymd(-5), soCon: '0' }), /số con/i);
  loi(await taoLo(U.trai, 'giong', 'Xuất giống', { maTrai: 'TG-01', maLua: 'B', ngayXuat: ymd(2), soCon: '10' }), /chưa tới/);
});

test('Mục 1. Hộ quét mã lô giống: lấy đúng lô, không thả quá số con, hủy thì trả lại số con', async () => {
  const l = await giong({ maLua: 'LUA-Q', soCon: '3000' });
  const look = ok(await U.ho.get(`/api/lookup/${l.code}?scan=1`));
  assert.equal(look.lot.kind, 'giong');
  assert.deepEqual({ t: look.lot.giong.maTrai, lua: look.lot.giong.maLua, con: look.lot.giong.conLai }, { t: 'TG-01', lua: 'LUA-Q', con: 3000 });
  const r = ok(await nhatKy('HK01', 'Thả giống', { maLoGiong: l.code.toLowerCase(), ngayTha: ymd(-60), soLuong: '2000' }, U.ho));
  const d = r.events[0].data;
  assert.equal(d.maLoGiong, l.code); assert.match(d.nguonGiong, /TG-01/);
  assert.equal(ok(await admin.get(`/api/lookup/${l.code}`)).lot.giong.conLai, 1000);
  loi(await nhatKy('HK01', 'Thả giống', { maLoGiong: l.code, soLuong: '1001' }, U.ho), /còn 1\.000 con/);
  loi(await nhatKy('HK01', 'Thả giống', { maLoGiong: 'TXC-KHONG-CO', soLuong: '1' }, U.ho), /Không thấy mã lô giống/, 404);
  const cua = await thu('HK01', 10);
  loi(await nhatKy('HK01', 'Thả giống', { maLoGiong: cua.code, soLuong: '1' }, U.ho), /không phải lô giống/);
  loi(await nhatKy('HK01', 'Thả giống', { maLoGiong: l.code, ngayTha: ymd(-91), soLuong: '1' }, U.ho), /ngày/i);
  // Đã có hộ thả thì không hủy được lần xuất giống; hủy lần thả trước rồi mới hủy được.
  const evG = (await chiTiet(l.id)).events.find((e) => e.type === 'Xuất giống');
  loi(await admin.post(`/api/events/${evG.id}/void`, { reason: 'Ghi nhầm' }), /Đã có hộ ghi thả giống/);
  ok(await admin.post(`/api/events/${r.events[0].id}/void`, { reason: 'Ghi nhầm' }));
  assert.equal(ok(await admin.get(`/api/lookup/${l.code}`)).lot.giong.conLai, 3000);
  ok(await admin.post(`/api/events/${evG.id}/void`, { reason: 'Ghi nhầm' }));
});

test('Mục 1. Lô giống không ghép, không tách, không đóng thùng; trại in được tem của lô mình', async () => {
  const l = await giong({ maLua: 'LUA-K' }, U.trai), cua = await thu('HK01', 10);
  loi(await ghep([l.id, cua.id]), /giống/);
  assert.equal((await admin.post(`/api/lots/${l.id}/split`, { parts: ['1', '2'] })).status, 400);
  assert.equal((await admin.post(`/api/lots/${l.id}/boxes`, { n: 2 })).status, 400);
  const tem = await U.trai.get(`/in/tem?lot=${l.id}`);
  assert.equal(tem.status, 200); assert.match(tem.data, /MÃ LÔ GIỐNG/); assert.match(tem.data, /5\.000/);
  assert.equal((await U.trai.get(`/in/tem?lot=${cua.id}`)).status, 404);
  assert.equal((await U.trai.get(`/in/tem?codes=${cua.code}`)).status, 404);
});

test('Mục 1. Trang người mua có khâu Trại giống ở đầu hành trình khi hộ đã quét mã', async () => {
  const g = await giong({ maLua: 'LUA-TRANG' });
  ok(await nhatKy('HK11', 'Thả giống', { maLoGiong: g.code, ngayTha: ymd(-60), soLuong: '500' }));
  const l = await thu('HK11', 20);
  const html = await xem(l.code);
  const a = html.indexOf('Xuất giống'), b = html.indexOf('Thu hoạch');
  assert.ok(a > 0 && a < b); assert.match(html, /LUA-TRANG/);
  const hg = await xem(g.code);
  assert.match(hg, /Mã lô giống/); assert.match(hg, /5\.000 con/);
});

// ===================== mục 2 =====================
test('Mục 2. Đủ ô mới ở hộ, vựa, đóng gói, xuất khẩu; lưu được và đọc lại đúng', async () => {
  const g = await giong({ maLua: 'LUA-2' });
  await nhatKyDu('HK21', g.code);
  const l = await thu('HK21', 100, { ao: 'Ao 1', tieuChuan: 'VietGAP', hanCN: ymd(200), hinhThuc: 'Nuôi' });
  ok(await ghi('vua', 'Giữ cua tại vựa', l.code, { ngayVao: ymd(-1), ngayRa: ymd(0), cachGiu: 'Thả bể nước', hoaChat: 'Không', giayVua: 'Giấy vựa TEST-02', hanGiay: ymd(100) }, U.vua));
  ok(await ghi('goi', 'Kiểm tra chất lượng', l.code, { chatLuong: 'Đạt', noiDungKiem: 'Cua sống khỏe, đủ càng', soPhieuKN: 'KN-TEST-3', ngayKN: ymd(0) }, U.goi));
  ok(await ghi('goi', 'Kiểm dịch, chứng thư', l.code, { soGiay: 'KD-TEST-4', coQuan: 'Cơ quan kiểm dịch giả định', ngayCap: ymd(0), soChungThu: 'CT-TEST-5', hanGiay: ymd(60) }, U.goi));
  ok(await ghi('xk', 'Xuất khẩu', l.code, { giaoCho: 'Khách nhập khẩu thử', cuaKhau: 'Móng Cái', container: 'TEST1234567', kg: '100' }));
  const d = await chiTiet(l.id), co = (t) => d.events.find((e) => e.type === t).data;
  assert.equal(co('Giữ cua tại vựa').hoaChat, 'Không'); assert.equal(co('Xuất khẩu').container, 'TEST1234567');
  assert.equal(co('Kiểm dịch, chứng thư').soChungThu, 'CT-TEST-5');
  const thuoc = d.diary.find((e) => e.type === 'Dùng thuốc, chế phẩm').data;
  assert.deepEqual([thuoc.soLoSP, thuoc.lieuLuong, thuoc.ngayNgung], ['MVS-77', '2 lít một công', ymd(-20)]);
  assert.ok(d.diary.some((e) => e.type === 'Nhật ký nuôi')); assert.ok(d.diary.some((e) => e.type === 'Cho ăn' && e.data.soLoTA === 'TA-0101'));
  loi(await ghi('vua', 'Giữ cua tại vựa', l.code, { ngayVao: ymd(0), ngayRa: ymd(-3) }), /ngày/i);
  loi(await nhatKy('HK21', 'Nhật ký nuôi', { doPH: '20' }), /pH/i);
});

test('Mục 2. Không lưu số căn cước ở bất kỳ ô nào', async () => {
  const so = ['001099000123', '001 099 000 123', '0010 9900 0123', '001.099.000.123', '096099000123', '010099000123'];
  for (const x of so) {
    loi(await nhatKy('HK21', 'Nhật ký nuôi', { viecLam: `Chủ ao ${x}` }), /căn cước/);
    loi(await admin.post('/api/users', { kind: 'worker', role: 'xe', name: `Tài ${x}` }), /căn cước/);
    loi(await admin.post('/api/places', { name: 'Ao thử', address: x }), /căn cước/);
    loi(await admin.put('/api/settings', { address: x }), /căn cước/);
    loi(await admin.post('/api/events', { role: 'ho', type: 'Cho ăn', maHo: 'HK21', note: x, data: { thucAn: 'Cá' } }), /căn cước/);
  }
  loi(await admin.post('/api/phieu', { date: ymd(0), thu: [{ maHo: 'H1', kg: '1', xa: so[0] }] }), /căn cước/);
  // Số điện thoại công ty, số tờ khai hải quan 12 số không bị nhầm là căn cước.
  ok(await admin.put('/api/settings', { hotline: '0290 000 0000' }));
  const l = await thu('HK21', 5);
  for (const toKhaiHQ of ['307000000000', '000000000000']) ok(await ghi('ck', 'Thông quan xuất', l.code, { toKhaiHQ }));
  const sach = (x, ten) => assert.ok(!JSON.stringify(x).replace(/[\s.]/g, '').includes('001099000123'), ten);
  for (const p of ['/api/users', '/api/places', '/api/settings', '/api/lots?limit=500', '/api/audit', '/api/pending', `/api/lots/${l.id}`]) sach(ok(await admin.get(p)), p);
  const db = (await import('../src/db.js')).getDb();
  if (db) for (const t of ['events', 'users', 'places', 'lots', 'settings', 'audit', 'phieu']) sach(db.prepare(`SELECT * FROM ${t}`).all(), t);
});

test('Mục 2. Mã nội bộ, tọa độ, số đo không bị nhận nhầm là số căn cước', async () => {
  const { coCanCuoc } = await import('../src/api.js');
  // Mã app tự sinh có lúc gồm toàn chữ số ở cuối; tọa độ điện thoại có lúc đủ 12 số lẻ.
  for (const b of [{ grps: ['emjwx0k0123456789012'.slice(0, 20)] }, { ids: ['lmjwxk012345678901'] }, { photos: ['mjwxk012345678901a'] }, { lat: 9.012345678901, lng: '105.012345678901' }, { event: { lat: '9.012345678901' } }, { lay: { lmjwxk012345678901: '5' } }]) assert.equal(coCanCuoc(b), false, JSON.stringify(b));
  for (const b of [{ note: '001099000123' }, { ids: ['001099000123'] }, { data: { viecLam: 'cccd001099000123' } }, { thu: [{ xa: '001 099 000 123' }] }, { placeId: 'CCCD001099000123' }, { certs: [{ so: '001099000123' }] }]) assert.equal(coCanCuoc(b), true, JSON.stringify(b));
});

// ===================== mục 3 =====================
test('Mục 3. Mã GS1: đúng số cuối thì nhận, sai thì từ chối, app không tự tạo', async () => {
  const S0 = ok(await admin.get('/api/settings')).settings;
  assert.ok(!S0.gtin && !S0.gln, 'chưa nhập thì phải để trống');
  // Mã ví dụ tự tính số cuối để thử, không phải mã thật của ai.
  ok(await admin.put('/api/settings', { gtin: '0000 0000 0001 7', gln: '0000000000024' }));
  const S = ok(await admin.get('/api/settings')).settings;
  assert.equal(S.gtin, '0000000000017'); assert.equal(S.gln, '0000000000024');
  for (const gtin of ['0000000000018', '000000000001', '12345', 'abc0000000017', '0000000000000']) loi(await admin.put('/api/settings', { gtin }), /GTIN/);
  for (const gln of ['0000000000025', '00000017']) loi(await admin.put('/api/settings', { gln }), /GLN/);
  assert.equal(ok(await admin.get('/api/settings')).settings.gtin, '0000000000017', 'mã sai không được ghi đè mã cũ');
  const p = ok(await admin.post('/api/places', { name: 'Vựa có mã', role: 'vua', gln: '0000000000031' })).place;
  assert.equal(p.gln, '0000000000031');
  loi(await admin.patch(`/api/places/${p.id}`, { gln: '0000000000032' }), /GLN/);
  loi(await admin.post('/api/places', { name: 'Vựa sai mã', gln: '0000000000030' }), /GLN/);
  loi(await admin.put('/api/settings', { crabTypes: [{ name: 'Cua gạch', gtin: '0000000000018' }] }), /GTIN/);
  ok(await admin.put('/api/settings', { crabTypes: [{ name: 'Cua gạch', gtin: '0000000000048' }] }));
  const l = await thu('HK31', 5), html = await xem(l.code);
  assert.match(html, /0000000000017/); assert.match(html, /0000000000024/);
  // Lô ghi loại cua có mã riêng thì hiện mã của loại đó.
  assert.match(await xem((await thu('HK31', 5, { loai: 'Cua gạch' })).code), /0000000000048/);
  ok(await admin.put('/api/settings', { gtin: '', gln: '', crabTypes: [] }));
  assert.ok(!ok(await admin.get('/api/settings')).settings.gtin);
});

test('Mục 3. Số kiểm tra tính đúng theo cả bốn độ dài mã', async () => {
  const { maGs1, gs1SoCuoiDung } = await import('../src/util.js');
  for (const than of ['1234567', '12345678901', '123456789012', '1234567890123']) {
    const dung = [...'0123456789'].filter((c) => gs1SoCuoiDung(than + c));
    assert.equal(dung.length, 1, than);
    assert.equal(maGs1(than + dung[0], 'gtin'), than + dung[0]);
  }
  // Mã ví dụ phổ biến trong tài liệu hướng dẫn tính số kiểm tra của GS1.
  assert.ok(gs1SoCuoiDung('6291041500213'));
});

// ===================== mục 4 =====================
test('Mục 4. Ghép lô lấy một phần kg: không quá số còn, lô nguồn còn đúng phần dư, dùng tiếp được', async () => {
  const a = await thu('HK41', 50), b = await thu('HK42', 30);
  loi(await ghep([a.id, b.id], { [a.id]: '50,5', [b.id]: '10' }), /còn 50 kg, không lấy 50,5 kg/);
  loi(await ghep([a.id, b.id], { [a.id]: '0', [b.id]: '10' }), /lớn hơn 0/);
  loi(await ghep([a.id, b.id], { [a.id]: '-3', [b.id]: '10' }), /lớn hơn 0/);
  assert.equal(await con(a.code), 50, 'lần ghép bị từ chối không được trừ kg');
  const m = ok(await ghep([a.id, b.id], { [a.id]: '20', [b.id]: '30' })).lot;
  near(m.kg, 50); near(await con(a.code), 30); near(await con(b.code), 0);
  const d = await chiTiet(m.id);
  assert.deepEqual(d.tree.map((x) => [x.code, x.kgLay]).sort(), [[a.code, 20], [b.code, 30]].sort());
  assert.match(d.events.find((e) => e.type === 'Gộp lô').data.tuLo, new RegExp(`${a.code} \\(20 kg\\)`));
  // Phần dư ghép tiếp vào lô khác, cũng không quá số còn.
  const c = await thu('HK43', 5);
  loi(await ghep([a.id, c.id], { [a.id]: '31' }), /còn 30 kg/);
  const m2 = ok(await ghep([a.id, c.id], { [a.id]: '30' })).lot;
  near(m2.kg, 35); near(await con(a.code), 0);
  loi(await ghep([a.id, c.id]), /đã gộp vào lô khác rồi/);
});

test('Mục 4. Trang người mua và sổ sản lượng tính theo đúng kg đã lấy', async () => {
  const a = await thu('HK44', 60), b = await thu('HK45', 40);
  const m = ok(await ghep([a.id, b.id], { [a.id]: '15', [b.id]: '40' })).lot;
  const html = await xem(m.code);
  assert.match(html, /Hộ HK44[^<]*15 kg/); assert.match(html, /Hộ HK45[^<]*40 kg/); assert.ok(!/HK44[^<]*60 kg/.test(html));
  // Chia thùng: phần của từng hộ trong một thùng tính theo tỉ lệ, cộng lại bằng kg thùng.
  const box = ok(await admin.post(`/api/lots/${m.id}/boxes`, { n: 5 })).boxes[0];
  const hb = await xem(box.code), kg = [...hb.matchAll(/class="hh">[^<]*· ([\d.,]+) kg/g)].map((x) => Number(x[1].replace('.', '').replace(',', '.')));
  assert.equal(kg.length, 2); near(kg[0] + kg[1], 11); near(Math.min(...kg), 3); assert.match(hb, /tính theo tỉ lệ/);
  const so = ok(await admin.get(`/api/kiem-soat?lot=${m.id}`)).chains[0];
  near(so.chuaRo, 0, 'phần lấy đi ghép không phải hao hụt'); near(so.hao, 0);
  near(so.kgNow, 100, 'cả 45 kg còn ở lô nguồn lẫn 55 kg trong thùng');
  const bk = await admin.get(`/in/bang-ke?lot=${m.id}`);
  assert.equal(bk.status, 200); assert.match(bk.data, /HK44/); assert.match(bk.data, />15</);
  assert.ok(!(await chiTiet(a.id)).warnings.some((w) => /Khối lượng/.test(w.b)), 'lô nguồn không bị báo chênh kg');
});

test('Mục 4. Hủy ghép trả lại đúng kg từng lô, kể cả khi lô nguồn đã lấy tiếp đi nơi khác', async () => {
  const a = await thu('HK46', 50), b = await thu('HK47', 30), c = await thu('HK48', 10);
  const huy = async (m) => admin.post(`/api/events/${(await chiTiet(m.id)).events.find((e) => e.type === 'Gộp lô').id}/void`, { reason: 'Ghép nhầm' });
  const m1 = ok(await ghep([a.id, b.id], { [a.id]: '20', [b.id]: '12,5' })).lot;
  ok(await huy(m1));
  near(await con(a.code), 50); near(await con(b.code), 30);
  // Ghép hai lần rồi hủy lần đầu: chỉ trả lại phần của lần đầu.
  const m2 = ok(await ghep([a.id, b.id], { [a.id]: '20', [b.id]: '30' })).lot;
  const m3 = ok(await ghep([a.id, c.id], { [a.id]: '25' })).lot;
  near(await con(a.code), 5);
  ok(await huy(m2));
  near(await con(a.code), 25); near(await con(b.code), 30); near(m3.kg, 35);
  ok(await huy(m3));
  near(await con(a.code), 50); near(await con(c.code), 10);
  // Lấy hết phần còn lại rồi hủy lần lấy một phần.
  const m4 = ok(await ghep([a.id, b.id], { [a.id]: '20', [b.id]: '1' })).lot;
  const m5 = ok(await ghep([a.id, c.id])).lot;
  near(m5.kg, 40); near(await con(a.code), 0);
  ok(await huy(m4));
  near(await con(a.code), 20, 'chỉ trả 20 kg, 30 kg kia đã ở lô khác'); near(await con(b.code), 30);
  const so = ok(await admin.get(`/api/kiem-soat?lot=${a.id}`)).chains[0];
  // Chuỗi của lô A lúc này: A còn 20 kg, lô ghép với C 40 kg; lô B không còn dính vào vì lần ghép đã hủy.
  near(so.chuaRo, 0); near(so.kgNow, 60);
});

test('Mục 4. Phiếu ngày ghi đủ kg lấy từ từng dòng thu mua, cộng lại không quá số đã mua', async () => {
  const r = ok(await admin.post('/api/phieu', { date: ymd(0), thu: [{ maHo: 'HP1', kg: '30' }, { maHo: 'HP2', kg: '20' }], dong: [{ tu: '1', kg: '10' }, { tu: '1-2', kg: '40' }] }));
  assert.equal(r.boxes.length, 2);
  for (const [maHo, kg] of [['HP1', 30], ['HP2', 20]]) {
    const l = ok(await admin.get('/api/lots?limit=500')).lots.find((x) => x.maHo === maHo);
    near((await chiTiet(l.id)).children.reduce((a, c) => a + c.kgLay, 0), kg, maHo);
  }
});

// ===================== mục 5 =====================
test('Mục 5. Hộ không đồng ý công khai: trang người mua ẩn mã hộ ở mọi chỗ, cả ba thứ tiếng', async () => {
  const ao = ok(await admin.post('/api/places', { name: 'Ao nhà thử', kind: 'ao', role: 'ho', maHo: 'HK01', xa: 'Tân Ân', lat: '8.9', lng: '105.1', certs: [{ ten: 'VietGAP', so: 'VG-HK01-9', hetHan: ymd(200) }] })).place;
  assert.ok(ao);
  ok(await nhatKy('HK01', 'Nhật ký nuôi', { tinhTrang: 'Khỏe', viecLam: 'Thay nước ao hộ HK01' }));
  const l = await thu('HK01', 40, { ao: 'Ao số 2 hộ HK01' }), l2 = await thu('HK52', 10);
  const m = ok(await ghep([l.id, l2.id], null, { packer: 'Vựa của HK01' })).lot;
  assert.match(await xem(m.code), /HK01/, 'chưa trả lời thì hiện như trước');
  loi(await U.ho.post('/api/cong-khai', { maHo: 'HK52', dongY: false }), /hộ của mình/, 403);
  loi(await U.lai.post('/api/cong-khai', { maHo: 'HK01', dongY: false }), /hộ của mình/, 403);
  loi(await U.ho.post('/api/cong-khai', { maHo: 'HK01' }), /đồng ý/);
  ok(await U.ho.post('/api/cong-khai', { maHo: 'HK01', dongY: false }));
  for (const lang of ['', 'en', 'zh']) for (const code of [l.code, m.code]) {
    const html = (await xem(code, lang)).replaceAll(l.code, '');
    assert.ok(!html.includes('HK01'), `${lang || 'vi'} ${code}: ${html.match(/.{60}HK01.{40}/s)?.[0]}`);
  }
  const html = await xem(m.code);
  assert.match(html, /Hộ không công khai mã/); assert.match(html, /HK52/, 'hộ khác vẫn hiện'); assert.match(html, /40 kg/, 'số kg vẫn đủ');
  assert.ok(!JSON.stringify(ok(await admin.get(`/api/export/${m.id}/8-nhom.json`))).includes('HK01'), 'gói 8 nhóm cũng ẩn');
  assert.match(JSON.stringify(await chiTiet(m.id)), /HK01/, 'công ty vẫn thấy mã hộ');
  // Phiếu ngày không đưa mã của hộ này vào mã lô.
  ok(await admin.post('/api/phieu', { date: ymd(0), thu: [{ maHo: 'HK01', kg: '7' }], dong: [{ tu: '1', kg: '7' }] }));
  const ds = ok(await admin.get('/api/lots?q=HK01&limit=50')).lots;
  assert.ok(ds.length && ds.every((x) => !x.code.includes('HK01')));
  ok(await U.ho.post('/api/cong-khai', { maHo: 'HK01', dongY: true }));
  assert.match(await xem(m.code), /Hộ HK01/);
  const nk = ok(await admin.get('/api/audit')).rows.filter((x) => x.action === 'cong-khai-ma-ho');
  assert.ok(nk.length >= 2);
});

test('Mục 5. Hộ, người ghi giúp chỉ thấy và chọn cho hộ của mình; công ty ghi thay được', async () => {
  assert.deepEqual(ok(await U.ho.get('/api/cong-khai')).ds.map((x) => x.maHo), ['HK01']);
  assert.deepEqual(ok(await U.giup.get('/api/cong-khai')).ds.map((x) => x.maHo), ['HK02']);
  assert.equal((await U.lai.get('/api/cong-khai')).status, 403);
  ok(await U.giup.post('/api/cong-khai', { maHo: 'hk02', dongY: false }));
  assert.equal(ok(await admin.get('/api/cong-khai')).ds.find((x) => x.maHo === 'HK02').dongY, false);
  ok(await admin.post('/api/cong-khai', { maHo: 'HK02', dongY: true }));
});

// ===================== mục 6 =====================
test('Mục 6. Báo giấy hết hạn và còn dưới 30 ngày, đúng mốc 30 ngày', async () => {
  ok(await admin.post('/api/places', { name: 'Xưởng giấy thử', role: 'xk', certs: [{ ten: 'Giấy A hết hạn', hetHan: ymd(-1) }, { ten: 'Giấy B hôm nay', hetHan: ymd(0) }, { ten: 'Giấy C 29 ngày', hetHan: ymd(29) }, { ten: 'Giấy D đúng 30 ngày', hetHan: ymd(30) }, { ten: 'Giấy E xa', hetHan: ymd(200) }] }));
  const t = ok(await admin.get('/api/dashboard')).giay.filter((g) => g.noi === 'Xưởng giấy thử');
  assert.deepEqual(t.map((g) => [g.ten, g.het]), [['Giấy A hết hạn', true], ['Giấy B hôm nay', false], ['Giấy C 29 ngày', false]]);
  assert.match(t[0].t, new RegExp(`đã hết hạn ngày ${dmy(-1)}`)); assert.match(t[1].t, /hết hạn hôm nay/); assert.match(t[2].t, /còn 29 ngày/);
  // Giấy ghi ở trại giống, hộ nuôi, vựa, chứng thư cũng được báo; giấy cấp lại thì thôi báo.
  await giong({ maTrai: 'TG-60', maLua: 'X', giayTrai: 'Giấy trại TEST', hanGiay: ymd(10) });
  const l = await thu('HK61', 20, { tieuChuan: 'ASC', hanCN: ymd(5) });
  ok(await ghi('vua', 'Giữ cua tại vựa', l.code, { ngayVao: ymd(0), giayVua: 'Giấy vựa 60', hanGiay: ymd(-2) }, U.vua));
  ok(await ghi('goi', 'Kiểm dịch, chứng thư', l.code, { soGiay: 'K1', soChungThu: 'CT-60', hanGiay: ymd(3) }));
  let g = ok(await admin.get('/api/dashboard')).giay.map((x) => x.t);
  for (const re of [/Trại giống TG-60: Giấy trại TEST còn 10 ngày/, /Hộ HK61: ASC còn 5 ngày/, /Giấy vựa 60 đã hết hạn/, /CT-60 còn 3 ngày/]) assert.ok(g.some((x) => re.test(x)), `${re} trong ${g.join(' | ')}`);
  await giong({ maTrai: 'TG-60', maLua: 'Y', giayTrai: 'Giấy trại TEST', hanGiay: ymd(365) });
  g = ok(await admin.get('/api/dashboard')).giay.map((x) => x.t);
  assert.ok(!g.some((x) => /TG-60/.test(x)));
  assert.ok((await chiTiet(l.id)).warnings.some((w) => /hết hạn lúc ghi/.test(w.b)));
});

test('Mục 6. Báo thu hoạch trước ngày ngưng thuốc: báo ngay, ở Tổng quan và ở lô; đủ ngày thì không báo', async () => {
  ok(await nhatKy('HK62', 'Dùng thuốc, chế phẩm', { loaiSP: 'Thuốc', tenSP: 'Thuốc thử T1', ngayDung: ymd(-5), ngayNgung: ymd(4) }));
  const r = ok(await taoLo(admin, 'ho', 'Thu hoạch', { maHo: 'HK62', kg: '25' }));
  assert.match(r.canhBao[0], new RegExp(`HK62 thu hoạch ngày ${dmy(0)}.*trước ngày ngưng Thuốc thử T1 là ${dmy(4)}`));
  assert.ok(ok(await admin.get('/api/dashboard')).thuoc.some((x) => x.lot === r.lot.code));
  assert.ok((await chiTiet(r.lot.id)).warnings.some((w) => w.b === 'Thu hoạch trước ngày ngưng thuốc'));
  // Lô ghép từ lô đó cũng mang cảnh báo.
  const b = await thu('HK63', 5), m = ok(await ghep([r.lot.id, b.id])).lot;
  assert.ok((await chiTiet(m.id)).warnings.some((w) => w.b === 'Thu hoạch trước ngày ngưng thuốc'));
  // Lái mua tại ao được báo câu chung, không lộ tên thuốc.
  const mua = ok(await taoLo(U.lai, 'lai', 'Mua tại ao', { tuHo: 'HK62', kg: '10' }));
  assert.match(mua.canhBao[0], /ngưng thuốc/); assert.ok(!JSON.stringify(mua).includes('Thuốc thử'));
  // Ngày ngưng đúng hôm nay hoặc đã qua: không báo.
  ok(await nhatKy('HK64', 'Dùng thuốc, chế phẩm', { tenSP: 'Thuốc thử T2', ngayDung: ymd(-9), ngayNgung: ymd(0) }));
  assert.equal(ok(await taoLo(admin, 'ho', 'Thu hoạch', { maHo: 'HK64', kg: '5' })).canhBao, undefined);
  // Cảnh báo an toàn không lên trang người mua.
  assert.ok(!/trước ngày ngưng/.test(await xem(r.lot.code)));
});

// ===================== mục 7 =====================
let coAo7 = false;
const loDu = async () => {
  const g = await giong({ maLua: 'LUA-7' });
  if (!coAo7) ok(await admin.post('/api/places', { name: 'Ao mẫu 7', code: 'AO-HK71', kind: 'ao', role: 'ho', maHo: 'HK71', xa: 'Tân Ân', lat: '8.81234', lng: '105.01234' }));
  coAo7 = true;
  await nhatKyDu('HK71', g.code);
  const l = ok(await admin.post('/api/lots', { role: 'ho', xa: 'Tân Ân', event: { type: 'Thu hoạch', lat: 8.81234, lng: 105.01234, note: 'GHI-CHU-NOI-BO', data: { maHo: 'HK71', kg: '100', ao: 'Ao 1', hinhThuc: 'Nuôi', tieuChuan: 'VietGAP', loai: 'Cua gạch', banCho: 'NGUOI-MUA-RIENG' } } })).lot;
  ok(await ghi('vua', 'Nhập vựa', l.code, { nhanTu: 'Lái thử', kg: '100', gia: '185000', traNgay: 'no' }));
  ok(await ghi('vua', 'Giữ cua tại vựa', l.code, { ngayVao: ymd(0), cachGiu: 'Giữ khô, phun ẩm', hoaChat: 'Không' }));
  ok(await ghi('goi', 'Đóng thùng', l.code, { coSo: 'Cơ sở đóng gói thử', thung: '10', kg: '100' }));
  ok(await ghi('goi', 'Kiểm tra chất lượng', l.code, { chatLuong: 'Đạt', noiDungKiem: 'Sạch bùn, buộc dây chắc' }));
  ok(await ghi('goi', 'Kiểm dịch, chứng thư', l.code, { soGiay: 'KD-7', coQuan: 'Cơ quan thử', ngayCap: ymd(0), soChungThu: 'CT-7', hanGiay: ymd(90) }));
  ok(await ghi('xe', 'Lấy hàng', l.code, { bienSo: '69C-111.11', diemDi: 'Vựa thử', diemDen: 'Móng Cái' }));
  return l;
};
test('Mục 7. Bảng 8 nhóm theo lô: nêu đúng nhóm thiếu, ô thiếu, hộ thiếu', async () => {
  const l = await loDu();
  let b = (await chiTiet(l.id)).nhom8;
  assert.equal(b.nhom.length, 8); assert.deepEqual(b.nhom.map((n) => n.so), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.match(b.ghiChu, /chưa đối chiếu nguyên văn/);
  assert.deepEqual(b.nhom.filter((n) => n.trangThai !== 'du').map((n) => n.so), [8], JSON.stringify(b.nhom.flatMap((n) => n.muc.filter((m) => m.batBuoc && !m.dat))));
  // Xuất khẩu đường bộ chưa ghi số container: nhóm 8 còn thiếu đúng ô đó.
  ok(await ghi('xk', 'Xuất khẩu', l.code, { giaoCho: 'Khách thử', cuaKhau: 'Móng Cái', kg: '100' }));
  b = (await chiTiet(l.id)).nhom8;
  assert.deepEqual(b.nhom[7].muc.filter((m) => m.batBuoc && !m.dat).map((m) => m.ten), ['Số container']);
  ok(await ghi('ck', 'Thông quan xuất', l.code, { cuaKhauXuat: 'Móng Cái', container: 'TEST7654321' }));
  b = (await chiTiet(l.id)).nhom8;
  assert.equal(b.du, 8, JSON.stringify(b.nhom.filter((n) => n.trangThai !== 'du')));
  // Ghép với hộ chưa ghi gì: bảng chỉ ra đúng hộ đó.
  const x = await thu('HK72', 10), y = await thu('HK71', 10, { ao: 'Ao 1', hinhThuc: 'Nuôi' });
  const m = ok(await ghep([x.id, y.id])).lot;
  const n = (await chiTiet(m.id)).nhom8;
  assert.equal(n.nhom[2].trangThai, 'chua'); assert.ok(n.nhom[2].muc.every((z) => z.thieu.includes('Hộ HK72') && !z.thieu.includes('Hộ HK71')));
  assert.equal(n.nhom[6].trangThai, 'chua');
  // Ghi rõ vụ này không dùng thuốc thì nhóm vật tư không báo thiếu thuốc.
  ok(await nhatKy('HK72', 'Dùng thuốc, chế phẩm', { loaiSP: 'Vụ này không dùng thuốc' }));
  const n2 = (await chiTiet(m.id)).nhom8.nhom[2].muc;
  assert.deepEqual(n2.filter((z) => z.dat).length, 3);
});

test('Mục 7. Nhật ký ghi sau giờ thu hoạch: trong ngày thì tính, ghi bù thì tính theo ngày làm, việc vụ sau thì không', async () => {
  const gio = (d, g) => `${ymd(d)}T${g}:00+07:00`;
  const l = ok(await admin.post('/api/lots', { role: 'ho', event: { type: 'Thu hoạch', data: { maHo: 'HK75', kg: '10' }, at: gio(-5, '06:00') } })).lot;
  const g = (type, data, at) => admin.post('/api/events', { role: 'ho', type, maHo: 'HK75', data, at });
  ok(await g('Cho ăn', { thucAn: 'TRONG-NGAY' }, gio(-5, '17:00')));
  ok(await g('Thả giống', { nguonGiong: 'GHI-BU', ngayTha: ymd(-90), soLuong: '100' }, gio(-2, '08:00')));
  ok(await g('Cho ăn', { thucAn: 'VU-SAU' }, gio(-2, '08:00')));
  ok(await g('Dùng thuốc, chế phẩm', { loaiSP: 'Chế phẩm sinh học', tenSP: 'THUOC-VU-SAU', ngayDung: ymd(-3) }, gio(-2, '08:00')));
  const t = JSON.stringify((await chiTiet(l.id)).diary);
  assert.match(t, /TRONG-NGAY/); assert.match(t, /GHI-BU/); assert.ok(!/VU-SAU/.test(t), t);
});

test('Mục 7. Gói 8 nhóm: bản nháp, không có giá, tọa độ, ô riêng, tên người ghi', async () => {
  const l = await loDu();
  const r = await admin.get(`/api/export/${l.id}/8-nhom.json`), g = ok(r);
  assert.match(r.headers.get('content-disposition'), /8-nhom-.*-ban-nhap\.json/);
  assert.equal(g.trangThai, 'BẢN NHÁP'); assert.match(g.ghiChu, /chưa theo chuẩn dữ liệu của cổng quốc gia/); assert.equal(g.nhom.length, 8);
  const csv = (await admin.get(`/api/export/${l.id}/8-nhom.csv`)).data;
  for (const t of [JSON.stringify(g), csv]) {
    for (const cam of ['185000', '18500000', '8.81234', '105.01234', 'NGUOI-MUA-RIENG', 'GHI-CHU-NOI-BO', '69C-111.11', 'Quản trị', 'traNgay', 'Thành tiền']) assert.ok(!t.replace(g.boRaNgoai, '').includes(cam), `gói có chứa "${cam}"`);
    assert.ok(!/Giá(?! trị)/.test(t.replace(g.boRaNgoai, '')), 'gói có ô giá');
    for (const can of ['LUA-7', 'KDG-TEST-01', 'TA-0101', 'MVS-77', 'Thay nước', 'HK71', 'Giữ khô, phun ẩm', 'KD-7', 'CT-7', 'Móng Cái']) assert.ok(t.includes(can), `gói thiếu "${can}"`);
  }
  assert.match(csv, /BẢN NHÁP/);
  const s = await giong({ maLua: 'LUA-GOI' });
  assert.equal((await admin.get(`/api/export/${s.id}/8-nhom.json`)).status, 404);
  assert.equal((await U.vua.get(`/api/export/${l.id}/8-nhom.json`)).status, 403);
  assert.ok([401, 403].includes((await khach.get(`/api/export/${l.id}/8-nhom.json`)).status));
});

test('Mục 7. Phần hộ gửi còn chờ xác nhận không tính là đủ, bảng ghi rõ đang chờ', async () => {
  const cho = await nguoi('farmer', { name: 'Hộ chờ thử', maHo: 'HK73', needsApproval: true });
  ok(await nhatKy('HK73', 'Cho ăn', { thucAn: 'Cá tạp', luong: '1', soLoTA: 'X1' }, cho));
  const l = await thu('HK73', 5), n = (await chiTiet(l.id)).nhom8.nhom[2];
  assert.ok(!n.muc[0].dat); assert.ok(n.muc[0].thieu.some((x) => /chờ công ty xác nhận/.test(x)));
});

// ===================== mục 8 =====================
test('Mục 8. Mọi chữ công khai của app đều có bản dịch Anh và Trung', async () => {
  const { STAGES } = await import('../src/stages.js');
  const en = (await import('../src/dich-en.js')).default, zh = (await import('../src/dich-zh.js')).default;
  const can = new Set(STAGES.flatMap((s) => [s.name, ...s.evs.flatMap((e) => [e.name, ...e.f.filter((f) => f.pub && !f.priv).flatMap((f) => [f.label, ...(f.opts || []), ...(f.sug || [])])])]));
  // Chữ cố định trên trang: mọi t('...') trong phần vẽ trang.
  for (const m of fs.readFileSync(path.resolve('src/render.js'), 'utf8').matchAll(/\b(?:t|fact)\('((?:[^'\\]|\\.)+)'/g)) can.add(m[1]);
  for (const k of can) { assert.ok(en[k], `thiếu bản Anh: ${k}`); assert.ok(zh[k], `thiếu bản Trung: ${k}`); }
  assert.deepEqual(Object.keys(en).sort(), Object.keys(zh).sort());
  for (const [k, v] of [...Object.entries(en), ...Object.entries(zh)]) assert.deepEqual((v.match(/\{\w+\}/g) || []).sort(), (k.match(/\{\w+\}/g) || []).sort(), k);
});

test('Mục 8. Trang người mua ba thứ tiếng: chữ của app dịch hết, ghi chưa có người duyệt, ghi QR không phải chứng nhận', async () => {
  const l = await loDu();
  const vi = await xem(l.code), en = await xem(l.code, 'en'), zh = await xem(l.code, 'zh');
  assert.match(vi, /<html lang="vi">/); assert.match(en, /<html lang="en">/); assert.match(zh, /<html lang="zh-CN">/);
  for (const h of [vi, en, zh]) { assert.match(h, /\?lang=en/); assert.match(h, /\?lang=zh/); }
  assert.match(vi, /không phải chứng nhận chất lượng/); assert.match(en, /not a certificate of product quality/); assert.match(zh, /\u4e0d\u662f\u4ea7\u54c1\u8d28\u91cf\u8bc1\u660e/);
  assert.ok(!/chưa có người duyệt/.test(vi)); assert.match(en, /not been reviewed by a person/); assert.match(zh, /\u5c1a\u672a\u7ecf\u4eba\u5de5\u5ba1\u6838/);
  for (const t of ['Hành trình', 'Thu hoạch', 'Vùng nuôi', 'Khối lượng', 'Nhật ký ao nuôi', 'Đóng thùng', 'Cua gạch']) { assert.ok(vi.includes(t), t); assert.ok(!en.includes(t), `bản Anh còn "${t}"`); assert.ok(!zh.includes(t), `bản Trung còn "${t}"`); }
  assert.match(en, /Harvest/); assert.match(zh, /\u6355\u635e/);
  assert.ok(!/\p{Script=Han}/u.test(vi), 'trang tiếng Việt không có chữ Hán'); assert.ok(!/\p{Script=Han}/u.test(en), 'trang tiếng Anh không có chữ Hán');
  const s = await khach.get('/xem/MA-KHONG-CO?lang=zh');
  assert.equal(s.status, 404); assert.match(s.data, /\u672a\u627e\u5230/);
  assert.match(await xem(l.code, 'xx'), /<html lang="vi">/, 'mã tiếng lạ thì về tiếng Việt');
});

test('Mục 8. Chữ Trung Quốc chỉ nằm trong một tệp dịch', () => {
  const goc = process.cwd(), sai = []; // mọi lệnh kiểm thử đều chạy từ thư mục gốc của kho mã
  const di = (d) => { for (const f of fs.readdirSync(path.join(goc, d), { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (!['node_modules', '.git', 'data', 'dist', 'ket-qua'].includes(f.name)) di(p); } else if (/\.(js|cjs|mjs|md|html|css|json|txt)$/.test(f.name) && p !== 'src/dich-zh.js' && /\p{Script=Han}/u.test(fs.readFileSync(path.join(goc, p), 'utf8'))) sai.push(p); } };
  for (const d of ['src', 'public', 'docs', 'test', 'scripts']) di(d);
  for (const f of ['README.md', 'HANDOFF.md']) assert.ok(!/\p{Script=Han}/u.test(fs.readFileSync(path.join(goc, f), 'utf8')), f);
  assert.deepEqual(sai, []);
});

// ===================== mục 9 =====================
test('Mục 9. Cơ sở đứng tên mã: xem mọi lô, không thấy tiền, người dùng, cài đặt, không ghi được gì', async () => {
  const l = await loDu(), c = U.coso;
  const me = ok(await c.get('/api/me'));
  assert.equal(me.user.kind, 'coso'); assert.deepEqual(me.money, { currencies: [], prices: [] }); assert.deepEqual(me.places, []);
  const ds = ok(await c.get('/api/lots?limit=500')).lots;
  assert.equal(ds.length, ok(await admin.get('/api/lots?limit=500')).lots.length); assert.ok(ds.some((x) => x.id === l.id));
  const d = await chiTiet(l.id, c);
  assert.ok(d.nhom8 && d.events.length > 5);
  const t = JSON.stringify(d);
  for (const cam of ['185000', '18500000', 'traNgay', 'loaiTien', 'GHI-CHU-NOI-BO']) assert.ok(!t.includes(cam), cam);
  for (const p of [`/api/lookup/${l.code}`, '/api/dashboard', `/api/kiem-soat?lot=${l.id}`, `/api/export/${l.id}.json`, `/api/export/${l.id}.csv`, `/api/export/${l.id}/8-nhom.json`, `/in/bang-ke?lot=${l.id}`, `/in/phieu-lo?lot=${l.id}`]) { const r = await c.get(p); assert.equal(r.status, 200, p); assert.ok(!JSON.stringify(r.data).includes('185000'), p); }
  for (const p of ['/api/users', '/api/money', '/api/money/mine', '/api/money.xlsx', '/api/prices', '/api/settings', '/api/audit', '/api/places', '/api/pending', '/api/mine', '/api/tags', '/api/phieu', '/api/phieu/mau.xlsx', '/api/export-excel', '/api/cong-khai', '/api/lots-open', '/api/qr.svg?text=x', '/in/tem?lot=' + l.id, '/in/loai', '/in/giao-nhan?lot=' + l.id]) assert.equal((await c.get(p)).status, 403, p);
  const ev = d.events[0].id;
  for (const [p, b] of [['/api/lots', { role: 'ho', event: { type: 'Thu hoạch', data: { maHo: 'X', kg: '1' } } }], ['/api/events', { role: 'vua', type: 'Nhập vựa', codes: [l.code], data: {} }], [`/api/events/${ev}/void`, { reason: 'x' }], [`/api/events/${ev}/confirm`], ['/api/lots/merge', { ids: [] }], [`/api/lots/${l.id}/split`, {}], [`/api/lots/${l.id}/boxes`, { n: 1 }], ['/api/users', { kind: 'admin', name: 'x' }], ['/api/places', { name: 'x' }], ['/api/prices', {}], ['/api/money/abc/pay', {}], ['/api/money/pay-many', {}], [`/api/kiem-soat/${l.id}`, {}], ['/api/cong-khai', { maHo: 'HK71', dongY: false }], ['/api/phieu', {}], ['/api/photos', {}], ['/api/ocr', {}], ['/api/tags/batch', { n: 1 }], ['/api/tags/printed', { codes: [] }], ['/api/dong-thung', {}]]) assert.equal((await c.post(p, b)).status, 403, p);
  assert.equal((await c.put('/api/settings', { company: 'x' })).status, 403); assert.equal((await c.patch(`/api/lots/${l.id}`, { buyer: 'x' })).status, 403); assert.equal((await c.patch(`/api/users/${c.id}`, { role: 'vua' })).status, 403); assert.equal((await c.del('/api/prices/x')).status, 403);
});

test('Mục 9. Tài khoản cơ sở: vào bằng mật khẩu, không có đường dẫn riêng, khóa là hết vào được', async () => {
  loi(await admin.post('/api/users', { kind: 'coso', name: 'Thiếu mật khẩu', login: 'x1', password: '123' }), /mật khẩu/);
  const c = await nguoi('coso', { name: 'Cơ sở hai', login: 'coso-hai', password: 'matkhau-coso-2' });
  assert.equal((await admin.post(`/api/users/${c.id}/link`)).status, 404);
  assert.equal(ok(await admin.get('/api/users')).users.find((u) => u.id === c.id).link, '');
  ok(await admin.patch(`/api/users/${c.id}`, { password: 'matkhau-coso-3' }));
  assert.equal((await c.get('/api/lots')).status, 401, 'đổi mật khẩu thì phiên cũ hết hiệu lực');
  ok(await c.post('/api/login', { login: 'coso-hai', password: 'matkhau-coso-3' }));
  ok(await admin.patch(`/api/users/${c.id}`, { active: false }));
  assert.equal((await c.get('/api/lots')).status, 401);
  assert.equal((await c.post('/api/login', { login: 'coso-hai', password: 'matkhau-coso-3' })).status, 401);
});

test('Mục 9. Tra mã lô: người chưa tham gia không thấy tên chủ hàng, người mua, nơi đóng gói', async () => {
  const a = await thu('HK91', 20), b = await thu('HK92', 20);
  const m = ok(await ghep([a.id, b.id], null, { buyer: 'KHACH-BI-MAT', packer: 'NOI-DONG-BI-MAT' })).lot;
  ok(await admin.patch(`/api/lots/${m.id}`, { owner: 'CHU-HANG-BI-MAT' }));
  const kin = /BI-MAT/;
  for (const [ten, c] of Object.entries({ ho: U.ho, giup: U.giup, lai: U.lai, xe: U.xe, goi: U.goi, trai: U.trai })) {
    const r = ok(await c.get(`/api/lookup/${m.code}`));
    assert.ok(!kin.test(JSON.stringify(r)), ten); for (const k of ['owner', 'buyer', 'packer']) assert.ok(!(k in r.lot), `${ten} ${k}`);
  }
  assert.ok(!kin.test((await U.goi.get(`/in/tem?codes=${m.code}`)).data), 'tem in ra cũng không lộ');
  for (const c of [admin, U.coso]) assert.match(JSON.stringify(ok(await c.get(`/api/lookup/${m.code}`))), kin);
  // Ghi một việc ở lô đó thì thành người tham gia, thấy được; hủy lần ghi thì lại không thấy.
  const r = ok(await ghi('xe', 'Lấy hàng', m.code, { diemDi: 'A', diemDen: 'B' }, U.xe));
  assert.match(JSON.stringify(ok(await U.xe.get(`/api/lookup/${m.code}`))), kin);
  ok(await admin.post(`/api/events/${r.events[0].id}/void`, { reason: 'Thử' }));
  assert.ok(!kin.test(JSON.stringify(ok(await U.xe.get(`/api/lookup/${m.code}`)))));
  assert.equal((await khach.get(`/api/lookup/${m.code}`)).status, 401);
});
