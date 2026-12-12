import {test, expect} from "./fixtures.js";
import fs from "node:fs";

/* Khối Hướng dẫn ở màn Hôm nay. Dữ liệu thật ở app/guide.js; các bài cần hình và video thay bằng dữ liệu giả. */

const PNG = fs.readFileSync(new URL("./fixtures/guide-fig.png", import.meta.url));
const FAKE = {
  0: {
    tips: [["loi", "Lỗi giả một."], ["meo", "Mẹo giả."], ["kt", "Kiểm tra giả."]],
    figs: [
      {src: "img/w0-a.png", w: 320, h: 200, alt: "Hộp thoại giả", cap: "Chú thích A", by: "autodesk", from: "https://help.autodesk.com/view/RVT/2025/VIE/?guid=abc"},
      {src: "img/w0-b.png", w: 320, h: 200, alt: "Sơ đồ giả", cap: "Chú thích B", by: "tu-ve"},
      {src: "img/w0-c.png", w: 320, h: 200, alt: "Ảnh chụp giả", cap: "Chú thích C <b>x</b>", by: "tu-chup"},
    ],
    vids: [{t: "Video giả <i>một</i>", url: "https://www.youtube.com/watch?v=abc", ch: "Kênh giả"}],
  },
};
const fake = async page => {
  await page.route("**/guide.js", r => r.fulfill({contentType: "text/javascript", body: "window.RRL_GUIDE=" + JSON.stringify(FAKE) + ";"}));
  await page.route("**/img/**", r => r.fulfill({contentType: "image/png", body: PNG}));
};

test("tuần 0 hiện đủ 4 lưu ý kèm nhãn chữ", async ({page}) => {
  await page.goto("./");
  const g = page.locator("#guide");
  await expect(g).toBeVisible();
  await expect(g.locator("summary")).toHaveText("Hướng dẫn");
  const items = g.locator(".gtip");
  await expect(items).toHaveCount(4);
  const labels = await items.locator(".gtip-l").allInnerTexts();
  expect(labels.map(s => s.replace(/[\s:]+$/g, ""))).toEqual(["Lỗi hay gặp", "Mẹo", "Mẹo", "Kiểm tra"]);
  await expect(items.first().locator("svg.ic")).toBeVisible();
  // Nằm ngay dưới danh sách việc
  expect(await page.evaluate(() => document.querySelector("#tasks").nextElementSibling.id)).toBe("guide");
});

test("tuần không có dữ liệu thì không có khối", async ({page}) => {
  await page.route("**/guide.js", r => r.fulfill({contentType: "text/javascript", body: "window.RRL_GUIDE={0:{tips:[[\"meo\",\"x\"]],figs:[],vids:[]}};"}));
  await page.goto("./");
  await expect(page.locator("#guide")).toHaveCount(1);
  await page.locator('[data-act="next"]').first().click();
  await expect(page.locator("#weekTitle")).toContainText("Tuần 1");
  await expect(page.locator("#guide")).toHaveCount(0);
});

