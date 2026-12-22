# Bảng tình huống thử ở từng khâu

Bảng này do bộ kiểm thử tự ghi ra khi chạy (tệp test/tinh-huong.test.js). Lần chạy gần nhất: 21/12/2026.
Tổng số tình huống: 439. Đạt: 439. Không đạt: 0.
Toàn bộ tên người, mã hộ, khách hàng trong các tình huống là dữ liệu giả định.

## Tóm tắt theo nhóm

| Nhóm tình huống | Số tình huống | Đạt | Không đạt |
|---|---|---|---|
| A. Nhập đủ mọi ô ở từng việc | 36 | 36 | 0 |
| B1. Bỏ trống ô bắt buộc | 17 | 17 | 0 |
| B2. Ô số gõ chữ | 44 | 44 | 0 |
| B3. Ô số âm, số quá lớn | 80 | 80 | 0 |
| B5. Ô chọn, ô ngày sai | 22 | 22 | 0 |
| B4. Ô đếm phải là số nguyên | 8 | 8 | 0 |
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
| 1 | Hộ nuôi · Thu hoạch: điền tất cả 8 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 8 ô đã lưu |
| 2 | Hộ nuôi · Cho ăn: điền tất cả 3 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 3 ô đã lưu |
| 3 | Hộ nuôi · Thả giống: điền tất cả 4 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 4 ô đã lưu |
| 4 | Hộ nuôi · Dùng thuốc, chế phẩm: điền tất cả 5 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 5 ô đã lưu |
| 5 | Thương lái · Mua tại ao: điền tất cả 11 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 13 ô đã lưu |
| 6 | Thương lái · Giao cho điểm gom: điền tất cả 2 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 2 ô đã lưu |
| 7 | Thu gom · Nhận gom: điền tất cả 14 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 16 ô đã lưu |
| 8 | Thu gom · Giao cho vựa: điền tất cả 2 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 2 ô đã lưu |
| 9 | Đại lý, vựa · Nhập vựa: điền tất cả 14 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 16 ô đã lưu |
| 10 | Đại lý, vựa · Phân loại, buộc dây: điền tất cả 4 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 4 ô đã lưu |
| 11 | Đại lý, vựa · Giao cho công ty: điền tất cả 2 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 2 ô đã lưu |
| 12 | Sơ chế, chế biến · Sơ chế: điền tất cả 4 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 4 ô đã lưu |
| 13 | Sơ chế, chế biến · Chế biến: điền tất cả 5 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 5 ô đã lưu |
| 14 | Sơ chế, chế biến · Bảo quản: điền tất cả 2 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 2 ô đã lưu |
| 15 | Đóng gói · Đóng thùng: điền tất cả 7 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 7 ô đã lưu |
| 16 | Đóng gói · Dán nhãn: điền tất cả 1 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 1 ô đã lưu |
| 17 | Vận chuyển · Lấy hàng: điền tất cả 5 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 5 ô đã lưu |
| 18 | Vận chuyển · Dừng giữa đường: điền tất cả 2 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 2 ô đã lưu |
| 19 | Vận chuyển · Đến nơi, giao hàng: điền tất cả 3 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 3 ô đã lưu |
| 20 | Vận chuyển hàng không · Gửi hàng tại sân bay: điền tất cả 5 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 5 ô đã lưu |
| 21 | Vận chuyển hàng không · Nhận hàng tại sân bay: điền tất cả 3 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 3 ô đã lưu |
| 22 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: điền tất cả 12 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 16 ô đã lưu |
| 23 | Xưởng tập kết, công ty · Gắn giấy kiểm dịch: điền tất cả 4 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 4 ô đã lưu |
| 24 | Xưởng tập kết, công ty · Lập chứng từ: điền tất cả 6 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 6 ô đã lưu |
| 25 | Xưởng tập kết, công ty · Giao khách trong nước: điền tất cả 8 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 12 ô đã lưu |
| 26 | Xưởng tập kết, công ty · Xuất khẩu: điền tất cả 11 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 15 ô đã lưu |
| 27 | Cửa khẩu, kênh vận chuyển · Nhận tại cửa khẩu: điền tất cả 4 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 4 ô đã lưu |
| 28 | Cửa khẩu, kênh vận chuyển · Thông quan xuất: điền tất cả 3 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 3 ô đã lưu |
| 29 | Cửa khẩu, kênh vận chuyển · Qua biên: điền tất cả 2 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 2 ô đã lưu |
| 30 | Nhà nhập khẩu · Nhận hàng: điền tất cả 11 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 15 ô đã lưu |
| 31 | Bán hàng, phân phối · Nhập kho: điền tất cả 9 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 13 ô đã lưu |
| 32 | Bán hàng, phân phối · Bán cho khách: điền tất cả 6 ô | Lưu được, mọi ô đã điền đều có trong lần ghi | Đạt: 10 ô đã lưu |
| 33 | Hộ nuôi · Thu hoạch: tạo lô mới, điền tất cả ô | Tạo được lô, khối lượng lô bằng ô khối lượng | Đạt: lô 100 kg |
| 34 | Thương lái · Mua tại ao: tạo lô mới, điền tất cả ô | Tạo được lô, khối lượng lô bằng ô khối lượng | Đạt: lô 100 kg |
| 35 | Thu gom · Nhận gom: tạo lô mới, điền tất cả ô | Tạo được lô, khối lượng lô bằng ô khối lượng | Đạt: lô 99 kg |
| 36 | Đại lý, vựa · Nhập vựa: tạo lô mới, điền tất cả ô | Tạo được lô, khối lượng lô bằng ô khối lượng | Đạt: lô 99 kg |

## B1. Bỏ trống ô bắt buộc

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 37 | Hộ nuôi · Thu hoạch: bỏ trống ô "Mã hộ nuôi" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 38 | Hộ nuôi · Thu hoạch: bỏ trống ô "Khối lượng (kg)" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 54 | Thương lái · Mua tại ao: bỏ trống ô "Mua từ hộ (mã hộ)" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 55 | Thương lái · Mua tại ao: bỏ trống ô "Khối lượng (kg)" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 59 | Thương lái · Giao cho điểm gom: bỏ trống ô "Giao cho" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 63 | Thu gom · Nhận gom: bỏ trống ô "Nhận từ (lái, hộ)" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 64 | Thu gom · Nhận gom: bỏ trống ô "Khối lượng (kg)" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 76 | Thu gom · Giao cho vựa: bỏ trống ô "Giao cho" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 80 | Đại lý, vựa · Nhập vựa: bỏ trống ô "Nhận từ" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 81 | Đại lý, vựa · Nhập vựa: bỏ trống ô "Khối lượng (kg)" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 99 | Đại lý, vựa · Giao cho công ty: bỏ trống ô "Giao cho" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 138 | Vận chuyển · Đến nơi, giao hàng: bỏ trống ô "Giao cho" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 149 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: bỏ trống ô "Nhận từ" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 161 | Xưởng tập kết, công ty · Gắn giấy kiểm dịch: bỏ trống ô "Số giấy chứng nhận kiểm dịch" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 170 | Xưởng tập kết, công ty · Giao khách trong nước: bỏ trống ô "Khách mua" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 177 | Xưởng tập kết, công ty · Xuất khẩu: bỏ trống ô "Khách nước ngoài" | Không lưu, báo đúng tên ô còn thiếu | Đạt |
| 207 | Sau tất cả các lần nhập sai ở trên: lô dùng để thử không có thêm lần ghi nào | Số lần ghi của lô giữ nguyên | Đạt |

