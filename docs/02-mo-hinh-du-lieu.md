# Mô hình dữ liệu — Truy xuất cua

Ba nhóm chính: LÔ (gồm thùng), SỰ KIỆN (mỗi lần một khâu ghi), TEM (mã QR vật lý). Thêm ĐIỂM (ao, điểm gom, vựa, cửa khẩu).

## lots (lô và thùng)
| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| id | chuỗi | khóa |
| code | chuỗi | mã truy xuất, dạng TXC-yymmdd-..., in trên tem |
| kind | ho, gom, lo, thung, xuat | lô tại hộ, lô gom, lô vựa, thùng, lô xuất |
| product, sci | chuỗi | Cua bùn sống, Scylla serrata |
| kg, boxes | số | khối lượng tịnh, số thùng |
| maHo, xa | chuỗi | chỉ với lô hộ; KHÔNG lưu tên, CCCD |
| soHo | số | số hộ trong lô gom theo sổ thu mua |
| owner, packer, buyer, origin | chuỗi | đơn vị chịu trách nhiệm, đại lý đóng thùng, khách mua, xuất xứ |
| parents[], children[] | mảng id | liên kết gộp/tách |
| status | dang-theo-doi, da-gop, da-tach | |
| docs[] | {ten, kg, hs, note} | chứng từ đi kèm để đối chiếu |
| checks[] | chuỗi | điểm lệch ghi tay |
| plan[] | {role, text} | khâu dự kiến chưa quét |
| createdAt, updatedAt | ISO +07:00 | |

## events (sự kiện theo khâu)
| Trường | Ý nghĩa |
|---|---|
| lot | id lô/thùng |
| role | ho, lai, gom, vua, goi, xe, xk, ck, nk |
| type | Thu hoạch, Mua tại ao, Nhận gom, Nhập vựa, Đóng thùng, Xuất phát, Đến nơi, Nhận hàng, Lập chứng từ, Giao khách, Thông quan xuất, Gộp lô, Tách lô… |
| at, dateOnly | thời điểm quét; dateOnly khi chứng từ chỉ có ngày |
| lat, lng, gps, place | tọa độ và nguồn: thiet-bi, anh, diem, tay, minh-hoa |
| data{} | ô riêng của khâu (bảng dưới) |
| photos[] | id ảnh chứng từ |
| ocrKeys[] | ô được điền từ ảnh |
| by | người xác nhận (không hiện công khai) |
| confirmed | false khi hộ/lái tự gửi, chờ công ty xác nhận |

Ô riêng theo khâu:
- ho: maHo, ao, kg, size, loai, vungNuoi
- lai: maLai, tuHo, kg, gia (không công khai), xe
- gom: diem, kg, soHo, tinhTrang
- vua: vua, kg, phanLoai, toKhai, kgKeKhai
- goi: coSo, thung, kg, kgBi, quyCach, nhan
- xe: bienSo, taiXe, diemDi, diemDen, nhietDo, niemPhong
- xk: hopDong, invoice, hs, kg, toKhaiHQ, dieuKien
- ck: donVi, cuaKhauXuat, cuaKhauNhap, kenh, kg, niemPhong
- nk: nnk, kg, tinhTrang, ghiChu

## tags (tem QR)
code, lot (null = chưa gán), batch (tên đợt), printed, printedAt, scans, lastScan, createdAt, assignedAt.
Trạng thái tem: chưa gán → đã gán → đã in → đã có người quét.

## places (điểm)
name, role, kind (ao, diem), lat, lng, src.

## Tệp xuất (nạp cổng)
maTruyXuat, sanPham{ten, tenKhoaHoc, maHS, khoiLuongKg, soThung}, donVi, xuatXu, lo[]{maLo, kg, loCha, loCon, soHo}, suKien[]{loaiSuKien (ObjectEvent, AggregationEvent, TransformationEvent), buoc, tenViec, khau, thoiGian, viTri, nguoiXacNhan, duLieu}, canKiemTra[].
