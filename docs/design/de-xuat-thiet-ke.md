# Đề xuất thiết kế lại Revit Residence Lab

Tài liệu cho chủ dự án. Chưa phải thiết kế chi tiết: chỉ nêu vấn đề hiện tại và 3 hướng để bạn chọn. Sau khi chọn mới làm màu, chữ, nút, từng trạng thái.

Nội dung và tính năng giữ nguyên: lộ trình 28 tuần, từ điển, tra mã BEP, pháp lý, checklist phát hành, gia sư AI, đồng bộ, nhắc học, màn nhập mã. Vẫn là web tĩnh HTML/CSS/JS thuần, không build, không script ngoài, chỉ font Google.

## 1. Giao diện hiện tại đang vướng ở đâu

Người học mở app để làm một việc: **xem tuần đang học, đọc việc cần làm, tích việc đã xong**. Thỉnh thoảng thêm ba việc phụ: chạm một thuật ngữ để xem nghĩa, tra một mã BEP, hỏi gia sư AI. Họ thường vừa đọc app vừa làm trong Revit, nên app phải đọc nhanh và mở lại là thấy ngay chỗ đang dở.

Các điểm yếu (dẫn chứng từ code):

1. **Phần bài học nằm quá thấp.** `index.html` đặt cả "tờ bản vẽ" lên đầu: tên app cỡ chữ đến 52px, đoạn giới thiệu, khung tên tiến độ, thanh tổng, rồi 7 thẻ giai đoạn cao tối thiểu 118px (`style.css`, `.stg`). Trên điện thoại (dưới 520px) 7 thẻ xếp 2 cột, tức 4 hàng. Người học phải cuộn qua gần hết màn hình đầu mới thấy việc cần làm, và phải làm vậy mỗi lần mở app.
2. **Thanh thẻ trên điện thoại giấu mất mục.** Có 6 thẻ chữ, cộng chấm trạng thái mạng, nút giao diện, nút cài app, tất cả trong một hàng cuộn ngang và ẩn thanh cuộn (`.tabs .wrap`, `scrollbar-width:none`). Trên màn 360px, "Pháp lý hồ sơ", "Phát hành", "Cài đặt" nằm ngoài tầm nhìn và không có dấu hiệu nào báo là còn nữa. Thanh này lại ở đỉnh màn hình, xa ngón cái.
3. **Danh sách 28 tuần chiếm chỗ bài học.** Trên điện thoại (`@media max-width:860px`), danh sách tuần nằm trong khung cao 320px đặt phía trên bài học. Muốn đổi tuần phải cuộn danh sách nhỏ trong trang đang cuộn, rất dễ cuộn nhầm.
4. **Trang tuần là một cột rất dài** (`paintWeek` trong `app.js`): việc cần làm, bài tập NP01, đầu ra, ghi chú, gia sư AI, rồi mới tới nút "Tuần trước/Tuần sau". Muốn hỏi gia sư phải cuộn xuống cuối. Làm xong một việc không có gì dẫn tới việc kế tiếp.
5. **Tiến độ hiện ra ở 4 chỗ cùng lúc** (khung tên, thanh Tổng, 7 thẻ giai đoạn, thanh trong danh sách tuần) nhưng chỉ cần một con số "bạn đang ở đâu, còn bao nhiêu". Chiếm nhiều chỗ mà thông tin lặp lại.
6. **Màu đỏ làm quá nhiều việc.** Cùng một màu `--red` cho điểm nhấn, thẻ đang chọn, thuật ngữ gạch chân, liên kết, nút nguy hiểm ("Xóa tiến độ") và cả tiến độ. Người học không phân biệt được "đang chọn" với "cảnh báo".
7. **Màn nhập mã và Cài đặt nói tiếng kỹ thuật.** Màn nhập mã hỏi "Địa chỉ máy chủ (Worker)" cho người học; Cài đặt là 4 thẻ dài toàn chữ giải thích. Nút "Giao diện: Tự động" đổi vòng tròn sáng, tối, tự động bằng một nút nên khó đoán.
8. **Hình thức "tờ bản vẽ" có nét riêng nhưng tốn chỗ.** Lưới mờ, khung tên, bóng cứng 4–6px là ý hay, nhưng đang là phần trang trí chiếm nhiều diện tích hơn phần học.

## 2. Ba hướng thiết kế

Ba hướng khác nhau ở cách người học đi qua app, không chỉ khác màu.

### Hướng A: "Hôm nay" (mở app là thấy việc kế tiếp)

Ý tưởng: màn chính chỉ trả lời "hôm nay tôi làm gì tiếp". Có một thẻ lớn "Tiếp tục: Tuần 5, việc 3/6" và các việc của tuần. Mọi thứ khác nằm ở thanh dưới cùng (điện thoại) hoặc cột trái (máy tính).

Điện thoại (thanh dưới cùng, ngón cái với tới):

