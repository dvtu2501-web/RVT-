# Chia task cho các model

Cập nhật: 2026-12-09 · Bản trên mạng: https://dvtu2501-web.github.io/RVT-/ · Repo: https://github.com/dvtu2501-web/RVT-

## Tình trạng hiện tại

- App tĩnh (HTML/CSS/JS, ES module, không build), khoảng 2.000 dòng. Đưa lên GitHub Pages bằng GitHub Actions (`.github/workflows/pages.yml`).
- Không có máy chủ. Tiến độ lưu trong trình duyệt. Chuyển máy bằng file JSON. Bảng mã BEP (`app/bep-codes.json`) nằm trong `.gitignore`, nạp tay vào trình duyệt.
- Gia sư AI gọi thẳng API Anthropic bằng khóa của người dùng, khóa chỉ lưu trên máy.
- Đã kiểm thử bằng Playwright trên bản tĩnh, API Anthropic được giả lập. **Chưa kiểm tra:** gọi API Anthropic thật, iPhone, thông báo nhắc học khi app đóng, trình đọc màn hình.

## Quy ước

- **Model:** Opus 5.5 (`claude-opus-5-5`), Sonnet 5.5 (`claude-sonnet-5-5`), Haiku 5.5 (`claude-haiku-5-5`), Fable 5.2 (`claude-fable-5-2`).
- **Effort:** low, medium, high, xhigh. Việc mà sai là nguy hiểm thì effort cao; việc cơ học thì model nhẹ.
- Các việc trong cùng một đợt không sửa cùng file nên chạy song song được. Xong đợt nào mới sang đợt sau.
- Khóa API, mật khẩu: bạn tự dán, không gửi cho agent.
- Trạng thái: `[ ]` chưa làm · `[~]` đang làm · `[x]` xong.

## Đợt 1 (chạy song song)

| # | Trạng thái | Việc | Model | Effort | File chạm | Xong khi |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | [x] | **Kiểm chứng nội dung pháp lý**: đối chiếu NĐ 217/2026, NĐ 207/2026, Luật 24/2026/QH16 (nguồn N9 đang ghi "cần kiểm tra lại"), chỗ mâu thuẫn về miễn giấy phép. Có tra web, ghi nguồn | Opus 5.5 | high | `app/data.js` | Mỗi mục pháp lý có nguồn đã đối chiếu; chỗ chưa chắc ghi rõ là chưa chắc |
| 2 | [x] | **Rà soát bảo mật**: khóa API lưu trong trình duyệt, gọi API trực tiếp, CSP, XSS, rủi ro chuỗi cung ứng của workflow (ghim phiên bản actions) | Opus 5.5 | high | `app/js/*`, `app/index.html`, `app/_headers`, `.github/` | Báo cáo lỗi kèm cách sửa; các lỗi chắc chắn đã sửa |
| 3 | [x] | **Đưa bộ kiểm thử vào repo** (`tests/`, Playwright) và chạy trong GitHub Actions trước khi deploy. Hiện bộ QA chỉ nằm trong thư mục tạm | Sonnet 5.5 | medium | `tests/` (mới), `.github/workflows/` | Actions đỏ khi app hỏng, xanh khi ổn |
| 4 | [x] | **Dọn cấu hình**: `.gitattributes` (hết cảnh báo CRLF, cố định LF cho `app/404.html` để mã băm CSP khớp), rà `.gitignore`. Actions đã được nâng và ghim SHA ở việc 2 | Haiku 5.5 | medium | `.gitattributes`, `.github/workflows/`, `.gitignore` | Workflow xanh, không còn cảnh báo |
| 5 | [x] | **Cập nhật `docs/design/`**: vẫn nói về Worker, mã riêng, đồng bộ | Haiku 5.5 | low | `docs/design/*` | Tài liệu khớp bản hiện tại |

Lưu ý: việc 2 và việc 3, 4 cùng đụng `.github/`. Làm 4 trước, hoặc cho việc 2 chỉ ghi đề xuất cho workflow rồi để việc 4 áp dụng.

## Đợt 2 (sau đợt 1)

| # | Trạng thái | Việc | Model | Effort | File chạm | Xong khi |
| --- | --- | --- | --- | --- | --- | --- |
| 6 | [x] | **Gia sư AI**: chất lượng câu trả lời và trắc nghiệm, đếm lượt dùng cục bộ để tránh tốn tiền, xử lý lỗi mạng. Thử API thật do bạn chạy bằng khóa của bạn | Sonnet 5.5 | high | `app/js/tutor.js`, `app/js/settings.js` | Kịch bản thử đạt, có giới hạn chi phí |
| 7 | [x] | **Chạy thử PWA trên Pages thật**: offline sau lần mở đầu, nâng cấp service worker, `404.html` sai đường dẫn ở trang sâu, ảnh chụp cho manifest | Sonnet 5.5 | medium | `app/sw.js`, `app/404.html`, `app/manifest.json` | Mở offline được trên bản thật |
| 8 | [x] | **Chính tả và văn phong** tiếng Việt cho `data.js`, `gloss.js` và chữ giao diện | Haiku 5.5 | low | `app/data.js`, `app/gloss.js`, `app/index.html`, `app/js/*` | Danh sách lỗi đã sửa |

Lưu ý: việc 8 đụng `data.js` như việc 1, nên làm sau việc 1.

## Đợt 3 (cần bạn chọn hướng)

| # | Trạng thái | Việc | Model | Effort | File chạm | Xong khi |
| --- | --- | --- | --- | --- | --- | --- |
| 9 | [x] | **Tính năng học mới** (bạn chọn): ôn tập ngắt quãng, lưu kết quả trắc nghiệm, thống kê tuần, tìm kiếm bài học. Thiết kế rồi viết | Opus 5.5 | high | `app/js/*`, `app/css/*`, `app/index.html` | Tính năng chạy được và có kiểm thử |
| 10 | [x] | **Rà soát chéo toàn dự án** trước khi báo hoàn thành | Fable 5.2 | xhigh | Chỉ đọc | Báo cáo không còn lỗi nghiêm trọng |

Việc 10 dùng model và effort cao nhất nên tốn nhất, chỉ chạy một lần ở cuối.

## Việc phải do bạn làm

- Mở app, nạp `app/bep-codes.json` ở Tra cứu › Mã BEP.
- Tạo khóa API ở https://console.anthropic.com (đặt hạn mức chi tiêu), dán vào Cài đặt › Gia sư AI. Dùng khi thử việc 6.
- Chọn tính năng cho việc 9.
- Thỉnh thoảng bấm Cài đặt › Lưu tiến độ ra file.

## Ghi chú chạy việc

- Mỗi việc giao cho một agent, ghi rõ: file được sửa, file không được sửa, cách kiểm tra, báo cáo cuối gồm đã làm, đã kiểm tra thật, chưa kiểm tra.
- Không commit và không đẩy lên GitHub nếu bạn chưa đồng ý. Đẩy mã có thay đổi trong `app/` sẽ tự deploy lên bản trên mạng.
- Sau mỗi lần sửa `app/`, tăng `VER` trong `app/sw.js` (hiện `rrl-v21`).
