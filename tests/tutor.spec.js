import {test, expect, seed} from "./fixtures.js";

const KEY = "sk-ant-khoa-gia-123";
const ev = (type, data = {}) => `event: ${type}\ndata: ${JSON.stringify({type, ...data})}\n\n`;
const delta = text => ev("content_block_delta", {index: 0, delta: {type: "text_delta", text}});
const sse = (text, {inp = 12, out = 34} = {}) => [
  ev("message_start", {message: {id: "m1", usage: {input_tokens: inp, output_tokens: 1}}}),
  delta(text.slice(0, 8)),
  delta(text.slice(8)),
  ev("message_delta", {delta: {stop_reason: "end_turn"}, usage: {output_tokens: out}}),
  ev("message_stop"),
].join("");
const CORS = {"access-control-allow-origin": "*"};
const route = (page, h) => page.context().route("https://api.anthropic.com/**", h);
const streamOk = body => r => r.fulfill({status: 200, headers: {...CORS, "content-type": "text/event-stream"}, body});
const apiErr = (status, message, headers = {}) => r => r.fulfill({
  status, headers: {...CORS, "content-type": "application/json", ...headers},
  body: JSON.stringify({type: "error", error: {type: "api_error", message}})});
const month = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); };
const usage = page => page.evaluate(() => JSON.parse(localStorage.getItem("rrl-usage")));
const WITH_KEY = {"rrl-settings": {apiKey: KEY}};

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
  await expect(page.locator("#ansBox")).toContainText("Gia sư trong app cần khóa API");
  await expect(page.locator("#ansBox a[href='#cai-dat']")).toBeVisible();
  await page.waitForTimeout(300);
  expect(calls).toEqual([]);
});

const qOf = href => { const u = new URL(href); return u.origin + u.pathname + "|" + u.searchParams.get("q"); };

test("không có khóa: link hỏi Claude của tôi mở claude.ai với câu hỏi và bối cảnh điền sẵn, không kèm mã BEP", async ({page}) => {
  await seed(page, {"rrl-bep": {"ZZBEPBIMAT": "mã nội bộ"}});
  await openTutorAndAsk(page, "Level với Grid khác nhau thế nào?");
  const a = page.locator("#ansBox a[data-ext]");
  await expect(a).toBeVisible();
  await expect(a).toHaveAttribute("target", "_blank");
  await expect(a).toHaveAttribute("rel", /noopener/);
  const [base, q] = qOf(await a.getAttribute("href")).split("|");
  expect(base).toBe("https://claude.ai/new");
  expect(q).toContain("Câu hỏi của học viên: Level với Grid khác nhau thế nào?");
  expect(q).toContain("Bối cảnh bài học:");
  expect(q).toContain("Bài tập NP01");
  expect(q).toContain("Bạn là gia sư Revit 2027");
  expect(q).not.toContain("ZZBEPBIMAT");
  expect(q).not.toContain("Không dùng ký hiệu #");   // claude.ai hiển thị được markdown
  expect(q.length).toBeLessThan(14000);             // claude.ai cắt phần điền sẵn dài hơn khoảng 14.000 ký tự
});

test("không có khóa: Tạo trắc nghiệm đưa link claude.ai hỏi từng câu", async ({page}) => {
  await seed(page, {});
  if (!(await page.locator("#ask").isVisible())) await page.locator("#askTop, #fab").filter({visible: true}).first().click();
  await page.locator("#quizBtn").click();
  const q = qOf(await page.locator("#quizBox a[data-ext]").getAttribute("href")).split("|")[1];
  expect(q).toContain("Soạn 3 câu hỏi trắc nghiệm");
  expect(q).toContain("Hỏi tôi từng câu một");
});

