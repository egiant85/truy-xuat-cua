# Đối chiếu chức năng với tài liệu tổng hợp ngày 04/12/2026 Giant gửi

Tài liệu đó chỉ dùng để học cấu trúc chuỗi và cách thao tác. App không dùng tên, thương hiệu, mã mẫu hay giao diện của bên soạn tài liệu. Dữ liệu thử trong app đều là dữ liệu giả định.

## 1. Chức năng trong tài liệu và phần tương ứng trong app

| Chức năng trong tài liệu | Trong app | Tình trạng |
|---|---|---|
| Hộ nuôi mở đường dẫn riêng, gõ số kg, gửi; không cài app, không tài khoản | Đường dẫn riêng của hộ, nút Báo thu hoạch | Đã có |
| Phần hộ gửi chờ công ty xác nhận rồi mới hiện ra ngoài | Tổng quan → Chờ công ty xác nhận | Đã có |
| Tổ trưởng, lái gom ghi giúp nhiều hộ, mỗi đường dẫn tối đa 20 hộ | Người ghi giúp, chọn hộ trước khi ghi | Đã có |
| Lái gom ghi phiếu cân: mã hộ và số kg | Thương lái → Mua tại ao | Đã có, thêm giá và trả tiền |
| Đại lý chọn các phiếu thu mua góp vào từng thùng | Đóng thùng, in tem; cột "Lấy từ" trong Phiếu ngày | Đã có |
| Phiếu ngày nhập cả chuỗi trên máy tính, tải và nhập Excel | Phiếu ngày | Đã có, thêm giá mua, giá bán, xuất khẩu |
| Tem nhiệt 100×100 | Trang in tem | Đã có |
| Tem 100×70 và 70×50 | Trang in tem, đổi khổ ngay trên trang | Đã có |
| Ô trống ghi khối lượng thùng và mã khách trên tem in sẵn | Tem trống in theo đợt | Đã có |
| Tài xế quét tem thùng, ghi mốc lấy hàng | Vận chuyển → Lấy hàng, Dừng giữa đường, Đến nơi | Đã có, quét nhiều thùng ghi một lần |
| Mốc gửi hàng tại sân bay đi | Vận chuyển hàng không → Gửi hàng tại sân bay | Đã có |
| Mốc nhận hàng tại sân bay đến | Vận chuyển hàng không → Nhận hàng tại sân bay | Đã có |
| Xưởng tập kết quét thùng thấy hộ nuôi, đại lý, ngày, giấy tờ | Trang ghi hiện thông tin thùng và 3 lần ghi gần nhất | Đã có |
| Xưởng ghi nhận hàng: số kg, tình trạng, ảnh, mã nội bộ | Kho xưởng → Nhận hàng, kiểm hàng | Đã có, thêm số con chết |
| Gắn giấy kiểm dịch | Kho xưởng → Gắn giấy kiểm dịch | Đã có |
| Mốc xuất qua cửa khẩu hoặc giao khách trong nước | Kho xưởng → Xuất khẩu hoặc Giao khách trong nước; khâu Cửa khẩu | Đã có |
| Quét lại mã thấy ngay mốc vừa ghi | Màn hình sau khi Lưu; trang ghi hiện các lần ghi gần nhất | Đã có |
| Trang quét công khai: mã thùng, vùng nuôi, đại lý đóng, khách mua, các mốc, giấy kiểm dịch | Trang /xem/<mã> | Đã có |
| Hộ nuôi hiện bằng mã hộ, xã, số kg; không hiện họ tên, số căn cước | Trang công khai | Đã có. App không có ô nhập số căn cước |
| Giấy chứng nhận của cơ sở đóng thùng hiện kèm | Điểm đăng ký → giấy chứng nhận của cơ sở | Đã có |
| Mã cố định theo loại cua, in sẵn số lượng lớn | Tem QR → Mã cố định theo loại cua | Đã có. Mã đã cấp không dùng lại cho loại khác |
| Mã theo lô xuất | Lô giao khách (đuôi -GK) do phiếu ngày tạo; gộp thùng thành lô xuất | Đã có |
| Lô gom nhiều hộ ở nhiều xã theo sổ thu mua | Gộp lô; trang công khai liệt kê từng hộ | Đã có |
| Lô thu mua từ một hộ | Lô hộ | Đã có |

