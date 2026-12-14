import { describe, expect, it } from "vitest";
import { buildCsvContent } from "./csv";

describe("csv helper", () => {
  it("escapes commas, quotes, and newlines properly", () => {
    const csv = buildCsvContent(
      ["Name", "Note"],
      [["Gerry, W", 'Said "hello"\nworld']]
    );
    expect(csv).toBe('Name,Note\r\n"Gerry, W","Said ""hello""\nworld"');
  });
});
