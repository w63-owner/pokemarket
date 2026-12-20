import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const cssPath = fileURLToPath(new URL("../global.css", import.meta.url));
const css = readFileSync(cssPath, "utf8");

const parseTokens = (selector) => {
  const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const block = css.match(
    new RegExp(`${escapedSelector}\\s*\\{([\\s\\S]*?)\\n\\s*\\}`),
  );

  if (!block) {
    throw new Error(`Missing ${selector} token block`);
  }

  return Object.fromEntries(
    [...block[1].matchAll(/--color-([\w-]+):\s*(\d+)\s+(\d+)\s+(\d+);/g)].map(
      ([, name, red, green, blue]) => [
        name,
        [Number(red), Number(green), Number(blue)],
      ],
    ),
  );
};

const relativeLuminance = (rgb) =>
  rgb
    .map((channel) => channel / 255)
    .map((channel) =>
      channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
    )
    .reduce(
      (sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index],
      0,
    );

const contrast = (foreground, background) => {
  const lighter = Math.max(
    relativeLuminance(foreground),
    relativeLuminance(background),
  );
  const darker = Math.min(
    relativeLuminance(foreground),
    relativeLuminance(background),
  );

  return (lighter + 0.05) / (darker + 0.05);
};

const composite = (foreground, background, alpha) =>
  foreground.map((channel, index) =>
    Math.round(channel * alpha + background[index] * (1 - alpha)),
  );

const themes = [
  { name: "light", tokens: parseTokens(":root") },
  { name: "dark", tokens: parseTokens(".dark:root") },
];
const semanticTokens = ["primary", "destructive", "success", "warning"];
const tintAlphas = {
  light: { primary: 0.05, destructive: 0.15, success: 0.15, warning: 0.15 },
  dark: { primary: 0.15, destructive: 0.15, success: 0.15, warning: 0.15 },
};
const failures = [];

for (const { name, tokens } of themes) {
  console.log(`\n${name}`);

  for (const token of semanticTokens) {
    const color = tokens[token];
    const foreground = tokens[`${token}-foreground`];
    const filledRatio = contrast(foreground, color);
    const baseRatio = contrast(color, tokens.background);
    const tintAlpha = tintAlphas[name][token];
    const tintRatio = contrast(
      color,
      composite(color, tokens.background, tintAlpha),
    );

    console.log(
      `${token.padEnd(11)} filled ${filledRatio.toFixed(2)}:1` +
        ` | base ${baseRatio.toFixed(2)}:1` +
        ` | tint ${Math.round(tintAlpha * 100)}% ${tintRatio.toFixed(2)}:1`,
    );

    for (const [usage, ratio] of [
      ["filled", filledRatio],
      ["base", baseRatio],
      ["tint", tintRatio],
    ]) {
      if (ratio < 4.5) {
        failures.push(`${name} ${token} ${usage}: ${ratio.toFixed(2)}:1`);
      }
    }
  }

  const mutedFilledRatio = contrast(tokens["muted-foreground"], tokens.muted);
  const mutedBaseRatio = contrast(
    tokens["muted-foreground"],
    tokens.background,
  );

  console.log(
    `${"muted".padEnd(11)} filled ${mutedFilledRatio.toFixed(2)}:1` +
      ` | base ${mutedBaseRatio.toFixed(2)}:1`,
  );

  for (const [usage, ratio] of [
    ["filled", mutedFilledRatio],
    ["base", mutedBaseRatio],
  ]) {
    if (ratio < 4.5) {
      failures.push(`${name} muted ${usage}: ${ratio.toFixed(2)}:1`);
    }
  }
}

if (failures.length > 0) {
  console.error(`\nWCAG AA failures:\n- ${failures.join("\n- ")}`);
  process.exitCode = 1;
} else {
  console.log("\nAll audited normal-text pairs meet WCAG AA (>= 4.5:1).");
}
