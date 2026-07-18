import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const [html, css, core, app] = await Promise.all([
  readFile(resolve(root, "index.html"), "utf8"),
  readFile(resolve(root, "styles.css"), "utf8"),
  readFile(resolve(root, "core.js"), "utf8"),
  readFile(resolve(root, "app.js"), "utf8")
]);

const standalone = html
  .replace(/\s*<link rel="manifest"[^>]*>/, "")
  .replace(/\s*<link rel="icon"[^>]*>/, "")
  .replace('<link rel="stylesheet" href="styles.css">', `<style>\n${css}\n  </style>`)
  .replace('<script src="core.js"></script>', `<script>\n${core}\n  </script>`)
  .replace('<script src="app.js"></script>', `<script>\n${app}\n  </script>`);

await mkdir(resolve(root, "dist"), { recursive: true });
await writeFile(resolve(root, "dist", "PromptBoost-standalone.html"), standalone, "utf8");

const siteRoot = resolve(root, "_site");
const siteFiles = ["index.html", "styles.css", "core.js", "app.js", "sw.js", "manifest.webmanifest", "icon.svg", ".nojekyll"];
await mkdir(siteRoot, { recursive: true });
await Promise.all(siteFiles.map(file => copyFile(resolve(root, file), resolve(siteRoot, file))));

console.log(`Built dist/PromptBoost-standalone.html (${Buffer.byteLength(standalone)} bytes)`);
console.log(`Built _site/ (${siteFiles.length} runtime files)`);
