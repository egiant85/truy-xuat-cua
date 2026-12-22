// Kiểm thử tiền hàng, tỉ giá, bảng giá, công nợ, khâu mới, tem và đóng thùng.
// Dữ liệu trong tệp này là giả định, không phải của hộ hay khách thật. Chạy: npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'txc-tien-'));
process.env.DATA_DIR = dir;
process.env.ADMIN_PASSWORD = 'matkhau-thu-123';
process.env.BASE_URL = 'http://txc.test';
process.env.CODE_PREFIX = 'TXC';
delete process.env.ANTHROPIC_API_KEY;
delete process.env.ANTHROPIC_AUTH_TOKEN;

let server, base;
class Client {
  constructor() { this.cookie = ''; }
  async req(p, { method = 'GET', body, redirect = 'manual' } = {}) {
    const headers = {};
    if (this.cookie) headers.cookie = this.cookie;
    if (method !== 'GET') headers['x-txc'] = '1';
    if (body !== undefined) headers['content-type'] = 'application/json';
    const r = await fetch(base + p, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, redirect });
    const sc = r.headers.get('set-cookie');
    if (sc) this.cookie = sc.split(';')[0];
    const ct = r.headers.get('content-type') || '';
    const data = ct.includes('json') ? await r.json() : ct.includes('text') || ct.includes('svg') ? await r.text() : Buffer.from(await r.arrayBuffer());
    return { status: r.status, data, headers: r.headers };
  }
  get(p) { return this.req(p); }
  post(p, body) { return this.req(p, { method: 'POST', body: body ?? {} }); }
  put(p, body) { return this.req(p, { method: 'PUT', body }); }
  del(p) { return this.req(p, { method: 'DELETE' }); }
}
const admin = new Client();
const U = {};
const ok = (r) => { assert.equal(r.status, 200, JSON.stringify(r.data)); return r.data; };
const confirmAll = async () => { for (const e of (await admin.get('/api/pending')).data.events) await admin.post(`/api/events/${e.id}/confirm`); };
const rowsOf = async (q = '') => (await admin.get(`/api/money?status=${q}`)).data;

before(async () => {
  const { createApp } = await import('../server.js');
  const { app } = createApp();
  await new Promise((done) => { server = app.listen(0, done); });
  base = `http://127.0.0.1:${server.address().port}`;
  ok(await admin.post('/api/login', { login: 'admin', password: 'matkhau-thu-123' }));
  ok(await admin.put('/api/settings', { company: 'Công ty Thử Nghiệm', address: 'Số 1 đường Thử, Cà Mau', hs: '030633', hotline: '0290 000 000' }));
  for (const [k, body] of [
    ['ho', { kind: 'farmer', name: 'Hộ T01', maHo: 'T01', xa: 'Xã Thử Một' }],
    ['lai', { kind: 'worker', name: 'Lái Sáu', role: 'lai', needsApproval: false }],
    ['vua', { kind: 'worker', name: 'Vựa Hai', role: 'vua' }],
    ['goi', { kind: 'worker', name: 'Tổ đóng gói', role: 'goi' }],
    ['xe', { kind: 'worker', name: 'Tài xế Ba', role: 'xe' }],
    ['bay', { kind: 'worker', name: 'Giao nhận sân bay', role: 'bay' }],
    ['xk', { kind: 'worker', name: 'Kho công ty', role: 'xk' }],
    ['nk', { kind: 'worker', name: 'Khách nhập Minh Long', role: 'nk' }],
    ['ban', { kind: 'worker', name: 'Cửa hàng Chợ Mới', role: 'ban' }],
  ]) {
    const r = ok(await admin.post('/api/users', body));
    const c = new Client();
    assert.equal((await c.get(new URL(r.user.link).pathname)).status, 302);
    U[k] = c;
  }
});
after(() => { server?.close(); fs.rmSync(dir, { recursive: true, force: true }); });

const buy = (c, data, extra = {}) => c.post('/api/lots', { role: 'lai', event: { type: 'Mua tại ao', data }, ...extra });
let lotA, lotB, grpB;

test('mua bán trong nước chỉ dùng tiền Việt', async () => {
  const r = await buy(U.lai, { tuHo: 'T01', kg: '20', gia: '8', loaiTien: 'USD', tiGia: '25000', traNgay: 'du' });
  assert.equal(r.status, 400);
  assert.match(r.data.error, /tiền Việt/);
});

test('trả đủ: thành tiền = kg × giá, bên nhận hàng trả cho bên giao', async () => {
  const r = ok(await buy(U.lai, { tuHo: 't01', kg: '20', gia: '180.000', traNgay: 'du', loai: 'Cua gạch' }));
  lotA = r.lot;
  const d = r.event.data;
  assert.equal(d.tien, '3600000');
  assert.equal(d.daTra, '3600000');
  assert.equal(d.loaiTien, 'VND');
  assert.equal(d.tiGia, undefined, 'tiền Việt không có tỉ giá');
  assert.equal(d.nguoiTra, 'Lái Sáu');
  assert.equal(d.nguoiNhan, 'Hộ T01');
});

test('trả một phần: phải có số đã trả, không được lớn hơn thành tiền', async () => {
  const none = await buy(U.lai, { tuHo: 'T02', kg: '10,5', gia: '185000', traNgay: 'mot-phan' });
  assert.equal(none.status, 400);
  assert.match(none.data.error, /số tiền đã trả/);
  const over = await buy(U.lai, { tuHo: 'T02', kg: '10,5', gia: '185000', traNgay: 'mot-phan', daTra: '5.000.000' });
  assert.equal(over.status, 400);
  const r = ok(await buy(U.lai, { tuHo: 'T02', kg: '10,5', gia: '185000', traNgay: 'mot-phan', daTra: '1.000.000' }));
  lotB = r.lot;
  assert.equal(r.event.data.tien, '1942500');
  assert.equal(r.event.data.daTra, '1000000');
});

test('có giá mà thiếu kg, giá âm hoặc bằng 0 thì báo lỗi; không ghi giá thì không tính tiền', async () => {
  assert.equal((await buy(U.lai, { tuHo: 'T03', kg: '5', gia: '0', traNgay: 'du' })).status, 400);
  assert.equal((await buy(U.lai, { tuHo: 'T03', kg: '5', gia: '-5' })).status, 400);
  const r = ok(await buy(U.lai, { tuHo: 'T03', kg: '5', traNgay: 'no' }));
  assert.equal(r.event.data.tien, undefined);
  assert.equal(r.event.data.traNgay, undefined);
});

test('sổ công nợ: chỉ công ty xem; còn nợ đúng số', async () => {
  assert.equal((await U.ho.get('/api/money')).status, 403);
  assert.equal((await U.xe.get('/api/money')).status, 403);
  const m = await rowsOf('no');
  assert.equal(m.rows.length, 1);
  assert.equal(m.rows[0].conLai, 942500);
  assert.equal(m.rows[0].nguoiNhan, 'Hộ T02');
  grpB = m.rows[0].grp;
  const all = await rowsOf('');
  assert.equal(all.rows.length, 2);
  assert.deepEqual(all.totals, [{ cur: 'VND', tien: 5542500, daTra: 4600000, conLai: 942500 }]);
});

