// Các khâu của chuỗi và ô dữ liệu của từng khâu.
// Muốn dùng app cho sản phẩm khác (ví dụ trái cây: vườn trồng → thu hoạch → đóng gói…)
// thì sửa tệp này: đổi tên khâu, tên việc, ô dữ liệu. Mã khâu (id) nên giữ ổn định.
//
// Kiểu ô: t = chữ, n = số, d = ngày, s = chọn (opts).
// pub: true  → được hiện trên trang công khai khi quét tem.
// priv: true → không bao giờ hiện công khai, không đưa vào tệp nạp cổng (ví dụ giá mua).
// diary: true ở việc → ghi vào nhật ký ao, không gắn với lô hàng.
// sug: [...] → gợi ý khi gõ; mem: true → máy nhớ các giá trị đã gõ để chọn lại.
// opt: true ở việc → việc không bắt buộc, app không tự chọn sẵn khi gợi ý việc kế tiếp.
// part: true ở việc → bán lẻ từng phần: ô kg là số kg bán lần này, không phải cân lại cả thùng.
//   App cộng dồn các lần bán, không cho vượt số kg của thùng.
// giong: true ở việc → tạo lô cua giống: tính bằng số con, không có kg, không gộp, không đóng thùng.
//   Hộ nuôi quét mã lô giống ở việc "Thả giống"; app truy từ lô thu hoạch về trại giống qua nhật ký ao.
// scan: true ở ô → ô có nút quét mã QR.
// han: '<ô tên giấy>' ở ô ngày → ngày hết hạn của giấy đó; app báo công ty khi hết hạn hoặc còn dưới 30 ngày.
// more: true ở ô → ô phụ, app gom vào mục "Ghi thêm (không bắt buộc)" để màn hình ghi chỉ còn vài ô chính.
// money ở việc → việc mua bán, app tự thêm ô giá, thành tiền, trả tiền (xem MONEY bên dưới).
//   side 'mua': người ghi là người nhận hàng, trả tiền cho bên giao (party).
//   side 'ban': người ghi giao hàng cho khách (party), khách trả tiền.
//   fx: true → được chọn loại tiền và tỉ giá (khâu xuất nhập khẩu). Không có fx → chỉ tiền Việt.
//   agent: true → người ghi được chọn "Mua hộ bên khác": bên nhờ mua là bên trả tiền hàng,
//     người ghi chỉ trả thay và được hoa hồng (đồng/kg hoặc phần trăm tiền hàng).

const F = (k, label, o = {}) => ({ k, label, type: 't', ...o });
export const LOAI_CUA = ['Cua gạch', 'Cua thịt', 'Cua y', 'Cua cốm', 'Lẫn loại'];
const LOAI = () => F('loai', 'Loại cua', { type: 's', opts: LOAI_CUA, pub: true });
// Hàng loại ra khi nhận, khi phân loại: kg không đạt (chết, yếu, sai cỡ) và cách xử lý.
// Ô "Khối lượng" của lần ghi là phần hàng đạt, không gồm kg loại ra.
export const XU_LY_LOI = ['Trả lại bên giao', 'Bán loại hai', 'Hủy bỏ', 'Khác'];
const LOI = (more = true) => [
  F('kgLoi', 'Kg loại ra (chết, yếu, không đạt)', { type: 'n', more }),
  F('xuLyLoi', 'Hàng loại ra xử lý thế nào', { type: 's', opts: XU_LY_LOI, more: true }),
];
// Kết quả kiểm tra dùng chung cho trại giống, đóng gói.
export const KQ_KIEM = ['Đạt', 'Không đạt', 'Chưa kiểm'];
export const TIEU_CHUAN = ['VietGAP', 'GlobalG.A.P.', 'ASC', 'BAP', 'Hữu cơ', 'Chưa có'];
// Ghi rõ là vụ nuôi không dùng thuốc, để bảng 8 nhóm dữ liệu không báo thiếu.
export const KHONG_THUOC = 'Vụ này không dùng thuốc';
const SAN_BAY = ['Tân Sơn Nhất (TP.HCM)', 'Nội Bài (Hà Nội)', 'Đà Nẵng', 'Cần Thơ', 'Cà Mau'];

