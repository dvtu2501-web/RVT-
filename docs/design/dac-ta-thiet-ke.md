# Đặc tả thiết kế Revit Residence Lab (bản triển khai)

Chốt theo lựa chọn của chủ dự án: hướng A "Hôm nay", mượn cột phải gia sư/thuật ngữ của B trên máy tính, màn Lộ trình dạng bản đồ như C. Cách dùng thật: máy tính, app đặt cạnh cửa sổ Revit, thường rộng 800-960px. Điện thoại là phụ nhưng phải dùng tốt.

Đính chính so với đề xuất: lộ trình có **7 giai đoạn** (0-6, `STAGES` trong `data.js`), không phải 6; 28 tuần (0-27), 93 việc, 14 mục phát hành, 65 thuật ngữ, 9 nhóm thuật ngữ, 6 dòng bảng pháp lý, 4 ý nhanh, 9 nguồn N1-N9.

## 1. Mục tiêu và những gì không đổi

**Mục tiêu:** mở app là thấy việc kế tiếp và tích được ngay; gia sư và thuật ngữ nằm cạnh bài, không che bài; mọi màn đọc được ở khung 360px và khung nửa màn hình 800-960px; màu đỏ không còn vừa là nhãn hiệu vừa là "đang chọn" vừa là "nguy hiểm".

**Không đổi:**
- Nội dung `data.js`, `gloss.js` (chữ, thứ tự, số lượng). Không sửa từ điển hay lộ trình.
- Tính năng: tích việc, ghi chú theo tuần, hỏi gia sư và bộ câu hỏi kiểm tra, tra mã BEP (tải từ Worker sau khi nhập mã), pháp lý, checklist 14 mục P01 sang C01, đồng bộ qua Worker, nhắc học, xuất/nhập .json, màn nhập mã.
- Dữ liệu lưu: `localStorage` khóa `rrl-state`, `rrl-settings`, `rrl-bep`; cấu trúc `S` (`done`, `rel`, `notes`, `days`, `cur`, `t`). Người đã học không mất tiến độ.
- Ràng buộc kỹ thuật: HTML/CSS/JS thuần, không bước build, không thư viện ngoài. CSP trong `_headers`: `script-src 'self'` (cấm script nội tuyến và `eval`), `style-src 'self' 'unsafe-inline' fonts.googleapis.com`, `font-src fonts.gstatic.com`, `img-src 'self' data:`, `connect-src 'self' https://*.workers.dev`. Biểu tượng dùng SVG nội tuyến trong `index.html` (sprite `<symbol>` + `<use href="#i-...">`) hoặc tệp `.svg` cùng nguồn; không icon font, không ảnh từ CDN.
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
 --bg:#fbfbf9; --surface:#ffffff; --surface-2:#f3f2ee;
 --text:#141414; --text-2:#5d5d58;
 --border:#d9d8d2; --border-strong:#8a8984;      /* viền ô nhập, checkbox */
 --brand:#c8321f;                                 /* CHỈ logo, tem P01/C01, vạch đầu trang */
 --accent:#1f4e8c; --on-accent:#ffffff; --accent-bg:#e8eef7;  /* chọn, nút chính, liên kết, tiến độ */
 --ok:#1f7a45; --ok-bg:#e6f4ec;                   /* việc đã xong, đủ checklist */
 --warn:#8a5a00; --warn-bg:#fdf1d6;               /* offline, chờ đồng bộ, chú ý pháp lý */
 --danger:#a8200d; --danger-bg:#fbe9e5;           /* lỗi, xóa */
 --focus:#1f4e8c; --shadow-1:0 1px 2px rgba(20,20,20,.08); --shadow-2:0 8px 24px rgba(20,20,20,.18);
 color-scheme:light}
