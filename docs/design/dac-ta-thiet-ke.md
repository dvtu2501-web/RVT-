# Đặc tả thiết kế Revit Residence Lab (bản triển khai)

Chốt theo lựa chọn của chủ dự án: hướng A "Hôm nay", mượn cột phải gia sư/thuật ngữ của B trên máy tính, màn Lộ trình dạng bản đồ như C. Cách dùng thật: máy tính, app đặt cạnh cửa sổ Revit, thường rộng 800-960px. Điện thoại là phụ nhưng phải dùng tốt.

Đính chính so với đề xuất: lộ trình có **7 giai đoạn** (0-6, `STAGES` trong `data.js`), không phải 6; 28 tuần (0-27), 93 việc, 14 mục phát hành, 65 thuật ngữ, 9 nhóm thuật ngữ, 6 dòng bảng pháp lý, 4 ý nhanh, 11 nguồn N1-N11.

## 1. Mục tiêu và những gì không đổi

**Mục tiêu:** mở app là thấy việc kế tiếp và tích được ngay; gia sư và thuật ngữ nằm cạnh bài, không che bài; mọi màn đọc được ở khung 360px và khung nửa màn hình 800-960px; màu đỏ không còn vừa là nhãn hiệu vừa là "đang chọn" vừa là "nguy hiểm".

**Không đổi:**
- Nội dung `data.js`, `gloss.js` (chữ, thứ tự, số lượng). Không sửa từ điển hay lộ trình.
- Tính năng: tích việc, ghi chú theo tuần, hỏi gia sư (bằng khóa API của người dùng) và bộ câu hỏi kiểm tra, tra mã BEP (nạp file .json trên máy), pháp lý, checklist 14 mục P01 sang C01, nhắc học, xuất/nhập tiến độ .json. Không có máy chủ, không có đồng bộ, không có màn nhập mã.
- Dữ liệu lưu: `localStorage` khóa `rrl-state`, `rrl-settings`, `rrl-bep`, `rrl-usage` (bộ đếm gia sư, không nằm trong file tiến độ); cấu trúc `S` (`done`, `rel`, `notes`, `days`, `quiz`, `cur`, `t`). Người đã học không mất tiến độ.
- `S.quiz` (từ `rrl-v16`, không bắt buộc: bộ nhớ và file xuất của bản cũ không có thì coi như rỗng): câu trắc nghiệm đã làm, để ôn tập. Khóa `q:<tuần>-<mã>` trong `S.t` (mã = băm FNV-1a của câu hỏi và lựa chọn, chữ thường và số, tối đa 8 ký tự; tuần phải có trong lộ trình). Mỗi mục `{q, o, a, why, c, ok, b, due, h, at}`: câu hỏi (tối đa 500 ký tự), 2-6 lựa chọn (mỗi cái tối đa 300), chỉ số đáp án đúng, giải thích (tối đa 800), lựa chọn lần gần nhất (-1 nếu chưa có), lần gần nhất đúng hay sai, hộp Leitner 1-5, ngày đến hạn `YYYY-MM-DD`, lịch sử tối đa 20 lần `[ngày, 1|0]`, lúc lưu lần đầu (ms). Tối đa 300 câu, quá thì bỏ câu có `at` nhỏ nhất. Nằm trong `S` để đi theo file sao lưu và gộp theo dấu thời gian như các mục khác; khi nạp file, mỗi mục được dọn lại (`cleanQ`: chỉ giữ đúng trường, đúng kiểu, cắt độ dài, sai dạng thì bỏ cả mục), vẫn kiểm tra hết rồi mới ghi. Cỡ tối đa khoảng 1,5 MB, file tiến độ vẫn dưới trần 5 MB.
- Ràng buộc kỹ thuật: HTML/CSS/JS thuần, không bước build, không thư viện ngoài. CSP là thẻ meta trong `index.html` (GitHub Pages không đọc `_headers`): `script-src 'self'` (cấm script nội tuyến và `eval`), `style-src 'self' https://fonts.googleapis.com`, `font-src https://fonts.gstatic.com`, `img-src 'self'`, `connect-src 'self' https://api.anthropic.com`. Biểu tượng dùng SVG nội tuyến trong `index.html` (sprite `<symbol>` + `<use href="#i-...">`) hoặc tệp `.svg` cùng nguồn; không icon font, không ảnh từ CDN.
- Offline: mở lại được khi mất mạng, tiến độ ghi trên máy. Mọi tệp mới phải có trong `SHELL` của `sw.js` và phải tăng `VER` (xem mục 6).
- Phông giữ IBM Plex Sans + Plex Sans Condensed (đã tải từ Google Fonts, đã được cache). Không thêm họ phông khác.
- Đường dẫn cũ vẫn mở được (mục 2).

## 2. Sơ đồ màn hình và điều hướng

Năm mục chính (theo thứ tự): **Hôm nay**, **Lộ trình**, **Tra cứu**, **Phát hành**, **Cài đặt**. Gia sư AI và Thuật ngữ không phải mục, mà là **ngăn phụ** (panel) mở cạnh/đè lên bất kỳ mục nào.

Đường dẫn (hash). Mặc định (không hash) là `#hom-nay`:

| Hash mới | Màn | Hash cũ chuyển về |
|---|---|---|
| `#hom-nay` | Hôm nay (tuần đang học `S.cur`) | `#lo-trinh` cũ và mọi hash lạ |
| `#lo-trinh` | Bản đồ 28 tuần | (tên giữ nhưng đổi nghĩa) |
| `#tra-cuu/tu-dien`, `/ma-bep`, `/phap-ly` | Tra cứu | `#tu-dien`, `#tra-ma`, `#phap-ly`, `#src-N*` (cuộn tới nguồn) |
| `#phat-hanh`, `#cai-dat` | như tên | giữ nguyên |
| `#tra-cuu/bai-hoc` | Tra cứu, tab Bài học (tìm khắp nơi, tab mặc định) | |
| `#on-tap` | Ôn tập (không có trên thanh điều hướng; nav sáng mục Hôm nay) | |
| `#hom-nay/N` | Chọn tuần N rồi viết lại thành `#hom-nay` (liên kết từ kết quả tìm); N ngoài lộ trình thì bỏ qua | |

