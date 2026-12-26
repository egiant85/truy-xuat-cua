// Kiểm thử máy chủ: quyền, ẩn thông tin cá nhân, ghi khâu, phiếu ngày, xuất dữ liệu.
// Chạy: npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'txc-test-'));
process.env.DATA_DIR = dir;
process.env.ADMIN_PASSWORD = 'matkhau-thu-123';
process.env.BASE_URL = 'http://txc.test';
delete process.env.ANTHROPIC_API_KEY;
delete process.env.ANTHROPIC_AUTH_TOKEN;

let server, base;
class Client {
  constructor() { this.cookie = ''; }
  async req(p, { method = 'GET', body, raw, type, csrf = true, redirect = 'manual' } = {}) {
    const headers = {};
    if (this.cookie) headers.cookie = this.cookie;
    if (method !== 'GET' && csrf) headers['x-txc'] = '1';
    if (body !== undefined) { headers['content-type'] = 'application/json'; }
    if (raw !== undefined) headers['content-type'] = type;
    const r = await fetch(base + p, { method, headers, body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined), redirect });
    const sc = r.headers.get('set-cookie');
    if (sc) this.cookie = sc.split(';')[0];
    const ct = r.headers.get('content-type') || '';
    const data = ct.includes('json') ? await r.json() : ct.includes('text') || ct.includes('svg') ? await r.text() : Buffer.from(await r.arrayBuffer());
    return { status: r.status, data, headers: r.headers };
  }
  get(p, o) { return this.req(p, o); }
  post(p, body, o = {}) { return this.req(p, { ...o, method: 'POST', body }); }
  patch(p, body) { return this.req(p, { method: 'PATCH', body }); }
  async openLink(link) { return this.req(new URL(link).pathname); }
}
const admin = new Client();
const users = {};

before(async () => {
  const { createApp } = await import('../server.js');
  const { app } = createApp();
  await new Promise((ok) => { server = app.listen(0, ok); });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server?.close(); fs.rmSync(dir, { recursive: true, force: true }); });

test('đăng nhập công ty: sai mật khẩu bị từ chối, đúng thì vào được', async () => {
  const bad = await new Client().post('/api/login', { login: 'admin', password: 'sai' });
  assert.equal(bad.status, 401);
  const ok = await admin.post('/api/login', { login: 'admin', password: 'matkhau-thu-123' });
  assert.equal(ok.status, 200);
  assert.ok(admin.cookie.startsWith('txc='));
});

test('lệnh ghi thiếu tiêu đề chống giả mạo bị chặn', async () => {
  const r = await admin.req('/api/settings', { method: 'PUT', body: { company: 'X' }, csrf: false });
  assert.equal(r.status, 403);
});

test('cài đặt và điểm đăng ký', async () => {
  const s = await admin.req('/api/settings', { method: 'PUT', body: { company: 'Công ty Thử', address: 'Cà Mau', hs: '030633' } });
  assert.equal(s.status, 200);
  const ao = await admin.post('/api/places', { name: 'Ao H01', role: 'ho', kind: 'ao', maHo: 'H01', xa: 'Tân Thành', lat: '9.1770', lng: '105.1525' });
  assert.equal(ao.status, 200);
  assert.match(ao.data.place.code, /^DD-HO-/);
  users.aoId = ao.data.place.id;
});

test('không cho ghi số căn cước, số điện thoại vào tên', async () => {
  const r = await admin.post('/api/users', { kind: 'farmer', name: 'Ông A 079123456789', maHo: 'H09' });
  assert.equal(r.status, 400);
});

