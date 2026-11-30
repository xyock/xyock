import fs from "node:fs/promises";
import path from "node:path";
import { execFileSync } from "node:child_process";
import sharp from "sharp";
import pngToIco from "png-to-ico";

const root = process.cwd();
const source = path.resolve(root, "../favicon/favicon.svg");
const out = path.join(root, "build");
await fs.mkdir(out, { recursive: true });

const sizes = [16, 24, 32, 48, 64, 128, 256, 512, 1024];
const buffers = [];
for (const size of sizes) {
  buffers.push(await sharp(source, { density: 384 }).resize(size, size).png().toBuffer());
}
await fs.writeFile(path.join(out, "icon.png"), buffers[sizes.indexOf(512)]);
await fs.writeFile(path.join(out, "icon.ico"), await pngToIco(buffers.slice(0, 7)));

if (process.platform === "darwin") {
  const iconset = path.join(out, "icon.iconset");
  await fs.mkdir(iconset, { recursive: true });
  const variants = [
    ["icon_16x16.png",16],["icon_16x16@2x.png",32],
    ["icon_32x32.png",32],["icon_32x32@2x.png",64],
    ["icon_128x128.png",128],["icon_128x128@2x.png",256],
    ["icon_256x256.png",256],["icon_256x256@2x.png",512],
    ["icon_512x512.png",512],["icon_512x512@2x.png",1024]
  ];
  for (const [name,size] of variants) {
    const image = await sharp(source, { density: 384 }).resize(size,size).png().toBuffer();
    await fs.writeFile(path.join(iconset,name),image);
  }
  execFileSync("iconutil",["-c","icns",iconset,"-o",path.join(out,"icon.icns")]);
}
