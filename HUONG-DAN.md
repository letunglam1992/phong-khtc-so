# Phòng Kế hoạch - Tài chính số — Hướng dẫn sử dụng

Phiên bản 1.0.0. Dùng trên web tại **https://phong-khtc-so.vercel.app** (trên điện thoại: menu trình duyệt → "Thêm vào màn hình chính" để có biểu tượng như ứng dụng). Hoặc dùng tệp độc lập `PhongKHTC-so.html`. Mở bằng Chrome, Edge hoặc Firefox trên máy tính hay điện thoại; không cần cài đặt, không cần mạng (trừ khi đồng bộ, kết nối).

## 1. Căn cứ và phạm vi

| Nội dung | Nguồn |
|---|---|
| 67 đầu mục chức năng, nhiệm vụ, chia 10 nhóm | Điều 2 Quyết định 324/QĐ-SNNMT ngày 02/4/2025 |
| 9 cán bộ, 9 đơn vị dự toán, cột "Tham khảo" phân công | Thông báo 279/TB-KHTC ngày 27/8/2026 — chỉ để tham khảo, không tự gán chủ trì |
| Mẫu biểu giải ngân, cấu trúc cột dự toán | Tệp Excel theo dõi giải ngân Phòng đang dùng |
| Bố cục báo cáo kỳ (I. Kết quả – II. Tồn tại – III. Trọng tâm kỳ tới) | Báo cáo tháng 10/2026 của Phòng |

Mã có hậu tố a, b, c (ví dụ 1.1a, 1.1b) là việc thành phần do phần mềm tách từ một điểm của Quyết định; cột "Căn cứ" vẫn ghi điểm gốc. Việc tự thêm ngoài Quyết định được xếp riêng vào nhóm "Việc hỗ trợ nội bộ". Phần mềm không tạo sẵn nhiệm vụ cụ thể, dự án hay số liệu tài chính nào.

## 2. Sơ đồ phân hệ và quan hệ dữ liệu

Phần mềm là công cụ **quản lý chung** của Phòng: tài chính – ngân sách – giải ngân, đấu thầu – hợp đồng do Sở làm chủ đầu tư, kế hoạch vốn đầu tư, tài sản công, báo cáo, dự báo. Nội dung xử lý chi tiết nhiệm vụ và dự án đầu tư nằm ở 2 phần mềm chuyên dụng; ở đây chỉ hiện thẻ tóm tắt và một dòng cảnh báo cho mỗi phần mềm, bấm "Mở phần mềm" để xử lý.

```
       BẢNG ĐIỀU HÀNH ← TRỢ LÝ ĐIỀU HÀNH (luật cố định, có căn cứ)      HỘP CHAT TRỢ LÝ AI (Cloudflare, dẫn nguồn [n])
              ▲
   ┌──────────┼──────────────────┬──────────────────┬──────────────┐
Tài chính,  Đấu thầu, hợp đồng   Kế hoạch vốn      Tài sản công   Tóm tắt 2 phần mềm chuyên dụng
giải ngân   (gói thầu → HĐ →     đầu tư            (nhà đất,      (Điều hành nhiệm vụ,
(dự toán,    phụ lục, bảo lãnh,                     kiểm kê)        Dự án đầu tư)
 lịch sử,    tạm ứng, nghiệm thu,
 dự báo)     thanh toán, thanh lý)
     ▲               ▲
     └── VĂN BẢN ĐẾN: thư mục Google Drive / đọc trên máy → AI trích thông tin → anh/chị duyệt, sửa → cập nhật

Báo cáo (Word, Excel, PDF) · Nhật ký cập nhật · Sao lưu/khôi phục · Kết nối 2 phần mềm
```

- Mọi bản ghi gắn được tệp hoặc liên kết, có lịch sử chỉnh sửa (ai, lúc nào, giá trị cũ → mới).
- Mỗi dòng dự toán lưu **lịch sử lũy kế giải ngân theo ngày** để vẽ diễn biến và dự báo.

## 3. Bắt đầu trong 15 phút

1. **Thiết lập, sao lưu** → nhập tên người sử dụng (được ghi vào nhật ký).
2. **Tài chính, giải ngân → Nhập biểu Excel** → chọn tệp theo dõi giải ngân, chọn trang tính mới nhất. Mỗi lần nhập lại biểu, phần mềm ghép đúng dòng cũ (giữ cán bộ theo dõi, số quyết toán) và ghi thêm một mốc giải ngân.
3. **Tài chính, giải ngân → Mục tiêu giải ngân** → nhập tỷ lệ lũy kế phải đạt cuối từng tháng theo chỉ đạo của tỉnh/Sở (không nhập thì so với tỷ lệ thời gian).
4. **Đấu thầu, hợp đồng** → thêm gói thầu, hợp đồng; hoặc đưa văn bản vào **Văn bản đến** để phần mềm điền sẵn.
5. **Kết nối phần mềm** → dán link CSV của Sheet nhiệm vụ và địa chỉ, mã truy cập của phần mềm dự án (mục 6).
6. Bấm nút tròn góc phải dưới để hỏi **Trợ lý AI**.

## 4. Cách tính các con số (để đối chiếu)

- **Quá hạn**: chưa hoàn thành và hạn < hôm nay. **Sắp đến hạn**: còn ≤ 7 ngày. **Hoàn thành trễ hạn**: ngày hoàn thành > hạn.
- **Tồn đọng kéo dài**: quá hạn trên 30 ngày, hoặc việc không hạn (không phải việc thường xuyên) 30 ngày chưa cập nhật.
- **Nguy cơ không hoàn thành**: sắp đến hạn mà tiến độ dưới 50%, hoặc đã ghi nhận khó khăn.
- **Dự án chậm**: có mốc quá hạn chưa xong, hoặc quá ngày kết thúc mà chưa hoàn thành.
- **Kế hoạch vốn sau điều chỉnh** = giao đầu năm + kéo dài + điều chỉnh tăng − điều chỉnh giảm. **Giải ngân** = số lũy kế mới nhất đã nhập.
- **Giải ngân thấp**: tỷ lệ giải ngân thấp hơn tỷ lệ thời gian đã qua của năm trên 20 điểm %, hoặc thấp hơn tiến độ dự án trên 20 điểm.
- **Tổng kinh phí được sử dụng** = chuyển nguồn + dự toán đầu năm + bổ sung + tăng − giảm − thu hồi − tiết kiệm (đúng công thức cột 10 biểu của Phòng). Dòng có dòng con = tổng các dòng con.
- **Giải ngân dự toán, dự báo, đấu thầu – hợp đồng**: xem mục 4d, 4e.
- **Điểm ưu tiên** (Trợ lý): quá hạn +100 và cộng số ngày quá hạn; sắp đến hạn +60; ưu tiên cao +25; cần xin ý kiến +20; chưa phân công +15.

Các ngưỡng 7, 30, 20 đổi được ở Thiết lập. Đây là ngưỡng nhắc việc nội bộ, không phải quy định pháp luật.

## 4b. Tài sản nhà, đất (Phụ biểu 0A.01-T.STC)

Mỗi tài sản loại **"Cơ sở nhà, đất"** (hoặc "Trụ sở, nhà làm việc") có thêm nhóm trường theo đúng biểu tổng hợp hiện trạng nhà, đất: cơ quan, đơn vị đang được giao quản lý; diện tích nhà, diện tích đất (m²); hiện trạng sử dụng (đúng / không đúng mục đích); giấy chứng nhận (đã cấp — số, ngày cấp / mất, thất lạc / chưa cấp); đầy đủ hồ sơ, thiếu hồ sơ hình thành tài sản; chưa đăng ký biến động đất đai; nguyên nhân; ghi chú theo biểu; ngày tính hiện trạng.

- **Tài sản công → Nhập biểu 0A.01**: chọn tệp Excel biểu. Phần mềm nhận cột theo tiêu đề, đọc giá trị đã tính của ô công thức, đối chiếu với dòng tổng, báo các điểm cần rà soát trước khi ghi. Nhập lại biểu kỳ sau cập nhật đúng cơ sở (theo đơn vị được giao + tên tài sản), không tạo trùng; mã, biến động, hồ sơ, ghi chú nhập tại phần mềm được giữ.
- **Gắn đơn vị được giao với đơn vị dự toán**: phần mềm chỉ gợi ý khi tên trên biểu chứa đủ tên đơn vị dự toán (ví dụ "Văn phòng Chi cục Kiểm lâm" → Chi cục Kiểm lâm). Đơn vị cấp dưới (Hạt Kiểm lâm, Ban quản lý rừng…) do anh/chị chọn; lựa chọn được nhớ cho lần sau.
- **Xuất theo mẫu 0A.01**: ra lại đúng bố cục biểu (tiêu đề nhiều tầng, dấu x, dòng tổng) theo danh sách đang lọc.
- **Danh sách tài sản nhóm theo đơn vị quản lý** (mặc định, thu gọn): mỗi nhóm hiện số tài sản, số cơ sở nhà đất và diện tích, tổng nguyên giá, giá trị còn lại; đơn vị lớn xếp trước. Bấm tiêu đề để mở danh sách; "Mở hết / Thu gọn hết" ở cuối bảng. Tên đơn vị chỉ khác hoa/thường được gộp một nhóm. Đổi "Nhóm theo" sang Loại tài sản, Hồ sơ pháp lý hoặc "Không nhóm".
- Thẻ chỉ số (chưa cấp GCN, chưa đăng ký biến động, thiếu hồ sơ, không đúng mục đích) bấm được để lọc; các mục này đồng thời vào "Những vấn đề cần quan tâm" và Trợ lý điều hành; báo cáo tài sản công có phần nhà, đất.

## 4c. Kiểm kê tài sản theo nhóm (Mẫu 01c-BC/TSCĐ, 08đ-BC/HTNS, 09đ-BC/HTTL)

**Tài sản công → thẻ "Kiểm kê theo nhóm" → Nhập biểu kiểm kê**, chọn được nhiều tệp một lúc.

- Tự nhận mẫu theo ký hiệu "Mẫu số …" trên biểu: tài sản cố định (01c), hạ tầng cấp nước sạch (08đ), hạ tầng thủy lợi (09đ). Nhận cột theo tiêu đề: số lượng, hiện vật, nguyên giá, giá trị còn lại, giá trị nâng cấp, hạch toán, tình trạng, thiên tai.
- Kỳ kiểm kê lấy từ dòng ký "ngày … tháng … năm …"; biểu không có ngày ký thì lấy từ tên tệp (ví dụ …26052026). Sửa được trước khi nhập.
- Đối chiếu dòng nhóm với dòng con, dòng TỔNG CỘNG với dòng chi tiết, ghi sổ và tình trạng với số lượng.
- Nhập lại cùng mẫu, cùng kỳ: thay số liệu kỳ đó (có bản chụp). Kỳ khác: giữ lại, màn hình hiện cột "So kỳ trước".
- Có bảng **đối chiếu đất, nhà** giữa kiểm kê 01c và hiện trạng 0A.01 (số khuôn viên/cơ sở, diện tích, nguyên giá, giá trị còn lại). Chỉ để rà soát; phần mềm không sửa số liệu.
- Tài sản hỏng, không sử dụng, chưa ghi sổ, sử dụng không đúng mục đích được đưa vào cảnh báo và Trợ lý; báo cáo tài sản công có phần kết quả kiểm kê.

## 4d. Theo dõi, dự báo giải ngân dự toán (Tài chính, giải ngân)