test("link Hỏi Claude của tôi dưới ô hỏi: lấy câu đang gõ; ô trống thì nhắc gõ trước, không mở tab", async ({page}) => {
  await seed(page, {});
  await page.context().route("https://claude.ai/**", r => r.fulfill({status: 200, contentType: "text/html", body: "<title>claude giả</title>"}));
  if (!(await page.locator("#ask").isVisible())) await page.locator("#askTop, #fab").filter({visible: true}).first().click();
  let popups = 0;
  page.context().on("page", () => popups++);
  await page.locator("#extLink").click();
  await expect(page.locator("#ansBox")).toContainText("Gõ câu hỏi");
  await expect(page.locator("#ask")).toBeFocused();
  await page.waitForTimeout(300);
  expect(popups).toBe(0);
  await page.locator("#ask").fill("Sheet là gì?");
  const [tab] = await Promise.all([page.context().waitForEvent("page"), page.locator("#extLink").click()]);
  await tab.waitForLoadState();
  const q = qOf(tab.url()).split("|")[1];
  expect(q).toContain("Câu hỏi của học viên: Sheet là gì?");
  await tab.close();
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

test("truyền luồng xong: bộ đếm cộng lượt, token và chi phí ước tính; hiện ở Cài đặt", async ({page}) => {
  await route(page, streamOk(sse("Level là cao độ tầng.", {inp: 100000, out: 20000})));
  await seed(page, WITH_KEY);   // model mặc định Sonnet 5.5: 0,1 triệu x 2 + 0,02 triệu x 10 = 0,4 USD
  await openTutorAndAsk(page);
  await expect(page.locator("#ansBox .ans")).toHaveText("Level là cao độ tầng.");
  await expect(page.locator("#askBtn")).toBeEnabled();
  const u = await usage(page);
  expect(u).toMatchObject({m: month(), n: 1, in: 100000, out: 20000});
  expect(u.usd).toBeCloseTo(0.4, 5);
  await page.evaluate(() => { location.hash = "#cai-dat"; });
  await expect(page.locator("#useStat")).toContainText("1 lượt hỏi");
  await expect(page.locator("#useStat")).toContainText("0,400 USD");
  await expect(page.locator("#useStat")).toContainText("Chưa đặt hạn mức");
  // Đặt hạn mức rồi đặt lại bộ đếm
  await page.locator("#limitUsd").fill("2");
  await page.locator("#limitUsd").blur();
  await expect(page.locator("#useStat")).toContainText("trên hạn mức 2,00 USD");
  expect((await page.evaluate(() => JSON.parse(localStorage.getItem("rrl-settings")))).limitUsd).toBe(2);
  await page.locator("#useReset").click();
  await expect(page.locator("#useStat")).toContainText("0 lượt hỏi");
  expect(await usage(page)).toBeNull();
});

test("yêu cầu gửi effort và trần max_tokens đủ rộng cho phần suy nghĩ", async ({page}) => {
  let body = null;
  await route(page, r => { body = r.request().postDataJSON(); return streamOk(sse("OK.", {inp: 10, out: 5}))(r); });
  await seed(page, WITH_KEY);
  await openTutorAndAsk(page);
  await expect(page.locator("#ansBox .ans")).toHaveText("OK.");
  expect(body.output_config).toEqual({effort: "medium"});
  expect(body.max_tokens).toBeGreaterThanOrEqual(4000);
  expect(body.stream).toBe(true);
});

test("model Haiku tính giá riêng; bộ đếm không đi vào file tiến độ", async ({page}) => {
  await route(page, streamOk(sse("Câu trả lời ngắn.", {inp: 1000000, out: 100000})));
  await seed(page, {"rrl-settings": {apiKey: KEY, model: "claude-haiku-5-5"}});   // 1 x 0,1 + 0,1 x 0,5 = 0,15 USD
  await openTutorAndAsk(page);
  await expect(page.locator("#ansBox .ans")).toHaveText("Câu trả lời ngắn.");
  expect((await usage(page)).usd).toBeCloseTo(0.15, 5);
  expect(await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem("rrl-state") || "{}")))).not.toContain("usd");
});

