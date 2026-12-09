# Hướng dẫn deploy Revit Residence Lab lên Cloudflare

Làm hoàn toàn trên trang web Cloudflare, không cần cài gì. Mỗi bước ghi **Bấm** (làm gì, ở đâu) và **Kết quả đúng** (thấy gì là được).

> **Bạn tự làm** mọi chỗ cần mật khẩu, khóa API, mã riêng hoặc thẻ thanh toán. Đừng gửi những thứ đó cho ai, kể cả Claude.
>
> Tên nút trên Cloudflare đôi khi đổi chút ít. Nếu không thấy đúng chữ, tìm nút gần nghĩa nhất ở cùng vị trí.

**Sau khi xong, bạn có:**

- **App:** `https://revit-residence-lab.pages.dev`. Màn hình đầu tiên đòi mã riêng.
- **Worker:** `https://rrl-api.<tên-bạn>.workers.dev`. Worker giữ khóa Anthropic, tiến độ và bảng mã BEP.

**Các file trong thư mục dự án:**

| Thư mục, file | Dùng để | Đưa lên đâu |
| --- | --- | --- |
| `app/` | Giao diện app | Cloudflare Pages (bước 12) |
| `worker/worker.js` | Code máy chủ | Dán vào Worker (bước 7) |
| `worker/bep-codes.json` | Bảng mã BEP | Dán vào KV (bước 5). **Không** nằm trong `app/`, nên không bao giờ lên Pages |

---

## Phần A. Chuẩn bị (làm trên máy của bạn)

**1. Tạo khóa API Anthropic**

- **Bấm:** vào https://console.anthropic.com, đăng nhập, chọn **API Keys** › **Create Key**, đặt tên `revit-residence-lab`.
- **Kết quả đúng:** hiện một chuỗi bắt đầu bằng `sk-ant-`. Chép ngay vào trình quản lý mật khẩu, vì khóa chỉ hiện một lần.
- **Nên làm thêm:** vào **Settings › Limits** đặt hạn mức chi tiêu mỗi tháng.

**2. Tạo mã riêng (APP_TOKEN)**

- **Bấm:** mở PowerShell, dán lệnh dưới rồi nhấn Enter:

  ```powershell
  -join ((48..57)+(65..90)+(97..122) | Get-Random -Count 48 | ForEach-Object {[char]$_})
  ```

- **Kết quả đúng:** một dòng 48 ký tự gồm chữ và số. Chép vào trình quản lý mật khẩu. Đây là "mã riêng" để mở app.

---

## Phần B. Tài khoản Cloudflare

**3. Tạo tài khoản**

- **Bấm:** vào https://dash.cloudflare.com/sign-up, nhập email, tự đặt mật khẩu, bấm **Sign up**. Mở hộp thư và bấm link xác minh.
- **Kết quả đúng:** vào được trang tổng quan của Cloudflare (Account Home). Nếu Cloudflare hỏi thêm tên miền, bấm bỏ qua.
- **Nên làm thêm:** bật xác thực 2 lớp ở ảnh đại diện góc phải › **Profile** › **Authentication**.

---

## Phần C. KV: nơi lưu tiến độ và bảng mã BEP

**4. Tạo KV**

- **Bấm:** menu trái **Storage & Databases** › **KV** (hoặc **Workers & Pages** › **KV**) › **Create** (hoặc **Create instance**). Đặt tên `RRL_KV`, bấm **Create**.
- **Kết quả đúng:** danh sách có một dòng `RRL_KV`.

**5. Nạp bảng mã BEP vào KV**

- **Bấm:**
  1. Bấm vào `RRL_KV`, chọn thẻ **KV Pairs**.
  2. Ô **Key** gõ `bep`.
  3. Ô **Value**: mở file `worker/bep-codes.json` (nằm ngoài thư mục `app/`) bằng Notepad, chọn hết bằng Ctrl+A, chép bằng Ctrl+C, rồi dán vào ô.
  4. Bấm **Add entry**.
- **Kết quả đúng:** bảng có dòng key `bep`, value bắt đầu bằng `{"source": "BEP Archivina…`.

---

## Phần D. Worker: máy chủ nhỏ của bạn

**6. Tạo Worker**

- **Bấm:** menu trái **Workers & Pages** › **Create** › **Create Worker** (hoặc **Start with Hello World**). Đặt tên `rrl-api`, bấm **Deploy**.
  - Lần đầu, Cloudflare hỏi tên miền phụ `*.workers.dev`: chọn một tên, ví dụ tên bạn viết liền không dấu.
