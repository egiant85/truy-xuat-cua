// Tám nhóm dữ liệu truy xuất toàn trình: bảng đủ hay thiếu theo lô, và gói xuất bản nháp.
// Tên 8 nhóm theo Phụ lục I, Công văn 15269/BNNMT-CĐS ngày 29/12/2026 của Bộ Nông nghiệp và Môi trường,
// biết qua bài tóm tắt. Các ô trong từng nhóm theo danh sách của chủ dự án, CHƯA đối chiếu nguyên văn phụ lục.
import { one, all, placeRow, getSettings } from './db.js';
import { ancestors, descendants, lotsByIds, eventsOf, eventsChuoi, diaryFor, giongCua, phanGop, parentsOf, childrenOf } from './trace.js';
import { curKg } from './service.js';
import { hoAn } from './cong-khai.js';
import { stageName, fieldLabel, isPrivateField, KIEM_SOAT, SUA_KG, KHONG_THUOC, laChuyenKg } from './stages.js';
import { num, nowIso, round } from './util.js';

export const TEN_NHOM = ['Chủ thể và nơi sản xuất', 'Giống', 'Vật tư đầu vào', 'Quy trình sản xuất', 'Thu hoạch', 'Sơ chế, chế biến, đóng gói', 'Kiểm nghiệm, kiểm dịch, chứng nhận', 'Vận chuyển, phân phối và xuất khẩu'];
export const GHI_CHU_BANG = 'Tên 8 nhóm theo Phụ lục I, Công văn 15269/BNNMT-CĐS ngày 29/12/2026 của Bộ Nông nghiệp và Môi trường (biết qua bài tóm tắt). Danh sách ô trong từng nhóm chưa đối chiếu nguyên văn phụ lục.';
export const GHI_CHU_GOI = 'BẢN NHÁP. Cấu trúc này do app tự đặt theo 8 nhóm dữ liệu, chưa theo chuẩn dữ liệu của cổng quốc gia và chưa được cơ quan nào xác nhận. Không dùng để nộp chính thức.';

const co = (v) => v != null && String(v).trim() !== '';
const TU_NHIEN = 'Khai thác tự nhiên';
const tenAo = (v) => String(v || '').toLowerCase().replace(/\s+/g, ' ').trim();

// Gom mọi dữ liệu của chuỗi hàng chứa một lô, dùng chung cho bảng và gói xuất.
function gomDuLieu(lotId) {
  const anc = ancestors(lotId), desc = descendants(lotId);
  const lots = lotsByIds([...anc, lotId, ...desc]);
  const l = lots[lotId];
  if (!l || l.kind === 'giong') return null;
  const tatCa = eventsChuoi(lotId, { anc, desc }).filter((e) => e.type !== KIEM_SOAT && e.type !== SUA_KG && !laChuyenKg(e));
  const evs = tatCa.filter((e) => e.confirmed), cho = tatCa.filter((e) => !e.confirmed);
  const gop = phanGop(lotId, anc, lots, curKg);
  const ho = [...anc, lotId].map((i) => lots[i]).filter((x) => x?.maHo).map((x) => {
    const thu = evs.find((e) => e.lotId === x.id && (e.type === 'Thu hoạch' || e.type === 'Mua tại ao'));
    const ao = tenAo(thu?.data?.ao);
    // Nhật ký của hộ: có ghi tên ao ở cả hai bên thì chỉ lấy đúng ao đó.
    const nk = diaryFor([x]).filter((e) => !ao || !tenAo(e.data?.ao) || tenAo(e.data.ao) === ao);
    const aoDK = placeRow((x.aoId && one('SELECT * FROM places WHERE id=?', x.aoId)) || one("SELECT * FROM places WHERE kind='ao' AND ma_ho=?", x.maHo));
    const kg = x.id === lotId ? x.kg : round(gop.kg(x.id) ?? (num(x.kg) || 0) * gop.phan(x.id), 2);
    return { lot: x, thu, aoDK, kg, nhatKy: nk.filter((e) => e.confirmed), nhatKyCho: nk.filter((e) => !e.confirmed), giong: giongCua([x]).filter((g) => g.tha.confirmed), tuNhien: thu?.data?.hinhThuc === TU_NHIEN };
  });
  return { l, lots, anc, desc, evs, cho, ho, uoc: gop.uoc, S: getSettings() };
}

