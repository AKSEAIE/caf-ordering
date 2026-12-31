import { describe, expect, it } from "vitest";
import {
  MAX_CAFETERIAS,
  MAX_ORDERS,
  addMissing,
  parseSlugList,
  removeCafeteria,
  saveCafeteria,
  saveOrder,
  slugFromCode,
  type PastOrder,
  type SavedCafeteria,
} from "./my-cafeterias";

const noor = { slug: "al-noor", name: "Al Noor" };
const madina = { slug: "al-madina", name: "Al Madina" };

describe("saved cafeterias", () => {
  it("puts the latest first, once, under its current name", () => {
    const list = saveCafeteria([noor, madina], { slug: "al-madina", name: "Al Madina Grill" });
    expect(list).toEqual([{ slug: "al-madina", name: "Al Madina Grill" }, noor]);
  });

  it("removes one and leaves the rest", () => {
    expect(removeCafeteria([noor, madina], "al-noor")).toEqual([madina]);
  });

  it("keeps the list short", () => {
    let list: SavedCafeteria[] = [];
    for (let i = 0; i < MAX_CAFETERIAS + 5; i++) list = saveCafeteria(list, { slug: `c-${i}`, name: "" });
    expect(list).toHaveLength(MAX_CAFETERIAS);
    expect(list[0].slug).toBe(`c-${MAX_CAFETERIAS + 4}`);
  });
});

describe("carrying the list into an installed app", () => {
  it("adds only what is missing, keeping the order", () => {
    expect(addMissing([madina], [noor, { ...madina, name: "Old name" }])).toEqual([madina, noor]);
  });

  it("reads slugs and drops everything else", () => {
    expect(parseSlugList("al-noor,al-madina,al-noor")).toEqual(["al-noor", "al-madina"]);
    expect(parseSlugList("../admin,<b>,,https://x.test,al-noor")).toEqual(["al-noor"]);
    expect(parseSlugList(null)).toEqual([]);
  });

  it("is limited in length", () => {
    expect(parseSlugList(Array.from({ length: 99 }, (_, i) => `c-${i}`).join(","))).toHaveLength(MAX_CAFETERIAS);
  });
});

describe("past orders", () => {
  it("keeps the latest orders, each once", () => {
    let list: PastOrder[] = [];
    for (let i = 0; i < MAX_ORDERS + 3; i++) list = saveOrder(list, { slug: "al-noor", token: `${i}`, cart: { chai: 1 } });
    list = saveOrder(list, list[0]);
    expect(list).toHaveLength(MAX_ORDERS);
    expect(new Set(list.map((o) => o.token)).size).toBe(MAX_ORDERS);
  });
});

describe("slugFromCode", () => {
  it.each([
    ["https://caf.example/al-noor", "al-noor"],
    ["http://localhost:3000/al-noor/", "al-noor"],
    ["https://caf.example/al-noor?from=poster#top", "al-noor"],
    ["caf.example/al-noor", "al-noor"],
    ["  Al-Noor ", "al-noor"],
  ])("reads %s", (text, slug) => expect(slugFromCode(text)).toBe(slug));

  it.each(["", "https://caf.example", "https://caf.example/", "https://caf.example/al-noor/order/abc", "WIFI:S:Home;T:WPA;P:x;;", "al noor"])(
    "refuses %s",
    (text) => expect(slugFromCode(text)).toBeNull(),
  );
});
