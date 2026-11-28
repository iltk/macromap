import { describe, expect, it } from "vitest";
import { proteinDensity, servingLabel } from "./macros";

describe("macros", () => {
  it("labels size and grams", () => {
    expect(servingLabel({ size: "Large", servingG: 250 })).toBe("Large · 250 g");
    expect(servingLabel({ size: null, servingG: null })).toBeNull();
  });

  it("gives protein per 100 calories", () => {
    expect(proteinDensity({ protein: 30, calories: 300 })).toBe(10);
    expect(proteinDensity({ protein: null, calories: 300 })).toBeNull();
  });
});
