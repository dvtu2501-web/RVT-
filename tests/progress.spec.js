import {test, expect, seed, ls} from "./fixtures.js";
import fs from "node:fs";

test("tích việc lưu vào localStorage và còn sau khi tải lại", async ({page}) => {
  await page.goto("./");
  await page.locator("#tasks .tk input").first().check();
  await expect(page.locator("#tasks input").first()).toBeChecked();
  expect((await ls(page, "rrl-state")).done["0-0"]).toBe(true);
  await page.reload();
  await expect(page.locator("#tasks input").first()).toBeChecked();
  await expect(page.locator("#tasks input").nth(1)).not.toBeChecked();
});

test("ghi chú được lưu và còn sau khi tải lại", async ({page}) => {
  await page.goto("./");
  await page.getByText("Ghi chú của bạn", {exact: true}).click();
  await page.locator("#note").fill("Nhớ lệnh Level (cao độ)");
  await expect(page.locator("#noteMsg")).toHaveText("Đã lưu trên máy");
  expect((await ls(page, "rrl-state")).notes["0"]).toBe("Nhớ lệnh Level (cao độ)");
  await page.reload();
  await expect(page.locator("#note")).toHaveValue("Nhớ lệnh Level (cao độ)");
});

test("dữ liệu cũ: dọn khóa bản cũ trong rrl-settings, giữ nguyên tiến độ", async ({page}) => {
  await seed(page, {
    "rrl-state": {v: 1, done: {"0-0": true, "0-1": true}, rel: {}, notes: {"0": "ghi chú cũ"}, days: {}, cur: 0, t: {"d:0-0": 1700000000000, "d:0-1": 1700000000000}},
    "rrl-settings": {apiBase: "https://old.example", token: "tok", lastSync: 123, syncUrl: "x", syncTok: "y", theme: "dark"},
  });
  const set = await ls(page, "rrl-settings");
  for (const k of ["apiBase", "token", "lastSync", "syncUrl", "syncTok"]) expect(set).not.toHaveProperty(k);
  expect(set.theme).toBe("dark");
  await expect(page.locator("#tasks input").nth(0)).toBeChecked();
  await expect(page.locator("#tasks input").nth(1)).toBeChecked();
  const st = await ls(page, "rrl-state");
  expect(st.done).toMatchObject({"0-0": true, "0-1": true});
  expect(st.notes["0"]).toBe("ghi chú cũ");
});

async function exportFile(page) {
  await page.goto("./#cai-dat");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.locator("#exp").click()]);
  return {dl, text: fs.readFileSync(await dl.path(), "utf8")};
}

test("xuất tiến độ ra file đúng dạng và không chứa khóa API", async ({page}) => {
  await page.goto("./");
  await page.locator("#tasks .tk input").first().check();
  await page.goto("./#cai-dat");
  await page.locator("#apiKey").fill("sk-ant-bi-mat-123");
  await page.locator("#keySave").click();
  await expect(page.locator("#keyMsg")).toContainText("Đã lưu khóa");
  const {dl, text} = await exportFile(page);
  expect(dl.suggestedFilename()).toMatch(/^revit-residence-lab-\d{4}-\d{2}-\d{2}\.json$/);
  const j = JSON.parse(text);
  expect(j.app).toBe("revit-residence-lab");
  expect(j.state.done["0-0"]).toBe(true);
  expect(typeof j.state.t).toBe("object");
  expect(text).not.toMatch(/apiKey|sk-ant|bi-mat/);
});

test("nạp lại file đã xuất thì gộp được; file sai dạng hoặc quá lớn bị từ chối", async ({page}) => {
  await page.goto("./");
  await page.locator("#tasks .tk input").nth(0).check();
  await page.locator("#tasks .tk input").nth(1).check();
  const {text} = await exportFile(page);

  // Xóa bản trên máy rồi nạp lại file
  await page.locator("#wipe").click();
  await page.getByRole("button", {name: "Xóa bản trên máy này", exact: true}).last().click();
  await expect(page.locator("#toast")).toContainText("Đã xóa bản tiến độ");
  expect(Object.keys((await ls(page, "rrl-state")).done)).toHaveLength(0);

  await page.locator("#impFile").setInputFiles({name: "tien-do.json", mimeType: "application/json", buffer: Buffer.from(text)});
  await expect(page.locator("#toast")).toContainText("Đã nạp và gộp");
  const st = await ls(page, "rrl-state");
  expect(st.done).toMatchObject({"0-0": true, "0-1": true});

  // File sai dạng
  await page.locator("#impFile").setInputFiles("tests/fixtures/tien-do-sai.json");
  await expect(page.locator("#toast")).toContainText("không đúng định dạng");
  // File quá lớn (> 5 MB)
  await page.locator("#impFile").setInputFiles({name: "to.json", mimeType: "application/json", buffer: Buffer.alloc(5 * 1024 * 1024 + 10, 32)});
  await expect(page.locator("#toast")).toContainText("quá lớn");
  // Không có gì bị hỏng
  expect((await ls(page, "rrl-state")).done).toMatchObject({"0-0": true, "0-1": true});
});

test("file tiến độ chứa khóa độc (__proto__, mã lạ) không làm bẩn dữ liệu", async ({page}) => {
  await page.goto("./#cai-dat");
  const evil = {state: {v: 1, t: {"d:0-0": Date.now() - 1000, "d:__proto__": Date.now() - 1000, "d:99-99": Date.now() - 1000},
    done: {"0-0": true, "99-99": true}}};
  await page.locator("#impFile").setInputFiles({name: "x.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(evil))});
  await expect(page.locator("#toast")).toContainText("Đã nạp");
  const st = await ls(page, "rrl-state");
  expect(Object.keys(st.done)).toEqual(["0-0"]);
});
