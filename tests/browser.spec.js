import {test, expect} from "./fixtures.js";

/* Trình duyệt dự án (cột trái từ 1100px) và View Control Bar trong thanh trạng thái */

test("Project Browser: đánh dấu tuần đang học, bấm tuần thì đổi tuần, hiện số việc xong", async ({page}) => {
  await page.setViewportSize({width: 1300, height: 800});
  await page.goto("./");
  const br = page.locator("#browser");
  await expect(br).toBeVisible();
  const cur = br.locator(".br-wk[aria-current]");
  await expect(cur).toHaveCount(1);
  await expect(cur).toHaveAttribute("data-w", "0");
  await expect(cur.locator(".br-c")).toHaveText(/^0\/\d+$/);
  // giai đoạn của tuần đang học tự mở; giai đoạn khác có thể mở bằng bàn phím
  await expect(br.locator("details[data-s='0']")).toHaveJSProperty("open", true);
  const sum = br.locator("details[data-s='2'] > summary");
  await sum.focus();
  await page.keyboard.press("Enter");
  await expect(br.locator("details[data-s='2']")).toHaveJSProperty("open", true);
  const wk = br.locator(".br-wk[data-w='5']");
  await wk.click();
  await expect(page.locator("#weekTitle")).toContainText("Tuần 5");
  await expect(br.locator(".br-wk[aria-current]")).toHaveAttribute("data-w", "5");
  await expect(br.locator(".br-wk[aria-current]")).toHaveCount(1);
  await expect(wk).toBeFocused();
  // tích một việc thì số việc xong của tuần đổi theo
  const before = await wk.locator(".br-c").textContent();
  await page.locator("#tasks input[type=checkbox]").first().check();
  await expect(wk.locator(".br-c")).not.toHaveText(before);
  await expect(wk.locator(".br-c")).toHaveText(/^1\//);
  // đang ở màn khác: bấm tuần thì về Hôm nay đúng tuần đó
  await page.goto("./#cai-dat");
  await page.locator("#browser .br-wk[data-w='7']").click();
  await expect(page).toHaveURL(/#hom-nay$/);
  await expect(page.locator("#weekTitle")).toContainText("Tuần 7");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test("Project Browser ẩn dưới 1100px, không cuộn ngang", async ({page}) => {
  for (const w of [360, 1099]) {
    await page.setViewportSize({width: w, height: 800});
    await page.goto("./");
    await expect(page.locator("#browser")).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  }
});

test("View Control Bar nằm trong thanh trạng thái, đầu bên trái, không đè lên nội dung", async ({page}) => {
  for (const [w, h] of [[640, 700], [900, 700], [1300, 800]]) {
    await page.setViewportSize({width: w, height: h});
    await page.goto("./");
    const vcb = page.locator("#status #vcb");
    await expect(vcb).toBeVisible();
    expect(await page.evaluate(() => getComputedStyle(document.getElementById("vcb")).position)).not.toBe("fixed");
    const v = await vcb.boundingBox(), s = await page.locator("#status").boundingBox();
    expect(v.x).toBeLessThan(s.x + 120);                       // đầu bên trái
    expect(v.y).toBeGreaterThanOrEqual(s.y - 1);
    expect(v.y + v.height).toBeLessThanOrEqual(s.y + s.height + 1);
    // cuộn hết trang: không phần tử nội dung nào nằm dưới thanh trạng thái
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const m = await page.locator("main").boundingBox(), s2 = await page.locator("#status").boundingBox();
    expect(m.y + m.height).toBeLessThanOrEqual(s2.y + 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  }
  await page.setViewportSize({width: 360, height: 800});
  await expect(page.locator("#vcb")).toBeHidden();
});

test("360px: thứ tự Tab trong dải lệnh khớp thứ tự nhìn thấy", async ({page}) => {
  await page.setViewportSize({width: 360, height: 800});
  await page.goto("./");
  const xs = await page.locator("#ribbon .rb-btn:visible").evaluateAll(els => els.map(e => Math.round(e.getBoundingClientRect().left)));
  expect(xs).toEqual([...xs].sort((a, b) => a - b));
});

test("Thuật ngữ trong ngăn phụ dạng bảng thuộc tính hai cột", async ({page}) => {
  await page.setViewportSize({width: 1300, height: 800});
  await page.goto("./");
  await page.locator(".term").first().click();
  const t = page.locator("#glossBody table.props");
  await expect(t).toBeVisible();
  await expect(t.locator("tbody th[scope=row]").first()).toHaveText("Tiếng Việt");
  await expect(page.locator("#popTxt")).not.toBeEmpty();
  await expect(page.locator("#popGrp")).not.toBeEmpty();
});

test("Cài đặt có dòng không liên kết với Autodesk", async ({page}) => {
  await page.goto("./#cai-dat");
  await expect(page.locator("#v-cai-dat")).toContainText("Không liên kết với Autodesk. Revit là nhãn hiệu của Autodesk, Inc.");
});