## 2. Phần Giant yêu cầu thêm

| Yêu cầu | Trong app |
|---|---|
| Quản lý giá để bên nhận hàng trả tiền | Công ty đặt giá theo khâu, việc, loại cua, ngày áp dụng. Người ghi thấy giá điền sẵn, sửa được. App tính thành tiền, ghi trả đủ, trả một phần hoặc ghi nợ. Sổ tiền hàng và công nợ theo từng bên, tải Excel |
| Loại tiền, tỉ giá ở khâu xuất nhập khẩu | Việc Xuất khẩu và việc Nhận hàng của nhà nhập khẩu được chọn loại tiền, nhập tỉ giá. Công ty khai sẵn loại tiền và tỉ giá ở trang Tiền hàng |
| Trong nước chỉ tiền Việt | Các việc mua bán trong nước không có ô loại tiền; máy chủ từ chối loại tiền khác |
| In mã từ điện thoại và máy tính | Trang in tem dùng chung cho cả hai: bấm In tem, hoặc Lưu ảnh tem để in bằng máy in tem cầm tay |
| Giao diện đơn giản | Mỗi việc chỉ còn vài ô chính, ô phụ gom vào "Ghi thêm (không bắt buộc)"; app chọn sẵn việc kế tiếp; nút lớn; nhắc đúng ô khi thiếu |

Giant đã xác nhận ngày 21/12/2026: "người nhập trả" nghĩa là bên nhận hàng trả tiền cho bên giao hàng ở mỗi khâu, và nêu thêm các trường hợp trả tiền khác. App ghi được ba kiểu:

| Kiểu trả tiền | Ví dụ | Cách ghi trong app |
|---|---|---|
| Trả theo chuỗi | Vựa trả lái, lái trả hộ nuôi | Mặc định, không phải chọn gì thêm |
| Mua hộ, ăn hoa hồng | Lái chỉ mua giúp và trả thay cho vựa, vựa trả hoa hồng cho lái | Phần Tiền hàng → "Ai mua lô này" → "Mua hộ bên khác" → tên bên nhờ mua và hoa hồng (đồng cho 1 kg, hoặc phần trăm tiền hàng). Phiếu ngày có ô "Lái mua hộ cho" và "Hoa hồng của lái" |
| Bên khác trả thay | Nhà nhập khẩu trả thẳng cho lái | Ghi trả tiền → "Ai đưa tiền" → "Bên khác trả thay" → tên bên đã đưa tiền |

Cách app tính:
- Lần mua hộ: bên nhờ mua là bên trả tiền hàng, người mua hộ là người trả thay. Hoa hồng là dòng riêng (bên nhờ mua trả người mua hộ), chỉ tính bằng tiền Việt, không cộng vào tiền hàng.
- Bên khác trả thay: số trả vẫn trừ vào nợ của bên nợ. Trang Tiền hàng có bảng "Các khoản trả thay" liệt kê ai đã trả thay ai, cho ai, bao nhiêu.

Phần app chưa làm ở mảng này:
- Không tự cấn trừ: khi bên thứ ba trả thay, app không tự giảm khoản bên thứ ba đang nợ bên khác trong chuỗi. Hai bên tự hoàn lại hoặc cấn trừ, rồi ghi lần trả tương ứng.
- Không theo dõi tiền ứng trước: bên nhờ mua đưa trước tiền cho người mua hộ thì app chưa có sổ riêng cho khoản ứng này.
- Suy luận của trợ lý: trong tin nhắn của Giant, chữ "vợ" được hiểu là "vựa" (đại lý thu gom). Nếu Giant muốn nói ý khác thì báo lại.