:root[data-theme=dark]{ /* và @media (prefers-color-scheme:dark) :root:not([data-theme=light]) */
 --bg:#121313; --surface:#1b1c1c; --surface-2:#242525;
 --text:#ecebe7; --text-2:#a3a29c; --border:#34353a; --border-strong:#6b6c70;
 --brand:#ff6b55; --accent:#8db4ee; --on-accent:#0b1a2e; --accent-bg:#1d2a3d;
 --ok:#4fc283; --ok-bg:#14301f; --warn:#f0b84a; --warn-bg:#33270c;
 --danger:#ff8a7a; --danger-bg:#3a1d18; --focus:#8db4ee;
 --shadow-1:0 1px 2px rgba(0,0,0,.4); --shadow-2:0 8px 24px rgba(0,0,0,.6); color-scheme:dark}
```

**Vai trò và lý do (tách đỏ):**
- **Đỏ `--brand` giữ làm nhận diện** nhưng thu về 3 chỗ: logo, tem "P01/C01" (con dấu bản vẽ), vạch 3px trên đỉnh thanh nav/topbar. Màn nhập mã vẫn nền đỏ đậm `#7d0a0c` với họa tiết vạch như hiện nay (chữ `#f4ece6`, tỉ lệ khoảng 9:1) vì đó là khoảnh khắc "mở cuốn hồ sơ", nơi nhãn hiệu có lý do để chiếm cả màn.
- **Xanh bản vẽ `--accent`** (màu mực xanh của bản in) cho mọi thứ tương tác: mục đang chọn, nút chính, liên kết, tiến độ, thuật ngữ gạch chấm, viền focus. Hợp tinh thần tờ bản vẽ, khác hẳn đỏ nên người học không nhầm "đang chọn" với "báo lỗi".
- Xanh lá `--ok` chỉ cho "đã xong" (dấu tích, ô tuần đã đủ). Vàng nâu `--warn` cho "cần chú ý nhưng không hỏng" (offline, chờ đồng bộ). `--danger` chỉ cho lỗi và hành động xóa; luôn kèm biểu tượng và chữ, không chỉ màu.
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
**Bo góc:** `--r-1:4px` (checkbox, chip, ô tuần), `--r-2:8px` (nút, ô nhập, thẻ), `--r-3:14px` (tờ kéo, ngăn đè, chỉ bo góc trên/trái), `--r-pill:999px` (chip trạng thái mạng). Góc nhỏ để giữ cảm giác bản vẽ; bỏ bóng cứng lệch 4-6px.
**Bóng:** thẻ `--shadow-1` hoặc chỉ viền; ngăn đè và tờ kéo `--shadow-2`. Không còn bóng cứng đỏ.
**Kích thước chạm:** tối thiểu 44x44 cho mọi thứ bấm được (dòng việc cao >= 44, ô tuần >= 44, nút >= 44, nút chính trên điện thoại 48). Khoảng cách giữa hai mục tiêu bấm >= 8px. Checkbox vẽ 24px nằm trong vùng bấm cả dòng (`<label>` bao cả chữ).
**Điểm ngắt:** 640, 1100, 1360 (mục 2). Chiều rộng nội dung: `--measure:720px` cho dòng đọc.
**Chuyển động:** 150-200ms (trượt ngăn, đổi màu); giữ `prefers-reduced-motion` đã có, và tờ kéo/ngăn đè khi reduced-motion thì hiện tức thì.

**Nét bản vẽ giữ lại (nhẹ):** tem P01/C01 viền 2px `--brand` xoay -2 độ trong topbar; đường dẫn kích thước (đường 1px có hai gạch chéo hai đầu, vẽ bằng `::before/::after`) làm vạch chia giữa các khối trong bài; số tuần và mã (WA_, FA_, N1...) dùng Plex Sans Condensed; lưới nền mờ chỉ ở nền màn nhập mã. Bỏ: khung tên 5 ô và lưới ở đầu mọi trang, bóng cứng, chữ 52px.

