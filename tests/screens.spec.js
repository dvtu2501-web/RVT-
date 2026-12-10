import {test, expect} from "./fixtures.js";

test("phát hành: tích đủ 14 mục thì P01 thành C01, bỏ một mục thì về P01", async ({page}) => {
  await page.goto("./#phat-hanh");
  await expect(page.locator("#relStamp")).toHaveText("P01");
  await expect(page.locator("#rel .tk")).toHaveCount(14);
  const items = page.locator("#rel .tk");
  for (let i = 0; i < 13; i++) await items.nth(i).click();
  await expect(page.locator("#relStamp")).toHaveText("P01");
  await expect(page.locator("#relCount")).toHaveText("13 / 14");
  await items.nth(13).click();
  await expect(page.locator("#relStamp")).toHaveText("C01");
  await expect(page.locator("#relCount")).toHaveText("14 / 14");
  await expect(page.locator("#stamp")).toHaveText("C01");
  await page.reload();
  await expect(page.locator("#relStamp")).toHaveText("C01");
  await items.nth(5).click();
  await expect(page.locator("#relStamp")).toHaveText("P01");
});

test("tra cứu thuật ngữ không dấu: 'khung ten' ra Title Block", async ({page}) => {
  await page.goto("./#tra-cuu/tu-dien");
  await page.locator("#lkQ").fill("khung ten");
  await expect(page.locator("#gloss .gi h3", {hasText: "Title Block"})).toBeVisible();
  await page.locator("#lkQ").fill("khung tên");
  await expect(page.locator("#gloss .gi h3", {hasText: "Title Block"})).toBeVisible();
  await page.locator("#lkQ").fill("khongcogihetxyz");
  await expect(page.locator("#gloss .empty")).toBeVisible();
});

test("hash cũ #tu-dien dẫn vào Tra cứu > Thuật ngữ", async ({page}) => {
  await page.goto("./#tu-dien");
  await expect(page).toHaveURL(/#tra-cuu\/tu-dien$/);
  await expect(page.locator("#lp-tu-dien")).toBeVisible();
  await expect(page.locator("#lt-tu-dien")).toHaveAttribute("aria-selected", "true");
});

test("hash cũ #src-N11 dẫn đúng tới nguồn N11 trong Pháp lý", async ({page}) => {
  await page.goto("./#src-N11");
  await expect(page).toHaveURL(/#tra-cuu\/phap-ly$/);
  await expect(page.locator("#lp-phap-ly")).toBeVisible();
  await expect(page.locator("#srcBox")).toHaveJSProperty("open", true);
  const row = page.locator("tr#src-N11");
  await expect(row).toBeVisible();
  await expect(row).toHaveClass(/flash/);
  await expect(row.locator(".code")).toHaveText("N11");
});

test("hash lạ về Hôm nay", async ({page}) => {
  await page.goto("./#khong-co-gi");
  await expect(page.locator("#v-hom-nay")).toBeVisible();
  await expect(page).toHaveURL(/#hom-nay$/);
});