test('ghi trả nợ: người đã ghi hoặc công ty; không trả quá số nợ', async () => {
  assert.equal((await U.vua.post(`/api/money/${grpB}/pay`, { amount: 100000 })).status, 403);
  assert.equal((await U.lai.post(`/api/money/${grpB}/pay`, { amount: 0 })).status, 400);
  assert.equal((await U.lai.post(`/api/money/${grpB}/pay`, { amount: 2000000 })).status, 400);
  const p = ok(await U.lai.post(`/api/money/${grpB}/pay`, { amount: '500.000', method: 'Tiền mặt' }));
  assert.equal(p.row.conLai, 442500);
  const mine = ok(await U.lai.get('/api/money/mine'));
  assert.equal(mine.rows.find((x) => x.grp === grpB).payments.length, 1);
  ok(await admin.post(`/api/money/${grpB}/pay`, { all: true, method: 'Chuyển khoản' }));
  assert.equal((await rowsOf('no')).rows.length, 0);
  const again = await admin.post(`/api/money/${grpB}/pay`, { amount: 1 });
  assert.equal(again.status, 400);
  assert.match(again.data.error, /trả đủ/);
});

test('hủy lần trả tiền phải có lý do; hủy xong nợ quay lại', async () => {
  const row = (await rowsOf('')).rows.find((x) => x.grp === grpB);
  const pid = row.payments[1].id;
  assert.equal((await admin.post(`/api/payments/${pid}/void`, {})).status, 400);
  assert.equal((await U.lai.post(`/api/payments/${pid}/void`, { reason: 'x' })).status, 403);
  ok(await admin.post(`/api/payments/${pid}/void`, { reason: 'Ghi nhầm, chưa chuyển khoản' }));
  assert.equal((await rowsOf('no')).rows[0].conLai, 442500);
});

test('bảng giá: đặt theo khâu, loại cua, ngày; trong nước chỉ tiền Việt', async () => {
  assert.equal((await U.lai.post('/api/prices', { role: 'lai', ev: 'Mua tại ao', gia: 1 })).status, 403);
  assert.equal((await admin.post('/api/prices', { role: 'lai', ev: 'Mua tại ao', gia: 8, cur: 'USD' })).status, 400);
  assert.equal((await admin.post('/api/prices', { role: 'xe', ev: 'Lấy hàng', gia: 1000 })).status, 400, 'việc không mua bán thì không đặt giá');
  assert.equal((await admin.post('/api/prices', { role: 'lai', ev: 'Mua tại ao', gia: 0 })).status, 400);
  ok(await admin.post('/api/prices', { role: 'lai', ev: 'Mua tại ao', gia: '170.000', from: '2026-01-01' }));
  ok(await admin.post('/api/prices', { role: 'lai', ev: 'Mua tại ao', gia: 180000 }));
  ok(await admin.post('/api/prices', { role: 'lai', ev: 'Mua tại ao', loai: 'Cua gạch', gia: 250000 }));
  ok(await admin.post('/api/prices', { role: 'lai', ev: 'Mua tại ao', gia: 999000, from: '2099-01-01' }));
  const me = ok(await U.lai.get('/api/me'));
  const ps = me.money.prices;
  assert.equal(ps.length, 2, 'mỗi loại một giá đang dùng');
  assert.equal(ps.find((p) => !p.loai).gia, 180000, 'giá mới nhất đã tới ngày, không lấy giá tương lai');
  assert.equal(ps.find((p) => p.loai === 'Cua gạch').gia, 250000);
  assert.equal(ok(await U.vua.get('/api/me')).money.prices.length, 0, 'khâu khác không thấy giá của lái');
  const ho = ok(await U.ho.get('/api/me'));
  assert.deepEqual(ho.money, { currencies: [], prices: [] }, 'hộ nuôi không thấy bảng giá');
});

test('đổi bảng giá không làm đổi lần đã ghi', async () => {
  const before = (await rowsOf('')).rows.find((x) => x.codes.includes(lotA.code));
  assert.equal(before.gia, 180000);
  ok(await admin.post('/api/prices', { role: 'lai', ev: 'Mua tại ao', gia: 210000 }));
  const afterRow = (await rowsOf('')).rows.find((x) => x.codes.includes(lotA.code));
  assert.equal(afterRow.gia, 180000);
  assert.equal(afterRow.tien, 3600000);
});

