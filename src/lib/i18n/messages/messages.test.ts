import { describe, expect, it } from "vitest";
import { en } from "./en";
import { nl } from "./nl";
import { messagesFor } from "./index";

type Tree = { [key: string]: Tree | string | ((...args: never[]) => string) };

/** Every leaf of a dictionary, as "path.to.key" → the leaf. */
function leaves(tree: Tree, prefix = ""): Map<string, unknown> {
  const out = new Map<string, unknown>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === "object") {
      for (const [k, v] of leaves(value as Tree, path)) out.set(k, v);
    } else {
      out.set(path, value);
    }
  }
  return out;
}

describe("interface text", () => {
  // The type already forces nl to have every key en has. This catches what a
  // type cannot: an EXTRA key in nl (dead text), and a leaf that changed kind.
  it("has the same keys, of the same kind, in both languages", () => {
    const e = leaves(en as unknown as Tree);
    const n = leaves(nl as unknown as Tree);
    expect([...n.keys()].sort()).toEqual([...e.keys()].sort());
    for (const [path, value] of e) {
      expect(typeof n.get(path), path).toBe(typeof value);
    }
  });

  it("leaves no text empty", () => {
    for (const dict of [en, nl]) {
      for (const [path, value] of leaves(dict as unknown as Tree)) {
        if (typeof value === "string") {
          expect(value.trim(), path).not.toBe("");
        }
      }
    }
  });

  it("gives English when no locale is given", () => {
    expect(messagesFor().nav.today).toBe("Today");
    expect(messagesFor("nl").nav.today).toBe("Vandaag");
  });

  it("forms plurals per language", () => {
    expect(en.today.anchors.title(1)).toBe("Set your anchor");
    expect(en.today.anchors.title(2)).toBe("Set your anchors");
    expect(nl.today.race.days(1)).toBe("1 dag");
    expect(nl.today.race.days(12)).toBe("12 dagen");
  });
});
