import { build } from "esbuild";
import { copyFileSync, mkdirSync } from "fs";

mkdirSync("dist", { recursive: true });

await build({
  entryPoints: {
    "service-worker": "src/background/service-worker.ts",
    "content-script": "src/content/content-script.ts",
    popup: "src/popup/popup.ts",
  },
  bundle: true,
  format: "esm",
  target: "chrome120",
  outdir: "dist",
});

copyFileSync("manifest.json", "dist/manifest.json");
copyFileSync("src/popup/popup.html", "dist/popup.html");
console.log("Extension MV3 build complete -> extension/dist/");