Chú ý `#lo-trinh` đổi nghĩa: thông báo nhắc học trong `sw.js` đang mở `./#lo-trinh` (cũ = bài học), phải đổi thành `./#hom-nay`. Người đã đặt bookmark `#lo-trinh` sẽ thấy bản đồ, chấp nhận được.

### Ngưỡng rộng (viewport, dùng `@media (min-width)`)

| Khung | Bố cục | Gia sư / thuật ngữ |
|---|---|---|
| < 640px | Thanh dưới 5 mục, 1 cột | Nút nổi "Hỏi gia sư"; thuật ngữ và gia sư mở thành tờ kéo từ đáy |
| 640 - 1099px (nửa màn hình nằm ở đây) | Thanh dọc trái 72px (biểu tượng + chữ 12px), nội dung tối đa 720px | Ngăn phải 360px **đè lên** nội dung, mở khi cần, không làm hẹp bài |
| 1100 - 1359px | Như trên, thêm cột phải **gắn cố định** 360px | Cột phải luôn hiện, 2 tab: Gia sư, Thuật ngữ |
| >= 1360px | Thanh trái mở rộng 208px (biểu tượng + chữ 14px), cột phải 360px | như trên |

Lý do chọn 1100: cột phải 360 + thanh 72 còn 668px cho bài, đủ cho dòng 60-75 ký tự. Dưới 1100 mà ghim cột phải thì bài còn dưới 500px, ép người học (đang đặt app nửa màn hình) đọc trong cột hẹp; cho đè thì bài vẫn rộng và chỉ che khi họ chủ động mở. Ngăn đè là không chặn (không phủ màn mờ): vẫn tích việc được phía sau, `Esc` hoặc nút Đóng để tắt, bấm ra ngoài không tắt (tránh mất câu hỏi đang gõ).

### Phác khung ~900px (cửa sổ nửa màn hình)

```
+----+-----------------------------------------------+
|logo| Hôm nay            Đã lưu trên máy  62%  [Hỏi gia sư]|
|    |-----------------------------------------------|
|Hôm |  GIAI ĐOẠN 2 · MÔ HÌNH KIẾN TRÚC        (max 720)|
|nay |  Tuần 5: Sàn và mái           [‹ T4]  [T6 ›]  |
|Lộ  |  [=======-------]  3 / 6 việc                 |
|trình|                                               |
|Tra |  [x] Floor nhiều lớp, đặt tên FA_M40...       |
|cứu |  [ ] Hạ cốt khu WC, logia, sân thượng  <Việc tiếp>|
|Phát|  [ ] Shape Editing tạo dốc thoát nước         |
|hành|  v Bài tập NP01                               |
|Cài |  v Đầu ra để qua tuần                         |
|đặt |  v Ghi chú của bạn                            |
+----+-----------------------------------------------+
 Bấm "Hỏi gia sư" hoặc một thuật ngữ: ngăn 360px trượt vào từ phải, đè lên vùng trống bên phải của bài.
```

### Phác khung ~1300px

```
+----+--------------------------------------+-------------------+
|logo| Hôm nay        Đã lưu trên máy   62% | [Gia sư|Thuật ngữ]|
|Hôm | Tuần 5: Sàn và mái       [‹ T4][T6 ›]|                   |
|nay | [=====-----] 3 / 6 việc              | Family            |
|Lộ  | [x] Floor nhiều lớp ...              | Họ đối tượng      |
|trình| [ ] Hạ cốt khu WC ...    <Việc tiếp> | Một mẫu có thể đổi|
|Tra | [ ] Shape Editing ...                | kích thước ...    |
|cứu | v Bài tập NP01                       | [Xem trong từ điển]|
|Phát| v Đầu ra để qua tuần                 |-------------------|
|hành| v Ghi chú của bạn                    | Hỏi gia sư về     |
|Cài | (nội dung tối đa 720, canh trái)     | tuần này...  [Gửi]|
|đặt |                                      |                   |
+----+--------------------------------------+-------------------+
  72            fluid (min 480)                    360 cố định
```

Chạm một thuật ngữ gạch chấm trong bài: cột phải chuyển sang tab Thuật ngữ, hiện mục đó (thay cho khung nổi `#pop` hiện tại), tiêu điểm bàn phím chuyển vào tiêu đề panel; `Esc` hoặc nút "Đóng" trả tiêu điểm về đúng thuật ngữ vừa bấm. Cột phải có 2 vùng trong tab Gia sư: câu trả lời (cuộn) và ô hỏi (dính đáy).

### Phác khung 360px

```
+---------------------------+
| Hôm nay    Đã lưu · 62%   |  topbar 48px, dính đỉnh
|---------------------------|
| GIAI ĐOẠN 2 · MÔ HÌNH     |
| Tuần 5: Sàn và mái        |
| [=======----]  3 / 6 việc |
| [ ] Floor nhiều lớp...    |  mỗi việc cao >= 44px
| [ ] Hạ cốt khu WC ...     |
|  ...                      |
| v Bài tập NP01            |
| [‹ Tuần 4]     [Tuần 6 ›] |
|                [ Hỏi gia sư ] <- nút nổi, cách đáy nav 16px
|---------------------------|
|Hôm nay|Lộ trình|Tra cứu|Phát hành|Cài đặt|  64px + vùng an toàn
+---------------------------+
```

- Gia sư: nút nổi mở **tờ đầy màn** (cao `100dvh` trừ 48px đỉnh), ô hỏi dính đáy. Bàn phím ảo: thêm `interactive-widget=resizes-content` vào thẻ viewport, và với iOS gán chiều cao tờ = `visualViewport.height` khi `resize`. Nút Back của hệ thống đóng tờ (đẩy một mục vào `history` khi mở, đóng khi `popstate`).
- Thuật ngữ: tờ thấp (tối đa 60dvh) bám đáy, bài vẫn thấy phía trên; bấm vùng ngoài hoặc "Đóng" tắt. Có nút "Xem trong từ điển" giống `#popMore` hiện nay.
- Thanh dưới: 5 mục, mỗi mục >= 72px ngang ở 360px, biểu tượng 24px + chữ 12px, mục đang chọn có thanh 3px trên đầu + chữ đậm (không chỉ đổi màu). `padding-bottom: env(safe-area-inset-bottom)`. Kiểm tra `<meta viewport>` có `viewport-fit=cover`.

## 3. Design tokens

