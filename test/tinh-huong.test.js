// Bộ tình huống thực tế ở từng khâu: nhập đủ mọi ô, nhập thiếu, nhập sai; hàng ít, hàng nhiều,
// hàng lỗi, hao hụt, tăng khối lượng; ghi nhiều thùng, gộp, tách, đóng thùng, hủy và hoàn tác;
// công ty sửa khối lượng, bán lẻ từng phần, sổ kiểm soát, hộ nuôi, thứ tự trước sau, mã lô, biểu mẫu in.
// Toàn bộ tên người, mã hộ, khách hàng là dữ liệu giả định. Chạy: npm test
// Muốn xuất bảng tình huống ra tệp: BAO_CAO=docs/08-bang-tinh-huong.md npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'txc-th-'));
process.env.DATA_DIR = dir;
process.env.ADMIN_PASSWORD = 'matkhau-thu-123';
process.env.BASE_URL = 'http://txc.test';
process.env.CODE_PREFIX = 'TXC';
delete process.env.ANTHROPIC_API_KEY;
delete process.env.ANTHROPIC_AUTH_TOKEN;
const { STAGES } = await import('../src/stages.js');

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
    const data = ct.includes('json') ? await r.json() : await r.text();
    return { status: r.status, data };
  }
  get(p) { return this.req(p); }
  post(p, body) { return this.req(p, { method: 'POST', body: body ?? {} }); }
  put(p, body) { return this.req(p, { method: 'PUT', body }); }
  patch(p, body) { return this.req(p, { method: 'PATCH', body }); }
}
const admin = new Client();
const U = {};

// ---------- ghi nhận kết quả từng tình huống ----------
const REPORT = [];
async function C(t, group, name, expect, fn) {
  const row = { n: REPORT.length + 1, group, name, expect, ok: false, note: '' };
  REPORT.push(row);
  await t.test(`${row.n}. ${name}`, async () => {
    try { row.note = (await fn()) || ''; row.ok = true; } catch (e) { row.note = String(e.message).split('\n')[0].slice(0, 240); throw e; }
  });
}
// Kiểm mã trả về và câu báo lỗi.
const is = (r, status, re) => {
  assert.equal(r.status, status, `được ${r.status}: ${JSON.stringify(r.data).slice(0, 300)}`);
  if (re) assert.match(String(r.data?.error || ''), re);
  return r.data;
};
const ask = (r, kind) => { is(r, 409); assert.equal(r.data.needConfirm, 'kg'); if (kind) assert.equal(r.data.kind, kind, r.data.error); return r.data; };
const near = (a, b, m = '') => assert.ok(Math.abs(Number(a) - Number(b)) < 0.011, `${m} được ${a}, cần ${b}`);
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ymd = (d) => new Date(Date.now() + 7 * 3600e3 + d * 864e5).toISOString().slice(0, 10);

const mkLot = (c, role, type, data, top = {}, evx = {}) => c.post('/api/lots', { role, ...top, event: { type, data, ...evx } });
const newLot = async (kg, data = {}) => is(await mkLot(admin, 'vua', 'Nhập vựa', { nhanTu: 'Lái Thử', kg: String(kg), ...data }), 200).lot;
const buy = async (maHo, kg, data = {}) => is(await mkLot(admin, 'lai', 'Mua tại ao', { tuHo: maHo, kg: String(kg), ...data }), 200).lot;
const ev = (c, role, type, codes, data = {}, x = {}) => c.post('/api/events', { role, type, codes: [].concat(codes), data, ...x });
const reweigh = (code, kg, data = {}, x = {}) => ev(admin, 'vua', 'Phân loại, buộc dây', code, { kg: String(kg), ...data }, x);
const look = async (code) => (await admin.get(`/api/lookup/${encodeURIComponent(code)}`)).data;
const cur = async (code) => (await look(code)).lot.curKg;
const chain = async (lotId) => (await admin.get(`/api/kiem-soat?lot=${encodeURIComponent(lotId)}`)).data.chains[0];
const detail = async (lotId) => (await admin.get(`/api/lots/${encodeURIComponent(lotId)}`)).data;
const boxes = (lotId, body) => admin.post(`/api/lots/${lotId}/boxes`, body);
const merge = (ids, x = {}) => admin.post('/api/lots/merge', { ids, kind: 'lo', role: 'vua', ...x });
const split = (lotId, parts, x = {}) => admin.post(`/api/lots/${lotId}/split`, { parts, ...x });
const voidEv = (id, reason = 'Ghi nhầm') => admin.post(`/api/events/${id}/void`, { reason });
const evsOf = async (lotId) => (await detail(lotId)).events;

before(async () => {
  const { createApp } = await import('../server.js');
  const { app } = createApp();
  await new Promise((done) => { server = app.listen(0, done); });
  base = `http://127.0.0.1:${server.address().port}`;
  is(await admin.post('/api/login', { login: 'admin', password: 'matkhau-thu-123' }), 200);
  is(await admin.put('/api/settings', { company: 'Công ty Thử Nghiệm', address: 'Số 1 đường Thử, Cà Mau', hs: '030633', hotline: '0290 000 000', kgTolerancePct: 2, lossAskPct: 3, staleDays: 2 }), 200);
  for (const [k, body] of [
    ['ho', { kind: 'farmer', name: 'Hộ thử H21', maHo: 'H21', xa: 'Tân Thành' }],
    ['giup', { kind: 'helper', name: 'Cô Sáu ghi giúp', households: [{ maHo: 'H22', xa: 'Tân Thành' }, { maHo: 'H23', xa: 'Đất Mũi' }] }],
    ...['lai', 'gom', 'vua', 'cb', 'goi', 'xe', 'bay', 'xk', 'ck', 'nk', 'ban'].map((r) => [r, { kind: 'worker', name: `Người thử khâu ${r}`, role: r }]),
  ]) {
    const r = is(await admin.post('/api/users', body), 200);
    const c = new Client();
    await c.get(new URL(r.user.link).pathname);
    assert.ok(c.cookie, `không vào được bằng đường dẫn của ${k}`);
    U[k] = c;
  }
});
after(() => {
  server?.close();
  fs.rmSync(dir, { recursive: true, force: true });
  if (process.env.BAO_CAO) {
    const groups = [...new Set(REPORT.map((r) => r.group))];
    const okN = REPORT.filter((r) => r.ok).length;
    const cell = (s) => String(s || '').replace(/\|/g, '/').replace(/\s+/g, ' ');
    const md = [
      '# Bảng tình huống thử ở từng khâu',
      '',
      `Bảng này do bộ kiểm thử tự ghi ra khi chạy (tệp test/tinh-huong.test.js). Lần chạy gần nhất: ${ymd(0).split('-').reverse().join('/')}.`,
      `Tổng số tình huống: ${REPORT.length}. Đạt: ${okN}. Không đạt: ${REPORT.length - okN}.`,
      'Toàn bộ tên người, mã hộ, khách hàng trong các tình huống là dữ liệu giả định.',
      '',
      '## Tóm tắt theo nhóm',
      '',
      '| Nhóm tình huống | Số tình huống | Đạt | Không đạt |',
      '|---|---|---|---|',
      ...groups.map((g) => { const rs = REPORT.filter((r) => r.group === g); return `| ${cell(g)} | ${rs.length} | ${rs.filter((r) => r.ok).length} | ${rs.filter((r) => !r.ok).length} |`; }),
      '',
      ...groups.flatMap((g) => [
        `## ${g}`,
        '',
        '| STT | Tình huống | App phải phản hồi | Kết quả |',
        '|---|---|---|---|',
        ...REPORT.filter((r) => r.group === g).map((r) => `| ${r.n} | ${cell(r.name)} | ${cell(r.expect)} | ${r.ok ? 'Đạt' : 'KHÔNG ĐẠT'}${r.note ? ': ' + cell(r.note) : ''} |`),
        '',
      ]),
    ].join('\n');
    fs.writeFileSync(process.env.BAO_CAO, md);
  }
});

// ---------- giá trị điền thử cho từng ô ----------
const COUNT = ['thung', 'soHo', 'conChet', 'soKien', 'soLuong', 'soCon'];
const KGK = ['kg', 'kgVao', 'kgLoi', 'kgBi', 'kgKeKhai', 'luong'];
const PAST = ['ngayTha', 'ngayDung', 'ngayCap', 'ngayXuat', 'ngayVao', 'ngayKN'];
let LO_GIONG = ''; // lô cua giống giả định để thử ô quét mã lô giống
function fullData(e, ref = 100) {
  const d = {};
  const hasIn = e.f.some((f) => f.k === 'kgVao'), hasLoi = e.f.some((f) => f.k === 'kgLoi');
  for (const f of e.f) {
    if (f.money) continue;
    if (f.type === 'n') {
      d[f.k] = f.k === 'kg' ? String(e.part ? 2 : hasIn ? ref - 2 : hasLoi ? ref - 1 : ref)
        : f.k === 'kgVao' ? String(ref) : f.k === 'kgLoi' ? '1' : f.k === 'kgBi' ? String(ref + 3) : f.k === 'kgKeKhai' ? String(hasLoi ? ref - 1 : ref)
          : f.k === 'luong' ? '2,5' : f.k === 'nhietDo' ? '4,5' : COUNT.includes(f.k) ? '3' : '7';
    } else if (f.k === 'maLoGiong') d[f.k] = LO_GIONG;
    else if (f.type === 'd') d[f.k] = PAST.includes(f.k) ? ymd(-1) : f.k === 'ngayNgung' ? ymd(0) : ymd(300);
    else if (f.type === 's') d[f.k] = f.opts[0];
    else d[f.k] = f.k === 'maHo' || f.k === 'tuHo' ? 'H11' : `Thử ${f.label.replace(/[()",]/g, '').slice(0, 24)}`;
  }
  if (e.money) Object.assign(d, e.money.fx ? { loaiTien: 'USD', tiGia: '25400', gia: '18,5', traNgay: 'du' } : { gia: '185000', traNgay: 'du' });
  return d;
}
const send = (s, e, code, data, x = {}) => (e.diary ? admin.post('/api/events', { role: s.id, type: e.name, maHo: 'H11', data, ...x }) : ev(admin, s.id, e.name, code, data, x));
const saved = (r) => r.events[0].data;

// =====================================================================
test('A. Từng khâu, từng việc: nhập đủ mọi ô thì lưu đủ', async (t) => {
  LO_GIONG = is(await mkLot(admin, 'giong', 'Xuất giống', { maTrai: 'TG-THU', maLua: 'LUA-THU', ngayXuat: ymd(-3), soCon: '90000' }), 200).lot.code;
  for (const s of STAGES) for (const e of s.evs.filter((x) => !x.giong)) {
    await C(t, 'A. Nhập đủ mọi ô ở từng việc', `${s.name} · ${e.name}: điền tất cả ${e.f.length} ô`, 'Lưu được, mọi ô đã điền đều có trong lần ghi', async () => {
      const lot = e.diary ? null : await newLot(100);
      const d = fullData(e);
      const r = is(await send(s, e, lot?.code, d), 200);
      for (const f of e.f) if (!f.money) assert.ok(saved(r)[f.k] != null && saved(r)[f.k] !== '', `thiếu ô ${f.k} sau khi lưu`);
      if (e.money) assert.ok(Number(saved(r).tien) > 0, 'chưa tính thành tiền');
      return `${Object.keys(saved(r)).length} ô đã lưu`;
    });
  }
  for (const s of STAGES.filter((x) => x.canCreate)) {
    const e = s.evs.find((x) => x.creates);
    if (!e) continue;
    await C(t, 'A. Nhập đủ mọi ô ở từng việc', `${s.name} · ${e.name}: tạo lô mới, điền tất cả ô`, 'Tạo được lô, khối lượng lô bằng ô khối lượng', async () => {
      const d = fullData(e);
      const r = is(await mkLot(admin, s.id, e.name, d), 200);
      if (e.giong) { assert.equal(r.lot.soCon, Number(d.soCon)); assert.equal(r.lot.kg, null); } else near(r.lot.kg, Number(d.kg));
      for (const f of e.f) if (!f.money) assert.ok(r.event.data[f.k] != null, `thiếu ô ${f.k}`);
      return e.giong ? `lô ${r.lot.soCon} con giống` : `lô ${r.lot.kg} kg`;
    });
  }
});