test("chạm hạn mức tháng: không gửi request, chỉ về Cài đặt", async ({page}) => {
  const calls = [];
  await route(page, r => { calls.push(r.request().method()); r.abort(); });
  await seed(page, {"rrl-settings": {apiKey: KEY, limitUsd: 1}, "rrl-usage": {m: month(), n: 3, in: 1, out: 1, usd: 1.5}});
  await openTutorAndAsk(page);
  await expect(page.locator("#ansBox")).toContainText("Đã chạm hạn mức 1,00 USD");
  await expect(page.locator("#ansBox a[href='#cai-dat']")).toBeVisible();
  await expect(page.locator("#askBtn")).toBeEnabled();
  await page.locator("#quizBtn").click();
  await expect(page.locator("#quizBox")).toContainText("Đã chạm hạn mức");
  await page.waitForTimeout(300);
  expect(calls).toEqual([]);
});

test("bộ đếm của tháng cũ không tính vào tháng này", async ({page}) => {
  await route(page, streamOk(sse("Xin chào bạn.")));
  await seed(page, {"rrl-settings": {apiKey: KEY, limitUsd: 1}, "rrl-usage": {m: "2020-01", n: 9, in: 1, out: 1, usd: 50}});
  await openTutorAndAsk(page);
  await expect(page.locator("#ansBox .ans")).toHaveText("Xin chào bạn.");
  expect(await usage(page)).toMatchObject({m: month(), n: 1});
});

test("lỗi 401: báo khóa sai, không lộ khóa ra trang, không có nút Thử lại", async ({page}) => {
  await route(page, apiErr(401, "invalid x-api-key"));
  await seed(page, WITH_KEY);
  await openTutorAndAsk(page);
  await expect(page.locator("#ansBox .ans-err")).toContainText("Khóa API sai");
  await expect(page.locator("#ansBox [data-retry]")).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText(KEY);
  expect(await usage(page)).toBeNull();   // yêu cầu bị từ chối không tính lượt
});

test("lỗi 403: báo không có quyền", async ({page}) => {
  await route(page, apiErr(403, "forbidden"));
  await seed(page, WITH_KEY);
  await openTutorAndAsk(page);
  await expect(page.locator("#ansBox .ans-err")).toContainText("không có quyền");
});

test("lỗi 429: báo quá nhiều yêu cầu kèm retry-after, bấm Thử lại thì hỏi lại được", async ({page}) => {
  let n = 0;
  await route(page, r => {
    n++;
    return n === 1 ? apiErr(429, "rate limited", {"retry-after": "30", "access-control-expose-headers": "retry-after"})(r)
      : streamOk(sse("Lần hai đã được."))(r);
  });
  await seed(page, WITH_KEY);
  await openTutorAndAsk(page);
  await expect(page.locator("#ansBox .ans-err")).toContainText("Quá nhiều yêu cầu");
  await expect(page.locator("#ansBox .ans-err")).toContainText("30 giây");
  await page.locator("#ansBox [data-retry]").click();
  await expect(page.locator("#ansBox .ans")).toHaveText("Lần hai đã được.");
  expect(n).toBe(2);
});

test("lỗi 500 và 529: báo máy chủ lỗi / quá tải, có nút Thử lại", async ({page}) => {
  let st = 500;
  await route(page, r => apiErr(st, "boom")(r));
  await seed(page, WITH_KEY);
  await openTutorAndAsk(page);
  await expect(page.locator("#ansBox .ans-err")).toContainText("Máy chủ Claude đang gặp lỗi (500)");
  await expect(page.locator("#ansBox [data-retry]")).toBeVisible();
  st = 529;
  await page.locator("#ansBox [data-retry]").click();
  await expect(page.locator("#ansBox .ans-err")).toContainText("quá tải");
});