Màu: đưa vào `tokens.css`. Đổi tên cho đúng vai trò; bảng ánh xạ từ biến cũ ở cuối mục.

```css
:root{
 --bg:#eff1ee; --surface:#ffffff; --surface-2:#f2f4f1;   /* nền giấy can hơi lạnh, tờ giấy trắng */
 --text:#16191d; --text-2:#565c63;
 --border:#d3d7d2; --border-strong:#858b91;      /* viền ô nhập, checkbox */
 --ink:#2b3138;                                   /* nét khung tên, khung bảng việc, bảng thống kê */
 --grid:rgba(31,78,140,.055); --grid-major:rgba(31,78,140,.1);  /* giấy kẻ ô: ô nhỏ 8px, ô lớn 40px */
 --brand:#c8321f;                                 /* CHỈ logo, tem P01/C01, vạch đầu trang */
 --accent:#1f4e8c; --on-accent:#ffffff; --accent-bg:#e8eef7;  /* chọn, nút chính, liên kết, tiến độ */
 --ok:#1f7a45; --ok-bg:#e6f4ec;                   /* việc đã xong, đủ checklist */
 --warn:#8a5a00; --warn-bg:#fdf1d6;               /* offline, chú ý pháp lý */
 --danger:#a8200d; --danger-bg:#fbe9e5;           /* lỗi, xóa */
 --focus:#1f4e8c; --shadow-1:0 1px 2px rgba(20,20,20,.08); --shadow-2:0 8px 24px rgba(20,20,20,.18);
 color-scheme:light}
:root[data-theme=dark]{ /* và @media (prefers-color-scheme:dark) :root:not([data-theme=light]) */
/* Tối là bản in xanh (blueprint): nền xanh mực, nét và chữ sáng */
 --bg:#0e1c2c; --surface:#13263a; --surface-2:#1a3049;
 --text:#e9eff6; --text-2:#a8b9cc; --border:#2a4361; --border-strong:#5f7a9b;
 --ink:#9fbbe0; --grid:rgba(159,187,224,.06); --grid-major:rgba(159,187,224,.12);
 --brand:#ff6b55; --accent:#8db4ee; --on-accent:#0b1a2e; --accent-bg:#1c3657;
 --ok:#4fc283; --ok-bg:#13352a; --warn:#f0b84a; --warn-bg:#33270c;
 --danger:#ff8a7a; --danger-bg:#3a1d18; --focus:#8db4ee;
 --shadow-1:0 1px 2px rgba(0,0,0,.4); --shadow-2:0 8px 24px rgba(0,0,0,.6); color-scheme:dark}
```

**Vai trò và lý do (tách đỏ):**
- **Đỏ `--brand` giữ làm nhận diện** nhưng thu về 3 chỗ: logo, tem "P01/C01" (con dấu bản vẽ), vạch 3px trên đỉnh thanh nav/topbar.- **Xanh bản vẽ `--accent`** (màu mực xanh của bản in) cho mọi thứ tương tác: mục đang chọn, nút chính, liên kết, tiến độ, thuật ngữ gạch chấm, viền focus. Hợp tinh thần tờ bản vẽ, khác hẳn đỏ nên người học không nhầm "đang chọn" với "báo lỗi".
- Xanh lá `--ok` chỉ cho "đã xong" (dấu tích, ô tuần đã đủ). Vàng nâu `--warn` cho "cần chú ý nhưng không hỏng" (offline, chú ý pháp lý). `--danger` chỉ cho lỗi và hành động xóa; luôn kèm biểu tượng và chữ, không chỉ màu.
- `--border` (1.4:1) chỉ để chia vùng, không dùng cho viền ô nhập/checkbox. Thành phần cần nhận ra dùng `--border-strong` (3.4-3.5:1, đạt WCAG 1.4.11).

**Chữ** (Plex Sans thân bài; Plex Sans Condensed 700 cho tiêu đề, số, mã, nhãn kiểu "ghi chú bản vẽ"):

| Token | Cỡ / dòng | Dùng |
|---|---|---|
| `--fs-xs` | 13 / 1.4 | nhãn nhỏ, chú thích, chữ dưới biểu tượng nav (12 trên nav 360) |
| `--fs-sm` | 14 / 1.5 | gợi ý, thông tin phụ, tiêu đề cột bảng |
| `--fs-md` | 16 / 1.6 | thân bài, việc cần làm, ô nhập (>= 16 để iOS không tự phóng to) |
| `--fs-lg` | 18 / 1.5 | tiêu đề thẻ, mô tả đầu màn |
| `--fs-xl` | 22 / 1.25 | tiêu đề mục (h2) |
| `--fs-2xl` | 28 (24 ở < 640) / 1.2 | tiêu đề tuần (h1) |

Không dùng cỡ lớn hơn 28px (hiện đến 52px). Tiêu đề không cần `text-wrap:balance` quá tay; giữ nó, hợp lệ.

**Khoảng cách** (lưới 4): `--s-1:4 --s-2:8 --s-3:12 --s-4:16 --s-5:24 --s-6:32 --s-7:48`. Lề trang 16 (< 640), 24 (>= 640). Khoảng giữa các việc 0 (dùng đường kẻ), giữa các khối 24.
**Bo góc:** `--r-1:2px` (checkbox, chip), `--r-2:3px` (nút, ô nhập, thẻ), `--r-3:6px` (tờ kéo, ngăn đè, chỉ bo góc trên/trái), `--r-pill:999px` (chip trạng thái mạng). Ô tuần trên Lộ trình vuông góc (tờ giấy). Góc gần vuông để giữ cảm giác bản vẽ.
**Bóng:** thẻ và khối gập chỉ có viền `--border-strong`, không bóng; ngăn đè và tờ kéo `--shadow-2`.
**Kích thước chạm:** tối thiểu 44x44 cho mọi thứ bấm được (dòng việc cao >= 44, ô tuần >= 44, nút >= 44, nút chính trên điện thoại 48). Khoảng cách giữa hai mục tiêu bấm >= 8px. Checkbox vẽ 24px nằm trong vùng bấm cả dòng (`<label>` bao cả chữ).
**Điểm ngắt:** 640, 1100, 1360 (mục 2). Chiều rộng nội dung: `--measure:720px` cho dòng đọc.
**Chuyển động:** 150-200ms (trượt ngăn, đổi màu); giữ `prefers-reduced-motion` đã có, và tờ kéo/ngăn đè khi reduced-motion thì hiện tức thì.

