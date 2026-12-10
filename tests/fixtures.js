import {test as base, expect} from "@playwright/test";

/* Fixture dùng chung:
   - chặn phông Google (trả rỗng, không ra mạng)
   - mọi gọi tới api.anthropic.com mặc định trả 500 giả (test nào cần thì tự route lại)
   - gom lỗi JS, lỗi console, vi phạm CSP; hết test mà còn lỗi thì test hỏng (trừ khi test chủ động lọc bằng errors.ignore) */
export const test = base.extend({
  errors: [async ({page}, use) => {
    const list = [];
    const allow404 = [];
    const ignore = [];
    page.on("pageerror", e => list.push("pageerror: " + e.message));
    // "Failed to load resource" không nói tên file: thay bằng kiểm tra riêng phản hồi lỗi của chính app.
    // bep-codes.json 404 là chủ ý của app (file chỉ có khi chạy cục bộ); favicon.ico thì trình duyệt tự xin.
    page.on("console", m => { if (m.type() === "error" && !/^Failed to load resource/.test(m.text())) list.push("console: " + m.text()); });
    page.on("response", r => {
      const u = new URL(r.url());
      if (u.hostname === "localhost" && r.status() >= 400 && !/\/(bep-codes\.json|favicon\.ico)$/.test(u.pathname) && !allow404.some(re => re.test(u.pathname)))
        list.push(`http ${r.status()}: ${u.pathname}`);
    });
    await page.addInitScript(() => {
      window.__csp = [];
      document.addEventListener("securitypolicyviolation", e =>
        window.__csp.push(e.violatedDirective + " " + e.blockedURI));
    });
    const ctx = page.context();
    await ctx.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, r =>
      r.fulfill({status: 200, contentType: "text/css", body: ""}));
    await ctx.route("https://api.anthropic.com/**", r =>
      r.fulfill({status: 500, headers: {"access-control-allow-origin": "*"}, contentType: "application/json",
        body: JSON.stringify({error: {message: "unmocked"}})}));
    const api = {ignore, list, allow404};
    await use(api);
    let csp = [];
    try { csp = await page.evaluate(() => window.__csp || []); } catch { /* trang đã đóng */ }
    const real = list.filter(x => !ignore.some(re => re.test(x)));
    expect(real, "lỗi JS / console").toEqual([]);
    expect(csp, "vi phạm CSP").toEqual([]);
  }, {auto: true}],
});
export {expect};

/* Đặt localStorage rồi tải lại (cho trường hợp cần dữ liệu có sẵn trước khi app chạy) */
export async function seed(page, entries) {
  await page.goto("./");
  await page.evaluate(e => { for (const [k, v] of Object.entries(e)) localStorage.setItem(k, JSON.stringify(v)); }, entries);
  await page.reload();
}
export const ls = (page, key) => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
