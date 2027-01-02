# Báo cáo thử nghiệm như người thao tác thật

Ngày thử: 21/12/2026. Toàn bộ tên người, công ty, mã hộ, số giấy tờ, giá, tỉ giá trong đợt thử là dữ liệu giả định.

## Kết quả

| Loại kiểm | Số lượng | Kết quả lần chạy cuối |
|---|---|---|
| Kịch bản thao tác thật từ hộ nuôi đến nhà nhập khẩu (`kich-ban.cjs`) | 112 bước, 17 phần | 112/112 đạt, không có lỗi trên bảng điều khiển trình duyệt |
| Kịch bản kiểm soát sản lượng và biểu mẫu in (`kiem-soat.cjs`) | 40 bước, 11 phần | 40/40 đạt, không có lỗi trên bảng điều khiển trình duyệt |
| Kịch bản nhập hết mọi ô ở mọi khâu trên điện thoại (`nhap-het.cjs`) | 37 bước: 12 khâu, 32 việc | 37/37 đạt; 213 ô đã gõ khớp với dữ liệu máy chủ lưu |
| Quét tem bằng máy ảnh (máy ảnh giả lập) | 1 bước | Đạt: mở đúng trang ghi của thùng, chọn sẵn đúng việc kế tiếp |
| Kiểm thử tự động phần máy chủ (`npm test`) | 513 bài, trong đó 439 tình huống thực tế ở 22 nhóm | 513/513 đạt |

Bảng tình huống, xuất lại ngày 02/01/2027 với 481 tình huống (tình huống, app phải phản hồi thế nào, kết quả) nằm ở `docs/08-bang-tinh-huong.md`. Bảng này do bộ kiểm thử tự ghi ra mỗi lần chạy.

Kịch bản đã chạy 11 lần. Bảy lần đầu là kịch bản 92 bước: lần đầu 62/92 do máy chủ thử còn chạy bản mã cũ (không phải lỗi app), các lần sau 89, 92, 91, 92, 92, 92. Sau khi thêm phần mua hộ, hoa hồng và bên khác trả thay, kịch bản tăng lên 111 rồi 112 bước: lần 8 đạt 110/111, lần 9 đạt 111/111, lần 10 đạt 111/112, lần 11 đạt 112/112. Hai bước trượt ở lần 8 và lần 10 đều do bước thử viết sai, không phải lỗi app: lần 8 quét trang công khai khi công ty chưa xác nhận lần lái ghi; lần 10 đòi tệp xuất của công ty không được có tên vựa, trong khi vựa đã ghi việc Nhập vựa nên tên vựa có ở mục người ghi (đã kiểm: tệp không có tên bên nhờ mua, giá, tiền, hoa hồng). Mỗi lần trượt đều được sửa rồi chạy lại từ đầu trên thư mục dữ liệu trống.

Đợt kiểm soát sản lượng chạy thêm lần 12 đến 16: lần 12 đạt 109/112, lần 13 đạt 108/112, lần 14, 15, 16 đạt 112/112. Ba bước trượt ở lần 12 chung một nguyên nhân là lỗi thật của app: cửa hàng bán lẻ 2 kg từ một thùng thì app coi là thùng hụt khối lượng và dừng lại hỏi lý do (đã sửa, xem bảng lỗi bên dưới). Bốn bước trượt ở lần 13 do kịch bản còn chờ số cũ: trang đóng thùng đã đổi sang lấy số kg của lần cân gần nhất (45,6 kg) thay cho số lúc tạo lô (46 kg); đã sửa kịch bản theo cách tính mới.

## Cách thử

- Trình duyệt Chromium do Playwright điều khiển, bấm và gõ đúng như người dùng: mở đường dẫn riêng, bấm nút, gõ số, bấm Lưu, đọc thông báo trên màn hình.
- Người ở các khâu dùng màn hình cỡ điện thoại. Công ty dùng màn hình máy tính.
- 12 người dùng giả định, mỗi người một đường dẫn riêng: hộ nuôi, người ghi giúp, thương lái, điểm gom, vựa, đóng gói, tài xế, sân bay, kho xưởng công ty, cửa khẩu, nhà nhập khẩu, cửa hàng.
- Trong lúc thử cố ý làm sai và đổi ý liên tục: bỏ trống ô bắt buộc, gõ chữ vào ô số, số âm, số 0, bấm Lưu hai lần liền, đổi qua lại giữa các việc, đổi loại tiền rồi đổi lại, xóa tỉ giá, trả quá số nợ, quét mã trùng, mã lạ, tem trống, mất sóng giữa chừng, đổi giá và tỉ giá giữa ngày, hủy lần ghi, tắt người dùng, đổi đường dẫn.

