import { describe, it, expect } from "vitest";
import {
  formatTimeInput,
  isValid24HourTime,
  calculateDuration,
  isValidEmail,
  resolveMunichSector,
} from "./formHelpers";

describe("BAB Attendance Time & Duration Helpers", () => {
  it("formats 4-digit numeric input into HH:MM", () => {
    expect(formatTimeInput("0815", "081")).toBe("08:15");
    expect(formatTimeInput("1400", "140")).toBe("14:00");
  });

  it("validates 24-hour times strictly", () => {
    expect(isValid24HourTime("00:00")).toBe(true);
    expect(isValid24HourTime("23:59")).toBe(true);
    expect(isValid24HourTime("24:00")).toBe(false);
    expect(isValid24HourTime("12:60")).toBe(false);
  });

  it("calculates duration in German hours and minutes", () => {
    expect(calculateDuration("08:15", "13:00")).toBe("4 Std. 45 Min.");
    expect(calculateDuration("09:00", "14:00")).toBe("5 Std.");
    expect(calculateDuration("10:00", "10:45")).toBe("45 Min.");
    expect(calculateDuration("14:00", "09:00")).toBe("0 Std. 0 Min.");
  });
});

describe("New Member Validation & Munich Sector Lookup", () => {
  it("validates optional email addresses", () => {
    expect(isValidEmail("")).toBe(true);
    expect(isValidEmail("elza@bennet.de")).toBe(true);
    expect(isValidEmail("ungueltige-email")).toBe(false);
  });

  it("resolves valid Munich postal codes to German sector labels", () => {
    const mockLookup = [
      { postal_code: "80333", sector: "North" },
      { postal_code: "81539", sector: "South" },
    ];

    expect(resolveMunichSector("80333", mockLookup)).toEqual({
      isValid: true,
      sectorLabel: "Nord",
    });

    expect(resolveMunichSector("85354", mockLookup)).toEqual({
      isValid: false,
      sectorLabel: "",
    });
  });
});
