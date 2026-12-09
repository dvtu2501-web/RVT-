# Rà soát bảo mật Revit Residence Lab

Ngày rà soát: 09/12/2026. Phạm vi: mã trong `app/`, `.github/workflows/pages.yml`, `.gitignore`, lịch sử git. Bản đang chạy: https://dvtu2501-web.github.io/RVT-/ (GitHub Pages, không có máy chủ).

Mức độ: **Cao** (lộ khóa hoặc chạy mã lạ ngay), **Trung bình** (cần thêm một điều kiện mới khai thác được), **Thấp** (tác động nhỏ, hoặc là lớp phòng thủ thêm), **Thông tin** (ghi nhận, không cần sửa).

Kết luận ngắn: không có lỗi mức Cao. Khóa API không lọt vào log, URL, cache, file xuất hay Referer, và chỉ gửi tới `api.anthropic.com`. Mọi chỗ ghi HTML đều thoát ký tự. Bảng mã BEP chưa từng vào git. Đã sửa 9 điểm (CI, nhập file, CSP, 404, lời báo cho người dùng, service worker). Còn 2 điểm cần chủ dự án quyết định: origin `github.io` dùng chung, và khóa API lưu dạng rõ trong trình duyệt.

---

## A. Các điểm đã sửa

### A1. Chuỗi cung ứng CI: action không ghim, quyền rộng, token nằm lại trên runner. Mức Trung bình. ĐÃ SỬA

- **Mô tả.** Workflow dùng tag trôi (`actions/checkout@v4`...), ai kiểm soát tag là đổi được mã chạy trong lần deploy. Quyền `pages: write` và `id-token: write` khai báo ở cấp workflow, nên cả job `check` (chỉ chạy kiểm tra) cũng có. `actions/checkout` mặc định ghi token vào `.git/config` cho các bước sau. Các bản v4/v5/v3 chạy Node 20, gây cảnh báo "Node.js 20 is deprecated".
- **Kịch bản.** Một action bị chiếm tag (đã xảy ra ngoài đời với tj-actions/changed-files, 2025) đọc token hoặc xin OIDC token, rồi đẩy bản trang giả lên `dvtu2501-web.github.io/RVT-/`. Trang giả đó đọc được khóa API trong localStorage của mọi học viên.
- **Đã làm.** `permissions: {}` ở cấp workflow. Job `check` chỉ có `contents: read`; job `deploy` có `contents: read, pages: write, id-token: write`. `persist-credentials: false` cho cả hai lần checkout. Mọi action ghim theo commit SHA đầy đủ, dùng bản mới nhất tra bằng `gh api` ngày 09/12/2026, cả 5 bản đều `using: node24`:

  | Action | Bản | SHA |
  |---|---|---|
  | actions/checkout | v7.0.1 | 3d3c42e5aac5ba805825da76410c181273ba90b1 |
  | actions/setup-node | v7.2.0 | 8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce |
  | actions/configure-pages | v6.0.0 | 45bfe0192ca1faeb007ade9deae92b16b8254a0d |
  | actions/upload-pages-artifact | v5.0.0 (bên trong ghim upload-artifact v7.0.0 theo SHA, Node 24) | fc324d3547104276b827a68afc52ff2a11cc49c9 |
  | actions/deploy-pages | v5.0.1 | 368f82528645a54fb793d4d04e342629a3f51346 |

  Bước chặn BEP mở rộng: tìm trong cả repo (trừ `.git`), không phân biệt hoa thường, mọi tên `bep-codes*.json`. Ba bước kiểm tra cũ giữ nguyên.
- **File.** `.github/workflows/pages.yml:12, 24-29, 36-41, 59-75`.
- **Lưu ý.** Bản `upload-pages-artifact` từ v4 trở đi bỏ qua file bắt đầu bằng dấu chấm. Trong `app/` không có file nào như vậy, nên không ảnh hưởng.

### A2. Nhập file tiến độ: không giới hạn kích thước, nhận mã mục bất kỳ, gộp dở dang khi gặp khóa lạ. Mức Trung bình. ĐÃ SỬA