test("lỗi 400: hiện đúng thông báo của API", async ({page}) => {
  await route(page, apiErr(400, "max_tokens: số không hợp lệ"));
  await seed(page, WITH_KEY);
  await openTutorAndAsk(page);
  await expect(page.locator("#ansBox .ans-err")).toContainText("(400): max_tokens: số không hợp lệ");
  await expect(page.locator("#ansBox [data-retry]")).toHaveCount(0);
});

test("hết tiền (400 có chữ credit balance): báo nạp tiền", async ({page}) => {
  await route(page, apiErr(400, "Your credit balance is too low to access the Anthropic API."));
  await seed(page, WITH_KEY);
  await openTutorAndAsk(page);
  await expect(page.locator("#ansBox .ans-err")).toContainText("hết tiền");
});

test("mất kết nối (fetch bị ngắt): báo lỗi mạng và có nút Thử lại", async ({page}) => {
  await route(page, r => r.abort());
  await seed(page, WITH_KEY);
  await openTutorAndAsk(page);
  await expect(page.locator("#ansBox .ans-err")).toContainText("Không kết nối được tới Claude");
  await expect(page.locator("#ansBox [data-retry]")).toBeVisible();
  await expect(page.locator("#askBtn")).toBeEnabled();
});

test("trình duyệt báo offline: báo không có mạng và không gửi request", async ({page, context}) => {
  const calls = [];
  await route(page, r => { calls.push(1); r.abort(); });
  await seed(page, WITH_KEY);
  await context.setOffline(true);
  await openTutorAndAsk(page);
  await expect(page.locator("#ansBox")).toContainText("Không có mạng");
  expect(calls).toEqual([]);
  await context.setOffline(false);
});

test("lỗi giữa luồng: giữ phần đã nhận và ghi rõ chưa đầy đủ", async ({page}) => {
  const body = ev("message_start", {message: {id: "m1", usage: {input_tokens: 500, output_tokens: 1}}}) + delta("Bước 1: mở tab Architecture.")
    + ev("error", {error: {type: "overloaded_error", message: "Overloaded"}});
  await route(page, streamOk(body));
  await seed(page, WITH_KEY);
  await openTutorAndAsk(page);
  await expect(page.locator("#ansBox .ans")).toHaveText("Bước 1: mở tab Architecture.");
  await expect(page.locator("#ansBox .ans-err")).toContainText("chưa đầy đủ");
  await expect(page.locator("#ansBox .ans-err")).toContainText("quá tải");
  await expect(page.locator("#ansBox [data-retry]")).toBeVisible();
  expect((await usage(page)).n).toBe(1);   // lượt đã tới máy chủ vẫn được đếm
});

test("luồng đứt không có message_stop: giữ phần đã nhận, báo bị ngắt", async ({page}) => {
  await route(page, streamOk(ev("message_start", {message: {usage: {input_tokens: 10, output_tokens: 1}}}) + delta("Phần dở dang")));
  await seed(page, WITH_KEY);
  await openTutorAndAsk(page);
  await expect(page.locator("#ansBox .ans")).toHaveText("Phần dở dang");
  await expect(page.locator("#ansBox .ans-err")).toContainText("chưa đầy đủ");
  await expect(page.locator("#ansBox .ans-err")).toContainText("ngắt giữa chừng");
});

test("nút Dừng: ngắt khi đang chờ, mở lại nút Hỏi", async ({page}) => {
  await route(page, () => { /* treo, không trả lời */ });
  await seed(page, WITH_KEY);
  await openTutorAndAsk(page);
  await expect(page.locator("#stopBtn")).toBeVisible();
  await expect(page.locator("#askBtn")).toBeDisabled();
  await page.locator("#stopBtn").click();
  await expect(page.locator("#ansBox")).toContainText("Bạn đã dừng");
  await expect(page.locator("#stopBtn")).toBeHidden();
  await expect(page.locator("#askBtn")).toBeEnabled();
});