test('B. Nhập thiếu, nhập sai từng ô: báo ngay, không lưu', async (t) => {
  const baseLot = await newLot(100);
  const count = async () => (await evsOf(baseLot.id)).length;
  const n0 = await count();
  for (const s of STAGES) for (const e of s.evs) {
    const tag = `${s.name} · ${e.name}`;
    for (const f of e.f.filter((x) => x.req)) {
      await C(t, 'B1. Bỏ trống ô bắt buộc', `${tag}: bỏ trống ô "${f.label}"`, 'Không lưu, báo đúng tên ô còn thiếu', async () => {
        const d = fullData(e); delete d[f.k];
        is(await send(s, e, baseLot.code, d), 400, new RegExp(reEsc(f.label)));
      });
    }
    for (const f of e.f.filter((x) => x.type === 'n' && !x.money)) {
      await C(t, 'B2. Ô số gõ chữ', `${tag}: ô "${f.label}" gõ chữ "mười hai"`, 'Không lưu, báo ô phải là số', async () => {
        is(await send(s, e, baseLot.code, { ...fullData(e), [f.k]: 'mười hai' }), 400, /phải là số/);
      });
      if (f.k === 'nhietDo') {
        await C(t, 'B3. Ô số âm, số quá lớn', `${tag}: nhiệt độ âm 2 độ (kho lạnh)`, 'Lưu được, vì nhiệt độ âm là có thật', async () => {
          const lot = await newLot(100);
          const r = is(await send(s, e, lot.code, { ...fullData(e), nhietDo: '-2' }), 200);
          assert.equal(saved(r).nhietDo, '-2');
        });
        await C(t, 'B3. Ô số âm, số quá lớn', `${tag}: nhiệt độ âm 70 độ`, 'Không lưu, báo ngoài khoảng', async () => {
          is(await send(s, e, baseLot.code, { ...fullData(e), nhietDo: '-70' }), 400, /âm 60 đến 60/);
        });
      } else {
        await C(t, 'B3. Ô số âm, số quá lớn', `${tag}: ô "${f.label}" gõ số âm`, 'Không lưu, báo số không được âm', async () => {
          is(await send(s, e, baseLot.code, { ...fullData(e), [f.k]: '-1' }), 400, /không được âm/);
        });
      }
      if (KGK.includes(f.k)) {
        await C(t, 'B3. Ô số âm, số quá lớn', `${tag}: ô "${f.label}" gõ 100.001 kg`, 'Không lưu, báo số quá lớn, xem lại', async () => {
          is(await send(s, e, baseLot.code, { ...fullData(e), [f.k]: '100001' }), 400, /quá lớn/);
        });
      }
      if (COUNT.includes(f.k)) {
        await C(t, 'B4. Ô đếm phải là số nguyên', `${tag}: ô "${f.label}" gõ 2,5`, 'Không lưu, báo phải là số nguyên', async () => {
          is(await send(s, e, baseLot.code, { ...fullData(e), [f.k]: '2,5' }), 400, /số nguyên/);
        });
      }
    }
    for (const f of e.f.filter((x) => x.type === 's' && x.k !== 'loai' && !x.money)) {
      await C(t, 'B5. Ô chọn, ô ngày sai', `${tag}: ô "${f.label}" gửi giá trị ngoài danh sách`, 'Không lưu, báo chỉ được chọn trong danh sách', async () => {
        is(await send(s, e, baseLot.code, { ...fullData(e), [f.k]: 'Giá trị lạ' }), 400, /chỉ chọn một trong/);
      });
    }
    for (const f of e.f.filter((x) => x.type === 'd')) {
      await C(t, 'B5. Ô chọn, ô ngày sai', `${tag}: ô "${f.label}" gõ "hôm qua"`, 'Không lưu, báo phải là ngày', async () => {
        is(await send(s, e, baseLot.code, { ...fullData(e), [f.k]: 'hôm qua' }), 400, /phải là ngày/);
      });
      if (PAST.includes(f.k)) {
        await C(t, 'B5. Ô chọn, ô ngày sai', `${tag}: ô "${f.label}" là ngày mai`, 'Không lưu, báo ngày chưa tới', async () => {
          is(await send(s, e, baseLot.code, { ...fullData(e), [f.k]: ymd(1) }), 400, /chưa tới/);
        });
      }
    }
  }
  await C(t, 'B5. Ô chọn, ô ngày sai', 'Dùng thuốc: ngày ngưng trước ngày dùng', 'Không lưu, báo ngày ngưng phải sau ngày dùng', async () => {
    is(await admin.post('/api/events', { role: 'ho', type: 'Dùng thuốc, chế phẩm', maHo: 'H11', data: { tenSP: 'Chế phẩm thử', ngayDung: ymd(-1), ngayNgung: ymd(-5) } }), 400, /Ngày ngưng/);
  });
  await C(t, 'B1. Bỏ trống ô bắt buộc', 'Sau tất cả các lần nhập sai ở trên: lô dùng để thử không có thêm lần ghi nào', 'Số lần ghi của lô giữ nguyên', async () => {
    assert.equal(await count(), n0);
  });
});

test('C. Hàng ít, hàng nhiều', async (t) => {
  const G = 'C. Hàng ít, hàng nhiều';
  await C(t, G, 'Tạo lô 0,3 kg (vài con cua)', 'Tạo được', async () => { near((await newLot('0,3')).kg, 0.3); });
  await C(t, G, 'Tạo lô 0,001 kg', 'Tạo được (lớn hơn 0)', async () => { is(await mkLot(admin, 'vua', 'Nhập vựa', { nhanTu: 'Lái Thử', kg: '0,001' }), 200); });
  await C(t, G, 'Tạo lô 0 kg', 'Không tạo, báo phải lớn hơn 0', async () => { is(await mkLot(admin, 'vua', 'Nhập vựa', { nhanTu: 'Lái Thử', kg: '0' }), 400, /lớn hơn 0/); });
  await C(t, G, 'Tạo lô bỏ trống khối lượng', 'Không tạo, báo thiếu ô khối lượng', async () => { is(await mkLot(admin, 'vua', 'Nhập vựa', { nhanTu: 'Lái Thử' }), 400, /Khối lượng/); });
  await C(t, G, 'Tạo lô số âm', 'Không tạo', async () => { is(await mkLot(admin, 'vua', 'Nhập vựa', { nhanTu: 'Lái Thử', kg: '-5' }), 400, /không được âm/); });
  await C(t, G, 'Lô 0,3 kg, cân lại 0,25 kg (hụt 0,05 kg)', 'Lưu luôn, coi là sai số cân (dưới 0,1 kg)', async () => { const l = await newLot('0,3'); is(await reweigh(l.code, '0,25'), 200); near(await cur(l.code), 0.25); });
  await C(t, G, 'Lô 0,3 kg, cân lại 0,15 kg (hụt một nửa)', 'Dừng lại hỏi lý do hao hụt', async () => { const l = await newLot('0,3'); ask(await reweigh(l.code, '0,15'), 'giam'); near(await cur(l.code), 0.3); });
  await C(t, G, 'Lô 1 kg, ghi 1,08 kg', 'Lưu luôn (chênh dưới 0,1 kg)', async () => { const l = await newLot(1); is(await reweigh(l.code, '1,08'), 200); });
  await C(t, G, 'Lô 1 kg, ghi 1,2 kg', 'Dừng lại hỏi: hàng không tự nặng thêm', async () => { const l = await newLot(1); const d = ask(await reweigh(l.code, '1,2'), 'tang'); assert.match(d.error, /không tự nặng thêm/); });
  await C(t, G, 'Tạo lô 5.000 kg', 'Tạo được', async () => { near((await newLot(5000)).kg, 5000); });
  await C(t, G, 'Tạo lô 100.000 kg (mức tối đa một lần ghi)', 'Tạo được', async () => { near((await newLot(100000)).kg, 100000); });
  await C(t, G, 'Tạo lô 100.001 kg', 'Không tạo, báo số quá lớn', async () => { is(await mkLot(admin, 'vua', 'Nhập vựa', { nhanTu: 'Lái Thử', kg: '100001' }), 400, /quá lớn/); });
  await C(t, G, 'Gõ kg kiểu Việt "1.234,5"', 'Hiểu là 1234,5 kg', async () => { near((await newLot('1.234,5')).kg, 1234.5); });
  await C(t, G, 'Gõ kg kiểu máy tính "1234.5"', 'Hiểu là 1234,5 kg', async () => { near((await newLot('1234.5')).kg, 1234.5); });
  await C(t, G, 'Lô 5.000 kg, cân lại hụt 100 kg (2%)', 'Lưu luôn (dưới mức hỏi 3%)', async () => { const l = await newLot(5000); is(await reweigh(l.code, 4900), 200); });
  await C(t, G, 'Lô 5.000 kg, cân lại hụt 200 kg (4%)', 'Dừng lại hỏi lý do', async () => { const l = await newLot(5000); const d = ask(await reweigh(l.code, 4800), 'giam'); near(d.diff, -200); });
  await C(t, G, 'Lô 5.000 kg, cân lại tăng 90 kg (1,8%)', 'Lưu luôn (trong sai số cân 2%)', async () => { const l = await newLot(5000); is(await reweigh(l.code, 5090), 200); });
  await C(t, G, 'Lô 5.000 kg, cân lại tăng 150 kg (3%)', 'Dừng lại hỏi', async () => { const l = await newLot(5000); ask(await reweigh(l.code, 5150), 'tang'); });
  await C(t, G, 'Lô 2.000 kg chia 200 thùng', 'Tạo 200 thùng, mỗi thùng 10 kg, cộng lại đúng 2.000 kg', async () => {
    const l = await newLot(2000); const r = is(await boxes(l.id, { n: 200 }), 200);
    assert.equal(r.boxes.length, 200);
    const d = await detail(l.id);
    near(d.children.reduce((a, c) => a + c.kg, 0), 2000);
  });
  await C(t, G, 'Chia 501 thùng một lần', 'Không tạo, báo từ 1 đến 500', async () => { const l = await newLot(2000); is(await boxes(l.id, { n: 501 }), 400, /1 đến 500/); });
  await C(t, G, 'Xe lấy hàng 200 thùng một lần ghi', 'Lưu 200 lần ghi, mỗi thùng một lần, cùng một chuyến', async () => {
    const l = await newLot(2000); const b = is(await boxes(l.id, { n: 200 }), 200).boxes.map((x) => x.code);
    const r = is(await ev(admin, 'xe', 'Lấy hàng', b, { bienSo: '69C-000.00', diemDi: 'Vựa thử', diemDen: 'Xưởng thử' }), 200);
    assert.equal(r.events.length, 200);
  });
  await C(t, G, 'Ghi một lần 501 mã', 'Không lưu, báo tối đa 500 thùng', async () => {
    is(await ev(admin, 'xe', 'Lấy hàng', Array.from({ length: 501 }, (_, i) => `MA-GIA-${i}`), {}), 400, /Tối đa 500/);
  });
});

test('D. Hàng lỗi, hàng loại ra', async (t) => {
  const G = 'D. Hàng lỗi, hàng loại ra';
  const nhan = (code, data, x) => ev(admin, 'xk', 'Nhận hàng, kiểm hàng', code, { nhanTu: 'Vựa Thử', ...data }, x);
  await C(t, G, 'Lô 100 kg, xưởng nhận 95 kg đạt và loại ra 5 kg', 'Lưu luôn: 95 + 5 = 100, không mất kg nào', async () => {
    const l = await newLot(100); const r = is(await nhan(l.code, { kg: '95', kgLoi: '5', xuLyLoi: 'Trả lại bên giao', tinhTrang: 'Có con chết', conChet: '8' }), 200);
    assert.equal(saved(r).kgLoi, '5'); assert.equal(saved(r).xuLyLoi, 'Trả lại bên giao');
    const c = await chain(l.id); near(c.loaiRa, 5); near(c.chuaRo, 0); near(c.kgNow, 95);
  });
  await C(t, G, 'Lô 100 kg, ghi nhận 95 kg mà không ghi kg loại ra', 'Dừng lại hỏi lý do hụt 5 kg', async () => { const l = await newLot(100); const d = ask(await nhan(l.code, { kg: '95' }), 'giam'); assert.match(d.error, /thiếu 5 kg/); });
  await C(t, G, 'Lô 100 kg, nhận 95 kg, loại ra 3 kg (còn hụt 2 kg)', 'Lưu luôn: phần hụt 2% dưới mức hỏi', async () => { const l = await newLot(100); is(await nhan(l.code, { kg: '95', kgLoi: '3' }), 200); });
  await C(t, G, 'Lô 100 kg, nhận 90 kg, loại ra 5 kg (còn hụt 5 kg)', 'Dừng lại hỏi lý do', async () => { const l = await newLot(100); ask(await nhan(l.code, { kg: '90', kgLoi: '5' }), 'giam'); });
  await C(t, G, 'Người ghi bấm "Vẫn lưu" mà không ghi lý do', 'Không lưu, bắt ghi lý do', async () => { const l = await newLot(100); is(await nhan(l.code, { kg: '90', kgLoi: '5' }, { okLech: true }), 400, /lý do/); });
  await C(t, G, 'Người ghi chọn lý do "Cua chết" rồi lưu', 'Lưu được; lần ghi giữ số kg trước đó và lý do', async () => {
    const l = await newLot(100); const r = is(await nhan(l.code, { kg: '90', kgLoi: '5' }, { okLech: true, lyDoLech: 'Cua chết' }), 200);
    assert.equal(saved(r).kgTruoc, '100'); assert.equal(saved(r).lyDoLech, 'Cua chết');
    const c = await chain(l.id); near(c.hao, 10); near(c.chuaRo, 0);
  });
  await C(t, G, 'Kg loại ra 120 kg trong khi lô chỉ có 100 kg', 'Không lưu, báo kg loại ra nhiều hơn lô', async () => { const l = await newLot(100); is(await nhan(l.code, { kg: '0', kgLoi: '120' }), 400, /nhiều hơn khối lượng/); });
  await C(t, G, 'Loại ra toàn bộ: nhận 0 kg, loại 100 kg', 'Lưu được, lô còn 0 kg', async () => { const l = await newLot(100); is(await nhan(l.code, { kg: '0', kgLoi: '100', xuLyLoi: 'Hủy bỏ' }), 200); near(await cur(l.code), 0); });
  await C(t, G, 'Lô đã loại hết (0 kg) mà khâu sau ghi 5 kg', 'Dừng lại hỏi: lô đang ghi 0 kg', async () => {
    const l = await newLot(100); is(await nhan(l.code, { kg: '0', kgLoi: '100' }), 200);
    ask(await reweigh(l.code, 5), 'tang');
  });
  await C(t, G, 'Điểm gom nhận từ lái: 48 kg đạt, 2 kg loại (lô lái 50 kg)', 'Lưu luôn, có kg loại ra và cách xử lý', async () => {
    const a = await buy('H31', 50);
    const r = is(await ev(admin, 'gom', 'Nhận gom', a.code, { nhanTu: 'Lái Thử', kg: '48', kgLoi: '2', xuLyLoi: 'Bán loại hai', tinhTrang: 'Có con yếu' }), 200);
    assert.equal(saved(r).xuLyLoi, 'Bán loại hai');
  });
  await C(t, G, 'Nhà nhập khẩu nhận 3 thùng 30 kg: đạt 28,5 kg, loại 1,5 kg', 'Lưu luôn, sổ kiểm soát ghi 1,5 kg loại ra', async () => {
    const l = await newLot(30); const b = is(await boxes(l.id, { n: 3 }), 200).boxes.map((x) => x.code);
    is(await ev(admin, 'nk', 'Nhận hàng', b, { nhanTu: 'Công ty Thử', kg: '28,5', kgLoi: '1,5', tinhTrang: 'Có con chết' }), 200);
    const c = await chain(l.id); near(c.loaiRa, 1.5); near(c.kgNow, 28.5); near(c.chuaRo, 0);
  });
  await C(t, G, 'Cửa hàng nhập kho thùng 10 kg: 9,6 kg đạt, 0,4 kg loại', 'Lưu luôn', async () => {
    const l = await newLot(10); const b = is(await boxes(l.id, { n: 1 }), 200).boxes[0].code;
    is(await ev(admin, 'ban', 'Nhập kho', b, { nhanTu: 'Công ty Thử', kg: '9,6', kgLoi: '0,4' }), 200);
  });
  await C(t, G, 'Phân loại ở vựa: 100 kg còn 97 kg, loại 3 kg cua yếu', 'Lưu luôn, lô còn 97 kg', async () => { const l = await newLot(100); is(await reweigh(l.code, 97, { kgLoi: '3', phanLoai: 'Cỡ 3 con/kg' }), 200); near(await cur(l.code), 97); });
  await C(t, G, 'Lô có kg loại ra: trang công khai không hiện lý do chênh, không hiện kg trước đó', 'Trang người mua chỉ thấy số kg, không thấy ghi chú nội bộ', async () => {
    const l = await newLot(100); is(await reweigh(l.code, 90, {}, { okLech: true, lyDoLech: 'Lý do nội bộ không công khai' }), 200);
    const html = (await new Client().get(`/xem/${l.code}`)).data;
    assert.ok(!html.includes('Lý do nội bộ không công khai')); assert.ok(!/kgTruoc|lyDoLech/.test(html));
  });
});

