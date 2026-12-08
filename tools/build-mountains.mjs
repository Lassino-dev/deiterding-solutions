// Bündelt das 3D-Gelände (three.js + OrbitControls + tools/mountains/terrain.js) in eine Datei:
//   npm run build:mountains   →  apps/mountains/terrain.js
import { build } from "esbuild";

await build({
  entryPoints: ["tools/mountains/terrain.js"],
  outfile: "apps/mountains/terrain.js",
  bundle: true,
  format: "esm",
  minify: true,
  target: "es2020",
  legalComments: "eof",
  logLevel: "info",
});