## 17 phần đã thử

| Phần | Nội dung | Số bước |
|---|---|---|
| 1 | Công ty chuẩn bị: đăng nhập, cài đặt, tỉ giá, bảng giá, điểm đăng ký, 12 người dùng, đợt tem trống | 7 |
| 2 | Hộ nuôi: nhật ký ao, báo thu hoạch, gõ nhầm, xem lần gửi, mở nhầm trang | 8 |
| 3 | Người ghi giúp hai hộ | 2 |
| 4 | Thương lái: cân mua 3 hộ, trả đủ, trả một phần, chưa chốt giá, ghi trả nợ, gộp lô, giao điểm gom | 15 |
| 5 | Công ty xác nhận phần hộ và lái ghi, hủy lần ghi nhầm | 3 |
| 6 | Điểm gom và vựa: nhận hàng, trả tiền, phân loại, giao tiếp, mua thêm hàng chưa có mã | 5 |
| 7 | Đóng gói: chia thùng, in tem và lưu ảnh tem trên điện thoại, dán nhãn, gán tem trống | 8 |
| 8 | Tài xế: quét nhiều thùng, lấy hàng, mất sóng rồi có sóng lại, giao hàng | 6 |
| 9 | Kho xưởng: nhận và kiểm hàng, kiểm dịch, chứng từ, xuất khẩu bằng USD, bán trong nước bằng tiền Việt | 8 |
| 10 | Sân bay, cửa khẩu, nhà nhập khẩu trả bằng nhân dân tệ, cửa hàng bán lẻ | 4 |
| 11 | Công ty theo dõi tiền hàng, công nợ; đổi giá, đổi tỉ giá giữa chừng; hủy lần trả, hủy lần bán | 8 |
| 12 | Công ty xem lô, tách lô, sửa thông tin, đối chiếu chứng từ | 3 |
| 13 | Phiếu ngày có giá mua, giá bán, xuất khẩu; xuất và nhập lại Excel; dùng lại phiếu cũ | 4 |
| 14 | In tem trên máy tính, tem xuất khẩu Việt–Anh, mã theo loại cua | 2 |
| 15 | Người mua quét tem: thùng, mã loại cua, mã lạ, tem trống, người chưa đăng nhập | 5 |
| 16 | Lái mua hộ vựa ăn hoa hồng (theo kg và theo %), máy nhớ lần chọn, nhận hoa hồng; vựa nhận lô đã mua hộ không bị tính tiền lần hai; nhà nhập khẩu trả thẳng cho lái; bảng các khoản trả thay; Excel công nợ; phiếu ngày có mua hộ; trang công khai không lộ | 20 |
| 17 | Xuất dữ liệu, tắt người dùng, đổi đường dẫn | 4 |

Danh sách từng bước nằm trong tệp `test/thao-tac-that/kich-ban.cjs`.

## Số liệu đối chiếu trong lần chạy cuối