test('E. Hao hụt và tăng khối lượng giữa các khâu', async (t) => {
  const G = 'E. Hao hụt, tăng khối lượng';
  await C(t, G, 'Hụt 2,9% (100 → 97,1 kg)', 'Lưu luôn', async () => { const l = await newLot(100); is(await reweigh(l.code, '97,1'), 200); });
  await C(t, G, 'Hụt 3,1% (100 → 96,9 kg)', 'Dừng lại hỏi lý do, chưa lưu', async () => { const l = await newLot(100); ask(await reweigh(l.code, '96,9'), 'giam'); near(await cur(l.code), 100); });
  await C(t, G, 'Câu hỏi kèm đủ số liệu để người ghi xem lại', 'Trả về số kg đang ghi, số vừa nhập, phần chênh', async () => { const l = await newLot(100); const d = ask(await reweigh(l.code, 90), 'giam'); near(d.ref, 100); near(d.kg, 90); near(d.diff, -10); });
  await C(t, G, 'Xác nhận hao hụt 10 kg với lý do "Hao nước, cân lại nhẹ hơn"', 'Lưu; sổ kiểm soát: hao 10 kg, chưa rõ 0 kg', async () => {
    const l = await newLot(100); is(await reweigh(l.code, 90, {}, { okLech: true, lyDoLech: 'Hao nước, cân lại nhẹ hơn' }), 200);
    const c = await chain(l.id); near(c.hao, 10); near(c.chuaRo, 0); assert.equal(c.points[0].lyDo, 'Hao nước, cân lại nhẹ hơn');
  });
  await C(t, G, 'Lý do chỉ gõ một ký tự', 'Không lưu, bắt ghi lý do rõ', async () => { const l = await newLot(100); is(await reweigh(l.code, 90, {}, { okLech: true, lyDoLech: 'x' }), 400, /lý do/); });
  await C(t, G, 'Lần ghi gửi lên sau lúc mất sóng, hụt 10 kg, app tự ghi "chưa giải thích"', 'Vẫn lưu (không mất lần ghi) nhưng sổ kiểm soát tính 10 kg là chưa rõ lý do', async () => {
    const l = await newLot(100); is(await reweigh(l.code, 90, {}, { okLech: true, lyDoLech: 'Ghi lúc mất sóng, chưa giải thích lý do' }), 200);
    const c = await chain(l.id); near(c.chuaRo, 10); assert.ok(c.flags.some((f) => f.k === 'hao'));
  });
  await C(t, G, 'Hụt dần qua 3 khâu, mỗi lần 2% (100 → 98 → 96,1 → 94,2)', 'Từng lần lưu luôn; sổ kiểm soát cộng dồn 5,8 kg chưa rõ và báo cần xem', async () => {
    const l = await newLot(100);
    is(await ev(admin, 'vua', 'Giao cho công ty', l.code, { giaoCho: 'Công ty Thử', kg: '98' }), 200);
    is(await ev(admin, 'xk', 'Nhận hàng, kiểm hàng', l.code, { nhanTu: 'Vựa Thử', kg: '96,1' }), 200);
    is(await ev(admin, 'xk', 'Lập chứng từ', l.code, { kg: '94,2' }), 200);
    const c = await chain(l.id); near(c.hao, 5.8); near(c.chuaRo, 5.8); assert.ok(c.flags.some((f) => f.k === 'hao' && f.hot));
    assert.equal(c.points.length, 3);
  });
  await C(t, G, 'Tăng 5 kg (100 → 105)', 'Dừng lại hỏi, chưa lưu', async () => { const l = await newLot(100); ask(await reweigh(l.code, 105), 'tang'); near(await cur(l.code), 100); });
  await C(t, G, 'Xác nhận tăng 5 kg với lý do "Cân lần trước sai"', 'Lưu; sổ kiểm soát vẫn đánh dấu chuỗi hàng có khối lượng tăng', async () => {
    const l = await newLot(100); is(await reweigh(l.code, 105, {}, { okLech: true, lyDoLech: 'Cân lần trước sai' }), 200);
    const c = await chain(l.id); assert.ok(c.flags.some((f) => f.k === 'tang')); near(c.kgNow, 105);
  });
  await C(t, G, 'Quét 1 thùng 10 kg rồi gõ 100 kg (số của cả chuyến)', 'Dừng lại, nhắc quét thêm các thùng cùng chuyến', async () => {
    const l = await newLot(100); const b = is(await boxes(l.id, { n: 10 }), 200).boxes[0].code;
    const d = ask(await ev(admin, 'xk', 'Nhận hàng, kiểm hàng', b, { nhanTu: 'Vựa Thử', kg: '100' }), 'tang');
    assert.match(d.error, /quét thêm các thùng cùng chuyến/);
  });
  await C(t, G, 'Kg kê khai trên tờ khai khác kg nhập (kê 60, nhập 50)', 'Lưu, trang lô báo "Kg kê khai khác kg nhập"', async () => {
    const l = await newLot(50, { toKhai: 'TK-THU-01', kgKeKhai: '60' });
    assert.ok((await detail(l.id)).warnings.some((w) => /kê khai/i.test(w.b)));
  });
  await C(t, G, 'Tờ khai ghi 50 kg; nhập 49 kg đạt và loại ra 1 kg', 'Không báo lệch: tờ khai khớp với kg đạt cộng kg loại ra', async () => {
    const l = await newLot(49, { toKhai: 'TK-THU-02', kgKeKhai: '50', kgLoi: '1', xuLyLoi: 'Trả lại bên giao' });
    assert.ok(!(await detail(l.id)).warnings.some((w) => /kê khai/.test(w.b)));
  });
  await C(t, G, 'Tờ khai ghi 60 kg; nhập 49 kg đạt và loại ra 1 kg', 'Vẫn báo "Kg kê khai khác kg nhập", có nêu số kg loại ra', async () => {
    const l = await newLot(49, { toKhai: 'TK-THU-03', kgKeKhai: '60', kgLoi: '1', xuLyLoi: 'Trả lại bên giao' });
    const w = (await detail(l.id)).warnings.find((x) => /kê khai/.test(x.b));
    assert.ok(w, 'thiếu cảnh báo kg kê khai'); assert.match(w.t, /loại ra 1 kg/);
  });
  await C(t, G, 'Giấy kiểm dịch ghi 100 kg cho lô đang 92 kg', 'Dừng lại hỏi vì số trên giấy nhiều hơn hàng thật', async () => {
    const l = await newLot(92); ask(await ev(admin, 'xk', 'Gắn giấy kiểm dịch', l.code, { soGiay: 'KD-THU-01', kg: '100' }), 'tang');
  });
  await C(t, G, 'Hủy lần cân lại sai: khối lượng lô quay về số trước', 'Lô trở lại 100 kg', async () => {
    const l = await newLot(100); const r = is(await reweigh(l.code, 98), 200); near(await cur(l.code), 98);
    is(await voidEv(r.events[0].id), 200); near(await cur(l.code), 100);
  });
  await C(t, G, 'Hai lần cân ghi cùng một giờ: lần lưu sau cùng là khối lượng hiện tại', 'Lấy đúng lần lưu sau', async () => {
    const l = await newLot(100); const at = new Date(Date.now() - 60e3).toISOString();
    is(await reweigh(l.code, 99, {}, { at }), 200); is(await reweigh(l.code, 98, {}, { at }), 200);
    near(await cur(l.code), 98);
  });
});

test('F. Ghi nhiều thùng một lần', async (t) => {
  const G = 'F. Ghi nhiều thùng một lần';
  const three = async () => { const l = await newLot(30); return { l, b: is(await boxes(l.id, { n: 3 }), 200).boxes.map((x) => x.code) }; };
  await C(t, G, '3 thùng 10 kg, xưởng nhận tổng 30 kg', 'Lưu 3 lần ghi cùng chuyến', async () => { const { b } = await three(); const r = is(await ev(admin, 'xk', 'Nhận hàng, kiểm hàng', b, { nhanTu: 'Vựa Thử', kg: '30' }), 200); assert.equal(r.events.length, 3); assert.ok(r.events.every((e) => e.via === 'nhieu-thung')); });
  await C(t, G, '3 thùng, nhận tổng 29,5 kg (hụt 1,7%)', 'Lưu luôn; mỗi thùng được chia phần 9,83 kg', async () => { const { b } = await three(); is(await ev(admin, 'xk', 'Nhận hàng, kiểm hàng', b, { nhanTu: 'Vựa Thử', kg: '29,5' }), 200); near(await cur(b[0]), 9.833); });
  await C(t, G, '3 thùng, nhận tổng 27 kg (hụt 10%)', 'Dừng lại hỏi lý do', async () => { const { b } = await three(); const d = ask(await ev(admin, 'xk', 'Nhận hàng, kiểm hàng', b, { nhanTu: 'Vựa Thử', kg: '27' }), 'giam'); assert.match(d.error, /3 thùng/); });
  await C(t, G, '3 thùng, nhận tổng 40 kg', 'Dừng lại hỏi vì nhiều hơn tổng 3 thùng', async () => { const { b } = await three(); ask(await ev(admin, 'xk', 'Nhận hàng, kiểm hàng', b, { nhanTu: 'Vựa Thử', kg: '40' }), 'tang'); });
  await C(t, G, 'Quét trùng một thùng hai lần trong cùng chuyến', 'Chỉ ghi một lần cho thùng đó', async () => { const { b } = await three(); const r = is(await ev(admin, 'xe', 'Lấy hàng', [b[0], b[0], b[1]], { bienSo: '69C-000.01' }), 200); assert.equal(r.events.length, 2); });
  await C(t, G, 'Trong chuyến có một mã không có trong hệ thống', 'Không lưu cả chuyến, báo mã không thấy', async () => { const { b } = await three(); is(await ev(admin, 'xe', 'Lấy hàng', [...b, 'TXC-000000-KHONG'], {}), 404, /Không thấy/); });
  await C(t, G, 'Trong chuyến có một thùng thuộc lô đã hủy', 'Không lưu, báo có lô đã hủy', async () => {
    const { b } = await three(); const x = await newLot(5);
    is(await voidEv((await evsOf(x.id))[0].id), 200);
    is(await ev(admin, 'xe', 'Lấy hàng', [...b, x.code], {}), 400, /đã hủy/);
  });
  await C(t, G, 'Xe chỉ ghi biển số, không có ô kg', 'Lưu; khối lượng thùng không đổi', async () => { const { b } = await three(); is(await ev(admin, 'xe', 'Lấy hàng', b, { bienSo: '69C-000.02' }), 200); near(await cur(b[1]), 10); });
  await C(t, G, 'Gửi sân bay 3 kiện nhưng ghi 2,5 kiện', 'Không lưu, số kiện phải là số nguyên', async () => { const { b } = await three(); is(await ev(admin, 'bay', 'Gửi hàng tại sân bay', b, { soKien: '2,5' }), 400, /số nguyên/); });
  await C(t, G, 'Tiền của chuyến nhiều thùng chỉ tính một lần', 'Sổ tiền có một dòng cho cả chuyến', async () => {
    const { b } = await three(); const r = is(await ev(admin, 'xk', 'Giao khách trong nước', b, { giaoCho: 'Khách Thử Một Dòng', kg: '30', thung: '3', gia: '200000', traNgay: 'no' }), 200);
    const rows = (await admin.get('/api/money?status=no&q=' + encodeURIComponent('Khách Thử Một Dòng'))).data.rows;
    assert.equal(rows.length, 1); near(rows[0].tien, 6000000); assert.equal(r.events.length, 3);
  });
});

