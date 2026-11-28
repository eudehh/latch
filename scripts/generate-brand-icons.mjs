import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const source = fileURLToPath(new URL("docs/media/logo.svg", root));
const dashboard = "apps/dashboard/src/app/";
const web = "apps/web/public/";
const faviconSizes = [16, 32, 48];
const pngIcons = [
  [`${dashboard}icon1.png`, 32],
  [`${dashboard}icon2.png`, 192],
  [`${dashboard}icon3.png`, 512],
  [`${dashboard}apple-icon.png`, 180, "white"],
  [`${web}favicon-32.png`, 32],
  [`${web}icon-192.png`, 192],
  [`${web}icon-512.png`, 512],
  [`${web}apple-touch-icon.png`, 180, "white"],
];
const rasterDensity = 384;
const svg = (await readFile(source, "utf8"))
  .replace(/ width="\d+" height="\d+"/, "")
  .replace(/fill="(?:none|black)"/g, 'fill="currentColor"');

await writeFile(new URL(`${dashboard}icon.svg`, root), svg);
await writeFile(new URL(`${web}favicon.svg`, root), svg);

for (const [path, size, background = "none"] of pngIcons) {
  const dimensions = `${size}x${size}`;
  execFileSync("magick", [
    "-background", background, "-density", String(rasterDensity), source,
    "-resize", dimensions, "-gravity", "center", "-extent", dimensions, "-strip",
    fileURLToPath(new URL(path, root)),
  ]);
}

execFileSync("magick", [
  "-background", "none", "-density", String(rasterDensity), source,
  "-resize", `${faviconSizes.at(-1)}x${faviconSizes.at(-1)}`,
  "-gravity", "center", "-extent", `${faviconSizes.at(-1)}x${faviconSizes.at(-1)}`,
  "-strip", "-define", `icon:auto-resize=${faviconSizes.join(",")}`,
  fileURLToPath(new URL(`${dashboard}favicon.ico`, root)),
]);
