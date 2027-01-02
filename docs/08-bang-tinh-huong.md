# Bảng tình huống thử ở từng khâu

Bảng này do bộ kiểm thử tự ghi ra khi chạy (tệp test/tinh-huong.test.js). Lần chạy gần nhất: 02/01/2027.
Tổng số tình huống: 481. Đạt: 481. Không đạt: 0.
Toàn bộ tên người, mã hộ, khách hàng trong các tình huống là dữ liệu giả định.

## Tóm tắt theo nhóm

| Nhóm tình huống | Số tình huống | Đạt | Không đạt |
|---|---|---|---|
| A. Nhập đủ mọi ô ở từng việc | 41 | 41 | 0 |
| B1. Bỏ trống ô bắt buộc | 23 | 23 | 0 |
| B2. Ô số gõ chữ | 49 | 49 | 0 |
| B3. Ô số âm, số quá lớn | 86 | 86 | 0 |
| B4. Ô đếm phải là số nguyên | 10 | 10 | 0 |
| B5. Ô chọn, ô ngày sai | 40 | 40 | 0 |
| C. Hàng ít, hàng nhiều | 22 | 22 | 0 |
| D. Hàng lỗi, hàng loại ra | 14 | 14 | 0 |
| E. Hao hụt, tăng khối lượng | 16 | 16 | 0 |
| F. Ghi nhiều thùng một lần | 10 | 10 | 0 |
| G. Sơ chế, chế biến | 14 | 14 | 0 |
| H. Gộp lô | 13 | 13 | 0 |
| I. Tách lô | 14 | 14 | 0 |
| K. Đóng thùng | 16 | 16 | 0 |
| L. Hủy lần ghi, hoàn tác | 10 | 10 | 0 |
| M. Công ty sửa khối lượng | 7 | 7 | 0 |
| N. Bán lẻ từng phần | 6 | 6 | 0 |
| P. Kiểm soát của công ty | 14 | 14 | 0 |
| Q. Hộ nuôi, người ghi giúp | 17 | 17 | 0 |
| R. Logic trước sau, quyền | 22 | 22 | 0 |
| S. Mã lô của công ty | 19 | 19 | 0 |
| T. Biểu mẫu in | 18 | 18 | 0 |

## A. Nhập đủ mọi ô ở từng việc

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 1 | Hộ nuôi · Thu hoạch: điền tất cả 10 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 10 ô đã lưu |
| 2 | Hộ nuôi · Cho ăn: điền tất cả 4 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 4 ô đã lưu |
| 3 | Hộ nuôi · Thả giống: điền tất cả 5 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 5 ô đã lưu |
| 4 | Hộ nuôi · Dùng thuốc, chế phẩm: điền tất cả 7 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 7 ô đã lưu |
| 5 | Hộ nuôi · Nhật ký nuôi: điền tất cả 6 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 6 ô đã lưu |
| 6 | Thương lái · Mua tại ao: điền tất cả 11 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 13 ô đã lưu |
| 7 | Thương lái · Giao cho điểm gom: điền tất cả 2 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 2 ô đã lưu |
| 8 | Thu gom · Nhận gom: điền tất cả 14 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 16 ô đã lưu |
| 9 | Thu gom · Giao cho vựa: điền tất cả 2 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 2 ô đã lưu |
| 10 | Đại lý, vựa · Nhập vựa: điền tất cả 14 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 16 ô đã lưu |
| 11 | Đại lý, vựa · Phân loại, buộc dây: điền tất cả 4 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 4 ô đã lưu |
| 12 | Đại lý, vựa · Giữ cua tại vựa: điền tất cả 7 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 7 ô đã lưu |
| 13 | Đại lý, vựa · Giao cho công ty: điền tất cả 2 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 2 ô đã lưu |
| 14 | Sơ chế, chế biến · Sơ chế: điền tất cả 4 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 4 ô đã lưu |
| 15 | Sơ chế, chế biến · Chế biến: điền tất cả 5 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 5 ô đã lưu |
| 16 | Sơ chế, chế biến · Bảo quản: điền tất cả 2 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 2 ô đã lưu |
| 17 | Đóng gói · Đóng thùng: điền tất cả 7 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 7 ô đã lưu |
| 18 | Đóng gói · Dán nhãn: điền tất cả 1 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 1 ô đã lưu |
| 19 | Đóng gói · Kiểm tra chất lượng: điền tất cả 5 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 5 ô đã lưu |
| 20 | Đóng gói · Kiểm dịch, chứng thư: điền tất cả 5 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 5 ô đã lưu |
| 21 | Vận chuyển · Lấy hàng: điền tất cả 5 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 5 ô đã lưu |
| 22 | Vận chuyển · Dừng giữa đường: điền tất cả 2 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 2 ô đã lưu |
| 23 | Vận chuyển · Đến nơi, giao hàng: điền tất cả 3 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 3 ô đã lưu |
| 24 | Vận chuyển hàng không · Gửi hàng tại sân bay: điền tất cả 5 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 5 ô đã lưu |
| 25 | Vận chuyển hàng không · Nhận hàng tại sân bay: điền tất cả 3 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 3 ô đã lưu |
| 26 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: điền tất cả 12 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 16 ô đã lưu |
| 27 | Xưởng tập kết, công ty · Gắn giấy kiểm dịch: điền tất cả 4 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 4 ô đã lưu |
| 28 | Xưởng tập kết, công ty · Lập chứng từ: điền tất cả 6 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 6 ô đã lưu |
| 29 | Xưởng tập kết, công ty · Giao khách trong nước: điền tất cả 8 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 12 ô đã lưu |
| 30 | Xưởng tập kết, công ty · Xuất khẩu: điền tất cả 12 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 16 ô đã lưu |
| 31 | Cửa khẩu, kênh vận chuyển · Nhận tại cửa khẩu: điền tất cả 4 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 4 ô đã lưu |
| 32 | Cửa khẩu, kênh vận chuyển · Thông quan xuất: điền tất cả 4 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 4 ô đã lưu |
| 33 | Cửa khẩu, kênh vận chuyển · Qua biên: điền tất cả 2 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 2 ô đã lưu |
| 34 | Nhà nhập khẩu · Nhận hàng: điền tất cả 11 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 15 ô đã lưu |
| 35 | Bán hàng, phân phối · Nhập kho: điền tất cả 9 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 13 ô đã lưu |
| 36 | Bán hàng, phân phối · Bán cho khách: điền tất cả 6 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 10 ô đã lưu |
| 37 | Trại giống · Xuất giống: tạo lô mới, điền tất cả ô | Tạo được lô, khối lượng lô bằng ô khối lượng | Đạt: lô 3 con giống |
| 38 | Hộ nuôi · Thu hoạch: tạo lô mới, điền tất cả ô | Tạo được lô, khối lượng lô bằng ô khối lượng | Đạt: lô 100 kg |
| 39 | Thương lái · Mua tại ao: tạo lô mới, điền tất cả ô | Tạo được lô, khối lượng lô bằng ô khối lượng | Đạt: lô 100 kg |
| 40 | Thu gom · Nhận gom: tạo lô mới, điền tất cả ô | Tạo được lô, khối lượng lô bằng ô khối lượng | Đạt: lô 99 kg |
| 41 | Đại lý, vựa · Nhập vựa: tạo lô mới, điền tất cả ô | Tạo được lô, khối lượng lô bằng ô khối lượng | Đạt: lô 99 kg |

