import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["tests/*.test.ts"],
    // Las pruebas de mapas recorren cientos de semillas y tardan alrededor de un minuto.
    testTimeout: 240000,
  },
})