**Ánh xạ từ biến cũ:** `--paper`->`--surface`, `--ink`->`--text`, `--mute`->`--text-2`, `--line`->`--border`, `--grid`->`--surface-2`, `--ok`/`--okbg`->`--ok`/`--ok-bg`. `--red` tách theo ngữ cảnh: tem/logo -> `--brand`; chọn, liên kết, `.term`, `.code`, `.nref`, tiến độ -> `--accent`; "Xóa tiến độ" -> `--danger`. `--redbg` dùng để làm nổi dòng nguồn N* và ô thuật ngữ `.flash` -> đổi thành `--accent-bg`. Mã BEP `.code` hiện màu đỏ: đổi thành `--accent` (đỏ dễ bị đọc là lỗi).

## 4. Từng màn

Khung chung (mọi màn): topbar gồm tên màn (h1 trên các màn không phải Hôm nay), chip mạng, chip tiến độ "62%". Chip mạng giữ nguyên chữ trạng thái đang có, kèm chấm hình (tròn đặc/rỗng/tam giác) để không chỉ dựa màu: "Đã lưu trên máy", "Đã đồng bộ", "Chờ đồng bộ" (warn), "Đang đồng bộ…", "Chưa đồng bộ được" (danger), "Không có mạng, tiến độ vẫn lưu trên máy" (warn; thay chữ "Offline · đã lưu trên máy"). Chip là vùng `role="status"`. Nút giao diện sáng/tối và nút cài app rời khỏi topbar (sang Cài đặt); nút cài app hiện thêm một thẻ thông báo đóng được ở đầu Hôm nay khi trình duyệt cho phép cài.

### 4.1 Hôm nay (`#hom-nay`)
Nội dung, từ trên xuống:
1. Dòng nhỏ "Giai đoạn 2 · Mô hình kiến trúc" (`STAGES`), h1 "Tuần 5: Sàn và mái", cặp nút "‹ Tuần 4" / "Tuần 6 ›" (vô hiệu ở tuần 0 và 27, `aria-disabled`).
2. Thanh tiến độ tuần + chữ "3 / 6 việc". Bên phải: "Học liên tiếp 3 ngày" (thay "Chuỗi ngày học").
3. Danh sách việc: mỗi dòng một checkbox lớn. Việc chưa xong đầu tiên có nhãn "Việc tiếp theo" (chữ + viền trái 3px `--accent`). Việc xong: dấu tích `--ok` và chữ `--text-2` (không gạch ngang cả đoạn dài, vì khó đọc; chỉ làm mờ). Thuật ngữ trong việc giữ gạch chấm `--accent`; chỉ gạch lần đầu trong một tuần như hiện nay.
4. Ba khối gập (`<details>`): "Bài tập NP01" (mở sẵn ở lần đầu của tuần chưa tích gì), "Đầu ra để qua tuần", "Ghi chú của bạn" (ô văn bản, chữ "Đang lưu…/Đã lưu trên máy" giữ nguyên).
5. Khi đủ việc: thẻ `--ok-bg` "Xong tuần 5. Kiểm tra mục Đầu ra rồi sang tuần 6." + nút chính "Sang tuần 6" (đặt `S.cur`); toast cũ vẫn giữ.
6. Chân bài: "‹ Tuần 4" / "Tuần 6 ›" lặp lại (để khỏi cuộn lên).

Trạng thái: **trống** không có (luôn có tuần). **Đang tải** không có (dữ liệu cục bộ). **Lỗi lưu** (localStorage đầy/bị chặn): thẻ `--danger-bg` "Không lưu được vào máy này. Hãy xuất file sao lưu ở Cài đặt." **Offline**: không ảnh hưởng, chỉ chip. Sau khi đồng bộ làm đổi dữ liệu đang xem: giữ rule cũ, không vẽ lại khi đang gõ ghi chú.
Gia sư không còn nằm cuối trang: nút "Hỏi gia sư" ở topbar (< 1100) / cột phải (>= 1100) / nút nổi (< 640). Gia sư có ngữ cảnh tuần hiện tại (`ctx()` giữ nguyên).

