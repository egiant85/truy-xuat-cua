// Nhập, xuất Excel (.xlsx) cho phiếu ngày và báo cáo.
import ExcelJS from 'exceljs';
import { all, lotRow, eventRow } from './db.js';
import { stageName, fieldLabel, isPrivateField } from './stages.js';
import { num, round } from './util.js';

const head = (ws, cols) => {
  ws.columns = cols.map(([header, key, width]) => ({ header, key, width: width || 16 }));
  ws.getRow(1).font = { bold: true };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDDEFEA' } };
  ws.views = [{ state: 'frozen', ySplit: 1 }];
};

export async function phieuTemplate(P) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Truy xuất cua';
  const info = wb.addWorksheet('Thông tin');
  head(info, [['Mục', 'k', 22], ['Giá trị', 'v', 30]]);
  info.addRows([
    { k: 'Ngày (dd/mm/yyyy)', v: P?.date ? P.date.split('-').reverse().join('/') : '' },
    { k: 'Lái gom', v: P?.lai || '' },
    { k: 'Đại lý đóng thùng', v: P?.daiLy || '' },
    { k: 'Giờ đóng thùng', v: P?.gioDong || '12:00' },
    { k: 'Khách mua', v: P?.khach || '' },
    { k: 'Giờ giao', v: P?.gioGiao || '14:00' },
    { k: 'Giá mua chung (đồng/kg)', v: num(P?.giaMua) ?? '' },
    { k: 'Mua hộ cho (bỏ trống nếu lái tự mua)', v: P?.muaHo || '' },
    { k: 'Hoa hồng của lái (đồng/kg hoặc %)', v: P?.hoaHong || '' },
    { k: 'Thị trường (trong nước / xuất khẩu)', v: P?.thiTruong === 'xuat-khau' ? 'xuất khẩu' : 'trong nước' },
    { k: 'Giá bán cho 1 kg', v: num(P?.giaBan) ?? '' },
    { k: 'Loại tiền bán (VND, USD…)', v: P?.thiTruong === 'xuat-khau' ? P?.loaiTien || 'VND' : 'VND' },
    { k: 'Tỉ giá (đồng cho 1 đơn vị)', v: num(P?.tiGia) ?? '' },
    { k: 'Khách trả tiền (nợ / đủ)', v: P?.traBan === 'du' ? 'đủ' : 'nợ' },
    { k: 'Nước nhập khẩu', v: P?.nuocNhap || '' },
    { k: 'Cửa khẩu xuất', v: P?.cuaKhau || '' },
  ]);
  const thu = wb.addWorksheet('Thu mua');
  head(thu, [['Dòng', 'n', 7], ['Mã hộ', 'maHo', 14], ['Xã', 'xa', 18], ['Kg', 'kg', 10], ['Giờ', 'gio', 9], ['Giá (đồng/kg)', 'gia', 14], ['Trả hộ (đủ / nợ)', 'tra', 16]]);
  const rows = P?.thu?.length ? P.thu : [{ maHo: 'H001', xa: 'Xã A', kg: 9.9, gio: '08:00', gia: '', tra: 'du' }];
  rows.forEach((r, i) => thu.addRow({ n: i + 1, maHo: r.maHo, xa: r.xa, kg: num(r.kg) ?? r.kg, gio: r.gio, gia: num(r.gia) ?? '', tra: r.tra === 'no' ? 'nợ' : 'đủ' }));
  const dong = wb.addWorksheet('Đóng thùng');
  head(dong, [['Thùng', 'n', 8], ['Lấy từ dòng (ví dụ 1-3 hoặc 1,4)', 'tu', 32], ['Kg (để trống = tổng các dòng)', 'kg', 28]]);
  const ds = P?.dong?.length ? P.dong : [{ tu: '1', kg: '' }];
  ds.forEach((r, i) => dong.addRow({ n: i + 1, tu: r.tu, kg: num(r.kg) ?? '' }));
  const hd = wb.addWorksheet('Hướng dẫn');
  hd.getColumn(1).width = 100;
  [
    'Phiếu ngày: mỗi lần cân mua tại hộ ghi một dòng ở trang "Thu mua" (mã hộ, xã, kg, giờ).',
    'Không ghi họ tên, số căn cước, số điện thoại của hộ vào tệp này.',
    'Cột "Giá" và "Trả hộ" là thông tin nội bộ để tính tiền hàng, công nợ; không hiện trên trang công khai. Để trống cột Giá thì dùng "Giá mua chung" ở trang Thông tin; cả hai trống thì phiếu chỉ lưu khối lượng.',
    'Mua bán trong nước chỉ dùng tiền Việt. Chỉ khi thị trường là xuất khẩu mới điền loại tiền khác và tỉ giá (số đồng cho 1 đơn vị).',
    'Trang "Đóng thùng": mỗi thùng một dòng, cột "Lấy từ dòng" ghi số dòng thu mua góp vào thùng.',
    'Điền xong, vào app mục Phiếu ngày, bấm "Nhập từ Excel" và chọn tệp này. Kiểm tra lại rồi bấm Lưu.',
  ].forEach((t) => hd.addRow([t]));
  return wb.xlsx.writeBuffer();
}

