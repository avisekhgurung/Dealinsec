import { describe, it, expect } from "vitest";
import { amountInWords } from "./amount-words";

describe("amountInWords", () => {
  it("writes rupees in lakh and crore", () => {
    expect(amountInWords(1_000_000, "INR")).toBe("Rupees ten thousand");
    expect(amountInWords(4_599_950, "INR")).toBe("Rupees forty-five thousand nine hundred ninety-nine and fifty paise");
    expect(amountInWords(25_000_000, "INR")).toBe("Rupees two lakh fifty thousand");
    expect(amountInWords(1_234_567_800, "INR")).toBe("Rupees one crore twenty-three lakh forty-five thousand six hundred seventy-eight");
  });
  it("writes other currencies in thousands and millions", () => {
    expect(amountInWords(125_050, "USD")).toBe("US Dollars one thousand two hundred fifty and 50/100");
  });
});
