import {defineConfig} from "@playwright/test";

const PORT = 4173;
// Dùng đường dẫn con giống GitHub Pages (https://<user>.github.io/RVT-/)
const BASE = `http://localhost:${PORT}/RVT-/`;

export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.js",
  timeout: 30_000,
  expect: {timeout: 7_000},
  fullyParallel: false,
  workers: 1,   // các bài SW/PWA đổi trạng thái chung của máy chủ thử (giả lập deploy), không chạy song song
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [["list"], ["html", {open: "never"}]] : [["list"]],
  use: {
    baseURL: BASE,
    locale: "vi-VN",
    serviceWorkers: "block", // chỉ file sw.spec.js bật lại
    trace: "retain-on-failure",
    // Chỉ dùng cục bộ khi không tải được Chromium, ví dụ PW_CHANNEL=msedge. CI luôn dùng Chromium.
    ...(process.env.PW_CHANNEL ? {channel: process.env.PW_CHANNEL} : {}),
  },
  projects: [{name: "chromium", use: {browserName: "chromium"}}],
  webServer: {
    command: "node tests/server.js",
    url: BASE,
    env: {PORT: String(PORT)},
    reuseExistingServer: !process.env.CI,
    timeout: 20_000,
  },
});