- **Mẫu biểu**: "Báo cáo tình hình thực hiện giải ngân thanh toán nguồn chi thường xuyên" (Phụ lục II): TT, Nội dung, (3) KP chuyển nguồn năm trước sang, (4) Dự toán giao đầu năm, (5) KP bổ sung trong năm, (6) Điều chỉnh tăng, (7) Điều chỉnh giảm, (8) KP thu hồi trong năm, Chỉ tiêu tiết kiệm, (9) Tổng KP được sử dụng = 3 + 4 + 5 + 6 − 7 − 8 − tiết kiệm, (10) Kinh phí đã giải ngân đến ngày…, (11) Kinh phí còn lại = 9 − 10, (12) Tỷ lệ giải ngân, Ghi chú. Tên trường trên phần mềm và tệp Excel xuất ra dùng đúng tên, thứ tự cột này; ngày số liệu đọc từ tiêu đề cột 10.
- **Nhập lại biểu**: ghép với dòng đã có theo số thứ tự + nội dung, bỏ qua khác biệt dấu câu, nhận cả dòng được đánh lại số hoặc sửa chữ (cùng số thứ tự, cùng dòng cha, nội dung giống ≥ 75%). Biểu mới thay dự toán của đơn vị trong năm; **dòng cũ không còn trên biểu được liệt kê để chọn xóa hay giữ**: mặc định giữ dòng tự thêm, dòng đã chuyển từ đơn vị khác, dòng đang gắn quyết định dự toán, hợp đồng, gói thầu, dòng lập từ đề nghị chuyển nguồn; dòng lấy từ biểu cũ mặc định xóa. Có bản chụp để khôi phục (mục 5).
- **Dấu ⚠** trên dòng tổng: số trên biểu Excel khác tổng các dòng chi tiết. Bấm **Rà soát, xử lý cảnh báo** (thẻ Chi tiết dự toán): phần mềm tìm dòng còn sót từ lần nhập biểu trước (nguyên nhân thường gặp) để xóa; chênh lệch còn lại do biểu gốc cộng sai thì chọn "Chấp nhận số tính từ dòng chi tiết". Ô thành phần để trống trên dòng tổng của biểu (ví dụ tiết kiệm) không bị coi là lệch.

- **Chi tiết dự toán — kiểu bảng "Gọn"** (mặc định): vừa khung, không phải kéo ngang. Cột: TT · Nội dung (kèm ghi chú, cán bộ) · Cơ cấu kinh phí (CN chuyển nguồn, DT dự toán, BS bổ sung, ĐC +/− điều chỉnh, TH thu hồi, TK tiết kiệm — chỉ hiện khoản có số) · Tổng được sử dụng · Đã giải ngân · Còn lại · Tiến độ. Thanh tiến độ tô màu so với mốc (mục tiêu tháng, chưa đặt thì tỷ lệ thời gian; vạch đứng là mốc): xanh đạt, vàng chậm dưới ngưỡng, đỏ chậm từ ngưỡng trở lên. Chọn **"Đủ cột biểu"** để xem đủ 10 cột như Phụ lục II; xuất Excel luôn đủ cột.
- **Tổng quan giải ngân**: tỷ lệ đã giải ngân so với mục tiêu tháng (hoặc tỷ lệ thời gian), dự báo đến 31/12, số tiền cần giải ngân bình quân mỗi tháng còn lại, tiến độ theo đơn vị và theo cán bộ theo dõi, danh sách nội dung giải ngân chậm, **phương án, đề xuất chỉ đạo**. Lọc theo đơn vị, cán bộ.
- **Cập nhật giải ngân**: lưới nhập nhanh **số lũy kế từ đầu năm** đến một ngày cho nhiều dòng; chỉ lưu dòng có thay đổi, cảnh báo khi số vượt kinh phí được sử dụng.
- **Lịch sử giải ngân**: các mốc cập nhật, số tăng giữa hai mốc; trong chi tiết từng dòng có lịch sử riêng.
- Cách tính:
  - Lũy kế tại một ngày = cộng các dòng chi tiết, mỗi dòng lấy mốc gần nhất trước hoặc bằng ngày đó.
  - **Dự báo 31/12** = bình quân của (a) tốc độ bình quân từ đầu năm × số ngày cả năm và (b) số hiện tại + tốc độ khoảng 60 ngày gần nhất × số ngày còn lại; không vượt tổng kế hoạch. Chỉ có một mốc thì dùng (a).
  - **Nguy cơ không giải ngân hết**: dự báo dưới 95% kinh phí được sử dụng (năm hiện tại).
  - **Nội dung giải ngân chậm**: tỷ lệ của dòng thấp hơn mốc so sánh từ 20 điểm % trở lên (ngưỡng đổi ở Thiết lập). **Dòng đã có quyết định thu hồi không tính chậm**: nhập ở nhóm ô *Quyết định thu hồi kinh phí* (số, ngày, số tiền) trong chi tiết dòng; dữ liệu cũ chỉ ghi "Đã có QĐ thu hồi …" ở Tiến độ, Ghi chú, Ghi chú trên biểu vẫn được nhận. Dòng chỉ ghi "đề nghị thu hồi" (chưa có QĐ) vẫn tính chậm. Ở Tổng quan giải ngân, nút **Điền ô QĐ thu hồi từ ghi chú** tách số, ngày quyết định từ chữ ghi chú vào ô riêng (xem trước khi ghi). Số tiền theo QĐ chỉ để theo dõi, không tự trừ vào tổng kinh phí; số chính thức vẫn lấy ở cột (8) của biểu.
  - Đề xuất chỉ dựa trên số liệu (rà soát điều chỉnh dự toán, đề xuất thu hồi, điều chuyển, giao cán bộ theo dõi…); quyết định thuộc thẩm quyền lãnh đạo và cơ quan tài chính.
- Báo cáo: **Báo cáo, thống kê → Báo cáo tiến độ giải ngân dự toán ngân sách** (diễn biến tháng, theo đơn vị, cán bộ, nội dung chậm, đề xuất).

## 4e. Đấu thầu, hợp đồng do Sở làm chủ đầu tư

- **Nguồn kinh phí**: chọn "Dòng dự toán nguồn kinh phí" cho gói thầu (hợp đồng tự lấy theo gói thầu nếu không chọn riêng). Chi tiết gói thầu, hợp đồng và dòng dự toán hiện: kinh phí được sử dụng, đã giải ngân, giá gói thầu, giá trị hợp đồng, đã thanh toán, kinh phí chưa bố trí; cảnh báo khi giá trị hợp đồng vượt kinh phí, hoặc đã thanh toán hợp đồng nhiều hơn số giải ngân đã cập nhật của dòng dự toán.
- Các ô chọn (đơn vị, dòng dự toán, cán bộ, dự án, gói thầu…) gõ để tìm, không cần dấu; có nút **Thêm … mới** và nút bút chì để sửa bản ghi đang chọn ngay trong biểu mẫu.

- **Gói thầu nhóm theo kế hoạch lựa chọn nhà thầu** (mặc định): mỗi nhóm là một QĐ phê duyệt KHLCNT (số, ngày), sắp KHLCNT mới trước; tiêu đề nhóm có số gói, tổng giá gói thầu, số gói có kết quả, đã ký HĐ, giá trúng, tiết kiệm. Gói chưa ghi số QĐ KHLCNT nằm nhóm riêng cuối danh sách. Nút **Đặt tên kế hoạch** (phần mềm gợi ý từ tên các gói) và **Thêm gói** vào đúng kế hoạch. Hai gói cùng tên ở hai KHLCNT khác nhau (ví dụ "Gói thầu số 02") không bị coi là trùng. Hợp đồng nhóm được theo KHLCNT hoặc theo nhà thầu. Văn bản đến là QĐ phê duyệt KHLCNT tự tạo/cập nhật kế hoạch.
- **Tổng quan**: gói thầu theo bước (nhu cầu → dự toán → trình KHLCNT → duyệt KHLCNT → đang LCNT → có kết quả → ký HĐ), giá trị tiết kiệm qua đấu thầu, thanh toán hợp đồng, tạm ứng chưa thu hồi, **việc cần xử lý**, **lịch hạn 60 ngày**, biểu đồ tiến độ hợp đồng.
- Gói thầu: thông tin KHLCNT (hình thức, phương thức, loại HĐ, thời gian bắt đầu LCNT, thời gian thực hiện HĐ), số TBMT, tiến trình từng bước, dòng dự toán nguồn kinh phí. Tình trạng tự nâng khi nhập số QĐ KHLCNT, số TBMT, kết quả.
- Hợp đồng: phụ lục (giá trị tăng/giảm, gia hạn), bảo đảm thực hiện HĐ và bảo lãnh tạm ứng (số tiền, hiệu lực đến ngày), tạm ứng và thu hồi tạm ứng, nghiệm thu, thanh toán, quyết toán, thanh lý.
- **Tự tính thời hạn hoàn thành**: nhập "Thời gian thực hiện hợp đồng" (ví dụ `30 ngày`, `6 tháng`, `1 năm`), phần mềm cộng vào ngày bắt đầu (không có thì ngày ký). Mặc định ngày đầu không tính, thời hạn tháng/năm kết thúc vào ngày tương ứng (Điều 147, 148 Bộ luật Dân sự 2015): ký 01/11/2026 + 30 ngày → 01/12/2026. Chọn "Tính cả ngày bắt đầu" nếu hợp đồng quy định như vậy → 30/11/2026. Ngày nhập tay không bị ghi đè. Tạo hợp đồng từ gói thầu thì lấy sẵn thời gian thực hiện theo KHLCNT.
- Cách tính: **Giá trị hợp đồng** = giá ký + tổng giá trị phụ lục; **thời hạn** = ngày gia hạn muộn nhất trong phụ lục (nếu có), không thì thời hạn ký. Cảnh báo trước 30 ngày (đổi ở Thiết lập) khi hợp đồng, bảo đảm thực hiện HĐ, bảo lãnh tạm ứng (còn số chưa thu hồi) sắp hết hạn; nghiệm thu chưa thanh toán; nghiệm thu chưa thanh lý.

## 4f. Văn bản đến — tự động đọc và cập nhật

Đưa văn bản vào thư mục, phần mềm đọc, nhận dạng loại văn bản và **lập phương án cập nhật**; anh/chị xem, sửa từng trường, bỏ chọn thao tác không cần, rồi mới bấm **Cập nhật vào phần mềm**. Không có gì được ghi khi chưa duyệt.

| Loại văn bản | Phần mềm đề xuất |
|---|---|
| QĐ phê duyệt KHLCNT / tờ trình KHLCNT | Thêm hoặc cập nhật từng gói thầu trong bảng (giá, nguồn vốn, hình thức, phương thức, loại HĐ, thời gian), ghi số QĐ, bước tiến trình |
| QĐ phê duyệt HSMT/HSYC, danh sách nhà thầu đáp ứng kỹ thuật, danh sách ngắn, tổ chuyên gia | Ghi bước vào tiến trình của gói thầu (tìm theo tên gói thầu trong trích yếu), chuyển sang "Đang lựa chọn nhà thầu" |
| QĐ phê duyệt kết quả LCNT | Ghi nhà thầu trúng thầu, giá trúng thầu, số QĐ vào gói thầu tương ứng |
| QĐ đặt hàng, giao nhiệm vụ cung cấp dịch vụ sự nghiệp công | Thêm hoặc cập nhật gói: hình thức Đặt hàng/Giao nhiệm vụ, loại "Dịch vụ sự nghiệp công", đơn vị nhận (ô nhà thầu), dự toán kinh phí đặt hàng (ô giá trúng thầu), thời gian, nguồn, loại hợp đồng, số, ngày QĐ; chuyển gói sang "Đã có kết quả". Không ghi vào ô KHLCNT |
| Biên bản thương thảo, hoàn thiện hợp đồng | Ghi vào gói thầu (không tạo hợp đồng): ngày thương thảo, giá sau thương thảo, nhà thầu, loại HĐ, thời gian; bước "Thương thảo, hoàn thiện, ký hợp đồng"; báo khi khác giá trúng thầu |
| Hợp đồng | Thêm hợp đồng, gắn gói thầu (theo tên, nhà thầu), chuyển gói thầu sang "Đã ký hợp đồng"; ghi mã số thuế nhà thầu, nguồn vốn, phương thức thanh toán vào ghi chú; báo khi giá trị khác giá sau thương thảo |
| Phụ lục hợp đồng | Thêm dòng phụ lục (giá trị tăng/giảm, gia hạn đến) vào hợp đồng tìm theo "Căn cứ Hợp đồng số …" |
| Biên bản nghiệm thu | Thêm lần nghiệm thu (đợt, giá trị); "nghiệm thu hoàn thành" thì chuyển hợp đồng sang "Đã nghiệm thu"; báo khi cộng dồn vượt giá trị hợp đồng, có thể trùng lần đã ghi |
| Biên bản thanh lý | Ghi thanh lý, giá trị quyết toán, số còn phải thanh toán, số phải hoàn trả; báo khi số "đã thanh toán" khác phần mềm |
| QĐ giao, bổ sung, điều chỉnh, thu hồi dự toán | Cộng số tiền vào cột tương ứng của dòng dự toán được chọn |
| Mọi văn bản | Lưu vào danh mục Văn bản kèm tệp gốc (bỏ chọn nếu không cần) |

