# Đặc tả tính năng — Truy xuất cua (19/12/2026)

Nguồn: yêu cầu của Giant qua cuộc gọi 18–19/12/2026, và tài liệu mẫu của một hệ thống truy xuất khác anh gửi ngày 19/12 (7 trang + 4 ảnh). Chỉ học cấu trúc, không dùng tên hay thương hiệu bên đó.

## A. Đã có trong bản chạy thử
1. Chín khâu, mỗi khâu một bộ ô dữ liệu riêng (xem 02-mo-hinh-du-lieu.md).
2. Quét QR: chụp mã, app xác nhận lô/thùng, hiện khâu gần nhất, giờ, vị trí hàng; người quét nhập phần của khâu mình rồi Xác nhận.
3. Vị trí: thử định vị máy → GPS trong ảnh → điểm đăng ký của khâu → sửa tay. Link Google Maps cho từng mốc.
4. Nhập bằng ảnh: chụp phiếu, AI đọc chữ, điền sẵn ô, viền cam ô điền từ ảnh để kiểm tra.
5. Gộp lô, tách lô, cây lô cha con.
6. Tổng quan: số lô, kg, số hộ, điểm cần kiểm tra; lô theo khâu; danh sách lệch.
7. Chi tiết lô: QR, chứng từ, đối chiếu, hành trình từ ao, việc chờ.
8. Sơ đồ vị trí theo tọa độ.
9. Xuất JSON/CSV kiểu sự kiện TCVN 12850/GS1, kiểm đủ thông tin tối thiểu.

## B. Thêm ngày 19/12 theo mẫu anh gửi
1. Trang quét công khai (#xem-MÃ): tem QR trỏ về đây. Hiện: loại sản phẩm, thẻ "Nguồn gốc rõ ràng" + đơn vị + số chứng từ; mã thùng/lô, khối lượng, ngày, vùng nuôi (các xã), đại lý đóng thùng, khách mua, lô xuất; thẻ Hành trình (theo khâu, dưới chặng thu mua liệt kê "Hộ X · xã Y · Z kg", ghi "Nguyên liệu dùng: N lô"); thẻ Chứng từ. Không hiện tên, CCCD, giá. Phần hộ tự gửi chỉ hiện khi công ty đã xác nhận. Nút "Ghi nhận khâu của tôi" cho người trong chuỗi.
2. Tem thùng: từ chi tiết lô tạo N mã thùng, mỗi thùng nối về lô. Tem 100×100 mm: tên công ty, "MÃ THÙNG", mã, QR, "Quét mã xem nguồn gốc", khách mua, đại lý đóng thùng, lô xuất; tem trống có ô "KL thùng ___ kg, Mã khách ___". Tải tệp HTML để in máy in tem nhiệt.
3. Quản lý tem theo đợt (Tem QR): đếm Chưa gán → Đã gán vào hàng → Đã in → Đã có người quét → Quét trong 30 ngày; tạo đợt tem trống in sẵn; "Quét để gán": quét tem trống rồi chọn lô/thùng; xem theo đợt và theo mã.
4. Phiếu ngày: một phiếu cho cả ngày. (1) Thu mua tại hộ: mã hộ, xã, kg, giờ; dán từ Excel. (2) Đóng thùng tại đại lý: mỗi thùng chọn "Lấy từ" các dòng thu mua (1-3, 1,4), kg mặc định là tổng. (3) Giao khách: khách mua, giờ. Lưu là tạo lô hộ, mã thùng, tem, lô xuất. Cảnh báo dòng chưa vào thùng, tổng kg lệch.
5. Hộ gửi chờ xác nhận: dữ liệu khâu hộ nuôi, thương lái ghi tự do để "chờ xác nhận"; công ty bấm Xác nhận ở Tổng quan.
6. Nút Quét nổi ở góc màn hình điện thoại.

## C. Cần làm khi chuyển sang app thật (chưa có trong bản thử)
1. Trang công khai chạy ngoài claude.ai, ai quét cũng mở được, không đăng nhập. Hiện bản thử nằm trong claude.ai, chỉ người được chia sẻ mới mở.
2. Đường dẫn riêng cho hộ nuôi (gửi qua Zalo), không tài khoản; một đường dẫn ghi giúp tối đa 20 hộ cho tổ trưởng hoặc lái gom.
3. Phân quyền theo khâu: mỗi người chỉ ghi được khâu của mình; công ty duyệt.
4. Quét QR bằng camera trực tiếp và định vị trực tiếp (bản thử dùng ảnh chụp vì khung claude.ai chặn camera, định vị).
5. Nhập/xuất Excel thật cho phiếu ngày (.xlsx).
6. In tem trực tiếp ra máy in nhiệt 100×100, 100×70, 70×50.
7. Video, ảnh hướng dẫn từng khâu.
8. Kết nối cổng truy xuất quốc gia khi có tài liệu kết nối; trước đó xuất tệp.
9. Theo dõi số lượng mã dùng: khoảng 500 thùng/ngày, khoảng 182.500 mã/năm theo số liệu anh báo trong tài liệu mẫu.
