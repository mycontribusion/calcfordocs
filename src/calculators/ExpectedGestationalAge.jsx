import React, { useId, useLayoutEffect, useRef, useState } from "react";
import { useCalc, ResetButton, FormulaBox } from "./CalcFields";

const INITIAL_STATE = {
  lmp: "",
  edd: "",
  egaWeeks: "",
  egaDays: "",
};

const NO_ERRORS = {
  lmp: false,
  edd: false,
  egaWeeks: false,
  egaDays: false,
};

const NO_SEGMENT_ERRORS = {
  lmp: null,
  edd: null,
};

const SEGMENT_ORDER = ["day", "month", "year"];
const SEGMENT_MAX_LENGTH = { day: 2, month: 2, year: 4 };
const SEGMENT_NEXT = { day: "month", month: "year", year: null };
const SEGMENT_PREV = { day: null, month: "day", year: "month" };

const MS_PER_DAY = 1000 * 60 * 60 * 24;

function getTodayUtc() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

function parseIsoToUtc(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
  if (!match) return null;
  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const day = Number.parseInt(match[3], 10);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    return null;
  }
  return utcDate;
}

function formatUtcToIso(utcDate) {
  const year = String(utcDate.getUTCFullYear()).padStart(4, "0");
  const month = String(utcDate.getUTCMonth() + 1).padStart(2, "0");
  const day = String(utcDate.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatIsoToDisplay(iso) {
  if (!iso) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso));
  if (!match) return "";
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function addDaysUtc(utcDate, days) {
  const result = new Date(utcDate.getTime());
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function getDaysInMonth(month, year) {
  const daysInMonth = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return daysInMonth[month - 1] ?? null;
}

function splitDisplayDate(value) {
  const parts = String(value ?? "").split("/");
  return { day: parts[0] ?? "", month: parts[1] ?? "", year: parts[2] ?? "" };
}

/**
 * A segment is "complete" when typing another digit could not extend it into
 * a valid value, so focus should automatically move to the next segment
 * (the same behaviour as native date inputs):
 * - Day: 2 digits, or a single digit >= 4 (40-49... can never be a valid day).
 * - Month: 2 digits, or a single digit >= 2 (20-29 can never be a valid month).
 */
function isDayComplete(dayStr) {
  if (dayStr.length === 2) return true;
  return dayStr.length === 1 && Number(dayStr) >= 4;
}

function isMonthComplete(monthStr) {
  if (monthStr.length === 2) return true;
  return monthStr.length === 1 && Number(monthStr) >= 2;
}

function shouldAdvanceSegment(segment, segmentValue) {
  if (segment === "day") return isDayComplete(segmentValue);
  if (segment === "month") return isMonthComplete(segmentValue);
  return false;
}

/**
 * Identify which segment of a DD/MM/YYYY string is invalid, if any.
 * Returns "day", "month", "year", or null. A day that does not exist in the
 * chosen month (e.g. 31 April, or 29 February in a non-leap year) is a
 * "day" error. Incomplete segments that could still become valid return null.
 */
function getSegmentError(value) {
  const { day: dayStr, month: monthStr, year: yearStr } = splitDisplayDate(value);
  const dayComplete = isDayComplete(dayStr);
  const monthComplete = isMonthComplete(monthStr);
  const yearComplete = yearStr.length === 4;
  const day = dayStr === "" ? null : Number.parseInt(dayStr, 10);
  const month = monthStr === "" ? null : Number.parseInt(monthStr, 10);
  const year = yearStr === "" ? null : Number.parseInt(yearStr, 10);

  if (monthComplete && (month < 1 || month > 12)) return "month";
  if (dayComplete && (day < 1 || day > 31)) return "day";

  if (dayComplete && monthComplete && month >= 1 && month <= 12) {
    if (month === 2) {
      if (day > 29) return "day";
      if (day === 29 && yearComplete && !isLeapYear(year)) return "day";
    } else if (day > getDaysInMonth(month, year ?? 2000)) {
      return "day";
    }
  }

  if (yearComplete && year < 1000) return "year";
  return null;
}

/**
 * Parse a manually entered DD/MM/YYYY (or D/M/YYYY, or 8-digit DDMMYYYY) string
 * without mutating incomplete input. Distinguishes empty, incomplete, invalid, and valid dates.
 */
function parseDisplayDate(str) {
  const trimmed = String(str ?? "").trim();
  if (trimmed === "") return { status: "empty" };
  if (!/^[0-9/]+$/.test(trimmed)) return { status: "invalid" };

  let dayStr = "";
  let monthStr = "";
  let yearStr = "";

  if (!trimmed.includes("/")) {
    if (trimmed.length > 8) return { status: "invalid" };
    if (trimmed.length < 8) return { status: "incomplete" };
    dayStr = trimmed.slice(0, 2);
    monthStr = trimmed.slice(2, 4);
    yearStr = trimmed.slice(4, 8);
  } else {
    const parts = trimmed.split("/");
    if (parts.length > 3) return { status: "invalid" };

    [dayStr = "", monthStr = "", yearStr = ""] = parts;
    if (dayStr.length > 2 || monthStr.length > 2 || yearStr.length > 4) {
      return { status: "invalid" };
    }

    if (parts.length < 3 || dayStr.length === 0 || monthStr.length === 0 || yearStr.length < 4) {
      return { status: "incomplete" };
    }
  }

  const day = Number.parseInt(dayStr, 10);
  const month = Number.parseInt(monthStr, 10);
  const year = Number.parseInt(yearStr, 10);

  if (year < 1000 || month < 1 || month > 12 || day < 1 || day > 31) {
    return { status: "invalid" };
  }

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    return { status: "invalid" };
  }

  const iso = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return { status: "valid", iso, utcDate };
}

function validateEgaWeeks(raw) {
  const trimmed = String(raw ?? "").trim();
  if (trimmed === "") return { status: "empty" };
  if (!/^\d+$/.test(trimmed)) return { status: "invalid" };
  const value = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(value) || value < 0) return { status: "invalid" };
  return { status: "valid", value };
}