Hai cách đọc:
1. **Đọc trên máy này** (không cần cài gì): PDF có lớp chữ, Word .docx, dán nội dung, **và cả PDF scan, ảnh chụp** — phần mềm tự nhận dạng chữ tiếng Việt ngay trên trình duyệt (lần đầu tải dữ liệu khoảng 1,4 MB, cần mạng; mỗi trang vài giây). AI gọi qua Worker Cloudflare (mục 4g); AI lỗi hoặc hết hạn mức thì vẫn có kết quả theo quy tắc.
2. **Thư mục Google Drive (tự động)**: đọc cả PDF scan, ảnh chụp (nhận dạng chữ tiếng Việt của Google Drive). Cài đặt một lần:
   1. script.google.com → Dự án mới → dán toàn bộ `gas/Code.gs` (bản 2, có trong thư mục `dist/`), đổi `MA_BI_MAT`.
   2. Bên trái → **Dịch vụ** → thêm **Drive API**.
   3. (Tùy chọn) Cài đặt dự án → Thuộc tính tập lệnh: `CF_WORKER_URL` (mặc định Worker rasoatvanban), hoặc `CF_ACCOUNT_ID` + `CF_API_TOKEN` (+ `CF_AI_MODEL`) để gọi thẳng Cloudflare Workers AI.
   4. Triển khai → Triển khai mới → Ứng dụng web → Thực thi với tư cách: Tôi; Ai có quyền: Bất kỳ ai.
   5. Chạy hàm **`caiDatVanBanDen`** một lần (cấp quyền, tạo thư mục `KHTC_So_VAN_BAN_DEN`, bật quét 15 phút).
   6. Phần mềm → **Thiết lập → Đồng bộ qua Google Apps Script** → dán URL `.../exec` và mã bí mật.
   
   Mỗi lần sửa Code.gs: Triển khai → Quản lý triển khai → Sửa → **Phiên bản mới** (giữ nguyên URL). Tệp đã đọc chuyển vào thư mục con "Đã đọc". Đổi thư mục nhận văn bản ở trang Văn bản đến.

Văn bản ký số thường để trống số và ngày ở đầu văn bản (đóng ở chữ ký số): phần mềm không lấy nhầm ngày trong trích yếu, báo rõ để anh/chị nhập số, ngày theo bản đã ký. "Bỏ qua văn bản này" có hiệu lực ngay; trạng thái gửi lên máy chủ chạy nền, máy chủ bận thì tự gửi lại.

Lưu ý: máy đọc có thể sai — luôn đối chiếu với văn bản gốc (có nút mở tệp gốc và phần nội dung đã đọc). Thời hạn hợp đồng ghi theo số ngày/tháng được ước tính theo cách tính thời hạn tại Điều 147, 148 Bộ luật Dân sự 2015 (ngày đầu không tính) và kèm ghi chú để đối chiếu điều khoản hiệu lực của hợp đồng.

## 4g. Trợ lý AI (hộp chat)

- Nút tròn góc phải dưới. Mỗi câu hỏi, phần mềm chọn các **đoạn số liệu liên quan** (giải ngân, dự toán chậm, gói thầu, hợp đồng, vốn đầu tư, tài sản, cảnh báo) và gửi kèm câu hỏi tới Worker Cloudflare Workers AI; câu trả lời dẫn nguồn [n], bấm [n] để mở bản ghi.
- Mặc định dùng Worker `rasoatvanban.letunglam1992.workers.dev` (giao thức `{messages, max_tokens}` → `{text, model}`, như phần mềm Tra cứu TTHC đất đai). Đổi địa chỉ, giới hạn lượt ở biểu tượng bánh răng trong hộp chat.
- Giới hạn **30 lượt/ngày** trên mỗi trình duyệt (đọc văn bản đến trên máy cũng tính lượt); Worker báo hết hạn mức thì tạm dừng đến hôm sau. Hội thoại chỉ lưu tạm trong thẻ trình duyệt.
- Dữ liệu gửi đi: câu hỏi và các đoạn số liệu tổng hợp liên quan (không gửi tệp đính kèm, không gửi toàn bộ cơ sở dữ liệu).
- Báo "Failed to fetch": Worker chỉ cho phép một số tên miền (biến `ALLOWED_ORIGIN` của Worker). Hai cách khắc phục, làm một trong hai:
  1. Cloudflare → Workers & Pages → `rasoatvanban` → Settings → Variables and Secrets → sửa `ALLOWED_ORIGIN`, thêm `,https://phong-khtc-so.vercel.app` (cách nhau bằng dấu phẩy, không có dấu `/` ở cuối) → Deploy.
  2. Đã nhập máy chủ Apps Script (bản Code.gs mới, có thao tác `aiChat`): phần mềm tự chuyển sang gọi AI qua máy chủ, không cần sửa Worker.

## 4h. Máy chủ, tài khoản, đồng bộ nhiều máy, sao lưu Google Drive (Code.gs bản 3)

- **Kết nối**: Thiết lập → *Máy chủ, đăng nhập, đồng bộ* → dán địa chỉ Web App. Người quản lý chọn **Mã quản trị** (trùng `MA_BI_MAT` trong Code.gs, toàn quyền). Cán bộ khác chọn **Tài khoản cán bộ** (tên đăng nhập + mật khẩu do quản lý tạo; phiên có hiệu lực 30 ngày; tự đổi mật khẩu được).
- **Vai trò** (máy chủ kiểm tra lại, không chỉ ẩn nút trên giao diện):
  - *Quản lý*: toàn quyền, tạo/khóa tài khoản, sao lưu, khôi phục.
  - *Cán bộ*: thêm, sửa, xóa nhiệm vụ, văn bản, dự toán, gói thầu, hợp đồng, dự án, kế hoạch vốn **do mình phụ trách hoặc chưa giao**; không sửa danh mục cán bộ, đơn vị, tài sản…; không giao việc cho người khác.
  - *Chỉ xem*: xem, lập báo cáo, hỏi Trợ lý AI.
  Nhật ký cập nhật ghi đúng tên người đăng nhập.
- **Đồng bộ theo từng bản ghi**: mỗi thay đổi vào hàng chờ; phần mềm tự đồng bộ khi mở, mỗi 3 phút và khoảng 15 giây sau khi sửa (có nút *Đồng bộ ngay*). Hai máy cùng sửa một bản ghi: **gộp theo từng trường** (máy A sửa hạn, máy B sửa ghi chú thì giữ cả hai); chỉ khi cùng sửa một trường mới giữ bản sửa sau cùng và ghi vào mục *Xung đột gần đây* kèm tên trường (xem mục 4n). Thay đổi không đủ quyền bị máy chủ từ chối và hoàn tác trên máy. Lần đầu kết nối, toàn bộ dữ liệu trên máy được gửi lên.
- **Sao lưu Google Drive**: máy chủ chép toàn bộ dữ liệu đã đồng bộ sang thư mục `KHTC_So_SAO_LUU` khoảng 23 giờ hằng ngày (bật ở thẻ *Sao lưu trên Google Drive* hoặc bằng hàm `caiDatVanBanDen`), giữ **30 bản gần nhất và bản cuối cùng của mỗi tháng trong 24 tháng**. Mỗi bản tải về được, hoặc *Khôi phục…* gộp vào dữ liệu trên máy (có bản chụp trước khi gộp) rồi đồng bộ lên.
- **Khôi phục dữ liệu như một ngày**: thẻ *Sao lưu trên Google Drive* → ô *Xem lại, khôi phục dữ liệu như ngày* → chọn ngày → *Mở bản sao lưu*. Phần mềm lấy bản đúng ngày, không có thì bản gần nhất trước ngày đó (báo rõ ngày của bản dùng), mở màn so sánh để khôi phục toàn bộ hoặc từng nhóm (ví dụ chỉ hợp đồng, chỉ dự toán năm 2026).
- **Mã bí mật**: lần đầu sửa dòng `var MA_BI_MAT = '…'` rồi triển khai; lần gọi đầu tiên mã được lưu vào Cài đặt dự án → Thuộc tính tập lệnh `MA_BI_MAT`. Các lần cập nhật Code.gs sau chỉ cần **dán đè cả tệp**, không phải sửa dòng này. Muốn đổi mã: sửa Thuộc tính tập lệnh, hoặc sửa dòng trong Code.gs (dòng đã sửa ghi đè mã đã lưu).
- **Nâng cấp từ bản 2**: dán Code.gs bản 3, Triển khai → Quản lý → Sửa → *Phiên bản mới*; chạy lại `caiDatVanBanDen` một lần để bật sao lưu hằng ngày. Dữ liệu đồng bộ cũ được chuyển sang dạng theo bản ghi tự động.
- **Kiểm tra kết nối**: dán địa chỉ Web App rồi bấm nút **Kiểm tra kết nối** (dưới ô địa chỉ, không cần đăng nhập). Kết quả:
  - *Kết nối tốt*: ghi phiên bản máy chủ, ngày cập nhật Code.gs; bước tiếp theo là đăng nhập.
  - *Kết nối được máy chủ* kèm nhắc (nền vàng): **Code.gs trên Apps Script là bản cũ** (dán lại `gas/Code.gs`, Triển khai → Quản lý triển khai → Sửa → Phiên bản mới) hoặc **máy chủ chưa đặt mã bí mật**.
  - Lỗi (nền đỏ): *lỗi 404* (địa chỉ sai, bản triển khai đã bị lưu trữ, xóa), *trang đăng nhập Google* (quyền truy cập chưa đặt "Bất kỳ ai"), *Web App khác* (dán nhầm địa chỉ của dự án Apps Script khác), *không kết nối được* (mất mạng, mạng chặn).
- **Máy không kết nối, không đồng bộ được** (ví dụ dùng máy ở nhà): bấm *Kiểm tra kết nối* trước; nếu chưa rõ nguyên nhân thì:
  1. Mở địa chỉ Web App trên trình duyệt của chính máy đó. Đúng thì thấy `{"ok":true,"service":"khtc-so-son-la",…}`.
  2. Hiện *Page Not Found* (lỗi 404): địa chỉ sai hoặc bản triển khai đã bị lưu trữ, xóa. Vào Apps Script → Triển khai → Quản lý triển khai, chép **URL ứng dụng web** (đuôi `/exec`) của bản đang hoạt động; địa chỉ trên các máy phải giống hệt nhau.
  3. Hiện trang đăng nhập Google: sửa triển khai, *Người có quyền truy cập* chọn **Bất kỳ ai**, *Thực thi dưới tên* chọn **Tôi**.
  4. Trang mở được mà phần mềm vẫn báo lỗi: mạng, tường lửa có thể chặn `script.google.com`.
  5. Mỗi máy phải **đăng nhập riêng** (tài khoản cán bộ hoặc mã quản trị); chỉ dán địa chỉ thì chưa đồng bộ.
  Ô địa chỉ có cảnh báo ngay khi gõ (địa chỉ thử nghiệm `/dev`, thiếu `/exec`, không phải Apps Script); bấm *Đăng nhập* hoặc *Đồng bộ ngay* lỗi thì dòng **Lỗi kết nối gần nhất** ghi rõ nguyên nhân và cách xử lý.
