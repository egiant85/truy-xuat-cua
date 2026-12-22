# Truy xuất cua — hướng dẫn dự án cho Claude Code

## Mục tiêu
Ứng dụng truy xuất nguồn gốc cua bùn sống xuất khẩu, từ ao nuôi ở Cà Mau tới nhà nhập khẩu. Mỗi khâu tự ghi dữ liệu của mình bằng điện thoại, mỗi lần ghi gắn thời gian và vị trí. Người mua quét tem QR trên thùng là thấy hành trình, không cần tài khoản.

Chủ dự án: Giant (Công ty TNHH Toàn Cầu Andwind / An Phong). Người dùng cuối chủ yếu là hộ nuôi, lái gom, nhân viên đại lý, tài xế, nhân viên xưởng: ít rành điện thoại, cần thao tác ít bước.

## Các khâu và vai trò (thứ tự trong chuỗi)
1. Hộ nuôi (ho): báo thu hoạch qua đường dẫn, không cài app, không tài khoản; dữ liệu hộ gửi chờ công ty xác nhận.
2. Thương lái / lái gom (lai): phiếu cân thu mua mã hộ + kg. Đây là nguồn chính để biết thùng có cua của hộ nào.
3. Điểm thu gom (gom).
4. Đại lý / vựa (vua): tờ khai xuất xứ nguyên liệu.
5. Đóng gói (goi): mỗi thùng xốp một tem QR, dán ngay khi đóng thùng.
6. Vận chuyển nội địa (xe): quét tem thùng, ghi mốc lấy hàng, dừng, đến.
7. Công ty xuất khẩu (xk): nhận hàng, chứng từ, giao khách.
8. Cửa khẩu / kênh vận chuyển (ck).
9. Nhà nhập khẩu (nk).

## Nguyên tắc nghiệp vụ
- Đơn vị truy xuất là THÙNG (phương án đến thùng). Từng con cua dùng mã cố định theo loại, không gắn mã riêng từng con.
- Lô có cha con: gộp (nhiều hộ → thùng, nhiều thùng → lô xuất), tách (một lô → nhiều thùng). Không bao giờ mất liên kết về hộ.
- Quét QR một lần là xác nhận đúng lô/thùng, rồi khâu đó nhập phần của mình. Mỗi lần ghi lưu giờ, tọa độ (máy, ảnh EXIF, hoặc điểm đăng ký) và người xác nhận.
- Nhập nhanh bằng ảnh: chụp phiếu cân, biên bản, nhãn thùng, AI đọc chữ điền sẵn, người dùng chỉ xác nhận.
- Phiếu ngày: nhập cả chuỗi trong ngày một lần trên máy tính (thu mua → đóng thùng → giao khách), có nhập/xuất Excel.
- Đối chiếu: khối lượng giữa các chứng từ, mã HS, kg giữa hai khâu liên tiếp, sự kiện thiếu vị trí.

## Quy tắc bắt buộc
- Toàn bộ giao diện, tài liệu, thông báo bằng tiếng Việt. KHÔNG dùng chữ Hán ở bất kỳ đâu; tên tiếng Trung phải dịch sang tiếng Việt.
- Trang công khai chỉ hiện mã hộ, xã, số kg. Không hiện họ tên, CCCD, số điện thoại, giá mua. Không lưu số CCCD vào cơ sở dữ liệu của app.
- Mọi nội dung pháp lý phải ghi rõ loại văn bản, số hiệu, cơ quan, ngày, điều/khoản; không suy diễn.
- Không tự đăng ký tài khoản, không nộp gì lên cổng nhà nước thay doanh nghiệp.
- Không dùng tên, thương hiệu, giao diện nhận diện của nhà cung cấp phần mềm khác; chỉ học cấu trúc.

## Căn cứ pháp lý đã kiểm (18/12/2026)
- Thông tư 02/2024/TT-BKHCN ngày 28/3/2024, Bộ KH&CN, hiệu lực 01/6/2024: Điều 3 khoản 9 (Cổng thông tin truy xuất nguồn gốc sản phẩm, hàng hóa quốc gia); Điều 5 (TCVN 13274:2020 mã truy xuất, TCVN 13275:2020 vật mang dữ liệu); Điều 6 khoản 3–4 (thông tin tối thiểu, kết nối cổng); Điều 10 khoản 5 (cập nhật theo từng công đoạn). Có sửa đổi bởi Thông tư 07/2024/TT-BKHCN (chưa kiểm nội dung sửa).
- Nghị định 37/2026/NĐ-CP ngày 23/01/2026: Điều 22, Điều 23 khoản 5, 6, 8 (đọc qua bản tóm tắt, cần đối chiếu bản gốc).
- TCVN 12850:2019 yêu cầu chung hệ thống truy xuất; dữ liệu sự kiện theo kiểu GS1 EPCIS.
- Chưa có tài liệu API công khai của cổng quốc gia cho doanh nghiệp. App xuất JSON/CSV để nạp.

## Tệp trong thư mục
- app/index.html: bản chạy thử hiện tại (một tệp HTML, chạy trong Claude, dữ liệu qua claude.use("db")). Dùng làm mẫu giao diện và luồng, viết lại thành app web thật.
- 01-dac-ta-tinh-nang.md: đặc tả tính năng.
- 02-mo-hinh-du-lieu.md: mô hình dữ liệu.
- 03-viec-tiep-theo.md: danh sách việc theo thứ tự.
- du-lieu-mau/: dữ liệu mẫu lô 1 cua của khách hàng (thông tin khách, không công khai).
