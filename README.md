# Revit Residence Lab

App tự học Revit 2027 trong 28 tuần (tuần 0–27, 93 việc) để triển khai hồ sơ thiết kế bản vẽ thi công nhà ở riêng lẻ. Dự án mẫu là NP01, nhà phố 4 tầng 5 × 20 m. App là web PWA, cài được trên Windows, Android và iOS, và dùng được khi mất mạng.

**Dùng và đưa lên mạng:** xem [HUONG-DAN.md](HUONG-DAN.md). App chạy tĩnh, không cần máy chủ.

## Cấu trúc

```
app/                  Trang tĩnh, đưa lên GitHub Pages
  index.html          Khung trang, các màn hình
  css/                tokens (màu, cỡ chữ), bố cục, thành phần, từng màn
  js/                 ES module, không cần build: main, state (lưu và gộp tiến độ), router,
                      today, map, lookup, bep, law, release, tutor (gia sư AI), settings,
                      reminder, net, learn (ôn tập, thống kê), review (màn Ôn tập), search, ...
  data.js             28 tuần, 6 giai đoạn pháp lý, nguồn N1–N11, checklist 14 mục
  gloss.js            Từ điển 65 thuật ngữ cho người mới
  bep-codes.json      Bảng mã BEP, CHỈ có trên máy bạn (nằm trong .gitignore)
  logo*.svg/png       Logo, icon app
  sw.js               Service worker: offline, thông báo nhắc học
  404.html            Trang 404
  _headers            Header bảo mật cho nơi host đọc được file này (GitHub Pages thì dùng thẻ meta CSP trong index.html)
.github/workflows/    pages.yml: kiểm tra, chạy kiểm thử rồi đưa app/ lên GitHub Pages
tests/                Kiểm thử Playwright (*.spec.js), máy chủ tĩnh server.js, fixtures/ (bảng mã BEP giả)
docs/design/          Đề xuất và đặc tả thiết kế
chay-app.bat          Chạy app trên máy bằng một cú bấm đúp
```

## Bảo mật

- Không có máy chủ và không có bí mật trong repo.
- Bảng mã BEP là tài liệu nội bộ: không commit, workflow chặn nếu nó lọt vào `app/`. Mỗi người tự nạp file vào trình duyệt của mình.
- Gia sư AI dùng khóa API của chính bạn, dán ở Cài đặt, chỉ lưu trong trình duyệt và chỉ gửi tới api.anthropic.com. Chỉ nên dùng trên máy cá nhân.
- CSP chỉ cho phép script của app, font Google và kết nối tới api.anthropic.com.

## Tính năng học

- **Hôm nay:** tuần đang học, tích việc, ghi chú theo tuần, thẻ Ôn tập khi có câu đến hạn.
- **Gia sư AI và trắc nghiệm:** hỏi đáp và bộ 3 câu trắc nghiệm theo tuần (khóa API của bạn). Câu đã làm được lưu lại.
- **Ôn tập ngắt quãng** (`#on-tap`): hỏi lại câu trắc nghiệm đã làm theo lịch 1, 3, 7, 14, 30 ngày; sai thì hỏi lại ngày mai. Không gọi API, chạy cả khi mất mạng.
- **Thống kê 7 ngày** ở Lộ trình: việc đã xong, ngày học và chuỗi ngày, tỉ lệ trả lời đúng, số câu cần ôn.
- **Tìm bài học** ở Tra cứu (tab Bài học, `Ctrl+K`): tìm trong 28 tuần, thuật ngữ và pháp lý, có dấu hay không dấu đều được.

## Tiến độ

Luôn lưu trên máy (localStorage), gồm cả câu trắc nghiệm đã làm (tối đa 300 câu). Chuyển máy hoặc sao lưu bằng "Lưu tiến độ ra file" và "Nạp tiến độ từ file" trong Cài đặt; hai bản được gộp theo dấu thời gian từng mục.

## Chạy thử trên máy

Bấm đúp `chay-app.bat` (cần Python), hoặc chạy tay:

```powershell
python -m http.server 8765 --bind 127.0.0.1 -d app
```

Mở http://localhost:8765.

## Kiểm thử

Bộ kiểm thử tự động dùng Playwright (Chromium), phục vụ `app/` dưới `/RVT-/` giống GitHub Pages, không gọi mạng ngoài (phông và api.anthropic.com đều bị chặn, thay bằng bản giả). Cần Node 24.

```powershell
npm ci                              # lần đầu (hoặc npm install)
npx playwright install chromium     # lần đầu
npm test
```

Nếu không tải được Chromium, dùng Edge có sẵn trên máy: đặt biến môi trường `PW_CHANNEL=msedge` rồi chạy `npm test`. CI luôn dùng Chromium và chạy bộ kiểm thử trước khi deploy. Khi lỗi, báo cáo HTML nằm trong artifact `playwright-report`.