**Ngôn ngữ bản vẽ (từ `rrl-v17`, theo yêu cầu "giống kiến trúc hơn"):**
- Nền trang là giấy kẻ ô (`--grid`, `--grid-major`, cố định theo khung nhìn); topbar, thanh nav, ngăn phụ, thẻ là giấy trắng đặt lên.
- Đầu màn Hôm nay là **khung tên** (`.tblock`, chỉ ở màn này): ô Giai đoạn, ô Tên bài (h1, có "Tuần N:" ẩn cho trình đọc màn hình), ô số tuần lớn "05 / 27" trên nền ô li (Plex Sans Condensed 84px, 64px ở < 640, `aria-hidden`), hàng tiến độ và nút chuyển tuần. Nét chia ô là nền `--ink` lộ qua khe 1px; khi `forced-colors` thì mỗi ô có viền `CanvasText`.
- Danh sách việc là **bảng thống kê**: khung 1.5px `--ink`, dòng chia `--border`, cột số hiệu "5.1, 5.2..." (`aria-hidden`).
- Thẻ Ôn tập có **tam giác sửa đổi** (revision) viền `--accent`.
- Lộ trình: đầu giai đoạn là **đường level** (đầu level tròn chia bốn góc tô xen kẽ + nét đứt ngang); ô tuần là **tờ bản vẽ thu nhỏ** (khung trong 1px cách mép 3px, tên ở trên, số tờ T5 góc phải dưới); bảng "7 ngày qua" kẻ ô chung như bảng biểu.
- Giữ: tem P01/C01 viền 2px `--brand` xoay -2 độ; đường dẫn kích thước làm vạch chia; số và mã dùng Plex Sans Condensed. Nhãn nhỏ viết câu thường (không viết hoa toàn bộ).

**Ánh xạ từ biến cũ:** `--paper`->`--surface`, `--ink`->`--text`, `--mute`->`--text-2`, `--line`->`--border`, `--grid`->`--surface-2`, `--ok`/`--okbg`->`--ok`/`--ok-bg`. `--red` tách theo ngữ cảnh: tem/logo -> `--brand`; chọn, liên kết, `.term`, `.code`, `.nref`, tiến độ -> `--accent`; "Xóa tiến độ" -> `--danger`. `--redbg` dùng để làm nổi dòng nguồn N* và ô thuật ngữ `.flash` -> đổi thành `--accent-bg`. Mã BEP `.code` hiện màu đỏ: đổi thành `--accent` (đỏ dễ bị đọc là lỗi).

### 3.x Bố cục kiểu Revit (gợi nhớ, không chép giao diện)

Từ 640px khung app xếp như một phần mềm BIM, màu xám trung tính; chỉ tab ngữ cảnh dùng xanh lá. Không dùng logo, biểu tượng hay phông của Autodesk (biểu tượng tự vẽ trong sprite SVG, giữ IBM Plex); Cài đặt có dòng "Không liên kết với Autodesk. Revit là nhãn hiệu của Autodesk, Inc."

| Vùng | Phần tử | Ghi chú |
|---|---|---|
| QAT (thanh truy cập nhanh) | `#qat`: logo, Lưu tiến độ ra file, Tìm (Ctrl K), Sáng/Tối, tên "Revit Residence Lab · NP01 · Tuần N" | Gọi lại hàm có sẵn qua `data-act`; dưới 640px rút còn logo, tên tuần, Tìm |
| Tabs | `#nav`: 5 màn (`<nav>` với liên kết, `aria-current`), thêm tab ngữ cảnh xanh lá `#ctxTab` "Sửa \| Tuần N" ở Hôm nay | Dưới 640px hàng tab nằm ở đáy màn hình |
| Ribbon | `#ribbon`: panel `role=group` có nhãn (Chuyển tuần, Ôn tập, Bài học, Gia sư), gập được (`#rbToggle`, `aria-expanded`, lưu `rrl-settings.rbCollapsed`) | Thứ tự Tab trùng thứ tự nhìn thấy ở mọi bề rộng, không dùng CSS `order` |
| Options Bar | `#optbar`: chọn tuần nhanh, tên giai đoạn | Chỉ ở Hôm nay |
| Project Browser | `#browser`: cây `<details>` giai đoạn → tuần, mỗi tuần "đã xong/tổng" và `aria-current` ở tuần đang học (`js/browser.js`) | Cột trái từ 1100px (200px, từ 1360px là 240px); dưới 1100px ẩn, màn Lộ trình vẫn là bản đồ đầy đủ. Bấm tuần gọi `goWeek` |
| Canvas | `main`: giấy kẻ ô, khung tên, bảng việc | Lưới cuộn cùng nội dung, không dùng `background-attachment:fixed` |
| Panel (Properties) | `#panel`: tab Gia sư và Thuật ngữ; Thuật ngữ là bảng 2 cột nhãn \| giá trị, hàng nhóm (Định danh, Mô tả), viền mảnh | Ghim cột phải từ 1100px, ngăn đè 640-1099px, tờ kéo từ đáy dưới 640px |
| Status bar | `#status`: View Control Bar ở đầu bên trái, rồi `#net`, Đã lưu; bên phải chuỗi ngày, số câu ôn, `#progChip`, `#stamp` | Từ 640px ở đáy; dưới 640px dời vào thanh đỉnh. 640-899px bỏ chuỗi ngày và số câu ôn cho đủ chỗ |
| View Control Bar | `#vcb` trong `#status`: Gọn/Vừa/Đủ (gập, mở khối bài) và Sáng/Tối | Nằm trong luồng nên không đè canvas; nút cao 32px, vùng bấm nới lên 44px. Tự gập hay mở từng khối thì cả ba nút `aria-pressed=false` và nhóm ghi "đang tùy chỉnh" |

Token màu (sáng / tối), đã đo đạt AA: `--chrome` #e6e9ec / #262c35 (QAT, hàng tab, status), `--ribbon` #f6f7f8 / #313945 (ribbon, Options Bar, browser), `--canvas` #fbfcfb / #1c2128, `--text` #1b1f24 / #e6e9ed, `--text-2` #4f5660 / #a9b2bd, `--ctl-line` #7d858f / #808b9a (viền điều khiển), `--accent` #1f4e8c / #8db4ee, `--accent-bg` #e3ebf6 / #1c3657, `--ctx` #1b6430 / #86d39a và `--ctx-bg` #dcefe0 / #1f3a28 (chỉ tab ngữ cảnh). Chế độ tối đặt bằng `data-theme` trên `<html>` hoặc `prefers-color-scheme`. `manifest.json` dùng `#e6e9ec` cho `theme_color` và `background_color`.

