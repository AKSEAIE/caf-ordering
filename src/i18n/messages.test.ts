import { describe, expect, it } from "vitest";
import { withFallback } from "./messages";
import ar from "@/messages/ar.json";
import en from "@/messages/en.json";
import hi from "@/messages/hi.json";
import ml from "@/messages/ml.json";
import ur from "@/messages/ur.json";
import { LOCALES } from "./locale";

describe("withFallback", () => {
  it("keeps translated keys and fills missing ones from English, at any depth", () => {
    const en = { a: "A", nested: { b: "B", c: "C" } };
    const ml = { nested: { b: "ബി" } };
    expect(withFallback(en, ml)).toEqual({ a: "A", nested: { b: "ബി", c: "C" } });
  });
});


// Dotted paths of every string in a message tree.
function keys(tree: object, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([k, v]) =>
    typeof v === "object" ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

// {placeholders} used by a message, ignoring plural branch text.
function placeholders(message: string): string[] {
  return [...message.matchAll(/\{(\w+)[,}]/g)].map((m) => m[1]).sort();
}

const files = { ar, ml, hi, ur } as const;
// Which slice of the messages each language must fully cover.
const required = (locale: keyof typeof files) => {
  const areas = (Object.keys(LOCALES) as (keyof typeof LOCALES)[]).filter((a) =>
    (LOCALES[a] as readonly string[]).includes(locale),
  );
  return keys(en).filter(
    (k) => k.startsWith("common.") || areas.some((a) => k.startsWith(`${a}.`)),
  );
};

describe.each(Object.keys(files) as (keyof typeof files)[])("%s messages", (locale) => {
  const own = new Set(keys(files[locale]));
  const flat = (tree: object) =>
    Object.fromEntries(keys(tree).map((k) => [k, k.split(".").reduce<unknown>((o, p) => (o as Record<string, unknown>)[p], tree) as string]));
  const enFlat = flat(en);
  const ownFlat = flat(files[locale]);

  it("translates every string its area shows", () => {
    // languageName is shared from English on purpose (each name is in its own script).
    const missing = required(locale).filter((k) => !own.has(k) && !k.startsWith("common.languageName."));
    expect(missing).toEqual([]);
  });

  it("has no keys English doesn't", () => {
    expect([...own].filter((k) => !(k in enFlat))).toEqual([]);
  });

  it("keeps the same {placeholders} as English", () => {
    const wrong = [...own].filter(
      (k) => k in enFlat && placeholders(ownFlat[k]).join() !== placeholders(enFlat[k]).join(),
    );
    expect(wrong).toEqual([]);
  });
});