- **Mô tả.** (1) Không giới hạn kích thước: chọn nhầm một file JSON vài trăm MB là `file.text()` và `JSON.parse` treo hoặc làm sập tab. (2) Mã mục chỉ được kiểm tra độ dài ≤ 40 và không thuộc `__proto__/constructor/prototype`, nên file lạ ghi được hàng nghìn khóa rác vào localStorage (cho tới khi đầy bộ nhớ, lúc đó app không lưu được tiến độ). (3) Loại mục tra bằng `{d:...,r:...}[kind]`. Với khóa `constructor:x`, `toString:x` hay `__proto__:x`, biểu thức này trả về thuộc tính kế thừa của Object (giá trị truthy), nên mục đi qua bước kiểm tra. Đến bước ghi, `S[Object]` không tồn tại và ném TypeError *sau khi đã ghi một phần mục vào bộ nhớ*, trái với cam kết "kiểm tra hết rồi mới ghi" ở chú thích; lần lưu sau sẽ ghi phần dở dang đó xuống. (4) Khóa `cur:xxx` được nhận như `cur` và để lại khóa rác trong `S.t`. (5) Ghi chú kiểu object có `toString` lạ làm `String(v)` ném lỗi.
- **Không có** prototype pollution toàn cục: `JSON.parse` tạo `__proto__` là thuộc tính riêng, không đổi `Object.prototype`. Bài thử xác nhận `({}).polluted` vẫn là `undefined`.
- **Kịch bản.** Người khác gửi "file tiến độ" độc hoặc hỏng. Người dùng nạp vào và mất tiến độ đang có hoặc làm đầy bộ nhớ. Không chạy được mã.
- **Đã làm.** Chặn file lớn hơn 5 MB trước khi đọc. Chỗ 5 MB có dư: file thật thường vài chục KB, tối đa khoảng 2 MB khi cả 28 ghi chú dài hết cỡ 20.000 ký tự. Mã mục phải đúng dạng app tự sinh: `d:<tuần>-<việc>` trong phạm vi dữ liệu, `r:<0..13>`, `n:<0..27>`, `day:20YY-MM-DD`, và đúng chữ `cur`. Tra loại bằng `Object.hasOwn`. Ghi chú chỉ nhận chuỗi.
- **File.** `app/js/state.js:52-80`, `app/js/settings.js:22-23, 62`.

### A3. CSP thừa và thiếu, Referrer-Policy không có tác dụng trên GitHub Pages. Mức Thấp. ĐÃ SỬA

- **Mô tả.** GitHub Pages không gửi header tùy chỉnh, nên thẻ meta CSP là lớp chính. Thẻ meta có `style-src 'unsafe-inline'`, `img-src data:` (không dùng tới) và `base-uri 'self'`, và thiếu `object-src 'none'`. `Referrer-Policy: no-referrer` chỉ có trong `_headers` (file của Cloudflare Pages), GitHub Pages bỏ qua.
- **Kịch bản.** Nếu sau này có một chỗ quên thoát HTML, `'unsafe-inline'` cho style mở đường chèn CSS (phủ giao diện giả, đọc dữ liệu qua selector). Lỗ này nhỏ, nhưng bịt được.
- **Đã làm.** Chỉ có 2 chỗ cần style nội tuyến: thanh tiến độ ở Hôm nay và ở Lộ trình. Hai chỗ này chuyển sang `data-pct`, độ rộng đặt qua CSSOM (`fillBars`). Nhờ vậy bỏ được `'unsafe-inline'`. CSP mới:
  `default-src 'self'; base-uri 'none'; object-src 'none'; form-action 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self'; connect-src 'self' https://api.anthropic.com; manifest-src 'self'; worker-src 'self'`.
  Thêm `<meta name="referrer" content="no-referrer">`. `_headers` đồng bộ theo.
- **File.** `app/index.html:5-6`, `app/_headers:6`, `app/js/util.js:10-11`, `app/js/today.js:25, 54, 62`, `app/js/map.js:16, 33`.

### A4. Trang 404.html không có CSP. Mức Thấp. ĐÃ SỬA