- **Cập nhật Code.gs luôn dùng *Sửa → Phiên bản mới***. Bấm *Triển khai mới* sẽ sinh địa chỉ khác, mọi máy đang dùng địa chỉ cũ mất kết nối.

## 4i. Các chức năng bổ sung (tháng 11/2026)

**Đi lại trong phần mềm**
- Nút **Quay lại** (hoặc phím quay lại của trình duyệt, điện thoại) về màn hình trước; nút hình ngôi nhà hoặc bấm biểu tượng KH-TC về Bảng điều hành. Nút (i) xem thông tin bản quyền, ngày cập nhật.
- **Việc của tôi** (nhóm Điều hành, hoặc nút trên Bảng điều hành): bảng điều hành riêng của từng cán bộ — nhiệm vụ, văn bản chủ trì (quá hạn, sắp đến hạn lên đầu), nội dung giải ngân chậm và chưa giải ngân, gói thầu cần xử lý, hợp đồng quá hạn, sắp hết hạn, bảo lãnh, chưa thanh lý. Đăng nhập bằng tài khoản cán bộ thì chỉ xem việc của mình; quản lý chọn được cán bộ bất kỳ. Bấm ô số liệu để chuyển đến danh sách, bấm từng dòng để mở và cập nhật.

**Liên kết tài chính — đấu thầu — hợp đồng**
- Chi tiết dòng dự toán: **Liên kết gói thầu** (tìm gói thầu đã có) hoặc **Tạo gói thầu từ dòng này**. Chi tiết gói thầu, hợp đồng: **Liên kết nguồn kinh phí** (tìm dòng dự toán). Khi chọn nguồn hoặc gói thầu trong biểu mẫu, phần mềm điền sẵn tên, giá, nguồn vốn, cán bộ vào **ô còn trống** (không ghi đè ô đã nhập).
- Bảng tiến độ theo cán bộ, theo đơn vị (Tổng quan giải ngân): bấm một dòng để mở ngay danh sách nội dung giải ngân của người, đơn vị đó.

**Tài chính, giải ngân — các thẻ mới**
- **Nhập nhiều đơn vị một lần**: chọn nhiều tệp biểu, mỗi tệp nhận đơn vị theo tên trên biểu (hoặc chọn tay). Thẻ *Theo đơn vị* có ngày số liệu của từng đơn vị và danh sách đơn vị chưa gửi biểu; xuất báo cáo toàn ngành.
- **So sánh các kỳ**: số giải ngân giữa các kỳ số liệu, so với cùng kỳ năm trước; nội dung không tăng giải ngân qua 3 kỳ liên tiếp.
- **Đối chiếu**: so số giải ngân của từng dòng dự toán với số đã thanh toán (và tạm ứng còn dư — có ô bật/tắt) của các hợp đồng gắn nguồn, tính đến ngày số liệu; chênh từ 1.000 đồng trở lên thì báo "thiếu" hoặc "thừa". Ghi **giải trình** cho từng chênh lệch; dòng thanh toán lớn hơn giải ngân mà chưa giải trình hiện ở trang Sức khỏe dữ liệu.
- **Kịch bản giải ngân**: lập phương án A, B, C bằng cách kéo nội dung dự toán, hợp đồng vào ô "Giải ngân thêm" hoặc "Thu hồi" (điện thoại: bấm để chọn). Phần mềm tính tỷ lệ đạt cuối năm của từng phương án để so sánh trước khi trình; **không thay đổi số liệu**.
- **Trang giao ban** (nút ở Bảng điều hành và Tổng quan giải ngân): một trang A4 ngang gồm tỷ lệ giải ngân, nội dung chậm, đấu thầu, hợp đồng, việc quá hạn — in hoặc lưu PDF để trình chiếu.

**Sinh văn bản từ dữ liệu** (thể thức Nghị định 30/2020/NĐ-CP, tải về dạng Word để sửa)
- Gói thầu → **Soạn văn bản**: tờ trình phê duyệt KHLCNT, quyết định phê duyệt KHLCNT. Hợp đồng → **Soạn văn bản**: biên bản nghiệm thu, biên bản thanh lý. Tổng quan giải ngân → **Soạn công văn đôn đốc** các nội dung chậm.
- Khai báo một lần ở Thiết lập → *Văn bản sinh từ dữ liệu*: cơ quan chủ quản, tên Sở, ký hiệu, địa danh, nơi trình, căn cứ pháp lý về lựa chọn nhà thầu (mỗi dòng một căn cứ), người ký. **Phần mềm không tự cập nhật văn bản pháp luật**: rà soát hiệu lực căn cứ trước khi ban hành.

**Quy trình theo hình thức lựa chọn nhà thầu**
- Thiết lập → khai báo các bước cho từng hình thức (tên bước, hồ sơ, thời hạn, căn cứ). Gói thầu hiện tiến trình theo đúng các bước này, báo bước bị bỏ qua.
- Thời hạn của bước chỉ dùng để cảnh báo khi đã ghi căn cứ và đánh dấu **đã đối chiếu văn bản gốc**; phần mềm không tự gán điều khoản.

**Email nhắc việc sáng thứ Hai** (cần Code.gs mới)
- Thiết lập → thẻ *Email nhắc việc sáng thứ Hai*: nhập địa chỉ nhận bản tổng hợp, bật gửi thư riêng cho từng cán bộ (lấy email trong danh sách cán bộ), bấm *Gửi thử ngay*.
- Khoảng 7 giờ sáng thứ Hai, máy chủ gửi: hợp đồng sắp hết hạn, quá hạn; bảo lãnh sắp hết hiệu lực; nội dung giải ngân chậm; **gói thầu, hợp đồng cần xử lý tiếp** (quá hạn hoặc sắp hạn lựa chọn nhà thầu; đã có kết quả chưa nhập hợp đồng; có QĐ kết quả chưa ghi bước "Đăng tải kết quả"; đã nghiệm thu chưa thanh lý). Phần mềm không tự tính thời hạn theo luật, chỉ dựa trên hồ sơ đã nhập. Tính trên **dữ liệu đã đồng bộ lên máy chủ**. Lần đầu chạy hàm `nhacViecThuHai` trong Apps Script một lần để cấp quyền gửi thư.

**Tìm kiếm, dùng khi mất mạng, kiểm tra dữ liệu**
- Ô **Tìm toàn bộ dữ liệu** (Ctrl K) và nút **Tìm trong nội dung** ở Văn bản đến: tìm cả trong toàn văn các văn bản đã đọc, không cần gõ dấu; kết quả hiện đoạn chứa từ cần tìm.
- **Dùng khi mất mạng**: sau lần mở đầu tiên có mạng, phần mềm mở được khi mất mạng; thay đổi lưu trên máy và tự đồng bộ khi có mạng lại. Trên điện thoại (Chrome, Safari): *Thêm vào màn hình chính* để dùng như ứng dụng.
- **Sức khỏe dữ liệu** (nhóm Tổng hợp): điểm chất lượng dữ liệu, bản ghi thiếu thông tin quan trọng (cán bộ, nguồn kinh phí, thời hạn…), dòng dự toán lâu chưa cập nhật, chênh lệch đối chiếu chưa giải trình. Chỉ đọc, bấm từng bản ghi để bổ sung.

## 4j. Các chức năng bổ sung (cuối tháng 11/2026)

**Nhập biểu tổng hợp của Sở (Phụ lục I, II)** — Tài chính → *Theo đơn vị* → *Nhập biểu nhiều đơn vị*
- Một tệp biểu tổng hợp được tách theo mục La Mã (I, II…), mỗi mục tự nhận đơn vị theo tên. Tệp có nhiều trang đúng mẫu (ví dụ thêm bản chép cũ "Tong hop chung") thì phần mềm chọn trang có dòng TỔNG CỘNG khớp trang "Tổng hợp" và ghi tên trang đã đọc ở cột tệp.
- Trang chi tiết không có phần **Chương trình MTQG** (trang NTM, Giảm nghèo, 1719 không có cột giải ngân): phần mềm lấy các dòng MTQG của từng đơn vị ở trang "Tổng hợp" (mục B) bổ sung vào, ghi rõ ở "điểm cần rà soát".
- Cột **So với số đang có**: được sử dụng, giải ngân tăng/giảm; số dòng mới, không còn, đổi số (bấm *Xem* để xem từng dòng); báo khi **ngày số liệu giải ngân trùng lần nhập trước** (số giải ngân không đổi).
- Ô Đơn vị có *— Không nhập phần này —* và *＋ Thêm đơn vị theo dõi mới…* (dùng cho mục không phải đơn vị dự toán, như "Nguồn viện trợ không hoàn lại"): đặt tên tùy ý; tên trên biểu lưu làm tên viết tắt để lần sau tự nhận. Sửa tên, tên viết tắt, thứ tự bằng nút **Sửa tên** ở thẻ Theo đơn vị.
- Mục có dòng ghi tiền mà không ghi nội dung, hoặc chưa có số liệu, được đánh dấu bỏ qua.

**Sổ quyết định dự toán** (thẻ *Quyết định dự toán*): mỗi quyết định ghi các dòng dự toán chịu tác động theo cột (giao, bổ sung, điều chỉnh tăng, giảm, thu hồi, tiết kiệm, chuyển nguồn). Phần mềm cộng các quyết định rồi so với số trên từng dòng: số chưa có căn cứ, lệch, dòng âm do giảm trùng, dòng quyết định trỏ tới dòng đã xóa. Nút *Gắn số đang có vào quyết định* để lập sổ nhanh; sửa số tiền bằng nút ✎ có ô chọn quyết định làm căn cứ.

**Mã ngân sách, nguồn**: dòng dự toán có Chương, Loại, Khoản, mã nguồn (để trống thì lấy theo chữ của dòng hoặc dòng cha). Thẻ *Dự toán – thực hiện – quyết toán* có bảng theo Chương-Loại-Khoản và theo nguồn; nút **Gán mã nguồn theo quy tắc** (ví dụ "nội dung chứa CCTL" + "dòng cha chứa không tự chủ" → Kinh phí không tự chủ): xem trước các dòng sẽ đổi rồi áp dụng; dòng đã chọn mã bằng tay giữ nguyên trừ khi tích "Ghi đè". Quy tắc lưu trên máy này.

**Đơn vị dự toán, phòng, thứ tự**: danh mục đơn vị có loại (đơn vị dự toán / phòng, bộ phận), mã quan hệ ngân sách, **thứ tự trên báo cáo** (để trống: Văn phòng Sở → chi cục → trung tâm → Văn phòng Đăng ký đất đai). Dòng dự toán có "Phòng, bộ phận thực hiện". Nút *Chuyển đơn vị* chuyển toàn bộ dòng năm đó khi nhập nhầm.

**Kho bạc, tạm ứng, hai tỷ lệ**: thẻ *Đối chiếu* có bảng nhập lũy kế Kho bạc theo đơn vị, tính chênh với số đơn vị báo; dòng dự toán có "tạm ứng chưa thanh toán". Thẻ *Đã giải ngân* có thêm **tỷ lệ nhiệm vụ chuyên môn** (không tính tiết kiệm CCTL và tiền thưởng — nguồn để dành).

**Thanh toán hợp đồng đối chiếu nguồn**: hộp *Ghi thanh toán* hiện dòng dự toán nguồn (được sử dụng, đơn vị đã báo giải ngân, các hợp đồng cùng nguồn đã thanh toán, còn lại), báo ngay khi vượt; ô tích cập nhật số giải ngân của dòng nguồn theo thanh toán hợp đồng (ghi mốc "theo hợp đồng"). Hồ sơ hợp đồng báo đỏ khi tổng thanh toán vượt kinh phí của dòng nguồn.