### 4.2 Lộ trình (`#lo-trinh`, dạng bản đồ)
- Đầu màn: "Bạn đang ở tuần 5. [Vào bài]" và tổng "58 / 93 việc, 62%". Chỉ hiện một con số tiến độ, bỏ khung tên.
- 7 hàng, mỗi hàng là một giai đoạn: tiêu đề "Giai đoạn 2 · Mô hình kiến trúc" + "2 / 5 tuần xong" + mô tả ngắn (`STAGES[k][2]`, ẩn ở < 640). Dưới là lưới ô tuần (giai đoạn 6 có 6 ô, nhiều nhất).
- Ô tuần >= 640px: thẻ 132x72: "T5", tên tuần cắt 2 dòng, "3/6". < 640px: ô vuông 44x44 chỉ số tuần, 6 ô vừa 328px (khoảng cách 8). Tên tuần hiện bằng dòng "xem trước" bên dưới bản đồ khi focus/di chuột (>= 640) và có `aria-label` đầy đủ ("Tuần 5, Sàn và mái, 3 trên 6 việc, đang học").
- 4 trạng thái ô, phân biệt bằng hình chứ không chỉ màu: **xong** (nền `--ok-bg`, dấu tích), **đang học** (viền 3px `--accent`, nhãn "Đang học"), **dở dang** (thanh nhỏ ở đáy ô tô theo tỉ lệ việc đã xong), **chưa làm** (viền `--border-strong`).
- Bấm ô: đặt `S.cur`, chuyển `#hom-nay`. Bàn phím: mũi tên di chuyển giữa ô (roving tabindex, một Tab dừng vào cả bản đồ), Enter mở.
- Trạng thái: không có trống/lỗi. Người mới (0 việc): ô tuần 0 là "đang học", câu "Bắt đầu từ tuần 0".

### 4.3 Tra cứu (`#tra-cuu/...`)
Một ô tìm kiếm cao 48px đầu màn ("Tìm thuật ngữ, mã BEP, điều luật", `Ctrl+K` nhảy vào đây) và nhóm nút phân đoạn "Thuật ngữ (65) | Mã BEP | Pháp lý" (`role="tablist"`, mỗi tab giữ ô tìm riêng và vị trí cuộn riêng).
- **Thuật ngữ:** đếm "12 / 65 thuật ngữ". Lọc nhóm (9 nhóm): chip cuộn ngang >= 640px, ô chọn `<select>` ở < 640 (chip cuộn ngang bị giấu là lỗi cũ). Mỗi mục: thuật ngữ (đậm), tên Việt, giải thích; có nút "Hỏi gia sư về mục này" (mở panel gia sư, điền sẵn câu hỏi, không tự gửi). Trống: "Chưa có thuật ngữ “abc”. Thử bỏ dấu, hoặc hỏi gia sư." (tìm không dấu đã có sẵn).
- **Mã BEP:** `BEP` null và chưa kết nối: thẻ `--surface-2` "Bảng mã BEP chỉ tải được khi app đã kết nối với máy chủ riêng của bạn. [Mở Cài đặt]". Đang tải: 6 dòng khung xương nhấp nháy nhẹ (`aria-busy`). Offline và chưa có bản đã lưu: "Không có mạng. Kết nối mạng một lần để tải bảng mã; sau đó dùng được khi offline." Offline nhưng đã có bản lưu `rrl-bep`: dùng bình thường, kèm "Bản đã lưu trên máy". Lỗi tải (401/mạng/máy chủ): thông báo `--danger-bg` nói rõ nguyên nhân bằng tiếng thường ("Mã riêng không đúng", "Máy chủ không trả lời") + nút "Thử lại". Mã (`.code`) dùng `--accent`, chữ Condensed.
- **Pháp lý:** thứ tự: 4 thẻ "ý nhanh" (`FACTS`), bảng 6 giai đoạn (`LAW`), danh sách nguồn N1-N9 gập trong `<details>` "Nguồn đã đọc". < 640px bảng `LAW` thành thẻ xếp dọc (mỗi dòng bảng một thẻ, 4 nhãn "Nội dung / Bắt buộc? / Căn cứ"), tránh cuộn ngang. Chip N1-N9 trong bài mở đúng nguồn, dòng nguồn được tô `--accent-bg` 2,5 giây (hiện dùng `--redbg`). Dòng "Còn mâu thuẫn giữa các nguồn" giữ nguyên chữ; thêm biểu tượng cảnh báo `--warn` cạnh các mục có chữ "mâu thuẫn" hoặc "cần kiểm tra" (chỉ kiểu hiển thị, không đổi nội dung).