const cellText = (c) => {
  const v = c?.value;
  if (v == null) return '';
  if (v instanceof Date) return v.toISOString();
  if (typeof v === 'object') return String(v.text ?? v.result ?? v.richText?.map((x) => x.text).join('') ?? '');
  return String(v);
};
const timeText = (c) => {
  const v = c?.value;
  if (v instanceof Date) return `${String(v.getUTCHours()).padStart(2, '0')}:${String(v.getUTCMinutes()).padStart(2, '0')}`;
  if (typeof v === 'number' && v < 1) { const m = Math.round(v * 1440); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }
  const s = cellText(c).trim();
  const m = s.match(/^(\d{1,2})[:h.](\d{2})/);
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : '';
};
const dateText = (c) => {
  const v = c?.value;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const s = cellText(c).trim();
  let m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  m = s.match(/^(\d{4})-(\d\d)-(\d\d)/);
  return m ? m[0] : '';
};

// Đọc tệp Excel phiếu ngày. Chấp nhận tệp mẫu của app, hoặc tệp 1 trang 4 cột (mã hộ, xã, kg, giờ).
export async function readPhieu(buf) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  const P = { date: '', lai: '', daiLy: '', gioDong: '12:00', khach: '', gioGiao: '14:00', giaMua: '', muaHo: '', hoaHong: '', thiTruong: 'trong-nuoc', giaBan: '', loaiTien: 'VND', tiGia: '', traBan: 'no', nuocNhap: '', cuaKhau: '', thu: [], dong: [] };
  const numText = (c) => { const x = num(cellText(c)); return x == null ? '' : String(x); };
  const info = wb.getWorksheet('Thông tin');
  if (info) {
    info.eachRow((row, i) => {
      if (i === 1) return;
      const k = cellText(row.getCell(1)).toLowerCase();
      const c = row.getCell(2);
      if (k.startsWith('ngày')) P.date = dateText(c);
      else if (k.startsWith('lái')) P.lai = cellText(c).trim();
      else if (k.startsWith('đại lý')) P.daiLy = cellText(c).trim();
      else if (k.startsWith('giờ đóng')) P.gioDong = timeText(c) || '12:00';
      else if (k.startsWith('khách trả')) P.traBan = /đủ/i.test(cellText(c)) ? 'du' : 'no';
      else if (k.startsWith('khách')) P.khach = cellText(c).trim();
      else if (k.startsWith('giờ giao')) P.gioGiao = timeText(c) || '14:00';
      else if (k.startsWith('giá mua')) P.giaMua = numText(c);
      else if (k.startsWith('mua hộ')) P.muaHo = cellText(c).trim();
      // Ô gõ 2% trong Excel được lưu là số 0,02 kèm định dạng phần trăm: đổi lại thành "2%".
      else if (k.startsWith('hoa hồng')) P.hoaHong = typeof c.value === 'number' && /%/.test(c.numFmt || '') ? `${round(c.value * 100, 2)}%` : cellText(c).trim();
      else if (k.startsWith('thị trường')) P.thiTruong = /xuất/i.test(cellText(c)) ? 'xuat-khau' : 'trong-nuoc';
      else if (k.startsWith('giá bán')) P.giaBan = numText(c);
      else if (k.startsWith('loại tiền')) P.loaiTien = cellText(c).trim().toUpperCase().slice(0, 3) || 'VND';
      else if (k.startsWith('tỉ giá')) P.tiGia = numText(c);
      else if (k.startsWith('nước nhập')) P.nuocNhap = cellText(c).trim();
      else if (k.startsWith('cửa khẩu')) P.cuaKhau = cellText(c).trim();
    });
  }
  const thu = wb.getWorksheet('Thu mua') || wb.worksheets[0];
  // Tìm cột theo tiêu đề; không có tiêu đề thì theo thứ tự mã hộ, xã, kg, giờ.
  let col = { maHo: 1, xa: 2, kg: 3, gio: 4 }, start = 1;
  const h = thu.getRow(1);
  const titles = [];
  h.eachCell((c, i) => { titles[i] = cellText(c).toLowerCase().trim(); });
  if (titles.some((t) => t && /mã hộ|kg/.test(t))) {
    start = 2;
    col = {};
    titles.forEach((t, i) => {
      if (!t) return;
      if (/mã hộ/.test(t)) col.maHo = i; else if (/^xã/.test(t)) col.xa = i; else if (/^kg|khối lượng/.test(t)) col.kg = i; else if (/^giờ/.test(t)) col.gio = i; else if (/^giá/.test(t)) col.gia = i; else if (/^trả/.test(t)) col.tra = i;
    });
  }
  thu.eachRow((row, i) => {
    if (i < start) return;
    const maHo = cellText(row.getCell(col.maHo || 1)).trim().toUpperCase();
    const kg = num(cellText(row.getCell(col.kg || 3)));
    if (!maHo && kg == null) return;
    P.thu.push({ maHo, xa: col.xa ? cellText(row.getCell(col.xa)).trim() : '', kg: kg == null ? '' : String(kg), gio: col.gio ? timeText(row.getCell(col.gio)) || '08:00' : '08:00', gia: col.gia ? numText(row.getCell(col.gia)) : '', tra: col.tra && /nợ/i.test(cellText(row.getCell(col.tra))) ? 'no' : 'du' });
  });
  const dong = wb.getWorksheet('Đóng thùng');
  if (dong) dong.eachRow((row, i) => {
    if (i === 1) return;
    const tu = cellText(row.getCell(2)).trim();
    if (!tu) return;
    const kg = num(cellText(row.getCell(3)));
    P.dong.push({ tu, kg: kg == null ? '' : String(kg) });
  });
  if (!P.dong.length) P.dong = P.thu.map((_, i) => ({ tu: String(i + 1), kg: '' }));
  return P;
}