test('tạo người dùng, mở đường dẫn là vào được', async () => {
  for (const [key, body] of [
    ['ho', { kind: 'farmer', name: 'Hộ H01', maHo: 'H01', xa: 'Tân Thành' }],
    ['lai', { kind: 'worker', name: 'Lái Bảy', role: 'lai' }],
    ['xe', { kind: 'worker', name: 'Tài xế Tư', role: 'xe' }],
    ['giup', { kind: 'helper', name: 'Cô Năm', households: [{ maHo: 'H02', xa: 'Tân Thành' }] }],
  ]) {
    const r = await admin.post('/api/users', body);
    assert.equal(r.status, 200, JSON.stringify(r.data));
    const c = new Client();
    const o = await c.openLink(r.data.user.link);
    assert.equal(o.status, 302);
    assert.ok(c.cookie);
    users[key] = c;
  }
  const me = await users.xe.get('/api/me');
  assert.equal(me.data.user.role, 'xe');
  assert.equal(me.data.user.needsApproval, false);
  const ho = await users.ho.get('/api/me');
  assert.equal(ho.data.user.needsApproval, true);
  assert.deepEqual(ho.data.places.map((p) => p.maHo), ['H01'], 'hộ chỉ thấy ao của mình');
  assert.equal(me.data.places.length, 0, 'tài xế không thấy ao của hộ');
});

test('đường dẫn sai trả trang báo lỗi tiếng Việt', async () => {
  const r = await new Client().get('/k/khong-co-duong-dan-nay');
  assert.equal(r.status, 404);
  assert.match(r.data, /Đường dẫn này không dùng được/);
});

let hoLot;
test('hộ báo thu hoạch: chờ công ty xác nhận, trang công khai chưa hiện', async () => {
  const r = await users.ho.post('/api/lots', { id: 'ltest0001', role: 'ho', event: { id: 'etest0001', type: 'Thu hoạch', data: { maHo: 'H99', kg: '15,5', loai: 'Cua gạch' }, lat: 9.17702, lng: 105.15248, gps: 'thiet-bi' } });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  hoLot = r.data.lot;
  assert.equal(hoLot.maHo, 'H01', 'hộ chỉ ghi được cho chính mã hộ của mình');
  assert.equal(hoLot.kg, 15.5);
  assert.equal(hoLot.confirmed, false);
  assert.equal(r.data.event.placeCode.startsWith('DD-HO-'), true, 'tự nhận mã địa điểm của ao gần nhất');
  const again = await users.ho.post('/api/lots', { id: 'ltest0001', role: 'ho', event: { type: 'Thu hoạch', data: { maHo: 'H01', kg: '15,5' } } });
  assert.equal(again.data.duplicate, true, 'gửi lại khi mất sóng không tạo lô đôi');
  const pub = await new Client().get(`/xem/${hoLot.code}`);
  assert.equal(pub.status, 200);
  assert.match(pub.data, /Đang cập nhật hành trình/);
  assert.doesNotMatch(pub.data, /Thu hoạch/);
});

test('hộ không ghi được khâu khác, không xem được trang quản lý', async () => {
  const r = await users.ho.post('/api/events', { role: 'xe', type: 'Lấy hàng', code: hoLot.code });
  assert.equal(r.status, 403);
  const d = await users.ho.get(`/api/lots/${hoLot.id}`);
  assert.equal(d.status, 403);
});

test('người ghi giúp chỉ ghi được hộ trong danh sách', async () => {
  const bad = await users.giup.post('/api/lots', { role: 'ho', maHo: 'H07', event: { type: 'Thu hoạch', data: { maHo: 'H07', kg: '3' } } });
  assert.equal(bad.status, 400);
  const ok = await users.giup.post('/api/lots', { role: 'ho', maHo: 'H02', event: { type: 'Thu hoạch', data: { maHo: 'H02', kg: '3' } } });
  assert.equal(ok.status, 200);
  assert.equal(ok.data.lot.xa, 'Tân Thành');
});

test('công ty xác nhận thì trang công khai hiện mã hộ, xã, kg, không hiện tên', async () => {
  const p = await admin.get('/api/pending');
  const ev = p.data.events.find((e) => e.lotId === hoLot.id);
  assert.ok(ev);
  assert.equal((await admin.post(`/api/events/${ev.id}/confirm`)).status, 200);
  const pub = await new Client().get(`/xem/${hoLot.code}`);
  assert.match(pub.data, /Hộ H01/);
  assert.match(pub.data, /Tân Thành/);
  assert.doesNotMatch(pub.data, /Lái Bảy|Tài xế Tư|Cô Năm/);
});