**Cuối năm** (thẻ *Cuối năm*)
- Rà soát nội dung còn kinh phí, chọn đề xuất cho từng dòng: tiếp tục giải ngân, chuyển nguồn, hủy dự toán, thu hồi (số tiền, lý do). *Xuất danh sách đề nghị* (Excel).
- **Soạn văn bản đề nghị**: tờ trình của Phòng trình Giám đốc Sở hoặc công văn của Sở gửi Sở Tài chính, kèm phụ lục 3 phần. **Căn cứ pháp lý để trong ngoặc vuông** — ghi đúng văn bản hiện hành và hướng dẫn khóa sổ của năm trước khi trình.
- **Lập dòng chuyển nguồn năm sau**: tạo dòng năm sau (cột chuyển nguồn) cho các nội dung đề nghị chuyển nguồn, giữ mã, nguồn, cán bộ; lập lại thì cập nhật số, không trùng. **So sánh hai năm** theo đơn vị.
- *Ghi số quyết toán bằng số giải ngân* cho dòng chưa có số quyết toán.

**Báo cáo theo mẫu Phụ lục I, II** (thẻ *Theo đơn vị* → *Xuất theo mẫu Phụ lục I, II*): Excel 2 trang cùng cột với biểu của Sở. Chọn nhóm nguồn *Theo mẫu của Sở* (tự chủ gồm tiền thưởng; không tự chủ gồm KH-CN, chuyển đổi số, NSTW; từng chương trình MTQG; viện trợ) hoặc *Chi tiết*.

**Bấm thẻ số liệu để xem chi tiết**: các thẻ ở Tài chính (tổng kinh phí, đã giải ngân, còn lại…) mở bảng nội dung chi tiết có tìm kiếm, sắp xếp, xuất Excel; các thẻ ở Đấu thầu, hợp đồng mở danh sách đã lọc (đang LCNT, quá hạn, hợp đồng đang thực hiện, sắp hết hạn, nghiệm thu chưa thanh lý).

**Gói đặt hàng, giao nhiệm vụ** (dịch vụ sự nghiệp công): loại gói "Dịch vụ sự nghiệp công", hình thức "Đặt hàng" hoặc "Giao nhiệm vụ", số và ngày QĐ đặt hàng; đơn vị nhận ghi ở ô nhà thầu, kinh phí ở ô giá trúng thầu. Gói còn ghi hình thức cũ "Đặt hàng, giao nhiệm vụ": dùng nút *Chuyển hình thức* ở đầu trang Đấu thầu.

**Quét hợp đồng, biên bản từ hồ sơ**: gói thầu → *Quét hợp đồng, biên bản*; hợp đồng → *Quét phụ lục, biên bản*: chọn tệp (cả bản scan), phần mềm đọc, lưu vào Văn bản đến và mở hộp duyệt với gói thầu, hợp đồng đang mở được gắn sẵn. Ô chọn gói thầu, hợp đồng hiện tên đầy đủ kèm giá, số KHLCNT, nhà thầu, dự án, tình trạng để phân biệt các gói trùng tên.

**Sửa lỗi nhận dạng chữ**: phần mềm tự sửa khoảng 20 cụm hay sai dấu trên bản scan ("HỢP ĐÒNG", "THẲM ĐỊNH", "nhà thâu", "sô 580"…) và đổi tên nhà thầu, đơn vị về cách viết đã có trong phần mềm khi chỉ khác dấu. Thiết lập → *Từ điển sửa lỗi nhận dạng chữ*: tự thêm cặp "chữ sai => chữ đúng" (áp dụng khi đọc trên máy này).

**Tóm tắt cho lãnh đạo** (nhóm Điều hành): một màn hình đọc trên điện thoại — tỷ lệ giải ngân toàn Sở so với mốc, theo đơn vị (chậm nhất trước), 5 nội dung chậm còn nhiều kinh phí nhất, gói thầu và hợp đồng quá hạn, đề xuất xử lý cuối năm. Tài khoản **chỉ xem** mở phần mềm vào thẳng trang này. Cấp cho lãnh đạo: quản lý tạo tài khoản vai trò "Chỉ xem" (mục 4h), lãnh đạo mở `phong-khtc-so.vercel.app` trên điện thoại, đăng nhập, *Thêm vào màn hình chính*.

## 4k. Các chức năng bổ sung (tháng 12/2026)

**Lọc, xuất danh sách** (mọi danh sách: gói thầu, hợp đồng, nhiệm vụ, văn bản, dự toán…)
- **Lọc theo khoảng thời gian**: chọn trường ngày (ví dụ hạn LCNT, ngày QĐ KHLCNT, ngày QĐ kết quả, ngày ký hợp đồng, thời hạn hợp đồng, hạn bảo lãnh…), chọn nhanh *tháng này, quý này, năm nay, 30 ngày tới…* hoặc gõ từ ngày – đến ngày.
- **Lọc theo khoảng tiền** (giá gói thầu, giá trị hợp đồng…) và theo tình trạng, cán bộ, dự án.
- **Lưu bộ lọc**: đặt tên cho tổ hợp điều kiện đang lọc để lần sau chọn lại một lần bấm (lưu trên máy này).
- **Xuất Excel / Word**: hộp xuất hiện điều kiện đang lọc, cho chọn cột. Word là bảng A4 ngang, Times New Roman, dùng làm phụ lục kèm văn bản. Gói thầu có thêm *nhóm theo QĐ phê duyệt KHLCNT có dòng cộng* và **Báo cáo kết quả LCNT** (tổng hợp theo hình thức, loại gói thầu và bảng chi tiết) — cấu trúc do phần mềm tự đặt, khi báo cáo chính thức cần chép vào đúng mẫu.

**Mức khẩn của cảnh báo** (Bảng điều hành → *Những vấn đề cần quan tâm*)
- **Đỏ — xử lý ngay**: nhiệm vụ quá hạn, quá hạn lựa chọn nhà thầu, hợp đồng quá thời hạn, bảo lãnh hết hiệu lực, nguy cơ không giải ngân hết dự toán, dự án chậm, giải ngân vốn thấp nhiều. Số trên thanh bên (*Trợ lý điều hành*) chỉ đếm mức Đỏ.
- **Vàng — cần quan tâm**: sắp đến hạn (trong ngưỡng "sắp hạn", mặc định 7 ngày), hợp đồng sắp hết hạn, đợt thanh toán chậm hoặc đến hạn còn thiếu hồ sơ, văn bản mới quá hạn chưa giao việc.
- **Xám — lưu ý**: văn bản quá hạn quá ngưỡng tồn đọng (mặc định 30 ngày) mà chưa tạo nhiệm vụ theo dõi — nhãn *Văn bản tồn*. Cần rà soát: giao việc, hoặc đánh dấu đã xử lý / không yêu cầu để cảnh báo tự hết.
- Các nút lọc *Đỏ / Vàng / Xám* nằm cạnh *Tất cả*. Ngưỡng sửa ở Thiết lập.

**Dự báo giải ngân cuối năm** (Tài chính, giải ngân → thẻ *Dự báo cuối năm*)
- Dự báo đến **31/12** và đến **31/01 năm sau** (hết thời gian chỉnh lý quyết toán) cho toàn bộ và từng nội dung; lọc theo đơn vị, cán bộ.
- Cách tính từng nội dung: tốc độ giải ngân khoảng 60 ngày gần nhất (nội dung mới có một kỳ số liệu: bình quân từ đầu năm), giữ nguyên đến 31/12, thêm 31 ngày đến 31/01; không vượt kế hoạch. Số đến 31/01 là **mức trần tham khảo** vì tháng 01 chỉ thanh toán khối lượng thực hiện đến 31/12.
- Xếp loại: *Nguy cơ cao* (dự báo dưới 80%), *Cần đôn đốc* (80–95%), *Gần hết* (trên 95%), *Giải ngân hết*; xếp theo số có thể còn lại, lớn nhất trước. Cột *NT chưa TT*: khối lượng hợp đồng đã nghiệm thu chưa thanh toán gắn với dòng — có cơ sở thanh toán ngay.
- Nút **Xuất Excel**. Đây là số để đôn đốc sớm, không phải số liệu báo cáo.

**Tiến độ thanh toán và hồ sơ thanh toán hợp đồng**
- Sửa hợp đồng → mục *Kế hoạch thanh toán theo đợt*: nhập từng đợt theo điều khoản thanh toán của hợp đồng — tên đợt, loại (tạm ứng / thanh toán khối lượng / thanh toán lần cuối, quyết toán), ngày dự kiến, **tỷ lệ % giá trị hợp đồng hoặc số tiền**, điều kiện thanh toán.
- Hộp hợp đồng → thẻ **Tiến độ thanh toán**: số tiền từng đợt, lũy kế kế hoạch, tình trạng (*Đã thanh toán, Đã trả một phần, Còn n ngày, Chậm n ngày*). So khớp theo lũy kế: đợt tạm ứng so với ô *Đã tạm ứng*; các đợt khác so với tổng *Các lần thanh toán*.
- Nút **Hồ sơ thanh toán** (ví dụ 3/5) ở từng đợt: tích *Đã có* hoặc *Không áp dụng* cho từng hồ sơ (bảo lãnh tạm ứng, giấy đề nghị tạm ứng/thanh toán, biên bản nghiệm thu, bảng xác định giá trị khối lượng hoàn thành, hóa đơn, biên bản thanh lý, giấy rút dự toán…). Đây là danh mục tham khảo, cán bộ đối chiếu với yêu cầu của Kho bạc nơi giao dịch.
- Cảnh báo Vàng khi đợt **quá ngày dự kiến chưa thanh toán đủ**, hoặc **đến hạn trong 7 ngày còn thiếu hồ sơ**; cảnh báo Xám khi **tổng các đợt khác giá trị hợp đồng** sau phụ lục.

**Hợp đồng, bảo lãnh — nhắc theo mốc**: máy chủ gửi thư lúc khoảng 7 giờ hằng ngày khi bảo đảm thực hiện hợp đồng, bảo lãnh tạm ứng hoặc thời hạn hợp đồng còn đúng **30, 15, 7 ngày** hoặc hết hạn hôm nay (bật ô *Nhắc thêm theo mốc* ở thẻ nhắc việc qua email tại Thiết lập; cần Code.gs mới).

**Giải ngân giảm giữa hai kỳ**: Tài chính → *Lịch sử giải ngân* có thẻ các dòng có lũy kế kỳ sau thấp hơn kỳ trước (thường do đơn vị điều chỉnh số hoặc nhập nhầm), kèm xuất Excel để đề nghị đơn vị giải trình.

**Chuẩn hóa tên nhà thầu** (nút *Chuẩn hóa nhà thầu* ở danh sách gói thầu, hợp đồng): gộp các cách viết khác nhau của cùng một nhà thầu (khác dấu, viết tắt "Cty", "TNHH", có/không mã số thuế); xem trước nhóm sẽ gộp, chọn tên giữ lại; có nút **Hoàn tác** trên thông báo ngay sau khi gộp.

**Sức khỏe dữ liệu — kiểm tra định kỳ**: thêm các kiểm tra giải ngân giảm, hợp đồng thiếu hạn bảo lãnh, gói thầu thiếu hạn LCNT, gói đã ký nhưng chưa nhập hợp đồng, tên nhà thầu nhiều cách viết. Cứ 7 ngày phần mềm tự kiểm tra và báo nếu có lỗi mức cao.

**Phân công tham khảo theo TB 444/TB-KHTC**: các đầu mục chức năng có gợi ý cán bộ chủ trì theo Thông báo phân công (hiện ở bảng phân công tại *Chức năng, nhiệm vụ*); người phụ trách Phòng xác nhận hoặc giao lại.

**Lưới thẻ chỉ số**: các thẻ số liệu tự chia đều theo độ rộng màn hình, không còn thẻ nằm lẻ một dòng.

