import { describe, expect, it } from "vitest";
import { initials } from "./initials";

const plain = (name: string) => initials(name).replaceAll("\u200c", "");

describe("initials", () => {
  it.each([
    ["Al Noor Cafeteria", "AN"],
    ["The Karak House", "KH"],
    ["cafeteria al-madina", "AM"],
    ["Shawarma", "S"],
    ["Cafeteria", "C"],
    ["كافتيريا النور", "ا"],
    ["  ", ""],
  ])("%s -> %s", (name, expected) => expect(plain(name)).toBe(expected));
});
