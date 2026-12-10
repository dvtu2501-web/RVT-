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

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    let p = decodeURIComponent(url.pathname);
    if (p === PREFIX.slice(0, -1)) { res.writeHead(301, {location: PREFIX}); return res.end(); }
    if (!p.startsWith(PREFIX)) return send(res, 404, "Not found");
    p = p.slice(PREFIX.length);
    if (p === "" || p.endsWith("/")) p += "index.html";
    // Bảng mã BEP thật (nếu có trên máy dev) không bao giờ được phục vụ: mô phỏng đúng bản đưa lên Pages
    if (/(^|\/)bep-codes[^/]*\.json$/i.test(p)) return send(res, 404, "Not found");
    const file = path.resolve(ROOT, p);
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return send(res, 404, "Not found");
    const data = await fs.readFile(file).catch(() => null);
    if (!data) return send(res, 404, "Not found");
    send(res, 200, data, TYPES[path.extname(file).toLowerCase()] || "application/octet-stream");
  } catch {
    send(res, 404, "Not found");
  }
}).listen(PORT, () => console.log(`Serving ${ROOT} at http://localhost:${PORT}${PREFIX}`));
