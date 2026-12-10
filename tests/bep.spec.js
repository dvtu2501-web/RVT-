import {test, expect, ls} from "./fixtures.js";

const FAKE = "tests/fixtures/bep-fake.json";

test("nạp bảng mã BEP giả, tìm có dấu và không dấu, xóa bảng mã", async ({page}) => {
  await page.goto("./#tra-cuu/ma-bep");
  await expect(page.locator("#codes")).toContainText("Chưa có bảng mã BEP");

  await page.locator("#bepFile").setInputFiles(FAKE);
  await expect(page.locator("#toast")).toContainText("Đã nạp bảng mã BEP: 2 nhóm");
  await expect(page.locator("#bepSrc")).toHaveText("BEP giả dùng cho kiểm thử");
  expect((await ls(page, "rrl-bep")).groups).toHaveLength(2);

  const q = page.locator("#lkQ");
  for (const text of ["gạch", "gach"]) {
    await q.fill(text);
    await expect(page.locator("#codes code", {hasText: "WA"})).toBeVisible();
    await expect(page.locator("#codes code", {hasText: "WB"})).toHaveCount(0);
    await expect(page.locator("#codes code", {hasText: "DR"})).toHaveCount(0);
  }
  await q.fill("chong tham");
  await expect(page.locator("#codes code", {hasText: "WB"})).toBeVisible();
  await expect(page.locator("#codes code", {hasText: "WA"})).toHaveCount(0);
  await q.fill("zzzz");
  await expect(page.locator("#codes .empty")).toBeVisible();

  // Còn sau khi tải lại
  await page.reload();
  await expect(page.locator("#codes code", {hasText: "WA"})).toBeVisible();

  // Cài đặt báo số mã
  await page.goto("./#cai-dat");
  await expect(page.locator("#bepStat")).toContainText("4 mã");

  // Xóa
  await page.goto("./#tra-cuu/ma-bep");
  await page.locator("#lkQ").fill("");
  await page.getByRole("button", {name: "Xóa bảng mã khỏi máy này"}).click();
  await page.getByRole("button", {name: "Xóa bảng mã", exact: true}).click();
  await expect(page.locator("#codes")).toContainText("Chưa có bảng mã BEP");
  expect(await ls(page, "rrl-bep")).toBeNull();
});

test("file bảng mã sai dạng hoặc quá lớn bị từ chối, không lưu gì", async ({page}) => {
  await page.goto("./#tra-cuu/ma-bep");
  await page.locator("#bepFile").setInputFiles("tests/fixtures/bep-sai.json");
  await expect(page.locator("#toast")).toContainText("không đúng dạng bảng mã");
  await page.locator("#bepFile").setInputFiles({name: "to.json", mimeType: "application/json", buffer: Buffer.alloc(64 * 1024 + 10, 32)});
  await expect(page.locator("#toast")).toContainText("quá lớn");
  expect(await ls(page, "rrl-bep")).toBeNull();
  await expect(page.locator("#codes")).toContainText("Chưa có bảng mã BEP");
});