### 4.4 Phát hành (`#phat-hanh`)
Tiêu đề "Kiểm tra trước khi phát hành". Đầu màn: tem lớn **P01** (nháp) / **C01** (phát hành) viền `--brand`, câu "Hồ sơ NP01 đang ở bản nháp P01. Đủ 14 mục sẽ đổi sang bản phát hành C01", thanh "9 / 14". Danh sách 14 mục một cột (hiện 2 cột): từng dòng như dòng việc, >= 44px. Đủ 14: thẻ `--ok-bg` "Đủ 14 mục: hồ sơ NP01 đổi sang bản C01". Cuối trang, tách biệt: nút chữ `--danger` "Bỏ tích cả 14 mục" mở hộp thoại xác nhận trong app (`<dialog>`) "Bản hồ sơ sẽ về P01." với hai nút "Bỏ tích" / "Giữ nguyên" (thay `confirm()`; tiêu điểm vào nút "Giữ nguyên"). Không có trạng thái tải/lỗi; offline không khác.

### 4.5 Cài đặt (`#cai-dat`)
Một cột (tối đa 640), các nhóm xếp theo mức người học hay dùng, mỗi nhóm có h2 và không còn đoạn giải thích dài (gợi ý <= 2 câu, chi tiết kỹ thuật gập vào `<details>` "Chi tiết"):
1. **Giao diện:** 3 nút phân đoạn "Tự động | Sáng | Tối" (thay nút vòng tròn). "Cài app vào máy" nếu cài được.
2. **Nhắc học:** "Giờ nhắc" + công tắc "Nhắc tôi học mỗi ngày" (gộp "Bật nhắc/Tắt" thành một công tắc `role="switch"`), liên kết "Tải lịch nhắc (.ics)". Trạng thái chữ hiện có (`paintRem`) giữ nguyên, nhưng "đã chặn thông báo" hướng dẫn một câu: "Trình duyệt đang chặn thông báo. Bật lại ở biểu tượng ổ khóa cạnh địa chỉ trang."
3. **Đồng bộ và sao lưu:** "Đồng bộ ngay" + dòng "Đồng bộ lần cuối: ..."; "Lưu tiến độ ra file" / "Nạp tiến độ từ file".
4. **Kết nối máy chủ (nâng cao, gập, mặc định đóng khi đã kết nối; mở khi chưa):** "Địa chỉ máy chủ" (bỏ chữ "Worker"; gợi ý "Dạng https://...workers.dev, do người cài đặt app đưa cho bạn"), "Mã riêng", "Chế độ gia sư" với 3 lựa chọn "Cân bằng (khuyên dùng)", "Kỹ nhất, chậm hơn", "Nhanh, rẻ hơn" (giá trị `value` giữ nguyên tên mô hình, tên mô hình in nhỏ phía sau; lựa chọn Opus ghi "cần bật ALLOW_OPUS trong Worker" chuyển vào dòng "Chi tiết"). Nút "Lưu và thử kết nối" (đang thử: nút `disabled` "Đang thử…"; ok: "Kết nối thành công" `--ok`; lỗi: lý do bằng tiếng thường). Nút "Xóa mã khỏi máy này" đổi thành "Ngắt kết nối máy này".
5. **Vùng nguy hiểm** (viền `--danger`): "Xóa hết tiến độ trên máy này" mở `<dialog>` nói rõ "Nên lưu ra file trước" kèm nút "Lưu ra file trước" và "Xóa hết".