test('giá mua là thông tin nội bộ: không lên trang công khai, không vào tệp xuất', async () => {
  const r = await users.lai.post('/api/lots', { role: 'lai', event: { type: 'Mua tại ao', data: { tuHo: 'H01', kg: '20', gia: '987654' } } });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  const lot = r.data.lot;
  const pend = await admin.get('/api/pending');
  for (const e of pend.data.events.filter((x) => x.lotId === lot.id)) await admin.post(`/api/events/${e.id}/confirm`);
  const pub = await new Client().get(`/xem/${lot.code}`);
  assert.doesNotMatch(pub.data, /987654|987\.654/);
  const js = await admin.get(`/api/export/${lot.id}.json`);
  assert.doesNotMatch(JSON.stringify(js.data), /987654/);
  const csv = await admin.get(`/api/export/${lot.id}.csv`);
  assert.doesNotMatch(String(csv.data), /987654/);
  const xl = await admin.get('/api/export-excel');
  assert.equal(xl.status, 200);
  assert.doesNotMatch(xl.data.toString('latin1'), /987654/);
});

test('trang công khai không hiện tên ao, tên nơi gõ tay; chữ xã không lặp', async () => {
  const ao = await admin.post('/api/places', { name: 'Ao nhà ông Sáu Lực', role: 'ho', kind: 'ao', maHo: 'H07', xa: 'Xã Tân Thành', lat: '9.2000', lng: '105.2000' });
  assert.equal(ao.status, 200);
  const r = await users.lai.post('/api/lots', { role: 'lai', event: { type: 'Mua tại ao', placeId: ao.data.place.id, data: { tuHo: 'H07', kg: '15' } } });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  const r2 = await users.lai.post('/api/lots', { role: 'lai', event: { type: 'Mua tại ao', placeName: 'Nhà bà Út Mập', data: { tuHo: 'H08', kg: '5' } } });
  assert.equal(r2.status, 200, JSON.stringify(r2.data));
  const pend = await admin.get('/api/pending');
  for (const e of pend.data.events.filter((x) => x.lotId === r.data.lot.id || x.lotId === r2.data.lot.id)) await admin.post(`/api/events/${e.id}/confirm`);
  const pub = await new Client().get(`/xem/${r.data.lot.code}`);
  assert.match(pub.data, /Ao hộ H07/);
  assert.doesNotMatch(pub.data, /Sáu Lực/);
  assert.doesNotMatch(pub.data, /xã Xã/i);
  const pub2 = await new Client().get(`/xem/${r2.data.lot.code}`);
  assert.equal(pub2.status, 200);
  assert.doesNotMatch(pub2.data, /Út Mập/);
});

let box1, box2, xuat;
test('phiếu ngày: tạo lô hộ, thùng, tem và lô giao khách', async () => {
  const r = await admin.post('/api/phieu', {
    date: '2026-12-19', lai: 'L07', daiLy: 'Vựa A', khach: 'Khách B',
    thu: [{ maHo: 'H01', xa: 'Tân Thành', kg: '12,5', gio: '07:30' }, { maHo: 'H02', xa: 'Tân Thành', kg: '8' }, { maHo: 'H03', kg: '5' }],
    dong: [{ tu: '1-2' }, { tu: '3', kg: '4,9' }],
  });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.rows, 3);
  assert.equal(r.data.boxes.length, 2);
  assert.match(r.data.xuat, /-GK$/);
  assert.deepEqual(r.data.unused, []);
  [box1, box2] = r.data.boxes;
  xuat = r.data.xuat;
  const l1 = await admin.get(`/api/lookup/${box1}`);
  assert.equal(l1.data.lot.kg, 20.5, 'kg thùng = tổng các dòng');
  const tem = await admin.get(`/in/tem?phieu=${r.data.id}&size=70x50`);
  assert.equal(tem.status, 200);
  assert.match(tem.data, /QUÉT MÃ XEM NGUỒN GỐC/);
  const xl = await admin.get(`/api/phieu/${r.data.id}.xlsx`);
  assert.equal(xl.status, 200);
  assert.match(xl.headers.get('content-type'), /spreadsheetml/);
  const pub = await new Client().get(`/xem/${box1}`);
  assert.match(pub.data, /Hộ H01/);
  assert.match(pub.data, /Hộ H02/);
  assert.match(pub.data, new RegExp(xuat));
});

