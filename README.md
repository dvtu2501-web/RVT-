# Revit Residence Lab

App tự học Revit 2027 trong 28 tuần (tuần 0–27, 93 việc) để triển khai hồ sơ thiết kế bản vẽ thi công nhà ở riêng lẻ. Dự án mẫu là NP01, nhà phố 4 tầng 5 × 20 m. App là web PWA, cài được trên Windows, Android và iOS, và dùng được khi mất mạng.

**Đưa lên mạng:** xem [HUONG-DAN.md](HUONG-DAN.md).

## Cấu trúc

```
app/                  Trang tĩnh, deploy lên Cloudflare Pages
  index.html          Khung trang, các màn hình
  css/                tokens (màu, cỡ chữ), bố cục, thành phần, từng màn
  js/                 ES module, không cần build: main (khởi động), state (lưu và gộp tiến độ),
                      sync (Worker), router, today, map, lookup, bep, law, release,
                      tutor (gia sư AI), settings, gate (nhập mã), reminder, ...
  data.js             28 tuần, 6 giai đoạn pháp lý, nguồn N1–N9, checklist 14 mục
  gloss.js            Từ điển 65 thuật ngữ cho người mới
  logo*.svg/png       Logo, icon app, màn hình nhập mã
  config.js           Địa chỉ Worker mặc định (không chứa bí mật)
  sw.js               Service worker: offline, đồng bộ nền, thông báo nhắc học
  404.html            Trang 404 thật (để file không có, ví dụ bep-codes.json, báo 404)
  _headers            Header bảo mật cho Cloudflare Pages
worker/               Cloudflare Worker
  worker.js           /ai (proxy Claude), /sync và /bep (KV), /health
  bep-codes.json      Bảng mã BEP: dán vào KV, khóa "bep"
  wrangler.toml       Chỉ cần khi deploy bằng dòng lệnh
```

## Bảo mật

- Khóa Anthropic chỉ nằm trong secret `ANTHROPIC_API_KEY` của Worker, không có trong code chạy trên trình duyệt.
- App gọi Worker bằng mã riêng (`APP_TOKEN`). Mã này lưu trong trình duyệt của từng máy bạn dùng.
- Worker chỉ nhận yêu cầu từ địa chỉ app (`ALLOWED_ORIGIN`), chặn model lạ, giới hạn độ dài câu hỏi và số lượt AI mỗi ngày.
- Bảng mã BEP nằm trong KV, chỉ tải được bằng mã riêng.
- Màn hình đầu tiên yêu cầu mã riêng. Các file tĩnh khác (lộ trình, từ điển, pháp lý) vẫn công khai với ai biết địa chỉ app, vì không dùng Cloudflare Access.

## Đồng bộ

Tiến độ luôn lưu trên máy trước. Khi có mạng, app gửi lên `PUT /sync`. Worker gộp bản gửi lên với bản trong KV theo dấu thời gian của từng việc, ghi chú và mục checklist, rồi trả bản đã gộp về. Vì vậy học trên hai máy cùng lúc cũng không mất dữ liệu.

## Chạy thử trên máy

**Cách nhanh:** bấm đúp `chay-app.bat` (cần Python). Không mở thẳng `index.html` bằng đúp chuột: app dùng ES module nên phải chạy qua server.

Hoặc chạy tay:

```powershell
python -m http.server 8765 -d app
```

Mở http://localhost:8765. Gia sư AI và đồng bộ cần Worker đã deploy, hoặc chạy `npx wrangler dev` trong thư mục `worker`. Khi chạy Worker cục bộ, thêm `http://localhost:8765` vào `ALLOWED_ORIGIN`.
