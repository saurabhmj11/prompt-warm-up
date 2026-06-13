/* ------------------------------------------------------------------ */
/*  Shared Types for Meal Planner                                      */
/* ------------------------------------------------------------------ */

export interface Meal {
  name: string;
  description: string;
  prep_time: string;
  calories: number;
  ingredients: string[];
}

export interface GroceryItem {
  name: string;
  quantity: string;
  estimated_price: number;
}

export interface GroceryCategory {
  category: string;
  items: GroceryItem[];
}

export type SubstitutionReason = "budget-friendly" | "easy to find" | "dietary";

export interface Substitution {
  original: string;
  substitute: string;
  reason: SubstitutionReason;
  savings: number;
}

export interface Budget {
  total_estimated_cost: number;
  user_budget: number;
  is_feasible: boolean;
  percentage_used: number;
  savings_or_overage: number;
  verdict: string;
  ai_tip: string;
}

export type StepType = "prep" | "cook" | "shop" | "cleanup";

export interface TodoItem {
  task: string;
  step_type: StepType;
  meal: string;
  duration: string;
}

export interface MealPlan {
  meals: { breakfast: Meal; lunch: Meal; dinner: Meal };
  groceries: GroceryCategory[];
  substitutions: Substitution[];
  budget: Budget;
  todo_list: TodoItem[];
}

export interface UserState {
  day_type: string;
  dietary_preference: string;
  budget: string;
  servings: string;
  cooking_skill: string;
}

/* ------------------------------------------------------------------ */
/*  Validation constants and helpers                                   */
/* ------------------------------------------------------------------ */

/** Allowed values for select inputs — prevents injection via unexpected values */
export const DAY_TYPES = [
  { value: "busy_workday", label: "Busy Workday" },
  { value: "relaxed_weekend", label: "Relaxed Weekend" },
  { value: "active_fitness", label: "Active & Fitness" },
  { value: "study_day", label: "Study Day" },
  { value: "lazy_day", label: "Lazy Day" },
] as const;

export const DIETARY_OPTIONS = [
  { value: "none", label: "No preference" },
  { value: "vegetarian", label: "Vegetarian" },
  { value: "vegan", label: "Vegan" },
  { value: "keto", label: "Keto" },
  { value: "paleo", label: "Paleo" },
  { value: "gluten_free", label: "Gluten-free" },
  { value: "mediterranean", label: "Mediterranean" },
  { value: "high_protein", label: "High Protein" },
] as const;

export const SKILL_LEVELS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
] as const;

export const VALID_DAY_TYPES = new Set(DAY_TYPES.map((d) => d.value));
export const VALID_DIETARY = new Set(DIETARY_OPTIONS.map((d) => d.value));
export const VALID_SKILLS = new Set(SKILL_LEVELS.map((s) => s.value));

export const BUDGET_MIN = 5;
export const BUDGET_MAX = 200;
export const SERVINGS_MIN = 1;
export const SERVINGS_MAX = 6;

/** Validate and sanitize user inputs for the API */
export function validateInputs(input: {
  day_type: string;
  dietary_preference: string;
  budget: number;
  servings: number;
  cooking_skill: string;
}): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!VALID_DAY_TYPES.has(input.day_type as typeof DAY_TYPES[number]["value"])) {
    errors.push("Invalid day_type");
  }
  if (!VALID_DIETARY.has(input.dietary_preference as typeof DIETARY_OPTIONS[number]["value"])) {
    errors.push("Invalid dietary_preference");
  }
  if (!VALID_SKILLS.has(input.cooking_skill as typeof SKILL_LEVELS[number]["value"])) {
    errors.push("Invalid cooking_skill");
  }
  if (
    typeof input.budget !== "number" ||
    isNaN(input.budget) ||
    input.budget < BUDGET_MIN ||
    input.budget > BUDGET_MAX
  ) {
    errors.push(`Budget must be between $${BUDGET_MIN} and $${BUDGET_MAX}`);
  }
  if (
    typeof input.servings !== "number" ||
    isNaN(input.servings) ||
    input.servings < SERVINGS_MIN ||
    input.servings > SERVINGS_MAX
  ) {
    errors.push(`Servings must be between ${SERVINGS_MIN} and ${SERVINGS_MAX}`);
  }

  return { valid: errors.length === 0, errors };
}

/** Sanitize a string by stripping HTML/JS injection characters */
export function sanitizeString(value: string): string {
  return value
    .replace(/[<>&"']/g, (ch) => {
      const map: Record<string, string> = {
        "<": "&lt;",
        ">": "&gt;",
        "&": "&amp;",
        '"': "&quot;",
        "'": "&#x27;",
      };
      return map[ch] || ch;
    })
    .slice(0, 500); // hard length limit
}