- **Mô tả.** GitHub Pages trả `404.html` cho mọi đường dẫn không có thật dưới `/RVT-/`, nhưng trang này không có CSP. Hiện trang không có script nên chưa khai thác được. CSP chặn trước, phòng khi sau này có người thêm script.
- **Đã làm.** Thêm CSP `default-src 'none'` và cho khối `<style>` chạy bằng mã băm sha256. Có hai mã băm: bản xuống dòng LF (git lưu LF, GitHub phục vụ LF) và bản CRLF (bản checkout trên Windows, do `core.autocrlf=true`). Thêm `referrer no-referrer`. `_headers` cũng thêm hai mã băm này, để trên Cloudflare header CSP không chặn style của 404.
- **Khi sửa CSS của 404.html** phải tính lại mã băm, nếu không trang mất màu (nội dung vẫn hiện). Lệnh tính lại:
  `python -c "import re,hashlib,base64;m=re.search(r'<style>(.*?)</style>',open('app/404.html',encoding='utf-8',newline='').read(),re.S).group(1).replace('\r\n','\n');[print(base64.b64encode(hashlib.sha256(v.encode()).digest()).decode()) for v in (m,m.replace('\n','\r\n'))]"`
- **File.** `app/404.html:5-7`, `app/_headers:6`.

### A5. Cài đặt nói "không gửi dữ liệu đi đâu cả", nhưng gia sư gửi ghi chú và bảng mã BEP tới Anthropic. Mức Thấp. ĐÃ SỬA

- **Mô tả.** Mỗi câu hỏi gia sư (cả hỏi đáp lẫn trắc nghiệm) gửi kèm nội dung tuần đang học, ghi chú tuần đó (tối đa 1.500 ký tự) và toàn bộ bảng mã BEP nếu đã nạp (`tutor.js:20`, `bep.js:20-26`, `tutor.js:42`). Đây là chủ đích của thiết kế, nhưng Cài đặt lại ghi "không gửi dữ liệu đi đâu cả" và mục Bảng mã BEP không nhắc chuyện bảng mã được gửi đi. Người dùng không biết tài liệu nội bộ rời khỏi máy.
- **Đã làm.** Sửa câu ở mục Sao lưu. Thêm đoạn ở mục Gia sư AI, ghi rõ những gì được gửi, cảnh báo tiện ích trình duyệt đọc được khóa, và nhắc Xóa khóa cùng thu hồi ở console.anthropic.com khi nghi lộ. Thêm câu ở mục Bảng mã BEP: toàn bộ bảng mã được gửi kèm mỗi câu hỏi tới Anthropic; tài liệu không được phép gửi ra ngoài thì đừng nạp, hoặc đừng dùng gia sư. Lời cảnh báo máy dùng chung đã có sẵn từ trước.
- **File.** `app/index.html:152, 164, 174`.

### A6. Bảng mã BEP tối đa 256 KB và được gửi kèm mọi câu hỏi. Mức Thấp. ĐÃ SỬA

- **Mô tả.** Bảng mã thật khoảng 1,7 KB. Giới hạn 256 KB nghĩa là một file "bảng mã" người khác gửi có thể làm mỗi câu hỏi tốn hàng chục nghìn token tiền của người dùng. Phần thừa ra đó cũng là chỗ để giấu lời dặn cho AI (prompt injection). Bảng mã `bep-codes.json` cạnh `index.html` (khi chạy cục bộ) thì hoàn toàn không bị giới hạn.
- **Đã làm.** Hạ giới hạn xuống 64 KB, gấp khoảng 37 lần bản thật. Áp giới hạn cả cho file cục bộ. Bản đã lưu trong localStorage từ trước (nếu có) không bị kiểm tra lại kích thước; muốn kiểm tra thì nạp lại.
- **File.** `app/js/bep.js:7-9, 39, 47`.

### A7. Service worker khớp tên miền phông theo đuôi; so tên bep-codes.json có phân biệt hoa thường. Mức Thấp. ĐÃ SỬA