let boxes, lotPack, grpSale;
test('đóng thùng trên điện thoại: chọn nhiều lô, tạo thùng, giữ liên kết về hộ', async () => {
  await confirmAll();
  assert.equal((await U.xe.get('/api/lots-open')).status, 403);
  const open = ok(await U.goi.get('/api/lots-open')).lots;
  assert.ok(open.find((l) => l.id === lotA.id) && open.find((l) => l.id === lotB.id));
  assert.equal((await U.xe.post('/api/dong-thung', { lotIds: [lotA.id], n: 2 })).status, 403);
  assert.equal((await U.goi.post('/api/dong-thung', { lotIds: [lotA.id, lotB.id], n: 0 })).status, 400);
  assert.equal((await U.goi.post('/api/dong-thung', { lotIds: [], n: 2 })).status, 400);
  const r = ok(await U.goi.post('/api/dong-thung', { lotIds: [lotA.id, lotB.id], n: 3, buyer: 'Khách Thử', packer: 'Xưởng Thử' }));
  assert.equal(r.boxes.length, 3);
  assert.equal(r.lot.kg, 30.5);
  boxes = r.boxes; lotPack = r.lot;
  const again = await U.goi.post('/api/dong-thung', { lotIds: [lotA.id], n: 1 });
  assert.equal(again.status, 400, 'lô đã gộp thì không đóng thùng lần nữa');
  const box = await U.goi.post('/api/dong-thung', { lotIds: [boxes[0].id], n: 1 });
  assert.equal(box.status, 400, 'mã thùng không phải lô nguyên liệu');
  const pub = await new Client().get(`/xem/${boxes[0].code}`);
  assert.match(pub.data, /Hộ T01/);
  assert.match(pub.data, /Hộ T02/);
  const tem = await U.goi.get(`/in/tem?lot=${lotPack.id}`);
  assert.equal(tem.status, 200);
  assert.equal((tem.data.match(/class="lb /g) || []).length, 3);
});

test('ghi nhiều thùng một lần: tiền chỉ tính một lần', async () => {
  const body = { id: 'banhang00001', role: 'xk', type: 'Giao khách trong nước', codes: boxes.map((b) => b.code), data: { giaoCho: 'Nhà hàng Biển Xanh', kg: '30,5', thung: '3', gia: '320000', traNgay: 'no' } };
  const r = ok(await U.xk.post('/api/events', body));
  assert.equal(r.events.length, 3);
  ok(await U.xk.post('/api/events', body));
  const m = await rowsOf('');
  const sale = m.rows.filter((x) => x.type === 'Giao khách trong nước');
  assert.equal(sale.length, 1);
  assert.equal(sale[0].codes.length, 3);
  assert.equal(sale[0].tien, 9760000);
  assert.equal(sale[0].nguoiTra, 'Nhà hàng Biển Xanh');
  assert.equal(sale[0].nguoiNhan, 'Công ty Thử Nghiệm', 'xưởng ghi thì bên nhận tiền là công ty');
  grpSale = sale[0].grp;
  const d = await admin.get(`/api/lots/${boxes[0].id}`);
  assert.ok(!d.data.warnings.some((w) => /Khối lượng đổi/.test(w.b)), 'tổng kg cả chuyến không bị báo lệch với kg từng thùng');
});

test('việc cũ đã đổi tên không còn ghi được', async () => {
  const r = await U.xk.post('/api/events', { role: 'xk', type: 'Giao khách', codes: [boxes[0].code], data: { giaoCho: 'X' } });
  assert.equal(r.status, 400);
});

test('xuất khẩu: chọn loại tiền, bắt buộc tỉ giá, quy ra tiền Việt', async () => {
  ok(await admin.put('/api/settings', { currencies: [{ code: 'USD', name: 'Đô la Mỹ', rate: '25.400' }, { code: 'CNY', name: 'Nhân dân tệ', rate: 3550 }, { code: 'xx', name: 'sai' }] }));
  const cs = ok(await U.xk.get('/api/me')).money.currencies;
  assert.deepEqual(cs.map((c) => c.code), ['VND', 'USD', 'CNY']);
  assert.equal(cs[1].rate, 25400);
  const ev = (data, extra = { okLech: true, lyDoLech: 'Ghi tổng cả chuyến trên một thùng' }) => U.xk.post('/api/events', { role: 'xk', type: 'Xuất khẩu', codes: [boxes[0].code], data: { giaoCho: 'Công ty nhập khẩu Minh Long', nuocNhap: 'Trung Quốc', cuaKhau: 'Móng Cái', kg: '100', ...data }, ...extra });
  // Thùng 10,17 kg mà ghi 100 kg: app dừng lại hỏi, chưa lưu.
  const ask = await ev({ gia: '12,5', loaiTien: 'USD', tiGia: '25.400', traNgay: 'mot-phan', daTra: '500' }, {});
  assert.equal(ask.status, 409);
  assert.equal(ask.data.needConfirm, 'kg');
  assert.equal(ask.data.kind, 'tang');
  assert.match(ask.data.error, /nhiều hơn .* kg/);
  const noRate = await ev({ gia: '12,5', loaiTien: 'USD', traNgay: 'no' });
  assert.equal(noRate.status, 400);
  assert.match(noRate.data.error, /tỉ giá/);
  const unknown = await ev({ gia: '10', loaiTien: 'EUR', tiGia: '27000', traNgay: 'no' });
  assert.equal(unknown.status, 400);
  const r = ok(await ev({ gia: '12,5', loaiTien: 'USD', tiGia: '25.400', traNgay: 'mot-phan', daTra: '500' }));
  const d = r.events[0].data;
  assert.equal(d.lyDoLech, 'Ghi tổng cả chuyến trên một thùng');
  assert.equal(d.tien, '1250');
  assert.equal(d.tienVnd, '31750000');
  assert.equal(d.tiGia, '25400');
  ok(await admin.put('/api/settings', { currencies: [{ code: 'USD', name: 'Đô la Mỹ', rate: 26000 }, { code: 'CNY', name: 'Nhân dân tệ', rate: 3550 }] }));
  const row = (await rowsOf('')).rows.find((x) => x.type === 'Xuất khẩu');
  assert.equal(row.tiGia, 25400, 'đổi tỉ giá không làm đổi lần đã ghi');
  assert.equal(row.conLai, 750);
  assert.equal(row.conLaiVnd, 19050000);
  const tot = (await rowsOf('')).totals.find((t) => t.cur === 'USD');
  assert.deepEqual(tot, { cur: 'USD', tien: 1250, daTra: 500, conLai: 750 });
});

test('nhà nhập khẩu ghi nhận hàng bằng ngoại tệ', async () => {
  const r = ok(await U.nk.post('/api/events', { role: 'nk', type: 'Nhận hàng', codes: [boxes[1].code], data: { nhanTu: 'Công ty Thử Nghiệm', kg: '98,5', gia: '88', loaiTien: 'CNY', tiGia: '3550', traNgay: 'du' }, okLech: true, lyDoLech: 'Ghi tổng cả chuyến trên một thùng' }));
  assert.equal(r.events[0].data.tien, '8668');
  assert.equal(r.events[0].data.tienVnd, '30771400');
  assert.equal(r.events[0].data.nguoiTra, 'Khách nhập Minh Long');
});

test('tiền không lên trang công khai, không vào tệp JSON, CSV', async () => {
  const pub = (await new Client().get(`/xem/${boxes[0].code}`)).data;
  for (const re of [/Thành tiền/, /320\.?000/, /9\.?760\.?000/, /25\.?400/, /Bên trả/, /Ghi nợ/, /USD/, /31\.?750\.?000/]) assert.doesNotMatch(pub, re);
  assert.match(pub, /Nhà hàng Biển Xanh|Khách Thử/, 'tên khách vẫn hiện');
  const js = JSON.stringify((await admin.get(`/api/export/${boxes[0].id}.json`)).data);
  for (const k of ['"gia"', '"tien"', '"tienVnd"', '"loaiTien"', '"tiGia"', '"daTra"', '"traNgay"', '"nguoiTra"', '"nguoiNhan"']) assert.ok(!js.includes(k), `tệp JSON không được có ${k}`);
  const csv = String((await admin.get(`/api/export/${boxes[0].id}.csv`)).data);
  assert.doesNotMatch(csv, /gia=|tien=|tiGia=|nguoiTra=/);
});

test('quét tem xong thấy 3 lần ghi gần nhất, không kèm giá và tên người', async () => {
  const l = ok(await U.xe.get(`/api/lookup/${boxes[0].code}`));
  assert.ok(l.recent.length >= 2 && l.recent.length <= 3);
  assert.deepEqual(Object.keys(l.recent[0]).sort(), ['at', 'confirmed', 'dateOnly', 'kg', 'role', 'type']);
  assert.doesNotMatch(JSON.stringify(l), /320000|gia|Biển Xanh/);
});

test('trả gộp cho một bên: trừ vào lần cũ nhất trước', async () => {
  ok(await U.xk.post('/api/events', { role: 'xk', type: 'Giao khách trong nước', codes: [boxes[2].code], data: { giaoCho: 'Nhà hàng Biển Xanh', kg: '10', gia: '300000', traNgay: 'no' } }));
  const m = await rowsOf('no');
  const s = m.sums.find((x) => x.nguoiTra === 'Nhà hàng Biển Xanh');
  assert.equal(s.conLai, 12760000);
  assert.equal(s.grps.length, 2);
  assert.equal((await admin.post('/api/money/pay-many', { grps: s.grps, amount: 99999999 })).status, 400);
  assert.equal(ok(await admin.post('/api/money/pay-many', { grps: s.grps, amount: 10000000 })).n, 2);
  const after2 = (await rowsOf('')).rows.filter((x) => x.nguoiTra === 'Nhà hàng Biển Xanh').sort((a, b) => a.at.localeCompare(b.at));
  assert.equal(after2.find((x) => x.grp === grpSale).conLai, 0, 'lần cũ được trả hết trước');
  assert.equal(after2.reduce((a, x) => a + x.conLai, 0), 2760000);
});

test('hủy lần ghi mua bán thì dòng tiền biến mất khỏi sổ', async () => {
  const r = ok(await buy(U.lai, { tuHo: 'T09', kg: '7', gia: '100000', traNgay: 'no' }));
  assert.ok((await rowsOf('no')).rows.some((x) => x.codes.includes(r.lot.code)));
  ok(await admin.post(`/api/events/${r.event.id}/void`, { reason: 'Cân nhầm' }));
  assert.ok(!(await rowsOf('')).rows.some((x) => x.codes.includes(r.lot.code)));
});

test('tải Excel công nợ', async () => {
  const x = await admin.get('/api/money.xlsx?status=');
  assert.equal(x.status, 200);
  assert.match(x.headers.get('content-type'), /spreadsheetml/);
  assert.equal((await U.lai.get('/api/money.xlsx')).status, 403);
});

test('phiếu ngày có giá: giá chung, giá riêng từng dòng, ghi nợ hộ, bán xuất khẩu', async () => {
  const P = {
    date: '2026-12-20', lai: 'Lái Chín', daiLy: 'Xưởng Thử', khach: 'Công ty nhập khẩu Minh Long', giaMua: '200.000',
    thiTruong: 'xuat-khau', giaBan: '13', loaiTien: 'USD', tiGia: '26000', traBan: 'no', nuocNhap: 'Trung Quốc', cuaKhau: 'Móng Cái',
    thu: [{ maHo: 'P01', xa: 'Xã Thử Hai', kg: '10', tra: 'du' }, { maHo: 'P02', kg: '20', gia: '250000', tra: 'no' }, { maHo: 'P03', kg: '5' }],
    dong: [{ tu: '1-3' }],
  };
  const bad = await admin.post('/api/phieu', { ...P, thu: [P.thu[0], { maHo: 'P02', kg: '20', gia: '-1' }] });
  assert.equal(bad.status, 400);
  assert.match(bad.data.error, /Dòng 2/);
  const noRate = await admin.post('/api/phieu', { ...P, tiGia: '' });
  assert.equal(noRate.status, 400);
  assert.match(noRate.data.error, /tỉ giá/);
  const r = ok(await admin.post('/api/phieu', P));
  assert.equal(r.boxes.length, 1);
  const rows = (await rowsOf('')).rows;
  const p2 = rows.find((x) => x.nguoiNhan === 'Hộ P02');
  assert.equal(p2.tien, 5000000);
  assert.equal(p2.conLai, 5000000);
  assert.equal(p2.nguoiTra, 'Lái Chín');
  assert.equal(rows.find((x) => x.nguoiNhan === 'Hộ P01').tien, 2000000, 'dòng không ghi giá dùng giá chung');
  assert.equal(rows.find((x) => x.nguoiNhan === 'Hộ P03').conLai, 0, 'mặc định trả đủ');
  const xk = rows.find((x) => x.type === 'Xuất khẩu' && x.codes[0] === r.xuat);
  assert.equal(xk.tien, 455);
  assert.equal(xk.tienVnd, 11830000);
  const pub = (await new Client().get(`/xem/${r.boxes[0]}`)).data;
  assert.doesNotMatch(pub, /250\.?000|200\.?000|26\.?000|455/);
  assert.match(pub, /Trung Quốc/);
  const old = ok(await admin.get(`/api/phieu/${r.id}/du-lieu`)).data;
  assert.equal(old.thu.length, 3);
  const dom = await admin.post('/api/phieu', { ...P, thiTruong: 'trong-nuoc', loaiTien: 'USD', giaBan: '300000', thu: [{ maHo: 'P05', kg: '4' }], dong: [{ tu: '1' }] });
  assert.equal(dom.status, 200, 'bán trong nước: bỏ qua loại tiền khác, tính bằng đồng');
  const domRow = (await rowsOf('')).rows.find((x) => x.type === 'Giao khách trong nước' && x.codes[0] === dom.data.xuat);
  assert.equal(domRow.cur, 'VND');
});

test('tệp Excel phiếu ngày giữ được giá và cách trả', async () => {
  const P = { date: '2026-12-20', giaMua: '190000', thiTruong: 'xuat-khau', loaiTien: 'USD', tiGia: '26000', giaBan: '12.5', traBan: 'du', thu: [{ maHo: 'E01', xa: 'Xã Thử', kg: '9,9', gio: '07:15', gia: '205000', tra: 'no' }], dong: [{ tu: '1' }] };
  const x = await admin.post('/api/phieu/mau', P);
  assert.equal(x.status, 200);
  const r = await fetch(base + '/api/phieu/doc-excel', { method: 'POST', headers: { cookie: admin.cookie, 'x-txc': '1', 'content-type': 'application/octet-stream' }, body: x.data });
  const back = await r.json();
  assert.equal(back.thu[0].gia, '205000');
  assert.equal(back.thu[0].tra, 'no');
  assert.equal(back.giaMua, '190000');
  assert.equal(back.thiTruong, 'xuat-khau');
  assert.equal(back.loaiTien, 'USD');
  assert.equal(back.tiGia, '26000');
  assert.equal(back.giaBan, '12.5');
  assert.equal(back.traBan, 'du');
});

test('khâu sân bay: gửi và nhận nhiều kiện; số vận đơn không hiện công khai', async () => {
  const codes = boxes.map((b) => b.code);
  ok(await U.bay.post('/api/events', { role: 'bay', type: 'Gửi hàng tại sân bay', codes, data: { sanBayDi: 'Tân Sơn Nhất (TP.HCM)', sanBayDen: 'Nội Bài (Hà Nội)', chuyenBay: 'VN0000', vanDon: '738-00000000', soKien: '3' } }));
  ok(await U.bay.post('/api/events', { role: 'bay', type: 'Nhận hàng tại sân bay', codes, data: { sanBayDen: 'Nội Bài (Hà Nội)', soKien: '3', tinhTrang: 'Nguyên vẹn' } }));
  const pub = (await new Client().get(`/xem/${codes[0]}`)).data;
  assert.match(pub, /Vận chuyển hàng không/);
  assert.match(pub, /Tân Sơn Nhất/);
  assert.match(pub, /Nguyên vẹn/);
  assert.doesNotMatch(pub, /738-00000000|VN0000/);
  assert.equal((await U.bay.post('/api/lots', { role: 'bay', event: { type: 'Gửi hàng tại sân bay', data: { kg: '1' } } })).status, 400, 'sân bay không tạo lô');
});

test('giấy kiểm dịch: bắt buộc số giấy, hiện công khai', async () => {
  const no = await U.xk.post('/api/events', { role: 'xk', type: 'Gắn giấy kiểm dịch', codes: [boxes[0].code], data: { coQuan: 'Chi cục Thử' } });
  assert.equal(no.status, 400);
  ok(await U.xk.post('/api/events', { role: 'xk', type: 'Gắn giấy kiểm dịch', codes: [boxes[0].code], data: { soGiay: 'KD-0001/TEST', coQuan: 'Cơ quan kiểm dịch (thử)', ngayCap: '2026-12-20' } }));
  assert.match((await new Client().get(`/xem/${boxes[0].code}`)).data, /KD-0001\/TEST/);
});

test('hộ nuôi ghi nhật ký cho ăn; ô "bán cho" không hiện công khai', async () => {
  ok(await U.ho.post('/api/events', { role: 'ho', type: 'Cho ăn', data: { ao: 'Ao 1', thucAn: 'Cá tạp', luong: '3,5' } }));
  const h = ok(await U.ho.post('/api/lots', { role: 'ho', event: { type: 'Thu hoạch', data: { kg: '15', loai: 'Cua thịt', banCho: 'Lái Sáu' } } }));
  await confirmAll();
  const pub = (await new Client().get(`/xem/${h.lot.code}`)).data;
  assert.match(pub, /Cho ăn/);
  assert.match(pub, /Cá tạp/);
  assert.doesNotMatch(pub, /Lái Sáu/);
});

test('giấy chứng nhận của cơ sở hiện trên trang công khai; ao chỉ hiện mã hộ', async () => {
  const ao = ok(await admin.post('/api/places', { name: 'Ao nhà ông Tám Thử', role: 'ho', kind: 'ao', maHo: 'C01', xa: 'Xã Thử', lat: 9.2, lng: 105.2, certs: [{ ten: 'Giấy xác nhận đăng ký nuôi (thử)', so: 'GXN-01', noiCap: 'Cơ quan thử', hetHan: '2027-12-31' }, { ten: '' }] }));
  assert.equal(ao.place.certs.length, 1);
  const xuong = ok(await admin.post('/api/places', { name: 'Xưởng Thử', role: 'xk', lat: 10.8, lng: 106.6, certs: [{ ten: 'Chứng nhận an toàn thực phẩm (thử)', so: 'ATTP-02' }] }));
  const lot = ok(await admin.post('/api/lots', { role: 'lai', event: { type: 'Mua tại ao', data: { tuHo: 'C01', kg: '12' }, placeId: ao.place.id } })).lot;
  ok(await admin.post('/api/events', { role: 'xk', type: 'Nhận hàng, kiểm hàng', codes: [lot.code], data: { nhanTu: 'Lái', kg: '12', tinhTrang: 'Sống khỏe' }, placeId: xuong.place.id }));
  const pub = (await new Client().get(`/xem/${lot.code}`)).data;
  assert.match(pub, /Giấy chứng nhận của cơ sở/);
  assert.match(pub, /GXN-01/);
  assert.match(pub, /ATTP-02/);
  assert.match(pub, /Ao hộ C01/);
  assert.doesNotMatch(pub, /Tám Thử/);
  ok(await admin.req(`/api/places/${ao.place.id}`, { method: 'PATCH', body: { certs: [] } }));
  assert.doesNotMatch((await new Client().get(`/xem/${lot.code}`)).data, /GXN-01/);
});

test('mã cố định theo loại cua: cấp mã, quét ra trang loại, in được', async () => {
  const s = ok(await admin.put('/api/settings', { crabTypes: [{ name: 'Cua gạch', note: 'Cua cái có gạch' }, { name: 'Cua thịt' }, { name: '' }] }));
  assert.deepEqual(s.settings.crabTypes.map((t) => t.code), ['TXC-L01', 'TXC-L02']);
  const s2 = ok(await admin.put('/api/settings', { crabTypes: [{ code: 'TXC-L02', name: 'Cua thịt loại 1' }, { name: 'Cua y' }] }));
  assert.deepEqual(s2.settings.crabTypes.map((t) => t.code), ['TXC-L02', 'TXC-L03'], 'giữ mã cũ; mã của loại đã xóa không cấp lại vì tem đã in');
  const s3 = ok(await admin.put('/api/settings', { crabTypes: [{ code: 'TXC-L02', name: 'Cua thịt loại 1' }] }));
  const s4 = ok(await admin.put('/api/settings', { crabTypes: [...s3.settings.crabTypes, { name: 'Cua cốm' }] }));
  assert.equal(s4.settings.crabTypes[1].code, 'TXC-L04', 'xóa rồi thêm vẫn không quay lại mã cũ');
  assert.equal((await new Client().get('/sp/TXC-L01')).status, 302, 'mã đã xóa không còn trang');
  const q = await new Client().get('/q/TXC-L02');
  assert.equal(q.status, 302);
  assert.equal(q.headers.get('location'), '/sp/TXC-L02');
  const pg = await new Client().get('/sp/TXC-L02');
  assert.equal(pg.status, 200);
  assert.match(pg.data, /Cua thịt loại 1/);
  assert.match(pg.data, /Công ty Thử Nghiệm/);
  assert.equal((await new Client().get('/sp/KHONG-CO')).status, 302);
  const pr = await admin.get('/in/loai?n=3');
  assert.equal(pr.status, 200);
  assert.equal((pr.data.match(/class="lb /g) || []).length, 6);
  assert.equal((await U.xe.get('/in/loai')).status, 403);
});

test('tem xuất khẩu Việt–Anh: đủ dòng, có dữ liệu để lưu ảnh, không có chữ Hán', async () => {
  ok(await admin.put('/api/settings', { website: 'thu.example', packerCode: 'MS-THU-01', productEn: 'Live mud crab' }));
  const t = await admin.get(`/in/tem?lot=${lotPack.id}&mau=xk&size=100x70`);
  assert.equal(t.status, 200);
  for (const re of [/PRODUCT OF VIETNAM/, /Net weight/, /LIVE MUD CRAB/, /Scan for traceability/, /MS-THU-01/, /thu\.example/, /id="temData"/, /id="luuAnh"/]) assert.match(t.data, re);
  assert.doesNotMatch(t.data, /[\u3400-\u9fff]/);
  const data = JSON.parse(t.data.match(/<script type="application\/json" id="temData">(.*?)<\/script>/s)[1]);
  assert.equal(data.items.length, 3);
  assert.ok(data.items[0].qr.length >= 21 && data.items[0].qr[0].length === data.items[0].qr.length);
  const bad = await admin.get(`/in/tem?lot=${lotPack.id}&size=50x30`);
  assert.match(bad.data, /100×100 mm/, 'khổ không hợp lệ thì về khổ mặc định');
});

test('bên bán và bên mua cùng ghi một lần mua bán: công nợ chỉ tính một lần, có báo khớp hoặc lệch', async () => {
  const before0 = await rowsOf('');
  const vnd0 = before0.totals.find((t) => t.cur === 'VND').tien;
  // Công ty giao thùng 3 cho cửa hàng, ghi nợ; cửa hàng nhập kho cũng ghi đúng số đó.
  ok(await U.xk.post('/api/events', { role: 'xk', type: 'Giao khách trong nước', codes: [boxes[2].code], data: { giaoCho: 'Cửa hàng Chợ Mới', kg: '10', gia: '300.000', traNgay: 'no' } }));
  ok(await U.ban.post('/api/events', { role: 'ban', type: 'Nhập kho', codes: [boxes[2].code], data: { nhanTu: 'Công ty Thử Nghiệm', kg: '10', gia: '300.000', traNgay: 'no' } }));
  let m = await rowsOf('');
  assert.equal(m.rows.length, before0.rows.length + 1, 'hai lần ghi của hai bên chỉ thành một dòng');
  assert.equal(m.totals.find((t) => t.cur === 'VND').tien, vnd0 + 3000000, 'không cộng đôi');
  const sale = m.rows.find((x) => x.type === 'Giao khách trong nước' && x.benMua?.type === 'Nhập kho');
  assert.ok(sale, 'lần cửa hàng nhập kho phải ghép vào một lần công ty giao khách');
  assert.deepEqual(sale.codes, [boxes[2].code]);
  assert.equal(sale.benMua.tien, 3000000);
  assert.deepEqual(sale.benMua.lech, [], 'hai bên ghi giống nhau thì khớp');
  assert.ok(!m.rows.some((x) => x.type === 'Nhập kho'), 'lần bên mua ghi không thành dòng riêng');
  assert.equal(m.sums.filter((x) => x.nguoiTra === 'Cửa hàng Chợ Mới' && x.cur === 'VND').length, 1);
  // Sổ riêng của cửa hàng vẫn thấy lần mình ghi.
  assert.equal(ok(await U.ban.get('/api/money/mine')).rows.filter((x) => x.type === 'Nhập kho').length, 1);
  // Nhà nhập khẩu nhận thùng 1 (đã xuất khẩu 100 kg, 1.250 USD, còn nợ 750 USD) nhưng ghi 97 kg, bằng nhân dân tệ, đã trả đủ.
  ok(await U.nk.post('/api/events', { role: 'nk', type: 'Nhận hàng', codes: [boxes[0].code], data: { nhanTu: 'Công ty Thử Nghiệm', kg: '97', gia: '88', loaiTien: 'CNY', tiGia: '3550', traNgay: 'du' } }));
  m = await rowsOf('');
  const xk = m.rows.find((x) => x.type === 'Xuất khẩu' && x.codes.includes(boxes[0].code));
  assert.equal(xk.benMua.cur, 'CNY');
  assert.equal(xk.benMua.kg, 97);
  assert.match(xk.benMua.lech[0], /khối lượng: bên bán ghi 100 kg, bên mua ghi 97 kg/, JSON.stringify(xk.benMua.lech));
  assert.match(xk.benMua.lech[1], /quy ra tiền Việt: bên bán ghi 31\.750\.000 đ, bên mua ghi 30\.302\.800 đ/);
  if (xk.conLai > 0) assert.match(xk.benMua.lech[2], /bên bán ghi còn nợ, bên mua ghi đã trả đủ/);
  // Mua của khâu trước (lái mua hộ, xưởng nhận của vựa) không bị ghép nhầm với lần bán của xưởng.
  assert.ok(m.rows.some((x) => x.type === 'Mua tại ao' && !x.benMua));
  // Lọc theo ngày vẫn ghép đúng.
  const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  const f = (await admin.get(`/api/money?status=&from=${day}&to=${day}`)).data;
  assert.ok(f.rows.find((x) => x.type === 'Xuất khẩu' && x.codes.includes(boxes[0].code)).benMua);
  const x = await admin.get('/api/money.xlsx?status=');
  assert.equal(x.status, 200);
});

test('tách lô: tổng các phần không được nhiều hơn lô; lô đã tách không tách lần nữa; xã lấy theo hộ đã đăng ký', async () => {
  const l = ok(await buy(U.lai, { tuHo: 't01', kg: '12' })).lot;
  assert.equal(l.xa, 'Xã Thử Một', 'lái chỉ gõ mã hộ, xã lấy theo tài khoản hộ');
  const over = await admin.post(`/api/lots/${l.id}/split`, { parts: ['5', '9'] });
  assert.equal(over.status, 400);
  assert.match(over.data.error, /nhiều hơn khối lượng của lô/);
  // Tách 5 + 6,5 từ lô 12 kg: còn 0,5 kg chưa chia, app giữ lại thành một phần riêng, không để mất.
  const good = ok(await admin.post(`/api/lots/${l.id}/split`, { parts: ['5', '6,5'] }));
  assert.equal(good.children.length, 3);
  assert.equal(good.conLai.kg, 0.5);
  assert.equal(good.children.reduce((a, c) => a + c.kg, 0), 12, 'các phần cộng lại đúng bằng lô');
  const again = await admin.post(`/api/lots/${l.id}/split`, { parts: ['5', '7'] });
  assert.equal(again.status, 400);
  assert.match(again.data.error, /đã tách rồi/);
  const d = ok(await admin.get(`/api/lots/${l.id}`));
  assert.equal(d.children.length, 3);
  // Người tách chọn rõ phần thiếu là hao hụt: hao nhiều thì phải ghi lý do.
  const l2 = ok(await buy(U.lai, { tuHo: 't01', kg: '20' })).lot;
  const noWhy = await admin.post(`/api/lots/${l2.id}/split`, { parts: ['9', '9'], conLai: 'hao-hut' });
  assert.equal(noWhy.status, 400);
  assert.match(noWhy.data.error, /lý do/);
  const loss = ok(await admin.post(`/api/lots/${l2.id}/split`, { parts: ['9', '9'], conLai: 'hao-hut', lyDoLech: 'Cua chết khi phân loại' }));
  assert.equal(loss.children.length, 2);
  assert.equal(loss.haoHut, 2);
});

test('bán cho khách cuối thì tên khách thành "Khách mua" của thùng; gợi ý việc kế tiếp bỏ qua việc app tự ghi', async () => {
  const pub = await new Client().get(`/xem/${boxes[2].code}`);
  assert.match(pub.data, /Cửa hàng Chợ Mới/);
  assert.doesNotMatch(pub.data, /Khách Thử/, 'tên khách ghi tạm lúc đóng thùng đã được thay');
  const lk = ok(await U.goi.get(`/api/lookup/${boxes[2].code}`));
  assert.equal(lk.lastByRole.goi, 'Đóng thùng');
  assert.equal(lk.lastByRole.xk, 'Giao khách trong nước');
  assert.ok(!Object.values(lk.lastByRole).includes('Gộp lô'));
});

test('mua hộ: bên nhờ mua là bên trả tiền hàng, người mua hộ trả thay và được hoa hồng', async () => {
  const before = (await rowsOf('')).totals.find((x) => x.cur === 'VND').tien;
  // Lái Sáu mua hộ một đại lý, hoa hồng 5.000 đồng/kg, trả thay trước 1.000.000 đ.
  const r = ok(await buy(U.lai, { tuHo: 't01', kg: '20', gia: '200.000', traNgay: 'mot-phan', daTra: '1.000.000', muaHo: 'Đại lý Mua Hộ Thử', hhGia: '5.000' }));
  const d = r.event.data;
  assert.equal(d.nguoiTra, 'Đại lý Mua Hộ Thử');
  assert.equal(d.nguoiNhan, 'Hộ T01');
  assert.equal(d.traThay, 'Lái Sáu');
  assert.equal(d.tien, '4000000');
  assert.equal(d.hoaHong, '100000');
  let m = await rowsOf('');
  const main = m.rows.find((x) => x.codes.includes(r.lot.code) && !x.hh);
  assert.equal(main.nguoiTra, 'Đại lý Mua Hộ Thử');
  assert.equal(main.traThay, 'Lái Sáu');
  assert.equal(main.conLai, 3000000);
  const hh = m.rows.find((x) => x.codes.includes(r.lot.code) && x.hh);
  assert.equal(hh.grp, main.grp + ':hh');
  assert.equal(hh.type, 'Hoa hồng mua hộ');
  assert.equal(hh.nguoiTra, 'Đại lý Mua Hộ Thử');
  assert.equal(hh.nguoiNhan, 'Lái Sáu');
  assert.equal(hh.tien, 100000);
  assert.equal(hh.conLai, 100000);
  // Hoa hồng không cộng vào tổng tiền hàng; có tổng riêng.
  assert.equal(m.totals.find((x) => x.cur === 'VND').tien, before + 4000000);
  assert.equal(m.hhTotal.tien, 100000);
  assert.equal(m.hhTotal.conLai, 100000);
  // Công nợ theo từng bên: tiền hàng và hoa hồng là hai dòng riêng.
  assert.ok(m.sums.find((x) => x.nguoiTra === 'Đại lý Mua Hộ Thử' && x.nguoiNhan === 'Hộ T01' && !x.hh));
  assert.equal(m.sums.find((x) => x.nguoiTra === 'Đại lý Mua Hộ Thử' && x.nguoiNhan === 'Lái Sáu' && x.hh).conLai, 100000);
  // Khoản lái đã trả thay lúc cân mua.
  const t = m.thay.find((x) => x.ai === 'Lái Sáu' && x.cho === 'Đại lý Mua Hộ Thử');
  assert.equal(t.tien, 1000000);
  assert.deepEqual(t.nhan, ['Hộ T01']);
  // Lái ghi đã nhận 60.000 đ hoa hồng: chỉ dòng hoa hồng giảm, tiền hàng không đổi.
  ok(await U.lai.post(`/api/money/${encodeURIComponent(hh.grp)}/pay`, { amount: 60000, method: 'Tiền mặt' }));
  const over = await U.lai.post(`/api/money/${encodeURIComponent(hh.grp)}/pay`, { amount: 50000 });
  assert.equal(over.status, 400);
  m = await rowsOf('');
  assert.equal(m.rows.find((x) => x.grp === hh.grp).conLai, 40000);
  assert.equal(m.rows.find((x) => x.grp === main.grp).conLai, 3000000);
  const mine = ok(await U.lai.get('/api/money/mine'));
  assert.equal(mine.hhTotal.conLai, 40000);
  // Hoa hồng theo phần trăm tiền hàng.
  const p = ok(await buy(U.lai, { tuHo: 't01', kg: '10', gia: '200000', traNgay: 'no', muaHo: 'Đại lý Mua Hộ Thử', hhGia: '2,5 %' }));
  assert.equal(p.event.data.hoaHong, '50000');
  assert.equal(p.event.data.hhGia, '2,5%');
  // Chưa chốt giá vẫn ghi được hoa hồng theo kg; theo phần trăm thì phải có giá.
  const k = ok(await buy(U.lai, { tuHo: 't01', kg: '8', muaHo: 'Đại lý Mua Hộ Thử', hhGia: '4000' }));
  assert.equal(k.event.data.hoaHong, '32000');
  assert.equal(k.event.data.tien, undefined);
  m = await rowsOf('');
  assert.deepEqual(m.rows.filter((x) => x.codes.includes(k.lot.code)).map((x) => x.type), ['Hoa hồng mua hộ']);
  for (const [data, re] of [
    [{ tuHo: 't01', kg: '8', muaHo: 'Đại lý Mua Hộ Thử', hhGia: '2%' }, /phần trăm cần có giá/],
    [{ tuHo: 't01', kg: '8', gia: '200000', traNgay: 'du', hhGia: '5000' }, /chỉ ghi khi mua hộ/],
    [{ tuHo: 't01', kg: '8', gia: '200000', traNgay: 'du', muaHo: 'Đại lý Mua Hộ Thử', hhGia: 'năm nghìn' }, /Hoa hồng: gõ số đồng/],
    [{ tuHo: 't01', kg: '8', gia: '200000', traNgay: 'du', muaHo: 'Đại lý Mua Hộ Thử', hhGia: '150%' }, /Hoa hồng: gõ số đồng/],
    [{ tuHo: 't01', kg: '8', gia: '200000', traNgay: 'du', muaHo: 'lái sáu' }, /Bên nhờ mua phải khác người ghi/],
  ]) {
    const bad = await buy(U.lai, data);
    assert.equal(bad.status, 400, JSON.stringify(data));
    assert.match(bad.data.error, re);
  }
  // Việc không cho mua hộ (nhà nhập khẩu nhận hàng) thì bỏ qua ô mua hộ.
  // Tên bên nhờ mua, hoa hồng là thông tin nội bộ: không lên trang công khai, không vào tệp xuất.
  const pub = await new Client().get(`/xem/${r.lot.code}`);
  assert.equal(pub.status, 200);
  assert.doesNotMatch(pub.data, /Mua Hộ Thử|[Hh]oa hồng|trả thay|4\.000\.000|100\.000/);
  const js = JSON.stringify(ok(await admin.get(`/api/export/${r.lot.id}.json`)));
  for (const key of ['"muaHo"', '"hhGia"', '"hoaHong"', '"traThay"', 'Mua Hộ Thử']) assert.ok(!js.includes(key), 'tệp JSON có ' + key);
  const csv = (await admin.get(`/api/export/${r.lot.id}.csv`)).data;
  assert.doesNotMatch(String(csv), /Mua Hộ Thử|muaHo|hoaHong/);
  // Khâu sau quét lô đã mua hộ: app chỉ báo "đã có lần mua hộ" để không tự điền giá, không kèm tên hay số tiền.
  const lk = ok(await U.vua.get(`/api/lookup/${r.lot.code}`));
  assert.equal(lk.daMuaHo, true);
  assert.doesNotMatch(JSON.stringify(lk), /Mua Hộ Thử|hoaHong|hhGia|4000000|200000/);
  // Lô lái tự mua thì không có cờ này.
  const tu = ok(await buy(U.lai, { tuHo: 't01', kg: '3', gia: '200000', traNgay: 'du' }));
  assert.equal(ok(await U.vua.get(`/api/lookup/${tu.lot.code}`)).daMuaHo, false);
});

test('bên khác trả thay: nhà nhập khẩu trả thẳng cho lái; phiếu ngày có lái mua hộ và hoa hồng', async () => {
  // Vựa nhận hàng của lái, ghi nợ 6.300.000 đ.
  const v = ok(await U.vua.post('/api/lots', { role: 'vua', event: { type: 'Nhập vựa', data: { nhanTu: 'Lái Trả Thay Thử', kg: '30', gia: '210000', traNgay: 'no' } } }));
  let m = await rowsOf('');
  const row = m.rows.find((x) => x.codes.includes(v.lot.code));
  assert.equal(row.nguoiTra, 'Vựa Hai');
  assert.equal(row.nguoiNhan, 'Lái Trả Thay Thử');
  assert.equal(row.conLai, 6300000);
  // Bên trả thay không thể là chính bên nhận tiền.
  const self = await admin.post(`/api/money/${row.grp}/pay`, { amount: 1000, payer: 'lái trả thay thử' });
  assert.equal(self.status, 400);
  assert.match(self.data.error, /không thể là chính bên nhận tiền/);
  // Nhà nhập khẩu trả thẳng cho lái 2.000.000 đ: trừ vào nợ của vựa, ghi rõ ai trả thay.
  ok(await admin.post(`/api/money/${row.grp}/pay`, { amount: 2000000, method: 'Chuyển khoản', payer: 'Khách nhập Minh Long' }));
  // Gõ đúng tên bên nợ thì coi như bên nợ tự trả.
  ok(await admin.post(`/api/money/${row.grp}/pay`, { amount: 300000, payer: 'vựa hai' }));
  // Vựa tự ghi (từ sổ của mình) một lần lái khác trả thay.
  ok(await U.vua.post(`/api/money/${row.grp}/pay`, { amount: 500000, payer: 'Lái Bảy Thử' }));
  // Trả gộp nhiều lần mua bán cũng ghi được bên trả thay.
  ok(await admin.post('/api/money/pay-many', { grps: [row.grp], amount: 500000, payer: 'Khách nhập Minh Long' }));
  m = await rowsOf('');
  const after = m.rows.find((x) => x.grp === row.grp);
  assert.equal(after.conLai, 3000000);
  assert.deepEqual(after.payments.map((p) => p.payer), ['Khách nhập Minh Long', '', 'Lái Bảy Thử', 'Khách nhập Minh Long']);
  const t = m.thay.find((x) => x.ai === 'Khách nhập Minh Long' && x.cho === 'Vựa Hai');
  assert.equal(t.tien, 2500000);
  assert.equal(t.n, 2);
  assert.deepEqual(t.nhan, ['Lái Trả Thay Thử']);
  assert.equal(m.thay.find((x) => x.ai === 'Lái Bảy Thử').tien, 500000);
  // Tìm theo tên bên trả thay.
  const found = (await admin.get(`/api/money?status=&q=${encodeURIComponent('minh long')}`)).data.rows;
  assert.ok(found.some((x) => x.grp === row.grp));
  // Excel công nợ có trang "Trả thay" và cột bên trả thay.
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load((await admin.get('/api/money.xlsx?status=')).data);
  const tt = wb.getWorksheet('Trả thay');
  assert.ok(tt, 'thiếu trang Trả thay');
  const cells = [];
  tt.eachRow((rw) => rw.eachCell((c) => cells.push(String(c.text))));
  assert.ok(cells.includes('Khách nhập Minh Long') && cells.includes('Vựa Hai'));
  const pays = [];
  wb.getWorksheet('Các lần trả').eachRow((rw) => rw.eachCell((c) => pays.push(String(c.text))));
  assert.ok(pays.includes('Bên khác trả thay') && pays.includes('Lái Bảy Thử') && pays.includes('Hoa hồng'));

  // Phiếu ngày: lái L09 mua hộ đại lý, hoa hồng 3.000 đồng/kg.
  const day = new Date(Date.now() + 7 * 3600e3 - 86400e3).toISOString().slice(0, 10);
  const bad = await admin.post('/api/phieu', { date: day, lai: 'L09', daiLy: 'Vựa Hai', hoaHong: '3000', giaMua: '190000', thu: [{ maHo: 'T01', kg: '10' }], dong: [{ tu: '1' }] });
  assert.equal(bad.status, 400);
  assert.match(bad.data.error, /chưa ghi lái mua hộ cho ai/);
  const ph = ok(await admin.post('/api/phieu', { date: day, lai: 'L09', daiLy: 'Vựa Hai', muaHo: 'Đại lý Phiếu Thử', hoaHong: '3.000', giaMua: '190000', thu: [{ maHo: 'T01', kg: '10' }, { maHo: 'T02', kg: '6', tra: 'no' }], dong: [{ tu: '1-2' }] }));
  assert.equal(ph.rows, 2);
  m = await rowsOf('');
  const pr = m.rows.filter((x) => x.nguoiTra === 'Đại lý Phiếu Thử');
  assert.deepEqual(pr.map((x) => `${x.type}|${x.nguoiNhan}|${x.tien}|${x.conLai}`).sort(), [
    'Hoa hồng mua hộ|L09|18000|18000', 'Hoa hồng mua hộ|L09|30000|30000', 'Mua tại ao|Hộ T01|1900000|0', 'Mua tại ao|Hộ T02|1140000|1140000',
  ]);
  assert.ok(pr.filter((x) => !x.hh).every((x) => x.traThay === 'L09'));
  assert.equal(m.thay.find((x) => x.ai === 'L09' && x.cho === 'Đại lý Phiếu Thử').tien, 1900000);
  // Tệp Excel của phiếu giữ ô mua hộ, hoa hồng khi xuất rồi nhập lại.
  const xl = await admin.req('/api/phieu/mau', { method: 'POST', body: { date: day, lai: 'L09', muaHo: 'Đại lý Phiếu Thử', hoaHong: '2%', thu: [{ maHo: 'T01', kg: '10' }], dong: [] } });
  assert.equal(xl.status, 200);
  const r = await fetch(base + '/api/phieu/doc-excel', { method: 'POST', headers: { cookie: admin.cookie, 'x-txc': '1', 'content-type': 'application/octet-stream' }, body: xl.data });
  const back = await r.json();
  assert.equal(r.status, 200, JSON.stringify(back));
  const P = back.phieu || back.P || back;
  assert.equal(P.muaHo, 'Đại lý Phiếu Thử');
  assert.equal(P.hoaHong, '2%');
});