- Tổng tiền Việt: 37.555.500 đ; đã trả 13.041.500 đ; còn nợ 24.514.000 đ. Sau khi hủy lần bán lẻ ghi nhầm: 36.655.500 đ.
- Tổng USD: 327,70; còn nợ 227,70 (khách trả trước 100 USD).
- Lần xuất khẩu công ty ghi 22,6 kg bằng USD, nhà nhập khẩu ghi nhận 22,1 kg bằng nhân dân tệ: app ghép thành một lần mua bán, không cộng đôi, và báo 3 điểm lệch (kg, số quy ra tiền Việt, bên bán ghi còn nợ trong khi bên mua ghi đã trả).
- Đổi tỉ giá USD từ 25.450 sang 26.000 và giá mua tại ao từ 180.000 sang 190.000: các lần đã ghi giữ nguyên, phiếu mới dùng số mới.
- Trang công khai: không có giá, tiền, tỉ giá, tên người ghi, số vận đơn, biển số xe.
- Tệp xuất JSON, CSV và bảng Excel các lần ghi (đã đọc từng ô, 863 ô): không có giá, tiền, tỉ giá. Bảng Excel có cột Người ghi, chỉ công ty tải được.
- Mua hộ và hoa hồng: lái mua hộ Vựa Tư 20 kg giá 190.000 đ (hoa hồng 5.000 đ/kg = 100.000 đ) và 10 kg giá 200.000 đ (hoa hồng 2% = 40.000 đ). App ghi Vựa Tư là bên trả tiền hàng, lái là người trả thay. Tổng tiền hàng chỉ tăng đúng 6.750.000 đ của 3 lần lái ghi thêm; 140.000 đ hoa hồng nằm ở hàng riêng, đã nhận 100.000 đ, còn 40.000 đ.
- Vựa nhận lô lái đã mua hộ: app hiện lời nhắc tiền hàng đã ghi lúc mua và không tự điền giá 210.000 đ công ty đặt; vựa lưu xong, sổ tiền không thêm dòng nào. Lô vựa tự mua vẫn được điền sẵn giá.
- Bên khác trả thay: nhà nhập khẩu giả định chuyển thẳng 3.000.000 đ cho lái thay điểm gom, nợ của điểm gom giảm từ 7.120.000 đ còn 4.120.000 đ. Bảng "Các khoản trả thay" ghi lái đã trả thay vựa 5.000.000 đ (2 lần) và nhà nhập khẩu trả thay điểm gom 3.000.000 đ.
- Trang công khai và tệp JSON của lô lái mua hộ: không có tên bên nhờ mua, hoa hồng, giá, người trả thay.
- Kiểm 10 mục thông tin tối thiểu cho thùng 1: đạt 8/10. Hai mục thiếu là do dữ liệu thử chưa nhập, không phải lỗi app: chưa tải ảnh sản phẩm ở mục Cài đặt, và kịch bản chỉ đăng ký 3 điểm (ao hộ H01, vựa, xưởng công ty) nên lần ghi ở các nơi khác chưa có mã địa điểm. Khi chạy thật cần tải ảnh sản phẩm và đăng ký điểm cho mọi khâu.

## Đợt thử kiểm soát sản lượng, nhập thiếu nhập sai, biểu mẫu in

Đợt này thử theo yêu cầu: nhập hết mọi ô, hàng ít, hàng nhiều, hàng lỗi, hao hụt; hộ dân nhập thiếu phải được báo ngay; số liệu trước sau phải khớp, không để mất sản lượng; công ty chủ chuỗi kiểm soát được mọi khâu; in được biểu mẫu để ký.

### 439 tình huống tự động, 22 nhóm

| Nhóm | Nội dung | Số tình huống |
|---|---|---|
| A | Nhập đủ mọi ô ở từng việc của từng khâu | 36 |
| B1 đến B5 | Bỏ trống ô bắt buộc; gõ chữ vào ô số; số âm, số quá lớn; ô đếm phải là số nguyên; ô chọn, ô ngày sai | 171 |
| C | Hàng ít (lô 0,3 kg, 0,001 kg), hàng nhiều (lô 5.000 kg, 100.000 kg, 200 thùng một lần ghi) | 22 |
| D | Hàng lỗi, hàng loại ra và cách xử lý | 14 |
| E | Hao hụt, tăng khối lượng giữa hai khâu | 16 |
| F | Ghi nhiều thùng một lần | 10 |
| G | Sơ chế, chế biến (kg vào, kg ra) | 14 |
| H, I, K | Gộp lô, tách lô, đóng thùng | 43 |
| L, M | Hủy lần ghi, hoàn tác; công ty sửa khối lượng | 17 |
| N | Bán lẻ từng phần | 6 |
| P | Kiểm soát của công ty | 14 |
| Q | Hộ nuôi, người ghi giúp | 17 |
| R | Thứ tự trước sau, ghi trùng, phân quyền | 22 |
| S | Mẫu mã lô của công ty | 19 |
| T | Biểu mẫu in | 18 |

### Kịch bản kiểm soát trên trình duyệt (40 bước)

| Phần | Nội dung |
|---|---|
| 1 | Công ty tạo tài khoản từng khâu |
| 2 | Hộ nuôi bỏ trống kg, gõ chữ, gõ số âm: ô tô đỏ, có dòng nhắc, chưa gửi gì; sửa xong gửi được |
| 3 | Lái quên mã hộ: nhắc đúng ô |
| 4 | Vựa nhận hàng: dòng "Lần cân trước" dưới ô kg; hụt nhiều thì hỏi lý do; ghi kg loại ra thì không hỏi |
| 5 | Xưởng nhận nhiều hơn số bên giao ghi: app dừng lại hỏi |
| 6 | Ghi lúc mất sóng, có sóng app tự gửi kèm dòng "chưa giải thích lý do" |
| 7 | Đóng thùng quá số kg của lô thì hỏi; tài xế in biên bản giao nhận từ điện thoại |
| 8 | Trang Kiểm soát: lọc, tìm theo mã hộ, điểm chênh, ghi Đạt hoặc Chưa đạt, tải CSV, in sổ |
| 9 | Ba biểu mẫu in khổ A4 và lưu PDF |
| 10 | Công ty sửa khối lượng phải có lý do; tách lô |
| 11 | Đặt mẫu mã lô, lô mới ra mã đúng mẫu |

