import {test, expect} from "./fixtures.js";

test.use({serviceWorkers: "allow"});

test("service worker cài được và app mở lại được khi offline", async ({page, context}) => {
  await page.goto("./");
  await expect(page.locator("#weekTitle")).toBeVisible();
  const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
  expect(scope).toMatch(/\/RVT-\/$/);
  expect(await page.evaluate(() => caches.keys())).toContain("rrl-v21");
  // Chờ SW kiểm soát trang (clients.claim) rồi mới ngắt mạng
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator("#weekTitle")).toContainText("Tuần 0");
  await expect(page.locator("#net")).toBeVisible(); // chip "Không có mạng"
  await page.locator("#tasks .tk input").first().click(); // vẫn lưu được khi offline
  await expect(page.locator("#tasks input").first()).toBeChecked();
  await page.goto("./#cai-dat");
  await expect(page.locator("#v-cai-dat")).toBeVisible();
  await context.setOffline(false);
});

test("file không tồn tại trả 404 thật (kể cả khi có service worker)", async ({page, errors}) => {
  errors.allow404.push(/khong-co-file|abc\.json/);
  const res = await page.request.get("khong-co-file.json");
  expect(res.status()).toBe(404);
  await page.goto("./");
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  const nav = await page.goto("abc.json");
  expect(nav.status()).toBe(404);
});
