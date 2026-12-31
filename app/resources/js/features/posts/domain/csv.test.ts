import { describe, expect, it } from "vitest";
import { decodeCsv, isSpreadsheetFile, parseCsv } from "./csv";

function bytes(...values: number[]): ArrayBuffer {
  return new Uint8Array(values).buffer;
}

describe("parseCsv", () => {
  it("keeps line breaks, commas and quotes inside a quoted cell", () => {
    expect(parseCsv('a,b\r\n"One, two\nthree ""four""",x\r\n')).toEqual([
      ["a", "b"],
      ['One, two\nthree "four"', "x"],
    ]);
  });

  it("finds the delimiter, whatever the header's quoted cells hold", () => {
    expect(parseCsv('"a,b,c";d\n1;2')).toEqual([
      ["a,b,c", "d"],
      ["1", "2"],
    ]);
    expect(parseCsv("a\tb\n1\t2")[1]).toEqual(["1", "2"]);
  });

  it("keeps empty records, so the numbers match a spreadsheet", () => {
    expect(parseCsv("a,b\n\n1,2")).toEqual([["a", "b"], [""], ["1", "2"]]);
  });

  it("keeps a quote in the middle of a cell", () => {
    expect(parseCsv('a,b\n5" screen,x')).toEqual([
      ["a", "b"],
      ['5" screen', "x"],
    ]);
  });
});

describe("decodeCsv", () => {
  it("reads UTF-8, UTF-16 and the Windows encoding of Excel", () => {
    expect(decodeCsv(new TextEncoder().encode("caffè ☕").buffer as ArrayBuffer)).toBe("caffè ☕");
    expect(decodeCsv(bytes(0xff, 0xfe, 0x61, 0x00, 0xe8, 0x00))).toContain("aè");
    expect(decodeCsv(bytes(0x63, 0x61, 0x66, 0xe9))).toBe("café");
  });
});

it("recognizes an Excel workbook", () => {
  expect(isSpreadsheetFile(bytes(0x50, 0x4b, 0x03, 0x04))).toBe(true);
  expect(isSpreadsheetFile(bytes(0x61, 0x2c))).toBe(false);
});
