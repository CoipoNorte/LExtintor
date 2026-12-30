import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Con tarjeta gráfica el WebGL va mucho más rápido; sin ella se usa el render por software.
const gpu = process.platform === "linux" && existsSync("/dev/dri/renderD128") && !process.env.CI;
// Equipo frenado por el calor: `LENTO=3` alarga las esperas sin quitar comprobaciones.
const slow = Number(process.env.LENTO) || 1;
const HOME = "http://127.0.0.1:4173/LExtintor/";

export default defineConfig({
  testDir: "./tests/browser",
  timeout: 90000 * slow,
  expect: { timeout: 20000 * slow },
  fullyParallel: true,
  workers: 2,
  reporter: "list",
  use: {
    baseURL: HOME,
    // La charla de bienvenida de cada zona ya se dio por oída: aquí estorbaría.
    storageState: { cookies: [], origins: [{ origin: new URL(HOME).origin, localStorage: [{ name: "raton-bombero:zones:v1", value: '["centro","forest","gasolinera","cocina","servidores","fundidora"]' }, { name: "raton-bombero:welcome:v1", value: "1" }, { name: "patitas-historia:v1", value: "libre" }] }] },
    actionTimeout: 20000 * slow,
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
    command: "npm run build && node tests/serve.mjs",
    url: HOME,
    timeout: 180000,
    reuseExistingServer: false,
  },
});
