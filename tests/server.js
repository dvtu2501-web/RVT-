// Máy chủ tĩnh tối giản, phục vụ thư mục app/ dưới tiền tố /RVT-/ (giống GitHub Pages).
// Không có phụ thuộc. File không có trả 404 thật.
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "app");
const PREFIX = "/RVT-/";
const PORT = Number(process.env.PORT) || 4173;
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".txt": "text/plain; charset=utf-8",
};

const send = (res, code, body, type = "text/plain; charset=utf-8") => {
  res.writeHead(code, {"content-type": type, "cache-control": "no-store"});
  res.end(body);
};

// Như GitHub Pages: đường dẫn lạ dưới tiền tố trả 404.html với mã 404 (trừ bảng mã BEP: 404 trơn)
const notFound = async res => {
  const page = await fs.readFile(path.join(ROOT, "404.html")).catch(() => null);
  if (!page) return send(res, 404, "Not found");
  send(res, 404, page, TYPES[".html"]);
};

// Giả lập một lần deploy mới cho test nâng cấp SW: /__test__/deploy?ver=rrl-v99 đổi VER trong sw.js và thẻ meta x-deploy của trang chính; /__test__/reset hoàn lại.
let deploy = null;

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/__test__/deploy") { deploy = {ver: url.searchParams.get("ver")}; return send(res, 200, "ok"); }
    if (url.pathname === "/__test__/reset") { deploy = null; return send(res, 200, "ok"); }
    let p = decodeURIComponent(url.pathname);
    if (p === PREFIX.slice(0, -1)) { res.writeHead(301, {location: PREFIX}); return res.end(); }
    if (!p.startsWith(PREFIX)) return send(res, 404, "Not found");
    p = p.slice(PREFIX.length);
    if (p === "" || p.endsWith("/")) p += "index.html";
    // Bảng mã BEP thật (nếu có trên máy dev) không bao giờ được phục vụ: mô phỏng đúng bản đưa lên Pages
    if (/(^|\/)bep-codes[^/]*\.json$/i.test(p)) return send(res, 404, "Not found");
    const file = path.resolve(ROOT, p);
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return notFound(res);
    const data = await fs.readFile(file).catch(() => null);
    if (!data) return notFound(res);
    if (deploy && p === "sw.js") return send(res, 200, data.toString().replace(/const VER="[^"]+"/, `const VER="${deploy.ver}"`), TYPES[".js"]);
    if (deploy && p === "index.html") return send(res, 200, data.toString().replace("<title>", `<meta name="x-deploy" content="${deploy.ver}"><title>`), TYPES[".html"]);
    send(res, 200, data, TYPES[path.extname(file).toLowerCase()] || "application/octet-stream");
  } catch {
    send(res, 404, "Not found");
  }
}).listen(PORT, () => console.log(`Serving ${ROOT} at http://localhost:${PORT}${PREFIX}`));