test('G. Sơ chế, chế biến', async (t) => {
  const G = 'G. Sơ chế, chế biến';
  const cb = (code, data, x) => ev(admin, 'cb', 'Sơ chế', code, { coSo: 'Xưởng Thử', ...data }, x);
  await C(t, G, 'Lô 100 kg: vào 100, ra 92', 'Lưu luôn (hao khi sơ chế là bình thường)', async () => { const l = await newLot(100); is(await cb(l.code, { kgVao: '100', kg: '92' }), 200); near(await cur(l.code), 92); });
  await C(t, G, 'Kg ra 105 nhiều hơn kg vào 100', 'Dừng lại hỏi', async () => { const l = await newLot(100); ask(await cb(l.code, { kgVao: '100', kg: '105' }), 'tang'); });
  await C(t, G, 'Kg vào 120 trong khi lô chỉ có 100 kg', 'Dừng lại hỏi', async () => { const l = await newLot(100); ask(await cb(l.code, { kgVao: '120', kg: '110' }), 'tang'); });
  await C(t, G, 'Kg vào 80 trong khi lô có 100 kg (20 kg chưa đưa vào)', 'Dừng lại hỏi phần 20 kg', async () => { const l = await newLot(100); ask(await cb(l.code, { kgVao: '80', kg: '75' }), 'giam'); });
  await C(t, G, 'Chỉ ghi kg ra 60, không ghi kg vào', 'Lưu (không coi là hao hụt bất thường khi chế biến)', async () => { const l = await newLot(100); is(await cb(l.code, { kg: '60' }), 200); });
  await C(t, G, 'Chỉ ghi kg ra 130 cho lô 100 kg', 'Dừng lại hỏi', async () => { const l = await newLot(100); ask(await cb(l.code, { kg: '130' }), 'tang'); });
  await C(t, G, 'Chế biến có hạn sử dụng ngày tương lai', 'Lưu được', async () => { const l = await newLot(100); is(await ev(admin, 'cb', 'Chế biến', l.code, { kgVao: '100', kg: '70', hanDung: ymd(180), cachLam: 'Hấp, cấp đông' }), 200); });
  await C(t, G, 'Bảo quản kho lạnh âm 18 độ', 'Lưu được', async () => { const l = await newLot(100); const r = is(await ev(admin, 'cb', 'Bảo quản', l.code, { nhietDo: '-18', kho: 'Kho lạnh Thử' }), 200); assert.equal(saved(r).nhietDo, '-18'); });
  await C(t, G, 'Sơ chế vào 100 kg, ra 92 kg: xem sổ kiểm soát của công ty', 'Ghi riêng 8 kg là hao khi sơ chế, chế biến; không tính "chưa rõ lý do", không báo đỏ; phần đối chiếu của lô không nhắc', async () => {
    const l = await newLot(100); is(await cb(l.code, { kgVao: '100', kg: '92' }), 200);
    const c = await chain(l.id); near(c.hao, 8); near(c.haoCB, 8); near(c.chuaRo, 0); near(c.points[0].haoCB, 8);
    assert.ok(!c.flags.some((f) => f.k === 'hao'));
    assert.ok(!(await detail(l.id)).warnings.some((w) => /Khối lượng/.test(w.b)));
  });
  await C(t, G, 'Chỉ ghi kg ra 60 cho lô 100 kg: xem sổ kiểm soát', '40 kg là hao khi sơ chế, chế biến; không tính "chưa rõ lý do"', async () => {
    const l = await newLot(100); is(await cb(l.code, { kg: '60' }), 200);
    const c = await chain(l.id); near(c.haoCB, 40); near(c.chuaRo, 0); near(c.kgNow, 60);
  });
  await C(t, G, 'Kg vào 98 của lô 100 kg (thiếu 2 kg, chưa tới mức app hỏi), ra 90 kg', '8 kg là hao chế biến; 2 kg không đưa vào vẫn tính "chưa rõ lý do"', async () => {
    const l = await newLot(100); is(await cb(l.code, { kgVao: '98', kg: '90' }), 200);
    const c = await chain(l.id); near(c.hao, 10); near(c.haoCB, 8); near(c.chuaRo, 2);
  });
  await C(t, G, 'Kg vào 80 của lô 100 kg có ghi lý do, ra 75 kg', 'Cả 25 kg đều đã có giải thích (lý do người ghi nêu và 5 kg hao chế biến)', async () => {
    const l = await newLot(100); is(await cb(l.code, { kgVao: '80', kg: '75' }, { okLech: true, lyDoLech: 'Để lại 20 kg bán tươi' }), 200);
    const c = await chain(l.id); near(c.hao, 25); near(c.haoCB, 5); near(c.chuaRo, 0);
  });
  await C(t, G, 'Sơ chế rồi chế biến nối tiếp: 100 kg còn 92 kg, rồi còn 60 kg', 'Hiện còn 60 kg; hao chế biến cộng dồn 40 kg; không có kg nào chưa rõ lý do', async () => {
    const l = await newLot(100); is(await cb(l.code, { kgVao: '100', kg: '92' }), 200);
    is(await ev(admin, 'cb', 'Chế biến', l.code, { kgVao: '92', kg: '60', cachLam: 'Hấp, tách thịt' }), 200);
    const c = await chain(l.id); near(c.kgNow, 60); near(c.haoCB, 40); near(c.chuaRo, 0);
  });
  await C(t, G, 'Sau sơ chế còn 92 kg, xưởng cân nhận 85 kg không ghi lý do được (mất sóng)', 'Phần hụt 7 kg sau sơ chế vẫn tính "chưa rõ lý do": hao chế biến không che phần hụt ở khâu khác', async () => {
    const l = await newLot(100); is(await cb(l.code, { kgVao: '100', kg: '92' }), 200);
    is(await ev(admin, 'xk', 'Nhận hàng, kiểm hàng', l.code, { nhanTu: 'Xưởng sơ chế Thử', kg: '85' }, { okLech: true, lyDoLech: 'Ghi lúc mất sóng, chưa giải thích lý do' }), 200);
    const c = await chain(l.id); near(c.hao, 15); near(c.haoCB, 8); near(c.chuaRo, 7);
  });
});

test('H. Gộp lô', async (t) => {
  const G = 'H. Gộp lô';
  await C(t, G, 'Gộp 2 lô 10 kg và 20 kg', 'Lô gộp 30 kg; hai lô nguồn chuyển "đã gộp"', async () => {
    const a = await newLot(10), b = await newLot(20); const m = is(await merge([a.id, b.id]), 200).lot; near(m.kg, 30);
    assert.equal((await look(a.code)).lot.status, 'da-gop');
  });
  await C(t, G, 'Lô A cân lại còn 9,8 kg rồi mới gộp với lô B 20 kg', 'Lô gộp lấy số cân mới: 29,8 kg', async () => {
    const a = await newLot(10), b = await newLot(20); is(await reweigh(a.code, '9,8'), 200);
    near(is(await merge([a.id, b.id]), 200).lot.kg, 29.8);
  });
  await C(t, G, 'Gộp lại một lô đã gộp rồi', 'Không cho, vì khối lượng sẽ bị tính hai lần', async () => {
    const a = await newLot(10), b = await newLot(20), c = await newLot(5); is(await merge([a.id, b.id]), 200);
    is(await merge([a.id, c.id]), 400, /đã gộp vào lô khác/);
  });
  await C(t, G, 'Gộp chỉ một lô', 'Không cho, cần ít nhất 2 lô', async () => { const a = await newLot(10); is(await merge([a.id]), 400, /ít nhất 2/); });
  await C(t, G, 'Gộp cùng một lô chọn hai lần', 'Không cho (coi là một lô)', async () => { const a = await newLot(10); is(await merge([a.id, a.id]), 400, /ít nhất 2/); });
  await C(t, G, 'Gộp với lô đã hủy', 'Không cho', async () => {
    const a = await newLot(10), b = await newLot(20); is(await voidEv((await evsOf(b.id))[0].id), 200);
    is(await merge([a.id, b.id]), 400, /đã hủy/);
  });
  await C(t, G, 'Gộp với mã lô không tồn tại', 'Không cho', async () => { const a = await newLot(10); is(await merge([a.id, 'l-khong-co']), 400, /không tồn tại/); });
  await C(t, G, 'Gộp với lô đã chia thùng', 'Không cho, phải chọn từng thùng', async () => {
    const a = await newLot(10), b = await newLot(20); is(await boxes(b.id, { n: 2 }), 200);
    is(await merge([a.id, b.id]), 400, /tách, chia thùng/);
  });
  await C(t, G, 'Gộp 60 lô của 60 hộ khác nhau', 'Lô gộp bằng tổng; giữ liên kết về đủ 60 hộ', async () => {
    const ids = []; let sum = 0;
    for (let i = 1; i <= 60; i++) { const kg = 5 + (i % 7); sum += kg; ids.push((await buy(`HG${String(i).padStart(2, '0')}`, kg)).id); }
    const m = is(await merge(ids), 200).lot; near(m.kg, sum);
    assert.equal((await detail(m.id)).hoCount, 60);
  });
  await C(t, G, 'Người ở khâu vận chuyển bấm gộp lô', 'Không cho (khâu này không gộp lô)', async () => { const a = await newLot(10), b = await newLot(20); is(await U.xe.post('/api/lots/merge', { ids: [a.id, b.id] }), 403); });
  await C(t, G, 'Hủy lần gộp nhầm', 'Lô gộp bị hủy; hai lô nguồn trở lại "đang theo dõi"', async () => {
    const a = await newLot(10), b = await newLot(20); const m = is(await merge([a.id, b.id]), 200).lot;
    const g = (await evsOf(m.id)).find((e) => e.type === 'Gộp lô' && e.lotId === m.id);
    const r = is(await voidEv(g.id), 200); assert.equal(r.huyLo, 1);
    assert.equal((await look(m.code)).lot.status, 'huy'); assert.equal((await look(a.code)).lot.status, 'dang-theo-doi');
  });
  await C(t, G, 'Hủy lần gộp khi lô gộp đã có khâu sau ghi', 'Không cho, phải hủy các lần ghi sau trước', async () => {
    const a = await newLot(10), b = await newLot(20); const m = is(await merge([a.id, b.id]), 200).lot;
    is(await reweigh(m.code, 30), 200);
    const g = (await evsOf(m.id)).find((e) => e.type === 'Gộp lô' && e.lotId === m.id);
    is(await voidEv(g.id), 400, /lần ghi khác/);
  });
  await C(t, G, 'Sổ kiểm soát sau khi gộp 10 + 20', 'Mua vào 30, hiện còn 30, hao hụt 0', async () => {
    const a = await newLot(10), b = await newLot(20); const m = is(await merge([a.id, b.id]), 200).lot;
    const c = await chain(m.id); near(c.kgIn, 30); near(c.kgNow, 30); near(c.hao, 0);
  });
});

test('I. Tách lô', async (t) => {
  const G = 'I. Tách lô';
  await C(t, G, 'Tách 30 kg thành 10; 10; 10', '3 phần, không còn dư', async () => { const l = await newLot(30); const r = is(await split(l.id, ['10', '10', '10']), 200); assert.equal(r.children.length, 3); assert.equal(r.conLai, null); });
  await C(t, G, 'Tách 30 kg thành 10; 10 (còn dư 10 kg)', 'App tự giữ 10 kg dư thành phần thứ ba, không mất kg', async () => {
    const l = await newLot(30); const r = is(await split(l.id, ['10', '10']), 200);
    assert.equal(r.children.length, 3); near(r.conLai.kg, 10);
    const c = await chain(l.id); near(c.kgNow, 30); near(c.hao, 0);
  });
  await C(t, G, 'Tách 30 kg thành 20; 15 (cộng 35 kg)', 'Không cho, báo nhiều hơn khối lượng lô', async () => { const l = await newLot(30); is(await split(l.id, ['20', '15']), 400, /nhiều hơn khối lượng của lô/); });
  await C(t, G, 'Tách 30 kg thành 14,98; 14,98, chọn phần dư 0,04 kg là hao hụt', 'Lưu, không cần lý do (dưới mức hỏi)', async () => { const l = await newLot(30); const r = is(await split(l.id, ['14,98', '14,98'], { conLai: 'hao-hut' }), 200); assert.equal(r.children.length, 2); near(r.haoHut, 0.04); });
  await C(t, G, 'Tách 30 kg thành 12; 13, chọn phần dư 5 kg là hao hụt, không ghi lý do', 'Không lưu, bắt ghi lý do', async () => { const l = await newLot(30); const r = await split(l.id, ['12', '13'], { conLai: 'hao-hut' }); assert.ok([400, 409].includes(r.status), JSON.stringify(r.data)); assert.equal((await look(l.code)).lot.status, 'dang-theo-doi'); });
  await C(t, G, 'Tách như trên, có ghi lý do "Cua chết"', 'Lưu 2 phần, ghi hao hụt 5 kg có lý do', async () => {
    const l = await newLot(30); const r = is(await split(l.id, ['12', '13'], { conLai: 'hao-hut', okLech: true, lyDoLech: 'Cua chết' }), 200); near(r.haoHut, 5);
    const c = await chain(l.id); near(c.hao, 5); near(c.chuaRo, 0);
  });
  await C(t, G, 'Tách chỉ ghi một phần', 'Không cho, cần ít nhất 2 phần', async () => { const l = await newLot(30); is(await split(l.id, ['10']), 400, /ít nhất 2 phần/); });
  await C(t, G, 'Tách có phần ghi 0 hoặc chữ', 'Bỏ qua phần sai; còn dưới 2 phần thì báo lỗi', async () => { const l = await newLot(30); is(await split(l.id, ['10', '0', 'abc']), 400, /ít nhất 2 phần/); });
  await C(t, G, 'Tách lại lô đã tách', 'Không cho', async () => { const l = await newLot(30); is(await split(l.id, ['10', '20']), 200); is(await split(l.id, ['5', '5']), 400, /đã tách rồi/); });
  await C(t, G, 'Tách lô đã gộp vào lô khác', 'Không cho', async () => { const a = await newLot(10), b = await newLot(20); is(await merge([a.id, b.id]), 200); is(await split(a.id, ['5', '5']), 400, /đã gộp/); });
  await C(t, G, 'Tách sau khi cân lại (lô 30 kg cân lại 29 kg) thành 15; 15', 'Không cho vì 30 kg nhiều hơn 29 kg hiện có', async () => { const l = await newLot(30); is(await reweigh(l.code, 29, { kgLoi: '1' }), 200); is(await split(l.id, ['15', '15']), 400, /nhiều hơn/); });
  await C(t, G, 'Tách thành 201 phần', 'Không cho, tối đa 200 phần', async () => { const l = await newLot(1000); is(await split(l.id, Array.from({ length: 201 }, () => '1')), 400, /Tối đa 200/); });
  await C(t, G, 'Hủy lần tách nhầm', 'Các phần con bị hủy, lô trở lại để tách lại', async () => {
    const l = await newLot(30); is(await split(l.id, ['10', '20']), 200);
    const e = (await evsOf(l.id)).find((x) => x.type === 'Tách lô');
    assert.equal(is(await voidEv(e.id), 200).huyLo, 2);
    assert.equal((await look(l.code)).lot.status, 'dang-theo-doi');
    is(await split(l.id, ['15', '15']), 200);
  });
  await C(t, G, 'Mỗi phần tách vẫn truy về đúng hộ ban đầu', 'Phần con mang mã hộ của lô gốc', async () => {
    const a = await buy('H41', 30); const r = is(await split(a.id, ['10', '20']), 200);
    assert.equal((await look(r.children[0].code)).lot.maHo, 'H41');
  });
});