function validateEgaDays(raw, { allowEmptyAsZero = false } = {}) {
  const trimmed = String(raw ?? "").trim();
  if (trimmed === "") {
    return allowEmptyAsZero ? { status: "valid", value: 0 } : { status: "empty" };
  }
  if (!/^\d+$/.test(trimmed)) return { status: "invalid" };
  const value = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(value) || value < 0 || value > 6) {
    return { status: "invalid" };
  }
  return { status: "valid", value };
}

function isValidCalculatedEGA(weeks, days) {
  return (
    Number.isInteger(weeks) &&
    weeks >= 0 &&
    Number.isInteger(days) &&
    days >= 0 &&
    days <= 6
  );
}

function CalendarIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

/**
 * Expected symphysis–fundal height (SFH) for a given gestational age.
 *
 * SFH in cm (upper border of symphysis pubis to uterine fundus) approximately
 * equals GA in weeks (±2 cm), but only between 20–36 weeks. Before 20 weeks
 * the fundal landmark is used instead, interpolated in fingerbreadths
 * between the 12-, 16- and 20-week landmarks for in-between weeks (e.g.
 * ~1 fingerbreadth above symphysis pubis at 13 weeks); after 36 weeks
 * fundal height plateaus (≈34–38 cm) and may fall with engagement/lightening,
 * so it is unreliable for dating. Returns null for invalid/negative GA.
 */
function getExpectedSFH(egaWeeks, egaDays) {
  const weeks = Number.parseInt(egaWeeks, 10);
  const days = Number.parseInt(egaDays, 10) || 0;
  if (Number.isNaN(weeks) || weeks < 0) return null;

  if (weeks >= 20 && weeks <= 36) {
    return {
      label: "Expected SFH",
      value: `${weeks - 2}–${weeks + 2} cm (≈${weeks} cm at ${weeks}w${days}d ±2 cm)${weeks === 20 ? " — fundus at umbilicus" : ""}`,
    };
  }
  if (weeks > 36) {
    return {
      label: "Expected SFH",
      value: "Not applicable after 36 weeks",
    };
  }
  if (weeks >= 17) {
    return {
      label: "Expected fundal level",
      value: weeks === 19
        ? "Approx. 1 fingerbreadth below umbilicus, rising toward umbilicus at 20 weeks"
        : weeks === 18
          ? "Approx. 2 fingerbreadths below umbilicus, rising toward umbilicus at 20 weeks"
          : "Approx. 2–3 fingerbreadths below umbilicus, rising toward umbilicus at 20 weeks",
    };
  }
  if (weeks === 16) {
    return {
      label: "Expected fundal level",
      value: "Midway between symphysis pubis and umbilicus",
    };
  }
  if (weeks >= 13) {
    return {
      label: "Expected fundal level",
      value: weeks === 13
        ? "Approx. 1 fingerbreadth above symphysis pubis, rising toward midway at 16 weeks"
        : "Approx. 2 fingerbreadths above symphysis pubis, rising toward midway at 16 weeks",
    };
  }
  if (weeks === 12) {
    return {
      label: "Expected fundal level",
      value: "Just above symphysis pubis",
    };
  }
  return {
    label: "Expected fundal level",
    value: "In pelvis — not yet palpable abdominally",
  };
}

function blockDisallowedKey(e, allowedPattern) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key && e.key.length === 1 && !allowedPattern.test(e.key)) {
    e.preventDefault();
  }
}

