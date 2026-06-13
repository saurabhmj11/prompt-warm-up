import { describe, it, expect } from "bun:test";
import { validateInputs, sanitizeString } from "../src/lib/types";

/* ------------------------------------------------------------------ */
/*  sanitizeString                                                     */
/* ------------------------------------------------------------------ */

describe("sanitizeString", () => {
  it("escapes HTML characters", () => {
    expect(sanitizeString('<script>alert("xss")</script>')).toBe(
      "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;"
    );
  });

  it("escapes ampersands", () => {
    expect(sanitizeString("fish & chips")).toBe("fish &amp; chips");
  });

  it("escapes single quotes", () => {
    expect(sanitizeString("it's")).toBe("it&#x27;s");
  });

  it("truncates strings over 500 chars", () => {
    const long = "a".repeat(600);
    expect(sanitizeString(long).length).toBe(500);
  });

  it("passes through safe strings unchanged", () => {
    expect(sanitizeString("Chicken breast")).toBe("Chicken breast");
  });
});

/* ------------------------------------------------------------------ */
/*  validateInputs                                                     */
/* ------------------------------------------------------------------ */

describe("validateInputs", () => {
  const valid = {
    day_type: "busy_workday",
    dietary_preference: "none",
    budget: 30,
    servings: 2,
    cooking_skill: "beginner",
  };

  it("accepts valid inputs", () => {
    const result = validateInputs(valid);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("rejects invalid day_type", () => {
    const result = validateInputs({ ...valid, day_type: "hack_day" });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Invalid day_type");
  });

  it("rejects invalid dietary_preference", () => {
    const result = validateInputs({ ...valid, dietary_preference: "carnivore" });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Invalid dietary_preference");
  });

  it("rejects budget below minimum", () => {
    const result = validateInputs({ ...valid, budget: 1 });
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("Budget must be between");
  });

  it("rejects budget above maximum", () => {
    const result = validateInputs({ ...valid, budget: 999 });
    expect(result.valid).toBe(false);
  });

  it("rejects NaN budget", () => {
    const result = validateInputs({ ...valid, budget: NaN });
    expect(result.valid).toBe(false);
  });

  it("rejects invalid servings", () => {
    const result = validateInputs({ ...valid, servings: 10 });
    expect(result.valid).toBe(false);
  });

  it("rejects invalid cooking_skill", () => {
    const result = validateInputs({ ...valid, cooking_skill: "gordon_ramsay" });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Invalid cooking_skill");
  });

  it("returns multiple errors at once", () => {
    const result = validateInputs({
      day_type: "bad",
      dietary_preference: "bad",
      budget: -1,
      servings: 0,
      cooking_skill: "bad",
    });
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(3);
  });
});