test('K. Đóng thùng, chia thùng', async (t) => {
  const G = 'K. Đóng thùng';
  await C(t, G, 'Lô 30 kg chia 3 thùng, để trống kg mỗi thùng', 'Mỗi thùng 10 kg; mã thùng là mã lô thêm -T001…', async () => {
    const l = await newLot(30); const r = is(await boxes(l.id, { n: 3 }), 200);
    assert.equal(r.boxes[0].code, `${l.code}-T001`); assert.equal(r.boxes[2].code, `${l.code}-T003`);
    near(await cur(r.boxes[0].code), 10);
  });
  await C(t, G, 'Lô 30 kg đóng 3 thùng × 12 kg (36 kg)', 'Dừng lại hỏi vì nhiều hơn lô 6 kg, chưa tạo thùng nào', async () => {
    const l = await newLot(30); const d = ask(await boxes(l.id, { n: 3, kgEach: '12' }), 'tang'); near(d.diff, 6);
    assert.equal((await detail(l.id)).children.length, 0);
  });
  await C(t, G, 'Xác nhận đóng 36 kg từ lô 30 kg với lý do "Cân lần trước sai"', 'Tạo thùng; sổ kiểm soát báo khối lượng lệch khi đóng thùng', async () => {
    const l = await newLot(30); is(await boxes(l.id, { n: 3, kgEach: '12', okLech: true, lyDoLech: 'Cân lần trước sai' }), 200);
    const c = await chain(l.id); near(c.kgNow, 36); assert.ok(c.points.some((p) => p.type === 'Chia thùng' && p.delta > 5.9));
  });
  await C(t, G, 'Lô 30 kg: đóng 2 thùng × 10 kg, sau đó đóng thêm 1 thùng để trống kg', 'Thùng thứ ba nhận đúng 10 kg còn lại', async () => {
    const l = await newLot(30); is(await boxes(l.id, { n: 2, kgEach: '10' }), 200);
    const r = is(await boxes(l.id, { n: 1 }), 200); assert.equal(r.boxes[0].code, `${l.code}-T003`); near(await cur(r.boxes[0].code), 10);
  });
  await C(t, G, 'Lô đã chia hết vào thùng mà bấm đóng thêm', 'Không cho, báo đã chia hết, cân lại nếu còn hàng', async () => { const l = await newLot(30); is(await boxes(l.id, { n: 3 }), 200); is(await boxes(l.id, { n: 1 }), 400, /đã chia hết/); });
  await C(t, G, 'Lô 30 kg chỉ đóng 3 thùng × 9 kg (thiếu 3 kg)', 'Tạo thùng; sổ kiểm soát chỉ ra 3 kg chưa vào thùng', async () => {
    const l = await newLot(30); is(await boxes(l.id, { n: 3, kgEach: '9' }), 200);
    const c = await chain(l.id); const p = c.points.find((x) => x.type === 'Chia thùng'); near(p.delta, -3); near(c.chuaRo, 3);
    assert.ok((await detail(l.id)).warnings.some((w) => /chưa chia hết/i.test(w.b)));
  });
  await C(t, G, 'Số thùng 0, số âm, hoặc gõ chữ', 'Không cho, báo từ 1 đến 500', async () => { const l = await newLot(30); for (const n of ['0', '-2', 'ba']) is(await boxes(l.id, { n }), 400, /1 đến 500/); });
  await C(t, G, 'Kg mỗi thùng gõ 0', 'Không cho', async () => { const l = await newLot(30); is(await boxes(l.id, { n: 3, kgEach: '0' }), 400, /lớn hơn 0/); });
  await C(t, G, 'Chia thùng từ một mã thùng', 'Không cho', async () => { const l = await newLot(30); const b = is(await boxes(l.id, { n: 3 }), 200).boxes[0]; is(await boxes(b.id, { n: 2 }), 400, /là thùng/); });
  await C(t, G, 'Chia thùng lô đã hủy', 'Không cho', async () => { const l = await newLot(30); is(await voidEv((await evsOf(l.id))[0].id), 200); is(await boxes(l.id, { n: 2 }), 400, /đã hủy/); });
  await C(t, G, 'Khâu vận chuyển bấm chia thùng', 'Không cho (khâu này không đóng thùng)', async () => { const l = await newLot(30); is(await U.xe.post(`/api/lots/${l.id}/boxes`, { n: 2 }), 403); });
  await C(t, G, 'Đóng thùng trên điện thoại từ 2 lô 12 kg và 18 kg thành 3 thùng', 'Gộp rồi chia: 3 thùng × 10 kg, giữ liên kết về 2 lô', async () => {
    const a = await buy('H51', 12), b = await buy('H52', 18);
    const r = is(await admin.post('/api/dong-thung', { lotIds: [a.id, b.id], n: 3 }), 200);
    assert.equal(r.boxes.length, 3); near(r.lot.kg, 30);
    assert.equal((await detail(r.boxes[0].id)).hoCount, 2);
  });
  await C(t, G, 'Đóng thùng trên điện thoại vượt số kg (2 lô 30 kg, 3 thùng × 12 kg)', 'Dừng lại hỏi; không gộp, không tạo gì', async () => {
    const a = await newLot(12), b = await newLot(18);
    ask(await admin.post('/api/dong-thung', { lotIds: [a.id, b.id], n: 3, kgEach: '12' }), 'tang');
    assert.equal((await look(a.code)).lot.status, 'dang-theo-doi'); assert.equal((await look(b.code)).lot.status, 'dang-theo-doi');
  });
  await C(t, G, 'Hủy lần đóng thùng nhầm', '3 thùng bị hủy, lô trở lại để đóng lại', async () => {
    const l = await newLot(30); is(await boxes(l.id, { n: 3 }), 200);
    const e = (await evsOf(l.id)).find((x) => x.type === 'Đóng thùng');
    assert.equal(is(await voidEv(e.id), 200).huyLo, 3);
    assert.equal((await look(l.code)).lot.status, 'dang-theo-doi');
    is(await boxes(l.id, { n: 5 }), 200);
  });
  await C(t, G, 'Hủy lần đóng thùng khi một thùng đã được khâu sau ghi', 'Không cho, báo thùng đã có lần ghi', async () => {
    const l = await newLot(30); const b = is(await boxes(l.id, { n: 3 }), 200).boxes;
    is(await ev(admin, 'xe', 'Lấy hàng', b[1].code, { bienSo: '69C-000.03' }), 200);
    const e = (await evsOf(l.id)).find((x) => x.type === 'Đóng thùng');
    is(await voidEv(e.id), 400, /đã có lần ghi/);
  });
  await C(t, G, 'Quét mã lô đã chia thùng rồi ghi khối lượng mới cho lô', 'Vẫn ghi được cho riêng lô; sổ kiểm soát cộng phần thay đổi sau khi chia', async () => {
    const l = await newLot(30); is(await boxes(l.id, { n: 3 }), 200);
    is(await reweigh(l.code, 29, { kgLoi: '1' }), 200);
    const c = await chain(l.id); near(c.kgNow, 29); near(c.loaiRa, 1);
  });
});

test('L. Hủy lần ghi và hoàn tác', async (t) => {
  const G = 'L. Hủy lần ghi, hoàn tác';
  await C(t, G, 'Hủy lần ghi tạo lô (tạo nhầm)', 'Lô bị hủy luôn, khối lượng không còn nằm trong sổ', async () => {
    const l = await newLot(40); assert.equal(is(await voidEv((await evsOf(l.id))[0].id), 200).huyLo, 1);
    assert.equal((await look(l.code)).lot.status, 'huy');
    assert.equal(await chain(l.id), undefined);
  });
  await C(t, G, 'Hủy lần ghi tạo lô khi lô đã chia thùng', 'Không cho, phải hủy bước sau trước', async () => { const l = await newLot(40); is(await boxes(l.id, { n: 4 }), 200); is(await voidEv((await evsOf(l.id)).find((e) => e.type === 'Nhập vựa').id), 400, /Hủy các bước sau trước/); });
  await C(t, G, 'Hủy lần ghi tạo lô khi lô đã có lần cân lại ở khâu sau', 'Không cho, phải hủy lần ghi sau trước (không để hàng chạy tiếp mà mất gốc)', async () => {
    const l = await newLot(40); is(await reweigh(l.code, 40), 200);
    is(await voidEv((await evsOf(l.id)).find((e) => e.type === 'Nhập vựa').id), 400, /còn 1 lần ghi sau/);
    assert.equal((await look(l.code)).lot.status, 'dang-theo-doi');
  });
  await C(t, G, 'Hủy lần cân lại trước, rồi hủy lần ghi tạo lô', 'Cho hủy theo đúng thứ tự; lô bị hủy', async () => {
    const l = await newLot(40); const r = is(await reweigh(l.code, 40), 200);
    is(await voidEv(r.events[0].id), 200);
    assert.equal(is(await voidEv((await evsOf(l.id)).find((e) => e.type === 'Nhập vựa').id), 200).huyLo, 1);
  });
  await C(t, G, 'Hủy mà không ghi lý do', 'Không cho, bắt ghi lý do hủy', async () => { const l = await newLot(40); is(await admin.post(`/api/events/${(await evsOf(l.id))[0].id}/void`, { reason: '' }), 400, /lý do/); });
  await C(t, G, 'Bấm hủy hai lần cùng một lần ghi', 'Lần hai báo đã hủy, không lỗi', async () => { const l = await newLot(40); const r = is(await reweigh(l.code, 40), 200); is(await voidEv(r.events[0].id), 200); assert.equal(is(await voidEv(r.events[0].id), 200).already, true); });
  await C(t, G, 'Người ở khâu tự hủy lần ghi', 'Không cho, chỉ công ty hủy', async () => { const l = await newLot(40); is(await U.vua.post(`/api/events/${(await evsOf(l.id))[0].id}/void`, { reason: 'x' }), 403); });
  await C(t, G, 'Ghi tiếp vào lô đã hủy', 'Không cho', async () => { const l = await newLot(40); is(await voidEv((await evsOf(l.id))[0].id), 200); is(await reweigh(l.code, 40), 400, /đã hủy/); });
  await C(t, G, 'Hủy lần ghi không tồn tại', 'Báo không thấy lần ghi', async () => { is(await voidEv('e-khong-co-that'), 404); });
  await C(t, G, 'Lần ghi đã hủy không còn tính vào sản lượng từng khâu', 'Bảng sản lượng theo khâu không cộng lần đã hủy', async () => {
    const l = await newLot(77); const r = is(await ev(admin, 'vua', 'Giao cho công ty', l.code, { giaoCho: 'Công ty Hủy Thử', kg: '77' }), 200);
    is(await voidEv(r.events[0].id), 200);
    const rep = (await admin.get(`/api/kiem-soat?q=${l.code}`)).data;
    assert.ok(!rep.stages.some((s) => s.type === 'Giao cho công ty'));
  });
});

