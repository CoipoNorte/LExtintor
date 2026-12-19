import { mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "vite";
import { chromium } from "playwright";

const PORT = 5197;
const server = await createServer({ server: { port: PORT, strictPort: true, host: "127.0.0.1" }, logLevel: "error" });
await server.listen();

const browser = await chromium.launch({
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
  ],
});

try {
  const page = await browser.newPage();
  page.on("pageerror", (err) => console.error("pageerror:", err)); page.on("console", (m) => console.log("console:", m.text()));
  await page.goto(`http://127.0.0.1:${PORT}/scripts/icon.html`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => typeof window.__renderMomoFace === "function");

  mkdirSync("public/icons", { recursive: true });
  const jobs = [
    { size: 32, maskable: false, file: "public/icons/favicon-32.png" },
    { size: 192, maskable: false, file: "public/icons/icon-192.png" },
    { size: 512, maskable: false, file: "public/icons/icon-512.png" },
    { size: 512, maskable: true, file: "public/icons/maskable-512.png" },
  ];
  for (const job of jobs) {
    const dataUrl = await page.evaluate(([size, maskable]) => window.__renderMomoFace(size, maskable), [job.size, job.maskable]);
    writeFileSync(job.file, Buffer.from(dataUrl.split(",")[1], "base64"));
    console.log("wrote", job.file);
  }
} finally {
  await browser.close();
  await server.close();
}