- **Kết quả đúng:** trang báo "Success". Có địa chỉ dạng `https://rrl-api.<tên-bạn>.workers.dev`; ghi địa chỉ này lại.

**7. Dán code Worker**

- **Bấm:**
  1. Bấm **Edit code**.
  2. Trong khung code bên trái, xóa hết code mẫu.
  3. Mở `worker/worker.js` bằng Notepad, chép toàn bộ rồi dán vào.
  4. Bấm **Deploy** ở góc phải trên.
- **Kết quả đúng:** thông báo "Deployed" và không có chữ đỏ báo lỗi.

**8. Thêm khóa và biến**

- **Bấm:** quay lại trang Worker `rrl-api` › **Settings** › **Variables and Secrets** › **Add**. Thêm lần lượt 4 dòng:

  | Type | Variable name | Value |
  | --- | --- | --- |
  | **Secret** | `ANTHROPIC_API_KEY` | khóa ở bước 1 (bạn tự dán) |
  | **Secret** | `APP_TOKEN` | mã riêng ở bước 2 (bạn tự dán) |
  | Text | `DAILY_AI_LIMIT` | `100` (số lần hỏi gia sư tối đa mỗi ngày) |
  | Text | `ALLOWED_ORIGIN` | `https://revit-residence-lab.pages.dev` (sửa lại ở bước 13 nếu địa chỉ khác) |

  Bấm **Deploy** (hoặc **Save and deploy**).
- **Kết quả đúng:** hai secret hiện giá trị là "Value encrypted"; hai dòng Text hiện đúng giá trị.
- **Không bắt buộc (thêm nếu cần):**
  - `AI_PER_MINUTE` (Text): số lần hỏi tối đa mỗi phút. Bỏ trống thì là 10.
  - `ALLOW_OPUS` (Text) = `1`: mới cho dùng Claude Opus, loại đắt nhất. Không thêm thì app chọn Opus sẽ tự dùng Sonnet.

**9. Gắn KV vào Worker**

- **Bấm:** **Settings** › **Bindings** › **Add** › **KV namespace**. Đặt **Variable name** là `RRL_KV`, ô **KV namespace** chọn `RRL_KV`, rồi bấm **Deploy** hoặc **Save**.
- **Kết quả đúng:** mục Bindings có dòng `RRL_KV` với loại KV namespace.

**10. Kiểm tra Worker**

- **Bấm:** mở trình duyệt, vào `https://rrl-api.<tên-bạn>.workers.dev/health`.
- **Kết quả đúng:** hiện dòng chữ

  ```json
  {"ok":true,"ai":true,"token":true,"kv":true,"bep":true,"origins":1}
  ```

  Nếu có ô nào `false`:

  | Ô `false` | Xem lại |
  | --- | --- |
  | `ai` | bước 8, secret `ANTHROPIC_API_KEY` |
  | `token` | bước 8, mã riêng phải dài ít nhất 32 ký tự |
  | `kv` | bước 9 |
  | `bep` | bước 5 |

---

## Phần E. App lên Cloudflare Pages

**11. (Tùy chọn) Điền sẵn địa chỉ Worker**

- **Bấm:** mở `app/config.js` bằng Notepad, sửa thành `api: "https://rrl-api.<tên-bạn>.workers.dev"`, rồi lưu.
- **Kết quả đúng:** màn hình đầu của app chỉ còn hỏi mã riêng. Không bao giờ ghi khóa hay mã riêng vào file này.

**12. Đưa app lên Pages**

- **Bấm:**
  1. Menu trái **Workers & Pages** › **Create**, chuyển sang thẻ **Pages** (hoặc bấm dòng "Looking to deploy Pages?").
  2. Chọn **Upload assets** (hoặc **Use direct upload**). Đặt tên dự án `revit-residence-lab`, bấm **Create project**.
  3. Kéo **thư mục `app`** vào ô tải lên. Chỉ kéo thư mục `app`, không kéo cả thư mục dự án.
  4. Bấm **Deploy site**.
- **Kết quả đúng:** danh sách file tải lên có `index.html`, `404.html`, `_headers`, `sw.js`, `gloss.js`, các file `logo…`. **Không** có file `bep-codes.json`. Cloudflare báo địa chỉ, thường là `https://revit-residence-lab.pages.dev`.

