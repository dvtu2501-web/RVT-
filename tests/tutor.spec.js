import {test, expect, seed} from "./fixtures.js";

const KEY = "sk-ant-khoa-gia-123";
const sse = text => [
  `event: message_start\ndata: ${JSON.stringify({type: "message_start", message: {id: "m1"}})}\n\n`,
  `event: content_block_delta\ndata: ${JSON.stringify({type: "content_block_delta", index: 0, delta: {type: "text_delta", text: text.slice(0, 8)}})}\n\n`,
  `event: content_block_delta\ndata: ${JSON.stringify({type: "content_block_delta", index: 0, delta: {type: "text_delta", text: text.slice(8)}})}\n\n`,
  `event: message_stop\ndata: ${JSON.stringify({type: "message_stop"})}\n\n`,
].join("");
const CORS = {"access-control-allow-origin": "*"};

async function openTutorAndAsk(page, q = "Level là gì?") {
  // Màn rộng: ngăn gia sư ghim sẵn. Màn hẹp: mở bằng nút nổi hoặc nút trên thanh trên.
  if (!(await page.locator("#ask").isVisible())) await page.locator("#askTop, #fab").filter({visible: true}).first().click();
  await page.locator("#ask").fill(q);
  await page.locator("#askBtn").click();
}

test("không có khóa: hiện hướng dẫn và không gửi request nào", async ({page}) => {
  const calls = [];
  await page.context().route("https://api.anthropic.com/**", r => { calls.push(r.request().method()); r.abort(); });
  await page.goto("./");
  await openTutorAndAsk(page);
  await expect(page.locator("#ansBox")).toContainText("Gia sư cần khóa API");
  await expect(page.locator("#ansBox a[href='#cai-dat']")).toBeVisible();
  await page.waitForTimeout(300);
  expect(calls).toEqual([]);
});

test("có khóa giả: câu trả lời truyền luồng hiện ra; header x-api-key đúng, không có Referer", async ({page}) => {
  const seen = [];
  await page.context().route("https://api.anthropic.com/**", async r => {
    const req = r.request();
    if (req.method() === "POST") seen.push({headers: await req.allHeaders(), body: req.postDataJSON(), url: req.url()});
    await r.fulfill({status: 200, headers: {...CORS, "content-type": "text/event-stream"}, body: sse("Level là cao độ tầng trong Revit.")});
  });
  await seed(page, {"rrl-settings": {apiKey: KEY}});
  await openTutorAndAsk(page, "Level là gì?");
  await expect(page.locator("#ansBox .ans")).toHaveText("Level là cao độ tầng trong Revit.");
  expect(seen).toHaveLength(1);
  expect(seen[0].url).toBe("https://api.anthropic.com/v1/messages");
  expect(seen[0].headers["x-api-key"]).toBe(KEY);
  expect(seen[0].headers["referer"]).toBeUndefined();
  expect(seen[0].headers["anthropic-version"]).toBe("2023-06-01");
  expect(seen[0].body.stream).toBe(true);
  expect(seen[0].body.messages[0].content).toContain("Level là gì?");
  await expect(page.locator("#askBtn")).toBeEnabled();
});

test("phản hồi 401: báo khóa sai", async ({page}) => {
  await page.context().route("https://api.anthropic.com/**", r => r.fulfill({
    status: 401, headers: {...CORS, "content-type": "application/json"},
    body: JSON.stringify({type: "error", error: {type: "authentication_error", message: "invalid x-api-key"}})}));
  await seed(page, {"rrl-settings": {apiKey: KEY}});
  await openTutorAndAsk(page);
  await expect(page.locator("#ansBox .ans-err")).toContainText("Khóa API sai");
  await expect(page.locator("#askBtn")).toBeEnabled();
});