## B1. Bỏ trống ô bắt buộc

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 42 | Trại giống · Xuất giống: bỏ trống ô "Mã trại giống" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 43 | Trại giống · Xuất giống: bỏ trống ô "Mã lứa giống" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 44 | Trại giống · Xuất giống: bỏ trống ô "Ngày xuất giống" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 45 | Trại giống · Xuất giống: bỏ trống ô "Số con giống" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 53 | Hộ nuôi · Thu hoạch: bỏ trống ô "Mã hộ nuôi" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 54 | Hộ nuôi · Thu hoạch: bỏ trống ô "Khối lượng (kg)" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 80 | Thương lái · Mua tại ao: bỏ trống ô "Mua từ hộ (mã hộ)" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 81 | Thương lái · Mua tại ao: bỏ trống ô "Khối lượng (kg)" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 85 | Thương lái · Giao cho điểm gom: bỏ trống ô "Giao cho" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 89 | Thu gom · Nhận gom: bỏ trống ô "Nhận từ (lái, hộ)" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 90 | Thu gom · Nhận gom: bỏ trống ô "Khối lượng (kg)" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 102 | Thu gom · Giao cho vựa: bỏ trống ô "Giao cho" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 106 | Đại lý, vựa · Nhập vựa: bỏ trống ô "Nhận từ" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 107 | Đại lý, vựa · Nhập vựa: bỏ trống ô "Khối lượng (kg)" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 125 | Đại lý, vựa · Giữ cua tại vựa: bỏ trống ô "Bắt đầu giữ từ ngày" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 134 | Đại lý, vựa · Giao cho công ty: bỏ trống ô "Giao cho" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 167 | Đóng gói · Kiểm tra chất lượng: bỏ trống ô "Kết quả kiểm tra" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 180 | Vận chuyển · Đến nơi, giao hàng: bỏ trống ô "Giao cho" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 191 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: bỏ trống ô "Nhận từ" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 203 | Xưởng tập kết, công ty · Gắn giấy kiểm dịch: bỏ trống ô "Số giấy chứng nhận kiểm dịch" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 212 | Xưởng tập kết, công ty · Giao khách trong nước: bỏ trống ô "Khách mua" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 219 | Xưởng tập kết, công ty · Xuất khẩu: bỏ trống ô "Khách nước ngoài" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 249 | Sau tất cả các lần nhập sai ở trên: lô dùng để thử không có thêm lần ghi nào | Số lần ghi của lô giữ nguyên | Đạt |

