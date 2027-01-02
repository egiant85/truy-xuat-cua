# Căn cứ pháp lý dùng để thiết kế app (19/12/2026, bổ sung 02/01/2027)

Mức độ kiểm: các điều, khoản dưới đây đọc qua bản tóm tắt và trang tra cứu văn bản (Thư viện Pháp luật, Luật Việt Nam bản tiếng Anh, Caselaw, trang của Sở KH&CN TP.HCM, trang phổ biến pháp luật Hà Nội). Chưa đối chiếu nguyên văn bản gốc có chữ ký. Trước khi dùng làm căn cứ chính thức (hợp đồng, hồ sơ gửi cơ quan), cần đối chiếu lại bản gốc và tình trạng hiệu lực.

## Văn bản

| Văn bản | Cơ quan, ngày | Nội dung app dùng | Ghi chú |
|---|---|---|---|
| Thông tư 02/2024/TT-BKHCN | Bộ Khoa học và Công nghệ, 28/3/2024, hiệu lực 01/6/2024 | Thông tin truy xuất tối thiểu: tên sản phẩm, hình ảnh, tên và địa chỉ cơ sở, các công đoạn; mỗi công đoạn có mã truy vết sản phẩm, mã truy vết địa điểm, thời gian sự kiện (Điều 6). Cập nhật theo từng công đoạn (Điều 10 khoản 5). Mã truy xuất theo TCVN 13274:2020, vật mang dữ liệu theo TCVN 13275:2020 (Điều 5). | Các nguồn tóm tắt ghi số khoản của Điều 6 khác nhau (khoản 3 hoặc khoản 5), cần đối chiếu nguyên văn. Đã được sửa đổi bởi Thông tư 07/2024/TT-BKHCN, chưa kiểm nội dung sửa đổi. |
| Thông tư 17/2021/TT-BNNPTNT | Bộ Nông nghiệp và Phát triển nông thôn, 20/12/2021, hiệu lực 02/02/2022 | Nguyên tắc "một bước trước, một bước sau": biết lô nhận từ đâu và giao cho ai; thực phẩm sau mỗi công đoạn được mã hóa, nhận diện (Điều 4). | Chưa xác nhận tình trạng hiệu lực năm 2026 từ nguồn chính thức. Chưa xác định thời hạn lưu hồ sơ. |
| Nghị định 37/2026/NĐ-CP | Chính phủ, 23/01/2026 | Điều 22; Điều 23 khoản 5, 6, 8. | Theo ghi chú của dự án, đọc qua bản tóm tắt, cần đối chiếu bản gốc. |
| Công văn 15269/BNNMT-CĐS | Bộ Nông nghiệp và Môi trường, 29/12/2026 | Phụ lục I: nội dung tối thiểu và các bước truy xuất nguồn gốc toàn trình, 8 nhóm dữ liệu. App có bảng đủ hay thiếu 8 nhóm theo lô và gói xuất bản nháp. | Biết qua bản tóm tắt, CHƯA đọc nguyên văn. Đây là công văn hướng dẫn gửi địa phương, không phải thông tư hay nghị định. Xem `docs/09-tam-nhom-du-lieu.md`. |
| TCVN 12850:2019 | Tiêu chuẩn quốc gia | Yêu cầu chung đối với hệ thống truy xuất nguồn gốc; dữ liệu sự kiện theo kiểu GS1 EPCIS. | App xuất JSON theo cấu trúc sự kiện, chưa phải định dạng chuẩn được chứng nhận. |

## App đáp ứng từng mục tối thiểu ở đâu

| Mục | Trong app |
|---|---|
| Tên sản phẩm, hình ảnh | Cài đặt: tên sản phẩm, tên khoa học, ảnh sản phẩm. Hiện trên trang công khai. |
| Tên, địa chỉ cơ sở | Cài đặt: tên công ty, địa chỉ, số liên hệ. |
| Mã truy vết sản phẩm | Mã lô, mã thùng (tiền tố-ngày-mã), in trong QR trên tem. |
| Mã truy vết địa điểm | Mục Điểm đăng ký: mỗi ao, vựa, kho, cửa khẩu có mã. Lần ghi gần điểm nào tự nhận mã điểm đó. |
| Thời gian sự kiện | Mỗi lần ghi có giờ sự kiện và giờ máy chủ nhận; lệch bất thường bị đánh dấu. |
| Một bước trước, một bước sau | Cây lô cha con (gộp, tách, chia thùng); việc "Giao cho…", khách mua. Lô gốc không rõ nguồn bị đánh dấu. |
| Cập nhật theo từng công đoạn | Mỗi khâu tự ghi bằng điện thoại khi làm xong việc. |

Mục Xuất dữ liệu trong app kiểm 10 mục cho từng lô trước khi tải tệp.

## Việc app không làm

- Không tự đăng ký tài khoản, không nộp dữ liệu lên cổng truy xuất quốc gia thay doanh nghiệp. Bộ Nông nghiệp và Môi trường có trang tài liệu kỹ thuật kết nối (traceviet.mae.gov.vn), mới biết qua kết quả tìm kiếm, chưa đọc và app chưa làm theo. App xuất JSON, CSV để doanh nghiệp tự nạp.
- Không tự xóa dữ liệu, vì chưa xác định được thời hạn lưu hồ sơ bắt buộc.
- Không lưu số căn cước; trang công khai không hiện họ tên, số điện thoại, giá mua.