test("hình có alt, kích thước, dòng nguồn đúng loại và link mở tab mới; chữ được escape", async ({page}) => {
  await fake(page);
  await page.goto("./");
  const figs = page.locator("#guide .gfig");
  await expect(figs).toHaveCount(3);
  const img = figs.first().locator("img");
  await expect(img).toHaveAttribute("alt", "Hộp thoại giả");
  await expect(img).toHaveAttribute("width", "320");
  await expect(img).toHaveAttribute("height", "200");
  await expect(img).toHaveAttribute("loading", "lazy");
  await expect(img).toHaveAttribute("decoding", "async");
  await expect(figs.first().locator("figcaption")).toContainText("Chú thích A");
  await expect(figs.first().locator(".gfig-src")).toContainText("Ảnh: Autodesk Revit Help · CC BY-NC-SA 3.0");
  const src = figs.first().locator(".gfig-src a");
  await expect(src).toHaveAttribute("href", /^https:\/\/help\.autodesk\.com\//);
  await expect(src).toHaveAttribute("target", "_blank");
  await expect(src).toHaveAttribute("rel", "noopener noreferrer");
  const open = figs.first().locator("a.gfig-a");
  await expect(open).toHaveAttribute("href", "img/w0-a.png");
  await expect(open).toHaveAttribute("target", "_blank");
  await expect(open).toHaveAttribute("rel", "noopener noreferrer");
  await expect(figs.nth(1).locator(".gfig-src")).toHaveText("Sơ đồ: Revit Residence Lab");
  await expect(figs.nth(2).locator(".gfig-src")).toHaveText("Ảnh: bạn tự chụp");
  await expect(figs.nth(2).locator("figcaption b")).toHaveCount(0);   // HTML trong chú thích không được chạy
  await figs.first().scrollIntoViewIfNeeded();
  await expect.poll(() => img.evaluate(i => i.naturalWidth)).toBe(320);
});

test("video mở tab mới với rel đúng, có tên kênh và chữ cần mạng; offline báo rõ", async ({page, context}) => {
  await fake(page);
  await page.goto("./");
  const a = page.locator("#guide .gvid");
  await expect(a).toHaveCount(1);
  await expect(a).toHaveAttribute("target", "_blank");
  await expect(a).toHaveAttribute("rel", "noopener noreferrer");
  await expect(a).toContainText("Kênh giả");
  await expect(a).toContainText("cần mạng");
  await expect(a.locator("i")).toHaveCount(0);
  await expect(page.locator("#gvidOff")).toBeHidden();
  await context.setOffline(true);
  await expect(page.locator("#gvidOff")).toBeVisible();
  await expect(page.locator("#gvidOff")).toContainText("cần có mạng");
  await context.setOffline(false);
});

test("ảnh không tải được thì hiện ô thay thế Ảnh cần mạng", async ({page}) => {
  await page.route("**/guide.js", r => r.fulfill({contentType: "text/javascript", body: "window.RRL_GUIDE=" + JSON.stringify(FAKE) + ";"}));
  await page.route("**/img/**", r => r.abort());
  await page.goto("./");
  await page.locator("#guide .gfig").first().scrollIntoViewIfNeeded();
  await expect(page.locator("#guide .gfig-off").first()).toContainText("Ảnh cần mạng");
  await expect(page.locator("#guide img").first()).toHaveCount(0);
});

for (const withData of [false, true]) {
  test(`không cuộn ngang ở 360px (${withData ? "có hình, video" : "dữ liệu thật"})`, async ({page}) => {
    await page.setViewportSize({width: 360, height: 780});
    if (withData) await fake(page);
    await page.goto("./");
    await expect(page.locator("#guide")).toBeVisible();
    await page.locator("#guide").scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

test("Gập bài gập được khối Hướng dẫn, mức Đủ mở lại", async ({page}) => {
  await page.setViewportSize({width: 1300, height: 900});
  await page.goto("./");
  const g = page.locator("#guide");
  await expect(g).toHaveJSProperty("open", true);   // mức Vừa: mở
  await page.locator('[data-act="rb-fold"]').click();
  await expect(g).toHaveJSProperty("open", false);
  await g.locator("summary").click();
  await expect(g).toHaveJSProperty("open", true);
});

test("mọi ảnh trong guide.js có file thật; ảnh Autodesk có link nguồn help.autodesk.com; video là link YouTube https", async ({page, request}) => {
  await page.goto("./");
  const G = await page.evaluate(() => window.RRL_GUIDE);
  let n = 0;
  for (const [wk, g] of Object.entries(G)) {
    for (const f of g.figs) {
      n++;
      expect(f.src, `tuần ${wk}`).toMatch(/^img\/t\d\d\/[a-z0-9-]+\.(webp|svg|png)$/);
      expect((await request.get(f.src)).status(), f.src).toBe(200);
      expect(f.alt && f.cap && f.w > 0 && f.h > 0, f.src).toBeTruthy();
      if (f.by === "autodesk") expect(f.from, f.src).toMatch(/^https:\/\/help\.autodesk\.com\//);
    }
    for (const v of g.vids) expect(v.url, `tuần ${wk}`).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);
  }
  expect(n).toBeGreaterThan(0);
});