## B2. Ô số gõ chữ

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 46 | Trại giống · Xuất giống: ô "Số con giống" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 55 | Hộ nuôi · Thu hoạch: ô "Khối lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 60 | Hộ nuôi · Cho ăn: ô "Lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 63 | Hộ nuôi · Thả giống: ô "Số lượng con" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 72 | Hộ nuôi · Nhật ký nuôi: ô "Độ mặn (phần nghìn)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 74 | Hộ nuôi · Nhật ký nuôi: ô "Độ pH" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 76 | Hộ nuôi · Nhật ký nuôi: ô "Số con chết" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 82 | Thương lái · Mua tại ao: ô "Khối lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 86 | Thương lái · Giao cho điểm gom: ô "Khối lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 91 | Thu gom · Nhận gom: ô "Khối lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 94 | Thu gom · Nhận gom: ô "Số hộ trong lô" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 97 | Thu gom · Nhận gom: ô "Kg loại ra (chết, yếu, không đạt)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 103 | Thu gom · Giao cho vựa: ô "Khối lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 108 | Đại lý, vựa · Nhập vựa: ô "Khối lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 111 | Đại lý, vựa · Nhập vựa: ô "Kg kê khai trên tờ khai" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 114 | Đại lý, vựa · Nhập vựa: ô "Kg loại ra (chết, yếu, không đạt)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 118 | Đại lý, vựa · Phân loại, buộc dây: ô "Khối lượng sau phân loại (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 121 | Đại lý, vựa · Phân loại, buộc dây: ô "Kg loại ra (chết, yếu, không đạt)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 126 | Đại lý, vựa · Giữ cua tại vựa: ô "Nhiệt độ nơi giữ (°C)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 135 | Đại lý, vựa · Giao cho công ty: ô "Khối lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 138 | Sơ chế, chế biến · Sơ chế: ô "Kg vào" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 141 | Sơ chế, chế biến · Sơ chế: ô "Kg ra" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 144 | Sơ chế, chế biến · Chế biến: ô "Kg vào" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 147 | Sơ chế, chế biến · Chế biến: ô "Kg thành phẩm" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 151 | Sơ chế, chế biến · Bảo quản: ô "Nhiệt độ (°C)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 154 | Đóng gói · Đóng thùng: ô "Số thùng" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 157 | Đóng gói · Đóng thùng: ô "Khối lượng tịnh (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 160 | Đóng gói · Đóng thùng: ô "Cả bì (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 163 | Đóng gói · Đóng thùng: ô "Kg loại ra (chết, yếu, không đạt)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 174 | Vận chuyển · Lấy hàng: ô "Nhiệt độ thùng (°C)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 177 | Vận chuyển · Dừng giữa đường: ô "Nhiệt độ thùng (°C)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 181 | Vận chuyển · Đến nơi, giao hàng: ô "Nhiệt độ thùng (°C)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 184 | Vận chuyển hàng không · Gửi hàng tại sân bay: ô "Số kiện gửi" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 187 | Vận chuyển hàng không · Nhận hàng tại sân bay: ô "Số kiện nhận" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 192 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: ô "Khối lượng tịnh (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 195 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: ô "Số con chết" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 198 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: ô "Kg loại ra (chết, yếu, không đạt)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 204 | Xưởng tập kết, công ty · Gắn giấy kiểm dịch: ô "Khối lượng trên giấy (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 209 | Xưởng tập kết, công ty · Lập chứng từ: ô "Khối lượng tịnh (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 213 | Xưởng tập kết, công ty · Giao khách trong nước: ô "Khối lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 216 | Xưởng tập kết, công ty · Giao khách trong nước: ô "Số thùng" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 220 | Xưởng tập kết, công ty · Xuất khẩu: ô "Khối lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 223 | Xưởng tập kết, công ty · Xuất khẩu: ô "Số thùng" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 226 | Cửa khẩu, kênh vận chuyển · Nhận tại cửa khẩu: ô "Khối lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 230 | Nhà nhập khẩu · Nhận hàng: ô "Kg nhận" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 233 | Nhà nhập khẩu · Nhận hàng: ô "Kg loại ra (chết, yếu, không đạt)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 238 | Bán hàng, phân phối · Nhập kho: ô "Khối lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 241 | Bán hàng, phân phối · Nhập kho: ô "Kg loại ra (chết, yếu, không đạt)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 245 | Bán hàng, phân phối · Bán cho khách: ô "Khối lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |

## B3. Ô số âm, số quá lớn

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 47 | Trại giống · Xuất giống: ô "Số con giống" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 56 | Hộ nuôi · Thu hoạch: ô "Khối lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 57 | Hộ nuôi · Thu hoạch: ô "Khối lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 61 | Hộ nuôi · Cho ăn: ô "Lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 62 | Hộ nuôi · Cho ăn: ô "Lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 64 | Hộ nuôi · Thả giống: ô "Số lượng con" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 73 | Hộ nuôi · Nhật ký nuôi: ô "Độ mặn (phần nghìn)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 75 | Hộ nuôi · Nhật ký nuôi: ô "Độ pH" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 77 | Hộ nuôi · Nhật ký nuôi: ô "Số con chết" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 83 | Thương lái · Mua tại ao: ô "Khối lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 84 | Thương lái · Mua tại ao: ô "Khối lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 87 | Thương lái · Giao cho điểm gom: ô "Khối lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 88 | Thương lái · Giao cho điểm gom: ô "Khối lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 92 | Thu gom · Nhận gom: ô "Khối lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 93 | Thu gom · Nhận gom: ô "Khối lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 95 | Thu gom · Nhận gom: ô "Số hộ trong lô" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 98 | Thu gom · Nhận gom: ô "Kg loại ra (chết, yếu, không đạt)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 99 | Thu gom · Nhận gom: ô "Kg loại ra (chết, yếu, không đạt)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 104 | Thu gom · Giao cho vựa: ô "Khối lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 105 | Thu gom · Giao cho vựa: ô "Khối lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 109 | Đại lý, vựa · Nhập vựa: ô "Khối lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 110 | Đại lý, vựa · Nhập vựa: ô "Khối lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 112 | Đại lý, vựa · Nhập vựa: ô "Kg kê khai trên tờ khai" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 113 | Đại lý, vựa · Nhập vựa: ô "Kg kê khai trên tờ khai" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 115 | Đại lý, vựa · Nhập vựa: ô "Kg loại ra (chết, yếu, không đạt)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 116 | Đại lý, vựa · Nhập vựa: ô "Kg loại ra (chết, yếu, không đạt)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 119 | Đại lý, vựa · Phân loại, buộc dây: ô "Khối lượng sau phân loại (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 120 | Đại lý, vựa · Phân loại, buộc dây: ô "Khối lượng sau phân loại (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 122 | Đại lý, vựa · Phân loại, buộc dây: ô "Kg loại ra (chết, yếu, không đạt)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 123 | Đại lý, vựa · Phân loại, buộc dây: ô "Kg loại ra (chết, yếu, không đạt)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 127 | Đại lý, vựa · Giữ cua tại vựa: nhiệt độ âm 2 độ (kho lạnh) | Lưu được, vì nhiệt độ âm là có thật | Đạt |
| 128 | Đại lý, vựa · Giữ cua tại vựa: nhiệt độ âm 70 độ | Không lưu, báo ngoài khoảng | Đạt |
| 136 | Đại lý, vựa · Giao cho công ty: ô "Khối lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 137 | Đại lý, vựa · Giao cho công ty: ô "Khối lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 139 | Sơ chế, chế biến · Sơ chế: ô "Kg vào" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 140 | Sơ chế, chế biến · Sơ chế: ô "Kg vào" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 142 | Sơ chế, chế biến · Sơ chế: ô "Kg ra" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 143 | Sơ chế, chế biến · Sơ chế: ô "Kg ra" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 145 | Sơ chế, chế biến · Chế biến: ô "Kg vào" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 146 | Sơ chế, chế biến · Chế biến: ô "Kg vào" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 148 | Sơ chế, chế biến · Chế biến: ô "Kg thành phẩm" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 149 | Sơ chế, chế biến · Chế biến: ô "Kg thành phẩm" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 152 | Sơ chế, chế biến · Bảo quản: nhiệt độ âm 2 độ (kho lạnh) | Lưu được, vì nhiệt độ âm là có thật | Đạt |
| 153 | Sơ chế, chế biến · Bảo quản: nhiệt độ âm 70 độ | Không lưu, báo ngoài khoảng | Đạt |
| 155 | Đóng gói · Đóng thùng: ô "Số thùng" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 158 | Đóng gói · Đóng thùng: ô "Khối lượng tịnh (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 159 | Đóng gói · Đóng thùng: ô "Khối lượng tịnh (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 161 | Đóng gói · Đóng thùng: ô "Cả bì (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 162 | Đóng gói · Đóng thùng: ô "Cả bì (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 164 | Đóng gói · Đóng thùng: ô "Kg loại ra (chết, yếu, không đạt)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 165 | Đóng gói · Đóng thùng: ô "Kg loại ra (chết, yếu, không đạt)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 175 | Vận chuyển · Lấy hàng: nhiệt độ âm 2 độ (kho lạnh) | Lưu được, vì nhiệt độ âm là có thật | Đạt |
| 176 | Vận chuyển · Lấy hàng: nhiệt độ âm 70 độ | Không lưu, báo ngoài khoảng | Đạt |
| 178 | Vận chuyển · Dừng giữa đường: nhiệt độ âm 2 độ (kho lạnh) | Lưu được, vì nhiệt độ âm là có thật | Đạt |
| 179 | Vận chuyển · Dừng giữa đường: nhiệt độ âm 70 độ | Không lưu, báo ngoài khoảng | Đạt |
| 182 | Vận chuyển · Đến nơi, giao hàng: nhiệt độ âm 2 độ (kho lạnh) | Lưu được, vì nhiệt độ âm là có thật | Đạt |
| 183 | Vận chuyển · Đến nơi, giao hàng: nhiệt độ âm 70 độ | Không lưu, báo ngoài khoảng | Đạt |
| 185 | Vận chuyển hàng không · Gửi hàng tại sân bay: ô "Số kiện gửi" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 188 | Vận chuyển hàng không · Nhận hàng tại sân bay: ô "Số kiện nhận" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 193 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: ô "Khối lượng tịnh (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 194 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: ô "Khối lượng tịnh (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 196 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: ô "Số con chết" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 199 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: ô "Kg loại ra (chết, yếu, không đạt)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 200 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: ô "Kg loại ra (chết, yếu, không đạt)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 205 | Xưởng tập kết, công ty · Gắn giấy kiểm dịch: ô "Khối lượng trên giấy (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 206 | Xưởng tập kết, công ty · Gắn giấy kiểm dịch: ô "Khối lượng trên giấy (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 210 | Xưởng tập kết, công ty · Lập chứng từ: ô "Khối lượng tịnh (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 211 | Xưởng tập kết, công ty · Lập chứng từ: ô "Khối lượng tịnh (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 214 | Xưởng tập kết, công ty · Giao khách trong nước: ô "Khối lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 215 | Xưởng tập kết, công ty · Giao khách trong nước: ô "Khối lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 217 | Xưởng tập kết, công ty · Giao khách trong nước: ô "Số thùng" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 221 | Xưởng tập kết, công ty · Xuất khẩu: ô "Khối lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 222 | Xưởng tập kết, công ty · Xuất khẩu: ô "Khối lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 224 | Xưởng tập kết, công ty · Xuất khẩu: ô "Số thùng" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 227 | Cửa khẩu, kênh vận chuyển · Nhận tại cửa khẩu: ô "Khối lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 228 | Cửa khẩu, kênh vận chuyển · Nhận tại cửa khẩu: ô "Khối lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 231 | Nhà nhập khẩu · Nhận hàng: ô "Kg nhận" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 232 | Nhà nhập khẩu · Nhận hàng: ô "Kg nhận" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 234 | Nhà nhập khẩu · Nhận hàng: ô "Kg loại ra (chết, yếu, không đạt)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 235 | Nhà nhập khẩu · Nhận hàng: ô "Kg loại ra (chết, yếu, không đạt)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 239 | Bán hàng, phân phối · Nhập kho: ô "Khối lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 240 | Bán hàng, phân phối · Nhập kho: ô "Khối lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 242 | Bán hàng, phân phối · Nhập kho: ô "Kg loại ra (chết, yếu, không đạt)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 243 | Bán hàng, phân phối · Nhập kho: ô "Kg loại ra (chết, yếu, không đạt)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 246 | Bán hàng, phân phối · Bán cho khách: ô "Khối lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 247 | Bán hàng, phân phối · Bán cho khách: ô "Khối lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |

## B4. Ô đếm phải là số nguyên

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 48 | Trại giống · Xuất giống: ô "Số con giống" gõ 2,5 | Không lưu, báo phải là số nguyên | Đạt |
| 65 | Hộ nuôi · Thả giống: ô "Số lượng con" gõ 2,5 | Không lưu, báo phải là số nguyên | Đạt |
| 78 | Hộ nuôi · Nhật ký nuôi: ô "Số con chết" gõ 2,5 | Không lưu, báo phải là số nguyên | Đạt |
| 96 | Thu gom · Nhận gom: ô "Số hộ trong lô" gõ 2,5 | Không lưu, báo phải là số nguyên | Đạt |
| 156 | Đóng gói · Đóng thùng: ô "Số thùng" gõ 2,5 | Không lưu, báo phải là số nguyên | Đạt |
| 186 | Vận chuyển hàng không · Gửi hàng tại sân bay: ô "Số kiện gửi" gõ 2,5 | Không lưu, báo phải là số nguyên | Đạt |
| 189 | Vận chuyển hàng không · Nhận hàng tại sân bay: ô "Số kiện nhận" gõ 2,5 | Không lưu, báo phải là số nguyên | Đạt |
| 197 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: ô "Số con chết" gõ 2,5 | Không lưu, báo phải là số nguyên | Đạt |
| 218 | Xưởng tập kết, công ty · Giao khách trong nước: ô "Số thùng" gõ 2,5 | Không lưu, báo phải là số nguyên | Đạt |
| 225 | Xưởng tập kết, công ty · Xuất khẩu: ô "Số thùng" gõ 2,5 | Không lưu, báo phải là số nguyên | Đạt |

## B5. Ô chọn, ô ngày sai

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 49 | Trại giống · Xuất giống: ô "Xét nghiệm bệnh" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 50 | Trại giống · Xuất giống: ô "Ngày xuất giống" gõ "hôm qua" | Không lưu, báo phải là ngày | Đạt |
| 51 | Trại giống · Xuất giống: ô "Ngày xuất giống" là ngày mai | Không lưu, báo ngày chưa tới | Đạt |
| 52 | Trại giống · Xuất giống: ô "Giấy của trại có hạn đến" gõ "hôm qua" | Không lưu, báo phải là ngày | Đạt |
| 58 | Hộ nuôi · Thu hoạch: ô "Hình thức" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 59 | Hộ nuôi · Thu hoạch: ô "Giấy chứng nhận tiêu chuẩn có hạn đến" gõ "hôm qua" | Không lưu, báo phải là ngày | Đạt |
| 66 | Hộ nuôi · Thả giống: ô "Ngày thả" gõ "hôm qua" | Không lưu, báo phải là ngày | Đạt |
| 67 | Hộ nuôi · Thả giống: ô "Ngày thả" là ngày mai | Không lưu, báo ngày chưa tới | Đạt |
| 68 | Hộ nuôi · Dùng thuốc, chế phẩm: ô "Loại" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 69 | Hộ nuôi · Dùng thuốc, chế phẩm: ô "Ngày dùng" gõ "hôm qua" | Không lưu, báo phải là ngày | Đạt |
| 70 | Hộ nuôi · Dùng thuốc, chế phẩm: ô "Ngày dùng" là ngày mai | Không lưu, báo ngày chưa tới | Đạt |
| 71 | Hộ nuôi · Dùng thuốc, chế phẩm: ô "Ngày ngưng dùng trước thu hoạch" gõ "hôm qua" | Không lưu, báo phải là ngày | Đạt |
| 79 | Hộ nuôi · Nhật ký nuôi: ô "Tình trạng cua" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 100 | Thu gom · Nhận gom: ô "Tình trạng" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 101 | Thu gom · Nhận gom: ô "Hàng loại ra xử lý thế nào" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 117 | Đại lý, vựa · Nhập vựa: ô "Hàng loại ra xử lý thế nào" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 124 | Đại lý, vựa · Phân loại, buộc dây: ô "Hàng loại ra xử lý thế nào" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 129 | Đại lý, vựa · Giữ cua tại vựa: ô "Cách giữ" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 130 | Đại lý, vựa · Giữ cua tại vựa: ô "Bắt đầu giữ từ ngày" gõ "hôm qua" | Không lưu, báo phải là ngày | Đạt |
| 131 | Đại lý, vựa · Giữ cua tại vựa: ô "Bắt đầu giữ từ ngày" là ngày mai | Không lưu, báo ngày chưa tới | Đạt |
| 132 | Đại lý, vựa · Giữ cua tại vựa: ô "Giữ đến ngày" gõ "hôm qua" | Không lưu, báo phải là ngày | Đạt |
| 133 | Đại lý, vựa · Giữ cua tại vựa: ô "Giấy của vựa có hạn đến" gõ "hôm qua" | Không lưu, báo phải là ngày | Đạt |
| 150 | Sơ chế, chế biến · Chế biến: ô "Hạn sử dụng" gõ "hôm qua" | Không lưu, báo phải là ngày | Đạt |
| 166 | Đóng gói · Đóng thùng: ô "Hàng loại ra xử lý thế nào" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 168 | Đóng gói · Kiểm tra chất lượng: ô "Kết quả kiểm tra" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 169 | Đóng gói · Kiểm tra chất lượng: ô "Ngày kiểm nghiệm" gõ "hôm qua" | Không lưu, báo phải là ngày | Đạt |
| 170 | Đóng gói · Kiểm tra chất lượng: ô "Ngày kiểm nghiệm" là ngày mai | Không lưu, báo ngày chưa tới | Đạt |
| 171 | Đóng gói · Kiểm dịch, chứng thư: ô "Ngày cấp" gõ "hôm qua" | Không lưu, báo phải là ngày | Đạt |
| 172 | Đóng gói · Kiểm dịch, chứng thư: ô "Ngày cấp" là ngày mai | Không lưu, báo ngày chưa tới | Đạt |
| 173 | Đóng gói · Kiểm dịch, chứng thư: ô "Chứng thư có hạn đến" gõ "hôm qua" | Không lưu, báo phải là ngày | Đạt |
| 190 | Vận chuyển hàng không · Nhận hàng tại sân bay: ô "Tình trạng khi nhận" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 201 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: ô "Tình trạng" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 202 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: ô "Hàng loại ra xử lý thế nào" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 207 | Xưởng tập kết, công ty · Gắn giấy kiểm dịch: ô "Ngày cấp" gõ "hôm qua" | Không lưu, báo phải là ngày | Đạt |
| 208 | Xưởng tập kết, công ty · Gắn giấy kiểm dịch: ô "Ngày cấp" là ngày mai | Không lưu, báo ngày chưa tới | Đạt |
| 229 | Cửa khẩu, kênh vận chuyển · Nhận tại cửa khẩu: ô "Kênh" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 236 | Nhà nhập khẩu · Nhận hàng: ô "Tình trạng khi nhận" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 237 | Nhà nhập khẩu · Nhận hàng: ô "Hàng loại ra xử lý thế nào" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 244 | Bán hàng, phân phối · Nhập kho: ô "Hàng loại ra xử lý thế nào" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 248 | Dùng thuốc: ngày ngưng trước ngày dùng | Không lưu, báo ngày ngưng phải sau ngày dùng | Đạt |

## C. Hàng ít, hàng nhiều

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 250 | Tạo lô 0,3 kg (vài con cua) | Tạo được | Đạt |
| 251 | Tạo lô 0,001 kg | Tạo được (lớn hơn 0) | Đạt |
| 252 | Tạo lô 0 kg | Không tạo, báo phải lớn hơn 0 | Đạt |
| 253 | Tạo lô bỏ trống khối lượng | Không tạo, báo thiếu ô khối lượng | Đạt |
| 254 | Tạo lô số âm | Không tạo | Đạt |
| 255 | Lô 0,3 kg, cân lại 0,25 kg (hụt 0,05 kg) | Lưu luôn, coi là sai số cân (dưới 0,1 kg) | Đạt |
| 256 | Lô 0,3 kg, cân lại 0,15 kg (hụt một nửa) | Dừng lại hỏi lý do hao hụt | Đạt |
| 257 | Lô 1 kg, ghi 1,08 kg | Lưu luôn (chênh dưới 0,1 kg) | Đạt |
| 258 | Lô 1 kg, ghi 1,2 kg | Dừng lại hỏi: hàng không tự nặng thêm | Đạt |
| 259 | Tạo lô 5.000 kg | Tạo được | Đạt |
| 260 | Tạo lô 100.000 kg (mức tối đa một lần ghi) | Tạo được | Đạt |
| 261 | Tạo lô 100.001 kg | Không tạo, báo số quá lớn | Đạt |
| 262 | Gõ kg kiểu Việt "1.234,5" | Hiểu là 1234,5 kg | Đạt |
| 263 | Gõ kg kiểu máy tính "1234.5" | Hiểu là 1234,5 kg | Đạt |
| 264 | Lô 5.000 kg, cân lại hụt 100 kg (2%) | Lưu luôn (dưới mức hỏi 3%) | Đạt |
| 265 | Lô 5.000 kg, cân lại hụt 200 kg (4%) | Dừng lại hỏi lý do | Đạt |
| 266 | Lô 5.000 kg, cân lại tăng 90 kg (1,8%) | Lưu luôn (trong sai số cân 2%) | Đạt |
| 267 | Lô 5.000 kg, cân lại tăng 150 kg (3%) | Dừng lại hỏi | Đạt |
| 268 | Lô 2.000 kg chia 200 thùng | Tạo 200 thùng, mỗi thùng 10 kg, cộng lại đúng 2.000 kg | Đạt |
| 269 | Chia 501 thùng một lần | Không tạo, báo từ 1 đến 500 | Đạt |
| 270 | Xe lấy hàng 200 thùng một lần ghi | Lưu 200 lần ghi, mỗi thùng một lần, cùng một chuyến | Đạt |
| 271 | Ghi một lần 501 mã | Không lưu, báo tối đa 500 thùng | Đạt |

## D. Hàng lỗi, hàng loại ra

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 272 | Lô 100 kg, xưởng nhận 95 kg đạt và loại ra 5 kg | Lưu luôn: 95 + 5 = 100, không mất kg nào | Đạt |
| 273 | Lô 100 kg, ghi nhận 95 kg mà không ghi kg loại ra | Dừng lại hỏi lý do hụt 5 kg | Đạt |
| 274 | Lô 100 kg, nhận 95 kg, loại ra 3 kg (còn hụt 2 kg) | Lưu luôn: phần hụt 2% dưới mức hỏi | Đạt |
| 275 | Lô 100 kg, nhận 90 kg, loại ra 5 kg (còn hụt 5 kg) | Dừng lại hỏi lý do | Đạt |
| 276 | Người ghi bấm "Vẫn lưu" mà không ghi lý do | Không lưu, bắt ghi lý do | Đạt |
| 277 | Người ghi chọn lý do "Cua chết" rồi lưu | Lưu được; lần ghi giữ số kg trước đó và lý do | Đạt |
| 278 | Kg loại ra 120 kg trong khi lô chỉ có 100 kg | Không lưu, báo kg loại ra nhiều hơn lô | Đạt |
| 279 | Loại ra toàn bộ: nhận 0 kg, loại 100 kg | Lưu được, lô còn 0 kg | Đạt |
| 280 | Lô đã loại hết (0 kg) mà khâu sau ghi 5 kg | Dừng lại hỏi: lô đang ghi 0 kg | Đạt |
| 281 | Điểm gom nhận từ lái: 48 kg đạt, 2 kg loại (lô lái 50 kg) | Lưu luôn, có kg loại ra và cách xử lý | Đạt |
| 282 | Nhà nhập khẩu nhận 3 thùng 30 kg: đạt 28,5 kg, loại 1,5 kg | Lưu luôn, sổ kiểm soát ghi 1,5 kg loại ra | Đạt |
| 283 | Cửa hàng nhập kho thùng 10 kg: 9,6 kg đạt, 0,4 kg loại | Lưu luôn | Đạt |
| 284 | Phân loại ở vựa: 100 kg còn 97 kg, loại 3 kg cua yếu | Lưu luôn, lô còn 97 kg | Đạt |
| 285 | Lô có kg loại ra: trang công khai không hiện lý do chênh, không hiện kg trước đó | Trang người mua chỉ thấy số kg, không thấy ghi chú nội bộ | Đạt |

## E. Hao hụt, tăng khối lượng

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 286 | Hụt 2,9% (100 → 97,1 kg) | Lưu luôn | Đạt |
| 287 | Hụt 3,1% (100 → 96,9 kg) | Dừng lại hỏi lý do, chưa lưu | Đạt |
| 288 | Câu hỏi kèm đủ số liệu để người ghi xem lại | Trả về số kg đang ghi, số vừa nhập, phần chênh | Đạt |
| 289 | Xác nhận hao hụt 10 kg với lý do "Hao nước, cân lại nhẹ hơn" | Lưu; sổ kiểm soát: hao 10 kg, chưa rõ 0 kg | Đạt |
| 290 | Lý do chỉ gõ một ký tự | Không lưu, bắt ghi lý do rõ | Đạt |
| 291 | Lần ghi gửi lên sau lúc mất sóng, hụt 10 kg, app tự ghi "chưa giải thích" | Vẫn lưu (không mất lần ghi) nhưng sổ kiểm soát tính 10 kg là chưa rõ lý do | Đạt |
| 292 | Hụt dần qua 3 khâu, mỗi lần 2% (100 → 98 → 96,1 → 94,2) | Từng lần lưu luôn; sổ kiểm soát cộng dồn 5,8 kg chưa rõ và báo cần xem | Đạt |
| 293 | Tăng 5 kg (100 → 105) | Dừng lại hỏi, chưa lưu | Đạt |
| 294 | Xác nhận tăng 5 kg với lý do "Cân lần trước sai" | Lưu; sổ kiểm soát vẫn đánh dấu chuỗi hàng có khối lượng tăng | Đạt |
| 295 | Quét 1 thùng 10 kg rồi gõ 100 kg (số của cả chuyến) | Dừng lại, nhắc quét thêm các thùng cùng chuyến | Đạt |
| 296 | Kg kê khai trên tờ khai khác kg nhập (kê 60, nhập 50) | Lưu, trang lô báo "Kg kê khai khác kg nhập" | Đạt |
| 297 | Tờ khai ghi 50 kg; nhập 49 kg đạt và loại ra 1 kg | Không báo lệch: tờ khai khớp với kg đạt cộng kg loại ra | Đạt |
| 298 | Tờ khai ghi 60 kg; nhập 49 kg đạt và loại ra 1 kg | Vẫn báo "Kg kê khai khác kg nhập", có nêu số kg loại ra | Đạt |
| 299 | Giấy kiểm dịch ghi 100 kg cho lô đang 92 kg | Dừng lại hỏi vì số trên giấy nhiều hơn hàng thật | Đạt |
| 300 | Hủy lần cân lại sai: khối lượng lô quay về số trước | Lô trở lại 100 kg | Đạt |
| 301 | Hai lần cân ghi cùng một giờ: lần lưu sau cùng là khối lượng hiện tại | Lấy đúng lần lưu sau | Đạt |

## F. Ghi nhiều thùng một lần

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 302 | 3 thùng 10 kg, xưởng nhận tổng 30 kg | Lưu 3 lần ghi cùng chuyến | Đạt |
| 303 | 3 thùng, nhận tổng 29,5 kg (hụt 1,7%) | Lưu luôn; mỗi thùng được chia phần 9,83 kg | Đạt |
| 304 | 3 thùng, nhận tổng 27 kg (hụt 10%) | Dừng lại hỏi lý do | Đạt |
| 305 | 3 thùng, nhận tổng 40 kg | Dừng lại hỏi vì nhiều hơn tổng 3 thùng | Đạt |
| 306 | Quét trùng một thùng hai lần trong cùng chuyến | Chỉ ghi một lần cho thùng đó | Đạt |
| 307 | Trong chuyến có một mã không có trong hệ thống | Không lưu cả chuyến, báo mã không thấy | Đạt |
| 308 | Trong chuyến có một thùng thuộc lô đã hủy | Không lưu, báo có lô đã hủy | Đạt |
| 309 | Xe chỉ ghi biển số, không có ô kg | Lưu; khối lượng thùng không đổi | Đạt |
| 310 | Gửi sân bay 3 kiện nhưng ghi 2,5 kiện | Không lưu, số kiện phải là số nguyên | Đạt |
| 311 | Tiền của chuyến nhiều thùng chỉ tính một lần | Sổ tiền có một dòng cho cả chuyến | Đạt |

## G. Sơ chế, chế biến

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 312 | Lô 100 kg: vào 100, ra 92 | Lưu luôn (hao khi sơ chế là bình thường) | Đạt |
| 313 | Kg ra 105 nhiều hơn kg vào 100 | Dừng lại hỏi | Đạt |
| 314 | Kg vào 120 trong khi lô chỉ có 100 kg | Dừng lại hỏi | Đạt |
| 315 | Kg vào 80 trong khi lô có 100 kg (20 kg chưa đưa vào) | Dừng lại hỏi phần 20 kg | Đạt |
| 316 | Chỉ ghi kg ra 60, không ghi kg vào | Lưu (không coi là hao hụt bất thường khi chế biến) | Đạt |
| 317 | Chỉ ghi kg ra 130 cho lô 100 kg | Dừng lại hỏi | Đạt |
| 318 | Chế biến có hạn sử dụng ngày tương lai | Lưu được | Đạt |
| 319 | Bảo quản kho lạnh âm 18 độ | Lưu được | Đạt |
| 320 | Sơ chế vào 100 kg, ra 92 kg: xem sổ kiểm soát của công ty | Ghi riêng 8 kg là hao khi sơ chế, chế biến; không tính "chưa rõ lý do", không báo đỏ; phần đối chiếu của lô không nhắc | Đạt |
| 321 | Chỉ ghi kg ra 60 cho lô 100 kg: xem sổ kiểm soát | 40 kg là hao khi sơ chế, chế biến; không tính "chưa rõ lý do" | Đạt |
| 322 | Kg vào 98 của lô 100 kg (thiếu 2 kg, chưa tới mức app hỏi), ra 90 kg | 8 kg là hao chế biến; 2 kg không đưa vào vẫn tính "chưa rõ lý do" | Đạt |
| 323 | Kg vào 80 của lô 100 kg có ghi lý do, ra 75 kg | Cả 25 kg đều đã có giải thích (lý do người ghi nêu và 5 kg hao chế biến) | Đạt |
| 324 | Sơ chế rồi chế biến nối tiếp: 100 kg còn 92 kg, rồi còn 60 kg | Hiện còn 60 kg; hao chế biến cộng dồn 40 kg; không có kg nào chưa rõ lý do | Đạt |
| 325 | Sau sơ chế còn 92 kg, xưởng cân nhận 85 kg không ghi lý do được (mất sóng) | Phần hụt 7 kg sau sơ chế vẫn tính "chưa rõ lý do": hao chế biến không che phần hụt ở khâu khác | Đạt |

## H. Gộp lô

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 326 | Gộp 2 lô 10 kg và 20 kg | Lô gộp 30 kg; hai lô nguồn chuyển "đã gộp" | Đạt |
| 327 | Lô A cân lại còn 9,8 kg rồi mới gộp với lô B 20 kg | Lô gộp lấy số cân mới: 29,8 kg | Đạt |
| 328 | Gộp lại một lô đã gộp rồi | Không cho, vì khối lượng sẽ bị tính hai lần | Đạt |
| 329 | Gộp chỉ một lô | Không cho, cần ít nhất 2 lô | Đạt |
| 330 | Gộp cùng một lô chọn hai lần | Không cho (coi là một lô) | Đạt |
| 331 | Gộp với lô đã hủy | Không cho | Đạt |
| 332 | Gộp với mã lô không tồn tại | Không cho | Đạt |
| 333 | Gộp với lô đã chia thùng | Không cho, phải chọn từng thùng | Đạt |
| 334 | Gộp 60 lô của 60 hộ khác nhau | Lô gộp bằng tổng; giữ liên kết về đủ 60 hộ | Đạt |
| 335 | Người ở khâu vận chuyển bấm gộp lô | Không cho (khâu này không gộp lô) | Đạt |
| 336 | Hủy lần gộp nhầm | Lô gộp bị hủy; hai lô nguồn trở lại "đang theo dõi" | Đạt |
| 337 | Hủy lần gộp khi lô gộp đã có khâu sau ghi | Không cho, phải hủy các lần ghi sau trước | Đạt |
| 338 | Sổ kiểm soát sau khi gộp 10 + 20 | Mua vào 30, hiện còn 30, hao hụt 0 | Đạt |

## I. Tách lô

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 339 | Tách 30 kg thành 10; 10; 10 | 3 phần, không còn dư | Đạt |
| 340 | Tách 30 kg thành 10; 10 (còn dư 10 kg) | App tự giữ 10 kg dư thành phần thứ ba, không mất kg | Đạt |
| 341 | Tách 30 kg thành 20; 15 (cộng 35 kg) | Không cho, báo nhiều hơn khối lượng lô | Đạt |
| 342 | Tách 30 kg thành 14,98; 14,98, chọn phần dư 0,04 kg là hao hụt | Lưu, không cần lý do (dưới mức hỏi) | Đạt |
| 343 | Tách 30 kg thành 12; 13, chọn phần dư 5 kg là hao hụt, không ghi lý do | Không lưu, bắt ghi lý do | Đạt |
| 344 | Tách như trên, có ghi lý do "Cua chết" | Lưu 2 phần, ghi hao hụt 5 kg có lý do | Đạt |
| 345 | Tách chỉ ghi một phần | Không cho, cần ít nhất 2 phần | Đạt |
| 346 | Tách có phần ghi 0 hoặc chữ | Bỏ qua phần sai; còn dưới 2 phần thì báo lỗi | Đạt |
| 347 | Tách lại lô đã tách | Không cho | Đạt |
| 348 | Tách lô đã gộp vào lô khác | Không cho | Đạt |
| 349 | Tách sau khi cân lại (lô 30 kg cân lại 29 kg) thành 15; 15 | Không cho vì 30 kg nhiều hơn 29 kg hiện có | Đạt |
| 350 | Tách thành 201 phần | Không cho, tối đa 200 phần | Đạt |
| 351 | Hủy lần tách nhầm | Các phần con bị hủy, lô trở lại để tách lại | Đạt |
| 352 | Mỗi phần tách vẫn truy về đúng hộ ban đầu | Phần con mang mã hộ của lô gốc | Đạt |

## K. Đóng thùng

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 353 | Lô 30 kg chia 3 thùng, để trống kg mỗi thùng | Mỗi thùng 10 kg; mã thùng là mã lô thêm -T001… | Đạt |
| 354 | Lô 30 kg đóng 3 thùng × 12 kg (36 kg) | Dừng lại hỏi vì nhiều hơn lô 6 kg, chưa tạo thùng nào | Đạt |
| 355 | Xác nhận đóng 36 kg từ lô 30 kg với lý do "Cân lần trước sai" | Tạo thùng; sổ kiểm soát báo khối lượng lệch khi đóng thùng | Đạt |
| 356 | Lô 30 kg: đóng 2 thùng × 10 kg, sau đó đóng thêm 1 thùng để trống kg | Thùng thứ ba nhận đúng 10 kg còn lại | Đạt |
| 357 | Lô đã chia hết vào thùng mà bấm đóng thêm | Không cho, báo đã chia hết, cân lại nếu còn hàng | Đạt |
| 358 | Lô 30 kg chỉ đóng 3 thùng × 9 kg (thiếu 3 kg) | Tạo thùng; sổ kiểm soát chỉ ra 3 kg chưa vào thùng | Đạt |
| 359 | Số thùng 0, số âm, hoặc gõ chữ | Không cho, báo từ 1 đến 500 | Đạt |
| 360 | Kg mỗi thùng gõ 0 | Không cho | Đạt |
| 361 | Chia thùng từ một mã thùng | Không cho | Đạt |
| 362 | Chia thùng lô đã hủy | Không cho | Đạt |
| 363 | Khâu vận chuyển bấm chia thùng | Không cho (khâu này không đóng thùng) | Đạt |
| 364 | Đóng thùng trên điện thoại từ 2 lô 12 kg và 18 kg thành 3 thùng | Gộp rồi chia: 3 thùng × 10 kg, giữ liên kết về 2 lô | Đạt |
| 365 | Đóng thùng trên điện thoại vượt số kg (2 lô 30 kg, 3 thùng × 12 kg) | Dừng lại hỏi; không gộp, không tạo gì | Đạt |
| 366 | Hủy lần đóng thùng nhầm | 3 thùng bị hủy, lô trở lại để đóng lại | Đạt |
| 367 | Hủy lần đóng thùng khi một thùng đã được khâu sau ghi | Không cho, báo thùng đã có lần ghi | Đạt |
| 368 | Quét mã lô đã chia thùng rồi ghi khối lượng mới cho lô | Vẫn ghi được cho riêng lô; sổ kiểm soát cộng phần thay đổi sau khi chia | Đạt |

## L. Hủy lần ghi, hoàn tác

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 369 | Hủy lần ghi tạo lô (tạo nhầm) | Lô bị hủy luôn, khối lượng không còn nằm trong sổ | Đạt |
| 370 | Hủy lần ghi tạo lô khi lô đã chia thùng | Không cho, phải hủy bước sau trước | Đạt |
| 371 | Hủy lần ghi tạo lô khi lô đã có lần cân lại ở khâu sau | Không cho, phải hủy lần ghi sau trước (không để hàng chạy tiếp mà mất gốc) | Đạt |
| 372 | Hủy lần cân lại trước, rồi hủy lần ghi tạo lô | Cho hủy theo đúng thứ tự; lô bị hủy | Đạt |
| 373 | Hủy mà không ghi lý do | Không cho, bắt ghi lý do hủy | Đạt |
| 374 | Bấm hủy hai lần cùng một lần ghi | Lần hai báo đã hủy, không lỗi | Đạt |
| 375 | Người ở khâu tự hủy lần ghi | Không cho, chỉ công ty hủy | Đạt |
| 376 | Ghi tiếp vào lô đã hủy | Không cho | Đạt |
| 377 | Hủy lần ghi không tồn tại | Báo không thấy lần ghi | Đạt |
| 378 | Lần ghi đã hủy không còn tính vào sản lượng từng khâu | Bảng sản lượng theo khâu không cộng lần đã hủy | Đạt |

## M. Công ty sửa khối lượng

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 379 | Công ty sửa lô 150 kg thành 15 kg (gõ nhầm lúc tạo), có lý do | Không sửa đè: thêm lần ghi "Công ty sửa khối lượng" có số cũ, số mới, lý do | Đạt |
| 380 | Công ty sửa khối lượng mà không ghi lý do | Không cho | Đạt |
| 381 | Lưu thông tin lô mà không đổi số kg | Không sinh lần ghi sửa khối lượng | Đạt |
| 382 | Sửa khối lượng về 0 hoặc số âm | Không cho | Đạt |
| 383 | Người ở khâu gọi lệnh sửa lô | Không cho | Đạt |
| 384 | Lần "Công ty sửa khối lượng" và "Công ty kiểm soát" trên trang công khai | Không hiện cho người mua | Đạt |
| 385 | Việc nội bộ của công ty không làm lô "nhảy" sang khâu xuất khẩu | Khâu hiện tại của lô vẫn là khâu ghi thật gần nhất | Đạt |

## N. Bán lẻ từng phần

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 386 | Thùng 10 kg, bán 2 kg | Lưu luôn, không coi là hao hụt | Đạt |
| 387 | Bán tiếp 3 kg rồi 5 kg (vừa hết thùng) | Lưu cả hai; đã bán 10 kg | Đạt |
| 388 | Thùng 10 kg đã bán 9 kg, ghi bán thêm 2 kg | Dừng lại hỏi vì nhiều hơn số còn lại 1 kg | Đạt |
| 389 | Xác nhận bán vượt với lý do | Lưu, có lý do | Đạt |
| 390 | Hủy một lần bán nhầm | Số đã bán giảm lại | Đạt |
| 391 | Bán lẻ có giá 450.000 đ/kg, trả đủ | Tính thành tiền 900.000 đ cho 2 kg | Đạt |

## P. Kiểm soát của công ty

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 392 | Chuỗi mẫu: mua 2 hộ 20 + 30 kg → gộp → phân loại loại 1 kg → 5 thùng → xưởng nhận hụt 2 kg có lý do → giao khách | Mua vào 50, đã giao 47, hao 3, loại ra 1, chưa rõ 0 | Đạt: 2 điểm chênh |
| 393 | Các điểm chênh của chuỗi mẫu | Hai điểm: phân loại −1 kg (loại ra), xưởng nhận −2 kg (Cua chết) | Đạt |
| 394 | Bảng sản lượng qua từng khâu của chuỗi mẫu | Mua tại ao 50 kg (2 lần), phân loại 49 kg, xưởng nhận 47 kg (tính một lần cho 5 thùng) | Đạt |
| 395 | Chưa kiểm thì chuỗi mang dấu "Chưa kiểm soát" | Có dấu chưa kiểm (không tính là lỗi) | Đạt |
| 396 | Công ty ghi kiểm soát: Đạt | Lưu người kiểm, giờ kiểm; hết dấu chưa kiểm | Đạt |
| 397 | Sau khi kiểm có khâu ghi thêm (nhà nhập khẩu nhận hàng) | Chuỗi mang dấu "Có lần ghi mới sau khi kiểm" | Đạt |
| 398 | Ghi kiểm soát "Chưa đạt" mà không ghi điểm chưa đạt | Không cho | Đạt |
| 399 | Ghi kiểm soát "Chưa đạt" có ghi rõ điểm chưa đạt | Chuỗi mang dấu "Kiểm soát: chưa đạt" | Đạt |
| 400 | Người ở khâu mở sổ kiểm soát | Không cho, chỉ công ty xem | Đạt |
| 401 | Hộ nuôi mở sổ kiểm soát | Không cho | Đạt |
| 402 | Lô hộ nuôi tự báo chưa được công ty xác nhận | Chuỗi mang dấu "lần ghi chờ xác nhận" | Đạt |
| 403 | Tổng của sổ kiểm soát bằng tổng các chuỗi | Kg mua vào = cộng từng chuỗi; hao hụt = mua vào − hiện còn | Đạt |
| 404 | Lọc sổ kiểm soát theo mã hộ | Chỉ ra chuỗi có hộ đó | Đạt |
| 405 | Lọc theo khoảng ngày không có hàng | Không có chuỗi nào, tổng bằng 0 | Đạt |

## Q. Hộ nuôi, người ghi giúp

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 406 | Hộ báo thu hoạch 12 kg | Lưu, mã hộ lấy theo tài khoản, chờ công ty xác nhận | Đạt |
| 407 | Hộ quên nhập khối lượng | Không lưu, báo thiếu ô khối lượng | Đạt |
| 408 | Hộ gõ khối lượng bằng chữ "mười hai ký" | Không lưu, báo phải là số | Đạt |
| 409 | Hộ gõ 0 kg | Không lưu | Đạt |
| 410 | Hộ H21 cố ghi mã hộ khác (H99) | App vẫn ghi cho đúng hộ H21 | Đạt |
| 411 | Lô hộ tự báo: người mua quét tem trước khi công ty xác nhận | Chưa hiện lần thu hoạch | Đạt |
| 412 | Người ghi giúp báo thu hoạch cho hộ H22 trong danh sách | Lưu cho hộ H22, xã theo danh sách | Đạt |
| 413 | Người ghi giúp báo cho hộ không nằm trong danh sách | Không cho | Đạt |
| 414 | Người ghi giúp quên chọn hộ | Không cho | Đạt |
| 415 | Hộ ghi nhật ký cho ăn 2,5 kg | Lưu vào nhật ký ao của hộ | Đạt |
| 416 | Hộ ghi thả giống ngày mai | Không lưu, ngày chưa tới | Đạt |
| 417 | Hộ ghi thả giống 500,5 con | Không lưu, số con phải là số nguyên | Đạt |
| 418 | Hộ cố ghi việc của khâu vận chuyển lên một thùng | Không cho | Đạt |
| 419 | Hộ thấy giá, tỉ giá của công ty | Không thấy (danh sách giá để trống) | Đạt |
| 420 | Hộ mở trang in biểu mẫu | Không cho | Đạt |
| 421 | Lái mua tại ao của hộ H21 đã đăng ký xã | Lô tự lấy xã của hộ theo đăng ký | Đạt |
| 422 | Lái quên ghi mã hộ | Không lưu, báo thiếu ô mã hộ | Đạt |

## R. Logic trước sau, quyền

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 423 | Giờ ghi ở tương lai 2 ngày (đồng hồ máy sai) | Không lưu, báo xem lại ngày giờ | Đạt |
| 424 | Giờ ghi năm 2019 | Không lưu, báo ngày giờ quá cũ | Đạt |
| 425 | Lô tạo từ 2 ngày trước, hôm nay ghi bù một việc của hôm qua | Lưu được, giữ đúng giờ ghi bù | Đạt |
| 426 | Lô vừa tạo hôm nay mà ghi một việc với giờ của hôm qua (chọn nhầm ngày) | Không lưu, báo giờ ghi sớm hơn lúc lô được tạo | Đạt |
| 427 | Điện thoại người ghi chạy chậm 3 phút so với máy tạo lô | Vẫn lưu; lần ghi được xếp ngay sau lúc tạo lô nên số cân mới vẫn là số hiện tại | Đạt |
| 428 | Thùng vừa đóng xong, xe ghi lấy hàng với giờ trước lúc đóng thùng 2 giờ | Không lưu, báo giờ ghi sớm hơn lúc thùng được tạo | Đạt |
| 429 | Cùng một lần ghi gửi hai lần (mạng chập chờn) | Chỉ lưu một lần, không ghi đôi | Đạt |
| 430 | Cùng một lô mới gửi hai lần | Chỉ tạo một lô | Đạt |
| 431 | Gửi lại lần ghi đã lưu sau khi lô đã đổi khối lượng | Trả lại bản đã lưu, không hỏi lại, không ghi thêm | Đạt |
| 432 | Mã lần ghi có ký tự lạ | Không lưu | Đạt |
| 433 | Việc không có ở khâu (khâu vận chuyển ghi "Nhập vựa") | Không lưu | Đạt |
| 434 | Người khâu vận chuyển ghi thay khâu xưởng | Không cho | Đạt |
| 435 | Quét mã không có trong hệ thống | Báo không thấy mã | Đạt |
| 436 | Ghi vào tem còn trống (chưa gán vào hàng) | Không lưu, nhắc gán tem trước | Đạt |
| 437 | Gán tem trống vào lô rồi ghi bằng mã tem | Ghi được vào đúng lô | Đạt |
| 438 | Gán tem vào lô đã hủy | Không cho | Đạt |
| 439 | Không đăng nhập mà gọi lệnh ghi | Không cho | Đạt |
| 440 | Ghi chú dài 5.000 ký tự | Lưu, cắt còn 300 ký tự | Đạt |
| 441 | Ô chữ có thẻ HTML | Lưu như chữ thường; trang công khai không chạy mã | Đạt |
| 442 | Khâu sau vẫn ghi được khi khâu trước chưa ghi (vựa quên ghi giao hàng) | Lưu; hành trình công khai ghi đúng những khâu đã ghi | Đạt |
| 443 | Người ở khâu xem lô của khâu khác qua lệnh quản trị | Không cho | Đạt |
| 444 | Tra mã: người ở khâu không thấy giá, tên người ghi của khâu khác | Chỉ thấy việc, khâu, giờ, kg | Đạt |

## S. Mã lô của công ty

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 445 | Mẫu mặc định | Mã dạng TXC-ngày-5 ký tự ngẫu nhiên | Đạt |
| 446 | Đặt mẫu LO-{YY}{MM}{DD}-{STT3} | Hai lô liên tiếp mang số thứ tự 001, 002 | Đạt |
| 447 | Mã thùng của lô đặt theo mẫu công ty | Mã lô thêm -T001, -T002 | Đạt |
| 448 | Lô gộp cũng đánh mã theo mẫu công ty | Mã lô gộp nối tiếp số thứ tự | Đạt |
| 449 | Đặt tiền tố công ty ANP với mẫu {MA}{YYYY}-{STT4} | Mã dạng ANP2026-0001 | Đạt |
| 450 | Mẫu có phần ngẫu nhiên 6 ký tự: CUA-{RAND6} | Mã dạng CUA- và 6 ký tự | Đạt |
| 451 | Mẫu không có số thứ tự hay phần ngẫu nhiên (LO-{NGAY}) | Không cho lưu, vì mọi lô trong ngày sẽ trùng mã | Đạt |
| 452 | Mẫu có ký tự lạ (lô_{STT}) | Không cho lưu | Đạt |
| 453 | Mẫu có ô không đúng ({THANG}-{STT}) | Không cho lưu | Đạt |
| 454 | Tiền tố 1 ký tự hoặc có dấu cách | Không cho lưu | Đạt |
| 455 | Xem thử mã trước khi lưu | Trả về mã ví dụ theo mẫu đang gõ, chưa lưu gì | Đạt |
| 456 | Công ty tự đặt mã cho một lô: LO-XUAT-2026-A1 | Lô mang đúng mã công ty gõ | Đạt |
| 457 | Công ty tự đặt mã trùng mã đã có | Không cho, báo mã đã có | Đạt |
| 458 | Công ty tự đặt mã có dấu và dấu cách | Không cho, báo chỉ dùng chữ in hoa không dấu, số, gạch ngang | Đạt |
| 459 | Công ty tự đặt mã cho lô gộp | Lô gộp mang mã công ty gõ | Đạt |
| 460 | Người ở khâu gửi kèm mã tự đặt | App bỏ qua, tự đánh mã theo mẫu công ty | Đạt |
| 461 | Tem in sẵn không theo mẫu có số thứ tự | Mã tem luôn ngẫu nhiên, không đoán được | Đạt |
| 462 | Xóa mẫu, xóa tiền tố | Trở về mẫu mặc định TXC-ngày-ngẫu nhiên | Đạt |
| 463 | Đổi mẫu không làm đổi mã các lô đã cấp | Lô cũ vẫn tra được bằng mã cũ | Đạt |

## T. Biểu mẫu in

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 464 | Biên bản giao nhận của lô có 4 thùng | Có tiêu đề, đủ 4 mã thùng, tổng kg, ba ô ký | Đạt |
| 465 | Biên bản giao nhận không in giá mua, không in tên người | Không có giá, không có tên tài khoản | Đạt |
| 466 | Tài xế in biên bản ngay sau khi ghi lấy 4 thùng | In được, liệt kê đúng 4 thùng của chuyến, có biển số xe đã ghi | Đạt |
| 467 | Người khâu khác in biên bản của cùng chuyến | In được nhưng không điền sẵn biển số do người khác ghi | Đạt |
| 468 | In biên bản theo danh sách mã vừa quét | Liệt kê đúng các mã | Đạt |
| 469 | Chưa vào app mà mở trang in | Không cho | Đạt |
| 470 | Bảng kê nguồn gốc nguyên liệu của lô gộp 2 hộ | Liệt kê 2 hộ, ngày mua, số kg; tổng 40 kg | Đạt |
| 471 | Bảng kê không in giá mua, không in họ tên hộ | Không có giá; cột họ tên để trống | Đạt |
| 472 | Bảng kê của một thùng (lô gốc chia 4 thùng) | Ghi phần kg của mỗi hộ đi vào thùng này, cộng 10 kg | Đạt |
| 473 | Người ở khâu mở bảng kê nguồn gốc | Không cho (chỉ tài khoản công ty) | Đạt |
| 474 | Phiếu theo dõi lô | Có bảng đối chiếu sản lượng, hành trình các khâu, chỗ ký người kiểm soát | Đạt |
| 475 | Phiếu theo dõi lô in cả các bước sau khi chia thùng | Lần xe lấy 4 thùng in thành một dòng "4 thùng", không in 4 dòng lặp lại | Đạt |
| 476 | Phiếu theo dõi của một thùng | In hành trình từ hộ nuôi tới thùng đó (mua tại ao, gộp lô, đóng thùng, xe lấy hàng) | Đạt |
| 477 | Phiếu theo dõi lô sau khi công ty ghi kiểm soát Đạt | In kết quả kiểm soát | Đạt |
| 478 | In biểu mẫu của mã lô không tồn tại | Báo không thấy lô | Đạt |
| 479 | Biểu mẫu ghi rõ là mẫu chung của app | Có dòng nhắc chưa phải mẫu do cơ quan nhà nước ban hành | Đạt |
| 480 | Trang in không chứa chữ Hán | Không có ký tự chữ Hán | Đạt |
| 481 | Mỗi lần in được ghi vào nhật ký thao tác | Nhật ký có dòng in biểu mẫu | Đạt |