export const STAGES = [
  {
    id: 'giong', name: 'Trại giống', short: 'Giống', icon: 'giong',
    desc: 'Xuất cua giống cho hộ nuôi, ghi lứa giống và giấy tờ',
    canCreate: true, needsApproval: true,
    evs: [
      { name: 'Xuất giống', creates: true, giong: true, f: [
        F('maTrai', 'Mã trại giống', { pub: true, req: true, mem: true }),
        F('maLua', 'Mã lứa giống', { pub: true, req: true }),
        F('ngayXuat', 'Ngày xuất giống', { type: 'd', pub: true, req: true }),
        F('soCon', 'Số con giống', { type: 'n', pub: true, req: true }),
        F('giayTrai', 'Giấy của trại (tên giấy, số giấy)', { pub: true, mem: true }),
        F('hanGiay', 'Giấy của trại có hạn đến', { type: 'd', pub: true, han: 'giayTrai' }),
        F('kiemDich', 'Số giấy kiểm dịch giống', { pub: true }),
        F('xetNghiem', 'Xét nghiệm bệnh', { type: 's', opts: KQ_KIEM, pub: true }),
        F('soXN', 'Số phiếu xét nghiệm', { pub: true, more: true }),
        F('noiXN', 'Nơi xét nghiệm', { pub: true, mem: true, more: true }),
        F('coGiong', 'Cỡ giống', { pub: true, mem: true, more: true }),
      ] },
    ],
  },
  {
    id: 'ho', name: 'Hộ nuôi', short: 'Nuôi', icon: 'ao',
    desc: 'Nuôi, khai thác, thu hoạch tại ao',
    canCreate: true, needsApproval: true,
    evs: [
      { name: 'Thu hoạch', creates: true, f: [
        F('maHo', 'Mã hộ nuôi', { pub: true, req: true }),
        F('ao', 'Ao (mã ao, diện tích)', { pub: true, more: true }),
        F('kg', 'Khối lượng (kg)', { type: 'n', pub: true, req: true }),
        F('size', 'Cỡ cua (con/kg)', { pub: true, more: true }),
        LOAI(),
        F('hinhThuc', 'Hình thức', { type: 's', opts: ['Nuôi', 'Nuôi kết hợp rừng', 'Khai thác tự nhiên'], pub: true, more: true }),
        F('banCho', 'Bán cho (lái, đại lý)', { mem: true, more: true }),
        F('vungNuoi', 'Mã vùng nuôi (nếu có)', { pub: true, more: true }),
        F('tieuChuan', 'Tiêu chuẩn nuôi (nếu có)', { pub: true, sug: TIEU_CHUAN, mem: true, more: true }),
        F('hanCN', 'Giấy chứng nhận tiêu chuẩn có hạn đến', { type: 'd', pub: true, more: true, han: 'tieuChuan' }),
      ] },
      { name: 'Cho ăn', diary: true, f: [
        F('ao', 'Ao', { pub: true }),
        F('thucAn', 'Loại thức ăn', { pub: true, mem: true }),
        F('luong', 'Lượng (kg)', { type: 'n' }),
        F('soLoTA', 'Số lô thức ăn (in trên bao)', { mem: true }),
      ] },
      { name: 'Thả giống', diary: true, f: [
        F('maLoGiong', 'Mã lô giống (quét tem của trại)', { pub: true, scan: true }),
        F('ao', 'Ao', { pub: true }),
        F('ngayTha', 'Ngày thả', { type: 'd', pub: true }),
        F('nguonGiong', 'Nguồn giống (cơ sở giống)', { pub: true }),
        F('soLuong', 'Số lượng con', { type: 'n', pub: true }),
      ] },
      { name: 'Dùng thuốc, chế phẩm', diary: true, f: [
        F('ao', 'Ao', { pub: true }),
        F('tenSP', 'Tên thuốc, chế phẩm', { pub: true }),
        F('soLoSP', 'Số lô (in trên bao bì)'),
        F('lieuLuong', 'Liều lượng, lượng dùng'),
        F('ngayDung', 'Ngày dùng', { type: 'd', pub: true }),
        F('ngayNgung', 'Ngày ngưng dùng trước thu hoạch', { type: 'd', pub: true }),
        F('loaiSP', 'Loại', { type: 's', opts: ['Thuốc', 'Chế phẩm sinh học', 'Hóa chất xử lý ao', KHONG_THUOC], pub: true }),
      ] },
      { name: 'Nhật ký nuôi', diary: true, f: [
        F('ao', 'Ao', { pub: true }),
        F('tinhTrang', 'Tình trạng cua', { type: 's', opts: ['Khỏe', 'Có con yếu', 'Có con chết'], pub: true }),
        F('viecLam', 'Việc đã làm (thay nước, vệ sinh ao…)', { pub: true, sug: ['Thay nước', 'Vệ sinh ao', 'Kiểm tra cua', 'San ao'], mem: true }),
        F('doMan', 'Độ mặn (phần nghìn)', { type: 'n', pub: true, more: true }),
        F('doPH', 'Độ pH', { type: 'n', pub: true, more: true }),
        F('conChet', 'Số con chết', { type: 'n', more: true }),
      ] },
    ],
  },
  {
    id: 'lai', name: 'Thương lái', short: 'Lái', icon: 'can',
    desc: 'Cân mua tại ao, ghi mã hộ và số kg',
    canCreate: true, canMerge: true, needsApproval: true,
    evs: [
      { name: 'Mua tại ao', creates: true, money: { side: 'mua', party: 'tuHo', prefix: 'Hộ ', agent: true }, f: [
        F('tuHo', 'Mua từ hộ (mã hộ)', { req: true, pub: true }),
        F('kg', 'Khối lượng (kg)', { type: 'n', pub: true, req: true }),
        LOAI(),
        F('maLai', 'Mã thương lái', { mem: true, more: true }),
        F('xe', 'Phương tiện', { mem: true, more: true }),
      ] },
      { name: 'Giao cho điểm gom', f: [
        F('giaoCho', 'Giao cho', { req: true, mem: true }),
        F('kg', 'Khối lượng (kg)', { type: 'n', pub: true }),
      ] },
    ],
  },
  {
    id: 'gom', name: 'Thu gom', short: 'Gom', icon: 'gom',
    desc: 'Điểm gom nhận cua từ lái, từ hộ',
    canCreate: true, canMerge: true,
    evs: [
      { name: 'Nhận gom', creates: true, money: { side: 'mua', party: 'nhanTu', agent: true }, f: [
        F('nhanTu', 'Nhận từ (lái, hộ)', { req: true, mem: true }),
        F('diem', 'Điểm gom', { pub: true, mem: true, more: true }),
        F('kg', 'Khối lượng (kg)', { type: 'n', pub: true, req: true }),
        LOAI(),
        F('soHo', 'Số hộ trong lô', { type: 'n', pub: true, more: true }),
        F('tinhTrang', 'Tình trạng', { type: 's', opts: ['Sống khỏe', 'Có con yếu', 'Có con chết'], pub: true, more: true }),
        ...LOI(),
      ] },
      { name: 'Giao cho vựa', f: [
        F('giaoCho', 'Giao cho', { req: true, mem: true }),
        F('kg', 'Khối lượng (kg)', { type: 'n', pub: true }),
      ] },
    ],
  },
  {
    id: 'vua', name: 'Đại lý, vựa', short: 'Vựa', icon: 'vua',
    desc: 'Nhập vựa, phân loại, buộc dây, giao công ty',
    canCreate: true, canMerge: true, canBox: true,
    evs: [
      { name: 'Nhập vựa', creates: true, money: { side: 'mua', party: 'nhanTu', agent: true }, f: [
        F('nhanTu', 'Nhận từ', { req: true, mem: true }),
        F('vua', 'Tên vựa, đại lý', { pub: true, mem: true, more: true }),
        F('kg', 'Khối lượng (kg)', { type: 'n', pub: true, req: true }),
        LOAI(),
        F('toKhai', 'Số tờ khai xuất xứ nguyên liệu', { more: true }),
        F('kgKeKhai', 'Kg kê khai trên tờ khai', { type: 'n', more: true }),
        ...LOI(),
      ] },
      { name: 'Phân loại, buộc dây', f: [
        F('phanLoai', 'Phân loại cỡ', { pub: true }),
        F('kg', 'Khối lượng sau phân loại (kg)', { type: 'n', pub: true }),
        ...LOI(false),
      ] },
      { name: 'Giữ cua tại vựa', opt: true, f: [
        F('ngayVao', 'Bắt đầu giữ từ ngày', { type: 'd', pub: true, req: true }),
        F('ngayRa', 'Giữ đến ngày', { type: 'd', pub: true }),
        F('cachGiu', 'Cách giữ', { type: 's', opts: ['Giữ khô, phun ẩm', 'Thả bể nước', 'Kho mát', 'Khác'], pub: true }),
        F('hoaChat', 'Hóa chất, chất xử lý đã dùng (không dùng thì ghi Không)', { pub: true, sug: ['Không'], mem: true }),
        F('nhietDo', 'Nhiệt độ nơi giữ (°C)', { type: 'n', pub: true, more: true }),
        F('giayVua', 'Giấy của vựa (tên giấy, số giấy)', { pub: true, mem: true, more: true }),
        F('hanGiay', 'Giấy của vựa có hạn đến', { type: 'd', pub: true, more: true, han: 'giayVua' }),
      ] },
      { name: 'Giao cho công ty', f: [
        F('giaoCho', 'Giao cho', { req: true, mem: true }),
        F('kg', 'Khối lượng (kg)', { type: 'n', pub: true }),
      ] },
    ],
  },
  {
    id: 'cb', name: 'Sơ chế, chế biến', short: 'Chế biến', icon: 'cb',
    desc: 'Sơ chế, chế biến, bảo quản (nếu có)',
    canCreate: true, canMerge: true, canBox: true,
    evs: [
      { name: 'Sơ chế', f: [
        F('coSo', 'Cơ sở, mã cơ sở', { pub: true }),
        F('kgVao', 'Kg vào', { type: 'n' }),
        F('kg', 'Kg ra', { type: 'n', pub: true }),
        F('cachLam', 'Cách sơ chế', { pub: true }),
      ] },
      { name: 'Chế biến', f: [
        F('coSo', 'Cơ sở, mã cơ sở', { pub: true }),
        F('kgVao', 'Kg vào', { type: 'n' }),
        F('kg', 'Kg thành phẩm', { type: 'n', pub: true }),
        F('cachLam', 'Sản phẩm, cách chế biến', { pub: true }),
        F('hanDung', 'Hạn sử dụng', { type: 'd', pub: true }),
      ] },
      { name: 'Bảo quản', f: [
        F('nhietDo', 'Nhiệt độ (°C)', { type: 'n', pub: true }),
        F('kho', 'Kho', { pub: true }),
      ] },
    ],
  },
  {
    id: 'goi', name: 'Đóng gói', short: 'Đóng gói', icon: 'thung',
    desc: 'Đóng thùng xốp, dán tem QR từng thùng',
    canCreate: true, canMerge: true, canBox: true,
    evs: [
      { name: 'Đóng thùng', f: [
        F('coSo', 'Cơ sở đóng gói, mã cơ sở', { pub: true, mem: true }),
        F('thung', 'Số thùng', { type: 'n', pub: true }),
        F('kg', 'Khối lượng tịnh (kg)', { type: 'n', pub: true }),
        F('kgBi', 'Cả bì (kg)', { type: 'n', more: true }),
        F('quyCach', 'Quy cách thùng', { pub: true, more: true }),
        ...LOI(),
      ] },
      { name: 'Dán nhãn', f: [
        F('nhan', 'Mã in trên thùng'),
      ] },
      { name: 'Kiểm tra chất lượng', opt: true, f: [
        F('chatLuong', 'Kết quả kiểm tra', { type: 's', opts: KQ_KIEM, pub: true, req: true }),
        F('noiDungKiem', 'Đã kiểm những gì', { pub: true, sug: ['Cua sống khỏe, đủ càng', 'Sạch bùn, buộc dây chắc', 'Đúng cỡ, đúng loại'], mem: true }),
        F('soPhieuKN', 'Số phiếu kiểm nghiệm (nếu có)', { pub: true, more: true }),
        F('noiKN', 'Nơi kiểm nghiệm', { pub: true, mem: true, more: true }),
        F('ngayKN', 'Ngày kiểm nghiệm', { type: 'd', pub: true, more: true }),
      ] },
      { name: 'Kiểm dịch, chứng thư', opt: true, f: [
        F('soGiay', 'Số giấy chứng nhận kiểm dịch', { pub: true }),
        F('coQuan', 'Cơ quan cấp', { pub: true, mem: true }),
        F('ngayCap', 'Ngày cấp', { type: 'd', pub: true }),
        F('soChungThu', 'Số chứng thư (nếu có)', { pub: true }),
        F('hanGiay', 'Chứng thư có hạn đến', { type: 'd', pub: true, han: 'soChungThu' }),
      ] },
    ],
  },
  {
    id: 'xe', name: 'Vận chuyển', short: 'Xe', icon: 'xe',
    desc: 'Quét tem thùng khi lấy hàng, dừng, đến nơi',
    batch: true,
    evs: [
      { name: 'Lấy hàng', f: [
        F('bienSo', 'Biển số xe', { mem: true }),
        F('diemDi', 'Đi từ', { pub: true, mem: true }),
        F('diemDen', 'Đến', { pub: true, mem: true }),
        F('nhietDo', 'Nhiệt độ thùng (°C)', { type: 'n', pub: true, more: true }),
        F('niemPhong', 'Số niêm phong', { more: true }),
      ] },
      { name: 'Dừng giữa đường', opt: true, f: [
        F('lyDo', 'Lý do dừng'),
        F('nhietDo', 'Nhiệt độ thùng (°C)', { type: 'n', pub: true }),
      ] },
      { name: 'Đến nơi, giao hàng', f: [
        F('giaoCho', 'Giao cho', { req: true, mem: true }),
        F('nhietDo', 'Nhiệt độ thùng (°C)', { type: 'n', pub: true, more: true }),
        F('niemPhong', 'Số niêm phong', { more: true }),
      ] },
    ],
  },
  {
    id: 'bay', name: 'Vận chuyển hàng không', short: 'Sân bay', icon: 'bay',
    desc: 'Quét tem thùng khi gửi hàng và nhận hàng tại sân bay',
    batch: true,
    evs: [
      { name: 'Gửi hàng tại sân bay', f: [
        F('sanBayDi', 'Sân bay đi', { pub: true, sug: SAN_BAY, mem: true }),
        F('sanBayDen', 'Sân bay đến', { pub: true, sug: SAN_BAY, mem: true }),
        F('chuyenBay', 'Chuyến bay', { mem: true }),
        F('vanDon', 'Số vận đơn hàng không'),
        F('soKien', 'Số kiện gửi', { type: 'n', pub: true }),
      ] },
      { name: 'Nhận hàng tại sân bay', f: [
        F('sanBayDen', 'Sân bay nhận', { pub: true, sug: SAN_BAY, mem: true }),
        F('soKien', 'Số kiện nhận', { type: 'n', pub: true }),
        F('tinhTrang', 'Tình trạng khi nhận', { type: 's', opts: ['Nguyên vẹn', 'Có kiện móp, ướt', 'Thiếu kiện'], pub: true }),
      ] },
    ],
  },
  {
    id: 'xk', name: 'Xưởng tập kết, công ty', short: 'Công ty', icon: 'xk',
    desc: 'Nhận hàng, kiểm hàng, giấy kiểm dịch, chứng từ, giao khách trong nước hoặc xuất khẩu',
    canCreate: true, canMerge: true, canBox: true, batch: true,
    evs: [
      { name: 'Nhận hàng, kiểm hàng', money: { side: 'mua', party: 'nhanTu' }, f: [
        F('nhanTu', 'Nhận từ', { req: true, mem: true }),
        F('kg', 'Khối lượng tịnh (kg)', { type: 'n', pub: true }),
        F('tinhTrang', 'Tình trạng', { type: 's', opts: ['Sống khỏe', 'Có con yếu', 'Có con chết'], pub: true }),
        F('conChet', 'Số con chết', { type: 'n' }),
        ...LOI(false),
        F('maNoiBo', 'Mã nội bộ của công ty', { more: true }),
        LOAI(),
      ] },
      { name: 'Gắn giấy kiểm dịch', f: [
        F('soGiay', 'Số giấy chứng nhận kiểm dịch', { req: true, pub: true }),
        F('coQuan', 'Cơ quan cấp', { pub: true, mem: true }),
        F('ngayCap', 'Ngày cấp', { type: 'd', pub: true }),
        F('kg', 'Khối lượng trên giấy (kg)', { type: 'n', pub: true }),
      ] },
      { name: 'Lập chứng từ', f: [
        F('hopDong', 'Số hợp đồng'),
        F('invoice', 'Số hóa đơn thương mại'),
        F('hs', 'Mã HS', { pub: true }),
        F('kg', 'Khối lượng tịnh (kg)', { type: 'n', pub: true }),
        F('toKhaiHQ', 'Số tờ khai hải quan', { more: true }),
        F('dieuKien', 'Điều kiện giao hàng', { more: true }),
      ] },
      { name: 'Giao khách trong nước', money: { side: 'ban', party: 'giaoCho' }, f: [
        F('giaoCho', 'Khách mua', { req: true, pub: true, mem: true }),
        F('kg', 'Khối lượng (kg)', { type: 'n', pub: true }),
        F('thung', 'Số thùng', { type: 'n', pub: true }),
        LOAI(),
      ] },
      { name: 'Xuất khẩu', money: { side: 'ban', party: 'giaoCho', fx: true }, f: [
        F('giaoCho', 'Khách nước ngoài', { req: true, pub: true, mem: true }),
        F('nuocNhap', 'Nước nhập khẩu', { pub: true, sug: ['Trung Quốc', 'Hồng Kông (Trung Quốc)', 'Đài Loan (Trung Quốc)', 'Hàn Quốc', 'Singapore', 'Malaysia'], mem: true }),
        F('cuaKhau', 'Cửa khẩu xuất', { pub: true, sug: ['Móng Cái', 'Hữu Nghị', 'Lào Cai', 'Sân bay Nội Bài', 'Sân bay Tân Sơn Nhất'], mem: true }),
        F('kg', 'Khối lượng (kg)', { type: 'n', pub: true }),
        F('thung', 'Số thùng', { type: 'n', pub: true }),
        F('container', 'Số container (nếu có)', { more: true }),
        LOAI(),
      ] },
    ],
  },
  {
    id: 'ck', name: 'Cửa khẩu, kênh vận chuyển', short: 'Cửa khẩu', icon: 'ck',
    desc: 'Nhận tại cửa khẩu, thông quan, qua biên',
    batch: true,
    evs: [
      { name: 'Nhận tại cửa khẩu', f: [
        F('donVi', 'Đơn vị nhận'),
        F('cuaKhauXuat', 'Cửa khẩu xuất', { pub: true }),
        F('kenh', 'Kênh', { type: 's', opts: ['Đường bộ', 'Đường biển', 'Đường hàng không', 'Đường sắt'], pub: true }),
        F('kg', 'Khối lượng (kg)', { type: 'n', pub: true }),
      ] },
      { name: 'Thông quan xuất', f: [
        F('cuaKhauXuat', 'Cửa khẩu xuất', { pub: true }),
        F('toKhaiHQ', 'Số tờ khai hải quan'),
        F('container', 'Số container (nếu có)'),
        F('niemPhong', 'Số niêm phong'),
      ] },
      { name: 'Qua biên', f: [
        F('cuaKhauNhap', 'Cửa khẩu nhập', { pub: true }),
        F('giaoCho', 'Giao cho'),
      ] },
    ],
  },
  {
    id: 'nk', name: 'Nhà nhập khẩu', short: 'Nhập khẩu', icon: 'nk',
    desc: 'Nhận hàng ở nước nhập khẩu',
    batch: true,
    evs: [
      { name: 'Nhận hàng', money: { side: 'mua', party: 'nhanTu', fx: true }, f: [
        F('nhanTu', 'Nhận từ', { mem: true }),
        F('kg', 'Kg nhận', { type: 'n', pub: true }),
        F('tinhTrang', 'Tình trạng khi nhận', { type: 's', opts: ['Sống khỏe', 'Có con yếu', 'Có con chết', 'Khác'], pub: true }),
        ...LOI(false),
        F('ghiChuNhan', 'Ghi chú', { more: true }),
      ] },
    ],
  },
  {
    id: 'ban', name: 'Bán hàng, phân phối', short: 'Bán hàng', icon: 'ban',
    desc: 'Nhập kho, bán cho khách cuối',
    batch: true,
    evs: [
      { name: 'Nhập kho', money: { side: 'mua', party: 'nhanTu' }, f: [
        F('nhanTu', 'Nhận từ', { mem: true }),
        F('diemBan', 'Kho, cửa hàng', { pub: true, mem: true }),
        F('kg', 'Khối lượng (kg)', { type: 'n', pub: true }),
        ...LOI(),
      ] },
      { name: 'Bán cho khách', part: true, money: { side: 'ban', party: 'giaoCho' }, f: [
        F('giaoCho', 'Khách mua', { mem: true }),
        F('kg', 'Khối lượng (kg)', { type: 'n', pub: true }),
      ] },
    ],
  },
];