### Kịch bản nhập hết mọi ô (37 bước)

Danh sách khâu, việc, ô lấy thẳng từ app nên thêm khâu hay thêm ô thì kịch bản tự thử theo. Mỗi người dùng một điện thoại giả lập, mở từng việc, điền mọi ô (kể cả mục "Ghi thêm", phần tiền hàng, ghi chú), bấm Lưu, rồi kịch bản đọc lại dữ liệu máy chủ đã lưu và so từng ô.

- 12 khâu, 32 việc, 213 ô đã gõ đều khớp với dữ liệu lưu.
- Phần tiền hàng thử đủ: trả đủ, trả một phần, ghi nợ; tiền Việt và USD; điểm gom mua hộ có hoa hồng.
- Lô của vựa đi qua 24 lần ghi của 9 khâu: mua vào 79,5 kg, hiện còn 75 kg, hao 4,5 kg gồm 2,5 kg loại ra đã ghi và 2 kg hao khi sơ chế, chế biến; không có kg nào chưa rõ lý do.
- Trang công khai của lô đó: không lộ ô nội bộ nào trong 32 ô chữ nội bộ đã gõ; không có giá, tỉ giá, ghi chú.

### Lỗi tìm thấy trong đợt này và đã sửa

| Lỗi | Đã sửa thành |
|---|---|
| Cửa hàng bán lẻ 2 kg từ một thùng: app coi là thùng hụt khối lượng và hỏi lý do | Việc "Bán cho khách" là bán lẻ từng phần: app cộng dồn các lần bán, chỉ hỏi khi bán quá số còn lại của thùng |
| Trang đóng thùng lấy số kg lúc tạo lô, không lấy số của lần cân gần nhất | Gộp lô, đóng thùng đều lấy số của lần cân gần nhất |
| Hủy được lần ghi tạo lô trong khi lô đã đóng thùng hoặc đã có lần ghi sau, làm số liệu phía sau mất gốc | Chặn: phải hủy các bước sau trước |
| Lần ghi có giờ sớm hơn lúc tạo lô không được tính vào khối lượng hiện tại | Không cho ghi giờ sớm hơn lúc tạo lô; lệch trong 10 phút thì app lấy giờ tạo lô |
| Trang lô, hộp "Sửa thông tin lô": đổi khối lượng rồi bấm Lưu, app báo "Đã lưu" nhưng khối lượng không đổi | Sửa khối lượng phải ghi lý do; app ghi thành một lần "Công ty sửa khối lượng", thiếu lý do thì báo ngay trong hộp |
| Lần công ty sửa khối lượng lưu số kg khác kiểu với các lần ghi khác | Lưu cùng một kiểu, giờ ghi luôn sau lần ghi gần nhất của lô |
| Phiếu theo dõi lô không hiện kết quả kiểm soát khi công ty ghi kiểm ở một mã khác trong cùng chuỗi; không in các bước sau khi đóng thùng | Lấy kết quả kiểm của cả chuỗi; in thêm các lần ghi trên thùng, gom theo từng lần ghi nhiều thùng |
| Sổ kiểm soát xếp hao khi sơ chế, chế biến vào "hao hụt chưa rõ lý do" và phần đối chiếu của lô nhắc kiểm, trong khi lúc ghi app cho lưu bình thường | Thêm mục riêng "Hao khi sơ chế, chế biến"; chỉ phần hụt ngoài công đoạn mới tính là chưa rõ lý do |
| Tờ khai ghi cả phần hàng bị loại khi nhận thì app báo "Kg kê khai khác kg nhập" | Khớp với kg đạt, hoặc với kg đạt cộng kg loại ra, đều coi là khớp |
| Trang Kiểm soát lấy mã thùng đầu tiên làm tên chuỗi | Các thùng chia từ một lô thì lấy mã lô đó |
| Phiếu ngày: tên xã đã có chữ "Xã" bị ghi nơi mua thành "Xã Xã …" | Giữ nguyên tên đã có chữ Xã, Phường, Thị trấn |
| Biểu mẫu in: chữ "STT" và nhãn ô đánh dấu bị ngắt dòng; mã lô trong cột hẹp bị ngắt vụn | Sửa độ rộng cột; mã chỉ xuống dòng sau dấu gạch nối |