## 3. Phần Giant yêu cầu ngày 21/12/2026: kiểm soát sản lượng, biểu mẫu in, mã lô

Cách hiểu của trợ lý (Giant đọc bằng giọng nói nên có chữ nhận sai): "công ty code", "công ty cốt" được hiểu là công ty chủ chuỗi, tức công ty xử lý, bao gói và xuất khẩu, là bên kiểm soát toàn bộ các khâu. Nếu Giant muốn nói ý khác thì báo lại.

| Yêu cầu | Trong app | Đã kiểm bằng |
|---|---|---|
| Truy xuất được nguồn hàng từ nông dân, đại lý, đơn vị vận chuyển tới công ty xử lý bao gói và công ty xuất nhập khẩu | 12 khâu nối nhau bằng mã lô, mã thùng; mỗi lần ghi có giờ, vị trí, người ghi; quét tem thấy ngược về từng hộ | Kịch bản 112 bước từ hộ nuôi đến nhà nhập khẩu |
| Nhập hết các trường dữ liệu ở từng khâu, thử các kiểu trong thực tế | Mỗi việc có ô chính và mục "Ghi thêm"; số gõ kiểu Việt hay kiểu máy tính đều hiểu | Nhóm A (36 tình huống); kịch bản nhập hết mọi ô: 32 việc, 213 ô khớp |
| Hộ dân nhập thiếu thì báo luôn, bắt nhập lại | Ô thiếu hoặc sai được tô đỏ, có dòng nhắc ngay dưới ô, app chưa gửi gì cho tới khi sửa xong | Nhóm B1 đến B5 (171 tình huống), nhóm Q (17); kịch bản kiểm soát phần 2, 3 |
| Hàng ít, hàng nhiều | Từ 0,001 kg tới 100.000 kg một lần ghi; tới 500 thùng một lần chia, một lần quét | Nhóm C (22) |
| Hàng bị lỗi | Ô "Kg loại ra" và cách xử lý (trả lại bên giao, bán loại hai, hủy bỏ, khác) ở các việc nhận hàng, phân loại, đóng thùng | Nhóm D (14) |
| Hàng hao hụt thì phản hồi thế nào | Dòng nhắc dưới ô kg; hụt quá mức công ty đặt thì dừng lại hỏi lý do; tăng quá sai số cân thì hỏi; hao khi sơ chế, chế biến ghi riêng | Nhóm E (16), G (14); kịch bản kiểm soát phần 4, 5 |
| Dữ liệu logic trước sau, lỗi không được làm mất sản lượng | Khối lượng của lô là số của lần cân gần nhất; gộp, tách, đóng thùng phải khớp tổng; không ghi giờ trước lúc tạo lô; hủy lần ghi không xóa dữ liệu; không hủy lần tạo lô khi lô đã đi tiếp; sửa khối lượng phải có lý do; mất sóng không mất lần ghi | Nhóm F, H, I, K, L, M, N, R (98) |
| Công ty chủ chuỗi kiểm soát toàn bộ các khâu | Trang Kiểm soát: kg mua vào, hiện còn, hao hụt, loại ra, hao chế biến, chưa rõ lý do theo từng chuỗi hàng; sản lượng qua từng khâu; từng điểm chênh; ghi kết quả Đạt hoặc Chưa đạt; tải CSV, in sổ | Nhóm P (14); kịch bản kiểm soát phần 8 |
| App thay được biểu mẫu giấy, khi cần thì in ra để ký | Ba biểu mẫu khổ A4, in giấy hoặc lưu PDF: Biên bản giao nhận hàng, Bảng kê nguồn gốc nguyên liệu, Phiếu theo dõi lô. Người ở khâu in được biên bản ngay trên điện thoại sau khi lưu việc giao, nhận | Nhóm T (18); kịch bản kiểm soát phần 7, 9 |
| Mã lô sản xuất do từng công ty tự định nghĩa | Cài đặt → Mã lô của công ty: tiền tố và mẫu mã ({MA}, {NGAY}, {YYYY}, {YY}, {MM}, {DD}, {STT}, {RAND}); xem thử mã ngay khi gõ | Nhóm S (19); kịch bản kiểm soát phần 11 |