## 4l. Báo cáo theo thể thức, báo cáo bằng AI, xử lý hợp đồng quá hạn, dùng trên điện thoại (giữa tháng 12/2026)

**Báo cáo, thống kê — trình bày theo Nghị định 30/2020/NĐ-CP**
- Mọi loại báo cáo dựng sẵn khung văn bản: tên cơ quan, số ký hiệu, địa danh ngày tháng, tên loại BÁO CÁO và trích yếu, câu mở đầu nêu kỳ báo cáo và phạm vi, câu kết, nơi nhận, chức danh người ký. Mục lớn đánh số La Mã, mục nhỏ đánh số tự động; bảng có cột TT, dòng cộng; có số tiền lớn thì ghi *Đơn vị tính: đồng*; bảng trống ghi *Không phát sinh*.
- Chọn **Cơ quan ban hành**:
  - *Phòng (báo cáo Lãnh đạo Sở)*: ký hiệu **BC-KHTC**, nơi nhận mặc định *Lãnh đạo Sở (để báo cáo); Lưu: KHTC*, người ký theo mẫu tờ trình (Trưởng phòng).
  - *Sở*: ký hiệu BC-SNNMT, người ký theo mẫu công văn.
- Nút **Nơi nhận, người ký** sửa nơi nhận và người ký riêng cho từng cơ quan ban hành; phần mềm nhớ cho lần sau.
- Mỗi loại báo cáo chỉ hiện bộ lọc liên quan. **In / Lưu PDF**, **Xuất Word** (khổ A4, Times New Roman 14) và **Xuất Excel** (có dòng tiêu đề, phạm vi, ngày số liệu). Báo cáo không có bảng số liệu thì chỉ xuất Word.
- Số và ngày văn bản để trống theo đúng quy định cấp số sau khi ký (Điều 15 NĐ 30/2020).

**Báo cáo theo yêu cầu, soạn bằng AI** (Loại báo cáo → *Báo cáo theo yêu cầu, soạn bằng AI*)
1. Ghi nội dung, yêu cầu báo cáo (ví dụ: "Báo cáo tình hình giải ngân quý IV, nguyên nhân chậm và đề xuất giải pháp").
2. Tích các nguồn số liệu gửi cho AI (giải ngân, nhiệm vụ, dự án, đấu thầu, tài sản…); số liệu lấy theo kỳ và bộ lọc đang chọn.
3. Bấm **Soạn bằng AI** (thường 20–60 giây). AI đặt trích yếu và soạn các mục; phần mềm tự ghép vào khung thể thức.
4. Mục **Sửa nội dung AI đã soạn**: sửa trích yếu, nội dung, rồi *Cập nhật bản xem*; in hoặc xuất Word như báo cáo khác.
- AI được yêu cầu chỉ dùng số liệu gửi kèm, chỗ thiếu ghi *[cần bổ sung]*. Vẫn phải rà soát số liệu, nhận định, căn cứ trước khi trình ký. Mỗi lần soạn tính một lượt trong hạn mức AI hằng ngày.

**Trợ lý AI → báo cáo**: dưới mỗi câu trả lời của hộp chat có nút **Soạn thành báo cáo**. Bấm vào, phần mềm chuyển sang trang Báo cáo, thống kê, loại *Báo cáo theo yêu cầu*, lấy câu hỏi làm trích yếu và câu trả lời làm nội dung (bỏ các dấu dẫn nguồn [n]) để sửa, in, xuất Word.

**Xử lý hợp đồng quá hạn, sắp hết hạn**
- Ở Bảng điều hành (*Những vấn đề cần quan tâm*, *Đấu thầu, hợp đồng cần xử lý*) và Trợ lý điều hành, dòng cảnh báo hợp đồng quá hoặc sắp hết thời hạn có nút **Xử lý**; trong hộp chi tiết hợp đồng có nút **Xử lý thời hạn**. Ba cách xử lý:
  1. **Soạn công văn đôn đốc nhà thầu**: công văn của Sở (V/v đôn đốc thực hiện Hợp đồng số …), nêu thời hạn, số ngày quá hạn, giá trị đã nghiệm thu, thanh toán; yêu cầu báo cáo nguyên nhân, cam kết thời gian hoàn thành. Tải Word để sửa. Cũng có trong *Soạn văn bản* của hợp đồng.
  2. **Ghi nhận gia hạn**: nhập số phụ lục, ngày ký, ngày gia hạn đến (phải sau thời hạn hiện tại). Phần mềm thêm phụ lục vào hợp đồng, cảnh báo tính theo thời hạn mới.
  3. **Đã nghiệm thu, chuyển sang chờ thanh lý**: hết cảnh báo quá hạn, chuyển sang theo dõi thanh lý và phần thanh toán còn lại. Nên ghi lần nghiệm thu trước.

**Báo cáo tuần gửi Lãnh đạo Sở qua email** (Thiết lập → *Máy chủ, tài khoản, email* → thẻ nhắc việc qua email)
- Tích **Đính kèm báo cáo tuần (tệp Word) trong thư tổng hợp toàn Phòng**, bấm *Lưu cấu hình*. Sáng thứ Hai, thư gửi tới địa chỉ nhận bản tổng hợp kèm tệp Word: Báo cáo của Phòng, ký hiệu BC-KHTC, kỳ báo cáo là tuần trước (thứ Hai đến Chủ nhật), gồm: I. Tình hình giải ngân dự toán (tỷ lệ, mục tiêu tuần, nội dung chậm, dự báo đến 31/01); II. Hợp đồng, bảo lãnh cần xử lý; III. Đấu thầu, lựa chọn nhà thầu; IV. Đề xuất, kiến nghị (chỉ nêu khi có số liệu tương ứng).
- Người ký và nơi nhận lấy theo Thiết lập văn bản (mẫu tờ trình) và nơi nhận báo cáo của Phòng. Thư gửi riêng cán bộ không kèm báo cáo.
- Nút **Xem báo cáo tuần** xem trước và tải Word ngay từ dữ liệu trên máy. Thư thật dùng dữ liệu đã đồng bộ lên máy chủ.
- Cần dán lại `gas/Code.gs` bản mới vào Apps Script và triển khai phiên bản mới.

**Trang Thiết lập, sao lưu gọn theo nhóm**: các thẻ xếp vào 4 nhóm (*Đơn vị, cảnh báo*; *Sao lưu, khôi phục*; *Máy chủ, tài khoản, email*; *Danh mục, mẫu văn bản*), mặc định thu gọn, bấm tên nhóm mới mở; phần mềm nhớ nhóm đang mở trong phiên làm việc.

**Thanh thẻ (tab) không phải kéo ngang**: khi không đủ chỗ, chữ trên thẻ tự nhỏ lại; vẫn không đủ thì thẻ xuống hàng để thấy hết.

**Dùng trên điện thoại**
- Thanh đầu trang gọn một hàng: menu, quay lại, năm, tìm kiếm, thêm nhanh, giao diện sáng/tối (sao lưu nhanh và giới thiệu vẫn có ở Thiết lập và chân menu bên).
- Kéo xuống quá đầu trang thì góc dưới bên trái hiện **nút menu nổi** để mở menu bên.
- **Trợ lý AI** mở toàn màn hình; không tự bật bàn phím; ô nhập chữ cỡ 16 để iPhone không tự phóng to trang.
- Hộp chi tiết, biểu mẫu: các nút ở chân hộp xếp một hàng, vuốt ngang để thấy hết; nút chính (*Sửa*, *Lưu*) đứng đầu, *Xóa* ở cuối. Thông báo nổi hiện phía trên các nút nổi.

## 4m. Tìm kiếm theo cụm từ, nhập kết quả LCNT, thông báo trên điện thoại, báo cáo tháng/quý (tháng 12/2026)

**Tìm kiếm theo cụm từ** (ô tìm của các danh sách và Ctrl K)
- Gõ nhiều chữ thì tìm đúng **cụm liền nhau**: gõ *xã chiềng sơn* chỉ ra gói thầu, hợp đồng có cụm "Chiềng Sơn", không ra các gói "các xã Chiềng An… tỉnh Sơn La". Các chữ chỉ cấp hành chính (*xã, phường, huyện, tỉnh, thị trấn*) được bỏ qua khi tìm.
- Không có kết quả đúng cụm thì phần mềm tự tìm theo từng chữ và ghi dòng nhắc dưới ô tìm.
- Muốn giữ nguyên chữ "xã", "huyện"… khi tìm: đặt cụm trong ngoặc kép, ví dụ *"xã chiềng sơn"*.
- Áp dụng cho cả tab Gói thầu, mua sắm và tab Hợp đồng.

**Chi tiết gói thầu: dòng "Hợp đồng đã ký"** — ngay dưới *Giá trúng thầu*, liệt kê hợp đồng của gói (số, ngày ký, giá trị sau phụ lục, tỷ lệ đã thanh toán, tình trạng). Bấm số hợp đồng để mở chi tiết hợp đồng.

**Nhập kết quả LCNT từ Hệ thống mạng đấu thầu quốc gia** (Đấu thầu, hợp đồng → nút **Nhập kết quả LCNT**)
1. Mở trang kết quả lựa chọn nhà thầu trên muasamcong.mpi.gov.vn, bôi đen toàn bộ (Ctrl A), chép (Ctrl C), dán vào ô; dán được nhiều gói liên tiếp. Hoặc chọn tệp Excel, CSV tải từ Hệ thống (có cột Tên gói thầu, Nhà thầu trúng thầu, Giá trúng thầu…).
2. Bấm **Đọc, khớp gói thầu**. Phần mềm khớp theo số TBMT; chưa có số TBMT thì theo tên (hiện % giống nhau). Kiểm tra cột *Gói thầu trên phần mềm*, chọn *Bỏ qua* với gói không cần ghi. Cột *Sẽ cập nhật* nêu từng thay đổi; giá trúng lớn hơn giá gói thầu được tô đỏ.
3. Bấm **Ghi kết quả**: ghi số TBMT, nhà thầu, giá trúng, số và ngày quyết định kết quả; tình trạng chuyển *Đã có kết quả LCNT* (nếu đang ở bước trước); thêm bước *Phê duyệt kết quả lựa chọn nhà thầu* vào tiến trình. Không ghi đè gói đã ký hợp đồng về bước trước.

**Thông báo trên điện thoại** (Thiết lập → thẻ *Thông báo trên điện thoại*)
- Cần mở phần mềm bằng địa chỉ web (https) và nên **cài như ứng dụng** (nút *Cài ứng dụng*; iPhone: Safari → Chia sẻ → *Thêm vào Màn hình chính*, iOS 16.4 trở lên). Tích *Bật thông báo trên máy này* và cho phép khi trình duyệt hỏi.
- Báo hai loại: **việc mức Đỏ** của Bảng điều hành; **bảo lãnh, thời hạn hợp đồng** còn 30, 15, 7 ngày và hết hạn hôm nay. Bấm thông báo để mở đúng trang.
- Kiểm tra khi mở phần mềm, khi quay lại ứng dụng và mỗi 30 phút lúc đang mở; mỗi việc chỉ báo một lần trong ngày. **Khi ứng dụng đã đóng hẳn thì không có thông báo** (phần mềm không có máy chủ đẩy tin); việc gấp vẫn gửi qua thư điện tử.
- Nút **Gửi thông báo thử** để kiểm tra. Trình duyệt chặn thông báo thì mở cài đặt trang web (biểu tượng ổ khóa) → Thông báo → Cho phép.

**Báo cáo tháng, quý qua email** (thẻ nhắc việc qua email)
- Tích **Đính kèm báo cáo tháng trước** (gửi vào thư thứ Hai đầu tiên của tháng) và/hoặc **báo cáo quý trước** (thư thứ Hai đầu tiên của tháng 1, 4, 7, 10). Cùng thể thức, người ký, nơi nhận như báo cáo tuần; tên tệp dạng *bao-cao-thang-11-2026.doc*, *bao-cao-quy-4-2026.doc*.
- Số liệu giải ngân, hợp đồng, đấu thầu tính đến ngày gửi (không chốt riêng tại ngày cuối kỳ); rà soát trước khi trình ký.
- Ô chọn cạnh nút **Xem** để xem trước báo cáo tuần, tháng trước hoặc quý trước.