## Lỗi tìm thấy khi thử và đã sửa (các đợt trước)

| Lỗi | Đã sửa thành |
|---|---|
| Đổi qua lại giữa các việc thì mất số vừa gõ | Giữ lại số đã gõ, kể cả phần tiền của từng việc |
| Tiền ngoại tệ hiện "327,7 USD" | Luôn hiện 2 số lẻ: 327,70 USD |
| Ô tỉ giá tự điền lại khi đang xóa, nên không gõ được tỉ giá khác và không chặn được tỉ giá trống | Chỉ điền sẵn lúc mở và lúc đổi loại tiền; tỉ giá trống thì không cho lưu |
| Tách lô nhận tổng các phần lớn hơn lô gốc, và cho tách lần hai | Chặn tổng lớn hơn; phần thiếu ghi là hao hụt; lô đã tách, đã gộp, đã hủy không tách lại |
| "Dùng lại" phiếu cũ hiện giá "250000" không có dấu chấm | Hiện đúng kiểu Việt: 250.000 |
| Lô do thương lái tạo không hiện xã trên trang công khai | Lấy xã từ hộ đã đăng ký |
| Sau khi gộp lô, app gợi ý sai việc kế tiếp | Việc gợi ý chỉ tính các việc của khâu, bỏ qua lần ghi đã hủy |
| Trang công khai mất dòng "Nước nhập khẩu" và hiện tên khách tạm | Gom thông tin theo nhãn, hiện khách của lần bán đã xác nhận |
| Trang Tiền hàng: dãy tổng bị che; một lần mua bán do cả hai bên ghi bị cộng đôi | Tổng tách theo từng loại tiền; ghép lần ghi của bên bán và bên mua, tính một lần, báo chỗ lệch |
| Trả gộp nhiều khoản nợ ghi cùng một giây trừ sai thứ tự | Trừ khoản cũ nhất trước |
| Số kg trên màn hình sau khi lưu hiện kiểu máy (8.5) | Hiện kiểu Việt (8,5) |
| Phiếu ngày có hoa hồng mà chưa ghi lái mua hộ cho ai: bấm lưu mới bị máy chủ từ chối sau khi đã hỏi xác nhận | App nhắc ngay khi bấm Lưu, trước khi hỏi xác nhận |
| Hàng lái đã mua hộ khi về vựa: app tự điền sẵn giá nhập vựa, dễ lưu thành tính tiền hai lần | Lô đã có lần mua hộ thì khâu nhận không tự điền giá và hiện lời nhắc để trống ô giá |
| Lần mua hộ: hộp Ghi trả tiền chọn sẵn bên nhờ mua là bên đưa tiền, trong khi người mua hộ mới là người thường đưa | Chọn sẵn "Bên khác trả thay" với tên người mua hộ; đổi được sang bên nhờ mua |

Thay đổi để dễ dùng hơn sau khi thử: các ô phụ gom vào mục "Ghi thêm (không bắt buộc)". Ví dụ phiếu mua tại ao chỉ còn 3 ô chính (mã hộ, kg, loại cua) và phần tiền hàng.

## Đợt bổ sung 8 nhóm dữ liệu (02/01/2027)

Dữ liệu đều là giả định. Chạy trên máy chủ thử tại chỗ, không đưa lên mạng.

| Phần thử | Kết quả |
|---|---|
| `npm test` (máy chủ thường) | 583/583 đạt: 514 bài đã có, 27 bài viết riêng cho 9 mục, 42 tình huống tự thêm vì có khâu và ô mới |
| `npm run may:kiem` (bản gói cho đám mây, chạy tại chỗ) | 583/583 đạt |
| `npm run thu:kiem` (bản chạy thử) | 583/583 đạt |
| `cong-van-15269.cjs` (mới) | 32/32 bước đạt |
| `kich-ban.cjs`, `moi-may.cjs`, `camera.cjs` | 112/112, 18/18, đạt |
| `nhap-het.cjs` | 42/42 bước, 13 khâu, 37 việc, 260 ô khớp với dữ liệu máy chủ lưu |
| `kiem-soat.cjs` | 40/40 bước đạt |
| `thu:kich-ban`, `thu:dien-thoai` | 45/45, 17/17 đạt |