Giới hạn của phần này:
- Ba biểu mẫu in là mẫu chung của app, dùng nội bộ để giao nhận và đối chiếu. Chưa phải mẫu tờ khai xuất xứ hay biên bản do cơ quan nhà nước ban hành, và chưa theo mẫu riêng của công ty vì trợ lý chưa nhận được mẫu. Giant gửi mẫu thật thì chỉnh bố cục và thêm biểu mẫu cho khớp.
- Biểu mẫu in không có họ tên chủ hộ (để cột trống ghi tay) và không có giá mua bán, theo quy tắc của dự án.
- Mức hỏi lý do, số ngày hàng đứng yên là số đặt sẵn để bắt đầu (tăng quá 0,5%, hụt quá 3%, 2 ngày), không phải mức theo quy định. Công ty chỉnh ở mục Cài đặt.

## 4. Phần chưa làm và lý do

| Phần | Lý do |
|---|---|
| Tem tiếng Trung | Quy tắc dự án trong CLAUDE.md: không dùng chữ Hán ở bất kỳ đâu. Đã làm tem xuất khẩu Việt–Anh thay thế. Muốn có tem tiếng Trung thì Giant cần bỏ quy tắc này cho riêng mẫu tem và đưa nội dung tem đang dùng |
| Tem bản màu in nhà in | Chưa làm. Các mẫu hiện có là đen trắng cho máy in tem nhiệt |
| Mã riêng cho từng con cua (phương án 2 trong tài liệu) | CLAUDE.md quy định đơn vị truy xuất là thùng; từng con dùng mã cố định theo loại. Chính tài liệu cũng chưa khuyên làm |
| Video hướng dẫn | Chưa có. Hướng dẫn chữ ở `docs/05-huong-dan-tung-khau.md` |
| Tự lấy tỉ giá từ ngân hàng | Chưa làm. Tỉ giá nhập tay để đúng tỉ giá hai bên thỏa thuận |
| Chuyển tiền, thanh toán qua ngân hàng, hóa đơn điện tử | Không làm. App chỉ ghi sổ tiền hàng để theo dõi công nợ, không thay sổ kế toán |
| Kết nối cổng truy xuất của nhà nước | Chưa làm, chưa đối chiếu với tài liệu kỹ thuật kết nối của Bộ Nông nghiệp và Môi trường. App xuất JSON, CSV, Excel để doanh nghiệp tự nạp |
| Hồ sơ, tài liệu nội bộ của công ty chủ chuỗi (quy trình, quy định, biểu mẫu sản xuất) | Giant bảo tạm để sau, có thể làm thành một app riêng rồi nối với app này. Đợt này chỉ làm phần truy xuất từ hộ nuôi tới xuất nhập khẩu |
| Số hóa theo biểu mẫu thật: tờ khai xuất xứ, biên bản giao hàng công ty đang dùng | Chưa nhận được mẫu. Hiện có ba biểu mẫu chung của app (mục 3) |
| Học theo hồ sơ sản xuất của hai doanh nghiệp Giant đang làm | Chưa nhận được hồ sơ: thư mục dự án không có, các phiên làm việc trước cũng không có. Giant gửi thì trợ lý đọc và chỉnh ô dữ liệu, biểu mẫu theo |

## 5. Về chi phí mã

Tài liệu tính phí theo số mã cấp mỗi năm. App này tự tạo mã, không có phí theo mã. Chi phí còn lại là máy chủ, tên miền, giấy tem và công in; các khoản này tùy nhà cung cấp Giant chọn, chưa có báo giá nên không ghi số ở đây.

## 6. Phần yêu cầu ngày 02/01/2027: 8 nhóm dữ liệu truy xuất toàn trình

Chín mục bổ sung, chỗ nằm trong app, cách kiểm và phần còn lại: xem `docs/09-tam-nhom-du-lieu.md`.