## 4. Từng màn

Khung chung (mọi màn): topbar gồm tên màn (h1 trên các màn không phải Hôm nay), chip mạng, chip tiến độ "62%". Chip mạng chỉ hiện khi mất mạng: "Không có mạng, tiến độ vẫn lưu trên máy" (warn, kèm chấm tam giác để không chỉ dựa màu; màn hẹp rút còn "Không có mạng"). Có mạng thì ẩn chip, vì tiến độ luôn lưu trên máy. Chip là vùng `role="status"`. Nút giao diện sáng/tối và nút cài app rời khỏi topbar (sang Cài đặt); nút cài app hiện thêm một thẻ thông báo đóng được ở đầu Hôm nay khi trình duyệt cho phép cài.

### 4.1 Hôm nay (`#hom-nay`)
Nội dung, từ trên xuống:
1. Dòng nhỏ "Giai đoạn 2 · Mô hình kiến trúc" (`STAGES`), h1 "Tuần 5: Sàn và mái", cặp nút "‹ Tuần 4" / "Tuần 6 ›" (vô hiệu ở tuần 0 và 27, `aria-disabled`).
2. Thanh tiến độ tuần + chữ "3 / 6 việc". Bên phải: "Học liên tiếp 3 ngày" (thay "Chuỗi ngày học").
3. Danh sách việc: mỗi dòng một checkbox lớn. Việc chưa xong đầu tiên có nhãn "Việc tiếp theo" (chữ + viền trái 3px `--accent`). Việc xong: dấu tích `--ok` và chữ `--text-2` (không gạch ngang cả đoạn dài, vì khó đọc; chỉ làm mờ). Thuật ngữ trong việc giữ gạch chấm `--accent`; chỉ gạch lần đầu trong một tuần như hiện nay.
4. Ba khối gập (`<details>`): "Bài tập NP01" (mở sẵn ở lần đầu của tuần chưa tích gì), "Đầu ra để qua tuần", "Ghi chú của bạn" (ô văn bản, chữ "Đang lưu…/Đã lưu trên máy" giữ nguyên).
5. Khi đủ việc: thẻ `--ok-bg` "Xong tuần 5. Kiểm tra mục Đầu ra rồi sang tuần 6." + nút chính "Sang tuần 6" (đặt `S.cur`); toast cũ vẫn giữ.
6. Chân bài: "‹ Tuần 4" / "Tuần 6 ›" lặp lại (để khỏi cuộn lên).

Thẻ **Ôn tập** (dưới danh sách việc, trên các khối gập), chỉ hiện khi đã lưu ít nhất một câu trắc nghiệm: có câu đến hạn thì nền `--accent-bg`, "3 câu trắc nghiệm cần ôn hôm nay" + nút chính "Ôn ngay" (`#on-tap`); không có thì một dòng gợi ý ngày đến hạn kế tiếp. Vẽ lại tại chỗ khi trả lời câu trong ngăn gia sư (sự kiện `quiz`).

Trạng thái: **trống** không có (luôn có tuần). **Đang tải** không có (dữ liệu cục bộ). **Lỗi lưu** (localStorage đầy/bị chặn): thẻ `--danger-bg` "Không lưu được vào máy này. Hãy xuất file sao lưu ở Cài đặt." **Offline**: không ảnh hưởng, chỉ chip. Không vẽ lại khi đang gõ ghi chú.
Gia sư không còn nằm cuối trang: nút "Hỏi gia sư" ở topbar (< 1100) / cột phải (>= 1100) / nút nổi (< 640). Gia sư có ngữ cảnh tuần hiện tại (`ctx()` giữ nguyên).

### 4.2 Lộ trình (`#lo-trinh`, dạng bản đồ)
- Đầu màn: "Bạn đang ở tuần 5. [Vào bài]" và tổng "58 / 93 việc, 62%". Chỉ hiện một con số tiến độ, bỏ khung tên.
- 7 hàng, mỗi hàng là một giai đoạn: tiêu đề "Giai đoạn 2 · Mô hình kiến trúc" + "2 / 5 tuần xong" + mô tả ngắn (`STAGES[k][2]`, ẩn ở < 640). Dưới là lưới ô tuần (giai đoạn 6 có 6 ô, nhiều nhất).
- Ô tuần >= 640px: thẻ 132x72: "T5", tên tuần cắt 2 dòng, "3/6". < 640px: ô vuông 44x44 chỉ số tuần, 6 ô vừa 328px (khoảng cách 8). Tên tuần hiện bằng dòng "xem trước" bên dưới bản đồ khi focus/di chuột (>= 640) và có `aria-label` đầy đủ ("Tuần 5, Sàn và mái, 3 trên 6 việc, đang học").
- 4 trạng thái ô, phân biệt bằng hình chứ không chỉ màu: **xong** (nền `--ok-bg`, dấu tích), **đang học** (viền 3px `--accent`, nhãn "Đang học"), **dở dang** (thanh nhỏ ở đáy ô tô theo tỉ lệ việc đã xong), **chưa làm** (viền `--border-strong`).
- Bấm ô: đặt `S.cur`, chuyển `#hom-nay`. Bàn phím: mũi tên di chuyển giữa ô (roving tabindex, một Tab dừng vào cả bản đồ), Enter mở.
- Trạng thái: không có trống/lỗi. Người mới (0 việc): ô tuần 0 là "đang học", câu "Bắt đầu từ tuần 0".
- Khối **"7 ngày qua"** giữa đầu màn và bản đồ (thay dòng tổng "58 / 93 việc, 62%", nay nằm trong ô đầu): 4 ô `<dl>`, chữ trước, hình minh họa sau. Việc đã xong (số việc tích trong 7 ngày, theo dấu thời gian `S.t`; tổng X / 93 kèm thanh `role="progressbar"`), Ngày học (số ngày có trong `S.days` trong 7 ngày, chuỗi liên tiếp, 7 ô ngày `aria-hidden`), Trắc nghiệm (số câu đúng / số lần trả lời trong 7 ngày, gồm cả ôn tập, kèm thanh `progressbar`), Cần ôn hôm nay (số câu, liên kết "Ôn ngay"). Đặt ở Lộ trình chứ không ở Hôm nay để Hôm nay vẫn mở ra là thấy việc kế tiếp. Độ rộng thanh đặt bằng `fillBars` (không `style` nội tuyến).

