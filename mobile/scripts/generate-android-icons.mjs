import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const mobileRoot = process.cwd();
const repositoryRoot = path.resolve(mobileRoot, "..");
const resourcesRoot = path.join(mobileRoot, "android", "app", "src", "main", "res");
const sourceSvgPath = path.join(repositoryRoot, "favicon", "favicon.svg");

const sourceSvg = await fs.readFile(sourceSvgPath, "utf8");
if (!sourceSvg.includes("<svg") || !sourceSvg.includes("<path")) {
  throw new Error("The official XYOCK SVG logo is missing or invalid.");
}

// The repository's official SVG has a white square behind the black XYOCK mark.
// Keep that for legacy icons, but remove it for Android's transparent adaptive foreground.
const transparentSvg = sourceSvg.replace(/<rect\b[^>]*\/>/i, "");
if (transparentSvg === sourceSvg) {
  throw new Error("Could not remove the SVG background for the adaptive icon.");
}

const densities = [
  { name: "mdpi", legacy: 48, adaptive: 108 },
  { name: "hdpi", legacy: 72, adaptive: 162 },
  { name: "xhdpi", legacy: 96, adaptive: 216 },
  { name: "xxhdpi", legacy: 144, adaptive: 324 },
  { name: "xxxhdpi", legacy: 192, adaptive: 432 },
];

// Shrink the visible XYOCK mark by about 50 px on a 512 px icon canvas,
// keeping it centered and preserving the white app-icon background.
const legacyMark = await sharp(Buffer.from(sourceSvg))
  .resize(302, 302, { fit: "contain" })
  .png()
  .toBuffer();

const legacyMaster = await sharp({
  create: {
    width: 512,
    height: 512,
    channels: 4,
    background: { r: 255, g: 255, b: 255, alpha: 1 },
  },
})
  .composite([{ input: legacyMark, left: 105, top: 105 }])
  .png()
  .toBuffer();

// Keep the adaptive foreground centered and slightly smaller as well.
const foregroundMark = await sharp(Buffer.from(transparentSvg))
  .resize(180, 180, { fit: "contain" })
  .png()
  .toBuffer();

const adaptiveMaster = await sharp({
  create: {
    width: 432,
    height: 432,
    channels: 4,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  },
})
  .composite([{ input: foregroundMark, left: 126, top: 126 }])
  .png()
  .toBuffer();

for (const density of densities) {
  const directory = path.join(resourcesRoot, `mipmap-${density.name}`);
  await fs.mkdir(directory, { recursive: true });

  const legacy = await sharp(legacyMaster)
    .resize(density.legacy, density.legacy)
    .png()
    .toBuffer();
  const foreground = await sharp(adaptiveMaster)
    .resize(density.adaptive, density.adaptive)
    .png()
    .toBuffer();

  await fs.writeFile(path.join(directory, "ic_launcher.png"), legacy);
  await fs.writeFile(path.join(directory, "ic_launcher_round.png"), legacy);
  await fs.writeFile(path.join(directory, "ic_launcher_foreground.png"), foreground);
  await fs.writeFile(path.join(directory, "ic_launcher_monochrome.png"), foreground);
}

const anyDpiDirectory = path.join(resourcesRoot, "mipmap-anydpi-v26");
await fs.mkdir(anyDpiDirectory, { recursive: true });
const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
    <monochrome android:drawable="@mipmap/ic_launcher_monochrome" />
</adaptive-icon>
`;
await fs.writeFile(path.join(anyDpiDirectory, "ic_launcher.xml"), adaptiveXml);
await fs.writeFile(path.join(anyDpiDirectory, "ic_launcher_round.xml"), adaptiveXml);

const valuesDirectory = path.join(resourcesRoot, "values");
await fs.mkdir(valuesDirectory, { recursive: true });
await fs.writeFile(
  path.join(valuesDirectory, "ic_launcher_background.xml"),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#FFFFFF</color>
</resources>
`
);

// Verify that the generated launcher resources are present and non-empty.
for (const density of densities) {
  for (const file of ["ic_launcher.png", "ic_launcher_round.png", "ic_launcher_foreground.png"]) {
    const target = path.join(resourcesRoot, `mipmap-${density.name}`, file);
    const stat = await fs.stat(target);
    if (stat.size === 0) throw new Error(`Generated Android icon is empty: ${target}`);
  }
}

console.log("Generated Android launcher icons from favicon/favicon.svg (official XYOCK logo).");
