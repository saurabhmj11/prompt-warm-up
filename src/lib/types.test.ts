/**
 * Unit tests for validateInputs and sanitizeString.
 * Uses Bun's built-in test runner: `bun test`
 */

import { describe, it, expect } from "bun:test";
import {
  validateInputs,
  sanitizeString,
  BUDGET_MIN,
  BUDGET_MAX,
  SERVINGS_MIN,
  SERVINGS_MAX,
} from "./types";

// ---------------------------------------------------------------------------
// validateInputs
// ---------------------------------------------------------------------------

describe("validateInputs", () => {
  const validInput = {
    day_type: "busy_workday",
    dietary_preference: "none",
    budget: 25,
    servings: 2,
    cooking_skill: "beginner",
  };

  it("passes for fully valid input", () => {
    const result = validateInputs(validInput);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("rejects an invalid day_type", () => {
    const result = validateInputs({ ...validInput, day_type: "invalid_day" });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Invalid day_type");
  });

  it("rejects an invalid dietary_preference", () => {
    const result = validateInputs({
      ...validInput,
      dietary_preference: "carnivore",
    });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Invalid dietary_preference");
  });

  it("rejects an invalid cooking_skill", () => {
    const result = validateInputs({ ...validInput, cooking_skill: "expert" });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Invalid cooking_skill");
  });

  it(`rejects budget below ${BUDGET_MIN}`, () => {
    const result = validateInputs({ ...validInput, budget: BUDGET_MIN - 1 });
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("Budget"))).toBe(true);
  });

  it(`rejects budget above ${BUDGET_MAX}`, () => {
    const result = validateInputs({ ...validInput, budget: BUDGET_MAX + 1 });
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("Budget"))).toBe(true);
  });

  it(`rejects servings below ${SERVINGS_MIN}`, () => {
    const result = validateInputs({ ...validInput, servings: 0 });
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("Servings"))).toBe(true);
  });

  it(`rejects servings above ${SERVINGS_MAX}`, () => {
    const result = validateInputs({ ...validInput, servings: SERVINGS_MAX + 1 });
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("Servings"))).toBe(true);
  });

  it("rejects NaN budget", () => {
    const result = validateInputs({ ...validInput, budget: NaN });
    expect(result.valid).toBe(false);
  });

  it("accumulates multiple errors", () => {
    const result = validateInputs({
      day_type: "bad",
      dietary_preference: "bad",
      budget: -1,
      servings: 100,
      cooking_skill: "bad",
    });
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(4);
  });

  it("accepts all valid day_types", () => {
    const validDays = [
      "busy_workday",
      "relaxed_weekend",
      "active_fitness",
      "study_day",
      "lazy_day",
    ];
    for (const day_type of validDays) {
      const result = validateInputs({ ...validInput, day_type });
      expect(result.valid).toBe(true);
    }
  });

  it("accepts all valid dietary preferences", () => {
    const diets = [
      "none",
      "vegetarian",
      "vegan",
      "keto",
      "paleo",
      "gluten_free",
      "mediterranean",
      "high_protein",
    ];
    for (const dietary_preference of diets) {
      const result = validateInputs({ ...validInput, dietary_preference });
      expect(result.valid).toBe(true);
    }
  });

  it("accepts budget at min boundary", () => {
    const result = validateInputs({ ...validInput, budget: BUDGET_MIN });
    expect(result.valid).toBe(true);
  });

  it("accepts budget at max boundary", () => {
    const result = validateInputs({ ...validInput, budget: BUDGET_MAX });
    expect(result.valid).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// sanitizeString
// ---------------------------------------------------------------------------

describe("sanitizeString", () => {
  it("encodes < and >", () => {
    expect(sanitizeString("<script>")).toContain("&lt;");
    expect(sanitizeString("<script>")).toContain("&gt;");
  });

  it("encodes & character", () => {
    expect(sanitizeString("bread & butter")).toContain("&amp;");
  });

  it("encodes double quotes", () => {
    expect(sanitizeString('"hello"')).toContain("&quot;");
  });

  it("encodes single quotes", () => {
    expect(sanitizeString("it's fine")).toContain("&#x27;");
  });

  it("leaves safe characters unchanged", () => {
    const input = "Grilled Chicken Salad with lemon dressing";
    expect(sanitizeString(input)).toBe(input);
  });

  it("enforces the 500-character limit", () => {
    const long = "a".repeat(600);
    expect(sanitizeString(long)).toHaveLength(500);
  });

  it("handles empty string", () => {
    expect(sanitizeString("")).toBe("");
  });

  it("prevents XSS injection pattern", () => {
    const xss = '<img src=x onerror="alert(1)">';
    const result = sanitizeString(xss);
    expect(result).not.toContain("<img");
    expect(result).not.toContain("onerror");
  });
});