// Ô tiền tự thêm vào các việc mua bán. Tất cả là thông tin nội bộ (priv): không lên trang
// công khai, không vào tệp nạp cổng. Máy chủ tự tính thành tiền, quy đổi, còn nợ.
export const MONEY_KEYS = ['loaiTien', 'tiGia', 'gia', 'traNgay', 'daTra', 'tien', 'tienVnd', 'nguoiTra', 'nguoiNhan', 'muaHo', 'hhGia', 'hoaHong', 'traThay'];
export const TRA_NGAY = { du: 'Trả đủ', 'mot-phan': 'Trả một phần', no: 'Ghi nợ' };
function moneyFields(fx, agent) {
  return [
    ...(agent ? [
      F('muaHo', 'Mua hộ cho (bên nhờ mua)', { priv: true, money: true }),
      F('hhGia', 'Hoa hồng (đồng/kg hoặc %)', { priv: true, money: true }),
    ] : []),
    F('loaiTien', 'Loại tiền', { priv: true, money: true }),
    ...(fx ? [F('tiGia', 'Tỉ giá (đồng cho 1 đơn vị tiền)', { type: 'n', priv: true, money: true })] : []),
    F('gia', fx ? 'Đơn giá (theo loại tiền, cho 1 kg)' : 'Giá (đồng/kg)', { type: 'n', priv: true, money: true }),
    F('traNgay', 'Trả tiền', { type: 's', opts: Object.keys(TRA_NGAY), priv: true, money: true }),
    F('daTra', 'Số đã trả', { type: 'n', priv: true, money: true }),
  ];
}
for (const st of STAGES) for (const ev of st.evs) if (ev.money) ev.f.push(...moneyFields(!!ev.money.fx, !!ev.money.agent));