// Bảng đủ hay thiếu. Mỗi mục: { ten, dat, batBuoc, thieu: [nơi còn thiếu] }.
export function nhom8(lotId) {
  const D = gomDuLieu(lotId);
  if (!D) return null;
  const { l, lots, anc, evs, cho, ho, S } = D;
  const viec = (...t) => evs.filter((e) => t.includes(e.type));
  const oCo = (t, k) => viec(...[].concat(t)).some((e) => co(e.data?.[k]));
  const dangCho = (t, k) => cho.some((e) => [].concat(t).includes(e.type) && (!k || co(e.data?.[k])));
  const muc = (ten, dat, { batBuoc = true, thieu = [], cho: c = false } = {}) => ({ ten, dat: !!dat, batBuoc, thieu: dat ? [] : c ? [...thieu, 'đã gửi, đang chờ công ty xác nhận'] : thieu });
  // Kiểm từng hộ: đạt khi mọi hộ đều có; nêu tên các hộ còn thiếu.
  const tungHo = (ten, f, { batBuoc = true, boQua = () => false } = {}) => {
    const ds = ho.filter((h) => !boQua(h)), thieu = [], c = [];
    for (const h of ds) if (!f(h, h.nhatKy)) { thieu.push(`Hộ ${h.lot.maHo}`); if (f(h, h.nhatKyCho)) c.push(h.lot.maHo); }
    const gon = [...new Set(thieu)];
    return { ten, dat: !gon.length && ho.length > 0, batBuoc: batBuoc && (ds.length > 0 || !ho.length), thieu: [...(ho.length ? gon.slice(0, 12) : ['Chưa có hộ nuôi nào trong lô']), ...(gon.length > 12 ? [`và ${gon.length - 12} hộ khác`] : []), ...(c.length ? ['có phần đang chờ công ty xác nhận'] : [])] };
  };
  const tn = { boQua: (h) => h.tuNhien };
  const nkCo = (type, ...k) => (_h, nk) => nk.some((e) => e.type === type && k.every((x) => co(e.data?.[x])));
  const thuoc = (...k) => (_h, nk) => nk.some((e) => e.type === 'Dùng thuốc, chế phẩm' && (e.data?.loaiSP === KHONG_THUOC || k.every((x) => co(e.data?.[x]))));
  const goc = anc.concat(l.id).filter((i) => lots[i] && !parentsOf(i).length);
  const gocThieu = goc.filter((i) => !lots[i].maHo);
  const xuat = viec('Xuất khẩu', 'Nhận tại cửa khẩu', 'Thông quan xuất', 'Qua biên').length > 0;
  const bay = evs.some((e) => e.role === 'bay') || viec('Nhận tại cửa khẩu').some((e) => e.data?.kenh === 'Đường hàng không') || viec('Xuất khẩu').some((e) => /sân bay/i.test(e.data?.cuaKhau || ''));
  const coVua = evs.some((e) => e.role === 'vua');
  const coGiong = ho.flatMap((h) => h.giong.map((g) => g.lot.id));
  const evGiong = coGiong.length ? eventsOf([...new Set(coGiong)]).filter((e) => e.type === 'Xuất giống') : [];
  const thung = evs.some((e) => e.type === 'Đóng thùng') || Object.values(lots).some((x) => x.kind === 'thung' && x.status !== 'huy');
  const diem = all('SELECT COUNT(*) n FROM places WHERE gln IS NOT NULL AND gln<>\'\'')[0].n;
  const nhom = [
    [
      muc('Tên công ty', co(S.company), { thieu: ['Điền ở Cài đặt'] }),
      muc('Địa chỉ công ty', co(S.address), { thieu: ['Điền ở Cài đặt'] }),
      muc('Mã hộ nuôi của mọi nguồn hàng', ho.length > 0 && !gocThieu.length, { thieu: ho.length ? gocThieu.slice(0, 8).map((i) => `Lô ${lots[i].code} chưa rõ hộ nào`) : ['Chưa có hộ nuôi nào trong lô'] }),
      tungHo('Xã của hộ nuôi', (h) => co(h.lot.xa)),
      tungHo('Ao đã đăng ký mã địa điểm', (h) => h.aoDK, tn),
      muc('Mã GS1 của cơ sở (GLN)', co(S.gln) || diem > 0, { batBuoc: false, thieu: ['Điền nếu đã được cấp mã'] }),
    ],
    [
      tungHo('Nguồn giống hoặc mã lô giống', (_h, nk) => nk.some((e) => e.type === 'Thả giống' && (co(e.data?.maLoGiong) || co(e.data?.nguonGiong))), tn),
      tungHo('Ngày thả', nkCo('Thả giống', 'ngayTha'), tn),
      tungHo('Số con thả', nkCo('Thả giống', 'soLuong'), tn),
      tungHo('Lô giống của trại có trong app (quét mã)', (h) => h.giong.length, { ...tn, batBuoc: false }),
      muc('Số giấy kiểm dịch giống', evGiong.length > 0 && evGiong.every((e) => co(e.data?.kiemDich)), { batBuoc: evGiong.length > 0, thieu: evGiong.length ? ['Trại giống chưa ghi'] : ['Chưa có lô giống của trại trong app'] }),
      muc('Xét nghiệm bệnh của lô giống', evGiong.length > 0 && evGiong.every((e) => e.data?.xetNghiem === 'Đạt'), { batBuoc: evGiong.length > 0, thieu: evGiong.length ? ['Chưa có kết quả Đạt'] : ['Chưa có lô giống của trại trong app'] }),
    ],
    [
      tungHo('Loại thức ăn', nkCo('Cho ăn', 'thucAn'), tn),
      tungHo('Lượng thức ăn', nkCo('Cho ăn', 'luong'), tn),
      tungHo('Số lô thức ăn', nkCo('Cho ăn', 'soLoTA'), tn),
      tungHo('Thuốc, chế phẩm đã dùng (hoặc ghi rõ không dùng)', thuoc('tenSP'), tn),
      tungHo('Số lô, lượng dùng của thuốc, chế phẩm', thuoc('soLoSP', 'lieuLuong'), tn),
      tungHo('Ngày ngưng thuốc trước thu hoạch', thuoc('ngayNgung'), tn),
    ],
    [
      tungHo('Hình thức nuôi hoặc khai thác', (h) => co(h.thu?.data?.hinhThuc)),
      tungHo('Nhật ký nuôi', nkCo('Nhật ký nuôi'), tn),
      tungHo('Tiêu chuẩn nuôi', (h) => co(h.thu?.data?.tieuChuan), { ...tn, batBuoc: false }),
    ],
    [
      tungHo('Ngày thu hoạch, thu mua', (h) => h.thu),
      tungHo('Khối lượng', (h) => num(h.lot.kg) > 0),
      tungHo('Ao thu hoạch', (h) => co(h.thu?.data?.ao) || h.aoDK, tn),
      muc('Loại cua', evs.some((e) => co(e.data?.loai)), { batBuoc: false, thieu: ['Chưa khâu nào ghi'] }),
    ],
    [
      muc('Nơi đóng gói', oCo('Đóng thùng', 'coSo') || Object.values(lots).some((x) => co(x.packer)), { thieu: ['Khâu Đóng gói chưa ghi'], cho: dangCho('Đóng thùng', 'coSo') }),
      muc('Đóng thùng, số thùng', thung, { thieu: ['Lô chưa đóng thùng'], cho: dangCho('Đóng thùng') }),
      muc('Thời gian giữ cua tại vựa', oCo('Giữ cua tại vựa', 'ngayVao'), { batBuoc: coVua, thieu: [coVua ? 'Vựa chưa ghi' : 'Lô không qua vựa'] }),
      muc('Cách giữ cua tại vựa', oCo('Giữ cua tại vựa', 'cachGiu'), { batBuoc: coVua, thieu: [coVua ? 'Vựa chưa ghi' : 'Lô không qua vựa'] }),
      muc('Hóa chất dùng khi giữ cua (không dùng thì ghi Không)', oCo('Giữ cua tại vựa', 'hoaChat'), { batBuoc: coVua, thieu: [coVua ? 'Vựa chưa ghi' : 'Lô không qua vựa'] }),
    ],
    [
      muc('Kết quả kiểm tra chất lượng', viec('Kiểm tra chất lượng').some((e) => e.data?.chatLuong && e.data.chatLuong !== 'Chưa kiểm'), { thieu: ['Khâu Đóng gói chưa ghi'] }),
      muc('Số giấy chứng nhận kiểm dịch', oCo(['Kiểm dịch, chứng thư', 'Gắn giấy kiểm dịch'], 'soGiay'), { thieu: ['Chưa ghi'] }),
      muc('Số chứng thư', oCo('Kiểm dịch, chứng thư', 'soChungThu'), { batBuoc: xuat, thieu: [xuat ? 'Chưa ghi' : 'Cần khi xuất khẩu'] }),
      muc('Số phiếu kiểm nghiệm', oCo('Kiểm tra chất lượng', 'soPhieuKN'), { batBuoc: false, thieu: ['Ghi nếu có'] }),
      muc('Giấy chứng nhận của cơ sở', giayCoSo(D).length > 0, { batBuoc: false, thieu: ['Ghi nếu có'] }),
    ],
    [
      muc('Bên giao, bên nhận', evs.some((e) => co(e.data?.giaoCho)), { thieu: ['Chưa khâu nào ghi giao cho ai'] }),
      muc('Nơi đi, nơi đến', (oCo('Lấy hàng', 'diemDi') && oCo('Lấy hàng', 'diemDen')) || oCo('Gửi hàng tại sân bay', 'sanBayDi'), { thieu: ['Khâu Vận chuyển chưa ghi'] }),
      muc('Mã lô, mã thùng', co(l.code)),
      muc('Cửa khẩu xuất', oCo('Xuất khẩu', 'cuaKhau') || oCo(['Nhận tại cửa khẩu', 'Thông quan xuất'], 'cuaKhauXuat'), { batBuoc: xuat, thieu: [xuat ? 'Chưa ghi' : 'Cần khi xuất khẩu'] }),
      muc('Số container', oCo(['Xuất khẩu', 'Thông quan xuất'], 'container'), { batBuoc: xuat && !bay, thieu: [bay ? 'Đi đường hàng không, không cần' : xuat ? 'Chưa ghi' : 'Cần khi xuất khẩu'] }),
    ],
  ].map((ds, i) => {
    const thieu = ds.filter((m) => m.batBuoc && !m.dat).length;
    return { so: i + 1, ten: TEN_NHOM[i], trangThai: !thieu ? 'du' : ds.some((m) => m.dat) ? 'thieu' : 'chua', thieu, muc: ds };
  });
  return { maLo: l.code, ghiChu: GHI_CHU_BANG, du: nhom.filter((n) => n.trangThai === 'du').length, nhom };
}