const QUIZ = [1, 2, 3].map(i => ({q: `Câu ${i}?`, o: [`A${i}`, `B${i}`, `C${i}`, `D${i}`], a: i % 4, why: `Vì ${i}`}));
const jsonOk = text => r => r.fulfill({status: 200, headers: {...CORS, "content-type": "application/json"},
  body: JSON.stringify({content: [{type: "text", text}], stop_reason: "end_turn", usage: {input_tokens: 700, output_tokens: 300}})});

test("trắc nghiệm: đọc được JSON kèm chữ thừa và rào mã, và tính vào bộ đếm", async ({page}) => {
  await route(page, jsonOk("Đây là bộ câu hỏi:\n```json\n" + JSON.stringify(QUIZ) + "\n```\nChúc bạn học tốt!"));
  await seed(page, WITH_KEY);
  if (!(await page.locator("#quizBtn").isVisible())) await page.locator("#askTop, #fab").filter({visible: true}).first().click();
  await page.locator("#quizBtn").click();
  await expect(page.locator("#quizBox .q")).toHaveCount(3);
  await page.locator("#quizBox .q").first().locator(".opt").first().click();
  expect(await usage(page)).toMatchObject({n: 1, in: 700, out: 300});
});

test("trắc nghiệm: JSON bị cắt cụt vẫn lấy được các câu đủ, JSON hỏng thì báo thân thiện", async ({page}) => {
  let text = JSON.stringify(QUIZ).slice(0, -40);   // câu cuối bị cắt giữa chừng
  await route(page, r => jsonOk(text)(r));
  await seed(page, WITH_KEY);
  if (!(await page.locator("#quizBtn").isVisible())) await page.locator("#askTop, #fab").filter({visible: true}).first().click();
  await page.locator("#quizBtn").click();
  await expect(page.locator("#quizBox .q")).toHaveCount(2);
  text = "Xin lỗi, tôi không soạn được [không phải JSON";
  await page.locator("#quizBtn").click();
  await expect(page.locator("#quizBox")).toContainText("không đọc được");
  await expect(page.locator("#quizBox [data-retry]")).toBeVisible();
  await expect(page.locator("#quizBtn")).toBeEnabled();
});

test("trắc nghiệm: lựa chọn rỗng không làm lệch đáp án", async ({page}) => {
  const q = [{q: "Câu có lựa chọn rỗng", o: ["", "Sai", "Đúng", "Sai nữa"], a: 2, why: "x"}];
  await route(page, jsonOk(JSON.stringify(q)));
  await seed(page, WITH_KEY);
  if (!(await page.locator("#quizBtn").isVisible())) await page.locator("#askTop, #fab").filter({visible: true}).first().click();
  await page.locator("#quizBtn").click();
  const opts = page.locator("#quizBox .q .opt");
  await expect(opts).toHaveCount(3);
  await opts.nth(1).click();   // "Đúng" sau khi bỏ lựa chọn rỗng
  await expect(opts.nth(1)).toHaveClass(/ok/);
  await expect(page.locator("#score")).toContainText("Đúng 1/1");
});

test("điện thoại: bấm link trong tờ gia sư sang Cài đặt, Back một lần là về trang trước, không thừa bước", async ({page}) => {
  await page.setViewportSize({width: 390, height: 800});
  await seed(page, {});
  await page.evaluate(() => { location.hash = "#lo-trinh"; });
  await expect(page).toHaveURL(/#lo-trinh$/);
  const len0 = await page.evaluate(() => history.length);
  await openTutorAndAsk(page);   // chưa có khóa: hiện link "Dán khóa API ở Cài đặt"
  await page.locator("#ansBox a[href='#cai-dat']").click();
  await expect(page).toHaveURL(/#cai-dat$/);
  expect(await page.evaluate(() => history.length)).toBe(len0 + 1);
  await page.goBack();
  await expect(page).toHaveURL(/#lo-trinh$/);
});