export async function phieuResult(ph) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Thùng');
  head(ws, [['Mã thùng', 'code', 30], ['Kg', 'kg', 10], ['Lấy từ hộ', 'ho', 50]]);
  const lots = all('SELECT * FROM lots WHERE phieu_id=? ORDER BY code', ph.id).map(lotRow);
  const byId = Object.fromEntries(lots.map((l) => [l.id, l]));
  for (const l of lots.filter((x) => x.kind === 'thung')) {
    const ps = all('SELECT parent FROM lot_links WHERE child=?', l.id).map((r) => byId[r.parent]).filter(Boolean);
    ws.addRow({ code: l.code, kg: l.kg, ho: ps.map((p) => `${p.maHo} (${p.kg} kg)`).join(', ') });
  }
  const x = lots.find((l) => l.kind === 'xuat');
  if (x) ws.addRow({ code: `Lô giao khách: ${x.code}`, kg: x.kg, ho: x.buyer });
  return wb.xlsx.writeBuffer();
}

export async function exportEvents({ from, to }) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Sự kiện');
  head(ws, [['Thời gian', 'at', 20], ['Mã lô', 'code', 26], ['Khâu', 'stage', 18], ['Việc', 'type', 20], ['Mã địa điểm', 'pc', 16], ['Địa điểm', 'place', 22], ['Vĩ độ', 'lat', 11], ['Kinh độ', 'lng', 11], ['Người ghi', 'by', 18], ['Đã xác nhận', 'ok', 12], ['Dữ liệu', 'data', 60]]);
  const rows = all(`SELECT e.*, l.code AS lot_code FROM events e LEFT JOIN lots l ON l.id=e.lot_id WHERE e.void=0 AND e.at>=? AND e.at<=? ORDER BY e.at`, from, to);
  for (const r of rows) {
    const e = eventRow(r);
    ws.addRow({ at: e.at, code: r.lot_code || (e.maHo ? `Nhật ký hộ ${e.maHo}` : ''), stage: stageName(e.role), type: e.type, pc: e.placeCode, place: e.place, lat: e.lat, lng: e.lng, by: e.by, ok: e.confirmed ? 'có' : 'chưa', data: Object.entries(e.data).filter(([k]) => !isPrivateField(e.role, k)).map(([k, v]) => `${fieldLabel(e.role, k)}: ${v}`).join('; ') });
  }
  const ls = wb.addWorksheet('Lô');
  head(ls, [['Mã', 'code', 26], ['Loại', 'kind', 10], ['Kg', 'kg', 10], ['Mã hộ', 'maHo', 12], ['Xã', 'xa', 16], ['Khách mua', 'buyer', 20], ['Đại lý đóng thùng', 'packer', 20], ['Trạng thái', 'status', 14], ['Tạo lúc', 'createdAt', 20]]);
  for (const l of all('SELECT * FROM lots WHERE created_at>=? AND created_at<=? ORDER BY created_at', from, to).map(lotRow)) ls.addRow(l);
  return wb.xlsx.writeBuffer();
}
