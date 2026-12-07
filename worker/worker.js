/**
 * Revit Residence Lab API: Cloudflare Worker
 *
 *   POST /ai     Proxy gọi Claude API. Khóa Anthropic nằm trong secret ANTHROPIC_API_KEY, không bao giờ tới trình duyệt.
 *   GET  /sync   Lấy tiến độ đã lưu trong KV.
 *   PUT  /sync   Gửi tiến độ; Worker gộp với bản trong KV (mục nào sửa sau thắng) rồi trả về bản đã gộp.
 *   GET  /bep    Bảng mã đặt tên BEP (khóa "bep" trong KV). App chỉ có bảng mã sau khi nhập đúng mã riêng.
 *   PUT  /bep    Thay bảng mã BEP (gửi nội dung giống file bep-codes.json).
 *   GET  /health Kiểm tra Worker sống và đã cấu hình đủ chưa (không cần mã, không trả dữ liệu).
 *
 * Mọi đường dẫn trừ /health cần header  Authorization: Bearer <APP_TOKEN>.
 *
 * Cấu hình (Settings › Variables and Secrets / Bindings):
 *   ANTHROPIC_API_KEY  secret  Khóa API Anthropic
 *   APP_TOKEN          secret  Mã riêng của bạn, ít nhất 32 ký tự
 *   ALLOWED_ORIGIN     biến    Địa chỉ app, ví dụ https://revit-residence-lab.pages.dev (nhiều địa chỉ cách nhau dấu phẩy)
 *   DAILY_AI_LIMIT     biến    Số lượt gọi AI tối đa mỗi ngày (mặc định 100)
 *   AI_PER_MINUTE      biến    Không bắt buộc. Số lượt gọi AI tối đa mỗi phút (mặc định 10)
 *   ALLOW_OPUS         biến    Không bắt buộc. Đặt "1" mới cho dùng Claude Opus (đắt nhất)
 *   RRL_KV             KV      Namespace lưu tiến độ
 */

const MODELS = ["claude-sonnet-5-5", "claude-haiku-5-5"];
const OPUS = "claude-opus-5-5";            // chỉ dùng được khi ALLOW_OPUS = "1"
const DEFAULT_MODEL = "claude-sonnet-5-5";
const MAX_PROMPT_CHARS = 8000;
const DEFAULT_DAILY_LIMIT = 100;
const DEFAULT_PER_MINUTE = 10;

// Bộ đếm trong bộ nhớ của Worker: chặn gọi dồn dập trong 1 phút, và làm dự phòng khi KV không ghi được.
// Không tốn lượt ghi KV. Cloudflare có thể chạy vài bản Worker song song nên đây là giới hạn "gần đúng".
const recentAi = [];
const memDaily = { day: "", n: 0 };
const MAX_TOKENS = 2000;
const MAX_STATE_BYTES = 512 * 1024;
const STATE_KEY = "state";
const BEP_KEY = "bep";          // bảng mã BEP (nội dung file bep-codes.json) lưu trong KV

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const origin = req.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGIN || "").split(",").map(s => s.trim()).filter(Boolean);
    const originOk = !origin || allowed.includes(origin);
    const cors = originOk && origin ? {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET, PUT, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin",
    } : { "Vary": "Origin" };
    const json = (body, status = 200, extra = {}) =>
      new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...cors, ...extra } });

    if (req.method === "OPTIONS") return new Response(null, { status: originOk ? 204 : 403, headers: cors });
    if (!originOk) return json({ error: "origin_not_allowed" }, 403);

    if (url.pathname === "/health") {
      return json({
        ok: true,
        ai: !!env.ANTHROPIC_API_KEY,
        token: !!(env.APP_TOKEN && env.APP_TOKEN.length >= 32),
        kv: !!env.RRL_KV,
        bep: !!(env.RRL_KV && (await env.RRL_KV.get(BEP_KEY))),
        origins: allowed.length,
      });
    }

    if (!env.APP_TOKEN || env.APP_TOKEN.length < 32) return json({ error: "server_token_missing" }, 500);
    const auth = req.headers.get("Authorization") || "";
    const given = auth.startsWith("Bearer ") ? auth.slice(7) : "";
    if (!(await safeEqual(given, env.APP_TOKEN))) return json({ error: "unauthorized" }, 401);

    try {
      if (url.pathname === "/ai" && req.method === "POST") return await ai(req, env, cors, json);
      if (url.pathname === "/sync" && req.method === "GET") return await getState(env, json);
      if (url.pathname === "/sync" && req.method === "PUT") return await putState(req, env, json);
      if (url.pathname === "/bep" && req.method === "GET") return await getBep(env, json);
      if (url.pathname === "/bep" && req.method === "PUT") return await putBep(req, env, json);
      return json({ error: "not_found" }, 404);
    } catch (err) {
      return json({ error: "server_error", message: String(err && err.message || err) }, 500);
    }
  },
};