// Giấy chứng nhận của các nơi lô hàng đã đi qua.
function giayCoSo(D) {
  const ids = new Set([...D.evs.map((e) => e.placeId), ...D.ho.map((h) => h.aoDK?.id)].filter(Boolean));
  return all("SELECT * FROM places WHERE certs IS NOT NULL").map(placeRow).filter((p) => ids.has(p.id)).flatMap((p) => (p.certs || []).map((c) => ({ p, c })));
}

// Gói dữ liệu 8 nhóm. Chỉ lấy đúng các ô liệt kê ở đây (không lấy cả lần ghi), nên giá, tiền, tọa độ,
// ô riêng, tên người ghi, ghi chú và ảnh không thể lọt vào gói.
export function goi8Nhom(lotId) {
  const D = gomDuLieu(lotId);
  if (!D) return null;
  const { l, lots, evs, ho, S, anc, desc } = D;
  // Hộ không đồng ý công khai: thay mã hộ bằng số thứ tự, các nhóm vẫn khớp được với nhau.
  const an = [...new Set(ho.map((h) => h.lot.maHo).filter((m) => hoAn().has(m)))];
  const bi = Object.fromEntries(an.map((m, i) => [m, `HO-AN-${i + 1}`]));
  const maHo = (m) => bi[m] || m;
  const che = (v) => {
    if (typeof v === 'string') { let x = v; for (const m of an) x = x.replace(new RegExp(`(^|[^\\p{L}\\p{N}-])${m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}-])`, 'giu'), `$1${bi[m]}`); return x; }
    return Array.isArray(v) ? v.map(che) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, che(x)])) : v;
  };
  const o = (e, ks) => Object.fromEntries(ks.filter((k) => co(e.data?.[k]) && !isPrivateField(e.role, k)).map((k) => [fieldLabel(e.role, k), e.data[k]]));
  const viec = (bang) => evs.filter((e) => bang[e.type]).map((e) => ({ maLo: lots[e.lotId]?.code || '', khau: stageName(e.role), viec: e.type, ngay: String(e.at).slice(0, 10), maDiaDiem: e.placeCode || '', ...o(e, bang[e.type]) }));
  const nk = (type, ks) => ho.flatMap((h) => h.nhatKy.filter((e) => e.type === type).map((e) => ({ maHo: maHo(h.lot.maHo), viec: type, ngay: String(e.at).slice(0, 10), ...o(e, ks) })))
    .filter((x, i, ds) => ds.findIndex((y) => JSON.stringify(y) === JSON.stringify(x)) === i);
  const giong = new Map();
  for (const h of ho) for (const g of h.giong) if (!giong.has(g.lot.id)) giong.set(g.lot.id, { lot: g.lot, hos: new Set() }), giong.get(g.lot.id).hos.add(maHo(h.lot.maHo)); else giong.get(g.lot.id).hos.add(maHo(h.lot.maHo));
  const evG = giong.size ? eventsOf([...giong.keys()]).filter((e) => e.type === 'Xuất giống' && e.confirmed) : [];
  const du = [
    { coSo: { ten: S.company || '', diaChi: S.address || '', maGS1: S.gln || '' },
      ho: ho.map((h) => ({ maHo: maHo(h.lot.maHo), xa: h.lot.xa || '', maAo: an.includes(h.lot.maHo) ? '' : h.aoDK?.code || '', maGS1: an.includes(h.lot.maHo) ? '' : h.aoDK?.gln || '', ...(h.thu ? o(h.thu, ['vungNuoi']) : {}) })) },
    { loGiong: evG.map((e) => ({ maLoGiong: giong.get(e.lotId)?.lot.code || '', hoDaTha: [...(giong.get(e.lotId)?.hos || [])].join(', '), ...o(e, ['maTrai', 'maLua', 'ngayXuat', 'soCon', 'giayTrai', 'hanGiay', 'kiemDich', 'xetNghiem', 'soXN', 'noiXN', 'coGiong']) })),
      thaGiong: nk('Thả giống', ['maLoGiong', 'ao', 'ngayTha', 'nguonGiong', 'soLuong']) },
    { thucAn: nk('Cho ăn', ['ao', 'thucAn', 'luong', 'soLoTA']), thuoc: nk('Dùng thuốc, chế phẩm', ['ao', 'loaiSP', 'tenSP', 'soLoSP', 'lieuLuong', 'ngayDung', 'ngayNgung']) },
    { nhatKy: nk('Nhật ký nuôi', ['ao', 'tinhTrang', 'viecLam', 'doMan', 'doPH', 'conChet']), cachNuoi: ho.filter((h) => h.thu).map((h) => ({ maHo: maHo(h.lot.maHo), ...o(h.thu, ['hinhThuc', 'tieuChuan', 'hanCN']) })) },
    { thuHoach: ho.map((h) => ({ maHo: maHo(h.lot.maHo), maLo: h.lot.code, ngay: String(h.thu?.at || h.lot.createdAt).slice(0, 10), kgThuHoach: h.lot.kg, kgTrongLoNay: h.kg, ...(h.thu ? o(h.thu, ['ao', 'size', 'loai']) : {}) })), ghiChu: D.uoc ? 'Số kg của từng hộ trong lô này có phần tính theo tỉ lệ, vì lô nguồn đã chia ra nhiều thùng.' : '' },
    { viec: viec({ 'Nhập vựa': ['vua', 'kg', 'loai', 'kgLoi', 'xuLyLoi'], 'Phân loại, buộc dây': ['phanLoai', 'kg', 'kgLoi', 'xuLyLoi'], 'Giữ cua tại vựa': ['ngayVao', 'ngayRa', 'cachGiu', 'hoaChat', 'nhietDo', 'giayVua', 'hanGiay'], 'Sơ chế': ['coSo', 'kgVao', 'kg', 'cachLam'], 'Chế biến': ['coSo', 'kgVao', 'kg', 'cachLam', 'hanDung'], 'Bảo quản': ['nhietDo', 'kho'], 'Đóng thùng': ['coSo', 'thung', 'kg', 'quyCach'] }) },
    { viec: viec({ 'Kiểm tra chất lượng': ['chatLuong', 'noiDungKiem', 'soPhieuKN', 'noiKN', 'ngayKN'], 'Kiểm dịch, chứng thư': ['soGiay', 'coQuan', 'ngayCap', 'soChungThu', 'hanGiay'], 'Gắn giấy kiểm dịch': ['soGiay', 'coQuan', 'ngayCap', 'kg'] }),
      giayCoSo: giayCoSo(D).map(({ p, c }) => { const kin = p.kind === 'ao' && an.includes(p.maHo); return { noi: p.kind === 'ao' ? `Ao hộ ${maHo(p.maHo) || ''}`.trim() : p.name, ten: c.ten, so: kin ? '' : c.so || '', noiCap: c.noiCap || '', hetHan: c.hetHan || '' }; }) },
    { viec: viec({ 'Lấy hàng': ['diemDi', 'diemDen', 'nhietDo'], 'Dừng giữa đường': ['nhietDo'], 'Đến nơi, giao hàng': ['giaoCho', 'nhietDo'], 'Gửi hàng tại sân bay': ['sanBayDi', 'sanBayDen', 'soKien'], 'Nhận hàng tại sân bay': ['sanBayDen', 'soKien', 'tinhTrang'], 'Giao khách trong nước': ['giaoCho', 'kg', 'thung'], 'Xuất khẩu': ['giaoCho', 'nuocNhap', 'cuaKhau', 'kg', 'thung', 'container'], 'Nhận tại cửa khẩu': ['cuaKhauXuat', 'kenh', 'kg'], 'Thông quan xuất': ['cuaKhauXuat', 'container'], 'Qua biên': ['cuaKhauNhap'], 'Nhận hàng': ['kg', 'tinhTrang'] }),
      maLo: [...anc, l.id, ...desc].map((i) => lots[i]).filter((x) => x && x.kind !== 'ho' && x.status !== 'huy').map((x) => ({ maLo: x.code, kg: x.kg, soThung: x.boxes || '', tuLo: parentsOf(x.id).map((p) => lots[p]?.code).filter(Boolean).join(', '), vaoLo: childrenOf(x.id).map((c) => lots[c]?.code).filter(Boolean).join(', ') })) },
  ];
  const bang = nhom8(lotId);
  return che({
    trangThai: 'BẢN NHÁP', ghiChu: GHI_CHU_GOI, canCu: GHI_CHU_BANG, taoLuc: nowIso(),
    maLo: l.code, sanPham: { ten: l.product || S.product || '', tenKhoaHoc: l.sci || S.sci || '', maHS: S.hs || '', maGS1: S.gtin || '', khoiLuongKg: curKg(l) },
    boRaNgoai: 'Giá, tiền hàng, tọa độ, ô riêng nội bộ, tên người ghi, biển số xe, số hợp đồng, số hóa đơn, ảnh.',
    nhom: du.map((d, i) => ({ so: i + 1, ten: TEN_NHOM[i], tinhTrang: { du: 'đủ', thieu: 'thiếu', chua: 'chưa có' }[bang.nhom[i].trangThai], conThieu: bang.nhom[i].muc.filter((m) => m.batBuoc && !m.dat).map((m) => m.ten), duLieu: d })),
  });
}

