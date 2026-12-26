import { describe, expect, it } from "vitest";
import { localeFromAcceptLanguage } from "./locale";

describe("localeFromAcceptLanguage", () => {
  it("falls back to English without a header", () => {
    expect(localeFromAcceptLanguage(null)).toBe("en");
    expect(localeFromAcceptLanguage(undefined)).toBe("en");
    expect(localeFromAcceptLanguage("")).toBe("en");
  });

  it("reads the primary subtag, whatever the region", () => {
    expect(localeFromAcceptLanguage("nl-NL")).toBe("nl");
    expect(localeFromAcceptLanguage("nl-BE,nl;q=0.9")).toBe("nl");
    expect(localeFromAcceptLanguage("en-GB")).toBe("en");
    expect(localeFromAcceptLanguage("NL")).toBe("nl");
  });

  it("takes the first supported language in the browser's own order", () => {
    expect(localeFromAcceptLanguage("nl,en;q=0.8")).toBe("nl");
    expect(localeFromAcceptLanguage("en-US,en;q=0.9,nl;q=0.8")).toBe("en");
    expect(localeFromAcceptLanguage("de-DE,de;q=0.9,nl;q=0.8,en;q=0.7")).toBe(
      "nl"
    );
  });

  it("orders by q-value, not by position", () => {
    expect(localeFromAcceptLanguage("en;q=0.5,nl;q=0.9")).toBe("nl");
    expect(localeFromAcceptLanguage("nl;q=0.2, en;q=0.4")).toBe("en");
  });

  it("ignores a language the browser rules out with q=0", () => {
    expect(localeFromAcceptLanguage("nl;q=0,en")).toBe("en");
  });

  it("falls back to English when nothing supported is named", () => {
    expect(localeFromAcceptLanguage("de,fr;q=0.8")).toBe("en");
    expect(localeFromAcceptLanguage("*")).toBe("en");
    expect(localeFromAcceptLanguage(";;;,,q=")).toBe("en");
  });
});