/* So sánh mã không lộ thời gian (băm SHA-256 hai phía rồi so từng byte) */
async function safeEqual(a, b) {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([crypto.subtle.digest("SHA-256", enc.encode(a)), crypto.subtle.digest("SHA-256", enc.encode(b))]);
  const u = new Uint8Array(x), v = new Uint8Array(y);
  let d = a.length === b.length ? 0 : 1;
  for (let i = 0; i < u.length; i++) d |= u[i] ^ v[i];
  return d === 0;
}

/* ---------- Gia sư AI ---------- */
async function ai(req, env, cors, json) {
  if (!env.ANTHROPIC_API_KEY) return json({ error: "ai_not_configured" }, 500);
  let body;
  try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400); }
  const prompt = typeof body.prompt === "string" ? body.prompt : "";
  if (!prompt.trim()) return json({ error: "empty_prompt" }, 400);
  if (prompt.length > MAX_PROMPT_CHARS) return json({ error: "prompt_too_long" }, 413);
  const model = MODELS.includes(body.model) || (body.model === OPUS && env.ALLOW_OPUS === "1") ? body.model : DEFAULT_MODEL;
  const maxTokens = Math.min(Math.max(+body.max_tokens || 1500, 64), MAX_TOKENS);
  const stream = !!body.stream;

  // Giới hạn theo phút: chặn bị gọi dồn dập nếu mã riêng lộ
  const perMin = +env.AI_PER_MINUTE || DEFAULT_PER_MINUTE;
  const now = Date.now();
  while (recentAi.length && now - recentAi[0] > 60000) recentAi.shift();
  if (recentAi.length >= perMin) return json({ error: "minute_limit", message: `Tối đa ${perMin} câu hỏi mỗi phút` }, 429);
  recentAi.push(now);

  // Giới hạn theo ngày (giờ Việt Nam). KV hết lượt ghi miễn phí thì vẫn trả lời, dùng bộ đếm trong bộ nhớ.
  const limit = +env.DAILY_AI_LIMIT || DEFAULT_DAILY_LIMIT;
  const day = new Date(now + 7 * 3600 * 1000).toISOString().slice(0, 10);
  if (memDaily.day !== day) { memDaily.day = day; memDaily.n = 0; }
  let n = memDaily.n;
  if (env.RRL_KV) {
    try { n = Math.max(n, +(await env.RRL_KV.get("ai-count:" + day)) || 0); } catch {}
  }
  if (n >= limit) return json({ error: "daily_limit", message: `Đã dùng hết ${limit} lượt hỏi gia sư hôm nay` }, 429);
  memDaily.n = n + 1;
  if (env.RRL_KV) {
    try { await env.RRL_KV.put("ai-count:" + day, String(n + 1), { expirationTtl: 60 * 60 * 48 }); } catch {}
  }

  const up = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({ model, max_tokens: maxTokens, stream, messages: [{ role: "user", content: (await bepContext(env)) + prompt }] }),
  });

  if (!up.ok) {
    let message = "";
    try { message = (await up.json()).error?.message || ""; } catch {}
    // Đổi lỗi của Anthropic thành mã dễ hiểu để app báo bằng tiếng Việt
    const code = up.status === 401 || up.status === 403 ? "ai_key_invalid"
      : /credit|billing|balance/i.test(message) ? "ai_no_credit"
      : up.status === 429 ? "ai_busy"
      : up.status >= 500 ? "ai_overloaded"
      : "upstream";
    return json({ error: code, status: up.status, message }, up.status === 429 ? 429 : 502);
  }
  if (stream) {
    return new Response(up.body, { status: 200, headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store", ...cors } });
  }
  const j = await up.json();
  const text = (j.content || []).filter(c => c.type === "text").map(c => c.text).join("");
  return json({ text, model: j.model, usage: j.usage });
}

/* ---------- Đồng bộ tiến độ ----------
   state = { v, done:{}, rel:{}, notes:{}, days:{}, cur, t:{ "<loại>:<id>": timestamp } }
   loại: d = việc, r = checklist, n = ghi chú, day = ngày học, cur = tuần đang học */
function blank() { return { v: 1, done: {}, rel: {}, notes: {}, days: {}, cur: 0, t: {} }; }
function bucket(kind) { return { d: "done", r: "rel", n: "notes", day: "days" }[kind]; }
function splitKey(k) { const i = k.indexOf(":"); return i < 0 ? [k, ""] : [k.slice(0, i), k.slice(i + 1)]; }
function readVal(s, k) { const [kind, id] = splitKey(k); if (kind === "cur") return s.cur; const b = bucket(kind); return b ? (s[b] || {})[id] : undefined; }

function mergeState(base, inc) {
  const out = { ...blank(), ...base, done: { ...base.done }, rel: { ...base.rel }, notes: { ...base.notes }, days: { ...base.days }, t: { ...base.t } };
  for (const [k, ts] of Object.entries(inc.t || {})) {
    if (typeof ts !== "number" || ts > Date.now() + 5 * 60 * 1000) continue; // bỏ dấu thời gian ở tương lai
    if (ts <= (out.t[k] || 0)) continue;
    const [kind, id] = splitKey(k);
    const v = readVal(inc, k);
    if (kind === "cur") out.cur = Math.max(0, Math.min(27, +v || 0));
    else {
      const b = bucket(kind);
      if (!b || id.length > 40) continue;
      if (kind === "n") out[b][id] = String(v ?? "").slice(0, 20000);
      else out[b][id] = !!v;
    }
    out.t[k] = ts;
  }
  return out;
}

async function getState(env, json) {
  if (!env.RRL_KV) return json({ error: "kv_not_bound" }, 500);
  const raw = await env.RRL_KV.get(STATE_KEY);
  return raw ? json(JSON.parse(raw)) : json({ error: "not_found" }, 404);
}

/* ---------- Bảng mã BEP ---------- */
// Ghép bảng mã BEP (từ KV) vào đầu câu hỏi gửi Claude, để app không phải chứa bảng mã.
async function bepContext(env) {
  if (!env.RRL_KV) return "";
  try {
    const raw = await env.RRL_KV.get(BEP_KEY);
    if (!raw) return "";
    const b = JSON.parse(raw);
    const lines = b.groups.map(g => `- ${g[0]}: ${g[1].map(r => `${r[0]} = ${r[1]}`).join("; ")}${g[2] ? ` (ví dụ: ${g[2]})` : ""}`);
    return `Bảng mã đặt tên theo BEP (${b.source || "BEP Archivina"}), dùng khi ví dụ tên type, family, keynote, số bản vẽ:\n${lines.join("\n")}\n\n`;
  } catch { return ""; }
}
function validBep(b) {
  return b && typeof b === "object" && Array.isArray(b.groups) && b.groups.length > 0 &&
    b.groups.every(g => Array.isArray(g) && typeof g[0] === "string" && Array.isArray(g[1]) &&
      g[1].every(r => Array.isArray(r) && typeof r[0] === "string" && typeof r[1] === "string"));
}
async function getBep(env, json) {
  if (!env.RRL_KV) return json({ error: "kv_not_bound" }, 500);
  const raw = await env.RRL_KV.get(BEP_KEY);
  if (!raw) return json({ error: "bep_missing", message: "Chưa có khóa \"bep\" trong KV" }, 404);
  return json(JSON.parse(raw));
}
async function putBep(req, env, json) {
  if (!env.RRL_KV) return json({ error: "kv_not_bound" }, 500);
  const text = await req.text();
  if (text.length > 256 * 1024) return json({ error: "too_large" }, 413);
  let b;
  try { b = JSON.parse(text); } catch { return json({ error: "bad_json" }, 400); }
  if (!validBep(b)) return json({ error: "bad_bep", message: "Cần dạng {source, groups:[[nhóm, [[mã, nghĩa]], ví dụ]]}" }, 400);
  await env.RRL_KV.put(BEP_KEY, JSON.stringify(b));
  return json({ ok: true, groups: b.groups.length });
}

async function putState(req, env, json) {
  if (!env.RRL_KV) return json({ error: "kv_not_bound" }, 500);
  const text = await req.text();
  if (text.length > MAX_STATE_BYTES) return json({ error: "too_large" }, 413);
  let inc;
  try { inc = JSON.parse(text); } catch { return json({ error: "bad_json" }, 400); }
  inc = inc && inc.state ? inc.state : inc;
  if (!inc || typeof inc !== "object" || typeof inc.t !== "object") return json({ error: "bad_state" }, 400);

  const raw = await env.RRL_KV.get(STATE_KEY);
  const stored = raw ? (JSON.parse(raw).state || blank()) : blank();
  const merged = mergeState(stored, inc);
  const doc = { app: "revit-residence-lab", updated: Date.now(), state: merged };
  try { await env.RRL_KV.put(STATE_KEY, JSON.stringify(doc)); }
  catch { return json({ error: "kv_write_failed", message: "KV không ghi được (có thể đã hết lượt ghi miễn phí hôm nay)" }, 503); }
  return json(doc);
}