### 4.3 Tra cứu (`#tra-cuu/...`)
Một ô tìm kiếm cao 48px đầu màn ("Tìm bài học, thuật ngữ, mã BEP, điều luật", `Ctrl+K` nhảy vào đây) và nhóm nút phân đoạn "Bài học | Thuật ngữ (65) | Mã BEP | Pháp lý" (`role="tablist"`, mỗi tab giữ ô tìm riêng và vị trí cuộn riêng; < 640px nút hẹp lại để 4 tab vừa 328px).
- **Bài học** (tab mặc định, `js/search.js`): tìm cùng lúc trong tên tuần, việc, bài tập NP01, đầu ra của 28 tuần, thuật ngữ (tên, nghĩa, giải thích, tên khác) và pháp lý (`FACTS`, `LAW`, `SRC`). Bỏ dấu (NFD, bỏ dấu thanh, đ = d), nhiều từ thì phải có đủ; chữ khớp tô `<mark>` (mọi chữ qua `esc` trước). Kết quả chia 3 nhóm có h2 và số lượng, mỗi kết quả là một liên kết: tuần mở `#hom-nay/N`, thuật ngữ mở đúng mục trong tab Thuật ngữ, ý pháp lý mở tab Pháp lý mang theo từ đang tìm, nguồn mở `#src-Nx`. Ô trống: gợi ý và 5 nút ví dụ. Không có kết quả: "Không thấy “abc” trong bài học, thuật ngữ và pháp lý…". Chọn đặt ở Tra cứu chứ không ở thanh đỉnh vì thanh đỉnh 360px đã đầy, và `Ctrl+K` đã trỏ vào ô này.
- **Thuật ngữ:** đếm "12 / 65 thuật ngữ". Lọc nhóm (9 nhóm): chip cuộn ngang >= 640px, ô chọn `<select>` ở < 640 (chip cuộn ngang bị giấu là lỗi cũ). Mỗi mục: thuật ngữ (đậm), tên Việt, giải thích; có nút "Hỏi gia sư về mục này" (mở panel gia sư, điền sẵn câu hỏi, không tự gửi). Trống: "Chưa có thuật ngữ “abc”. Thử bỏ dấu, hoặc hỏi gia sư." (tìm không dấu đã có sẵn).
- **Mã BEP:** chưa nạp (`rrl-bep` trống): thẻ `--surface-2` "Chưa có bảng mã BEP trên máy này. Nạp file .json ở Cài đặt. [Mở Cài đặt]". Đã nạp: dùng bình thường, kèm "Lưu trên máy này". Nạp lỗi (quá 64 KB, sai định dạng): thông báo `--danger-bg` nói rõ nguyên nhân bằng tiếng thường + nút "Thử lại". Bảng mã là tài liệu nội bộ, không nằm trong repo hay trên site. Mã (`.code`) dùng `--accent`, chữ Condensed.
- **Pháp lý:** thứ tự: 4 thẻ "ý nhanh" (`FACTS`), bảng 6 giai đoạn (`LAW`), danh sách nguồn N1-N11 gập trong `<details>` "Nguồn đã đọc". < 640px bảng `LAW` thành thẻ xếp dọc (mỗi dòng bảng một thẻ, 4 nhãn "Nội dung / Bắt buộc? / Căn cứ"), tránh cuộn ngang. Chip N1-N11 trong bài mở đúng nguồn, dòng nguồn được tô `--accent-bg` 2,5 giây (hiện dùng `--redbg`). Dòng "Còn mâu thuẫn giữa các nguồn" giữ nguyên chữ; thêm biểu tượng cảnh báo `--warn` cạnh các mục có chữ "mâu thuẫn" hoặc "cần kiểm tra" (chỉ kiểu hiển thị, không đổi nội dung).

### 4.4 Phát hành (`#phat-hanh`)
Tiêu đề "Kiểm tra trước khi phát hành". Đầu màn: tem lớn **P01** (nháp) / **C01** (phát hành) viền `--brand`, câu "Hồ sơ NP01 đang ở bản nháp P01. Đủ 14 mục sẽ đổi sang bản phát hành C01", thanh "9 / 14". Danh sách 14 mục một cột (hiện 2 cột): từng dòng như dòng việc, >= 44px. Đủ 14: thẻ `--ok-bg` "Đủ 14 mục: hồ sơ NP01 đổi sang bản C01". Cuối trang, tách biệt: nút chữ `--danger` "Bỏ tích cả 14 mục" mở hộp thoại xác nhận trong app (`<dialog>`) "Bản hồ sơ sẽ về P01." với hai nút "Bỏ tích" / "Giữ nguyên" (thay `confirm()`; tiêu điểm vào nút "Giữ nguyên"). Không có trạng thái tải/lỗi; offline không khác.

### 4.5 Cài đặt (`#cai-dat`)
Một cột (tối đa 640), các nhóm xếp theo mức người học hay dùng, mỗi nhóm có h2 và không còn đoạn giải thích dài (gợi ý <= 2 câu, chi tiết kỹ thuật gập vào `<details>` "Chi tiết"):
1. **Giao diện:** 3 nút phân đoạn "Tự động | Sáng | Tối" (thay nút vòng tròn). "Cài app vào máy" nếu cài được.
2. **Nhắc học:** "Giờ nhắc" + công tắc "Nhắc tôi học mỗi ngày" (gộp "Bật nhắc/Tắt" thành một công tắc `role="switch"`), liên kết "Tải lịch nhắc (.ics)". Trạng thái chữ hiện có (`paintRem`) giữ nguyên, nhưng "đã chặn thông báo" hướng dẫn một câu: "Trình duyệt đang chặn thông báo. Bật lại ở biểu tượng ổ khóa cạnh địa chỉ trang."
3. **Sao lưu và chuyển máy:** "Lưu tiến độ ra file" / "Nạp tiến độ từ file" (file tối đa 5 MB); "Nạp bảng mã BEP từ file" (tối đa 64 KB).
4. **Gia sư AI (nâng cao, gập, mặc định đóng khi đã có khóa):** ô "Khóa API Claude" (chỉ lưu trên máy này, chỉ gửi tới Anthropic khi người dùng hỏi), nút "Lưu khóa" và "Xóa khóa"; "Chế độ gia sư" với 3 lựa chọn "Cân bằng (khuyên dùng)" (claude-sonnet-5-5), "Kỹ nhất, chậm hơn" (claude-opus-5-5), "Nhanh, rẻ hơn" (claude-haiku-5-5); tên mô hình in nhỏ phía sau.
5. **Vùng nguy hiểm** (viền `--danger`): "Xóa hết tiến độ trên máy này" mở `<dialog>` nói rõ "Nên lưu ra file trước" kèm nút "Lưu ra file trước" và "Xóa hết".

