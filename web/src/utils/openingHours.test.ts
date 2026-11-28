import { describe, expect, it } from "vitest";
import { getOpenStatus, ontarioClock } from "./openingHours";

// 2026-11-27 is a Friday; 17:00 UTC is 12:00 in Toronto (EST, UTC-5)
const fridayNoonToronto = new Date("2026-11-27T17:00:00Z");

describe("ontarioClock", () => {
  it("reads Ontario's day and time whatever the machine's time zone", () => {
    expect(ontarioClock(fridayNoonToronto)).toEqual({ day: 4, minutes: 12 * 60 });
  });
});

describe("getOpenStatus", () => {
  it("knows 24/7 places", () => {
    expect(getOpenStatus("24/7", fridayNoonToronto)).toEqual({ open: true, label: "Open 24 hours" });
  });

  it("is open inside the hours and says when it closes", () => {
    expect(getOpenStatus("Mo-Fr 06:00-22:00; Sa,Su 07:00-21:00", fridayNoonToronto)).toEqual({ open: true, label: "Open · Closes 22:00" });
  });

  it("says when a closed place opens next", () => {
    expect(getOpenStatus("Mo-Fr 13:00-22:00", fridayNoonToronto)).toEqual({ open: false, label: "Closed · Opens 13:00" });
  });

  it("counts hours past midnight from the day before", () => {
    const saturday1am = new Date("2026-11-28T06:00:00Z"); // 01:00 Saturday in Toronto
    expect(getOpenStatus("Mo-Su 05:00-02:00", saturday1am)?.open).toBe(true);
  });

  it("returns null for hours it can't read", () => {
    expect(getOpenStatus("PH off; Jan-Mar Mo 10:00-12:00", fridayNoonToronto)).toBeNull();
    expect(getOpenStatus(null, fridayNoonToronto)).toBeNull();
  });
});
