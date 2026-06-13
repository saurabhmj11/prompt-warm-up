import { describe, it, expect, beforeAll } from "bun:test";

const BASE = "http://localhost:3000";

describe("POST /api/generate-plan", () => {
  it("rejects missing required fields with 400", async () => {
    const res = await fetch(`${BASE}/api/generate-plan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ day_type: "busy_workday" }),
    });
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBeDefined();
  });

  it("rejects invalid day_type with 400", async () => {
    const res = await fetch(`${BASE}/api/generate-plan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        day_type: "hack_day",
        dietary_preference: "none",
        budget: 30,
        servings: 2,
        cooking_skill: "beginner",
      }),
    });
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toContain("Validation failed");
  });

  it("rejects invalid budget with 400", async () => {
    const res = await fetch(`${BASE}/api/generate-plan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        day_type: "busy_workday",
        dietary_preference: "none",
        budget: -5,
        servings: 2,
        cooking_skill: "beginner",
      }),
    });
    expect(res.status).toBe(400);
  });

  it("returns a valid meal plan for correct inputs", async () => {
    const res = await fetch(`${BASE}/api/generate-plan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        day_type: "busy_workday",
        dietary_preference: "none",
        budget: 30,
        servings: 2,
        cooking_skill: "beginner",
      }),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.plan).toBeDefined();
    expect(body.plan.meals).toBeDefined();
    expect(body.plan.meals.breakfast.name).toBeDefined();
    expect(body.plan.meals.lunch.name).toBeDefined();
    expect(body.plan.meals.dinner.name).toBeDefined();
    expect(Array.isArray(body.plan.groceries)).toBe(true);
    expect(Array.isArray(body.plan.substitutions)).toBe(true);
    expect(body.plan.budget).toBeDefined();
    expect(body.plan.budget.is_feasible).toBeDefined();
    expect(Array.isArray(body.plan.todo_list)).toBe(true);
  }, 60000);
});

describe("GET /", () => {
  it("renders the homepage", async () => {
    const res = await fetch(BASE);
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("Meal Planner");
  });
});
