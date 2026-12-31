import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Keeps docs/DESIGN.md true as pages are added.
const css = readFileSync("src/app/globals.css", "utf8");
const colors = new Map([...css.matchAll(/--color-([a-z-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));

const files = (readdirSync("src", { recursive: true }) as string[])
  .filter((f) => f.endsWith(".tsx"))
  .map((f) => ({ name: f, text: readFileSync(join("src", f), "utf8") }));

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(colors.get(a)!), luminance(colors.get(b)!)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe("colours", () => {
  it.each([
    ["ink", "white"],
    ["ink", "wash"],
    ["ink", "awning"],
    ["ink", "awning-tint"],
    ["ink-soft", "white"],
    ["ink-soft", "wash"],
    ["white", "ink-hover"],
    ["white", "alert"],
    ["white", "go"],
    ["alert", "white"],
    ["alert-hover", "alert-tint"],
    ["go", "white"],
  ])("%s on %s is easy to read (4.5:1)", (text, background) => {
    expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
  });

  it("input and button borders stand out (3:1)", () => {
    expect(contrast("line-strong", "white")).toBeGreaterThanOrEqual(3);
  });
});

describe("pages stay within the design", () => {
  // Tailwind's defaults are switched off, so these classes would silently do nothing.
  const banned: [string, RegExp][] = [
    ["default palette colours", /\b(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|green|blue|indigo|violet|purple)-\d{2,3}\b/],
    ["shadows and gradients", /\bshadow-(?:sm|md|lg|xl)\b|\bbg-(?:linear|gradient)-/],
    ["other corner sizes", /\brounded-(?:xs|sm|md|lg|xl|2xl|3xl)\b/],
    ["other text sizes", /\btext-(?:xs|[4-9]xl)\b/],
    ["bold text", /\bfont-(?:medium|semibold|bold|extrabold|black)\b/],
    ["emoji or symbol icons", /[\p{Extended_Pictographic}←→↗↻▦✓✕]/u],
  ];
  it.each(banned)("no %s", (_, pattern) => {
    expect(files.filter((f) => pattern.test(f.text)).map((f) => f.name)).toEqual([]);
  });
});