## B2. Ô số gõ chữ

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 39 | Hộ nuôi · Thu hoạch: ô "Khối lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 43 | Hộ nuôi · Cho ăn: ô "Lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 46 | Hộ nuôi · Thả giống: ô "Số lượng con" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 56 | Thương lái · Mua tại ao: ô "Khối lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 60 | Thương lái · Giao cho điểm gom: ô "Khối lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 65 | Thu gom · Nhận gom: ô "Khối lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 68 | Thu gom · Nhận gom: ô "Số hộ trong lô" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 71 | Thu gom · Nhận gom: ô "Kg loại ra (chết, yếu, không đạt)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 77 | Thu gom · Giao cho vựa: ô "Khối lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 82 | Đại lý, vựa · Nhập vựa: ô "Khối lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 85 | Đại lý, vựa · Nhập vựa: ô "Kg kê khai trên tờ khai" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 88 | Đại lý, vựa · Nhập vựa: ô "Kg loại ra (chết, yếu, không đạt)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 92 | Đại lý, vựa · Phân loại, buộc dây: ô "Khối lượng sau phân loại (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 95 | Đại lý, vựa · Phân loại, buộc dây: ô "Kg loại ra (chết, yếu, không đạt)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 100 | Đại lý, vựa · Giao cho công ty: ô "Khối lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 103 | Sơ chế, chế biến · Sơ chế: ô "Kg vào" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 106 | Sơ chế, chế biến · Sơ chế: ô "Kg ra" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 109 | Sơ chế, chế biến · Chế biến: ô "Kg vào" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 112 | Sơ chế, chế biến · Chế biến: ô "Kg thành phẩm" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 116 | Sơ chế, chế biến · Bảo quản: ô "Nhiệt độ (°C)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 119 | Đóng gói · Đóng thùng: ô "Số thùng" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 122 | Đóng gói · Đóng thùng: ô "Khối lượng tịnh (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 125 | Đóng gói · Đóng thùng: ô "Cả bì (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 128 | Đóng gói · Đóng thùng: ô "Kg loại ra (chết, yếu, không đạt)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 132 | Vận chuyển · Lấy hàng: ô "Nhiệt độ thùng (°C)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 135 | Vận chuyển · Dừng giữa đường: ô "Nhiệt độ thùng (°C)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 139 | Vận chuyển · Đến nơi, giao hàng: ô "Nhiệt độ thùng (°C)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 142 | Vận chuyển hàng không · Gửi hàng tại sân bay: ô "Số kiện gửi" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 145 | Vận chuyển hàng không · Nhận hàng tại sân bay: ô "Số kiện nhận" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 150 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: ô "Khối lượng tịnh (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 153 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: ô "Số con chết" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 156 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: ô "Kg loại ra (chết, yếu, không đạt)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 162 | Xưởng tập kết, công ty · Gắn giấy kiểm dịch: ô "Khối lượng trên giấy (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 167 | Xưởng tập kết, công ty · Lập chứng từ: ô "Khối lượng tịnh (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 171 | Xưởng tập kết, công ty · Giao khách trong nước: ô "Khối lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 174 | Xưởng tập kết, công ty · Giao khách trong nước: ô "Số thùng" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 178 | Xưởng tập kết, công ty · Xuất khẩu: ô "Khối lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 181 | Xưởng tập kết, công ty · Xuất khẩu: ô "Số thùng" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 184 | Cửa khẩu, kênh vận chuyển · Nhận tại cửa khẩu: ô "Khối lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 188 | Nhà nhập khẩu · Nhận hàng: ô "Kg nhận" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 191 | Nhà nhập khẩu · Nhận hàng: ô "Kg loại ra (chết, yếu, không đạt)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 196 | Bán hàng, phân phối · Nhập kho: ô "Khối lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 199 | Bán hàng, phân phối · Nhập kho: ô "Kg loại ra (chết, yếu, không đạt)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |
| 203 | Bán hàng, phân phối · Bán cho khách: ô "Khối lượng (kg)" gõ chữ "mười hai" | Không lưu, báo ô phải là số | Đạt |

## B3. Ô số âm, số quá lớn

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 40 | Hộ nuôi · Thu hoạch: ô "Khối lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 41 | Hộ nuôi · Thu hoạch: ô "Khối lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 44 | Hộ nuôi · Cho ăn: ô "Lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 45 | Hộ nuôi · Cho ăn: ô "Lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 47 | Hộ nuôi · Thả giống: ô "Số lượng con" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 57 | Thương lái · Mua tại ao: ô "Khối lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 58 | Thương lái · Mua tại ao: ô "Khối lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 61 | Thương lái · Giao cho điểm gom: ô "Khối lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 62 | Thương lái · Giao cho điểm gom: ô "Khối lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 66 | Thu gom · Nhận gom: ô "Khối lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 67 | Thu gom · Nhận gom: ô "Khối lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 69 | Thu gom · Nhận gom: ô "Số hộ trong lô" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 72 | Thu gom · Nhận gom: ô "Kg loại ra (chết, yếu, không đạt)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 73 | Thu gom · Nhận gom: ô "Kg loại ra (chết, yếu, không đạt)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 78 | Thu gom · Giao cho vựa: ô "Khối lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 79 | Thu gom · Giao cho vựa: ô "Khối lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 83 | Đại lý, vựa · Nhập vựa: ô "Khối lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 84 | Đại lý, vựa · Nhập vựa: ô "Khối lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 86 | Đại lý, vựa · Nhập vựa: ô "Kg kê khai trên tờ khai" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 87 | Đại lý, vựa · Nhập vựa: ô "Kg kê khai trên tờ khai" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 89 | Đại lý, vựa · Nhập vựa: ô "Kg loại ra (chết, yếu, không đạt)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 90 | Đại lý, vựa · Nhập vựa: ô "Kg loại ra (chết, yếu, không đạt)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 93 | Đại lý, vựa · Phân loại, buộc dây: ô "Khối lượng sau phân loại (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 94 | Đại lý, vựa · Phân loại, buộc dây: ô "Khối lượng sau phân loại (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 96 | Đại lý, vựa · Phân loại, buộc dây: ô "Kg loại ra (chết, yếu, không đạt)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 97 | Đại lý, vựa · Phân loại, buộc dây: ô "Kg loại ra (chết, yếu, không đạt)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 101 | Đại lý, vựa · Giao cho công ty: ô "Khối lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 102 | Đại lý, vựa · Giao cho công ty: ô "Khối lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 104 | Sơ chế, chế biến · Sơ chế: ô "Kg vào" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 105 | Sơ chế, chế biến · Sơ chế: ô "Kg vào" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 107 | Sơ chế, chế biến · Sơ chế: ô "Kg ra" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 108 | Sơ chế, chế biến · Sơ chế: ô "Kg ra" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 110 | Sơ chế, chế biến · Chế biến: ô "Kg vào" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 111 | Sơ chế, chế biến · Chế biến: ô "Kg vào" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 113 | Sơ chế, chế biến · Chế biến: ô "Kg thành phẩm" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 114 | Sơ chế, chế biến · Chế biến: ô "Kg thành phẩm" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 117 | Sơ chế, chế biến · Bảo quản: nhiệt độ âm 2 độ (kho lạnh) | Lưu được, vì nhiệt độ âm là có thật | Đạt |
| 118 | Sơ chế, chế biến · Bảo quản: nhiệt độ âm 70 độ | Không lưu, báo ngoài khoảng | Đạt |
| 120 | Đóng gói · Đóng thùng: ô "Số thùng" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 123 | Đóng gói · Đóng thùng: ô "Khối lượng tịnh (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 124 | Đóng gói · Đóng thùng: ô "Khối lượng tịnh (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 126 | Đóng gói · Đóng thùng: ô "Cả bì (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 127 | Đóng gói · Đóng thùng: ô "Cả bì (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 129 | Đóng gói · Đóng thùng: ô "Kg loại ra (chết, yếu, không đạt)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 130 | Đóng gói · Đóng thùng: ô "Kg loại ra (chết, yếu, không đạt)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 133 | Vận chuyển · Lấy hàng: nhiệt độ âm 2 độ (kho lạnh) | Lưu được, vì nhiệt độ âm là có thật | Đạt |
| 134 | Vận chuyển · Lấy hàng: nhiệt độ âm 70 độ | Không lưu, báo ngoài khoảng | Đạt |
| 136 | Vận chuyển · Dừng giữa đường: nhiệt độ âm 2 độ (kho lạnh) | Lưu được, vì nhiệt độ âm là có thật | Đạt |
| 137 | Vận chuyển · Dừng giữa đường: nhiệt độ âm 70 độ | Không lưu, báo ngoài khoảng | Đạt |
| 140 | Vận chuyển · Đến nơi, giao hàng: nhiệt độ âm 2 độ (kho lạnh) | Lưu được, vì nhiệt độ âm là có thật | Đạt |
| 141 | Vận chuyển · Đến nơi, giao hàng: nhiệt độ âm 70 độ | Không lưu, báo ngoài khoảng | Đạt |
| 143 | Vận chuyển hàng không · Gửi hàng tại sân bay: ô "Số kiện gửi" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 146 | Vận chuyển hàng không · Nhận hàng tại sân bay: ô "Số kiện nhận" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 151 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: ô "Khối lượng tịnh (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 152 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: ô "Khối lượng tịnh (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 154 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: ô "Số con chết" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 157 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: ô "Kg loại ra (chết, yếu, không đạt)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 158 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: ô "Kg loại ra (chết, yếu, không đạt)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 163 | Xưởng tập kết, công ty · Gắn giấy kiểm dịch: ô "Khối lượng trên giấy (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 164 | Xưởng tập kết, công ty · Gắn giấy kiểm dịch: ô "Khối lượng trên giấy (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 168 | Xưởng tập kết, công ty · Lập chứng từ: ô "Khối lượng tịnh (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 169 | Xưởng tập kết, công ty · Lập chứng từ: ô "Khối lượng tịnh (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 172 | Xưởng tập kết, công ty · Giao khách trong nước: ô "Khối lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 173 | Xưởng tập kết, công ty · Giao khách trong nước: ô "Khối lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 175 | Xưởng tập kết, công ty · Giao khách trong nước: ô "Số thùng" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 179 | Xưởng tập kết, công ty · Xuất khẩu: ô "Khối lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 180 | Xưởng tập kết, công ty · Xuất khẩu: ô "Khối lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 182 | Xưởng tập kết, công ty · Xuất khẩu: ô "Số thùng" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 185 | Cửa khẩu, kênh vận chuyển · Nhận tại cửa khẩu: ô "Khối lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 186 | Cửa khẩu, kênh vận chuyển · Nhận tại cửa khẩu: ô "Khối lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 189 | Nhà nhập khẩu · Nhận hàng: ô "Kg nhận" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 190 | Nhà nhập khẩu · Nhận hàng: ô "Kg nhận" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 192 | Nhà nhập khẩu · Nhận hàng: ô "Kg loại ra (chết, yếu, không đạt)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 193 | Nhà nhập khẩu · Nhận hàng: ô "Kg loại ra (chết, yếu, không đạt)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 197 | Bán hàng, phân phối · Nhập kho: ô "Khối lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 198 | Bán hàng, phân phối · Nhập kho: ô "Khối lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 200 | Bán hàng, phân phối · Nhập kho: ô "Kg loại ra (chết, yếu, không đạt)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 201 | Bán hàng, phân phối · Nhập kho: ô "Kg loại ra (chết, yếu, không đạt)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |
| 204 | Bán hàng, phân phối · Bán cho khách: ô "Khối lượng (kg)" gõ số âm | Không lưu, báo số không được âm | Đạt |
| 205 | Bán hàng, phân phối · Bán cho khách: ô "Khối lượng (kg)" gõ 100.001 kg | Không lưu, báo số quá lớn, xem lại | Đạt |

## B5. Ô chọn, ô ngày sai

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 42 | Hộ nuôi · Thu hoạch: ô "Hình thức" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 49 | Hộ nuôi · Thả giống: ô "Ngày thả" gõ "hôm qua" | Không lưu, báo phải là ngày | Đạt |
| 50 | Hộ nuôi · Thả giống: ô "Ngày thả" là ngày mai | Không lưu, báo ngày chưa tới | Đạt |
| 51 | Hộ nuôi · Dùng thuốc, chế phẩm: ô "Ngày dùng" gõ "hôm qua" | Không lưu, báo phải là ngày | Đạt |
| 52 | Hộ nuôi · Dùng thuốc, chế phẩm: ô "Ngày dùng" là ngày mai | Không lưu, báo ngày chưa tới | Đạt |
| 53 | Hộ nuôi · Dùng thuốc, chế phẩm: ô "Ngày ngưng dùng trước thu hoạch" gõ "hôm qua" | Không lưu, báo phải là ngày | Đạt |
| 74 | Thu gom · Nhận gom: ô "Tình trạng" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 75 | Thu gom · Nhận gom: ô "Hàng loại ra xử lý thế nào" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 91 | Đại lý, vựa · Nhập vựa: ô "Hàng loại ra xử lý thế nào" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 98 | Đại lý, vựa · Phân loại, buộc dây: ô "Hàng loại ra xử lý thế nào" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 115 | Sơ chế, chế biến · Chế biến: ô "Hạn sử dụng" gõ "hôm qua" | Không lưu, báo phải là ngày | Đạt |
| 131 | Đóng gói · Đóng thùng: ô "Hàng loại ra xử lý thế nào" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 148 | Vận chuyển hàng không · Nhận hàng tại sân bay: ô "Tình trạng khi nhận" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 159 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: ô "Tình trạng" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 160 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: ô "Hàng loại ra xử lý thế nào" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 165 | Xưởng tập kết, công ty · Gắn giấy kiểm dịch: ô "Ngày cấp" gõ "hôm qua" | Không lưu, báo phải là ngày | Đạt |
| 166 | Xưởng tập kết, công ty · Gắn giấy kiểm dịch: ô "Ngày cấp" là ngày mai | Không lưu, báo ngày chưa tới | Đạt |
| 187 | Cửa khẩu, kênh vận chuyển · Nhận tại cửa khẩu: ô "Kênh" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 194 | Nhà nhập khẩu · Nhận hàng: ô "Tình trạng khi nhận" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 195 | Nhà nhập khẩu · Nhận hàng: ô "Hàng loại ra xử lý thế nào" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 202 | Bán hàng, phân phối · Nhập kho: ô "Hàng loại ra xử lý thế nào" gửi giá trị ngoài danh sách | Không lưu, báo chỉ được chọn trong danh sách | Đạt |
| 206 | Dùng thuốc: ngày ngưng trước ngày dùng | Không lưu, báo ngày ngưng phải sau ngày dùng | Đạt |

## B4. Ô đếm phải là số nguyên

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 48 | Hộ nuôi · Thả giống: ô "Số lượng con" gõ 2,5 | Không lưu, báo phải là số nguyên | Đạt |
| 70 | Thu gom · Nhận gom: ô "Số hộ trong lô" gõ 2,5 | Không lưu, báo phải là số nguyên | Đạt |
| 121 | Đóng gói · Đóng thùng: ô "Số thùng" gõ 2,5 | Không lưu, báo phải là số nguyên | Đạt |
| 144 | Vận chuyển hàng không · Gửi hàng tại sân bay: ô "Số kiện gửi" gõ 2,5 | Không lưu, báo phải là số nguyên | Đạt |
| 147 | Vận chuyển hàng không · Nhận hàng tại sân bay: ô "Số kiện nhận" gõ 2,5 | Không lưu, báo phải là số nguyên | Đạt |
| 155 | Xưởng tập kết, công ty · Nhận hàng, kiểm hàng: ô "Số con chết" gõ 2,5 | Không lưu, báo phải là số nguyên | Đạt |
| 176 | Xưởng tập kết, công ty · Giao khách trong nước: ô "Số thùng" gõ 2,5 | Không lưu, báo phải là số nguyên | Đạt |
| 183 | Xưởng tập kết, công ty · Xuất khẩu: ô "Số thùng" gõ 2,5 | Không lưu, báo phải là số nguyên | Đạt |

## C. Hàng ít, hàng nhiều

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 208 | Tạo lô 0,3 kg (vài con cua) | Tạo được | Đạt |
| 209 | Tạo lô 0,001 kg | Tạo được (lớn hơn 0) | Đạt |
| 210 | Tạo lô 0 kg | Không tạo, báo phải lớn hơn 0 | Đạt |
| 211 | Tạo lô bỏ trống khối lượng | Không tạo, báo thiếu ô khối lượng | Đạt |
| 212 | Tạo lô số âm | Không tạo | Đạt |
| 213 | Lô 0,3 kg, cân lại 0,25 kg (hụt 0,05 kg) | Lưu luôn, coi là sai số cân (dưới 0,1 kg) | Đạt |
| 214 | Lô 0,3 kg, cân lại 0,15 kg (hụt một nửa) | Dừng lại hỏi lý do hao hụt | Đạt |
| 215 | Lô 1 kg, ghi 1,08 kg | Lưu luôn (chênh dưới 0,1 kg) | Đạt |
| 216 | Lô 1 kg, ghi 1,2 kg | Dừng lại hỏi: hàng không tự nặng thêm | Đạt |
| 217 | Tạo lô 5.000 kg | Tạo được | Đạt |
| 218 | Tạo lô 100.000 kg (mức tối đa một lần ghi) | Tạo được | Đạt |
| 219 | Tạo lô 100.001 kg | Không tạo, báo số quá lớn | Đạt |
| 220 | Gõ kg kiểu Việt "1.234,5" | Hiểu là 1234,5 kg | Đạt |
| 221 | Gõ kg kiểu máy tính "1234.5" | Hiểu là 1234,5 kg | Đạt |
| 222 | Lô 5.000 kg, cân lại hụt 100 kg (2%) | Lưu luôn (dưới mức hỏi 3%) | Đạt |
| 223 | Lô 5.000 kg, cân lại hụt 200 kg (4%) | Dừng lại hỏi lý do | Đạt |
| 224 | Lô 5.000 kg, cân lại tăng 90 kg (1,8%) | Lưu luôn (trong sai số cân 2%) | Đạt |
| 225 | Lô 5.000 kg, cân lại tăng 150 kg (3%) | Dừng lại hỏi | Đạt |
| 226 | Lô 2.000 kg chia 200 thùng | Tạo 200 thùng, mỗi thùng 10 kg, cộng lại đúng 2.000 kg | Đạt |
| 227 | Chia 501 thùng một lần | Không tạo, báo từ 1 đến 500 | Đạt |
| 228 | Xe lấy hàng 200 thùng một lần ghi | Lưu 200 lần ghi, mỗi thùng một lần, cùng một chuyến | Đạt |
| 229 | Ghi một lần 501 mã | Không lưu, báo tối đa 500 thùng | Đạt |

## D. Hàng lỗi, hàng loại ra

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 230 | Lô 100 kg, xưởng nhận 95 kg đạt và loại ra 5 kg | Lưu luôn: 95 + 5 = 100, không mất kg nào | Đạt |
| 231 | Lô 100 kg, ghi nhận 95 kg mà không ghi kg loại ra | Dừng lại hỏi lý do hụt 5 kg | Đạt |
| 232 | Lô 100 kg, nhận 95 kg, loại ra 3 kg (còn hụt 2 kg) | Lưu luôn: phần hụt 2% dưới mức hỏi | Đạt |
| 233 | Lô 100 kg, nhận 90 kg, loại ra 5 kg (còn hụt 5 kg) | Dừng lại hỏi lý do | Đạt |
| 234 | Người ghi bấm "Vẫn lưu" mà không ghi lý do | Không lưu, bắt ghi lý do | Đạt |
| 235 | Người ghi chọn lý do "Cua chết" rồi lưu | Lưu được; lần ghi giữ số kg trước đó và lý do | Đạt |
| 236 | Kg loại ra 120 kg trong khi lô chỉ có 100 kg | Không lưu, báo kg loại ra nhiều hơn lô | Đạt |
| 237 | Loại ra toàn bộ: nhận 0 kg, loại 100 kg | Lưu được, lô còn 0 kg | Đạt |
| 238 | Lô đã loại hết (0 kg) mà khâu sau ghi 5 kg | Dừng lại hỏi: lô đang ghi 0 kg | Đạt |
| 239 | Điểm gom nhận từ lái: 48 kg đạt, 2 kg loại (lô lái 50 kg) | Lưu luôn, có kg loại ra và cách xử lý | Đạt |
| 240 | Nhà nhập khẩu nhận 3 thùng 30 kg: đạt 28,5 kg, loại 1,5 kg | Lưu luôn, sổ kiểm soát ghi 1,5 kg loại ra | Đạt |
| 241 | Cửa hàng nhập kho thùng 10 kg: 9,6 kg đạt, 0,4 kg loại | Lưu luôn | Đạt |
| 242 | Phân loại ở vựa: 100 kg còn 97 kg, loại 3 kg cua yếu | Lưu luôn, lô còn 97 kg | Đạt |
| 243 | Lô có kg loại ra: trang công khai không hiện lý do chênh, không hiện kg trước đó | Trang người mua chỉ thấy số kg, không thấy ghi chú nội bộ | Đạt |

## E. Hao hụt, tăng khối lượng

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 244 | Hụt 2,9% (100 → 97,1 kg) | Lưu luôn | Đạt |
| 245 | Hụt 3,1% (100 → 96,9 kg) | Dừng lại hỏi lý do, chưa lưu | Đạt |
| 246 | Câu hỏi kèm đủ số liệu để người ghi xem lại | Trả về số kg đang ghi, số vừa nhập, phần chênh | Đạt |
| 247 | Xác nhận hao hụt 10 kg với lý do "Hao nước, cân lại nhẹ hơn" | Lưu; sổ kiểm soát: hao 10 kg, chưa rõ 0 kg | Đạt |
| 248 | Lý do chỉ gõ một ký tự | Không lưu, bắt ghi lý do rõ | Đạt |
| 249 | Lần ghi gửi lên sau lúc mất sóng, hụt 10 kg, app tự ghi "chưa giải thích" | Vẫn lưu (không mất lần ghi) nhưng sổ kiểm soát tính 10 kg là chưa rõ lý do | Đạt |
| 250 | Hụt dần qua 3 khâu, mỗi lần 2% (100 → 98 → 96,1 → 94,2) | Từng lần lưu luôn; sổ kiểm soát cộng dồn 5,8 kg chưa rõ và báo cần xem | Đạt |
| 251 | Tăng 5 kg (100 → 105) | Dừng lại hỏi, chưa lưu | Đạt |
| 252 | Xác nhận tăng 5 kg với lý do "Cân lần trước sai" | Lưu; sổ kiểm soát vẫn đánh dấu chuỗi hàng có khối lượng tăng | Đạt |
| 253 | Quét 1 thùng 10 kg rồi gõ 100 kg (số của cả chuyến) | Dừng lại, nhắc quét thêm các thùng cùng chuyến | Đạt |
| 254 | Kg kê khai trên tờ khai khác kg nhập (kê 60, nhập 50) | Lưu, trang lô báo "Kg kê khai khác kg nhập" | Đạt |
| 255 | Tờ khai ghi 50 kg; nhập 49 kg đạt và loại ra 1 kg | Không báo lệch: tờ khai khớp với kg đạt cộng kg loại ra | Đạt |
| 256 | Tờ khai ghi 60 kg; nhập 49 kg đạt và loại ra 1 kg | Vẫn báo "Kg kê khai khác kg nhập", có nêu số kg loại ra | Đạt |
| 257 | Giấy kiểm dịch ghi 100 kg cho lô đang 92 kg | Dừng lại hỏi vì số trên giấy nhiều hơn hàng thật | Đạt |
| 258 | Hủy lần cân lại sai: khối lượng lô quay về số trước | Lô trở lại 100 kg | Đạt |
| 259 | Hai lần cân ghi cùng một giờ: lần lưu sau cùng là khối lượng hiện tại | Lấy đúng lần lưu sau | Đạt |

## F. Ghi nhiều thùng một lần

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 260 | 3 thùng 10 kg, xưởng nhận tổng 30 kg | Lưu 3 lần ghi cùng chuyến | Đạt |
| 261 | 3 thùng, nhận tổng 29,5 kg (hụt 1,7%) | Lưu luôn; mỗi thùng được chia phần 9,83 kg | Đạt |
| 262 | 3 thùng, nhận tổng 27 kg (hụt 10%) | Dừng lại hỏi lý do | Đạt |
| 263 | 3 thùng, nhận tổng 40 kg | Dừng lại hỏi vì nhiều hơn tổng 3 thùng | Đạt |
| 264 | Quét trùng một thùng hai lần trong cùng chuyến | Chỉ ghi một lần cho thùng đó | Đạt |
| 265 | Trong chuyến có một mã không có trong hệ thống | Không lưu cả chuyến, báo mã không thấy | Đạt |
| 266 | Trong chuyến có một thùng thuộc lô đã hủy | Không lưu, báo có lô đã hủy | Đạt |
| 267 | Xe chỉ ghi biển số, không có ô kg | Lưu; khối lượng thùng không đổi | Đạt |
| 268 | Gửi sân bay 3 kiện nhưng ghi 2,5 kiện | Không lưu, số kiện phải là số nguyên | Đạt |
| 269 | Tiền của chuyến nhiều thùng chỉ tính một lần | Sổ tiền có một dòng cho cả chuyến | Đạt |

## G. Sơ chế, chế biến

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 270 | Lô 100 kg: vào 100, ra 92 | Lưu luôn (hao khi sơ chế là bình thường) | Đạt |
| 271 | Kg ra 105 nhiều hơn kg vào 100 | Dừng lại hỏi | Đạt |
| 272 | Kg vào 120 trong khi lô chỉ có 100 kg | Dừng lại hỏi | Đạt |
| 273 | Kg vào 80 trong khi lô có 100 kg (20 kg chưa đưa vào) | Dừng lại hỏi phần 20 kg | Đạt |
| 274 | Chỉ ghi kg ra 60, không ghi kg vào | Lưu (không coi là hao hụt bất thường khi chế biến) | Đạt |
| 275 | Chỉ ghi kg ra 130 cho lô 100 kg | Dừng lại hỏi | Đạt |
| 276 | Chế biến có hạn sử dụng ngày tương lai | Lưu được | Đạt |
| 277 | Bảo quản kho lạnh âm 18 độ | Lưu được | Đạt |
| 278 | Sơ chế vào 100 kg, ra 92 kg: xem sổ kiểm soát của công ty | Ghi riêng 8 kg là hao khi sơ chế, chế biến; không tính "chưa rõ lý do", không báo đỏ; phần đối chiếu của lô không nhắc | Đạt |
| 279 | Chỉ ghi kg ra 60 cho lô 100 kg: xem sổ kiểm soát | 40 kg là hao khi sơ chế, chế biến; không tính "chưa rõ lý do" | Đạt |
| 280 | Kg vào 98 của lô 100 kg (thiếu 2 kg, chưa tới mức app hỏi), ra 90 kg | 8 kg là hao chế biến; 2 kg không đưa vào vẫn tính "chưa rõ lý do" | Đạt |
| 281 | Kg vào 80 của lô 100 kg có ghi lý do, ra 75 kg | Cả 25 kg đều đã có giải thích (lý do người ghi nêu và 5 kg hao chế biến) | Đạt |
| 282 | Sơ chế rồi chế biến nối tiếp: 100 kg còn 92 kg, rồi còn 60 kg | Hiện còn 60 kg; hao chế biến cộng dồn 40 kg; không có kg nào chưa rõ lý do | Đạt |
| 283 | Sau sơ chế còn 92 kg, xưởng cân nhận 85 kg không ghi lý do được (mất sóng) | Phần hụt 7 kg sau sơ chế vẫn tính "chưa rõ lý do": hao chế biến không che phần hụt ở khâu khác | Đạt |

## H. Gộp lô

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 284 | Gộp 2 lô 10 kg và 20 kg | Lô gộp 30 kg; hai lô nguồn chuyển "đã gộp" | Đạt |
| 285 | Lô A cân lại còn 9,8 kg rồi mới gộp với lô B 20 kg | Lô gộp lấy số cân mới: 29,8 kg | Đạt |
| 286 | Gộp lại một lô đã gộp rồi | Không cho, vì khối lượng sẽ bị tính hai lần | Đạt |
| 287 | Gộp chỉ một lô | Không cho, cần ít nhất 2 lô | Đạt |
| 288 | Gộp cùng một lô chọn hai lần | Không cho (coi là một lô) | Đạt |
| 289 | Gộp với lô đã hủy | Không cho | Đạt |
| 290 | Gộp với mã lô không tồn tại | Không cho | Đạt |
| 291 | Gộp với lô đã chia thùng | Không cho, phải chọn từng thùng | Đạt |
| 292 | Gộp 60 lô của 60 hộ khác nhau | Lô gộp bằng tổng; giữ liên kết về đủ 60 hộ | Đạt |
| 293 | Người ở khâu vận chuyển bấm gộp lô | Không cho (khâu này không gộp lô) | Đạt |
| 294 | Hủy lần gộp nhầm | Lô gộp bị hủy; hai lô nguồn trở lại "đang theo dõi" | Đạt |
| 295 | Hủy lần gộp khi lô gộp đã có khâu sau ghi | Không cho, phải hủy các lần ghi sau trước | Đạt |
| 296 | Sổ kiểm soát sau khi gộp 10 + 20 | Mua vào 30, hiện còn 30, hao hụt 0 | Đạt |

## I. Tách lô

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 297 | Tách 30 kg thành 10; 10; 10 | 3 phần, không còn dư | Đạt |
| 298 | Tách 30 kg thành 10; 10 (còn dư 10 kg) | App tự giữ 10 kg dư thành phần thứ ba, không mất kg | Đạt |
| 299 | Tách 30 kg thành 20; 15 (cộng 35 kg) | Không cho, báo nhiều hơn khối lượng lô | Đạt |
| 300 | Tách 30 kg thành 14,98; 14,98, chọn phần dư 0,04 kg là hao hụt | Lưu, không cần lý do (dưới mức hỏi) | Đạt |
| 301 | Tách 30 kg thành 12; 13, chọn phần dư 5 kg là hao hụt, không ghi lý do | Không lưu, bắt ghi lý do | Đạt |
| 302 | Tách như trên, có ghi lý do "Cua chết" | Lưu 2 phần, ghi hao hụt 5 kg có lý do | Đạt |
| 303 | Tách chỉ ghi một phần | Không cho, cần ít nhất 2 phần | Đạt |
| 304 | Tách có phần ghi 0 hoặc chữ | Bỏ qua phần sai; còn dưới 2 phần thì báo lỗi | Đạt |
| 305 | Tách lại lô đã tách | Không cho | Đạt |
| 306 | Tách lô đã gộp vào lô khác | Không cho | Đạt |
| 307 | Tách sau khi cân lại (lô 30 kg cân lại 29 kg) thành 15; 15 | Không cho vì 30 kg nhiều hơn 29 kg hiện có | Đạt |
| 308 | Tách thành 201 phần | Không cho, tối đa 200 phần | Đạt |
| 309 | Hủy lần tách nhầm | Các phần con bị hủy, lô trở lại để tách lại | Đạt |
| 310 | Mỗi phần tách vẫn truy về đúng hộ ban đầu | Phần con mang mã hộ của lô gốc | Đạt |

## K. Đóng thùng

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 311 | Lô 30 kg chia 3 thùng, để trống kg mỗi thùng | Mỗi thùng 10 kg; mã thùng là mã lô thêm -T001… | Đạt |
| 312 | Lô 30 kg đóng 3 thùng × 12 kg (36 kg) | Dừng lại hỏi vì nhiều hơn lô 6 kg, chưa tạo thùng nào | Đạt |
| 313 | Xác nhận đóng 36 kg từ lô 30 kg với lý do "Cân lần trước sai" | Tạo thùng; sổ kiểm soát báo khối lượng lệch khi đóng thùng | Đạt |
| 314 | Lô 30 kg: đóng 2 thùng × 10 kg, sau đó đóng thêm 1 thùng để trống kg | Thùng thứ ba nhận đúng 10 kg còn lại | Đạt |
| 315 | Lô đã chia hết vào thùng mà bấm đóng thêm | Không cho, báo đã chia hết, cân lại nếu còn hàng | Đạt |
| 316 | Lô 30 kg chỉ đóng 3 thùng × 9 kg (thiếu 3 kg) | Tạo thùng; sổ kiểm soát chỉ ra 3 kg chưa vào thùng | Đạt |
| 317 | Số thùng 0, số âm, hoặc gõ chữ | Không cho, báo từ 1 đến 500 | Đạt |
| 318 | Kg mỗi thùng gõ 0 | Không cho | Đạt |
| 319 | Chia thùng từ một mã thùng | Không cho | Đạt |
| 320 | Chia thùng lô đã hủy | Không cho | Đạt |
| 321 | Khâu vận chuyển bấm chia thùng | Không cho (khâu này không đóng thùng) | Đạt |
| 322 | Đóng thùng trên điện thoại từ 2 lô 12 kg và 18 kg thành 3 thùng | Gộp rồi chia: 3 thùng × 10 kg, giữ liên kết về 2 lô | Đạt |
| 323 | Đóng thùng trên điện thoại vượt số kg (2 lô 30 kg, 3 thùng × 12 kg) | Dừng lại hỏi; không gộp, không tạo gì | Đạt |
| 324 | Hủy lần đóng thùng nhầm | 3 thùng bị hủy, lô trở lại để đóng lại | Đạt |
| 325 | Hủy lần đóng thùng khi một thùng đã được khâu sau ghi | Không cho, báo thùng đã có lần ghi | Đạt |
| 326 | Quét mã lô đã chia thùng rồi ghi khối lượng mới cho lô | Vẫn ghi được cho riêng lô; sổ kiểm soát cộng phần thay đổi sau khi chia | Đạt |

## L. Hủy lần ghi, hoàn tác

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 327 | Hủy lần ghi tạo lô (tạo nhầm) | Lô bị hủy luôn, khối lượng không còn nằm trong sổ | Đạt |
| 328 | Hủy lần ghi tạo lô khi lô đã chia thùng | Không cho, phải hủy bước sau trước | Đạt |
| 329 | Hủy lần ghi tạo lô khi lô đã có lần cân lại ở khâu sau | Không cho, phải hủy lần ghi sau trước (không để hàng chạy tiếp mà mất gốc) | Đạt |
| 330 | Hủy lần cân lại trước, rồi hủy lần ghi tạo lô | Cho hủy theo đúng thứ tự; lô bị hủy | Đạt |
| 331 | Hủy mà không ghi lý do | Không cho, bắt ghi lý do hủy | Đạt |
| 332 | Bấm hủy hai lần cùng một lần ghi | Lần hai báo đã hủy, không lỗi | Đạt |
| 333 | Người ở khâu tự hủy lần ghi | Không cho, chỉ công ty hủy | Đạt |
| 334 | Ghi tiếp vào lô đã hủy | Không cho | Đạt |
| 335 | Hủy lần ghi không tồn tại | Báo không thấy lần ghi | Đạt |
| 336 | Lần ghi đã hủy không còn tính vào sản lượng từng khâu | Bảng sản lượng theo khâu không cộng lần đã hủy | Đạt |

## M. Công ty sửa khối lượng

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 337 | Công ty sửa lô 150 kg thành 15 kg (gõ nhầm lúc tạo), có lý do | Không sửa đè: thêm lần ghi "Công ty sửa khối lượng" có số cũ, số mới, lý do | Đạt |
| 338 | Công ty sửa khối lượng mà không ghi lý do | Không cho | Đạt |
| 339 | Lưu thông tin lô mà không đổi số kg | Không sinh lần ghi sửa khối lượng | Đạt |
| 340 | Sửa khối lượng về 0 hoặc số âm | Không cho | Đạt |
| 341 | Người ở khâu gọi lệnh sửa lô | Không cho | Đạt |
| 342 | Lần "Công ty sửa khối lượng" và "Công ty kiểm soát" trên trang công khai | Không hiện cho người mua | Đạt |
| 343 | Việc nội bộ của công ty không làm lô "nhảy" sang khâu xuất khẩu | Khâu hiện tại của lô vẫn là khâu ghi thật gần nhất | Đạt |

## N. Bán lẻ từng phần

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 344 | Thùng 10 kg, bán 2 kg | Lưu luôn, không coi là hao hụt | Đạt |
| 345 | Bán tiếp 3 kg rồi 5 kg (vừa hết thùng) | Lưu cả hai; đã bán 10 kg | Đạt |
| 346 | Thùng 10 kg đã bán 9 kg, ghi bán thêm 2 kg | Dừng lại hỏi vì nhiều hơn số còn lại 1 kg | Đạt |
| 347 | Xác nhận bán vượt với lý do | Lưu, có lý do | Đạt |
| 348 | Hủy một lần bán nhầm | Số đã bán giảm lại | Đạt |
| 349 | Bán lẻ có giá 450.000 đ/kg, trả đủ | Tính thành tiền 900.000 đ cho 2 kg | Đạt |

## P. Kiểm soát của công ty

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 350 | Chuỗi mẫu: mua 2 hộ 20 + 30 kg → gộp → phân loại loại 1 kg → 5 thùng → xưởng nhận hụt 2 kg có lý do → giao khách | Mua vào 50, đã giao 47, hao 3, loại ra 1, chưa rõ 0 | Đạt: 2 điểm chênh |
| 351 | Các điểm chênh của chuỗi mẫu | Hai điểm: phân loại −1 kg (loại ra), xưởng nhận −2 kg (Cua chết) | Đạt |
| 352 | Bảng sản lượng qua từng khâu của chuỗi mẫu | Mua tại ao 50 kg (2 lần), phân loại 49 kg, xưởng nhận 47 kg (tính một lần cho 5 thùng) | Đạt |
| 353 | Chưa kiểm thì chuỗi mang dấu "Chưa kiểm soát" | Có dấu chưa kiểm (không tính là lỗi) | Đạt |
| 354 | Công ty ghi kiểm soát: Đạt | Lưu người kiểm, giờ kiểm; hết dấu chưa kiểm | Đạt |
| 355 | Sau khi kiểm có khâu ghi thêm (nhà nhập khẩu nhận hàng) | Chuỗi mang dấu "Có lần ghi mới sau khi kiểm" | Đạt |
| 356 | Ghi kiểm soát "Chưa đạt" mà không ghi điểm chưa đạt | Không cho | Đạt |
| 357 | Ghi kiểm soát "Chưa đạt" có ghi rõ điểm chưa đạt | Chuỗi mang dấu "Kiểm soát: chưa đạt" | Đạt |
| 358 | Người ở khâu mở sổ kiểm soát | Không cho, chỉ công ty xem | Đạt |
| 359 | Hộ nuôi mở sổ kiểm soát | Không cho | Đạt |
| 360 | Lô hộ nuôi tự báo chưa được công ty xác nhận | Chuỗi mang dấu "lần ghi chờ xác nhận" | Đạt |
| 361 | Tổng của sổ kiểm soát bằng tổng các chuỗi | Kg mua vào = cộng từng chuỗi; hao hụt = mua vào − hiện còn | Đạt |
| 362 | Lọc sổ kiểm soát theo mã hộ | Chỉ ra chuỗi có hộ đó | Đạt |
| 363 | Lọc theo khoảng ngày không có hàng | Không có chuỗi nào, tổng bằng 0 | Đạt |

## Q. Hộ nuôi, người ghi giúp

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 364 | Hộ báo thu hoạch 12 kg | Lưu, mã hộ lấy theo tài khoản, chờ công ty xác nhận | Đạt |
| 365 | Hộ quên nhập khối lượng | Không lưu, báo thiếu ô khối lượng | Đạt |
| 366 | Hộ gõ khối lượng bằng chữ "mười hai ký" | Không lưu, báo phải là số | Đạt |
| 367 | Hộ gõ 0 kg | Không lưu | Đạt |
| 368 | Hộ H21 cố ghi mã hộ khác (H99) | App vẫn ghi cho đúng hộ H21 | Đạt |
| 369 | Lô hộ tự báo: người mua quét tem trước khi công ty xác nhận | Chưa hiện lần thu hoạch | Đạt |
| 370 | Người ghi giúp báo thu hoạch cho hộ H22 trong danh sách | Lưu cho hộ H22, xã theo danh sách | Đạt |
| 371 | Người ghi giúp báo cho hộ không nằm trong danh sách | Không cho | Đạt |
| 372 | Người ghi giúp quên chọn hộ | Không cho | Đạt |
| 373 | Hộ ghi nhật ký cho ăn 2,5 kg | Lưu vào nhật ký ao của hộ | Đạt |
| 374 | Hộ ghi thả giống ngày mai | Không lưu, ngày chưa tới | Đạt |
| 375 | Hộ ghi thả giống 500,5 con | Không lưu, số con phải là số nguyên | Đạt |
| 376 | Hộ cố ghi việc của khâu vận chuyển lên một thùng | Không cho | Đạt |
| 377 | Hộ thấy giá, tỉ giá của công ty | Không thấy (danh sách giá để trống) | Đạt |
| 378 | Hộ mở trang in biểu mẫu | Không cho | Đạt |
| 379 | Lái mua tại ao của hộ H21 đã đăng ký xã | Lô tự lấy xã của hộ theo đăng ký | Đạt |
| 380 | Lái quên ghi mã hộ | Không lưu, báo thiếu ô mã hộ | Đạt |

## R. Logic trước sau, quyền

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 381 | Giờ ghi ở tương lai 2 ngày (đồng hồ máy sai) | Không lưu, báo xem lại ngày giờ | Đạt |
| 382 | Giờ ghi năm 2019 | Không lưu, báo ngày giờ quá cũ | Đạt |
| 383 | Lô tạo từ 2 ngày trước, hôm nay ghi bù một việc của hôm qua | Lưu được, giữ đúng giờ ghi bù | Đạt |
| 384 | Lô vừa tạo hôm nay mà ghi một việc với giờ của hôm qua (chọn nhầm ngày) | Không lưu, báo giờ ghi sớm hơn lúc lô được tạo | Đạt |
| 385 | Điện thoại người ghi chạy chậm 3 phút so với máy tạo lô | Vẫn lưu; lần ghi được xếp ngay sau lúc tạo lô nên số cân mới vẫn là số hiện tại | Đạt |
| 386 | Thùng vừa đóng xong, xe ghi lấy hàng với giờ trước lúc đóng thùng 2 giờ | Không lưu, báo giờ ghi sớm hơn lúc thùng được tạo | Đạt |
| 387 | Cùng một lần ghi gửi hai lần (mạng chập chờn) | Chỉ lưu một lần, không ghi đôi | Đạt |
| 388 | Cùng một lô mới gửi hai lần | Chỉ tạo một lô | Đạt |
| 389 | Gửi lại lần ghi đã lưu sau khi lô đã đổi khối lượng | Trả lại bản đã lưu, không hỏi lại, không ghi thêm | Đạt |
| 390 | Mã lần ghi có ký tự lạ | Không lưu | Đạt |
| 391 | Việc không có ở khâu (khâu vận chuyển ghi "Nhập vựa") | Không lưu | Đạt |
| 392 | Người khâu vận chuyển ghi thay khâu xưởng | Không cho | Đạt |
| 393 | Quét mã không có trong hệ thống | Báo không thấy mã | Đạt |
| 394 | Ghi vào tem còn trống (chưa gán vào hàng) | Không lưu, nhắc gán tem trước | Đạt |
| 395 | Gán tem trống vào lô rồi ghi bằng mã tem | Ghi được vào đúng lô | Đạt |
| 396 | Gán tem vào lô đã hủy | Không cho | Đạt |
| 397 | Không đăng nhập mà gọi lệnh ghi | Không cho | Đạt |
| 398 | Ghi chú dài 5.000 ký tự | Lưu, cắt còn 300 ký tự | Đạt |
| 399 | Ô chữ có thẻ HTML | Lưu như chữ thường; trang công khai không chạy mã | Đạt |
| 400 | Khâu sau vẫn ghi được khi khâu trước chưa ghi (vựa quên ghi giao hàng) | Lưu; hành trình công khai ghi đúng những khâu đã ghi | Đạt |
| 401 | Người ở khâu xem lô của khâu khác qua lệnh quản trị | Không cho | Đạt |
| 402 | Tra mã: người ở khâu không thấy giá, tên người ghi của khâu khác | Chỉ thấy việc, khâu, giờ, kg | Đạt |

## S. Mã lô của công ty

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 403 | Mẫu mặc định | Mã dạng TXC-ngày-5 ký tự ngẫu nhiên | Đạt |
| 404 | Đặt mẫu LO-{YY}{MM}{DD}-{STT3} | Hai lô liên tiếp mang số thứ tự 001, 002 | Đạt |
| 405 | Mã thùng của lô đặt theo mẫu công ty | Mã lô thêm -T001, -T002 | Đạt |
| 406 | Lô gộp cũng đánh mã theo mẫu công ty | Mã lô gộp nối tiếp số thứ tự | Đạt |
| 407 | Đặt tiền tố công ty ANP với mẫu {MA}{YYYY}-{STT4} | Mã dạng ANP2026-0001 | Đạt |
| 408 | Mẫu có phần ngẫu nhiên 6 ký tự: CUA-{RAND6} | Mã dạng CUA- và 6 ký tự | Đạt |
| 409 | Mẫu không có số thứ tự hay phần ngẫu nhiên (LO-{NGAY}) | Không cho lưu, vì mọi lô trong ngày sẽ trùng mã | Đạt |
| 410 | Mẫu có ký tự lạ (lô_{STT}) | Không cho lưu | Đạt |
| 411 | Mẫu có ô không đúng ({THANG}-{STT}) | Không cho lưu | Đạt |
| 412 | Tiền tố 1 ký tự hoặc có dấu cách | Không cho lưu | Đạt |
| 413 | Xem thử mã trước khi lưu | Trả về mã ví dụ theo mẫu đang gõ, chưa lưu gì | Đạt |
| 414 | Công ty tự đặt mã cho một lô: LO-XUAT-2026-A1 | Lô mang đúng mã công ty gõ | Đạt |
| 415 | Công ty tự đặt mã trùng mã đã có | Không cho, báo mã đã có | Đạt |
| 416 | Công ty tự đặt mã có dấu và dấu cách | Không cho, báo chỉ dùng chữ in hoa không dấu, số, gạch ngang | Đạt |
| 417 | Công ty tự đặt mã cho lô gộp | Lô gộp mang mã công ty gõ | Đạt |
| 418 | Người ở khâu gửi kèm mã tự đặt | App bỏ qua, tự đánh mã theo mẫu công ty | Đạt |
| 419 | Tem in sẵn không theo mẫu có số thứ tự | Mã tem luôn ngẫu nhiên, không đoán được | Đạt |
| 420 | Xóa mẫu, xóa tiền tố | Trở về mẫu mặc định TXC-ngày-ngẫu nhiên | Đạt |
| 421 | Đổi mẫu không làm đổi mã các lô đã cấp | Lô cũ vẫn tra được bằng mã cũ | Đạt |

## T. Biểu mẫu in

| STT | Tình huống | App phải phản hồi | Kết quả |
|---|---|---|---|
| 422 | Biên bản giao nhận của lô có 4 thùng | Có tiêu đề, đủ 4 mã thùng, tổng kg, ba ô ký | Đạt |
| 423 | Biên bản giao nhận không in giá mua, không in tên người | Không có giá, không có tên tài khoản | Đạt |
| 424 | Tài xế in biên bản ngay sau khi ghi lấy 4 thùng | In được, liệt kê đúng 4 thùng của chuyến, có biển số xe đã ghi | Đạt |
| 425 | Người khâu khác in biên bản của cùng chuyến | In được nhưng không điền sẵn biển số do người khác ghi | Đạt |
| 426 | In biên bản theo danh sách mã vừa quét | Liệt kê đúng các mã | Đạt |
| 427 | Chưa vào app mà mở trang in | Không cho | Đạt |
| 428 | Bảng kê nguồn gốc nguyên liệu của lô gộp 2 hộ | Liệt kê 2 hộ, ngày mua, số kg; tổng 40 kg | Đạt |
| 429 | Bảng kê không in giá mua, không in họ tên hộ | Không có giá; cột họ tên để trống | Đạt |
| 430 | Bảng kê của một thùng (lô gốc chia 4 thùng) | Ghi phần kg của mỗi hộ đi vào thùng này, cộng 10 kg | Đạt |
| 431 | Người ở khâu mở bảng kê nguồn gốc | Không cho (chỉ tài khoản công ty) | Đạt |
| 432 | Phiếu theo dõi lô | Có bảng đối chiếu sản lượng, hành trình các khâu, chỗ ký người kiểm soát | Đạt |
| 433 | Phiếu theo dõi lô in cả các bước sau khi chia thùng | Lần xe lấy 4 thùng in thành một dòng "4 thùng", không in 4 dòng lặp lại | Đạt |
| 434 | Phiếu theo dõi của một thùng | In hành trình từ hộ nuôi tới thùng đó (mua tại ao, gộp lô, đóng thùng, xe lấy hàng) | Đạt |
| 435 | Phiếu theo dõi lô sau khi công ty ghi kiểm soát Đạt | In kết quả kiểm soát | Đạt |
| 436 | In biểu mẫu của mã lô không tồn tại | Báo không thấy lô | Đạt |
| 437 | Biểu mẫu ghi rõ là mẫu chung của app | Có dòng nhắc chưa phải mẫu do cơ quan nhà nước ban hành | Đạt |
| 438 | Trang in không chứa chữ Hán | Không có ký tự chữ Hán | Đạt |
| 439 | Mỗi lần in được ghi vào nhật ký thao tác | Nhật ký có dòng in biểu mẫu | Đạt |