- **Mô tả.** Biểu thức `/fonts\.(googleapis|gstatic)\.com$/` khớp cả tên như `xfonts.googleapis.com`, và không đòi `https:`. Đoạn chặn cache `bep-codes.json` so chữ đúng hoa thường, trong khi máy chủ cục bộ trên Windows phục vụ cả `BEP-Codes.json`.
- **Kết quả kiểm.** SW không đụng tới `api.anthropic.com` (khác origin, không thuộc phông) và cũng không đụng tới yêu cầu POST. Cache sau bài thử chỉ có `rrl-v11`, `rrl-meta` và `rrl-fonts`, tổng 35 mục, không mục nào của Anthropic, của bảng mã hay chứa khóa.
- **Đã làm.** Dùng danh sách đúng 2 máy chủ, khớp nguyên tên, chỉ nhận `https:`. Đổi đường dẫn về chữ thường trước khi so. Tăng `VER` lên `rrl-v11`.
- **File.** `app/sw.js:2, 6, 19-20, 46`.

### A8. Bảng nguồn pháp lý: mã nguồn không thoát HTML, liên kết không kiểm tra giao thức. Mức Thấp (phòng thủ thêm). ĐÃ SỬA

- **Mô tả.** `law.js` ghi `r[0]` thẳng vào HTML, và `href` nhận mọi giá trị trong `data.js`. Hiện `data.js` do chủ dự án viết, cả 11 link đều `https://`, nên chưa có lỗi thật. Hai chỗ này chỉ thành XSS nếu sau này dữ liệu lấy từ nguồn khác.
- **Đã làm.** Thoát `r[0]` ở cả `id` lẫn nội dung. `href` chỉ nhận `http(s)://`, khác thì thành `#`. Thêm `noreferrer`.
- **File.** `app/js/law.js:7, 17`.

### A9. Khóa API đang "Hiện" vẫn hiện khi quay lại Cài đặt. Mức Thấp. ĐÃ SỬA

- **Mô tả.** Bấm "Hiện khóa", chuyển màn khác, lúc quay lại khóa vẫn hiện rõ. Đây là chuyện người đứng sau lưng nhìn thấy, hoặc khóa lọt vào ảnh chụp màn hình.
- **Đã làm.** Mỗi lần vẽ lại Cài đặt, ô khóa trở về dạng ẩn. Thêm `data-1p-ignore` và `data-lpignore` để 1Password và LastPass không đề nghị lưu khóa như mật khẩu.
- **File.** `app/js/settings.js:24-27`, `app/index.html:166`.

---

## B. Đã kiểm, không có lỗi

| Hạng mục | Kết quả | Chỗ kiểm |
|---|---|---|
| Khóa trong log | Không có `console.*` nào trong app | toàn bộ `app/js`, `app/sw.js` |
| Khóa trong URL | URL cố định `https://api.anthropic.com/v1/messages`, khóa chỉ nằm ở header `x-api-key`. Bài thử bắt mọi request: không URL hay header nào khác mang khóa | `app/js/tutor.js:22, 40-42` |
| Khóa đi nơi khác | Chỉ có một lệnh `fetch` mang khóa. Hai lệnh `fetch` còn lại (bep-codes.json, SW) không mang khóa | `tutor.js:40`, `bep.js:37`, `sw.js` |
| Referer, cookie | `referrerPolicy:"no-referrer"`, `credentials:"omit"`. Bài thử thấy request tới API không có `referer` hay `cookie` | `tutor.js:40` |
| Cache SW | SW bỏ qua origin khác (trừ phông) và mọi request không phải GET | `sw.js:17-20` |
| File xuất tiến độ | Chỉ chứa `S` (tiến độ), không có `SET` (khóa) hay bảng mã. Bài thử: file xuất không có chuỗi khóa, `apiKey` hay nội dung BEP | `settings.js:14` |
| Lỗi hiển thị | Lỗi 401/403 thay bằng câu tiếng Việt. Thông điệp máy chủ (nếu có) hiện bằng `textContent` hoặc `esc()`. Anthropic không trả khóa trong thông điệp lỗi | `tutor.js:62-74, 88, 105` |
| Xóa khóa | Ghi `apiKey:""` vào `rrl-settings` và xóa ô nhập. Bài thử: localStorage không còn `sk-ant` | `settings.js:80-84` |
| XSS, phản hồi AI | Luồng trả lời ghi bằng `textContent`. Trắc nghiệm: `q`, `o`, `why` qua `esc()`; `data-a` là số; đáp án không phải số nguyên hợp lệ thì cả câu bị loại. Bài thử với `<img onerror>`, `<script>`, `<svg onload>`, `"`: không chạy | `tutor.js:87, 91-105` |
| XSS, bảng mã BEP | Mọi trường qua `esc()` hoặc `hl()` (thoát trước khi tô); `source` ghi bằng `textContent` | `bep.js:61-87` |
| XSS, ghi chú nhập từ file | Ghi chú nằm trong `<textarea>` qua `esc()`; gửi AI dưới dạng chữ | `today.js:52` |
| XSS, hash URL | Router chỉ nhận giá trị trong danh sách cố định hoặc `src-N\d+`; hash lạ về `#hom-nay`. Bài thử với `#<img onerror>`: không chạy | `router.js:8-16` |
| XSS, data.js, gloss.js | Mọi chỗ ghi đều qua `esc()`. Thuật ngữ chèn nút `.term` sau khi đã thoát | `today.js`, `map.js`, `lookup.js`, `terms.js` |
| Prototype pollution | Không có ở cả hai đường nhập file | xem A2; `bep.js:12-18` dựng lại object mới |
| BEP trong git | `.gitignore:5` khớp mọi `bep-codes.json`; `git ls-files` không có; `git log --all` chưa từng có file này; workflow chặn thêm | `.gitignore`, `pages.yml:36-41` |
| Script ngoài | Không có. Chỉ có CSS và phông của Google | `index.html` |