```
+---------------------------+
| Revit Residence Lab   62% |
| ------------------------- |
| TUẦN 5 · Giai đoạn 2      |
| Dựng tường và sàn NP01    |
| [=====-----] 3 / 6 việc   |
|                           |
| [ ] Tạo type tường WA-200 |
| [x] Đặt level tầng 1-4    |
| [ ] Join tường với sàn    |
|   ...                     |
| [ Bài tập NP01 v ]        |
| [ Đầu ra để qua tuần v ]  |
| [ Ghi chú của bạn v ]     |
|                      (AI) |
+---------------------------+
| Hôm nay|Lộ trình|Tra|Thêm |
+---------------------------+
```

Máy tính (cột trái cố định, bài học ở giữa):

```
+--------+-------------------------------------+
| Logo   | Tuần 5: Dựng tường và sàn NP01      |
|        | Giai đoạn 2 · 3/6 việc              |
| Hôm nay| [ ] Tạo type tường WA-200           |
| Lộ trình| [x] Đặt level tầng 1-4             |
| Tra cứu| [ ] Join tường với sàn              |
| Gia sư | Bài tập NP01 | Đầu ra | Ghi chú     |
| Phát hành|                                   |
| Cài đặt| < Tuần 4              Tuần 6 >      |
| 62% P01|                                     |
+--------+-------------------------------------+
```

- "Lộ trình": 28 tuần gom theo 6 giai đoạn, mỗi giai đoạn gập mở được.
- "Tra cứu": một ô tìm gộp Từ điển, Mã BEP, Pháp lý (đổi nhóm bằng chip), thay cho 3 thẻ riêng.
- "Thêm": Phát hành, Cài đặt, đồng bộ, nhắc học.
- Gia sư AI: nút nổi, mở khung hỏi phía trên bài học, không cần cuộn xuống cuối.

**Được:** mở lên là thấy việc, ít chạm nhất cho thao tác hay làm nhất. Quen thuộc với ai đã dùng app học ngoại ngữ hay app thể dục. Điện thoại dùng một tay được. Phần "tờ bản vẽ" thu về một con số tiến độ và một nhãn P01/C01 nhỏ.
**Mất:** không còn bức tranh toàn bộ 28 tuần ngay màn đầu (phải bấm "Lộ trình"). Phải viết lại cách điều hướng trong `index.html` và `route()`, công việc vừa phải.

### Hướng B: "Bàn làm việc" (đặt cạnh Revit, tra cứu luôn trước mắt)

Ý tưởng: coi app là tờ ghi chú đặt cạnh cửa sổ Revit. Trên máy tính, màn hình chia hai: bài học bên trái (hẹp, như một cột hướng dẫn), bên phải là ngăn công cụ có tab Gia sư, Thuật ngữ, Mã BEP, Ghi chú. Chạm thuật ngữ thì ngăn phải mở đúng mục, không có cửa sổ nổi che chữ.

Máy tính (dùng được khi cửa sổ chỉ rộng nửa màn hình):

```
+------------------------+-----------------------+
| T5 Dựng tường & sàn  v | [Gia sư|Từ điển|BEP|GC]|
| 3/6 ======----         |                       |
| [ ] Tạo type WA-200    | Hỏi: vì sao tường     |
| [x] Đặt level          | không join với sàn?   |
| [ ] Join tường - sàn   |                       |
| Bài tập NP01 ...       | Gia sư: Kiểm tra...   |
| Đầu ra ...             |                       |
| < T4            T6 >   | [ Gõ câu hỏi...   ->] |
+------------------------+-----------------------+
 Lộ trình | Phát hành | Pháp lý | Cài đặt   (hàng nhỏ ở trên cùng)
```

Điện thoại (ngăn công cụ thành tờ kéo lên từ đáy):

```
+---------------------------+
| T5 Dựng tường & sàn   v   |
| 3/6 ======----            |
| [ ] Tạo type WA-200       |
| [x] Đặt level tầng 1-4    |
| [ ] Join tường với sàn    |
| Bài tập NP01 ...          |
|---------------------------|
| ^ Gia sư  Từ điển  BEP  GC|  <- kéo lên mở
+---------------------------+
```

**Được:** hợp nhất với cách làm thật (vừa vẽ vừa tra), không phải chuyển trang để hỏi hay tra. Tiết kiệm nhiều thao tác nhất cho người đã ở giữa chừng. Bài học và gia sư nhìn thấy cùng lúc.
**Mất:** phức tạp nhất để làm cho đúng trên điện thoại (tờ kéo lên, cuộn lồng nhau, bàn phím ảo che khung hỏi). Đẩy Lộ trình, Pháp lý, Phát hành xuống thanh phụ nên kém nổi bật, dễ quên Phát hành. Chưa chắc người học dùng nửa màn hình cạnh Revit; nếu họ học trên điện thoại riêng thì phần lợi giảm.

