import {test, expect, seed, ls} from "./fixtures.js";
import fs from "node:fs";

/* Lưu kết quả trắc nghiệm, ôn tập ngắt quãng, thống kê 7 ngày, tìm bài học.
   Thời gian điều khiển bằng ngày trong dữ liệu gieo sẵn (hạn ôn hôm qua, hôm nay, ngày mai), không chờ thật. */

const KEY = "sk-ant-khoa-gia-123";
const CORS = {"access-control-allow-origin": "*"};
const pad = n => String(n).padStart(2, "0");
const day = (off = 0) => { const d = new Date(); d.setDate(d.getDate() + off); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
const DAY = 864e5;
/* Một câu đã lưu: lựa chọn đúng là "Đúng <q>" ở vị trí a */
const item = (q, {a = 0, b = 1, due = day(), h = [], at = 1}) => {
  const o = ["Sai một", "Sai hai", "Sai ba"]; o.splice(a, 0, "Đúng " + q);
  return {q, o, a, why: "Vì " + q, c: -1, ok: false, b, due, h, at};
};
const state = (quiz, extra = {}) => {
  const t = {}; for (const id of Object.keys(quiz)) t["q:" + id] = Date.now() - 1000;
  return {v: 1, done: {}, rel: {}, notes: {}, days: {}, quiz, cur: 0, ...extra, t: {...t, ...(extra.t || {})}};
};
const jsonOk = text => r => r.fulfill({status: 200, headers: {...CORS, "content-type": "application/json"},
  body: JSON.stringify({content: [{type: "text", text}], stop_reason: "end_turn", usage: {input_tokens: 10, output_tokens: 10}})});
const noApi = async page => { const calls = []; await page.context().route("https://api.anthropic.com/**", r => { calls.push(1); r.abort(); }); return calls; };

test("trả lời trắc nghiệm của gia sư: câu, tuần, lựa chọn, đúng/sai và ngày được lưu vào tiến độ", async ({page}) => {
  await page.setViewportSize({width: 1300, height: 900});
  const QUIZ = [1, 2, 3].map(i => ({q: `Câu ${i}?`, o: [`A${i}`, `B${i}`, `C${i}`, `D${i}`], a: i % 4, why: `Vì ${i}`}));
  await page.context().route("https://api.anthropic.com/**", jsonOk(JSON.stringify(QUIZ)));
  await seed(page, {"rrl-settings": {apiKey: KEY}, "rrl-state": state({}, {cur: 3, t: {cur: 1}})});
  await page.locator("#quizBtn").click();
  const qs = page.locator("#quizBox .q");
  await expect(qs).toHaveCount(3);
  await qs.nth(0).locator(".opt").nth(0).click();   // sai (đúng là 1)
  await qs.nth(1).locator(".opt").nth(2).click();   // đúng
  await qs.nth(2).locator(".opt").nth(3).click();   // đúng
  await expect(page.locator("#score")).toContainText("Đúng 2/3");
  await expect(page.locator("#quizBox a[href='#on-tap']")).toBeVisible();

  const st = await ls(page, "rrl-state");
  const ids = Object.keys(st.quiz);
  expect(ids).toHaveLength(3);
  for (const id of ids) { expect(id).toMatch(/^3-[0-9a-z]+$/); expect(typeof st.t["q:" + id]).toBe("number"); }
  const by = q => Object.values(st.quiz).find(x => x.q === q);
  expect(by("Câu 1?")).toMatchObject({o: ["A1", "B1", "C1", "D1"], a: 1, why: "Vì 1", c: 0, ok: false, b: 1, due: day(1), h: [[day(), 0]]});
  expect(by("Câu 2?")).toMatchObject({a: 2, c: 2, ok: true, b: 2, due: day(3), h: [[day(), 1]]});
  // Hôm nay: chưa câu nào đến hạn, thẻ Ôn tập báo ngày kế tiếp
  await expect(page.locator("#tdReview .rv-card")).toContainText("Hôm nay không có câu nào cần ôn");
  await expect(page.locator("#tdReview .rv-card")).toContainText(String(+day(1).slice(8)) + "/" + String(+day(1).slice(5, 7)));
});

test("ôn tập: câu đến hạn hiện trên Hôm nay; đúng thì lên hộp, sai thì về hộp 1; không gọi API", async ({page}) => {
  const calls = await noApi(page);
  const quiz = {
    "1-aaa": item("Level là gì", {a: 2, b: 2, due: day(-1), h: [[day(-4), 1]], at: 10}),
    "2-bbb": item("Grid là gì", {a: 0, b: 3, due: day(), at: 20}),
    "2-ccc": item("Chưa đến hạn", {b: 1, due: day(1), at: 30}),
  };
  await seed(page, {"rrl-state": state(quiz)});
  await expect(page.locator("#tdReview .rv-card")).toContainText("2 câu trắc nghiệm cần ôn hôm nay");
  await page.locator("#tdReview").getByRole("link", {name: "Ôn ngay"}).click();
  await expect(page).toHaveURL(/#on-tap$/);
  await expect(page.locator("#tbTitle")).toHaveText("Ôn tập");
  await expect(page.locator(".rv-pos")).toContainText("Câu 1 / 2");
  await expect(page.locator(".rv-q .q-t")).toHaveText("Level là gì");   // hạn sớm nhất trước

  // Câu 1 đúng: hộp 2 -> 3, hạn sau 7 ngày
  await page.locator(".rv-q .opt", {hasText: "Đúng Level là gì"}).click();
  await expect(page.locator("#rvRes")).toContainText("Đúng. Hỏi lại sau 7 ngày");
  await expect(page.locator(".rv-q .why")).toHaveText("Vì Level là gì");
  await expect(page.locator("[data-act=rv-next]")).toBeFocused();
  let st = await ls(page, "rrl-state");
  expect(st.quiz["1-aaa"]).toMatchObject({b: 3, due: day(7), ok: true, c: 2, h: [[day(-4), 1], [day(), 1]], at: 10});
  expect(Object.keys(st.quiz)).toHaveLength(3);   // cập nhật đúng mục cũ, không sinh mục mới

  // Câu 2 sai: hộp 3 -> 1, hỏi lại ngày mai
  await page.locator("[data-act=rv-next]").click();
  await expect(page.locator(".rv-pos")).toContainText("Câu 2 / 2");
  await page.locator(".rv-q .opt", {hasText: "Sai hai"}).click();
  await expect(page.locator("#rvRes")).toContainText("hỏi lại ngày mai");
  await expect(page.locator(".rv-q .opt.no")).toContainText("Sai hai");
  await expect(page.locator(".rv-q .opt.ok")).toContainText("Đúng Grid là gì");
  st = await ls(page, "rrl-state");
  expect(st.quiz["2-bbb"]).toMatchObject({b: 1, due: day(1), ok: false, h: [[day(), 0]]});
  expect(st.quiz["2-ccc"]).toMatchObject({b: 1, due: day(1), h: []});   // câu chưa đến hạn không bị đụng

  await page.getByRole("button", {name: "Xem kết quả"}).click();
  await expect(page.locator("#rvSum")).toContainText("Xong lượt ôn: đúng 1 / 2 câu");
  await page.getByRole("link", {name: "Về Hôm nay", exact: true}).click();
  await expect(page.locator("#tdReview .rv-card")).toContainText("Hôm nay không có câu nào cần ôn");
  // Mở lại màn Ôn tập: hết câu đến hạn
  await page.goto("./#on-tap");
  await expect(page.locator("#review .empty")).toContainText("Hôm nay không có câu nào cần ôn");
  expect(calls).toEqual([]);
});

test("ôn tập khi chưa có câu nào: hướng dẫn mở gia sư; Hôm nay không hiện thẻ", async ({page}) => {
  await page.setViewportSize({width: 900, height: 800});
  await page.goto("./");
  await expect(page.locator("#tdReview")).toBeEmpty();
  await page.goto("./#on-tap");
  await expect(page.locator("#review .empty")).toContainText("Chưa có câu nào để ôn");
  await page.getByRole("button", {name: "Mở gia sư"}).click();
  await expect(page.locator("#ask")).toBeFocused();
});

test("thống kê 7 ngày đúng với dữ liệu gieo sẵn", async ({page}) => {
  const now = Date.now();
  const quiz = {
    "0-q1": item("Một", {due: day(), h: [[day(-10), 0], [day(-6), 1], [day(), 1]]}),
    "0-q2": item("Hai", {due: day(2), h: [[day(-1), 0], [day(), 1]]}),
    "0-q3": item("Ba", {due: day(-3), h: [[day(-8), 1]]}),
  };
  await seed(page, {"rrl-state": state(quiz, {
    done: {"0-0": true, "0-1": true, "0-2": true, "0-3": false},
    days: {[day()]: 1, [day(-1)]: 1, [day(-2)]: 1, [day(-5)]: 1, [day(-10)]: 1},
    t: {"d:0-0": now - 3600e3, "d:0-1": now - 2 * DAY, "d:0-2": now - 30 * DAY, "d:0-3": now - 3600e3},
  })});
  await page.goto("./#lo-trinh");
  const s = page.locator("#mapStats");
  await expect(s.locator("h2")).toHaveText("7 ngày qua");
  const tile = n => s.locator(".st").nth(n);
  await expect(tile(0)).toContainText("2 việc trong 7 ngày");
  await expect(tile(0)).toContainText("Tổng 3 / 93 việc, 3%");
  await expect(tile(0).getByRole("progressbar")).toHaveAttribute("aria-valuenow", "3");
  await expect(tile(0).getByRole("progressbar")).toHaveAttribute("aria-valuemax", "93");
  await expect(tile(1)).toContainText("4 / 7 ngày");
  await expect(tile(1)).toContainText("Liên tiếp 3 ngày");
  await expect(tile(1).locator(".st-days i.on")).toHaveCount(4);
  await expect(tile(2)).toContainText("3 / 4 câu đúng, 75%");
  await expect(tile(2).getByRole("progressbar")).toHaveAttribute("aria-valuetext", "3 trên 4 câu đúng");
  await expect(tile(3)).toContainText("2 câu");
  await tile(3).getByRole("link", {name: "Ôn ngay"}).click();
  await expect(page).toHaveURL(/#on-tap$/);
  await expect(page.locator(".rv-pos")).toContainText("Câu 1 / 2");
});

test("tìm bài học: có dấu và không dấu; kết quả mở đúng tuần, thuật ngữ, pháp lý", async ({page}) => {
  await page.goto("./");
  await page.keyboard.press("Control+k");
  await expect(page).toHaveURL(/#tra-cuu\/bai-hoc$/);
  await expect(page.locator("#lkQ")).toBeFocused();
  for (const q of ["dốc thoát nước", "DOC THOAT nuoc"]) {
    await page.locator("#lkQ").fill(q);
    const hit = page.locator("#sres a[href='#hom-nay/5']");
    await expect(hit).toBeVisible();
    await expect(hit.locator("mark").first()).toHaveText(/dốc/i);
  }
  await page.locator("#sres a[href='#hom-nay/5']").click();
  await expect(page).toHaveURL(/#hom-nay$/);
  await expect(page.locator("#weekTitle")).toHaveText("Tuần 5: Sàn và mái");
  expect((await ls(page, "rrl-state")).cur).toBe(5);

  // Thuật ngữ: mở đúng mục trong từ điển
  await page.goto("./#tra-cuu/bai-hoc");
  await page.locator("#lkQ").fill("khung ten");
  const g = page.locator("#sres a[data-g]", {hasText: "Title Block"});
  await expect(g).toBeVisible();
  const gi = await g.getAttribute("data-g");
  await g.click();
  await expect(page).toHaveURL(/#tra-cuu\/tu-dien$/);
  await expect(page.locator("#g-" + gi)).toBeVisible();

  // Pháp lý: mang theo từ đang tìm
  await page.goto("./#tra-cuu/bai-hoc");
  await page.locator("#lkQ").fill("giay phep");
  await expect(page.locator("#sres #sH-l")).toBeVisible();
  await page.locator("#sres a[data-lq]").first().click();
  await expect(page).toHaveURL(/#tra-cuu\/phap-ly$/);
  await expect(page.locator("#lkQ")).toHaveValue("giay phep");
  await expect(page.locator("#facts .fact, #law tbody tr").first()).toBeVisible();

  // Tab khác vẫn giữ ô tìm riêng; ví dụ điền sẵn ô tìm
  await page.goto("./#tra-cuu/bai-hoc");
  await page.locator("#lkQ").fill("");
  await page.locator("#sres [data-ex]").first().click();
  await expect(page.locator("#lkQ")).toHaveValue("tường");
  await expect(page.locator("#sres .s-hit").first()).toBeVisible();
});

test("tìm bài học: chữ gõ vào không chèn được HTML", async ({page}) => {
  await page.goto("./#tra-cuu/bai-hoc");
  const evil = `<img src=x onerror="window.__x=1"><b>đậm</b>`;
  await page.locator("#lkQ").fill(evil);
  await expect(page.locator("#sres .empty")).toContainText(evil);
  await expect(page.locator("#sres img, #sres b")).toHaveCount(0);
  expect(await page.evaluate(() => window.__x)).toBeUndefined();
  // Hash tuần ngoài phạm vi: về Hôm nay, không đổi tuần
  await page.goto("./#hom-nay/99");
  await expect(page).toHaveURL(/#hom-nay$/);
  await expect(page.locator("#weekTitle")).toContainText("Tuần 0");
});

async function exportFile(page) {
  await page.goto("./#cai-dat");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.locator("#exp").click()]);
  return fs.readFileSync(await dl.path(), "utf8");
}
const importText = (page, text) => page.locator("#impFile").setInputFiles({name: "x.json", mimeType: "application/json", buffer: Buffer.from(text)});

test("xuất rồi nạp lại giữ nguyên câu ôn tập; file bản cũ (không có quiz) vẫn nạp được", async ({page}) => {
  const quiz = {"1-aaa": item("Level là gì", {b: 3, due: day(2), h: [[day(-1), 1]], at: 5}), "4-bbb": item("Sheet là gì", {a: 3, at: 6})};
  await seed(page, {"rrl-state": state(quiz)});
  const text = await exportFile(page);
  expect(JSON.parse(text).state.quiz).toEqual(quiz);

  await page.locator("#wipe").click();
  await page.getByRole("button", {name: "Xóa bản trên máy này", exact: true}).last().click();
  await expect(page.locator("#toast")).toContainText("Đã xóa bản tiến độ");
  expect((await ls(page, "rrl-state")).quiz).toEqual({});

  await importText(page, text);
  await expect(page.locator("#toast")).toContainText("Đã nạp và gộp");
  expect((await ls(page, "rrl-state")).quiz).toEqual(quiz);

  // File của bản trước (không có quiz, không có khóa q:): vẫn nạp, câu ôn tập đang có giữ nguyên
  const old = {app: "revit-residence-lab", exported: "2026-11-01T00:00:00.000Z",
    state: {v: 1, done: {"0-0": true, "0-1": true}, rel: {"2": true}, notes: {"0": "ghi chú cũ"}, days: {"2026-11-01": 1}, cur: 1,
      t: {"d:0-0": Date.now() - 5000, "d:0-1": Date.now() - 5000, "r:2": Date.now() - 5000, "n:0": Date.now() - 5000, "day:2026-11-01": Date.now() - 5000, cur: Date.now() - 5000}}};
  await importText(page, JSON.stringify(old));
  await expect(page.locator("#toast")).toContainText("Đã nạp và gộp");
  const st = await ls(page, "rrl-state");
  expect(st.done).toMatchObject({"0-0": true, "0-1": true});
  expect(st.notes["0"]).toBe("ghi chú cũ");
  expect(st.cur).toBe(1);
  expect(st.quiz).toEqual(quiz);
  // Bộ nhớ cũ không có trường quiz: mở app vẫn chạy, thêm quiz rỗng
  await seed(page, {"rrl-state": {v: 1, done: {"0-0": true}, rel: {}, notes: {}, days: {}, cur: 0, t: {"d:0-0": 1}}});
  await expect(page.locator("#tasks input").first()).toBeChecked();
  await page.goto("./#lo-trinh");
  await expect(page.locator("#mapStats .st").nth(2)).toContainText("Chưa làm câu nào");
});

test("file nạp độc: __proto__, chuỗi khổng lồ, sai kiểu bị loại hoặc cắt ngắn", async ({page}) => {
  await page.goto("./#cai-dat");
  const ts = Date.now() - 1000, huge = "x".repeat(200000);
  const good = item("Hợp lệ", {at: 3});
  const quiz = {
    "0-ok": {...good, q: huge, why: huge, o: ["Đúng", huge, "c"], b: 99, due: "không phải ngày", c: "1", h: [[day(), 1], ["2026-13-40", 1], [day(), 7], "rác", [day(-1), 0]], extra: {evil: 1}},
    "1-wtype": {...good, o: "không phải mảng"},
    "2-badans": {...good, a: 9},
    "3-few": {...good, o: ["một"], a: 0},
    "4-many": {...good, o: ["1", "2", "3", "4", "5", "6", "7"]},
    "5-emptyopt": {...good, o: ["a", "   "]},
    "6-noq": {...good, q: 123},
    "99-x": good,
  };
  const t = {"q:__proto__": ts, "q:constructor": ts, "q:0-ok": ts, "q:1-wtype": ts, "q:2-badans": ts, "q:3-few": ts, "q:4-many": ts, "q:5-emptyopt": ts, "q:6-noq": ts, "q:99-x": ts, "q:0-UPPER": ts, "q:0-prot": ts};
  // "__proto__" là khóa riêng trong JSON: viết chuỗi tay để JSON.stringify không bỏ mất
  const text = JSON.stringify({state: {v: 1, t, quiz}}).replace('"quiz":{', `"quiz":{"__proto__":{"q":"độc","o":["a","b"],"a":0,"polluted":1},"constructor":${JSON.stringify(good)},"0-prot":{"__proto__":{"polluted":1},"q":"Có proto","o":["a","b"],"a":1},`);
  await importText(page, text);
  await expect(page.locator("#toast")).toContainText("Đã nạp");
  const st = await ls(page, "rrl-state");
  expect(Object.keys(st.quiz).sort()).toEqual(["0-ok", "0-prot"]);
  const ok = st.quiz["0-ok"];
  expect(ok.q).toHaveLength(500);
  expect(ok.why).toHaveLength(800);
  expect(ok.o[1]).toHaveLength(300);
  expect(ok).toMatchObject({b: 1, due: day(), c: -1, h: [[day(), 1], [day(-1), 0]]});
  expect(Object.keys(ok).sort()).toEqual(["a", "at", "b", "c", "due", "h", "o", "ok", "q", "why"]);
  expect(Object.keys(st.quiz["0-prot"]).sort()).toEqual(["a", "at", "b", "c", "due", "h", "o", "ok", "q", "why"]);
  expect(Object.keys(st.t).filter(k => k.startsWith("q:")).sort()).toEqual(["q:0-ok", "q:0-prot"]);
  expect(await page.evaluate(() => ({}).polluted)).toBeUndefined();
  // Bộ nhớ bị sửa tay cũng được dọn khi mở app
  await seed(page, {"rrl-state": {v: 1, done: {}, rel: {}, notes: {}, days: {}, cur: 0, t: {}, quiz: {"0-a": good, "bad id": good, "0-b": {q: 1}}}});
  expect(Object.keys((await page.evaluate(() => JSON.parse(localStorage.getItem("rrl-state")))).quiz)).toEqual(["0-a", "bad id", "0-b"]);   // chưa ghi lại
  await page.locator("#tasks .tk input").first().click();   // lần lưu kế tiếp ghi bản đã dọn
  expect(Object.keys((await ls(page, "rrl-state")).quiz)).toEqual(["0-a"]);
});

test("giữ tối đa 300 câu: nạp 320 câu thì bỏ 20 câu lưu sớm nhất", async ({page}) => {
  await page.goto("./#cai-dat");
  const quiz = {};
  for (let i = 0; i < 320; i++) quiz["0-n" + i] = item("Câu số " + i, {at: 1000 + i});
  await importText(page, JSON.stringify({state: state(quiz)}));
  await expect(page.locator("#toast")).toContainText("Đã nạp");
  const st = await ls(page, "rrl-state");
  const ids = Object.keys(st.quiz);
  expect(ids).toHaveLength(300);
  for (let i = 0; i < 20; i++) { expect(st.quiz["0-n" + i]).toBeUndefined(); expect(st.t["q:0-n" + i]).toBeUndefined(); }
  expect(st.quiz["0-n20"]).toBeDefined();
  expect(JSON.stringify(st).length).toBeLessThan(5 * 1024 * 1024);
});

test("không cuộn ngang ở 360 và 1300px: Ôn tập, Lộ trình có thống kê, Tra cứu bài học có kết quả", async ({page}) => {
  const long = "Tường".repeat(60);
  const quiz = {"1-aaa": item(long, {due: day(-1), h: [[day(), 1]]}), "2-bbb": item("Hai", {due: day()})};
  quiz["1-aaa"].o[1] = "Lựa chọn rất dài " + "x".repeat(250);
  for (const w of [360, 1300]) {
    await page.setViewportSize({width: w, height: 800});
    await seed(page, {"rrl-state": state(quiz)});
    for (const [hash, sel, fill] of [["#on-tap", ".rv-q"], ["#lo-trinh", "#mapStats"], ["#tra-cuu/bai-hoc", "#sres .s-hit", "tuong"], ["#hom-nay", "#tdReview .rv-card"]]) {
      await page.goto("./" + hash);
      await page.reload();
      if (fill) await page.locator("#lkQ").fill(fill);
      await expect(page.locator(sel).first()).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
        {message: `${hash} @${w}px tràn ngang`}).toBeLessThanOrEqual(0);
    }
  }
});
