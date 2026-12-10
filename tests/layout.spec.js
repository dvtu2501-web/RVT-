import {test, expect} from "./fixtures.js";

test("mở app vào thẳng Hôm nay, không lỗi JS, không vi phạm CSP", async ({page}) => {
  await page.goto("./");
  await expect(page.locator("#v-hom-nay")).toBeVisible();
  await expect(page.locator("#tbTitle")).toHaveText("Hôm nay");
  await expect(page.locator("#weekTitle")).toContainText("Tuần 0");
  await expect(page.locator("#tasks .tk").first()).toBeVisible();
});

const SCREENS = [
  ["#hom-nay", "#v-hom-nay"],
  ["#lo-trinh", "#v-lo-trinh"],
  ["#tra-cuu/tu-dien", "#lp-tu-dien"],
  ["#tra-cuu/ma-bep", "#lp-ma-bep"],
  ["#tra-cuu/phap-ly", "#lp-phap-ly"],
  ["#phat-hanh", "#v-phat-hanh"],
  ["#cai-dat", "#v-cai-dat"],
];
const WIDTHS = [360, 900, 1300];

for (const [hash, sel] of SCREENS) {
  test(`không cuộn ngang ở 360/900/1300px: ${hash}`, async ({page}) => {
    for (const w of WIDTHS) {
      await page.setViewportSize({width: w, height: 800});
      await page.goto("./" + hash);
      await page.reload(); // goto cùng URL chỉ đổi hash: tải lại để chắc chắn vẽ từ đầu
      await expect(page.locator(sel)).toBeVisible();
      await expect.poll(() => page.evaluate(() => {
        const d = document.documentElement;
        return d.scrollWidth - d.clientWidth;
      }), {message: `${hash} @${w}px tràn ngang`}).toBeLessThanOrEqual(0);
    }
  });
}
