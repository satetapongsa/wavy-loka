import { describe, expect, it } from "vitest";
import { expandToken, isStopword, tokenizeQuery, tokenClause } from "../src/lib/search-query";

describe("search query parsing", () => {
  it("splits on spaces and commas", () => {
    expect(tokenizeQuery("condo, สุขุมวิท  BTS")).toEqual(["condo", "สุขุมวิท", "BTS"]);
  });
  it("drops filler words", () => {
    expect(isStopword("ใกล้")).toBe(true);
    expect(isStopword("คอนโด")).toBe(false);
  });
  it("expands Thai and English type words", () => {
    expect(expandToken("คอนโด")).toContain("condo");
    expect(expandToken("Dorm")).toContain("หอพัก");
  });
  it("matches against type, category and address fields", () => {
    const json = JSON.stringify(tokenClause("condo"));
    expect(json).toContain("nameEn");
    expect(json).toContain("categories");
    expect(json).toContain("fullAddress");
  });
});
