import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import {
  validateInputs,
  sanitizeString,
  type MealPlan,
  type SubstitutionReason,
  type StepType,
} from "@/lib/types";

/* ------------------------------------------------------------------ */
/*  Rate limiting (in-memory, per-IP)                                  */
/* ------------------------------------------------------------------ */

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW_MS = 60_000; // 1 minute
const RATE_LIMIT_MAX = 5; // 5 requests per minute

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }

  if (entry.count >= RATE_LIMIT_MAX) {
    return false;
  }

  entry.count++;
  return true;
}

// Prune old entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of rateLimitMap) {
    if (now > entry.resetAt) rateLimitMap.delete(ip);
  }
}, 300_000);

/* ------------------------------------------------------------------ */
/*  Normalize AI response to match the expected frontend schema        */
/* ------------------------------------------------------------------ */

function normalizeMeal(
  meal: Record<string, unknown> | undefined
): MealPlan["meals"]["breakfast"] {
  if (!meal)
    return {
      name: "",
      description: "",
      prep_time: "",
      calories: 0,
      ingredients: [],
    };
  return {
    name: sanitizeString(String(meal.name || meal.title || "")),
    description: sanitizeString(String(meal.description || "")),
    prep_time: sanitizeString(String(meal.prep_time || meal.preparation_time || meal.time || "")),
    calories: Math.max(0, Number(meal.calories || 0) || 0),
    ingredients: Array.isArray(meal.ingredients)
      ? meal.ingredients.map((i: unknown) => sanitizeString(String(i))).slice(0, 30)
      : [],
  };
}

function normalizeGroceryItems(
  items: Array<Record<string, unknown>> | undefined
): MealPlan["groceries"][0]["items"] {
  if (!Array.isArray(items)) return [];
  return items.slice(0, 50).map((item) => ({
    name: sanitizeString(String(item.name || item.item || item.ingredient || "")),
    quantity: sanitizeString(String(item.quantity || item.amount || "")),
    estimated_price: Math.max(0, Number(item.estimated_price || item.price || item.cost || 0) || 0),
  }));
}

function guessStepType(task: string): StepType {
  const lower = task.toLowerCase();
  if (lower.includes("shop") || lower.includes("buy") || lower.includes("grocer"))
    return "shop";
  if (
    lower.includes("cook") ||
    lower.includes("boil") ||
    lower.includes("bake") ||
    lower.includes("fry") ||
    lower.includes("roast")
  )
    return "cook";
  if (lower.includes("clean") || lower.includes("wash") || lower.includes("wipe"))
    return "cleanup";
  return "prep";
}

function normalizePlan(
  raw: Record<string, unknown>,
  userBudget: number
): MealPlan {
  const mealsSource = (raw.meals || raw.meal_plan || {}) as Record<string, unknown>;
  const meals = {
    breakfast: normalizeMeal(mealsSource.breakfast as Record<string, unknown> | undefined),
    lunch: normalizeMeal(mealsSource.lunch as Record<string, unknown> | undefined),
    dinner: normalizeMeal(mealsSource.dinner as Record<string, unknown> | undefined),
  };

  const groceriesSource = raw.groceries || raw.grocery_list || {};
  let groceries: MealPlan["groceries"];

  if (Array.isArray(groceriesSource)) {
    groceries = groceriesSource.slice(0, 10).map((cat: Record<string, unknown>) => ({
      category: sanitizeString(String(cat.category || "Other")),
      items: normalizeGroceryItems(cat.items as Array<Record<string, unknown>> | undefined),
    }));
  } else if (typeof groceriesSource === "object" && groceriesSource !== null) {
    groceries = Object.entries(groceriesSource)
      .slice(0, 10)
      .map(([category, items]) => ({
        category: sanitizeString(category),
        items: normalizeGroceryItems(items as Array<Record<string, unknown>> | undefined),
      }));
  } else {
    groceries = [];
  }

  const subsSource = (raw.substitutions || []) as Array<Record<string, unknown>>;
  const reasonMap: Record<string, SubstitutionReason> = {
    "budget-friendly": "budget-friendly",
    "budget friendly": "budget-friendly",
    "easy to find": "easy to find",
    "easy-to-find": "easy to find",
    dietary: "dietary",
  };
  const substitutions = subsSource.slice(0, 10).map((s) => ({
    original: sanitizeString(String(s.original || s.original_item || "")),
    substitute: sanitizeString(String(s.substitute || s.substitution || s.replacement || "")),
    reason: reasonMap[String(s.reason || "").toLowerCase()] || "budget-friendly",
    savings: Math.max(0, Number(s.savings || s.saving || 0) || 0),
  }));

  const budgetSource = (raw.budget || raw.budget_analysis || {}) as Record<string, unknown>;
  const totalCost = Math.max(0, Number(budgetSource.total_estimated_cost || budgetSource.total_cost || 0) || 0);
  const isFeasible = totalCost <= userBudget;
  const budget: MealPlan["budget"] = {
    total_estimated_cost: totalCost,
    user_budget: userBudget,
    is_feasible:
      budgetSource.is_feasible !== undefined
        ? Boolean(budgetSource.is_feasible)
        : isFeasible,
    percentage_used: Number(
      budgetSource.percentage_used ||
        (userBudget > 0 ? Math.round((totalCost / userBudget) * 1000) / 10 : 0)
    ),
    savings_or_overage: Number(
      budgetSource.savings_or_overage ||
        budgetSource.savings ||
        budgetSource.overage ||
        (isFeasible ? userBudget - totalCost : totalCost - userBudget)
    ),
    verdict: sanitizeString(
      String(budgetSource.verdict || (isFeasible ? "Within budget!" : "Over budget"))
    ),
    ai_tip: sanitizeString(
      String(
        budgetSource.ai_tip ||
          budgetSource.tip ||
          "Compare prices at different stores to save money."
      )
    ),
  };

  const todoSource = (raw.todo_list || raw.to_do_list || raw.todos || []) as Array<Record<string, unknown>>;
  const stepTypeMap: Record<string, StepType> = {
    prep: "prep",
    cook: "cook",
    shop: "shop",
    cleanup: "cleanup",
    "clean up": "cleanup",
    shopping: "shop",
    preparation: "prep",
    cooking: "cook",
  };
  const todo_list = todoSource.slice(0, 30).map((t) => {
    const rawType = String(t.step_type || t.type || t.category || "").toLowerCase();
    return {
      task: sanitizeString(String(t.task || t.description || "")),
      step_type: stepTypeMap[rawType] || guessStepType(String(t.task || "")),
      meal: sanitizeString(String(t.meal || "")),
      duration: sanitizeString(String(t.duration || t.time || "")),
    };
  });

  return { meals, groceries, substitutions, budget, todo_list };
}