### 4.6 Ôn tập (`#on-tap`, `js/review.js`, tính toán ở `js/learn.js`)
Mỗi lần chọn đáp án trong bộ trắc nghiệm của gia sư, câu được lưu vào `S.quiz` (xem mục 1). Lịch Leitner: hộp 1-5 hỏi lại sau 1, 3, 7, 14, 30 ngày; câu mới sai vào hộp 1, đúng vào hộp 2; ôn đúng lên một hộp, sai về hộp 1. Màn Ôn tập chốt danh sách câu đến hạn khi mở (hạn sớm trước), hỏi từng câu bằng đúng giao diện câu trắc nghiệm của gia sư (`.q`, `.opt`, `.why`), thứ tự lựa chọn xáo lại mỗi lần; chọn xong hiện đáp án, giải thích, dòng `role="status"` "Đúng. Hỏi lại sau 7 ngày (ngày 17/12)." hoặc "Chưa đúng…", tiêu điểm sang nút "Câu tiếp". Hết lượt: thẻ `--ok-bg` "Xong lượt ôn: đúng 1 / 2 câu" + "Về Hôm nay". Trống: chưa có câu nào (nút "Mở gia sư") hoặc hôm nay không có câu đến hạn (ngày đến hạn kế tiếp). Không gọi API: chạy offline, không tốn phí. Chưa có chỗ xem danh sách hay xóa từng câu đã lưu.

## 5. Tương tác và truy cập (WCAG 2.2 AA)

**Trạng thái bắt buộc cho Button, Input, dòng việc, ô tuần, tab, nav:** default, hover (nền `--surface-2` hoặc `--accent-bg`), active (đậm hơn một bậc), focus-visible, disabled (`aria-disabled` + chữ giải thích vì sao nếu có, tỉ lệ tương phản được miễn nhưng vẫn đọc được), loading (nút đổi chữ + `disabled` + `aria-busy`, không đổi kích thước), empty và error theo từng màn ở mục 4.

**Focus:** `:focus-visible{outline:3px solid var(--focus);outline-offset:2px}` toàn cục; trên nền accent (nút chính) thêm vòng `box-shadow:0 0 0 2px var(--surface)`. Không bao giờ `outline:none` không thay thế. Thứ tự Tab: liên kết "Bỏ qua tới bài học" (hiện khi focus), nav, topbar, nội dung, panel. Panel mở: tiêu điểm vào panel, đóng: về phần tử đã mở. Panel ghim (>= 1100) không bẫy tiêu điểm; ngăn đè và tờ kéo là `role="dialog"` `aria-modal="false"`, tờ đáy trên điện thoại thì `aria-modal="true"` và đặt `inert` cho phần còn lại.

**Phím tắt** (chỉ phím không phải ký tự đơn, để khỏi vi phạm WCAG 2.1.4; hai phím mũi tên đã có, giữ):

| Phím | Việc | Phạm vi |
|---|---|---|
| `←` / `→` | Tuần trước / sau | Màn Hôm nay, khi không đang gõ |
| `Space` | Tích việc đang focus | native |
| `Ctrl+K` (Mac: `Cmd+K`) | Nhảy vào ô Tra cứu | mọi màn |
| `Ctrl+Enter` | Gửi câu hỏi gia sư | ô hỏi |
| `Esc` | Đóng panel / tờ / hộp thoại | mọi nơi |
Hiện danh sách phím tắt trong Cài đặt > mục "Phím tắt" (chỉ chữ, không tính năng mới).

**Ngữ nghĩa:** nav `<nav aria-label="Mục chính">` với `aria-current="page"`; h1 một lần mỗi màn; checkbox là `<input type=checkbox>` thật; thanh tiến độ `role="progressbar"` có `aria-valuenow/min/max` và chữ "3 trên 6 việc"; toast `role="status"`; lỗi `role="alert"`; trạng thái "xong" có chữ ẩn cho trình đọc màn hình. Bản đồ dùng `role="grid"` hoặc danh sách nút có `aria-label` đầy đủ (mục 4.2). Phóng to 200% không mất nội dung; ở 320px CSS (zoom 400%) không cuộn ngang trừ bảng mã BEP (cho cuộn riêng trong khung có `tabindex=0`). Chữ có thể đổi cỡ bằng zoom của trình duyệt (dùng `rem`/`px` theo scale, không khóa `user-scalable`).

**Tương phản** (tính theo công thức WCAG, làm tròn; ngưỡng 4.5:1 chữ thường, 3:1 chữ lớn và thành phần giao diện):

| Cặp (chữ trên nền) | Sáng | Tối |
|---|---|---|
| `--text` / `--surface` | #16191d trên #fff: 17.6 | #e9eff6 trên #13263a: 13.3 |
| `--text-2` / `--surface` | #565c63 trên #fff: 6.8 (trên `--bg`: 6.0; trên `--bg` có lưới, trường hợp xấu nhất: 4.7) | #a8b9cc trên #13263a: 7.7 (trên `--bg`: 8.6; có lưới: 6.0) |
| `--accent` / `--surface` (liên kết, thuật ngữ, số tuần) | #1f4e8c: 8.3 | #8db4ee: 7.2 |
| `--on-accent` / `--accent` (nút chính) | #fff trên #1f4e8c: 8.3 | #0b1a2e trên #8db4ee: 8.2 |
| `--accent` / `--accent-bg` | 7.1 | 5.8 |
| `--ok` / `--surface` | #1f7a45: 5.3 | #4fc283: 6.9 |
| `--warn` / `--warn-bg` | #8a5a00 trên #fdf1d6: 5.3 | #f0b84a trên #13263a: 8.5 |
| `--danger` / `--danger-bg` | #a8200d trên #fbe9e5: 6.2 | #ff8a7a trên #13263a: 6.7 |
| `--brand` / `--surface` (tem, logo) | #c8321f: 5.3 | #ff6b55: 5.5 |
| Nét `--ink` / `--surface` (khung tên, khung bảng) | #2b3138: 13.1 | #9fbbe0: 7.8 |
| Viền thành phần: `--border-strong` / `--surface` | #858b91: 3.4 (trên `--bg`: 3.0) | #5f7a9b: 3.5 (trên `--bg`: 3.9) |