**13. Cho Worker nhận yêu cầu từ app**

- **Bấm:** Worker `rrl-api` › **Settings** › **Variables and Secrets**. Sửa `ALLOWED_ORIGIN` cho đúng địa chỉ ở bước 12: có `https://`, không có `/` ở cuối. Bấm **Deploy**.
- **Kết quả đúng:** giá trị mới hiện trong danh sách. Mở lại `/health` vẫn thấy `"origins":1`.

---

## Phần F. Kiểm tra bảo mật sau khi deploy

Làm trong **cửa sổ ẩn danh** (Ctrl+Shift+N) để trình duyệt không dùng bản đã lưu.

**14. Bảng mã BEP không nằm trên Pages**

- **Bấm:** mở `https://revit-residence-lab.pages.dev/bep-codes.json`. Thử thêm `…/worker/bep-codes.json`.
- **Kết quả đúng:** cả hai hiện trang đỏ "404 · Không tìm thấy trang này". Nếu thấy nội dung bảng mã, xóa bản deploy đó ngay ở dự án Pages › **Deployments**, rồi làm lại bước 12 với đúng thư mục `app`.

**15. Worker đủ cấu hình**

- **Bấm:** mở `https://rrl-api.<tên-bạn>.workers.dev/health`.
- **Kết quả đúng:** có `"bep":true`, các ô còn lại cũng `true`.

**16. Không có mã riêng thì không lấy được bảng mã**

- **Bấm:** mở `https://rrl-api.<tên-bạn>.workers.dev/bep`.
- **Kết quả đúng:** hiện `{"error":"unauthorized"}`. Trong DevTools (F12) › **Network**, dòng `bep` có Status **401**. Nếu thấy bảng mã, xem lại bước 7: có thể bạn dán nhầm bản code cũ.

---

## Phần G. Dùng app trên từng máy

**17. Mở app lần đầu**

- **Bấm:**
  1. Mở địa chỉ app.
  2. Ở màn hình đỏ có logo, nhập địa chỉ Worker (nếu bỏ qua bước 11) và mã riêng.
  3. Bấm **Mở app**.
- **Kết quả đúng:** vào được màn **Hôm nay**, góc dưới hiện "Đã mở app. Máy này sẽ nhớ mã."
  - Sai mã: app báo "Mã riêng không đúng".
  - Lỗi "Không gọi được Worker": xem lại bước 13.

**18. Cài thành app**

- **Bấm:**
  - **Windows, Android (Chrome, Edge):** nút **Cài app vào máy** ở mục **Cài đặt** (có thể phải chờ vài giây sau lần mở đầu).
  - **iPhone, iPad (Safari):** nút Chia sẻ › **Thêm vào Màn hình chính**.
- **Kết quả đúng:** màn hình chính có icon đỏ hình nhà phấn trắng. Mở icon thì app chạy toàn màn hình, thanh trên màu đỏ đậm.

---

## Cập nhật về sau

| Muốn đổi | Làm thế nào |
| --- | --- |
| Bảng mã BEP | Sửa `worker/bep-codes.json`, rồi vào KV `RRL_KV` › dòng `bep` › **Edit**, dán nội dung mới. Không cần deploy lại. |
| Từ điển, bài học | Sửa `app/gloss.js` hoặc `app/data.js` (code giao diện nằm trong `app/js/` và `app/css/`). Tăng số trong `VER` ở `app/sw.js` (ví dụ `rrl-v8` thành `rrl-v9`). Rồi vào dự án Pages › **Create deployment** và kéo lại thư mục `app`. |
| Code Worker | Worker › **Edit code**, dán bản mới của `worker/worker.js`, rồi **Deploy**. |
| Lộ mã riêng, quên mã, mất điện thoại | Tạo mã mới (bước 2), sửa secret `APP_TOKEN` (bước 8). Các máy cũ sẽ tự hiện màn hình nhập mã; nhập mã mới là xong. Tiến độ không mất. |
| Lộ khóa Anthropic | Xóa khóa đó ở console.anthropic.com, tạo khóa mới, rồi sửa secret `ANTHROPIC_API_KEY`. |

## Khi có sự cố