// Gợi ý lý do khi khối lượng lệch so với lần ghi trước.
export const LY_DO_GIAM = ['Cua chết', 'Cua yếu, loại ra', 'Hao nước, cân lại nhẹ hơn', 'Bên giao giao thiếu', 'Rơi vãi, thất thoát'];
export const LY_DO_TANG = ['Cân lần trước sai', 'Cân lại bằng cân khác', 'Gộp thêm hàng chưa ghi'];
// Lý do app tự điền khi lần ghi gửi lên sau lúc mất sóng (người ghi không còn ở màn hình để hỏi).
// Sổ kiểm soát coi lần ghi này là CHƯA có lý do.
export const LY_DO_CHUA_RO = 'Ghi lúc mất sóng, chưa giải thích lý do';

export const STAGE = Object.fromEntries(STAGES.map((s) => [s.id, s]));
export const STAGE_IDS = STAGES.map((s) => s.id);
export const stageName = (id) => STAGE[id]?.name || id;

// Các việc hệ thống tự ghi (không nằm trong ô của khâu).
export const KIEM_SOAT = 'Công ty kiểm soát';
// Công ty đính chính khối lượng của một lô: không sửa đè số cũ, ghi thành một lần ghi có lý do.
export const SUA_KG = 'Công ty sửa khối lượng';
// Lấy một phần kg của lô nguồn để ghép: app tự ghi vào lô nguồn số kg còn lại. Hủy ghép thì ghi trả lại đúng số đó.
export const LAY_GHEP = 'Lấy kg ghép lô';
export const TRA_GHEP = 'Trả lại kg đã ghép';
export const laChuyenKg = (e) => e.via === 'lay-ghep' || e.via === 'tra-ghep';
export const SYSTEM_TYPES = ['Tạo lô', 'Gộp lô', 'Tách lô', 'Đóng thùng', 'Gán tem', KIEM_SOAT, SUA_KG];

