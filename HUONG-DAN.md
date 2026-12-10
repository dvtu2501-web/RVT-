# Hướng dẫn dùng và đưa Revit Residence Lab lên mạng

App chạy hoàn toàn trong trình duyệt, không cần máy chủ. Dữ liệu là file JSON và bộ nhớ của trình duyệt. Có hai cách dùng, chọn một hoặc cả hai.

## Cách 1. Chạy trên máy bạn

1. Bấm đúp `chay-app.bat` (cần Python). Trình duyệt tự mở http://localhost:8765.
2. Muốn tắt, đóng cửa sổ đen của `chay-app.bat`.

Không mở thẳng `index.html` bằng đúp chuột: app dùng ES module nên phải đi qua server.

Khi chạy cách này, file `app/bep-codes.json` (nếu có trên máy) được app tự nạp.

## Cách 2. Đưa lên mạng bằng GitHub Pages

Repo: https://github.com/dvtu2501-web/RVT- · Địa chỉ app: https://dvtu2501-web.github.io/RVT-/

Mỗi lần đẩy mã lên nhánh `main` có thay đổi trong `app/`, GitHub Actions (file `.github/workflows/pages.yml`) tự làm ba việc (workflow cũng chạy khi đổi `tests/`, `package*.json` hay `playwright.config.js`):

1. Kiểm tra: cú pháp JavaScript, danh sách file của service worker, và **chặn nếu có `bep-codes*.json` ở bất kỳ đâu trong repo**.
2. Chạy bộ kiểm thử Playwright. Có bài hỏng thì dừng, không deploy.
3. Đưa thư mục `app/` lên GitHub Pages.

Lần đầu, vào repo › **Settings** › **Pages** › **Source** chọn **GitHub Actions** (nếu chưa được bật sẵn). Xem tiến trình ở thẻ **Actions**.

Sau khi đổi nội dung `app/`, tăng số trong `VER` ở `app/sw.js` (ví dụ `rrl-v9` thành `rrl-v10`) để máy đã cài app nhận bản mới.

## Lần đầu mở app

- **Bảng mã BEP:** bản trên mạng không có bảng mã (đây là tài liệu nội bộ, không đưa lên GitHub). Vào **Tra cứu** › **Mã BEP** › **Nạp bảng mã từ file**, chọn file `bep-codes.json` của bạn. Bảng mã lưu trong trình duyệt của riêng bạn.
- **Gia sư AI (tùy chọn):** tạo khóa API ở https://console.anthropic.com (nên đặt hạn mức chi tiêu hằng tháng), rồi dán vào **Cài đặt** › **Gia sư AI**. Khóa chỉ lưu trên máy bạn. Không dán khóa trên máy dùng chung.
- **Cài thành app:** nút **Cài app vào máy** trong **Cài đặt** (Chrome, Edge). Trên iPhone: Chia sẻ › **Thêm vào Màn hình chính**.

## Tiến độ và chuyển máy

Tiến độ, ghi chú và checklist lưu trong trình duyệt, theo từng địa chỉ và từng trình duyệt: `localhost:8765` và địa chỉ GitHub Pages là hai nơi riêng. Để chuyển hoặc sao lưu: **Cài đặt** › **Lưu tiến độ ra file**, rồi ở nơi mới bấm **Nạp tiến độ từ file** (hai bản được gộp, mục sửa sau thắng). Nên lưu file định kỳ, vì xóa dữ liệu trình duyệt sẽ mất tiến độ.

## Lưu ý bảo mật

- Repo công khai: ai cũng xem được mã và nội dung bài học, từ điển, pháp lý. Không có bí mật nào trong repo.
- `app/bep-codes.json` nằm trong `.gitignore`, không bao giờ được commit. Đừng xóa dòng đó.
- Khóa API Anthropic chỉ nằm trong trình duyệt của bạn. Lộ khóa thì xóa khóa ở console.anthropic.com và tạo khóa mới.

## Khi có sự cố

| Bạn thấy | Làm gì |
| --- | --- |
| Deploy báo đỏ ở thẻ Actions | Mở dòng đỏ để đọc lý do. Thường là lỗi cú pháp JS hoặc có `bep-codes.json` lọt vào `app/` |
| Mở địa chỉ GitHub Pages ra 404 | Chưa bật Pages: Settings › Pages › Source = GitHub Actions, rồi chạy lại workflow |
| Vẫn thấy bản cũ sau khi cập nhật | Chưa tăng `VER` trong `sw.js`, hoặc nhấn Ctrl+Shift+R. Có thể gỡ bản cũ ở F12 › Application › Service Workers › Unregister |
| Gia sư báo "hết tiền" | Nạp thêm ở console.anthropic.com › Billing |
| Gia sư báo khóa sai | Dán lại khóa ở Cài đặt › Gia sư AI |
| Mất tiến độ sau khi xóa dữ liệu trình duyệt | Nạp lại từ file đã lưu |
