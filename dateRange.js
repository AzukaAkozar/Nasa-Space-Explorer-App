// dateRange.js
// Handles the valid date range for NASA's APOD API: June 16, 1995 -> today.
// Sets min/max on the date inputs and gives script.js a couple of small
// helpers so it doesn't have to re-derive these rules itself.

const APOD_MIN_DATE = "1995-06-16";

function formatDateForInput(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getTodayString() {
  return formatDateForInput(new Date());
}

// Clamp a date string into the valid APOD range. Returns the clamped value.
function clampToApodRange(dateString) {
  const min = APOD_MIN_DATE;
  const max = getTodayString();
  if (dateString < min) return min;
  if (dateString > max) return max;
  return dateString;
}

// Wire up min/max attributes and sensible defaults on the two date inputs.
function initDateRangeInputs(startInput, endInput) {
  const today = getTodayString();

  [startInput, endInput].forEach((input) => {
    input.min = APOD_MIN_DATE;
    input.max = today;
  });

  // Default to the most recent 8-day window, same idea as NASA's own
  // APOD browsing default.
  const defaultEnd = new Date();
  const defaultStart = new Date();
  defaultStart.setDate(defaultStart.getDate() - 8);

  endInput.value = formatDateForInput(defaultEnd);
  startInput.value = formatDateForInput(defaultStart);
}

// Returns an error message string if the range is invalid, otherwise null.
function validateDateRange(startValue, endValue) {
  if (!startValue || !endValue) {
    return "Please choose both a start and an end date.";
  }
  if (startValue < APOD_MIN_DATE) {
    return `The earliest available date is ${APOD_MIN_DATE}.`;
  }
  if (endValue > getTodayString()) {
    return "The end date can't be in the future.";
  }
  if (startValue > endValue) {
    return "Start date must be before the end date.";
  }
  return null;
}