export function evDef(role, type) {
  return STAGE[role]?.evs.find((e) => e.name === type) || null;
}
export function fieldDef(role, key) {
  for (const e of STAGE[role]?.evs || []) {
    const f = e.f.find((x) => x.k === key);
    if (f) return f;
  }
  return null;
}
export function isPublicField(role, key) {
  const f = fieldDef(role, key);
  return !!(f && f.pub && !f.priv);
}
export function isPrivateField(role, key) {
  if (MONEY_KEYS.includes(key)) return true;
  const f = fieldDef(role, key);
  return !!(f && f.priv);
}
export function fieldLabel(role, key) {
  return fieldDef(role, key)?.label || EXTRA_LABELS[key] || key;
}
const EXTRA_LABELS = { layRa: 'Số kg chuyển (kg)', vaoLo: 'Lô ghép', phanKg: 'Phần kg của mã này', kgTruoc: 'Khối lượng trước lần ghi này (kg)', lyDoLech: 'Lý do chênh khối lượng', conLai: 'Phần còn lại', ketQua: 'Kết quả kiểm soát', ghiChu: 'Ghi chú', tuLo: 'Gộp từ lô', thanhLo: 'Tách thành', haoHut: 'Hao hụt khi tách', nguon: 'Nguồn', soThung: 'Số thùng', tien: 'Thành tiền', tienVnd: 'Quy ra tiền Việt (đồng)', nguoiTra: 'Bên trả tiền', nguoiNhan: 'Bên nhận tiền', hoaHong: 'Hoa hồng mua hộ (đồng)', traThay: 'Người trả thay' };