// Gói 8 nhóm dạng bảng: mỗi dòng một ô.
export function csv8Nhom(g) {
  // Chữ bắt đầu bằng dấu = + - @ thì thêm dấu nháy để bảng tính không hiểu thành công thức.
  const q = (v) => { const t = String(v ?? ''); return '"' + (/^[=+\-@\t\r]/.test(t) && !/^-?\d+([.,]\d+)?$/.test(t) ? "'" + t : t).replace(/"/g, '""') + '"'; };
  const rows = [['BẢN NHÁP', g.ghiChu], ['Mã lô', g.maLo], [], ['Nhóm', 'Tên nhóm', 'Tình trạng', 'Phần', 'Dòng', 'Ô', 'Giá trị']];
  for (const n of g.nhom) {
    let coDong = false;
    for (const [phan, v] of Object.entries(n.duLieu)) {
      if (typeof v === 'string') { if (v) rows.push([n.so, n.ten, n.tinhTrang, phan, '', '', v]); continue; }
      (Array.isArray(v) ? v : [v]).forEach((x, i) => { for (const [k, y] of Object.entries(x)) if (co(y)) { coDong = true; rows.push([n.so, n.ten, n.tinhTrang, phan, i + 1, k, y]); } });
    }
    if (!coDong) rows.push([n.so, n.ten, n.tinhTrang, '', '', '', 'Chưa có dữ liệu']);
  }
  return rows.map((r) => r.map(q).join(',')).join('\r\n');
}
