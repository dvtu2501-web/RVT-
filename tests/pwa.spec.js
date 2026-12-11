import {test, expect} from "./fixtures.js";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "app");
const readApp = f => fs.readFileSync(path.join(APP, f), "utf8");

test.describe("offline và nâng cấp service worker", () => {
  test.describe.configure({mode: "serial"});
  test.use({serviceWorkers: "allow"});

  test("sau lần mở đầu, offline vẫn mở được mọi màn hình và mọi dạng địa chỉ trang chính", async ({page, context}) => {
    await page.goto("./");
    await expect(page.locator("#weekTitle")).toBeVisible();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await context.setOffline(true);
    for (const url of ["./", "index.html", "./?utm=1", "index.html?x=2#tra-cuu", "./#lo-trinh"]) {
      await page.goto(url);
      await expect(page.locator(".view:not([hidden])"), url).toHaveCount(1);
    }
    for (const v of ["hom-nay", "lo-trinh", "tra-cuu", "cai-dat"]) {
      await page.goto("./#" + v);
      await page.reload();
      await expect(page.locator("#v-" + v), v).toBeVisible();
    }
    // Tệp tĩnh (JS, CSS) lấy từ cache
    expect(await page.evaluate(async () => (await fetch("js/main.js")).status)).toBe(200);
    await context.setOffline(false);
  });

  test("VER mới: SW mới cài, cache rrl-* cũ bị xoá, trang nhận bản mới và index.html không bị kẹt bản cũ", async ({page, context}) => {
    await page.goto("./");
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await page.evaluate(() => caches.open("rrl-v0-cu").then(c => c.put("x", new Response("x"))));
    expect(await page.evaluate(() => caches.keys())).toEqual(expect.arrayContaining(["rrl-v18", "rrl-v0-cu"]));

    // Giả lập lần deploy mới: máy chủ trả sw.js đổi VER và index.html thêm thẻ meta x-deploy (xem tests/server.js)
    const origin = new URL(page.url()).origin;
    await page.request.get(origin + "/__test__/deploy?ver=rrl-v99");
    await page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()));
    await expect.poll(() => page.evaluate(() => caches.keys()), {timeout: 15000}).toEqual(expect.arrayContaining(["rrl-v99"]));
    // Kích hoạt xong thì cache cũ bị xoá, cache meta/phông được giữ
    await expect.poll(() => page.evaluate(() => caches.keys())).toEqual(expect.arrayContaining(["rrl-v99", "rrl-meta"]));
    await expect.poll(() => page.evaluate(() => caches.keys())).not.toContain("rrl-v18");
    expect(await page.evaluate(() => caches.keys())).not.toContain("rrl-v0-cu");
    // SW mới tự kích hoạt (skipWaiting + clients.claim) và kiểm soát trang
    await expect.poll(() => page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.active?.scriptURL + "|" + !!r.waiting))).toMatch(/sw\.js\|false$/);
    // Mở lại: nhận index.html mới (điều hướng ưu tiên mạng, không bị kẹt bản cũ)
    await page.reload();
    await expect(page.locator("meta[name=x-deploy]")).toHaveAttribute("content", "rrl-v99");
  });
  test.afterEach(async ({page}) => { await page.request.get("http://localhost:4173/__test__/reset"); });
});

test("404.html ở đường dẫn sâu: trả 404, link về app chạy, không vi phạm CSP, ảnh icon tải được", async ({page, errors}) => {
  errors.allow404.push(/\/a\/b\/c/);
  const csp = [], failed = [];
  page.on("console", m => { if (/Content Security Policy|Refused to/i.test(m.text())) csp.push(m.text()); });
  page.on("requestfailed", r => failed.push(r.url()));
  const res = await page.goto("a/b/c/khong-co");
  expect(res.status()).toBe(404);
  await expect(page.locator("h1")).toHaveText("404");
  const link = page.locator("a");
  await expect(link).toHaveAttribute("href", "/RVT-/");
  // Icon trong <head> phân giải đúng về /RVT-/ dù đang ở đường dẫn sâu
  const icons = await page.evaluate(() => [...document.querySelectorAll("link[rel~=icon],link[rel=apple-touch-icon]")].map(l => l.href));
  expect(icons.length).toBeGreaterThan(0);
  for (const u of icons) {
    expect(new URL(u).pathname).toMatch(/^\/RVT-\/logo/);
    expect((await page.request.get(u)).status()).toBe(200);
  }
  expect(await page.evaluate(() => window.__csp)).toEqual([]);   // trên chính trang 404 (kể cả khối <style> nội tuyến)
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(125, 10, 12)");
  await link.click();
  await expect(page).toHaveURL(/\/RVT-\/$/);
  await expect(page.locator("#weekTitle")).toBeVisible();
  expect(csp).toEqual([]);
  expect(failed).toEqual([]);
});

test("404.html: mã băm CSP khớp khối <style> (tính trên LF)", async () => {
  const crypto = await import("node:crypto");
  const html = readApp("404.html").replace(/\r\n/g, "\n");
  const style = html.match(/^<style>([\s\S]*?)<\/style>/m)[1];
  const hash = "sha256-" + crypto.createHash("sha256").update(style).digest("base64");
  expect(html).toContain(`'${hash}'`);
});

test("index.html có icon, apple-touch-icon và các tệp đó tồn tại", async ({page}) => {
  await page.goto("./");
  const hrefs = await page.evaluate(() => [...document.querySelectorAll("link[rel~=icon],link[rel=apple-touch-icon]")].map(l => l.getAttribute("href")));
  expect(hrefs).toEqual(expect.arrayContaining(["logo.svg", "logo-180.png"]));
  for (const h of hrefs) expect(fs.existsSync(path.join(APP, h)), h).toBe(true);
});

test("manifest: id/start_url/scope, kích thước icon và ảnh chụp khớp tệp thật, có icon maskable", async () => {
  const m = JSON.parse(readApp("manifest.json"));
  expect(m.id).toBeUndefined();   // không khai id: giữ danh tính cũ = start_url (/RVT-/), app đã cài vẫn nhận cập nhật
  expect(m.start_url).toMatch(/^\.\//);
  expect(m.scope).toBe("./");
  expect(m.theme_color).toMatch(/^#[0-9a-f]{6}$/i);
  expect(m.background_color).toMatch(/^#[0-9a-f]{6}$/i);
  const dim = f => { const b = fs.readFileSync(path.join(APP, f)); expect(b.subarray(1, 4).toString()).toBe("PNG"); return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`; };
  for (const i of [...m.icons, ...m.screenshots]) {
    expect(fs.existsSync(path.join(APP, i.src)), i.src).toBe(true);
    if (i.type === "image/png") expect(dim(i.src), i.src).toBe(i.sizes);
  }
  for (const s of m.screenshots) expect(fs.statSync(path.join(APP, s.src)).size, s.src).toBeLessThan(200 * 1024);
  expect(m.screenshots.map(s => s.form_factor).sort()).toEqual(["narrow", "wide"]);
  expect(m.icons.some(i => i.purpose === "maskable" && i.sizes === "512x512")).toBe(true);
  // Ảnh chụp không nằm trong SHELL (không cache trước)
  expect(readApp("sw.js")).not.toContain("screenshots/");
});