### 4.6 Màn nhập mã (`#gate`)
Giữ nền đỏ đậm và logo chữ. Chữ: tiêu đề "Nhập mã để mở app"; mô tả "Mã gồm 48 ký tự, lấy từ người cài đặt app cho bạn (hoặc từ trình quản lý mật khẩu của bạn). Mỗi máy chỉ cần nhập một lần."; trường "Mã riêng" kèm nút "Hiện mã"; nếu `config.js` đã có địa chỉ máy chủ thì không hiện trường địa chỉ (đã có logic `gateApiWrap`), còn không thì đặt trong `<details>` "Địa chỉ máy chủ (chỉ nhập nếu được yêu cầu)". Nút "Mở app" cao 48px. Trạng thái: đang kiểm tra (nút "Đang kiểm tra…" `disabled`, `aria-busy`); mã sai "Mã chưa đúng. Kiểm tra lại: mã phân biệt chữ hoa thường và không có khoảng trắng."; mất mạng "Không có mạng. Lần nhập mã đầu tiên cần mạng để xác nhận."; máy chủ không trả lời "Không kết nối được tới máy chủ. Thử lại sau ít phút, hoặc báo người cài đặt." Thông báo lỗi `role="alert"`, đặt tiêu điểm vào ô mã. Giữ gợi ý "Mới biết AutoCAD..." và liên kết "Bỏ qua, tới bài học" (nút `skip`) hiện đang có.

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
| `--text` / `--surface` | #141414 trên #fff: 18.4 | #ecebe7 trên #1b1c1c: ~14 |
| `--text-2` / `--surface` | #5d5d58 trên #fff: 6.6 (trên `--bg`: 6.4) | #a3a29c trên #1b1c1c: 6.7 |
| `--accent` / `--surface` (liên kết, thuật ngữ) | #1f4e8c: 8.3 | #8db4ee: 8.1 |
| `--on-accent` / `--accent` (nút chính) | #fff trên #1f4e8c: 8.3 | #0b1a2e trên #8db4ee: ~8.2 |
| `--accent` / `--accent-bg` | 7.1 | ~6.5 |
| `--ok` / `--surface` | #1f7a45: 5.3 | #4fc283: ~8 |
| `--warn` / `--warn-bg` | #8a5a00 trên #fdf1d6: 5.2 (trên trắng 5.9) | #f0b84a trên #1b1c1c: ~9.8 |
| `--danger` / `--danger-bg` | #a8200d trên #fbe9e5: 6.3 (trên trắng 7.3) | #ff8a7a trên #1b1c1c: 7.5 |
| `--brand` / `--surface` (tem, logo) | #c8321f: 5.3 | #ff6b55: 6.1 |
| Viền thành phần: `--border-strong` / `--surface` | #8a8984: 3.5 | #6b6c70: 3.3 |

Phát hiện từ giá trị hiện tại: `--ok:#1f8a4c` trên trắng chỉ ~4.4, trượt cho chữ thường, nên đổi sang `#1f7a45`. `--line:#d9d8d2` trên trắng chỉ ~1.4, không đủ cho viền ô nhập, nên tách `--border-strong`. Các số "~" là ước lượng tay; qa-tester phải đo lại bằng công cụ (Chrome DevTools hoặc WebAIM Contrast Checker) và sửa token nếu lệch dưới ngưỡng. Mọi trạng thái hover/active/disabled phải đo lại sau khi viết CSS.

## 6. Cách tách file và danh sách việc

### Tách file (vẫn không build)
CSS tách theo lớp, nạp tuần tự bằng `<link>` (HTTP/2 của Cloudflare Pages xử lý tốt, và từng tệp đều được cache offline):
`css/tokens.css` (biến sáng/tối), `css/base.css` (reset, chữ, focus, a11y), `css/layout.css` (nav, topbar, panel, breakpoint), `css/components.css` (nút, ô nhập, thẻ, chip, hộp thoại, khung xương), `css/screens.css` (riêng từng màn; có thể tách `today.css`, `map.css`...).