**Máy chủ đồng bộ**
- Phần Đồng bộ ghi *dữ liệu trên máy chủ khoảng … KB/MB* và *máy chủ xử lý … giây*. Khi dữ liệu trên 20 MB hoặc xử lý trên 20 giây, phần mềm nhắc xóa bớt dữ liệu cũ (Apps Script giới hạn 6 phút mỗi lần chạy).
- Dấu xóa (ghi nhận bản ghi đã xóa) quá 90 ngày được máy chủ tự dọn. Máy lâu không đồng bộ sẽ nhận danh sách bản ghi đang có và tự bỏ các bản ghi đã bị xóa ở máy khác (trừ bản ghi đang chờ gửi).

**AI ổn định hơn**: kết quả AI bị cắt giữa chừng (hết lượt chữ) vẫn đọc được phần đầy đủ; giá trị bị cắt dở (ví dụ số tiền thiếu chữ số) được bỏ, không ghi sai. Hội thoại quá dài tự cắt bớt phần cũ. Gọi AI qua máy chủ Apps Script có thời gian chờ, không treo.

**Điện thoại màn hình nhỏ (360px)**: thanh đầu trang vẫn một hàng; nút giao diện sáng/tối chuyển xuống chân menu bên. Liên kết trong nội dung có vùng bấm lớn hơn.

**Sửa lỗi (18/12/2026)**: các nút *Đăng nhập*, *Lưu, kết nối*, *Đồng bộ ngay*, *Đăng xuất*, *Đổi mật khẩu* ở thẻ Máy chủ và danh sách, nút *Thêm tài khoản* ở thẻ Tài khoản cán bộ không hoạt động từ khi trang Thiết lập chia nhóm thu gọn; đã sửa. Máy nào trước đây bấm không được thì tải lại trang (Ctrl F5) rồi đăng nhập lại. Xử lý khi không kết nối được: xem mục 4h. Thêm nút **Kiểm tra kết nối** ở thẻ Máy chủ (cần dán lại Code.gs bản mới nhất, từ ngày 19/12/2026; chưa dán thì nút báo "Code.gs là bản cũ").

**Cập nhật máy chủ**: các chức năng đồng bộ, báo cáo tháng/quý cần dán lại `gas/Code.gs` bản mới vào Apps Script → Triển khai → Quản lý triển khai → Sửa → Phiên bản mới.

## 4n. Đồng bộ an toàn hơn, cập nhật máy chủ bằng một lệnh (tháng 12/2026)

**Gộp theo từng trường khi hai máy cùng sửa** (cần Code.gs bản ngày 19/12/2026 trở lên)
- Phần mềm ghi lại bản ghi lúc bắt đầu sửa; khi đồng bộ chỉ gửi các trường đã đổi. Máy chủ giữ thay đổi của cả hai máy nếu sửa các trường khác nhau (ví dụ A sửa *hạn*, B sửa *ghi chú*).
- Chỉ khi hai máy cùng sửa **một trường** thành giá trị khác nhau mới là xung đột: giữ bản sửa sau cùng; mục *Xung đột gần đây* ghi *trường cùng sửa: …; các trường khác đã gộp*.

**Đồng hồ máy chạy sai không còn quyết định bản thắng**
- Mỗi lần đồng bộ, phần mềm gửi kèm giờ của máy; máy chủ quy giờ sửa về giờ máy chủ rồi mới so bản nào sửa sau. Máy đặt sai giờ (nhanh, chậm vài giờ) không ghi đè được bản sửa thật sự mới hơn.
- Máy chưa tải lại phần mềm (bản cũ) vẫn đồng bộ được; giờ sửa ghi ở tương lai bị chặn ở giờ máy chủ.

**Cập nhật Code.gs bằng một lệnh, giữ nguyên địa chỉ Web App** (dành cho người quản trị, tùy chọn; vẫn có thể dán tay như cũ)
1. Một lần trên máy tính có Node.js và bản sao mã nguồn: bật *Google Apps Script API* tại script.google.com/home/usersettings; chạy `npx -y @google/clasp@2.4.2 login` (đăng nhập tài khoản Google sở hữu dự án Apps Script).
2. Chạy `node scripts/trien-khai-gas.js --cai-dat <Mã tập lệnh> <URL Web App>` (Mã tập lệnh: Apps Script → Cài đặt dự án). Cấu hình lưu ở `gas/.clasp-trien-khai.json`, không đưa lên git.
3. Mỗi lần cập nhật: `npm run gas:deploy`. Công cụ đóng gói, chạy kiểm thử máy chủ (lỗi thì dừng), tải dự án về (giữ tệp khác và cấu hình quyền truy cập), thay Code.gs, đẩy lên, **cập nhật đúng bản triển khai đang dùng** rồi mở địa chỉ Web App kiểm tra ngày cập nhật. Không sinh địa chỉ mới.

**Kiểm thử tự động trước khi lên mạng**
- Mỗi lần đẩy mã, GitHub Actions chạy kiểm thử máy chủ, phép tính, giao diện. Vercel chạy kiểm thử nhanh trong bước đóng gói: **có lỗi thì không triển khai**, bản đang dùng giữ nguyên.

## 4o. Hồ sơ số theo gói thầu, hợp đồng (tháng 12/2026)

Cần dán lại `gas/Code.gs` bản ngày 22/12/2026 (Triển khai → Quản lý triển khai → Sửa → Phiên bản mới, hoặc `npm run gas:deploy`).

**Tệp đính kèm lưu trên Google Drive, máy khác mở được**
- Khi đã kết nối máy chủ, bấm *Đính kèm tệp* ở biểu mẫu (hợp đồng, gói thầu, dự án, văn bản…): tệp lưu trên máy và được đẩy ngay lên thư mục **KHTC_So_HO_SO** trên Google Drive của tài khoản chạy Apps Script. Tệp hiện nhãn *Drive*; máy khác bấm vào tệp là tải về qua máy chủ.
- Thư mục chỉ chủ Apps Script truy cập được trên Drive; cán bộ mở tệp qua phần mềm bằng tài khoản của mình (tài khoản *chỉ xem* mở được, không đính kèm được). Máy chủ chỉ trả tệp nằm trong thư mục hồ sơ.
- Tệp đính kèm lúc mất mạng hoặc trước khi kết nối (nhãn *chưa lên Drive*) tự đẩy lên sau lần đồng bộ kế tiếp, chỉ từ máy đã đính kèm. Đẩy ngay: Thiết lập → Danh mục, mẫu văn bản → *Danh mục hồ sơ theo bước* → *Đẩy lên ngay*.
- Gỡ tệp khỏi bản ghi không xóa tệp trên Drive (giữ làm vết hồ sơ). Tối đa 15 MB mỗi tệp; tệp lớn hơn dùng *Thêm liên kết*.

**Danh mục hồ sơ theo bước, báo hồ sơ còn thiếu**
- Mỗi tệp chọn **loại hồ sơ** ở ô bên cạnh tên tệp (phần mềm tự đoán theo tên tệp, sửa được). Dưới ô đính kèm có bảng kiểm ✓/✗ theo từng bước.
- Các bước: hợp đồng — *khi ký hợp đồng*, *trước khi thanh toán* (đã ghi lần thanh toán), *trước khi thanh lý* (có ngày thanh lý hoặc tình trạng Đã thanh lý); gói thầu — *khi phê duyệt KHLCNT*, *khi phê duyệt kết quả LCNT*.
- Bản ghi đã tới bước mà thiếu hồ sơ: khi lưu, phần mềm cảnh báo (vẫn lưu được). Danh sách mọi bản ghi còn thiếu hồ sơ ở thẻ *Danh mục hồ sơ theo bước*; bấm tên để mở.
- Sửa danh mục ở thẻ đó, mỗi dòng `bản ghi | bước | tên hồ sơ`, ví dụ `hopdong | thanhtoan | Hóa đơn`. **Danh mục ban đầu chỉ để tham khảo**, cần sửa theo quy định, hướng dẫn hồ sơ thanh toán đang áp dụng. Đổi tên một mục thì các tệp đã gán loại cũ phải chọn lại loại.

## 4p. Việc cần quyết tuần này, độ đúng của dự báo, mức sử dụng các trang (cuối tháng 12/2026)

Cần dán lại `gas/Code.gs` bản ngày 25/12/2026 (Triển khai → Quản lý triển khai → Sửa → Phiên bản mới, hoặc `npm run gas:deploy`). Bản này đã gồm mọi thay đổi của bản 22/12. Chưa dán thì chỉ thiếu cột *Mọi máy* ở thẻ Mức sử dụng các trang.

**Việc cần quyết tuần này** (menu Điều hành, hoặc nút ở trang Tóm tắt cho lãnh đạo)
- Hiện tối đa **5 việc**, mỗi việc có số tiền, người chịu trách nhiệm, hạn và phương án. Dữ liệu chưa có thì ghi *Chưa giao*, *Chưa có hạn*. Các việc khác ở mục *Còn … việc xếp sau*.
- Nguồn: nội dung dự toán nguy cơ cao (gộp theo đơn vị); hợp đồng quá hạn hoặc bảo đảm, bảo lãnh hết hiệu lực; khối lượng đã nghiệm thu chưa thanh toán; gói thầu quá hạn lựa chọn nhà thầu; vốn đầu tư giải ngân thấp; nhiệm vụ, dự án đang xin ý kiến lãnh đạo.
- Không đưa vào: nội dung đã đề xuất chuyển nguồn, hủy, thu hồi; nội dung đã có quyết định thu hồi; khoản để dành (cải cách tiền lương, tiền thưởng).
- Thứ tự: việc xin ý kiến trước (tối đa 2), còn lại theo số tiền từ lớn đến nhỏ. Người chịu trách nhiệm của việc dự toán là cán bộ theo dõi phần có thể còn lại lớn nhất của đơn vị đó.
- **Ghi kết luận**: chọn phương án gợi ý hoặc tự nhập, chọn người và hạn; tích *Tạo nhiệm vụ* nếu cần giao việc. Việc chuyển xuống bảng *Đã kết luận*. Quá hạn mà vấn đề vẫn còn thì việc hiện lại kèm kết luận cũ; riêng việc xin ý kiến chỉ hiện lại khi nội dung xin ý kiến thay đổi.
- Phương án là gợi ý soạn sẵn theo loại việc, không phải ý kiến pháp lý; kiểm tra điều kiện áp dụng trước khi quyết.
- Khi dùng tài khoản đăng nhập, chỉ tài khoản *quản lý* ghi được kết luận; tài khoản khác xem được.

**Dự báo đúng đến đâu** (Tài chính, giải ngân → thẻ Dự báo, cuối trang, khi không lọc theo đơn vị, cán bộ)
- Mỗi khi có số liệu giải ngân của ngày mới, phần mềm tự lưu dự báo đến 31/12 và 31/01 (khi dùng tài khoản đăng nhập: chỉ máy của tài khoản *quản lý*). Cách tính dự báo ở mục 4d không thay đổi.
- Chấm: chưa hết năm thì lấy mức mà dự báo cũ ngụ ý tại ngày số liệu mới nhất (tăng đều từ ngày lập đến 31/12) so với thực tế; hết năm và đã có số liệu đến 31/12 thì so thẳng với số 31/12. Lệch tính bằng **điểm %** trên kinh phí được sử dụng; dấu + là dự báo cao hơn thực tế. Chỉ chấm dự báo lập trước mốc so ít nhất 14 ngày.
- Kỳ ghi *dựng lại* được tính từ lịch sử giải ngân cũ, dùng kinh phí được sử dụng hiện tại, chỉ để tham khảo.
- Nếu hợp đồng có gắn dòng dự toán và kế hoạch thanh toán, thẻ hiện thêm số dự kiến trả đến 31/12 theo hợp đồng để đối chiếu với dự báo theo tốc độ.