---

## C. Chưa sửa: đề xuất và lý do

### C1. Origin `dvtu2501-web.github.io` dùng chung với các trang Pages khác của tài khoản. Mức Trung bình. CHƯA SỬA (cần chủ dự án quyết)

- **Mô tả.** localStorage, cache và quyền service worker gắn theo origin, không theo đường dẫn. Mọi trang GitHub Pages của tài khoản `dvtu2501-web` (repo `dvtu2501-web.github.io` nếu tạo, và mọi repo khác bật Pages) chạy chung origin với app. Trang nào trong số đó cũng đọc được `localStorage.getItem("rrl-settings")` (khóa API), `rrl-bep` (bảng mã) và tiến độ.
- **Hiện tại.** Tra bằng `gh api users/dvtu2501-web/repos`: chỉ có `RVT-` bật Pages, nên rủi ro thấp.
- **Kịch bản.** Sau này chủ dự án đăng thêm một trang demo có script quảng cáo hoặc analytics bên thứ ba, hoặc một trang có lỗi XSS. Script đó đọc khóa của mọi học viên từng mở app trên cùng trình duyệt.
- **Đề xuất.** (a) Không bật Pages cho repo khác có script không tin cậy trên cùng tài khoản. Hoặc (b) gắn tên miền riêng cho app (Settings > Pages > Custom domain): app có origin riêng. Đổi origin thì dữ liệu cũ ở origin cũ không tự chuyển sang; học viên phải "Lưu tiến độ ra file", nạp lại bảng mã và dán lại khóa.

### C2. Khóa API lưu dạng rõ trong localStorage. Mức Thấp (đã chấp nhận theo thiết kế). CHƯA SỬA

- **Mô tả.** Đây là cái giá của thiết kế không có máy chủ. Khóa đọc được bởi: tiện ích trình duyệt có quyền "đọc mọi trang", người khác dùng chung hồ sơ trình duyệt, mã độc trên máy, hoặc bất kỳ XSS nào sau này (xem C1).
- **Đã giảm thiểu.** Có cảnh báo trong Cài đặt (A5), CSP chặn script ngoài, mọi chỗ ghi HTML đều thoát.
- **Đề xuất.** (a) Thêm tùy chọn "Chỉ nhớ khóa tới khi đóng trình duyệt" (sessionStorage), hoặc "Không lưu, dán mỗi lần". (b) Khuyên học viên tạo khóa riêng cho app trong một workspace riêng có hạn mức chi tiêu thấp, để lộ khóa thì thiệt hại có giới hạn.

### C3. Không có nút "Xóa mọi dữ liệu của app trên máy này". Mức Thấp. CHƯA SỬA (tính năng mới)

