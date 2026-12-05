import { describe, expect, it } from "vitest";
import { evaluatePoint, overallResult, parseTolerance, parseSpecValue, specForSize } from "../../lib/measurements";
import { computeScorecard } from "../../lib/scorecard";
import { extractMentions, splitMentions } from "../../lib/mentions";
import { buildIcs, escapeIcsText, icsDate } from "../../lib/ical";

describe("sample measurement evaluation", () => {
  it("passes on the tolerance boundary and inside it", () => {
    expect(evaluatePoint(88, 0.5, 88.5)).toBe("PASS");
    expect(evaluatePoint(88, 0.5, 87.5)).toBe("PASS");
    expect(evaluatePoint(88, 0.5, 88)).toBe("PASS");
  });
  it("fails outside tolerance", () => {
    expect(evaluatePoint(88, 0.5, 88.6)).toBe("FAIL");
    expect(evaluatePoint(88, 0.5, 87.4)).toBe("FAIL");
  });
  it("parses tolerance strings from the tech pack", () => {
    expect(parseTolerance("±0.5")).toBeCloseTo(0.5);
    expect(parseTolerance("+/-1.0")).toBeCloseTo(1);
    expect(parseTolerance("0.3")).toBeCloseTo(0.3);
    expect(parseTolerance("")).toBe(0);
    expect(parseTolerance("abc")).toBe(0);
  });
  it("parses spec values and picks the size column", () => {
    expect(parseSpecValue("88")).toBe(88);
    expect(parseSpecValue("")).toBeNull();
    const m = { sizeS: "86", sizeM: "88", sizeL: "90" };
    expect(specForSize(m, "M")).toBe(88);
    expect(specForSize(m, "S")).toBe(86);
    expect(specForSize(m, "L")).toBe(90);
    expect(specForSize(m, "32")).toBe(88); // unknown sizes fall back to M
  });
  it("rolls points up to an overall result", () => {
    expect(overallResult(["PASS", "PASS"])).toBe("PASS");
    expect(overallResult(["PASS", "FAIL"])).toBe("FAIL");
    expect(overallResult([])).toBeNull();
  });
});

describe("supplier scorecard", () => {
  it("weights available components 30/30/25/15", () => {
    const card = computeScorecard({
      samplesTotal: 10, samplesOnTime: 8, // 80%
      qualityPass: 9, qualityFail: 1, // 90%
      posDelivered: 4, posOnTime: 3, // 75%
      rating: 4, // 80%
    });
    // (80·30 + 90·30 + 75·25 + 80·15) / 100 = 81.75 → 81.8 (1-decimal rounding)
    expect(card.composite).toBe(81.8);
  });
  it("re-normalizes when a component has no data", () => {
    const card = computeScorecard({
      samplesTotal: 0, samplesOnTime: 0,
      qualityPass: 5, qualityFail: 5, // 50%
      posDelivered: 0, posOnTime: 0,
      rating: 5, // 100%
    });
    expect(card.components.find((c) => c.key === "samples")?.pct).toBeNull();
    expect(card.components.find((c) => c.key === "po")?.pct).toBeNull();
    // only quality (30) + rating (15) available: (50·30 + 100·15) / 45 = 66.66… → 66.7
    expect(card.composite).toBe(66.7);
  });
  it("clamps rating into 0–5", () => {
    const card = computeScorecard({
      samplesTotal: 0, samplesOnTime: 0, qualityPass: 0, qualityFail: 0,
      posDelivered: 0, posOnTime: 0, rating: 7,
    });
    expect(card.components.find((c) => c.key === "rating")?.pct).toBe(100);
    expect(card.composite).toBe(100);
  });
});

describe("@mentions parser", () => {
  const users = [
    { id: 1, name: "Ava Prameswari" },
    { id: 2, name: "Marco Chen" },
    { id: 3, name: "Lena Vogt" },
    { id: 4, name: "Lena Fischer" },
  ];
  it("matches full names case-insensitively", () => {
    expect(extractMentions("Please review, @marco chen — thanks", users)).toEqual([2]);
    expect(extractMentions("@Ava Prameswari approved this", users)).toEqual([1]);
  });
  it("matches a unique first name but not an ambiguous one", () => {
    expect(extractMentions("@Marco can you check?", users)).toEqual([2]);
    expect(extractMentions("@Lena can you check?", users)).toEqual([]); // two Lenas
    expect(extractMentions("@Lena Vogt can you check?", users)).toEqual([3]);
  });
  it("dedupes and ignores non-mentions", () => {
    expect(extractMentions("@Marco @Marco Chen ping", users)).toEqual([2]);
    expect(extractMentions("no mentions here, email a@b.com", users)).toEqual([]);
    expect(extractMentions("", users)).toEqual([]);
  });
  it("splits text into mention segments for rendering", () => {
    const segs = splitMentions("Hi @Marco Chen, ok?", users);
    expect(segs.some((s) => s.mention && s.text === "@Marco Chen")).toBe(true);
    expect(segs.map((s) => s.text).join("")).toBe("Hi @Marco Chen, ok?");
  });
});

describe("iCalendar builder", () => {
  const now = new Date("2026-12-06T10:00:00Z");
  it("builds a VCALENDAR with all-day VEVENTs and stable UIDs", () => {
    const ics = buildIcs(
      [{ uid: "milestone-7@stylecore-plm", summary: "PP sample approval — AN-2601", date: new Date("2026-12-30T00:00:00Z") }],
      { now, calendarName: "Demo — Critical Path" }
    );
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("UID:milestone-7@stylecore-plm");
    expect(ics).toContain("DTSTART;VALUE=DATE:20261230");
    expect(ics).toContain("DTSTAMP:20261206T100000Z");
    expect(ics).toContain("SUMMARY:PP sample approval — AN-2601");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });
  it("escapes commas, semicolons, backslashes and newlines", () => {
    expect(escapeIcsText("a,b;c\\d\ne")).toBe("a\\,b\\;c\\\\d\\ne");
    const ics = buildIcs([{ uid: "x@y", summary: "Cut, sew; finish", date: new Date("2027-01-05T00:00:00Z") }], { now });
    expect(ics).toContain("SUMMARY:Cut\\, sew\\; finish");
  });
  it("formats UTC dates", () => {
    expect(icsDate(new Date("2027-02-03T23:30:00Z"))).toBe("20270203");
  });
});