JS tách bằng ES module (`<script type="module" src="js/main.js">`, hợp `script-src 'self'`, không cần build; `data.js`, `gloss.js`, `config.js` vẫn là script thường nạp trước và đặt `window.RRL_*` như hiện nay): `js/state.js` (S, SET, persist, merge, `setVal`, tính tiến độ), `js/sync.js` (api, sync, chip mạng), `js/router.js` (hash, tương thích cũ), `js/ui-shell.js` (nav, topbar, panel, tờ kéo, focus), `js/today.js`, `js/map.js`, `js/lookup.js`, `js/release.js`, `js/settings.js`, `js/gate.js`, `js/tutor.js` (hỏi, quiz, thuật ngữ trong panel), `js/reminder.js`, `js/main.js`. Mỗi tệp dưới ~300 dòng, tách phần "tính toán" khỏi phần "vẽ HTML" để dễ thử. Đường dẫn thư mục con cần có trong `SHELL`. Nếu frontend-ui muốn tránh module (ví dụ trình duyệt cũ), dùng IIFE gắn `window.RRL` theo thứ tự `<script defer>`; cả hai đều hợp lệ, chỉ cần nhất quán.

**Bắt buộc khi thêm tệp:** sửa `SHELL` trong `sw.js` (nếu thiếu một tệp thì `cache.addAll` thất bại và app không cài được offline) và tăng `VER` (hiện `rrl-v6`); `_headers` giữ nguyên (không cần dòng mới). Không đưa `style` hoặc `script` nội tuyến mới vào HTML (script bị CSP chặn; style nội tuyến được phép nhưng nên tránh, dùng class). Trước khi tăng `VER` cần nhớ `sw.js` có `Cache-Control: no-cache` nên cập nhật sẽ đến người dùng ở lần mở sau.

### Danh sách việc theo thứ tự
1. **qa-tester (song song, trước khi sửa):** chụp ảnh/ghi hành vi hiện tại ở 360, 900, 1300 (sáng, tối); lập bảng kiểm hồi quy từ mục 1 (dữ liệu, đồng bộ, nhắc học, export/import, offline, CSP không báo lỗi console).
2. **frontend-ui:** `tokens.css` + `base.css` (biến mục 3, focus, kiểu chữ) và đổi tên biến trong `style.css` hiện có; đổi màu theo ánh xạ. Kết quả nhìn được ngay mà chưa đổi bố cục.
3. **frontend-ui:** khung app mới: `index.html` bỏ "tờ bản vẽ" đầu trang, thêm nav (thanh dưới / thanh trái), topbar, router mới có tương thích hash cũ; `sw.js` cập nhật (`SHELL`, `VER`, URL thông báo `./#hom-nay`).
4. **frontend-ui:** màn Hôm nay (4.1) trên dữ liệu có sẵn (`paintWeek` tách thành `today.js`), gồm "Việc tiếp theo" và thẻ "Xong tuần".
5. **frontend-ui:** panel Gia sư + Thuật ngữ (ngăn đè, cột ghim, tờ kéo), thay `#pop` và khung gia sư cuối trang; xử lý focus, `history`, bàn phím ảo.
6. **frontend-ui:** màn Lộ trình bản đồ (4.2).
7. **frontend-ui:** Tra cứu gộp 3 phần (4.3) với các trạng thái BEP.
8. **frontend-ui:** Phát hành (4.4), Cài đặt (4.5), màn nhập mã (4.6), hộp thoại thay `confirm()`.
9. **qa-tester (sau mỗi bước 3-8, rồi tổng thể):** ma trận khung 360x740, 390x844, 640, 900x700, 960, 1100, 1300x800, 1920; sáng/tối; chỉ bàn phím; trình đọc màn hình (NVDA + Chrome, VoiceOver iOS một vòng); zoom 200% và 400%; offline thật (tắt mạng, tải lại, mở app đã cài); đo lại bảng tương phản; thiết bị thật: Chrome Android, Safari iOS (PWA đã thêm vào màn hình chính: thanh dưới + vùng an toàn + bàn phím ảo); thử với/không có Worker (trạng thái chưa kết nối, mã sai, Worker lỗi). Ghi các điểm lệch để frontend-ui sửa.
10. **Cuối:** tăng `VER` lần cuối, kiểm tra cập nhật SW trên máy đã cài bản cũ (không mất `rrl-state`).