test('M. Công ty sửa khối lượng của lô', async (t) => {
  const G = 'M. Công ty sửa khối lượng';
  await C(t, G, 'Công ty sửa lô 150 kg thành 15 kg (gõ nhầm lúc tạo), có lý do', 'Không sửa đè: thêm lần ghi "Công ty sửa khối lượng" có số cũ, số mới, lý do', async () => {
    const l = await newLot(150); is(await admin.patch(`/api/lots/${l.id}`, { kg: '15', lyDoKg: 'Gõ nhầm lúc tạo lô' }), 200);
    near(await cur(l.code), 15);
    const e = (await evsOf(l.id)).find((x) => x.type === 'Công ty sửa khối lượng');
    assert.equal(e.data.kgTruoc, '150'); assert.equal(e.data.lyDoLech, 'Gõ nhầm lúc tạo lô');
    const c = await chain(l.id); near(c.kgIn, 15); near(c.hao, 0); assert.ok(!c.flags.some((f) => f.k === 'tang' || f.k === 'hao'));
  });
  await C(t, G, 'Công ty sửa khối lượng mà không ghi lý do', 'Không cho', async () => { const l = await newLot(150); is(await admin.patch(`/api/lots/${l.id}`, { kg: '15' }), 400, /lý do/); near(await cur(l.code), 150); });
  await C(t, G, 'Lưu thông tin lô mà không đổi số kg', 'Không sinh lần ghi sửa khối lượng', async () => { const l = await newLot(150); is(await admin.patch(`/api/lots/${l.id}`, { kg: '150', buyer: 'Khách Thử' }), 200); assert.ok(!(await evsOf(l.id)).some((x) => x.type === 'Công ty sửa khối lượng')); });
  await C(t, G, 'Sửa khối lượng về 0 hoặc số âm', 'Không cho', async () => { const l = await newLot(150); is(await admin.patch(`/api/lots/${l.id}`, { kg: '0', lyDoKg: 'thử' }), 400, /lớn hơn 0/); });
  await C(t, G, 'Người ở khâu gọi lệnh sửa lô', 'Không cho', async () => { const l = await newLot(150); is(await U.vua.patch(`/api/lots/${l.id}`, { kg: '15', lyDoKg: 'thử' }), 403); });
  await C(t, G, 'Lần "Công ty sửa khối lượng" và "Công ty kiểm soát" trên trang công khai', 'Không hiện cho người mua', async () => {
    const l = await newLot(150); is(await admin.patch(`/api/lots/${l.id}`, { kg: '140', lyDoKg: 'Cân lại' }), 200); is(await admin.post(`/api/kiem-soat/${l.id}`, { ketQua: 'dat' }), 200);
    const html = (await new Client().get(`/xem/${l.code}`)).data;
    assert.ok(!/Công ty sửa khối lượng|Công ty kiểm soát/.test(html));
  });
  await C(t, G, 'Việc nội bộ của công ty không làm lô "nhảy" sang khâu xuất khẩu', 'Khâu hiện tại của lô vẫn là khâu ghi thật gần nhất', async () => {
    const l = await newLot(150); is(await admin.post(`/api/kiem-soat/${l.id}`, { ketQua: 'dat' }), 200);
    assert.equal((await look(l.code)).stage.cur, 'vua');
  });
});

test('N. Bán lẻ từng phần', async (t) => {
  const G = 'N. Bán lẻ từng phần';
  const box10 = async () => { const l = await newLot(10); return is(await boxes(l.id, { n: 1 }), 200).boxes[0]; };
  const ban = (code, kg, x) => ev(admin, 'ban', 'Bán cho khách', code, { giaoCho: 'Khách lẻ', kg: String(kg) }, x);
  await C(t, G, 'Thùng 10 kg, bán 2 kg', 'Lưu luôn, không coi là hao hụt', async () => { const b = await box10(); is(await ban(b.code, 2), 200); near(await cur(b.code), 10); assert.equal((await look(b.code)).lot.daBan, 2); });
  await C(t, G, 'Bán tiếp 3 kg rồi 5 kg (vừa hết thùng)', 'Lưu cả hai; đã bán 10 kg', async () => { const b = await box10(); for (const k of [2, 3, 5]) is(await ban(b.code, k), 200); assert.equal((await look(b.code)).lot.daBan, 10); });
  await C(t, G, 'Thùng 10 kg đã bán 9 kg, ghi bán thêm 2 kg', 'Dừng lại hỏi vì nhiều hơn số còn lại 1 kg', async () => { const b = await box10(); is(await ban(b.code, 9), 200); const d = ask(await ban(b.code, 2), 'tang'); assert.match(d.error, /còn 1 kg/); });
  await C(t, G, 'Xác nhận bán vượt với lý do', 'Lưu, có lý do', async () => { const b = await box10(); is(await ban(b.code, 9), 200); is(await ban(b.code, 2, { okLech: true, lyDoLech: 'Cân lần trước sai' }), 200); });
  await C(t, G, 'Hủy một lần bán nhầm', 'Số đã bán giảm lại', async () => { const b = await box10(); const r = is(await ban(b.code, 4), 200); is(await voidEv(r.events[0].id), 200); assert.equal((await look(b.code)).lot.daBan, 0); });
  await C(t, G, 'Bán lẻ có giá 450.000 đ/kg, trả đủ', 'Tính thành tiền 900.000 đ cho 2 kg', async () => { const b = await box10(); const r = is(await ev(admin, 'ban', 'Bán cho khách', b.code, { giaoCho: 'Khách lẻ', kg: '2', gia: '450000', traNgay: 'du' }), 200); assert.equal(saved(r).tien, '900000'); });
});

test('P. Sổ kiểm soát của công ty chủ chuỗi', async (t) => {
  const G = 'P. Kiểm soát của công ty';
  let m, bx;
  await C(t, G, 'Chuỗi mẫu: mua 2 hộ 20 + 30 kg → gộp → phân loại loại 1 kg → 5 thùng → xưởng nhận hụt 2 kg có lý do → giao khách', 'Mua vào 50, đã giao 47, hao 3, loại ra 1, chưa rõ 0', async () => {
    const a = await buy('H61', 20, { gia: '185000', traNgay: 'du' }), b = await buy('H62', 30, { gia: '185000', traNgay: 'no' });
    m = is(await merge([a.id, b.id]), 200).lot;
    is(await reweigh(m.code, 49, { kgLoi: '1', xuLyLoi: 'Bán loại hai' }), 200);
    bx = is(await boxes(m.id, { n: 5 }), 200).boxes.map((x) => x.code);
    ask(await ev(admin, 'xk', 'Nhận hàng, kiểm hàng', bx, { nhanTu: 'Vựa Thử', kg: '47' }), 'giam');
    is(await ev(admin, 'xk', 'Nhận hàng, kiểm hàng', bx, { nhanTu: 'Vựa Thử', kg: '47' }, { okLech: true, lyDoLech: 'Cua chết' }), 200);
    is(await ev(admin, 'xk', 'Giao khách trong nước', bx, { giaoCho: 'Khách Kiểm Soát', kg: '47', thung: '5' }), 200);
    const c = await chain(m.id);
    near(c.kgIn, 50); near(c.kgNow, 47); near(c.hao, 3); near(c.loaiRa, 1); near(c.chuaRo, 0);
    assert.equal(c.daGiao, true); assert.equal(c.soHo, 2); assert.equal(c.soThung, 5);
    assert.deepEqual(c.flags.filter((f) => f.hot).map((f) => f.k), []);
    return `${c.points.length} điểm chênh`;
  });
  await C(t, G, 'Các điểm chênh của chuỗi mẫu', 'Hai điểm: phân loại −1 kg (loại ra), xưởng nhận −2 kg (Cua chết)', async () => {
    const c = await chain(m.id);
    assert.equal(c.points.length, 2);
    near(c.points[0].delta, -1); near(c.points[0].kgLoi, 1);
    near(c.points[1].delta, -2); assert.equal(c.points[1].lyDo, 'Cua chết'); assert.equal(c.points[1].n, 5);
  });
  await C(t, G, 'Bảng sản lượng qua từng khâu của chuỗi mẫu', 'Mua tại ao 50 kg (2 lần), phân loại 49 kg, xưởng nhận 47 kg (tính một lần cho 5 thùng)', async () => {
    const st = (await admin.get(`/api/kiem-soat?q=${m.code}`)).data.stages;
    const row = (type) => st.find((x) => x.type === type);
    near(row('Mua tại ao').kg, 50); assert.equal(row('Mua tại ao').n, 2);
    near(row('Phân loại, buộc dây').kg, 49); near(row('Phân loại, buộc dây').kgLoi, 1);
    near(row('Nhận hàng, kiểm hàng').kg, 47); assert.equal(row('Nhận hàng, kiểm hàng').n, 1);
  });
  await C(t, G, 'Chưa kiểm thì chuỗi mang dấu "Chưa kiểm soát"', 'Có dấu chưa kiểm (không tính là lỗi)', async () => { const c = await chain(m.id); assert.ok(c.flags.some((f) => f.k === 'chua-kiem' && !f.hot)); assert.equal(c.sign, null); });
  await C(t, G, 'Công ty ghi kiểm soát: Đạt', 'Lưu người kiểm, giờ kiểm; hết dấu chưa kiểm', async () => {
    is(await admin.post(`/api/kiem-soat/${m.id}`, { ketQua: 'dat', ghiChu: 'Đã đối chiếu phiếu cân' }), 200);
    const c = await chain(m.id); assert.equal(c.sign.ketQua, 'Đạt'); assert.ok(!c.flags.some((f) => f.k === 'chua-kiem'));
  });
  await C(t, G, 'Sau khi kiểm có khâu ghi thêm (nhà nhập khẩu nhận hàng)', 'Chuỗi mang dấu "Có lần ghi mới sau khi kiểm"', async () => {
    is(await ev(admin, 'nk', 'Nhận hàng', bx, { nhanTu: 'Công ty Thử', kg: '47', tinhTrang: 'Sống khỏe' }), 200);
    assert.ok((await chain(m.id)).flags.some((f) => f.k === 'doi-sau-kiem' && f.hot));
  });
  await C(t, G, 'Ghi kiểm soát "Chưa đạt" mà không ghi điểm chưa đạt', 'Không cho', async () => { is(await admin.post(`/api/kiem-soat/${m.id}`, { ketQua: 'chua-dat' }), 400, /chưa đạt/); });
  await C(t, G, 'Ghi kiểm soát "Chưa đạt" có ghi rõ điểm chưa đạt', 'Chuỗi mang dấu "Kiểm soát: chưa đạt"', async () => {
    is(await admin.post(`/api/kiem-soat/${m.id}`, { ketQua: 'chua-dat', ghiChu: 'Thiếu biên bản giao nhận' }), 200);
    assert.ok((await chain(m.id)).flags.some((f) => f.k === 'chua-dat'));
  });
  await C(t, G, 'Người ở khâu mở sổ kiểm soát', 'Không cho, chỉ công ty xem', async () => { is(await U.vua.get('/api/kiem-soat'), 403); is(await U.vua.post(`/api/kiem-soat/${m.id}`, { ketQua: 'dat' }), 403); });
  await C(t, G, 'Hộ nuôi mở sổ kiểm soát', 'Không cho', async () => { is(await U.ho.get('/api/kiem-soat'), 403); });
  await C(t, G, 'Lô hộ nuôi tự báo chưa được công ty xác nhận', 'Chuỗi mang dấu "lần ghi chờ xác nhận"', async () => {
    const r = is(await mkLot(U.ho, 'ho', 'Thu hoạch', { kg: '12' }), 200);
    assert.ok((await chain(r.lot.id)).flags.some((f) => f.k === 'cho' && f.hot));
  });
  await C(t, G, 'Tổng của sổ kiểm soát bằng tổng các chuỗi', 'Kg mua vào = cộng từng chuỗi; hao hụt = mua vào − hiện còn', async () => {
    const rep = (await admin.get('/api/kiem-soat')).data;
    near(rep.totals.kgIn, rep.chains.reduce((a, c) => a + c.kgIn, 0), 'kgIn');
    near(rep.totals.hao, rep.totals.kgIn - rep.totals.kgNow, 'hao');
    assert.ok(rep.totals.chains >= rep.chains.length);
  });
  await C(t, G, 'Lọc sổ kiểm soát theo mã hộ', 'Chỉ ra chuỗi có hộ đó', async () => {
    const rep = (await admin.get('/api/kiem-soat?q=H61')).data;
    assert.equal(rep.chains.length, 1); assert.equal(rep.chains[0].id, (await chain(m.id)).id);
  });
  await C(t, G, 'Lọc theo khoảng ngày không có hàng', 'Không có chuỗi nào, tổng bằng 0', async () => {
    const rep = (await admin.get('/api/kiem-soat?from=2021-01-01&to=2021-01-31')).data;
    assert.equal(rep.chains.length, 0); assert.equal(rep.totals.kgIn, 0);
  });
});

