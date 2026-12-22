import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Con tarjeta gráfica el WebGL va mucho más rápido; sin ella se usa el render por software.
const gpu = process.platform === "linux" && existsSync("/dev/dri/renderD128") && !process.env.CI;
const URL = "http://127.0.0.1:4173/LExtintor/";

export default defineConfig({
  testDir: "./tests/browser",
  timeout: 90000,
  expect: { timeout: 20000 },
  fullyParallel: true,
  workers: 2,
  reporter: "list",
  use: {
    baseURL: URL,
    actionTimeout: 20000,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    // Solo pwa.spec.ts prueba el service worker; en el resto su caché estorbaría.
    serviceWorkers: "block",
    launchOptions: {
      args: [
        "--autoplay-policy=no-user-gesture-required",
        ...(gpu ? ["--use-angle=gl-egl", "--ignore-gpu-blocklist", "--enable-gpu"] : ["--enable-unsafe-swiftshader"]),
      ],
    },
  },
  projects: [
    { name: "escritorio", testIgnore: /touch\.spec/, use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 } } },
    { name: "movil", testMatch: /touch\.spec/, use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" } },
  ],
  // Se prueba la versión compilada: es la que reciben los jugadores.
  webServer: {
    command: "npm run build && npm run preview -- --host 127.0.0.1 --port 4173 --strictPort",
    url: URL,
    timeout: 180000,
    reuseExistingServer: false,
  },
});
