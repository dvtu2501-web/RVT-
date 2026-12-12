import {test, expect} from "./fixtures.js";

/* Dải lệnh (ribbon), Options Bar, thanh trạng thái, View Control Bar */

test("ribbon gập được bằng bàn phím và nhớ trạng thái sau khi tải lại", async ({page}) => {
  await page.setViewportSize({width: 1300, height: 800});
  await page.goto("./");
  const tg = page.locator("#rbToggle");
  await expect(tg).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#rbPanels")).toBeVisible();
  await tg.focus();
  await page.keyboard.press("Enter");
  await expect(tg).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#rbPanels")).toBeHidden();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("rrl-settings")).rbCollapsed)).toBe(true);
  await page.reload();
  await expect(page.locator("#rbToggle")).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#rbPanels")).toBeHidden();
  // Tab ngữ cảnh mở lại dải lệnh và đưa về bài
  await page.locator("#ctxTab").click();
  await expect(page.locator("#rbToggle")).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#weekTitle")).toBeFocused();
});

test("ô chọn tuần ở Options Bar đổi tuần, giữ tiêu điểm ở ô chọn; chỉ có ở Hôm nay", async ({page}) => {
  await page.setViewportSize({width: 1300, height: 800});
  await page.goto("./");
  const sel = page.getByLabel("Tuần", {exact: true});
  await expect(sel).toBeVisible();
  await sel.focus();
  await sel.selectOption("3");
  await expect(page.locator("#weekTitle")).toContainText("Tuần 3");
  await expect(sel).toBeFocused();
  await expect(page.locator("#obStage")).toContainText("Giai đoạn");
  await expect(page.locator("[data-act=rb-prev]")).toContainText("Tuần 2");
  await page.locator("[data-act=rb-next]").click();
  await expect(page.locator("#weekTitle")).toContainText("Tuần 4");
  await expect(sel).toHaveValue("4");
  await page.goto("./#lo-trinh");
  await expect(page.locator("#optbar")).toBeHidden();
});

test("Gọn, Vừa, Đủ gập và mở các khối bài, có aria-pressed và được nhớ", async ({page}) => {
  await page.setViewportSize({width: 1300, height: 800});
  await page.goto("./");
  const open = () => page.locator("#today details.fold[open]").count();
  const btn = n => page.locator("#vcbDetail").getByRole("button", {name: n, exact: true});
  await expect(btn("Vừa")).toHaveAttribute("aria-pressed", "true");
  await btn("Đủ").focus();
  await page.keyboard.press("Enter");
  await expect(btn("Đủ")).toHaveAttribute("aria-pressed", "true");
  expect(await open()).toBe(4);
  await btn("Gọn").click();
  expect(await open()).toBe(0);
  await expect(btn("Gọn")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-act=rb-fold]")).toContainText("Mở bài");
  await page.reload();
  await expect(btn("Gọn")).toHaveAttribute("aria-pressed", "true");
  expect(await open()).toBe(0);
  await page.locator("[data-act=rb-fold]").click();
  expect(await open()).toBe(4);
  // (4 khối: việc có thêm Hướng dẫn) Tự mở một khối thì mức đang chọn không còn khớp
  await btn("Gọn").click();
  await page.locator("#today details.fold > summary").first().click();
  await expect(btn("Gọn")).toHaveAttribute("aria-pressed", "false");
});

test("nút Sáng/Tối ở View Control Bar đổi giao diện và màu theme-color", async ({page}) => {
  await page.setViewportSize({width: 1300, height: 800});
  await page.emulateMedia({colorScheme: "light"});
  await page.goto("./");
  await page.locator("#vcbTheme").getByRole("button", {name: "Tối", exact: true}).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("#vcbTheme").getByRole("button", {name: "Tối", exact: true})).toHaveAttribute("aria-pressed", "true");
  const colors = await page.evaluate(() => [...document.querySelectorAll("meta[name=theme-color]")].map(m => m.content));
  expect(colors).toEqual(["#262c35", "#262c35"]);
});

test("điện thoại 360px: dải lệnh một hàng không cuộn ngang, tiến độ nằm ở thanh đỉnh; từ 640px nằm ở thanh trạng thái", async ({page}) => {
  await page.setViewportSize({width: 360, height: 800});
  await page.goto("./");
  const tops = await page.locator("#ribbon .rb-btn:visible").evaluateAll(els => els.map(e => Math.round(e.getBoundingClientRect().top)));
  expect(tops.length).toBe(4);
  expect(new Set(tops).size).toBe(1);
  const hs = await page.locator("#ribbon .rb-btn:visible").evaluateAll(els => els.map(e => e.getBoundingClientRect().height));
  for (const h of hs) expect(h).toBeGreaterThanOrEqual(44);
  await expect(page.locator("#topbar #progChip")).toBeVisible();
  await expect(page.locator("#optbar")).toBeHidden();
  await expect(page.locator("#rbToggle")).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await page.setViewportSize({width: 900, height: 800});
  await expect(page.locator("#status #progChip")).toBeVisible();
  await expect(page.locator("#status #stamp")).toBeVisible();
  await expect(page.locator("#sbSaved")).toHaveText("Đã lưu");
});

test("màn vừa (800px): gập dải lệnh vẫn còn nút Hỏi gia sư ở thanh đỉnh", async ({page}) => {
  await page.setViewportSize({width: 800, height: 800});
  await page.goto("./");
  const ask = page.locator("#askTop");
  await expect(ask).toBeVisible();
  await page.locator("#rbToggle").click();
  await expect(page.locator("#rbPanels")).toBeHidden();
  await expect(ask).toBeVisible();
  await expect(page.locator("#tbRight #askTop")).toHaveCount(1);
  await page.locator("#rbToggle").click();
  await expect(page.locator("#rbAsk #askTop")).toHaveCount(1);
  await expect(ask).toBeVisible();
});
