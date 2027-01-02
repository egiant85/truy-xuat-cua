# Bổ sung theo 8 nhóm dữ liệu truy xuất toàn trình (02/01/2027)

## Căn cứ và mức độ kiểm

- Công văn 15269/BNNMT-CĐS ngày 29/12/2026 của Bộ Nông nghiệp và Môi trường, gửi Ủy ban nhân dân các tỉnh, thành phố; Phụ lục I nêu nội dung tối thiểu và các bước truy xuất nguồn gốc toàn trình theo 8 nhóm dữ liệu.
- CHƯA đọc nguyên văn công văn và phụ lục. Tên 8 nhóm lấy từ bản tóm tắt trên trang tra cứu văn bản và báo chí. Danh sách ô trong từng nhóm lấy theo yêu cầu của chủ dự án, chưa đối chiếu với phụ lục. Cần có bản gốc để đối chiếu trước khi dùng làm hồ sơ gửi cơ quan.
- Bộ Nông nghiệp và Môi trường có trang tài liệu kỹ thuật kết nối (traceviet.mae.gov.vn), mới biết qua kết quả tìm kiếm, chưa đọc. Chưa tìm thấy văn bản ban hành chuẩn dữ liệu đó. Vì vậy gói 8 nhóm của app ghi là BẢN NHÁP.
- App không tự nộp gì lên cổng nhà nước.

## 9 mục đã bổ sung

| Mục | Trong app | Kiểm bằng |
|---|---|---|
| 1. Trại giống ở đầu chuỗi | Khâu mới "Trại giống", việc "Xuất giống": mã trại, mã lứa, ngày xuất, số con, giấy của trại và hạn, số giấy kiểm dịch, xét nghiệm. App tạo mã lô giống và tem. Hộ bấm "Quét mã" ở việc Thả giống; app hiện trại, lứa, số con còn lại và không cho thả quá số con đó. | Kiểm thử "Mục 1"; kịch bản phần 2, 3 |
| 2. Hộ, vựa, đóng gói, xuất khẩu | Hộ: Thả giống; Cho ăn (loại, lượng, số lô); Dùng thuốc, chế phẩm (số lô, lượng, ngày ngưng); Nhật ký nuôi; tiêu chuẩn và hạn chứng nhận. Vựa: việc "Giữ cua tại vựa" (từ ngày, đến ngày, cách giữ, hóa chất, giấy và hạn). Đóng gói: "Kiểm tra chất lượng" và "Kiểm dịch, chứng thư". Xuất khẩu, cửa khẩu: số container, cửa khẩu. | Kiểm thử "Mục 2"; kịch bản nhập hết mọi ô |
| 3. Mã GS1 | Ô GTIN ở Cài đặt và ở từng loại cua; ô GLN ở Cài đặt và ở từng điểm. Máy chủ kiểm số cuối, sai thì từ chối và giữ mã cũ. App không tự tạo mã. | Kiểm thử "Mục 3"; kịch bản phần 1 |
| 4. Ghép lô theo kg | Mỗi lô nguồn có ô "Lấy bao nhiêu kg", điền sẵn số còn lại. Quá số còn thì từ chối. Phần còn lại vẫn nằm ở lô cũ. Trang người mua, bảng kê nguồn gốc và sổ sản lượng tính theo số kg đã lấy. Hủy lần ghép thì trả đúng số kg về từng lô. | Kiểm thử "Mục 4"; kịch bản phần 4, 5 |
| 5. Ẩn mã hộ | Hộ tự chọn trên trang chính: "Đồng ý hiện" hoặc "Không, ẩn mã hộ". Công ty ghi thay được ở mục Người dùng. Hộ không đồng ý thì trang người mua, mã lô trên phiếu ngày và gói 8 nhóm không có mã hộ; công ty vẫn thấy. | Kiểm thử "Mục 5"; kịch bản phần 3, 7 |
| 6. Cảnh báo | Tổng quan có hai bảng: giấy đã hết hạn hoặc còn dưới 30 ngày; thu hoạch trước ngày ngưng thuốc. Hộ cũng thấy lời nhắc ngay khi lưu lần thu hoạch. Lần ghi vẫn được lưu để công ty quyết. | Kiểm thử "Mục 6"; kịch bản phần 3, 5 |
| 7. Bảng và gói 8 nhóm | Trang lô có bảng 8 nhóm: Đủ, Thiếu, Chưa có; ghi rõ thiếu ô nào, của hộ nào. Tải gói JSON hoặc CSV: bỏ giá, tọa độ, ô riêng; ghi BẢN NHÁP. | Kiểm thử "Mục 7"; kịch bản phần 5 |
| 8. Ba thứ tiếng | Trang người mua có tiếng Việt, Anh, Trung. Bản Anh, Trung ghi chưa có người duyệt. Cả ba ghi mã QR không phải chứng nhận chất lượng. | Kiểm thử "Mục 8"; kịch bản phần 7 |
| 9. Quyền ở máy chủ | Vai trò "Cơ sở đứng tên mã": đăng nhập bằng mật khẩu, xem mọi lô, sổ kiểm soát, tải gói; không thấy tiền, người dùng, cài đặt và không ghi được gì. Đường tra mã lô không trả tên chủ hàng, người mua, nơi đóng gói cho người chưa tham gia lô. | Kiểm thử "Mục 9"; kịch bản phần 6 |

Kiểm thử: `test/cong-van-15269.test.js`. Kịch bản bấm thật trên trình duyệt: `test/thao-tac-that/cong-van-15269.cjs`.

## Cách app tính, cần biết khi đọc số liệu

- Hộ chưa trả lời chuyện công khai thì mã hộ vẫn hiện như trước.
- Nhật ký thuộc về lô nào: tính theo ngày. Ghi trong ngày thu hoạch vẫn tính cho lô đó. Ghi bù sau đó mà ngày thả, ngày dùng không muộn hơn ngày thu hoạch thì cũng tính. Còn lại là của vụ sau.
- Hộ có ghi tên ao ở cả nhật ký và lần thu hoạch thì app chỉ lấy nhật ký đúng ao đó.
- Không dùng thuốc thì ghi một lần "Vụ này không dùng thuốc" để nhóm vật tư không báo thiếu.
- Lô đã chia thành thùng: số kg theo từng hộ trong mỗi thùng là số chia theo tỉ lệ, vì không cân riêng từng hộ trong thùng. Trang người mua có ghi chú này.
- Trang người mua chỉ hiện tiêu chuẩn nuôi, cỡ, loại khi lô chỉ có một hộ; lô nhiều hộ thì các ô này khác nhau nên không hiện.
- App từ chối mọi lần ghi có dãy số giống số căn cước (12 số, ba số đầu từ 001).

## Chữ Trung Quốc

Quy tắc của dự án là không dùng chữ Hán. Trang người mua tiếng Trung là ngoại lệ theo yêu cầu ngày 02/01/2027. Toàn bộ chữ nằm trong một tệp `src/dich-zh.js`, chỉ hiện khi người xem chọn tiếng Trung. Có kiểm thử giữ cho chữ Hán không lọt sang tệp khác. Nhãn, tem, tài liệu, màn hình nội bộ không có chữ Hán.

## Còn lại

- Đối chiếu danh sách ô với nguyên văn Phụ lục I và với tài liệu kỹ thuật kết nối của Bộ.
- Người biết tiếng Anh, tiếng Trung duyệt bản dịch; duyệt xong mới bỏ dòng "chưa có người duyệt".
- Chưa đưa lên máy chủ nào; các trang chạy thử và tệp app Android chưa cập nhật phần này.
