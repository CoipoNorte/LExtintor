import { readFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vite.dev/config/
/** El código va al final del cuerpo: así la carga con el icono se ve mientras baja lo demás. */
const codeLast = (): Plugin => ({
  name: "codigo-al-final", enforce: "post",
  // El icono va dentro de la página: se ve desde el primer instante, sin esperar otra descarga.
  transformIndexHtml: { order: "pre", handler: (html) => html.replace("%CARGA%", `data:image/webp;base64,${readFileSync(path.resolve(__dirname, "public/icons/carga.webp")).toString("base64")}`) },
  generateBundle(_, bundle) {
    for (const file of Object.values(bundle)) {
      if (file.type !== "asset" || !file.fileName.endsWith(".html")) continue;
      const html = String(file.source), from = html.indexOf('<script type="module"'), to = html.indexOf("</script>", from) + 9;
      const end = html.lastIndexOf("</body>");
      if (from < 0 || to < 9 || end < to) continue;
      file.source = html.slice(0, from) + html.slice(to, end) + html.slice(from, to) + html.slice(end);
    }
  },
});

export default defineConfig({
  base: "/LExtintor/",
  plugins: [react(), tailwindcss(), viteSingleFile(), codeLast()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});