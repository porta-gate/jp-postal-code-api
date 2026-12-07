import { describe, expect, it } from "vitest";
import { parseCsv } from "../src/csv.ts";

const parse = (text: string) => [...parseCsv(text)];

describe("parseCsv", () => {
  it("parses quoted and unquoted fields with CRLF line breaks", () => {
    expect(parse('01101,"060  ","0600000",0\r\n01102,"064","0640941",1\r\n')).toEqual([
      ["01101", "060  ", "0600000", "0"],
      ["01102", "064", "0640941", "1"],
    ]);
  });

  it("keeps commas inside quotes and unescapes doubled quotes", () => {
    expect(parse('"a,b","say ""hi""",c\n')).toEqual([["a,b", 'say "hi"', "c"]]);
  });

  it("handles LF, a missing final newline, blank lines, empty fields and a BOM", () => {
    expect(parse('\ufeffa,,""\n\n"x",y,')).toEqual([
      ["a", "", ""],
      ["x", "y", ""],
    ]);
  });

  it("rejects text after a closing quote", () => {
    expect(() => parse('"a"b\n')).toThrow(/Unexpected character/);
  });

  it("rejects an unterminated quoted field", () => {
    expect(() => parse('"abc\n')).toThrow(/Unterminated/);
  });
});
