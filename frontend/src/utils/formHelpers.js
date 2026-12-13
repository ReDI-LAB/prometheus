const TIME_24H_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

const SECTOR_LABELS_DE = {
  North: "Nord",
  South: "Süd",
  East: "Ost",
  West: "West",
};

/**
 * Formats raw digits into HH:MM (e.g., "0930" -> "09:30").
 *
 * @param {string} rawValue - Raw user input
 * @param {string} previousValue - Previous formatted state
 * @returns {string} Masked HH:MM string
 */
export function formatTimeInput(rawValue, previousValue = "") {
  const digits = rawValue.replace(/\D/g, "").slice(0, 4);

  if (digits.length <= 2) {
    if (digits.length === 2 && previousValue.length < rawValue.length) {
      return `${digits}:`;
    }
    return digits;
  }

  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

/**
 * Checks whether a string is a valid 24-hour time (00:00 - 23:59).
 *
 * @param {string} value - Time string
 * @returns {boolean} True if valid HH:MM
 */
export function isValid24HourTime(value) {
  return TIME_24H_REGEX.test(value);
}

/**
 * Calculates human-readable duration in hours and minutes.
 *
 * @param {string} arrival - Arrival time formatted as "HH:MM"
 * @param {string} departure - Departure time formatted as "HH:MM"
 * @returns {string} Formatted duration string in German units
 */
export function calculateDuration(arrival, departure) {
  if (!isValid24HourTime(arrival) || !isValid24HourTime(departure)) {
    return "0 Std. 0 Min.";
  }

  const [aH, aM] = arrival.split(":").map(Number);
  const [dH, dM] = departure.split(":").map(Number);

  const diffMinutes = dH * 60 + dM - (aH * 60 + aM);
  if (diffMinutes <= 0) return "0 Std. 0 Min.";

  const hours = Math.floor(diffMinutes / 60);
  const minutes = diffMinutes % 60;

  if (hours > 0 && minutes > 0) {
    return `${hours} Std. ${minutes} Min.`;
  }
  if (hours > 0) {
    return `${hours} Std.`;
  }
  return `${minutes} Min.`;
}

/**
 * Validates basic email formatting: text@domain.tld.
 *
 * @param {string} email - Email address string to test
 * @returns {boolean} True if valid or empty
 */
export function isValidEmail(email) {
  if (!email) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Resolves a 5-digit postal code against the Munich pilot sectors lookup list.
 *
 * @param {string} plz - 5-digit German postal code
 * @param {Array<{postal_code: string, sector: string}>} sectorRows - Lookup rows from API
 * @returns {{ isValid: boolean, sectorLabel: string }} Lookup match status and German sector label
 */
export function resolveMunichSector(plz, sectorRows = []) {
  if (!plz || plz.length < 5) {
    return { isValid: true, sectorLabel: "" };
  }

  if (!Array.isArray(sectorRows) || sectorRows.length === 0) {
    if (!plz.startsWith("80") && !plz.startsWith("81")) {
      return { isValid: false, sectorLabel: "" };
    }
    const prefix = plz.substring(0, 3);
    if (["803", "807", "808", "809"].includes(prefix)) {
      return { isValid: true, sectorLabel: "Nord" };
    }
    if (["813", "814", "815", "816", "817", "818", "819"].includes(prefix)) {
      return { isValid: true, sectorLabel: "Ost" };
    }
    if (["806", "812"].includes(prefix)) {
      return { isValid: true, sectorLabel: "West" };
    }
    return { isValid: true, sectorLabel: "Süd" };
  }

  const match = sectorRows.find((row) => row.postal_code === plz);
  if (!match) {
    return { isValid: false, sectorLabel: "" };
  }

  return {
    isValid: true,
    sectorLabel: SECTOR_LABELS_DE[match.sector] || match.sector,
  };
}