test('Q. Hộ nuôi và người ghi giúp', async (t) => {
  const G = 'Q. Hộ nuôi, người ghi giúp';
  await C(t, G, 'Hộ báo thu hoạch 12 kg', 'Lưu, mã hộ lấy theo tài khoản, chờ công ty xác nhận', async () => { const r = is(await mkLot(U.ho, 'ho', 'Thu hoạch', { kg: '12' }), 200); assert.equal(r.lot.maHo, 'H21'); assert.equal(r.lot.confirmed, false); });
  await C(t, G, 'Hộ quên nhập khối lượng', 'Không lưu, báo thiếu ô khối lượng', async () => { is(await mkLot(U.ho, 'ho', 'Thu hoạch', { loai: 'Cua thịt' }), 400, /Khối lượng/); });
  await C(t, G, 'Hộ gõ khối lượng bằng chữ "mười hai ký"', 'Không lưu, báo phải là số', async () => { is(await mkLot(U.ho, 'ho', 'Thu hoạch', { kg: 'mười hai ký' }), 400, /phải là số/); });
  await C(t, G, 'Hộ gõ 0 kg', 'Không lưu', async () => { is(await mkLot(U.ho, 'ho', 'Thu hoạch', { kg: '0' }), 400, /lớn hơn 0/); });
  await C(t, G, 'Hộ H21 cố ghi mã hộ khác (H99)', 'App vẫn ghi cho đúng hộ H21', async () => { const r = is(await mkLot(U.ho, 'ho', 'Thu hoạch', { kg: '5', maHo: 'H99' }), 200); assert.equal(r.lot.maHo, 'H21'); });
  await C(t, G, 'Lô hộ tự báo: người mua quét tem trước khi công ty xác nhận', 'Chưa hiện lần thu hoạch', async () => {
    const r = is(await mkLot(U.ho, 'ho', 'Thu hoạch', { kg: '7' }), 200);
    const html = (await new Client().get(`/xem/${r.lot.code}`)).data; assert.ok(!html.includes('Thu hoạch'));
    is(await admin.post(`/api/events/${r.event.id}/confirm`), 200);
    assert.ok((await new Client().get(`/xem/${r.lot.code}`)).data.includes('Thu hoạch'));
  });
  await C(t, G, 'Người ghi giúp báo thu hoạch cho hộ H22 trong danh sách', 'Lưu cho hộ H22, xã theo danh sách', async () => { const r = is(await mkLot(U.giup, 'ho', 'Thu hoạch', { kg: '9', maHo: 'H22' }), 200); assert.equal(r.lot.maHo, 'H22'); assert.equal(r.lot.xa, 'Tân Thành'); });
  await C(t, G, 'Người ghi giúp báo cho hộ không nằm trong danh sách', 'Không cho', async () => { is(await mkLot(U.giup, 'ho', 'Thu hoạch', { kg: '9', maHo: 'H99' }), 400, /không nằm trong danh sách/); });
  await C(t, G, 'Người ghi giúp quên chọn hộ', 'Không cho', async () => { is(await mkLot(U.giup, 'ho', 'Thu hoạch', { kg: '9' }), 400, /không nằm trong danh sách/); });
  await C(t, G, 'Hộ ghi nhật ký cho ăn 2,5 kg', 'Lưu vào nhật ký ao của hộ', async () => { const r = is(await U.ho.post('/api/events', { role: 'ho', type: 'Cho ăn', data: { ao: 'Ao 1', thucAn: 'Cá tạp', luong: '2,5' } }), 200); assert.equal(r.events[0].maHo, 'H21'); });
  await C(t, G, 'Hộ ghi thả giống ngày mai', 'Không lưu, ngày chưa tới', async () => { is(await U.ho.post('/api/events', { role: 'ho', type: 'Thả giống', data: { ngayTha: ymd(1), soLuong: '500' } }), 400, /chưa tới/); });
  await C(t, G, 'Hộ ghi thả giống 500,5 con', 'Không lưu, số con phải là số nguyên', async () => { is(await U.ho.post('/api/events', { role: 'ho', type: 'Thả giống', data: { ngayTha: ymd(-3), soLuong: '500,5' } }), 400, /số nguyên/); });
  await C(t, G, 'Hộ cố ghi việc của khâu vận chuyển lên một thùng', 'Không cho', async () => { const l = await newLot(10); is(await ev(U.ho, 'xe', 'Lấy hàng', l.code, {}), 403); });
  await C(t, G, 'Hộ thấy giá, tỉ giá của công ty', 'Không thấy (danh sách giá để trống)', async () => { const me = (await U.ho.get('/api/me')).data; assert.deepEqual(me.money.prices, []); assert.deepEqual(me.money.currencies, []); });
  await C(t, G, 'Hộ mở trang in biểu mẫu', 'Không cho', async () => { const l = await newLot(10); assert.equal((await U.ho.get(`/in/giao-nhan?lot=${l.id}`)).status, 403); });
  await C(t, G, 'Lái mua tại ao của hộ H21 đã đăng ký xã', 'Lô tự lấy xã của hộ theo đăng ký', async () => { const r = is(await mkLot(U.lai, 'lai', 'Mua tại ao', { tuHo: 'h21', kg: '15' }), 200); assert.equal(r.lot.maHo, 'H21'); assert.equal(r.lot.xa, 'Tân Thành'); });
  await C(t, G, 'Lái quên ghi mã hộ', 'Không lưu, báo thiếu ô mã hộ', async () => { is(await mkLot(U.lai, 'lai', 'Mua tại ao', { kg: '15' }), 400, /Mua từ hộ/); });
});

test('R. Thứ tự trước sau, gửi trùng, quyền theo khâu', async (t) => {
  const G = 'R. Logic trước sau, quyền';
  await C(t, G, 'Giờ ghi ở tương lai 2 ngày (đồng hồ máy sai)', 'Không lưu, báo xem lại ngày giờ', async () => { const l = await newLot(10); is(await reweigh(l.code, 10, {}, { at: new Date(Date.now() + 2 * 864e5).toISOString() }), 400, /tương lai/); });
  await C(t, G, 'Giờ ghi năm 2019', 'Không lưu, báo ngày giờ quá cũ', async () => { const l = await newLot(10); is(await reweigh(l.code, 10, {}, { at: '2019-05-01T08:00:00+07:00' }), 400, /quá cũ/); });
  await C(t, G, 'Lô tạo từ 2 ngày trước, hôm nay ghi bù một việc của hôm qua', 'Lưu được, giữ đúng giờ ghi bù', async () => {
    const l = is(await mkLot(admin, 'vua', 'Nhập vựa', { nhanTu: 'Lái Thử', kg: '10' }, {}, { at: new Date(Date.now() - 2 * 864e5).toISOString() }), 200).lot;
    const at = new Date(Date.now() - 864e5).toISOString();
    const r = is(await reweigh(l.code, 10, {}, { at }), 200); assert.equal(Date.parse(r.events[0].at), Math.floor(Date.parse(at) / 1000) * 1000);
  });
  await C(t, G, 'Lô vừa tạo hôm nay mà ghi một việc với giờ của hôm qua (chọn nhầm ngày)', 'Không lưu, báo giờ ghi sớm hơn lúc lô được tạo', async () => { const l = await newLot(10); is(await reweigh(l.code, 10, {}, { at: new Date(Date.now() - 864e5).toISOString() }), 400, /sớm hơn lúc lô/); });
  await C(t, G, 'Điện thoại người ghi chạy chậm 3 phút so với máy tạo lô', 'Vẫn lưu; lần ghi được xếp ngay sau lúc tạo lô nên số cân mới vẫn là số hiện tại', async () => {
    const l = await newLot(10); is(await reweigh(l.code, '9,9', {}, { at: new Date(Date.now() - 180e3).toISOString() }), 200); near(await cur(l.code), 9.9);
  });
  await C(t, G, 'Thùng vừa đóng xong, xe ghi lấy hàng với giờ trước lúc đóng thùng 2 giờ', 'Không lưu, báo giờ ghi sớm hơn lúc thùng được tạo', async () => {
    const l = await newLot(20); const b = is(await boxes(l.id, { n: 2 }), 200).boxes.map((x) => x.code);
    is(await ev(admin, 'xe', 'Lấy hàng', b, { bienSo: '69C-000.09' }, { at: new Date(Date.now() - 2 * 3600e3).toISOString() }), 400, /sớm hơn lúc thùng/);
  });
  await C(t, G, 'Cùng một lần ghi gửi hai lần (mạng chập chờn)', 'Chỉ lưu một lần, không ghi đôi', async () => {
    const l = await newLot(10); const id = `e-gui-trung-${Date.now()}`;
    is(await reweigh(l.code, 10, {}, { id }), 200); is(await reweigh(l.code, 10, {}, { id }), 200);
    assert.equal((await evsOf(l.id)).filter((e) => e.type === 'Phân loại, buộc dây').length, 1);
  });
  await C(t, G, 'Cùng một lô mới gửi hai lần', 'Chỉ tạo một lô', async () => {
    const id = `l-gui-trung-${Date.now()}`;
    const a = is(await mkLot(admin, 'vua', 'Nhập vựa', { nhanTu: 'Lái Thử', kg: '10' }, { id }), 200);
    const b = is(await mkLot(admin, 'vua', 'Nhập vựa', { nhanTu: 'Lái Thử', kg: '10' }, { id }), 200);
    assert.equal(a.lot.code, b.lot.code); assert.equal(b.duplicate, true);
  });
  await C(t, G, 'Gửi lại lần ghi đã lưu sau khi lô đã đổi khối lượng', 'Trả lại bản đã lưu, không hỏi lại, không ghi thêm', async () => {
    const l = await newLot(10); const id = `e-gui-lai-${Date.now()}`;
    is(await reweigh(l.code, 10, {}, { id }), 200); is(await reweigh(l.code, '9,9'), 200);
    is(await reweigh(l.code, 10, {}, { id }), 200); near(await cur(l.code), 9.9);
  });
  await C(t, G, 'Mã lần ghi có ký tự lạ', 'Không lưu', async () => { const l = await newLot(10); is(await reweigh(l.code, 10, {}, { id: 'e <script>' }), 400, /không hợp lệ/); });
  await C(t, G, 'Việc không có ở khâu (khâu vận chuyển ghi "Nhập vựa")', 'Không lưu', async () => { const l = await newLot(10); is(await ev(admin, 'xe', 'Nhập vựa', l.code, {}), 400, /không có ở khâu/); });
  await C(t, G, 'Người khâu vận chuyển ghi thay khâu xưởng', 'Không cho', async () => { const l = await newLot(10); is(await ev(U.xe, 'xk', 'Nhận hàng, kiểm hàng', l.code, { nhanTu: 'x' }), 403); });
  await C(t, G, 'Quét mã không có trong hệ thống', 'Báo không thấy mã', async () => { is(await reweigh('TXC-000000-KHONG', 10), 404, /Không thấy/); assert.equal((await look('TXC-000000-KHONG')).kind, 'none'); });
  await C(t, G, 'Ghi vào tem còn trống (chưa gán vào hàng)', 'Không lưu, nhắc gán tem trước', async () => {
    const b = is(await admin.post('/api/tags/batch', { n: 1, name: `Tem thử ${Date.now()}` }), 200);
    is(await reweigh(b.codes[0], 10), 404, /Tem trống/); assert.equal((await look(b.codes[0])).kind, 'blank-tag');
  });
  await C(t, G, 'Gán tem trống vào lô rồi ghi bằng mã tem', 'Ghi được vào đúng lô', async () => {
    const l = await newLot(10); const b = is(await admin.post('/api/tags/batch', { n: 1, name: `Tem thử gán ${Date.now()}` }), 200);
    is(await admin.post(`/api/tags/${b.codes[0]}/assign`, { lotId: l.id }), 200);
    const r = is(await reweigh(b.codes[0], 10), 200); assert.equal(r.events[0].lotId, l.id);
  });
  await C(t, G, 'Gán tem vào lô đã hủy', 'Không cho', async () => {
    const l = await newLot(10); is(await voidEv((await evsOf(l.id))[0].id), 200);
    const b = is(await admin.post('/api/tags/batch', { n: 1, name: `Tem thử hủy ${Date.now()}` }), 200);
    is(await admin.post(`/api/tags/${b.codes[0]}/assign`, { lotId: l.id }), 400);
  });
  await C(t, G, 'Không đăng nhập mà gọi lệnh ghi', 'Không cho', async () => { const r = await new Client().post('/api/events', { role: 'xe', type: 'Lấy hàng', codes: ['X'] }); assert.ok([401, 403].includes(r.status)); });
  await C(t, G, 'Ghi chú dài 5.000 ký tự', 'Lưu, cắt còn 300 ký tự', async () => { const l = await newLot(10); const r = is(await reweigh(l.code, 10, {}, { note: 'a'.repeat(5000) }), 200); assert.equal(r.events[0].note.length, 300); });
  await C(t, G, 'Ô chữ có thẻ HTML', 'Lưu như chữ thường; trang công khai không chạy mã', async () => {
    const l = await newLot(10); is(await reweigh(l.code, 10, { phanLoai: '<img src=x onerror=alert(1)>' }), 200);
    const html = (await new Client().get(`/xem/${l.code}`)).data; assert.ok(!html.includes('<img src=x')); assert.ok(html.includes('&lt;img'));
  });
  await C(t, G, 'Khâu sau vẫn ghi được khi khâu trước chưa ghi (vựa quên ghi giao hàng)', 'Lưu; hành trình công khai ghi đúng những khâu đã ghi', async () => { const l = await newLot(10); is(await ev(admin, 'xk', 'Nhận hàng, kiểm hàng', l.code, { nhanTu: 'Vựa Thử', kg: '10' }), 200); });
  await C(t, G, 'Người ở khâu xem lô của khâu khác qua lệnh quản trị', 'Không cho', async () => { const l = await newLot(10); is(await U.xe.get(`/api/lots/${l.id}`), 403); });
  await C(t, G, 'Tra mã: người ở khâu không thấy giá, tên người ghi của khâu khác', 'Chỉ thấy việc, khâu, giờ, kg', async () => {
    const a = await buy('H71', 10, { gia: '185000', traNgay: 'du' });
    const r = (await U.xe.get(`/api/lookup/${a.code}`)).data;
    assert.ok(!JSON.stringify(r).includes('185000')); assert.ok(!JSON.stringify(r).includes('byUser'));
  });
});