const DATE_SEGMENTS = [
  { key: "day", placeholder: "DD", label: "day" },
  { key: "month", placeholder: "MM", label: "month" },
  { key: "year", placeholder: "YYYY", label: "year" },
];

function HybridDateField({
  id,
  label,
  buttonAriaLabel,
  pickerAriaLabel,
  value,
  pickerValue,
  invalidSegment,
  isInvalid,
  supportsShowPicker,
  registerSegmentRef,
  pickerRef,
  onSegmentKeyDown,
  onSegmentChange,
  onSegmentFocus,
  onSegmentBlur,
  onPickerChange,
  onOpenPicker,
}) {
  const segments = splitDisplayDate(value);
  const fieldName = label.replace(":", "").trim();

  return (
    <div className="calc-box">
      <label className="calc-label" htmlFor={`${id}-day`}>{label}</label>
      <div className="calc-date-wrapper">
        <div
          className={`calc-date-segments${isInvalid && !invalidSegment ? " calc-date-segments--invalid" : ""}`}
          role="group"
          aria-label={label}
        >
          {DATE_SEGMENTS.map((segment, index) => (
            <React.Fragment key={segment.key}>
              {index > 0 && (
                <span className="calc-date-separator" aria-hidden="true">/</span>
              )}
              <input
                ref={(el) => registerSegmentRef(segment.key, el)}
                id={`${id}-${segment.key}`}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder={segment.placeholder}
                aria-label={`${fieldName} ${segment.label}`}
                aria-invalid={invalidSegment === segment.key || undefined}
                value={segments[segment.key]}
                onKeyDown={(e) => onSegmentKeyDown(segment.key, e)}
                onChange={(e) => onSegmentChange(segment.key, e.target.value, e)}
                onFocus={(e) => onSegmentFocus(segment.key, e)}
                onBlur={() => onSegmentBlur(segment.key)}
                className={`calc-input calc-date-segment calc-date-segment--${segment.key}${invalidSegment === segment.key ? " calc-input-invalid" : ""}`}
              />
            </React.Fragment>
          ))}
        </div>
        <input
          ref={pickerRef}
          type="date"
          value={pickerValue}
          onChange={onPickerChange}
          tabIndex={supportsShowPicker ? -1 : 0}
          aria-hidden={supportsShowPicker ? "true" : undefined}
          aria-label={supportsShowPicker ? undefined : pickerAriaLabel}
          className={`calc-date-native-picker${supportsShowPicker ? "" : " calc-date-native-picker--interactive"}`}
        />
        <button
          type="button"
          onClick={onOpenPicker}
          aria-label={buttonAriaLabel}
          tabIndex={supportsShowPicker ? 0 : -1}
          aria-hidden={supportsShowPicker ? undefined : "true"}
          className="calc-date-picker-btn"
        >
          <CalendarIcon />
        </button>
      </div>
    </div>
  );
}