test('mã QR trên tem dẫn khách tới trang công khai, dẫn người ở khâu tới trang ghi', async () => {
  const pub = await new Client().get(`/q/${box1}`);
  assert.equal(pub.status, 302);
  assert.equal(pub.headers.get('location'), `/xem/${box1}`);
  const st = await users.xe.get(`/q/${box1}`);
  assert.equal(st.headers.get('location'), `/app/ghi/${box1}`);
});

test('tài xế ghi một lần cho nhiều thùng; gửi lại không ghi đôi', async () => {
  const body = { id: 'exe00000001', role: 'xe', type: 'Lấy hàng', codes: [box1, box2], data: { bienSo: '69C-000.00' }, lat: 9.19, lng: 105.17, gps: 'thiet-bi' };
  const r = await users.xe.post('/api/events', body);
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.events.length, 2);
  const again = await users.xe.post('/api/events', body);
  assert.equal(again.data.events.length, 2);
  const d = await admin.get(`/api/lots/${(await admin.get(`/api/lookup/${box1}`)).data.lot.id}`);
  assert.equal(d.data.events.filter((e) => e.type === 'Lấy hàng').length, 1);
});

test('tài xế không tạo được lô, không in được tem', async () => {
  const r = await users.xe.post('/api/lots', { role: 'xe', event: { type: 'Lấy hàng', data: { kg: '1' } } });
  assert.equal(r.status, 400);
  assert.match(r.data.error, /không tạo lô/);
  const t = await users.xe.get(`/in/tem?codes=${box1}`);
  assert.equal(t.status, 403);
});

test('hủy lần ghi phải có lý do', async () => {
  const lot = (await admin.get(`/api/lookup/${box2}`)).data.lot;
  const d = await admin.get(`/api/lots/${lot.id}`);
  const ev = d.data.events.find((e) => e.type === 'Lấy hàng');
  assert.equal((await admin.post(`/api/events/${ev.id}/void`, {})).status, 400);
  assert.equal((await admin.post(`/api/events/${ev.id}/void`, { reason: 'Ghi nhầm thùng' })).status, 200);
});

test('tách lô, chia thùng, gộp lô giữ liên kết về hộ', async () => {
  const lot = (await admin.post('/api/lots', { role: 'vua', event: { type: 'Nhập vựa', data: { kg: '30', nhanTu: 'Lái L07' } } })).data.lot;
  const sp = await admin.post(`/api/lots/${lot.id}/split`, { parts: ['10', '20'] });
  assert.equal(sp.status, 200, JSON.stringify(sp.data));
  const bx = await admin.post(`/api/lots/${sp.data.children[1].id}/boxes`, { n: 2 });
  assert.equal(bx.data.boxes.length, 2);
  // Thùng của phiếu ngày đã gộp vào lô giao khách: gộp lần nữa thì kg bị tính hai lần, app chặn.
  const dup = await admin.post('/api/lots/merge', { ids: [bx.data.boxes[0].id, (await admin.get(`/api/lookup/${box1}`)).data.lot.id], kind: 'xuat' });
  assert.equal(dup.status, 400);
  assert.match(dup.data.error, /đã gộp vào lô khác rồi/);
  const ho = (await admin.post('/api/lots', { role: 'lai', event: { type: 'Mua tại ao', data: { tuHo: 'H01', kg: '8' } } })).data.lot;
  const mg = await admin.post('/api/lots/merge', { ids: [bx.data.boxes[0].id, ho.id], kind: 'xuat' });
  assert.equal(mg.status, 200, JSON.stringify(mg.data));
  assert.equal(mg.data.lot.kg, 18, 'lô gộp bằng tổng khối lượng hiện tại của các lô nguồn');
  const d = await admin.get(`/api/lots/${mg.data.lot.id}`);
  const flat = JSON.stringify(d.data.tree);
  assert.match(flat, /H01/, 'lô gộp vẫn truy về hộ H01');
  assert.match(flat, new RegExp(lot.code));
});