**Mức sử dụng các trang** (Thiết lập → Đơn vị, cảnh báo)
- Đếm số lần mở từng trang trong 5 tuần gần nhất. Máy chủ chỉ cộng dồn số đếm, **không ghi tài khoản hay máy nào mở**; giữ 10 tuần. Tắt đếm trên máy bằng ô ở cuối thẻ.
- Bỏ chọn *Hiện trên menu* để ẩn trang ít dùng khỏi menu của máy đó. Dữ liệu giữ nguyên, trang vẫn mở được qua tìm kiếm, liên kết; chọn lại để hiện. Không ẩn được Bảng điều hành và Thiết lập.

## 5. Sao lưu, khôi phục

- Dữ liệu nằm trong IndexedDB của **trình duyệt trên máy đang dùng**. Xóa dữ liệu duyệt web, dùng cửa sổ ẩn danh, đổi trình duyệt hoặc đổi máy sẽ không thấy dữ liệu.
- **Sao lưu**: nút mũi tên ở thanh trên, hoặc Thiết lập → Sao lưu. Tệp JSON chứa toàn bộ dữ liệu, cấu hình và (tùy chọn) tệp đính kèm. Nên sao lưu hằng tuần; phần mềm nhắc khi quá 7 ngày.
- **Khôi phục**: Thiết lập → "gộp" (giữ bản sửa sau cùng của từng bản ghi) hoặc "thay toàn bộ". Tệp sai định dạng bị từ chối.
- Trước mỗi thao tác lớn (khôi phục, nhập lại biểu dự toán, tải đồng bộ, xóa toàn bộ, ghi số quyết toán…) phần mềm tự chụp một bản; giữ **6 bản** gần nhất tại Thiết lập.
- **Sao lưu Google Drive** (khi đã nối máy chủ, mục 4h): tự động hằng ngày, chọn ngày cần xem lại để khôi phục; bản sao lưu trên Drive không phụ thuộc máy đang dùng.
- **Khôi phục từng phần**: mỗi bản chụp và mỗi bản sao lưu Drive có nút *Xem khác biệt, khôi phục từng phần*: so với dữ liệu hiện tại theo nhóm (dự toán từng năm, gói thầu, hợp đồng, quyết định…), hiện số bản ghi sẽ thêm lại, xóa, đổi về, tổng được sử dụng và đã giải ngân trước/sau; chỉ khôi phục nhóm được tích (ví dụ đưa dự toán năm 2026 về trước lần nhập biểu, giữ nguyên hợp đồng). Thao tác ghi vào nhật ký và đồng bộ lên máy chủ như bình thường.
- Mỗi danh sách đều có **Xuất Excel / Nhập Excel** (có tệp mẫu, báo dòng lỗi và dòng trùng trước khi ghi).

## 6. Kết nối với hai phần mềm sẵn có

Hai phần mềm cũ vẫn là nơi cập nhật chính; phần mềm này kéo dữ liệu về để phân công, gắn với chức năng, vốn, ngân sách và lên bảng điều hành chung.

### 6.1. Điều hành nhiệm vụ (theodoinhiemvu.vercel.app)
- Dán **link CSV** của Google Sheet nhiệm vụ (đúng link đang dùng ở mục Đồng bộ Google Sheet của phần mềm đó).
- Mỗi dòng Sheet thành một nhiệm vụ; các dòng cùng số ký hiệu và ngày ban hành gộp thành một văn bản giao việc.
- Sheet quản lý: nội dung, căn cứ, ngày giao, hạn, người tham mưu, lý do chậm, tình trạng hoàn thành. Giữ tại đây: nhóm chức năng, tiến độ %, kết quả, xin ý kiến, liên kết dự án, tệp đính kèm.
- Tên người tham mưu không khớp cán bộ nào thì nhiệm vụ để "Chưa phân công", tên gốc được ghi lại, phân công tại đây được giữ.
- **Ghi ngược về Sheet (tùy chọn)**: nhập địa chỉ Web App và `MA_BI_MAT`. Chỉ ghi ngày hoàn thành, số văn bản hoàn thành, lý do chậm, người tham mưu vào ô còn trống hoặc chưa đổi; ô đã bị sửa trên Sheet thì báo xung đột, không ghi đè.

### 6.2. Dự án đầu tư tỉnh Sơn La (du-an-dau-tu-son-la.vercel.app)
- Nhập **địa chỉ Web App** và **mã truy cập** (nên tạo riêng mã vai trò "xem" bằng `taoMaTruyCap`). Chỉ đọc, không ghi gì vào dữ liệu dự án.
- Chọn ngành cần đưa về. Tổng mức đầu tư quy đổi từ tỷ đồng sang đồng; tỷ lệ tiến độ tính đúng công thức trọng số mốc của phần mềm gốc.
- Nguồn quản lý: tên, ngành, nhà đầu tư, địa điểm, tổng mức đầu tư, ngày dự kiến hoàn thành, mốc, vướng mắc. Giữ tại đây: cán bộ theo dõi (khi nguồn chưa ghi), ngày từng mốc, kế hoạch vốn, gói thầu, kiến nghị, hồ sơ.
- Không có mạng tới backend: dùng "Nạp từ tệp JSON sao lưu".

Bản ghi kéo về có nhãn nguồn và nút mở lại đúng phần mềm gốc. Có thể bật "Tự đồng bộ khi mở phần mềm".

## 7. Giới hạn cần biết

- **Bản ghi trùng tên** (cán bộ, đơn vị, đầu mục chức năng) do mỗi máy tự nạp danh mục ban đầu rồi "Tải về và gộp": phần mềm tự gộp khi mở và sau mỗi lần tải về – gộp, giữ bản sửa gần nhất, chuyển mọi liên kết sang bản giữ lại.

- **Không nối máy chủ thì mỗi máy là một bộ dữ liệu riêng**, không đăng nhập, không phân quyền. Nối máy chủ (mục 4h) để dùng chung, đăng nhập, phân quyền.
- Đồng bộ, sao lưu Drive không gồm tệp đính kèm lưu trong trình duyệt (dùng liên kết Drive cho hồ sơ cần dùng chung) và không gồm nhật ký cập nhật của từng máy.
- Tệp đính kèm lưu trong trình duyệt, tối đa 15 MB mỗi tệp. Hồ sơ lớn nên dùng liên kết (iOffice, Drive).
- Xuất PDF bằng lệnh In của trình duyệt → "Lưu dưới dạng PDF".
- Trợ lý điều hành chạy theo luật cố định trên dữ liệu đã nhập, không dùng AI. Hộp chat Trợ lý AI và Văn bản đến dùng AI Cloudflare: kết quả là gợi ý, cần đối chiếu.
- Nhiệm vụ, dự án đồng bộ từ 2 phần mềm chuyên dụng chỉ dùng để tóm tắt; cảnh báo chi tiết và xử lý ở phần mềm gốc.

## 8. Nâng cấp

- Bản mới chỉ cần thay tệp HTML ở **đúng vị trí cũ** (cùng đường dẫn, cùng trình duyệt) thì dữ liệu còn nguyên. Luôn sao lưu trước khi thay.
- Mã nguồn tách mô-đun trong `src/`; `node build.js` ghép thành một tệp. Khai báo trường tập trung ở `src/js/20-schema.js`: thêm một trường là form, bảng, Excel, kiểm tra dữ liệu và lịch sử tự có.
- Lớp lưu trữ (`src/js/10-store.js`) tách khỏi giao diện qua một adapter 8 hàm. Lên hệ thống nhiều người dùng chỉ cần viết adapter gọi máy chủ, không phải viết lại các phân hệ.
- Kiểm thử: `node --test tests/gas.test.js tests/trich-van-ban.test.js tests/tinh-toan.test.js` (phép tính tiền, tỷ lệ, kịch bản, đối chiếu, văn bản); `node tests/mock-server.js &` rồi `node tests/e2e.js <thư mục ảnh> <tệp Excel giải ngân> <tệp nhà đất> <các tệp kiểm kê>`.

## 9. Nội dung cần anh/chị xác nhận

1. **Tiết d điểm 4.2 QĐ 324** ghi "Theo thẩm quyền các nội dung về quản lý, sử dụng tài sản công theo phân cấp…" — thiếu động từ. Đang ghi nguyên văn, đánh dấu cần rà soát.
2. **Điểm 1.10** còn ghi "UBND cấp huyện"; **tiết d điểm 4.1** dẫn Thông tư 99/2018/TT-BTC — cần rà soát theo tổ chức chính quyền 2 cấp và hiệu lực văn bản.
3. **Chu kỳ thực hiện**: QĐ 324 chỉ nêu rõ kỳ ở 18 đầu mục. 49 đầu mục còn lại do phần mềm phân loại (thường xuyên / đột xuất), có nhãn "cần rà soát".
4. **Chức vụ**: Thông báo 279 chỉ ghi "Chuyên viên" cho 4 đồng chí; các đồng chí khác để trống. Đ/c Lê Tùng Lâm ghi "Phụ trách Phòng" theo thông tin anh cung cấp — cần chỉnh đúng chức danh.
5. **Biểu giải ngân 20/10/2026** có 4 chỗ số tổng khác tổng chi tiết (xem mục cảnh báo khi nhập), trong đó dòng "Kinh phí tự chủ" lệch 707,6 triệu và phần CTMTQG nông thôn mới lệch 100 triệu.
6. **Danh mục hình thức lựa chọn nhà thầu, loại hợp đồng, giai đoạn dự án** là danh mục mở, sửa ở Thiết lập; phần mềm không gắn điều khoản pháp luật vào các danh mục này.
7. **Đối chiếu**: tạm ứng hợp đồng còn dư (chưa thu hồi) đang mặc định tính vào số đã chi khi so với giải ngân — cần xác nhận cách tính.
8. **Căn cứ pháp lý mặc định** trong mẫu văn bản (Luật Đấu thầu 22/2023/QH15; Luật 57/2024/QH15; Luật 90/2025/QH15; Nghị định 214/2025/NĐ-CP) và **thẩm quyền**: tờ trình do Phòng trình Giám đốc Sở, quyết định phê duyệt KHLCNT do Giám đốc Sở ký — cần rà soát.
9. **Thu hồi**: dòng mới "đề nghị thu hồi", chưa có quyết định, vẫn tính là giải ngân chậm.
10. **Biểu giải ngân 18/11/2026 (bản 26/11)**: Chi cục Chăn nuôi, Thú y và Thủy sản — "Kinh phí mua trang phục kiểm dịch" đã giải ngân 49.675.000 đồng, vượt dự toán 36.000.000 đồng.
11. **Nguồn kinh phí chưa rõ căn cứ**: khoản 1,5 tỷ "khoanh định khu vực cấm" (QĐ 580); khoản 683,5 triệu (QĐ 2836) có trừ vào 25,6 tỷ chuyển đổi số chưa phân bổ; nguồn phân bổ 61,09 tỷ Loại 250/280.
12. **Căn cứ văn bản cuối năm** (chuyển nguồn, hủy dự toán) để trong ngoặc vuông — cần ghi đúng văn bản hiện hành và hướng dẫn khóa sổ của năm.
13. **Danh mục hồ sơ thanh toán** từng đợt (mục 4k) là danh mục tham khảo thường dùng; cần đối chiếu yêu cầu hồ sơ kiểm soát chi của Kho bạc nơi giao dịch (chi thường xuyên, vốn đầu tư công) và báo lại để chỉnh.
14. **Báo cáo kết quả LCNT** đang dùng cấu trúc tự đặt — cần mẫu báo cáo công tác đấu thầu chính thức để thay.
15. **Người phụ trách đầu mục 1.10a, 1.10b, 4.1.b3**: TB 444/TB-KHTC chưa phân công.