| Bạn thấy | Làm gì |
| --- | --- |
| "Máy chủ (Worker) không trả lời" | Mở `…workers.dev/health`. Không mở được thì vào Worker › **Deployments** › **Rollback** về bản trước, hoặc dán lại `worker.js` rồi **Deploy**. Tiến độ vẫn lưu trên máy. |
| "Cloudflare đã hết lượt lưu miễn phí" | Chờ tới sau 7 giờ sáng hôm sau, app tự đồng bộ tiếp. Gia sư AI vẫn dùng được. |
| "Khóa API Claude đã hết tiền" | Bạn tự vào console.anthropic.com › **Billing** để nạp. Không cần sửa Worker. |
| "Khóa API Claude sai hoặc đã bị xóa" | Tạo khóa mới, sửa secret `ANTHROPIC_API_KEY` (bước 8). |
| "Đã dùng hết … lượt hỏi gia sư hôm nay" | Hỏi tiếp sau 0 giờ, hoặc tăng `DAILY_AI_LIMIT`. |
| iPhone hỏi lại mã sau nhiều ngày không mở | Safari tự xóa dữ liệu trang web ít dùng. Nhập lại mã, tiến độ tải về từ Worker. Cài app ra màn hình chính (bước 18) để tránh. |

Đừng nhập mã riêng trên máy công cộng. Nếu lỡ nhập, bấm Cài đặt › **Kết nối máy chủ (nâng cao)** › **Ngắt kết nối máy này** trước khi rời máy.

**Giới hạn cần biết:**

- Không dùng Cloudflare Access, nên ai biết địa chỉ app vẫn tải được lộ trình, từ điển, trang pháp lý và vài tên mẫu (ví dụ `WA_M15-CAH90-M15`) trong bài học.
- Bảng mã BEP đầy đủ, gia sư AI và tiến độ đồng bộ thì cần mã riêng mới dùng được.

**Git:** thư mục dự án đã dùng git (chưa có remote). File `.gitignore` đã liệt kê `bep-codes.json`, các file khóa và `.claude/settings.local.json`, nên các file đó không bị commit.

---

## Checklist sau khi deploy (tích khi xong)

Làm trên app thật, sau bước 17.

- [ ] **Logo:**
  - Tab trình duyệt có favicon đỏ hình nhà.
  - Đầu trang có logo cạnh chữ "Revit Residence Lab".
  - Màn hình nhập mã có logo kèm tên trên nền đỏ.
  - Icon cài trên điện thoại là logo đỏ.
- [ ] **Từ điển:**
  - Mục **Tra cứu** › tab **Thuật ngữ (65)** hiện đủ 65 thuật ngữ, chia 9 nhóm từ Cơ bản đến Hồ sơ.
  - Gõ `khung ten` (không dấu) ra **Title Block**.
  - Chọn nhóm "Hồ sơ" chỉ còn 8 thuật ngữ.
- [ ] **Gạch chân thuật ngữ:**
  - Mở tuần 1: có dòng "Mới bắt đầu với Revit? Chạm vào chữ gạch chấm để xem nghĩa."
  - Các chữ View, Category, Family… có gạch chân chấm, mỗi chữ chỉ một lần.
  - Chạm vào thì nghĩa hiện ở ngăn **Thuật ngữ** (cột phải hoặc ngăn đè); phím **Esc** đóng ngăn.
  - Tuần 4 không còn dòng nhắc.
- [ ] **Gia sư AI:**
  - Ở tuần 2, hỏi "Level là gì?": câu trả lời bằng lời thường, có dạng "Level (cao độ tầng)", có so sánh với AutoCAD.
  - Bấm **Tạo 3 câu trắc nghiệm**: ra 3 câu, chọn đáp án thì hiện giải thích và điểm.
- [ ] **Bảng mã BEP:**
  - **Tra cứu** › tab **Mã BEP** hiện 6 nhóm; gõ `thạch cao` hoặc `thach cao` ra PAL và CG.
  - Bước 14 báo 404, bước 16 báo 401.
  - Vào Cài đặt › **Kết nối máy chủ (nâng cao)** › **Ngắt kết nối máy này** thì app quay lại màn hình nhập mã và tab Mã BEP không còn bảng.
- [ ] **Đồng bộ:**
  - Trên máy A, tích một việc và viết một ghi chú.
  - Trên máy B, mở app (đã nhập mã) và bấm Cài đặt › **Đồng bộ ngay**: việc và ghi chú đó hiện ra.
  - Tắt mạng máy B rồi tích thêm một việc: góc trên báo "Không có mạng" (khổ rộng ghi "Không có mạng, tiến độ vẫn lưu trên máy"). Bật mạng lại thì báo "Đã đồng bộ".