- **Mô tả.** Trên máy dùng chung, muốn dọn sạch phải bấm 3 chỗ: Xóa khóa, Xóa bảng mã, Xóa bản tiến độ (`settings.js:80, 87`; `bep.js:53`). Cache SW (`rrl-meta`) và quyền thông báo vẫn còn lại.
- **Đề xuất.** Thêm một nút ở Vùng nguy hiểm: xóa `rrl-state`, `rrl-settings`, `rrl-bep`, mọi cache `rrl-*`, và gỡ service worker.

### C4. Google Fonts lộ IP người dùng cho Google. Mức Thấp. CHƯA SỬA (ghi nhận)

- **Mô tả.** Lần đầu mở app, trình duyệt gọi `fonts.googleapis.com` và `fonts.gstatic.com`, Google nhận IP và User-Agent. Nhờ `no-referrer`, Google không biết trang nào gọi. SW lưu phông vào `rrl-fonts`, nên các lần sau không gọi lại.
- **Đề xuất.** Muốn tự host: tải các tệp woff2 của IBM Plex Sans (400/500/600) và IBM Plex Sans Condensed (500/700) vào `app/fonts/`, viết `@font-face` trong `css/tokens.css`, thêm các tệp vào `SHELL` của `sw.js`, bỏ 3 thẻ `link` ở `index.html:17-19`, bỏ hai tên miền khỏi CSP (`font-src 'self'`) và bỏ nhánh phông trong `sw.js:44-52`.

### C5. Clickjacking: GitHub Pages không gửi `X-Frame-Options` hay `frame-ancestors`. Mức Thông tin. KHÔNG SỬA

- **Mô tả.** `frame-ancestors` không có tác dụng khi đặt trong thẻ meta, nên trang khác nhúng được app vào iframe.
- **Lý do không sửa.** Edge, Chrome, Firefox và Safari hiện đều phân vùng bộ nhớ (localStorage) cho iframe bên thứ ba. App bị nhúng chạy với bộ nhớ trống: không có khóa, không có tiến độ. Kẻ nhúng không lừa bấm được gì có giá trị. Chỉ cần xem lại nếu trình duyệt bỏ cơ chế phân vùng này.

### C6. Prompt injection qua bảng mã hoặc ghi chú do người khác đưa. Mức Thông tin. KHÔNG SỬA

- **Mô tả.** Nội dung bảng mã hoặc file tiến độ lạ có thể chứa lời dặn cho AI. Gia sư không có công cụ (tool) nào và kết quả chỉ hiện dạng chữ, nên tác động tối đa là một câu trả lời sai hoặc lệch. Giới hạn 64 KB (A6) thu hẹp chỗ giấu lời dặn.

### C7. data.js công khai có vài ví dụ mã lấy từ BEP. Mức Thông tin. CHỦ DỰ ÁN XÁC NHẬN

- **Mô tả.** Bảng mã đầy đủ không lên mạng, nhưng bài học trong `data.js` có các ví dụ như `WA_M15-CAH90-M15`, `WA_M15-TCS220-M15`, `FA_M40-FT10_300x600`, mã cửa `DA/DW/DS` kèm số trang BEP. Ví dụ `FA_M40...` cũng có trong `docs/design/dac-ta-thiet-ke.md:56`. Đây là nội dung bài giảng có chủ đích. Chủ dự án nên xác nhận mức trích này được phép công khai.
- **File.** `app/data.js:20-22` (không sửa theo phạm vi việc).

### C8. Service worker nhận tin `meta` từ mọi trang cùng origin. Mức Thông tin. KHÔNG SỬA

- **Mô tả.** Một trang khác cùng origin (xem C1) gửi được tin nhắn đổi giờ nhắc và chữ trong thông báo nhắc học. Tin nhắn này không đụng tới dữ liệu học, khóa hay bảng mã.
- **File.** `app/sw.js:62`.

### C9. Nạp trạng thái từ localStorage bằng `Object.assign`. Mức Thông tin. KHÔNG SỬA

- **Mô tả.** `state.js:12, 17` gộp thẳng JSON từ localStorage vào `S` và `SET`. Muốn lợi dụng chỗ này phải ghi được vào localStorage của origin, tức là đã chạy được mã trong origin rồi. Không mở thêm đường tấn công nào.

### C10. Đề xuất thêm cho CI