// Bước nghiệp vụ theo kiểu GS1 EPCIS (CBV) để xuất tệp.
export const BIZSTEP = {
  'Xuất giống': 'commissioning', 'Nhật ký nuôi': 'inspecting', 'Giữ cua tại vựa': 'storing', 'Kiểm tra chất lượng': 'inspecting', 'Kiểm dịch, chứng thư': 'inspecting',
  'Thu hoạch': 'commissioning', 'Tạo lô': 'commissioning', 'Thả giống': 'commissioning',
  'Dùng thuốc, chế phẩm': 'treating', 'Mua tại ao': 'receiving', 'Nhận gom': 'receiving',
  'Nhập vựa': 'receiving', 'Nhận hàng': 'receiving', 'Nhận tại cửa khẩu': 'receiving', 'Nhập kho': 'storing',
  'Gộp lô': 'packing', 'Đóng thùng': 'packing', 'Tách lô': 'unpacking', 'Phân loại, buộc dây': 'inspecting',
  'Sơ chế': 'transforming', 'Chế biến': 'transforming', 'Bảo quản': 'storing', 'Dán nhãn': 'packing',
  'Lấy hàng': 'departing', 'Dừng giữa đường': 'other', 'Đến nơi, giao hàng': 'arriving',
  'Giao cho điểm gom': 'shipping', 'Giao cho vựa': 'shipping', 'Giao cho công ty': 'shipping',
  'Lập chứng từ': 'shipping', 'Giao khách': 'shipping', 'Thông quan xuất': 'clearing', 'Qua biên': 'departing',
  'Bán cho khách': 'retail_selling', 'Gán tem': 'commissioning',
  'Cho ăn': 'other', 'Gửi hàng tại sân bay': 'departing', 'Nhận hàng tại sân bay': 'arriving',
  'Nhận hàng, kiểm hàng': 'receiving', 'Công ty kiểm soát': 'inspecting', 'Công ty sửa khối lượng': 'inspecting', 'Gắn giấy kiểm dịch': 'inspecting', 'Giao khách trong nước': 'shipping', 'Xuất khẩu': 'shipping',
};

// Cấu hình gửi cho trình duyệt.
export function publicStages() {
  return STAGES.map(({ id, name, short, desc, canCreate, canMerge, canBox, batch, needsApproval, evs }) => ({
    id, name, short, desc, canCreate: !!canCreate, canMerge: !!canMerge, canBox: !!canBox, batch: !!batch,
    needsApproval: !!needsApproval, evs,
  }));
}