test('S. Mã lô theo cách đặt của công ty', async (t) => {
  const G = 'S. Mã lô của công ty';
  const today = ymd(0), y2 = today.slice(2, 4), mm = today.slice(5, 7), dd = today.slice(8, 10);
  const setCode = (b) => admin.put('/api/settings', b);
  await C(t, G, 'Mẫu mặc định', 'Mã dạng TXC-ngày-5 ký tự ngẫu nhiên', async () => { assert.match((await newLot(10)).code, new RegExp(`^TXC-${y2}${mm}${dd}-[A-Z0-9]{5}$`)); });
  await C(t, G, 'Đặt mẫu LO-{YY}{MM}{DD}-{STT3}', 'Hai lô liên tiếp mang số thứ tự 001, 002', async () => {
    is(await setCode({ codePattern: 'LO-{YY}{MM}{DD}-{STT3}' }), 200);
    assert.equal((await newLot(10)).code, `LO-${y2}${mm}${dd}-001`); assert.equal((await newLot(10)).code, `LO-${y2}${mm}${dd}-002`);
  });
  await C(t, G, 'Mã thùng của lô đặt theo mẫu công ty', 'Mã lô thêm -T001, -T002', async () => { const l = await newLot(10); const r = is(await boxes(l.id, { n: 2 }), 200); assert.equal(r.boxes[1].code, `${l.code}-T002`); });
  await C(t, G, 'Lô gộp cũng đánh mã theo mẫu công ty', 'Mã lô gộp nối tiếp số thứ tự', async () => { const a = await newLot(10), b = await newLot(10); assert.match(is(await merge([a.id, b.id]), 200).lot.code, new RegExp(`^LO-${y2}${mm}${dd}-\\d{3}$`)); });
  await C(t, G, 'Đặt tiền tố công ty ANP với mẫu {MA}{YYYY}-{STT4}', 'Mã dạng ANP2026-0001', async () => {
    is(await setCode({ codePrefix: 'ANP', codePattern: '{MA}{YYYY}-{STT4}' }), 200);
    assert.equal((await newLot(10)).code, `ANP${today.slice(0, 4)}-0001`);
  });
  await C(t, G, 'Mẫu có phần ngẫu nhiên 6 ký tự: CUA-{RAND6}', 'Mã dạng CUA- và 6 ký tự', async () => { is(await setCode({ codePattern: 'CUA-{RAND6}' }), 200); assert.match((await newLot(10)).code, /^CUA-[A-Z0-9]{6}$/); });
  await C(t, G, 'Mẫu không có số thứ tự hay phần ngẫu nhiên (LO-{NGAY})', 'Không cho lưu, vì mọi lô trong ngày sẽ trùng mã', async () => { is(await setCode({ codePattern: 'LO-{NGAY}' }), 400, /\{RAND\}|\{STT\}/); });
  await C(t, G, 'Mẫu có ký tự lạ (lô_{STT})', 'Không cho lưu', async () => { is(await setCode({ codePattern: 'LÔ_{STT}' }), 400); });
  await C(t, G, 'Mẫu có ô không đúng ({THANG}-{STT})', 'Không cho lưu', async () => { is(await setCode({ codePattern: '{THANG}-{STT}' }), 400, /ngoặc nhọn/); });
  await C(t, G, 'Tiền tố 1 ký tự hoặc có dấu cách', 'Không cho lưu', async () => { is(await setCode({ codePrefix: 'A' }), 400, /Tiền tố/); is(await setCode({ codePrefix: 'AN P' }), 400, /Tiền tố/); });
  await C(t, G, 'Xem thử mã trước khi lưu', 'Trả về mã ví dụ theo mẫu đang gõ, chưa lưu gì', async () => {
    const r = is(await admin.post('/api/settings/thu-ma', { codePrefix: 'XYZ', codePattern: '{MA}-{YY}-{STT2}' }), 200);
    assert.equal(r.sample, `XYZ-${y2}-01`);
    assert.equal((await admin.get('/api/settings')).data.settings.codePattern, 'CUA-{RAND6}');
  });
  await C(t, G, 'Công ty tự đặt mã cho một lô: LO-XUAT-2026-A1', 'Lô mang đúng mã công ty gõ', async () => { assert.equal(is(await mkLot(admin, 'vua', 'Nhập vựa', { nhanTu: 'Lái Thử', kg: '10' }, { code: 'lo-xuat-2026-a1' }), 200).lot.code, 'LO-XUAT-2026-A1'); });
  await C(t, G, 'Công ty tự đặt mã trùng mã đã có', 'Không cho, báo mã đã có', async () => { is(await mkLot(admin, 'vua', 'Nhập vựa', { nhanTu: 'Lái Thử', kg: '10' }, { code: 'LO-XUAT-2026-A1' }), 400, /đã có/); });
  await C(t, G, 'Công ty tự đặt mã có dấu và dấu cách', 'Không cho, báo chỉ dùng chữ in hoa không dấu, số, gạch ngang', async () => { is(await mkLot(admin, 'vua', 'Nhập vựa', { nhanTu: 'Lái Thử', kg: '10' }, { code: 'LÔ XUẤT 1' }), 400, /không dấu/); });
  await C(t, G, 'Công ty tự đặt mã cho lô gộp', 'Lô gộp mang mã công ty gõ', async () => { const a = await newLot(10), b = await newLot(10); assert.equal(is(await merge([a.id, b.id], { code: 'GOP-THU-0001' }), 200).lot.code, 'GOP-THU-0001'); });
  await C(t, G, 'Người ở khâu gửi kèm mã tự đặt', 'App bỏ qua, tự đánh mã theo mẫu công ty', async () => { const r = is(await mkLot(U.vua, 'vua', 'Nhập vựa', { nhanTu: 'Lái Thử', kg: '10' }, { code: 'MA-TU-DAT-CUA-KHAU' }), 200); assert.match(r.lot.code, /^CUA-[A-Z0-9]{6}$/); });
  await C(t, G, 'Tem in sẵn không theo mẫu có số thứ tự', 'Mã tem luôn ngẫu nhiên, không đoán được', async () => {
    is(await setCode({ codePattern: 'LO-{STT3}' }), 200);
    const b = is(await admin.post('/api/tags/batch', { n: 3, name: `Tem thử mẫu ${Date.now()}` }), 200);
    assert.ok(b.codes.every((c) => !/^LO-\d{3}$/.test(c)));
  });
  await C(t, G, 'Xóa mẫu, xóa tiền tố', 'Trở về mẫu mặc định TXC-ngày-ngẫu nhiên', async () => {
    is(await setCode({ codePattern: '', codePrefix: '' }), 200);
    assert.match((await newLot(10)).code, new RegExp(`^TXC-${y2}${mm}${dd}-[A-Z0-9]{5}$`));
  });
  await C(t, G, 'Đổi mẫu không làm đổi mã các lô đã cấp', 'Lô cũ vẫn tra được bằng mã cũ', async () => { assert.equal((await look('LO-XUAT-2026-A1')).kind, 'lot'); assert.equal((await look(`LO-${y2}${mm}${dd}-001`)).kind, 'lot'); });
});

test('T. Biểu mẫu in để ký', async (t) => {
  const G = 'T. Biểu mẫu in';
  let m, bx, evId;
  const page = async (c, url) => { const r = await c.get(url); return { status: r.status, html: String(r.data) }; };
  await C(t, G, 'Biên bản giao nhận của lô có 4 thùng', 'Có tiêu đề, đủ 4 mã thùng, tổng kg, ba ô ký', async () => {
    const a = await buy('H81', 16, { gia: '185000', traNgay: 'du' }), b = await buy('H82', 24, { gia: '190000', traNgay: 'no' });
    m = is(await merge([a.id, b.id]), 200).lot;
    bx = is(await boxes(m.id, { n: 4 }), 200).boxes.map((x) => x.code);
    const p = await page(admin, `/in/giao-nhan?lot=${m.id}`);
    assert.equal(p.status, 200);
    assert.ok(p.html.includes('Biên bản giao nhận hàng'));
    for (const c of bx) assert.ok(p.html.includes(c), `thiếu ${c}`);
    assert.ok(p.html.includes('Cộng: 4 thùng')); assert.ok(/>40</.test(p.html));
    for (const s of ['Bên giao', 'Bên vận chuyển', 'Bên nhận', 'Ký, ghi rõ họ tên']) assert.ok(p.html.includes(s));
  });
  await C(t, G, 'Biên bản giao nhận không in giá mua, không in tên người', 'Không có giá, không có tên tài khoản', async () => {
    const p = await page(admin, `/in/giao-nhan?lot=${m.id}`);
    assert.ok(!/185\.000|190\.000|185000|190000/.test(p.html)); assert.ok(!p.html.includes('Người thử khâu'));
  });
  await C(t, G, 'Tài xế in biên bản ngay sau khi ghi lấy 4 thùng', 'In được, liệt kê đúng 4 thùng của chuyến, có biển số xe đã ghi', async () => {
    const r = is(await ev(U.xe, 'xe', 'Lấy hàng', bx, { bienSo: '69C-123.45', diemDi: 'Vựa Thử', diemDen: 'Xưởng Thử' }), 200); evId = r.events[0].id;
    const p = await page(U.xe, `/in/giao-nhan?ev=${evId}`);
    assert.equal(p.status, 200); for (const c of bx) assert.ok(p.html.includes(c)); assert.ok(p.html.includes('69C-123.45'));
  });
  await C(t, G, 'Người khâu khác in biên bản của cùng chuyến', 'In được nhưng không điền sẵn biển số do người khác ghi', async () => { const p = await page(U.vua, `/in/giao-nhan?ev=${evId}`); assert.equal(p.status, 200); assert.ok(!p.html.includes('69C-123.45')); });
  await C(t, G, 'In biên bản theo danh sách mã vừa quét', 'Liệt kê đúng các mã', async () => { const p = await page(admin, `/in/giao-nhan?codes=${bx[0]},${bx[1]}`); assert.equal(p.status, 200); assert.ok(p.html.includes('Cộng: 2 thùng')); });
  await C(t, G, 'Chưa vào app mà mở trang in', 'Không cho', async () => { assert.equal((await page(new Client(), `/in/giao-nhan?lot=${m.id}`)).status, 403); });
  await C(t, G, 'Bảng kê nguồn gốc nguyên liệu của lô gộp 2 hộ', 'Liệt kê 2 hộ, ngày mua, số kg; tổng 40 kg', async () => {
    const p = await page(admin, `/in/bang-ke?lot=${m.id}`);
    assert.equal(p.status, 200); assert.ok(p.html.includes('Bảng kê nguồn gốc nguyên liệu'));
    assert.ok(p.html.includes('H81') && p.html.includes('H82')); assert.ok(p.html.includes('2 hộ nuôi')); assert.ok(/<b>40<\/b>/.test(p.html));
  });
  await C(t, G, 'Bảng kê không in giá mua, không in họ tên hộ', 'Không có giá; cột họ tên để trống', async () => { const p = await page(admin, `/in/bang-ke?lot=${m.id}`); assert.ok(!/185\.000|190\.000|185000|190000/.test(p.html)); assert.ok(!p.html.includes('Hộ thử')); });
  await C(t, G, 'Bảng kê của một thùng (lô gốc chia 4 thùng)', 'Ghi phần kg của mỗi hộ đi vào thùng này, cộng 10 kg', async () => {
    const box = (await look(bx[0])).lot;
    const p = await page(admin, `/in/bang-ke?lot=${box.id}`);
    assert.ok(p.html.includes('Kg vào lô này')); assert.ok(/<b>10<\/b>/.test(p.html));
  });
  await C(t, G, 'Người ở khâu mở bảng kê nguồn gốc', 'Không cho (chỉ tài khoản công ty)', async () => { assert.equal((await page(U.vua, `/in/bang-ke?lot=${m.id}`)).status, 403); });
  await C(t, G, 'Phiếu theo dõi lô', 'Có bảng đối chiếu sản lượng, hành trình các khâu, chỗ ký người kiểm soát', async () => {
    const p = await page(admin, `/in/phieu-lo?lot=${m.id}`);
    assert.equal(p.status, 200);
    for (const s of ['Phiếu theo dõi lô', 'Đối chiếu sản lượng', 'Hành trình qua các khâu', 'Mua tại ao', 'Gộp lô', 'Người kiểm soát']) assert.ok(p.html.includes(s), `thiếu ${s}`);
    assert.ok(!/185\.000|190\.000|185000|190000/.test(p.html));
  });
  await C(t, G, 'Phiếu theo dõi lô in cả các bước sau khi chia thùng', 'Lần xe lấy 4 thùng in thành một dòng "4 thùng", không in 4 dòng lặp lại', async () => {
    const p = await page(admin, `/in/phieu-lo?lot=${m.id}`);
    assert.ok(p.html.includes('Lấy hàng'), 'thiếu bước xe lấy hàng'); assert.ok(/4 thùng \(từ /.test(p.html), 'chưa gộp 4 thùng thành một dòng');
    assert.equal(p.html.split('Lấy hàng').length - 1, 1, 'số dòng Lấy hàng');
  });
  await C(t, G, 'Phiếu theo dõi của một thùng', 'In hành trình từ hộ nuôi tới thùng đó (mua tại ao, gộp lô, đóng thùng, xe lấy hàng)', async () => {
    const box = (await look(bx[2])).lot;
    const p = await page(admin, `/in/phieu-lo?lot=${box.id}`);
    for (const s of ['Mua tại ao', 'Gộp lô', 'Đóng thùng', 'Lấy hàng', 'H81', 'H82']) assert.ok(p.html.includes(s), `thiếu ${s}`);
  });
  await C(t, G, 'Phiếu theo dõi lô sau khi công ty ghi kiểm soát Đạt', 'In kết quả kiểm soát', async () => {
    is(await admin.post(`/api/kiem-soat/${m.id}`, { ketQua: 'dat', ghiChu: 'Khớp phiếu cân' }), 200);
    const p = await page(admin, `/in/phieu-lo?lot=${m.id}`); assert.ok(p.html.includes('Khớp phiếu cân')); assert.ok(/Đã kiểm lúc/.test(p.html));
  });
  await C(t, G, 'In biểu mẫu của mã lô không tồn tại', 'Báo không thấy lô', async () => { for (const f of ['giao-nhan', 'bang-ke', 'phieu-lo']) assert.equal((await page(admin, `/in/${f}?lot=l-khong-co`)).status, 404); });
  await C(t, G, 'Biểu mẫu ghi rõ là mẫu chung của app', 'Có dòng nhắc chưa phải mẫu do cơ quan nhà nước ban hành', async () => { const p = await page(admin, `/in/phieu-lo?lot=${m.id}`); assert.ok(p.html.includes('Chưa phải mẫu do cơ quan nhà nước ban hành')); });
  await C(t, G, 'Trang in không chứa chữ Hán', 'Không có ký tự chữ Hán', async () => { for (const f of ['giao-nhan', 'bang-ke', 'phieu-lo']) assert.ok(!/[\u3400-\u9fff]/.test((await page(admin, `/in/${f}?lot=${m.id}`)).html)); });
  await C(t, G, 'Mỗi lần in được ghi vào nhật ký thao tác', 'Nhật ký có dòng in biểu mẫu', async () => { assert.ok((await admin.get('/api/audit')).data.rows.some((r) => r.action === 'in-bieu-mau')); });
});