Lỗi tìm thấy khi chạy lại và đã sửa, mỗi lỗi có kiểm thử kèm theo:

- Bộ chặn số căn cước soát cả mã nội bộ app tự sinh và tọa độ điện thoại, nên thỉnh thoảng từ chối nhầm một lần ghi đúng. Nay bỏ qua hai loại đó, các ô chữ vẫn bị soát.
- Dãy 12 số bắt đầu bằng 000 bị coi là căn cước. Mã tỉnh trên căn cước bắt đầu từ 001 nên không chặn nữa.
- Nhật ký hộ ghi sau giờ thu hoạch, hoặc ghi bù, không được tính vào bảng 8 nhóm. Nay tính theo ngày thả, ngày dùng và ngày thu hoạch hộ khai.
- Bấm "Thêm loại" ở mục mã theo loại cua báo lỗi trong trình duyệt khi danh sách đang trống.
- Trang lô trên điện thoại tràn ngang khi tên ô dài.

## Phần chưa thử được trong đợt này

- Điện thoại thật (iPhone, Android) và trình duyệt bên trong Zalo. Đợt này thử trên Chromium giả lập cỡ màn hình điện thoại.
- Máy in tem nhiệt thật và app của máy in tem cầm tay. Đã kiểm lệnh in được gọi và ảnh tem tải về đủ số lượng, chưa kiểm bản in trên giấy.
- Định vị thật ngoài hiện trường. Đợt này dùng tọa độ giả lập.
- Đọc chữ trên ảnh bằng AI: chưa thử với khóa API thật.
- Cấn trừ nợ giữa các bên sau khi có bên trả thay, và tiền bên nhờ mua ứng trước cho người mua hộ: app chưa có chức năng này nên chưa thử.
- Nhiều người ghi cùng lúc với số lượng lớn (ví dụ 500 thùng một ngày), và chạy lâu ngày trên máy chủ thật có https.
- Biểu mẫu thật của công ty (tờ khai xuất xứ, biên bản giao hàng đang dùng): chưa nhận được mẫu nên ba biểu mẫu in hiện là mẫu chung của app, chưa so bố cục với mẫu thật. Bản in trên giấy thật cũng chưa kiểm, mới kiểm trang in và tệp PDF.
- Mức hỏi lý do (tăng quá 0,5%, hụt quá 3%), số ngày hàng đứng yên (2 ngày), độ lệch đồng hồ cho phép (10 phút) là số đặt sẵn để bắt đầu, chưa được chỉnh theo số liệu hao hụt thật của chuỗi.

Nên thử các mục này với vài người thật ở vài chuyến đầu trước khi dùng đại trà.

## Chạy lại kịch bản

Kịch bản cần Playwright và trình duyệt Chromium, không nằm trong `package.json` của app.

1. Chạy app trên một thư mục dữ liệu trống, cổng 3100:

```bash
PORT=3100 BASE_URL=http://localhost:3100 DATA_DIR=data-kich-ban ADMIN_PASSWORD=matkhau-thu-123 CODE_PREFIX=TXC npm start
```

2. Ở cửa sổ lệnh khác:

```bash
node test/thao-tac-that/kich-ban.cjs
```

3. Thử quét tem bằng máy ảnh giả lập (chạy ngay sau bước 2, dùng dữ liệu bước 2 để lại):

```bash
node test/thao-tac-that/camera.cjs
```

4. Kịch bản kiểm soát sản lượng và biểu mẫu in. Dừng app, xóa thư mục dữ liệu, chạy lại app như bước 1 rồi:

```bash
node test/thao-tac-that/kiem-soat.cjs
```

5. Kịch bản nhập hết mọi ô. Lại dừng app, xóa thư mục dữ liệu, chạy lại app như bước 1 rồi:

```bash
node test/thao-tac-that/nhap-het.cjs
```

6. Ghi lại bảng tình huống `docs/08-bang-tinh-huong.md` (không cần chạy app):

```bash
BAO_CAO=docs/08-bang-tinh-huong.md node --disable-warning=ExperimentalWarning --test test/tinh-huong.test.js
```

Kết quả từng bước in ra màn hình. Ảnh chụp màn hình và các tệp `ket-qua*.json` nằm trong `test/thao-tac-that/ket-qua/`. Mỗi kịch bản phải chạy trên thư mục dữ liệu trống: xóa thư mục `data-kich-ban` trước mỗi lần chạy.