- Bật "Require actions to be pinned to a full-length commit SHA" (Settings > Actions > General) để workflow mới cũng buộc phải ghim.
- Thêm `.github/dependabot.yml` (ecosystem `github-actions`, hằng tháng) để có PR nâng SHA khi action ra bản mới. Chưa tạo vì nằm ngoài phạm vi việc này.
- `_headers` chỉ có tác dụng nếu deploy lên Cloudflare Pages. Trên GitHub Pages, thẻ meta là lớp bảo vệ duy nhất; khi sửa CSP nhớ sửa cả hai chỗ.

---

## D. Kiểm tra đã chạy (09/12/2026)

- `node --check` cho mọi file trong `app/js/*.js` và `app/*.js` (gồm `sw.js`): đạt.
- `python -c "yaml.safe_load(...)"` cho `pages.yml`: đọc được. Quyền cấp workflow `{}`; job `deploy` có `contents: read, pages: write, id-token: write`.
- Bước chặn BEP mới: trên thư mục làm việc tìm thấy `./app/bep-codes.json` (đúng, file có thật trên máy). Trên bản sao chỉ gồm file git theo dõi: không tìm thấy, bước sẽ qua.
- Bước kiểm SHELL chạy cục bộ: đủ 32 file.
- Chạy thật bằng `python -m http.server 8837 -d app` và Edge headless (playwright-core), API Anthropic được thay bằng route giả. Kịch bản: `C:\Users\Tu\AppData\Local\Temp\claude\s\699830040251\scratchpad\qa\sec-audit.mjs`. Kết quả **34/34 đạt**:
  - Service worker điều khiển trang. Không có vi phạm CSP nào trên app (bắt sự kiện `securitypolicyviolation`), không có lỗi JS. Console chỉ có dòng 401 do chính bài thử 401 gây ra.
  - Thanh tiến độ ở Hôm nay và Lộ trình vẫn có độ rộng đúng sau khi bỏ style nội tuyến.
  - Hash URL độc (`#<img onerror>`, `#tra-cuu/"><img>`): không chạy, về đúng màn. `#src-N4` vẫn mở đúng nguồn. 11 link nguồn đều `https://` và có `noreferrer`.
  - Gia sư hỏi đáp: luồng hiện chữ, HTML trong câu trả lời hiện dạng chữ. Khóa chỉ ở header `x-api-key`. Không có `referer` hay `cookie`. Prompt có bảng mã BEP và ghi chú.
  - Trắc nghiệm có nội dung độc: không phần tử lạ nào được tạo, câu có `a` độc bị loại; chọn đáp án và tính điểm vẫn chạy.
  - Lỗi 401 có HTML trong thông điệp: hiện câu "Khóa API sai…", không có phần tử lạ, không lộ khóa.
  - Không request nào khác `api.anthropic.com` mang khóa (trong URL hoặc header).
  - Xuất tiến độ: file không có khóa và không có bảng mã.
  - Nhập file hợp lệ: gộp đủ cả 5 loại mục. Nhập file độc (`__proto__`, `constructor:x`, `toString:x`, `cur:x`, mã ngoài phạm vi, ghi chú kiểu object): không ô nhiễm prototype, `S.t` chỉ còn khóa hợp lệ. File 6 MB bị chặn, file sai kiểu bị báo lỗi.
  - Nạp BEP có HTML độc ở mọi trường: hiện dạng chữ, tìm kiếm không dấu và tô sáng vẫn chạy. File trên 64 KB bị chặn, sai kiểu bị từ chối.
  - Ô khóa trở về dạng ẩn khi mở lại Cài đặt. Xóa khóa: localStorage và ô nhập đều sạch. Lời báo gửi BEP tới Anthropic có trong Cài đặt.
  - Cache SW (`rrl-v11`, `rrl-meta`, `rrl-fonts`, 35 mục) không có mục Anthropic, bảng mã hay khóa.
  - `404.html` bản CRLF và bản LF (như trên GitHub): có CSP, style băm được áp dụng (nền `rgb(125, 10, 12)`). Đối chứng: sửa 1 ký tự CSS thì CSP chặn style, chứng tỏ phép thử thực sự kiểm được.
- Máy chủ cổng 8837 đã dừng sau khi thử.

Chưa thử trên GitHub Pages thật: workflow mới chỉ chạy được sau khi push.