### Hướng C: "Bản đồ lộ trình" (nhìn thấy cả 28 tuần như một bản vẽ)

Ý tưởng: giữ tinh thần tờ bản vẽ nhưng dùng đúng chỗ: màn chính là một bản đồ 6 giai đoạn, mỗi giai đoạn là một hàng ô tuần (đã xong, đang học, chưa tới). Bấm ô tuần để vào bài. Thông tin pháp lý, phát hành cũng là "ô" trên cùng bản đồ.

Điện thoại:

```
+---------------------------+
| Revit Residence Lab       |
| 62% · 58/93 việc · P01    |
| GĐ1 Thiết lập   [x][x][x] |
| GĐ2 Mô hình     [x][x][o][ ][ ]|
|                 T3 T4 T5  T6 T7|
| GĐ3 Hồ sơ KT    [ ][ ][ ][ ]   |
| GĐ4 ...                   |
|---------------------------|
| Đang học: T5 - 3/6 việc   |
| [ Vào bài ]               |
+---------------------------+
| Lộ trình| Tra cứu| Thêm   |
+---------------------------+
```

Máy tính: bản đồ ở trên (6 hàng), bấm một tuần thì bài học mở bên dưới hoặc trong ngăn bên phải.

**Được:** cho cảm giác tiến bộ rõ nhất, có động lực khi nhìn 28 ô sáng dần. Gần nhất với giao diện hiện tại nên ít rủi ro, giữ được nét riêng (bản vẽ, P01 sang C01). Dễ xem lại tuần đã học.
**Mất:** vẫn thêm một bước (bản đồ rồi mới vào bài) cho việc làm nhiều nhất. Bản đồ 28 ô trên màn 360px khá chật, ô phải đủ 44px để chạm trúng. Dễ quay lại thói cũ là nhồi quá nhiều thứ lên màn đầu.

## 3. So sánh nhanh

| Tiêu chí | A. Hôm nay | B. Bàn làm việc | C. Bản đồ |
|---|---|---|---|
| Từ mở app tới tích việc đầu tiên | 1 bước | 1 bước | 2 bước |
| Hỏi AI, tra từ khi đang đọc bài | 1 chạm | Không rời trang | 2-3 chạm |
| Khả năng dùng một tay trên điện thoại | Tốt | Trung bình | Tốt |
| Thấy toàn bộ lộ trình | Phải bấm | Phải bấm | Ngay màn đầu |
| Khó khi làm | Vừa | Cao | Thấp |
| Giữ nét "tờ bản vẽ" | Ít | Ít | Nhiều |

## 4. Hướng tôi khuyên: A, mượn một ý của B

Chọn **A "Hôm nay"** vì việc người học làm nhiều nhất mỗi buổi là xem tuần đang học và tích việc, và A làm đúng việc đó trong một bước, ngay màn đầu, trên cả điện thoại lẫn máy tính. Thanh dưới cùng giải quyết lỗi mục bị giấu (điểm 2), cuộn tuần bị lồng (điểm 3) và đầu trang quá cao (điểm 1, 5). Gom Từ điển, BEP, Pháp lý vào một ô "Tra cứu" cũng bớt từ 6 mục xuống 5 mục chính.

Mượn từ B chỉ ở **máy tính**: khi màn rộng hơn khoảng 1100px, cho gia sư AI và thuật ngữ mở ở cột phải thay vì khung nổi. Điện thoại giữ nút nổi đơn giản, không làm tờ kéo lên (phần khó nhất của B).

Không chọn C làm hướng chính vì nó giữ nguyên bước thừa trước khi vào bài. Có thể dùng ý bản đồ 28 ô như màn "Lộ trình" bên trong A, nên ý tưởng C không mất.

## 5. Những việc chưa kiểm chứng

- Chưa chạy app, chưa chụp màn hình thật. Mọi nhận xét về chiều cao 4 hàng thẻ, thanh thẻ bị cắt ở 360px đến từ đọc `style.css` và `index.html`, cần mở thử trên điện thoại thật để chắc.
- Chưa có số liệu người học thật dùng tính năng nào nhiều nhất. "Tích việc, đọc việc, hỏi AI, tra" là suy luận từ cấu trúc app; nên hỏi người học hoặc quan sát vài buổi trước khi chốt.
- Chưa biết người học đặt app cạnh Revit trên cùng máy hay học trên điện thoại riêng. Điều này quyết định hướng B có đáng làm không.
- Chưa thử iOS: thanh dưới cùng với vùng an toàn và thanh địa chỉ Safari, PWA cài lên màn hình chính, cần thử riêng.
- Gia sư AI, đồng bộ, thông báo nhắc học phụ thuộc Worker đã deploy; chưa kiểm tra chúng chạy đúng, chỉ đọc code.
- Độ tương phản màu (chuẩn WCAG AA) chưa đo, sẽ làm ở bước design system.