/* ------------------------------------------------------------------ */
/*  API Handler                                                        */
/* ------------------------------------------------------------------ */

const JSON_SCHEMA_PROMPT = `{
  "meals": {
    "breakfast": { "name": string, "description": string, "prep_time": string, "calories": number, "ingredients": [string] },
    "lunch":     { "name": string, "description": string, "prep_time": string, "calories": number, "ingredients": [string] },
    "dinner":    { "name": string, "description": string, "prep_time": string, "calories": number, "ingredients": [string] }
  },
  "groceries": [
    { "category": "Produce|Dairy|Protein|Grains|Pantry|Other", "items": [ { "name": string, "quantity": string, "estimated_price": number } ] }
  ],
  "substitutions": [
    { "original": string, "substitute": string, "reason": "budget-friendly"|"easy to find"|"dietary", "savings": number }
  ],
  "budget": {
    "total_estimated_cost": number,
    "user_budget": number,
    "is_feasible": boolean,
    "percentage_used": number,
    "savings_or_overage": number,
    "verdict": string,
    "ai_tip": string
  },
  "todo_list": [
    { "task": string, "step_type": "prep"|"cook"|"shop"|"cleanup", "meal": string, "duration": string }
  ]
}`;

export async function POST(req: NextRequest) {
  try {
    // --- Rate limiting ---
    const ip = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown";
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: "Too many requests. Please wait a moment." },
        { status: 429 }
      );
    }

    // --- Parse and validate input ---
    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON in request body" },
        { status: 400 }
      );
    }

    const { day_type, dietary_preference, budget, servings, cooking_skill } = body as {
      day_type: string;
      dietary_preference: string;
      budget: number;
      servings: number;
      cooking_skill: string;
    };

    const validation = validateInputs({
      day_type: String(day_type || ""),
      dietary_preference: String(dietary_preference || "none"),
      budget: Number(budget),
      servings: Number(servings),
      cooking_skill: String(cooking_skill || "beginner"),
    });

    if (!validation.valid) {
      return NextResponse.json(
        { error: `Validation failed: ${validation.errors.join(", ")}` },
        { status: 400 }
      );
    }

    // --- Call AI ---
    const zai = await ZAI.create();

    const systemPrompt = `You are an expert meal planner and home cooking assistant. You create practical, budget-conscious meal plans that are delicious and achievable. Always respond with valid JSON. Be realistic with prices (use USD). Make meals appropriate for the person's day type and cooking skill level. Substitutions must be practical and clearly typed. The budget analysis must be honest and actionable.`;

    const userPrompt = `Create a complete meal plan for the following:
- Day type: ${day_type}
- Dietary preference: ${dietary_preference || "none"}
- Budget: $${budget}
- Servings: ${servings}
- Cooking skill: ${cooking_skill || "beginner"}

Respond ONLY with a valid JSON object matching this exact schema (no markdown, no code fences, no extra text):

${JSON_SCHEMA_PROMPT}`;

    const response = await zai.chat.completions.create({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      return NextResponse.json(
        { error: "AI returned empty response" },
        { status: 502 }
      );
    }

    // Strip markdown code fences if the AI wrapped the JSON
    let cleaned = content.trim();
    if (cleaned.startsWith("```")) {
      cleaned = cleaned
        .replace(/^```(?:json)?\s*\n?/, "")
        .replace(/\n?```\s*$/, "");
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      return NextResponse.json(
        { error: "Failed to parse AI response" },
        { status: 502 }
      );
    }

    const normalized = normalizePlan(parsed, Number(budget));
    return NextResponse.json({ plan: normalized });
  } catch (error: unknown) {
    // Never expose internal error details to the client
    console.error("Generate plan error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred. Please try again." },
      { status: 500 }
    );
  }
}