Phát hiện từ giá trị hiện tại: `--ok:#1f8a4c` trên trắng chỉ ~4.4, trượt cho chữ thường, nên đổi sang `#1f7a45`. `--line:#d9d8d2` trên trắng chỉ ~1.4, không đủ cho viền ô nhập, nên tách `--border-strong`. Các số "~" là ước lượng tay; qa-tester phải đo lại bằng công cụ (Chrome DevTools hoặc WebAIM Contrast Checker) và sửa token nếu lệch dưới ngưỡng. Mọi trạng thái hover/active/disabled phải đo lại sau khi viết CSS.

## 6. Cách tách file và danh sách việc

### Tách file (vẫn không build)
CSS tách theo lớp, nạp tuần tự bằng `<link>` (GitHub Pages dùng HTTP/2, và từng tệp đều được cache offline):
`css/tokens.css` (biến sáng/tối), `css/base.css` (reset, chữ, focus, a11y), `css/layout.css` (nav, topbar, panel, breakpoint), `css/components.css` (nút, ô nhập, thẻ, chip, hộp thoại, khung xương), `css/screens.css` (riêng từng màn; có thể tách `today.css`, `map.css`...).

JS tách bằng ES module (`<script type="module" src="js/main.js">`, hợp `script-src 'self'`, không cần build; `data.js`, `gloss.js` vẫn là script thường nạp trước và đặt `window.RRL_*` như hiện nay): `js/state.js` (S, SET, persist, merge, `setVal`, tính tiến độ), `js/net.js` (chip mạng), `js/router.js` (hash, tương thích cũ), `js/ui-shell.js` (nav, topbar, panel, tờ kéo, focus), `js/today.js`, `js/map.js`, `js/lookup.js`, `js/bep.js`, `js/law.js`, `js/release.js`, `js/settings.js`, `js/tutor.js` (hỏi, quiz, thuật ngữ trong panel), `js/reminder.js`, `js/learn.js` (Leitner, thống kê 7 ngày), `js/review.js` (màn Ôn tập, thẻ Ôn tập), `js/search.js` (tìm bài học), `js/main.js`. Mỗi tệp dưới ~300 dòng, tách phần "tính toán" khỏi phần "vẽ HTML" để dễ thử. Đường dẫn thư mục con cần có trong `SHELL`. Nếu frontend-ui muốn tránh module (ví dụ trình duyệt cũ), dùng IIFE gắn `window.RRL` theo thứ tự `<script defer>`; cả hai đều hợp lệ, chỉ cần nhất quán.

**Bắt buộc khi thêm tệp:** sửa `SHELL` trong `sw.js` (nếu thiếu một tệp thì `cache.addAll` thất bại và app không cài được offline) và tăng `VER` (hiện `rrl-v20`); CSP (thẻ meta trong `index.html`) giữ nguyên nếu không thêm nguồn mới. Không đưa `style` hoặc `script` nội tuyến vào HTML (CSP chặn cả hai; dùng class và tệp riêng). Trước khi tăng `VER` cần nhớ `sw.js` có `Cache-Control: no-cache` nên cập nhật sẽ đến người dùng ở lần mở sau.

### Danh sách việc theo thứ tự
1. **qa-tester (song song, trước khi sửa):** chụp ảnh/ghi hành vi hiện tại ở 360, 900, 1300 (sáng, tối); lập bảng kiểm hồi quy từ mục 1 (dữ liệu, nhắc học, export/import, offline, CSP không báo lỗi console).
2. **frontend-ui:** `tokens.css` + `base.css` (biến mục 3, focus, kiểu chữ) và đổi tên biến trong `style.css` hiện có; đổi màu theo ánh xạ. Kết quả nhìn được ngay mà chưa đổi bố cục.
3. **frontend-ui:** khung app mới: `index.html` bỏ "tờ bản vẽ" đầu trang, thêm nav (thanh dưới / thanh trái), topbar, router mới có tương thích hash cũ; `sw.js` cập nhật (`SHELL`, `VER`, URL thông báo `./#hom-nay`).
4. **frontend-ui:** màn Hôm nay (4.1) trên dữ liệu có sẵn (`paintWeek` tách thành `today.js`), gồm "Việc tiếp theo" và thẻ "Xong tuần".
5. **frontend-ui:** panel Gia sư + Thuật ngữ (ngăn đè, cột ghim, tờ kéo), thay `#pop` và khung gia sư cuối trang; xử lý focus, `history`, bàn phím ảo.
6. **frontend-ui:** màn Lộ trình bản đồ (4.2).
7. **frontend-ui:** Tra cứu gộp 3 phần (4.3) với các trạng thái BEP.
8. **frontend-ui:** Phát hành (4.4), Cài đặt (4.5), hộp thoại thay `confirm()`.
9. **qa-tester (sau mỗi bước 3-8, rồi tổng thể):** ma trận khung 360x740, 390x844, 640, 900x700, 960, 1100, 1300x800, 1920; sáng/tối; chỉ bàn phím; trình đọc màn hình (NVDA + Chrome, VoiceOver iOS một vòng); zoom 200% và 400%; offline thật (tắt mạng, tải lại, mở app đã cài); đo lại bảng tương phản; thiết bị thật: Chrome Android, Safari iOS (PWA đã thêm vào màn hình chính: thanh dưới + vùng an toàn + bàn phím ảo); thử có/không có khóa API (khóa sai, api.anthropic.com lỗi, offline). Ghi các điểm lệch để frontend-ui sửa.
10. **Cuối:** tăng `VER` lần cuối, kiểm tra cập nhật SW trên máy đã cài bản cũ (không mất `rrl-state`).