test('tem in sẵn: tạo đợt, gán vào lô, tem trống không tra ra hàng', async () => {
  const b = await admin.post('/api/tags/batch', { n: 3, name: 'Đợt thử' });
  assert.equal(b.data.codes.length, 3);
  const code = b.data.codes[0];
  const blank = await new Client().get(`/xem/${code}`);
  assert.equal(blank.status, 404);
  assert.match(blank.data, /Tem chưa gán vào hàng/);
  const a = await admin.post(`/api/tags/${code}/assign`, { lotId: hoLot.id });
  assert.equal(a.status, 200);
  const twice = await admin.post(`/api/tags/${code}/assign`, { lotId: hoLot.id });
  assert.equal(twice.status, 400);
  assert.equal((await admin.get(`/api/lookup/${code}`)).data.lot.id, hoLot.id);
});

test('xuất JSON có kiểm thông tin tối thiểu và mã địa điểm', async () => {
  const r = await admin.get(`/api/export/${hoLot.id}.json`);
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(r.data.kiemTra));
  assert.ok(r.data.kiemTra.find((x) => x.muc.startsWith('Tên sản phẩm')).dat);
  assert.ok(r.data.suKien.some((s) => s.viTri?.maDiaDiem?.startsWith('DD-HO-')));
});

test('tệp mẫu phiếu ngày đọc lại được', async () => {
  const P = { date: '2026-12-20', daiLy: 'Vựa A', khach: 'Khách C', thu: [{ maHo: 'H05', xa: 'X', kg: '7,5', gio: '06:45' }], dong: [{ tu: '1', kg: '' }] };
  const x = await admin.post('/api/phieu/mau', P);
  assert.equal(x.status, 200);
  const back = await admin.req('/api/phieu/doc-excel', { method: 'POST', raw: x.data, type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  assert.equal(back.status, 200, JSON.stringify(back.data));
  assert.equal(back.data.thu[0].maHo, 'H05');
  assert.equal(Number(String(back.data.thu[0].kg).replace(',', '.')), 7.5);
  assert.equal(back.data.thu[0].gio, '06:45');
  assert.equal(back.data.dong[0].tu, '1');
});

test('đọc chữ trên ảnh tự tắt khi chưa có khóa API', async () => {
  const me = await admin.get('/api/me');
  assert.equal(me.data.ocr, false);
});

test('ảnh: chỉ nhận đúng định dạng ảnh, người khác không xem được', async () => {
  const fake = await users.xe.req('/api/photos', { method: 'POST', raw: Buffer.alloc(200, 1), type: 'image/jpeg' });
  assert.equal(fake.status, 400);
  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(300, 0)]);
  const up = await users.xe.req('/api/photos', { method: 'POST', raw: jpg, type: 'image/jpeg' });
  assert.equal(up.status, 200);
  assert.equal((await users.xe.get(`/anh/${up.data.id}`)).status, 200);
  assert.equal((await users.ho.get(`/anh/${up.data.id}`)).status, 403);
  assert.equal((await new Client().get(`/anh/${up.data.id}`)).status, 403);
});

test('tắt người dùng thì đường dẫn hết hiệu lực', async () => {
  const list = await admin.get('/api/users');
  const u = list.data.users.find((x) => x.name === 'Cô Năm');
  await admin.patch(`/api/users/${u.id}`, { active: false });
  const me = await users.giup.get('/api/me');
  assert.equal(me.data.user, null);
  const o = await new Client().openLink(u.link);
  assert.equal(o.status, 404);
});

test('trang tổng hợp nhớ tạm kết quả nhưng có lần ghi mới là đổi ngay', async () => {
  const xem = async () => [await admin.get('/api/dashboard'), await admin.get('/api/money'), await admin.get('/api/kiem-soat')].map((r) => { assert.equal(r.status, 200); return r.data; });
  const a = await xem(), b = await xem();
  assert.deepEqual(b, a, 'chưa ai ghi gì thì kết quả y nguyên');
  const r = await admin.post('/api/lots', { role: 'lai', event: { type: 'Mua tại ao', data: { tuHo: 'H77', kg: '40', gia: '300000', traNgay: 'no' } } });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  const c = await xem();
  assert.equal(c[0].figures.lots, a[0].figures.lots + 1);
  assert.equal(c[1].rows.length, a[1].rows.length + 1);
  assert.notDeepEqual(c[2], a[2]);
  // Người ngoài và người ở khâu vẫn không xem được bản nhớ tạm.
  assert.notEqual((await new Client().get('/api/dashboard')).status, 200);
  assert.equal((await users.xe.get('/api/money')).status, 403);
});