export default function PregnancyCalculator() {
  const { values, updateFields, reset } = useCalc(INITIAL_STATE);
  const [displayText, setDisplayText] = useState(INITIAL_STATE);
  const [fieldErrors, setFieldErrors] = useState(NO_ERRORS);
  const [segmentErrors, setSegmentErrors] = useState(NO_SEGMENT_ERRORS);

  const textRef = useRef({ ...INITIAL_STATE });
  const committedRef = useRef({ ...INITIAL_STATE });
  const focusedFieldRef = useRef(null);
  const pendingFocusRef = useRef(null);
  const segmentRefsRef = useRef({ lmp: {}, edd: {} });
  const lmpPickerRef = useRef(null);
  const eddPickerRef = useRef(null);

  const lmpInputId = useId();
  const eddInputId = useId();
  const egaWeeksInputId = useId();

  useLayoutEffect(() => {
    const pending = pendingFocusRef.current;
    if (!pending) return;
    pendingFocusRef.current = null;
    if (typeof document === "undefined") return;
    const inputEl = segmentRefsRef.current[pending.field]?.[pending.segment];
    if (inputEl && typeof inputEl.focus === "function") {
      inputEl.focus();
      if (typeof inputEl.select === "function") {
        try {
          inputEl.select();
        } catch {
          // Ignore if input is not selectable
        }
      }
    }
  });

  const supportsShowPicker =
    typeof HTMLInputElement !== "undefined" &&
    typeof HTMLInputElement.prototype.showPicker === "function";

  const handleReset = () => {
    reset();
    committedRef.current = { ...INITIAL_STATE };
    textRef.current = { ...INITIAL_STATE };
    focusedFieldRef.current = null;
    pendingFocusRef.current = null;
    setDisplayText({ ...INITIAL_STATE });
    setFieldErrors({ ...NO_ERRORS });
    setSegmentErrors({ ...NO_SEGMENT_ERRORS });
  };

  const commitDateFromIso = (field, iso, source) => {
    const parsedUtc = parseIsoToUtc(iso);
    if (!parsedUtc) {
      setFieldErrors((prev) => ({ ...prev, [field]: true }));
      setSegmentErrors((prev) => ({ ...prev, [field]: null }));
      return;
    }

    const lmpUtc = field === "lmp" ? parsedUtc : addDaysUtc(parsedUtc, -280);
    const eddUtc = field === "lmp" ? addDaysUtc(parsedUtc, 280) : parsedUtc;
    const todayUtc = getTodayUtc();
    const diffDays = Math.floor((todayUtc.getTime() - lmpUtc.getTime()) / MS_PER_DAY);
    const egaWeeks = Math.floor(diffDays / 7);
    const egaDays = diffDays % 7;

    if (!isValidCalculatedEGA(egaWeeks, egaDays)) {
      setFieldErrors({ ...NO_ERRORS, [field]: true });
      setSegmentErrors((prev) => ({ ...prev, [field]: null }));
      return;
    }

    const lmpIso = formatUtcToIso(lmpUtc);
    const eddIso = formatUtcToIso(eddUtc);
    const weeksStr = String(egaWeeks);
    const daysStr = String(egaDays);

    const nextCommitted = {
      lmp: lmpIso,
      edd: eddIso,
      egaWeeks: weeksStr,
      egaDays: daysStr,
    };
    committedRef.current = nextCommitted;
    updateFields(nextCommitted);
    setFieldErrors({ ...NO_ERRORS });
    setSegmentErrors({ ...NO_SEGMENT_ERRORS });

    const nextText = {
      lmp: source === "text" && field === "lmp" ? textRef.current.lmp : formatIsoToDisplay(lmpIso),
      edd: source === "text" && field === "edd" ? textRef.current.edd : formatIsoToDisplay(eddIso),
      egaWeeks: weeksStr,
      egaDays: daysStr,
    };
    textRef.current = nextText;
    setDisplayText(nextText);
  };

  const registerSegmentRef = (field, segment, el) => {
    if (!segmentRefsRef.current[field]) segmentRefsRef.current[field] = {};
    segmentRefsRef.current[field][segment] = el;
  };

  const focusSegment = (field, segment) => {
    const el = segmentRefsRef.current[field]?.[segment];
    if (el && typeof el.focus === "function") {
      el.focus();
      if (typeof el.select === "function") {
        try {
          el.select();
        } catch {
          // Ignore if input is not selectable
        }
      }
    }
  };

  const joinSegments = (segments) => `${segments.day}/${segments.month}/${segments.year}`;

  const applyDateText = (field, nextValue) => {
    const nextText = { ...textRef.current, [field]: nextValue };
    textRef.current = nextText;
    setDisplayText(nextText);

    const parsed = parseDisplayDate(nextValue);
    if (parsed.status === "empty") {
      handleReset();
      return;
    }

    const segmentError = getSegmentError(nextValue);
    if (segmentError) {
      setFieldErrors({ ...NO_ERRORS, [field]: true });
      setSegmentErrors({ ...NO_SEGMENT_ERRORS, [field]: segmentError });
      return;
    }

    if (parsed.status === "incomplete") {
      setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: false } : prev));
      setSegmentErrors((prev) => (prev[field] ? { ...prev, [field]: null } : prev));
      return;
    }
    if (parsed.status === "invalid") {
      setFieldErrors({ ...NO_ERRORS, [field]: true });
      setSegmentErrors({ ...NO_SEGMENT_ERRORS });
      return;
    }

    commitDateFromIso(field, parsed.iso, "text");
  };

  const handleSegmentChange = (field, segment, rawValue, event) => {
    const current = splitDisplayDate(textRef.current[field]);
    const nextSegments = { ...current };
    let advanceTo = null;
    const raw = String(rawValue ?? "");

    if (raw.includes("/")) {
      const digitsOnly = raw.replace(/\D/g, "");
      if (digitsOnly === current[segment]) {
        // Separator typed (e.g. on mobile keyboards): just move to the next segment.
        advanceTo = SEGMENT_NEXT[segment];
      } else {
        // Pasted date such as 31/04/2026: assign parts from this segment onward.
        const parts = raw.split("/").map((part) => part.replace(/\D/g, ""));
        const startIndex = SEGMENT_ORDER.indexOf(segment);
        let lastFilled = segment;
        parts.forEach((part, offset) => {
          const seg = SEGMENT_ORDER[startIndex + offset];
          if (seg) {
            nextSegments[seg] = part.slice(0, SEGMENT_MAX_LENGTH[seg]);
            lastFilled = seg;
          }
        });
        advanceTo = SEGMENT_NEXT[lastFilled] ?? lastFilled;
      }
    } else {
      const digits = raw.replace(/\D/g, "");
      if (digits.length > SEGMENT_MAX_LENGTH[segment]) {
        // Overflow (e.g. pasting 31042026 into the day segment): spill into following segments.
        let remaining = digits;
        const startIndex = SEGMENT_ORDER.indexOf(segment);
        for (let i = startIndex; i < SEGMENT_ORDER.length && remaining.length > 0; i++) {
          const seg = SEGMENT_ORDER[i];
          nextSegments[seg] = remaining.slice(0, SEGMENT_MAX_LENGTH[seg]);
          remaining = remaining.slice(SEGMENT_MAX_LENGTH[seg]);
        }
        advanceTo = "year";
      } else {
        nextSegments[segment] = digits;
        const inputType = event?.nativeEvent?.inputType ?? "";
        const isInsert = !inputType || inputType.startsWith("insert");
        if (isInsert && shouldAdvanceSegment(segment, digits)) {
          advanceTo = SEGMENT_NEXT[segment];
        }
      }
    }

    applyDateText(field, joinSegments(nextSegments));

    if (advanceTo) {
      pendingFocusRef.current = { field, segment: advanceTo };
      focusSegment(field, advanceTo);
    }
  };

  const handleSegmentKeyDown = (field, segment, e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const input = e.currentTarget;
    const current = splitDisplayDate(textRef.current[field]);
    const value = current[segment] ?? "";

    if (e.key === "/" || e.key === ".") {
      e.preventDefault();
      const next = SEGMENT_NEXT[segment];
      if (next) focusSegment(field, next);
      return;
    }

    if (e.key === "Backspace" && value === "") {
      const prev = SEGMENT_PREV[segment];
      if (prev) {
        e.preventDefault();
        const nextSegments = { ...current, [prev]: (current[prev] ?? "").slice(0, -1) };
        applyDateText(field, joinSegments(nextSegments));
        pendingFocusRef.current = { field, segment: prev };
        focusSegment(field, prev);
      }
      return;
    }

    if (e.key === "Delete" && value === "") {
      const next = SEGMENT_NEXT[segment];
      if (next) {
        e.preventDefault();
        focusSegment(field, next);
      }
      return;
    }

    if (e.key === "ArrowLeft" && input.selectionStart === 0) {
      const prev = SEGMENT_PREV[segment];
      if (prev) {
        e.preventDefault();
        focusSegment(field, prev);
      }
      return;
    }

    if (e.key === "ArrowRight" && input.selectionStart === value.length) {
      const next = SEGMENT_NEXT[segment];
      if (next) {
        e.preventDefault();
        focusSegment(field, next);
      }
      return;
    }

    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const delta = e.key === "ArrowUp" ? 1 : -1;
      const num = value === "" ? 0 : Number.parseInt(value, 10);
      let nextNum = num + delta;
      let padded;
      if (segment === "day") {
        const month = current.month === "" ? null : Number.parseInt(current.month, 10);
        const year = current.year === "" ? null : Number.parseInt(current.year, 10);
        const maxDay =
          month !== null && month >= 1 && month <= 12 ? getDaysInMonth(month, year ?? 2000) : 31;
        nextNum = Math.min(Math.max(nextNum, 1), maxDay);
        padded = String(nextNum).padStart(2, "0");
      } else if (segment === "month") {
        nextNum = Math.min(Math.max(nextNum, 1), 12);
        padded = String(nextNum).padStart(2, "0");
      } else {
        nextNum = Math.min(Math.max(nextNum, 1), 9999);
        padded = String(nextNum).padStart(4, "0");
      }
      applyDateText(field, joinSegments({ ...current, [segment]: padded }));
      pendingFocusRef.current = { field, segment };
      return;
    }

    if (e.key && e.key.length === 1 && !/[0-9]/.test(e.key)) {
      e.preventDefault();
    }
  };

  const handleSegmentFocus = (field, e) => {
    focusedFieldRef.current = field;
    if (e?.target && typeof e.target.select === "function") {
      try {
        e.target.select();
      } catch {
        // Ignore if input is not selectable
      }
    }
  };

  const handleDateBlur = (field) => {
    if (focusedFieldRef.current === field) {
      focusedFieldRef.current = null;
    }
    const parsed = parseDisplayDate(textRef.current[field]);
    if (parsed.status === "valid" && parsed.iso === committedRef.current[field]) {
      const canonical = formatIsoToDisplay(parsed.iso);
      if (textRef.current[field] !== canonical) {
        const nextText = { ...textRef.current, [field]: canonical };
        textRef.current = nextText;
        setDisplayText(nextText);
      }
    }
  };

  const handleDatePickerChange = (field, isoValue) => {
    if (!isoValue) {
      handleReset();
      return;
    }
    commitDateFromIso(field, isoValue, "picker");
  };

  const openDatePicker = (pickerRef) => {
    const picker = pickerRef.current;
    if (!picker) return;
    if (typeof picker.showPicker === "function") {
      try {
        picker.showPicker();
        return;
      } catch {
        // Fall through to focus/click fallback if showPicker is disallowed
      }
    }
    picker.focus();
    picker.click();
  };

  const handleEGATextChange = (field, rawValue) => {
    let sanitizedValue = String(rawValue ?? "").replace(/[^0-9.-]/g, "");
    if (field === "egaDays") {
      // EGA days is a single digit (0-6): reject digits above 6 and keep only the first digit.
      const digits = sanitizedValue.replace(/[^0-9]/g, "");
      if (digits.length > 0 && digits[0] > "6") {
        setDisplayText({ ...textRef.current });
        return;
      }
      sanitizedValue = digits.slice(0, 1);
    }
    const nextText = { ...textRef.current, [field]: sanitizedValue };
    textRef.current = nextText;
    setDisplayText(nextText);

    const rawWeeks = nextText.egaWeeks;
    const rawDays = nextText.egaDays;

    if (rawWeeks.trim() === "" && rawDays.trim() === "") {
      handleReset();
      return;
    }

    const weeksRes = validateEgaWeeks(rawWeeks);
    const daysRes = validateEgaDays(rawDays, { allowEmptyAsZero: weeksRes.status === "valid" });
    const weeksInvalid = weeksRes.status === "invalid";
    const daysInvalid = daysRes.status === "invalid";

    if (weeksInvalid || daysInvalid) {
      setFieldErrors({
        lmp: false,
        edd: false,
        egaWeeks: weeksInvalid,
        egaDays: daysInvalid,
      });
      setSegmentErrors({ ...NO_SEGMENT_ERRORS });
      return;
    }

    if (weeksRes.status === "empty") {
      setFieldErrors({ ...NO_ERRORS });
      setSegmentErrors({ ...NO_SEGMENT_ERRORS });
      return;
    }

    const weeks = weeksRes.value;
    const days = daysRes.value;
    if (!isValidCalculatedEGA(weeks, days)) {
      setFieldErrors({ ...NO_ERRORS, egaWeeks: true, egaDays: true });
      setSegmentErrors({ ...NO_SEGMENT_ERRORS });
      return;
    }

    const totalDays = weeks * 7 + days;
    const todayUtc = getTodayUtc();
    const lmpUtc = addDaysUtc(todayUtc, -totalDays);
    const eddUtc = addDaysUtc(lmpUtc, 280);
    const lmpIso = formatUtcToIso(lmpUtc);
    const eddIso = formatUtcToIso(eddUtc);

    const nextCommitted = {
      egaWeeks: String(weeks),
      egaDays: String(days),
      lmp: lmpIso,
      edd: eddIso,
    };
    committedRef.current = nextCommitted;
    updateFields(nextCommitted);
    setFieldErrors({ ...NO_ERRORS });
    setSegmentErrors({ ...NO_SEGMENT_ERRORS });

    const syncedText = {
      ...nextText,
      lmp: formatIsoToDisplay(lmpIso),
      edd: formatIsoToDisplay(eddIso),
    };
    textRef.current = syncedText;
    setDisplayText(syncedText);
  };

  const hasValidationError = Object.values(fieldErrors).some(Boolean);
  const activeSegmentError = segmentErrors.lmp || segmentErrors.edd;
  const segmentErrorText =
    activeSegmentError === "day"
      ? "Day is invalid"
      : activeSegmentError === "month"
        ? "Month is invalid"
        : activeSegmentError === "year"
          ? "Year is invalid"
          : "Invalid input";
  const egaWeeksNum = Number.parseInt(values.egaWeeks, 10);
  const egaDaysNum = Number.parseInt(values.egaDays, 10);
  const hasValidResult =
    !hasValidationError &&
    values.egaWeeks !== "" &&
    isValidCalculatedEGA(egaWeeksNum, egaDaysNum);
  const expectedSFH = hasValidResult ? getExpectedSFH(values.egaWeeks, values.egaDays) : null;

  return (
    <div className="calc-container">
      <FormulaBox title="Pregnancy Dating & Assessment – Quick Notes">
        <p style={{ margin: "0 0 4px 0", fontWeight: 600 }}>Terminology</p>
        <ul style={{ margin: "0 0 6px", paddingLeft: 18, fontSize: '0.75rem' }}>
          <li><strong>LMP:</strong> First day of the last menstrual period.</li>
          <li><strong>EDD/EDC:</strong> Estimated date of delivery.</li>
          <li><strong>EGA/GA:</strong> Gestational age, expressed in weeks + days.</li>
          <li><strong>Embryonic age:</strong> Approximately EGA − 2 weeks.</li>
        </ul>
        <p style={{ margin: "0 0 4px 0", fontWeight: 600 }}>Naegele&apos;s Rule</p>
        <ul style={{ margin: "0 0 6px", paddingLeft: 18, fontSize: '0.75rem' }}>
          <li>EDD = LMP + 280 days (40 weeks).</li>
          <li>Calendar shortcuts: January–February LMP: +9 months + 7 days; March–December LMP: +1 year − 3 months + 7 days.</li>
          <li>Assumes a 28-day cycle with ovulation around day 14.</li>
        </ul>
        <p style={{ margin: "0 0 4px 0", fontWeight: 600 }}>EGA from LMP</p>
        <ul style={{ margin: "0 0 6px", paddingLeft: 18, fontSize: '0.75rem' }}>
          <li>Exact: Today − LMP, converted into weeks and days.</li>
          <li>Quick estimate: 1 month ≈ 4 weeks; 3 months ≈ 13 weeks. Add remaining days to the estimated weeks.</li>
        </ul>
        <p style={{ margin: "0 0 4px 0", fontWeight: 600 }}>Dating from Other Inputs</p>
        <ul style={{ margin: "0 0 6px", paddingLeft: 18, fontSize: '0.75rem' }}>
          <li>From EDD: LMP = EDD − 280 days.</li>
          <li>From EGA: LMP = Today − (weeks × 7 + days); EDD = LMP + 280 days.</li>
        </ul>
        <p style={{ margin: "0 0 4px 0", fontWeight: 600 }}>Trimester Classification</p>
        <ul style={{ margin: "0 0 6px", paddingLeft: 18, fontSize: '0.75rem' }}>
          <li>First: 0w0d–12w6d.</li>
          <li>Second: 13w0d–27w6d.</li>
          <li>Third: ≥28w0d.</li>
        </ul>
        <p style={{ margin: "0 0 4px 0", fontWeight: 600 }}>LMP vs Ultrasound Dating (ACOG)</p>
        <ul style={{ margin: "0 0 6px", paddingLeft: 18, fontSize: '0.75rem' }}>
          <li>Use ultrasound dating instead of LMP when the discrepancy exceeds: ≤8w6d: 5 days; 9w0d–13w6d: 7 days; 14w0d–15w6d: 7 days; 16w0d–21w6d: 10 days; 22w0d–27w6d: 14 days; ≥28w0d: 21 days.</li>
          <li>First-trimester CRL is the most accurate ultrasound dating method.</li>
        </ul>
        <p style={{ margin: "0 0 4px 0", fontWeight: 600 }}>Symphysis–Fundal Height (SFH)</p>
        <ul style={{ margin: "0 0 6px", paddingLeft: 18, fontSize: '0.75rem' }}>
          <li>Applicable from 20–36 weeks.</li>
          <li>Measure from the upper border of the symphysis pubis to the uterine fundus.</li>
          <li>SFH in cm approximately corresponds to GA in weeks (±2 cm) — the result panel shows this expected range at 20–36 weeks (e.g. 24 weeks: 22–26 cm).</li>
          <li>Before 20 weeks the result panel shows the fundal landmark instead of a cm range; after 36 weeks SFH plateaus (≈34–38 cm) and may fall with engagement, so no range is shown.</li>
          <li>Fundal landmarks: 12 weeks – just above symphysis pubis; 16 weeks – midway to umbilicus; 20 weeks – at umbilicus.</li>
          <li>Finger-breadth estimation: Between landmarks, the fundal level can be interpolated in fingerbreadths — above the symphysis pubis at 12–16 weeks (e.g. ~1 fingerbreadth above symphysis at 13 weeks, ~2 at 14–15 weeks) and below the umbilicus at 16–20 weeks (e.g. ~2–3 fingerbreadths below umbilicus at 17 weeks, ~1 at 19 weeks). Approximate only — varies with examiner finger width, bladder filling and habitus; not for precise dating.</li>
        </ul>
        <p style={{ margin: "0 0 4px 0", fontWeight: 600 }}>Other Adjustments</p>
        <ul style={{ margin: "0 0 6px", paddingLeft: 18, fontSize: '0.75rem' }}>
          <li>Cycle length: Adjust EDD by (cycle length − 28) days.</li>
        </ul>
        <p style={{ margin: 0, fontSize: '0.75rem' }}><strong>Note:</strong> The calculator uses exact date arithmetic (+280 days); calendar shortcuts and month-based EGA estimates are approximate. SFH is a screening tool, not a substitute for accurate dating or ultrasound assessment.</p>
      </FormulaBox>

      <HybridDateField
        id={lmpInputId}
        label="LMP:"
        buttonAriaLabel="Open LMP calendar picker"
        pickerAriaLabel="Choose LMP date"
        value={displayText.lmp}
        pickerValue={values.lmp}
        invalidSegment={segmentErrors.lmp}
        isInvalid={fieldErrors.lmp}
        supportsShowPicker={supportsShowPicker}
        registerSegmentRef={(segment, el) => registerSegmentRef("lmp", segment, el)}
        pickerRef={lmpPickerRef}
        onSegmentKeyDown={(segment, e) => handleSegmentKeyDown("lmp", segment, e)}
        onSegmentChange={(segment, val, e) => handleSegmentChange("lmp", segment, val, e)}
        onSegmentFocus={(segment, e) => handleSegmentFocus("lmp", e)}
        onSegmentBlur={() => handleDateBlur("lmp")}
        onPickerChange={(e) => handleDatePickerChange("lmp", e.target.value)}
        onOpenPicker={() => openDatePicker(lmpPickerRef)}
      />

      <HybridDateField
        id={eddInputId}
        label="EDD:"
        buttonAriaLabel="Open EDD calendar picker"
        pickerAriaLabel="Choose EDD date"
        value={displayText.edd}
        pickerValue={values.edd}
        invalidSegment={segmentErrors.edd}
        isInvalid={fieldErrors.edd}
        supportsShowPicker={supportsShowPicker}
        registerSegmentRef={(segment, el) => registerSegmentRef("edd", segment, el)}
        pickerRef={eddPickerRef}
        onSegmentKeyDown={(segment, e) => handleSegmentKeyDown("edd", segment, e)}
        onSegmentChange={(segment, val, e) => handleSegmentChange("edd", segment, val, e)}
        onSegmentFocus={(segment, e) => handleSegmentFocus("edd", e)}
        onSegmentBlur={() => handleDateBlur("edd")}
        onPickerChange={(e) => handleDatePickerChange("edd", e.target.value)}
        onOpenPicker={() => openDatePicker(eddPickerRef)}
      />

      <div className="calc-box">
        <label className="calc-label" htmlFor={egaWeeksInputId}>EGA:</label>
        <div style={{ display: "flex", gap: "8px" }}>
          <input
            id={egaWeeksInputId}
            type="text"
            inputMode="numeric"
            placeholder="weeks"
            aria-label="Gestational age weeks"
            aria-invalid={fieldErrors.egaWeeks || undefined}
            value={displayText.egaWeeks}
            onKeyDown={(e) => blockDisallowedKey(e, /[0-9.-]/)}
            onFocus={() => { focusedFieldRef.current = "egaWeeks"; }}
            onBlur={() => { if (focusedFieldRef.current === "egaWeeks") focusedFieldRef.current = null; }}
            onChange={(e) => handleEGATextChange("egaWeeks", e.target.value)}
            className={`calc-input${fieldErrors.egaWeeks ? " calc-input-invalid" : ""}`}
            style={{ flex: 1 }}
          />
          <input
            type="text"
            inputMode="numeric"
            placeholder="days"
            maxLength={1}
            aria-label="Gestational age days"
            aria-invalid={fieldErrors.egaDays || undefined}
            value={displayText.egaDays}
            onKeyDown={(e) => {
              if (/^[7-9]$/.test(e.key)) {
                e.preventDefault();
                return;
              }
              blockDisallowedKey(e, /[0-9]/);
            }}
            onFocus={() => { focusedFieldRef.current = "egaDays"; }}
            onBlur={() => { if (focusedFieldRef.current === "egaDays") focusedFieldRef.current = null; }}
            onChange={(e) => handleEGATextChange("egaDays", e.target.value)}
            className={`calc-input${fieldErrors.egaDays ? " calc-input-invalid" : ""}`}
            style={{ flex: 1 }}
          />
        </div>
      </div>

      <ResetButton onClick={handleReset} />

      {hasValidationError ? (
        <div className="calc-result" style={{ marginTop: 16 }} role="status" aria-live="polite">
          <p className="calc-status-abnormal" style={{ margin: 0 }}>{segmentErrorText}</p>
        </div>
      ) : hasValidResult ? (
        <div className="calc-result" style={{ marginTop: 16 }} role="status" aria-live="polite">
          <p>Trimester: {egaWeeksNum < 13 ? "First" : egaWeeksNum < 28 ? "Second" : "Third"}</p>
          {expectedSFH && (
            <p><strong>{expectedSFH.label}:</strong> {expectedSFH.value}</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
