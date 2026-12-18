import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const webBrandDir = path.join(root, "apps/web/public/brand");
const webIconsDir = path.join(root, "apps/web/public/icons");
const mobileAssetsDir = path.join(root, "apps/mobile/assets");

const colors = {
  red: "#E63946",
  navy: "#1D3557",
  orange: "#F4A261",
  white: "#FFFFFF",
  black: "#000000",
};

const sparklePath =
  "M790 150 C800 194 822 216 866 226 C822 236 800 258 790 302 C780 258 758 236 714 226 C758 216 780 194 790 150 Z";

function symbol({
  front = colors.red,
  back = colors.navy,
  sparkle = colors.orange,
} = {}) {
  return `
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <rect x="398" y="302" width="330" height="452" rx="43"
        stroke="${back}" stroke-width="58"
        transform="rotate(11 563 528)" />
      <rect x="238" y="142" width="330" height="500" rx="43"
        stroke="${front}" stroke-width="58"
        transform="rotate(-10 403 392)" />
    </g>
    <path d="${sparklePath}" fill="${sparkle}" />
  `;
}

function symbolSvg(options = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="120 80 800 800" role="img" aria-labelledby="title">
    <title>TheDeckDealr</title>
    ${symbol(options)}
  </svg>`;
}

function horizontalLogoSvg({ monochrome } = {}) {
  const front = monochrome ?? colors.red;
  const back = monochrome ?? colors.navy;
  const sparkle = monochrome ?? colors.orange;
  const deck = monochrome ?? colors.navy;
  const dealr = monochrome ?? colors.red;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1800 420" role="img" aria-labelledby="title">
    <title>TheDeckDealr</title>
    <g transform="translate(24 -2) scale(.41)">
      ${symbol({ front, back, sparkle })}
    </g>
    <text x="430" y="272"
      font-family="'Plus Jakarta Sans', 'Inter', Arial, sans-serif"
      font-size="190" font-weight="700" letter-spacing="-7">
      <tspan fill="${deck}">TheDeck</tspan><tspan fill="${dealr}">Dealr</tspan>
    </text>
  </svg>`;
}

function iconSvg(background) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
    <rect width="1024" height="1024" fill="${background}" />
    <g transform="translate(72 72) scale(.86)">
      ${symbol({
        front: colors.white,
        back: colors.white,
        sparkle: colors.orange,
      })}
    </g>
  </svg>`;
}

function adaptiveForegroundSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
    <g transform="translate(174 174) scale(.66)">
      ${symbol({
        front: colors.white,
        back: colors.white,
        sparkle: colors.orange,
      })}
    </g>
  </svg>`;
}

function splashSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
    <g transform="translate(154 154) scale(.7)">
      ${symbol()}
    </g>
  </svg>`;
}

function notificationSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
    <g transform="translate(8 8) scale(.078125)">
      ${symbol({
        front: colors.white,
        back: colors.white,
        sparkle: colors.white,
      })}
    </g>
  </svg>`;
}

async function writeSvg(name, contents) {
  await writeFile(path.join(webBrandDir, name), contents.trimStart());
}

async function renderPng(svg, outputPath, size, { opaque = false } = {}) {
  let image = sharp(Buffer.from(svg)).resize(size, size, { fit: "fill" });

  if (opaque) {
    image = image.removeAlpha();
  }

  await image.png({ compressionLevel: 9, palette: false }).toFile(outputPath);
}

await Promise.all([
  mkdir(webBrandDir, { recursive: true }),
  mkdir(webIconsDir, { recursive: true }),
  mkdir(mobileAssetsDir, { recursive: true }),
]);

await Promise.all([
  writeSvg("symbol.svg", symbolSvg()),
  writeSvg(
    "symbol-white.svg",
    symbolSvg({
      front: colors.white,
      back: colors.white,
      sparkle: colors.white,
    }),
  ),
  writeSvg("logo-horizontal.svg", horizontalLogoSvg()),
  writeSvg(
    "logo-horizontal-black.svg",
    horizontalLogoSvg({ monochrome: colors.black }),
  ),
  writeSvg(
    "logo-horizontal-white.svg",
    horizontalLogoSvg({ monochrome: colors.white }),
  ),
]);

const navyIcon = iconSvg(colors.navy);
const redIcon = iconSvg(colors.red);

await Promise.all([
  renderPng(navyIcon, path.join(mobileAssetsDir, "icon.png"), 1024, {
    opaque: true,
  }),
  renderPng(redIcon, path.join(mobileAssetsDir, "icon-red.png"), 1024, {
    opaque: true,
  }),
  renderPng(
    adaptiveForegroundSvg(),
    path.join(mobileAssetsDir, "adaptive-icon.png"),
    1024,
  ),
  renderPng(symbolSvg(), path.join(mobileAssetsDir, "brand-mark.png"), 256),
  renderPng(splashSvg(), path.join(mobileAssetsDir, "splash-icon.png"), 1024),
  renderPng(
    notificationSvg(),
    path.join(mobileAssetsDir, "notification-icon.png"),
    96,
  ),
  renderPng(navyIcon, path.join(mobileAssetsDir, "favicon.png"), 48, {
    opaque: true,
  }),
  renderPng(navyIcon, path.join(webIconsDir, "icon-192.png"), 192, {
    opaque: true,
  }),
  renderPng(navyIcon, path.join(webIconsDir, "icon-512.png"), 512, {
    opaque: true,
  }),
  renderPng(navyIcon, path.join(webIconsDir, "apple-touch-icon.png"), 180, {
    opaque: true,
  }),
]);

console.log("Brand assets generated.");
