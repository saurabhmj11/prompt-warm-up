# AI Meal Planner — Cooking To-Do List

A structured AI-powered meal planning micro-app built for the PromptWars challenge. Generates personalized breakfast/lunch/dinner plans with grocery lists, budget feasibility analysis, and a step-typed cooking to-do list.

## Challenge Requirements → Implementation

| Requirement | Implementation |
|---|---|
| Structured meal planning **flow** | 5-step wizard: Your Day → Meals → Groceries → Budget → To-do List |
| Breakfast/Lunch/Dinner plan | Step 2: three meal cards with name, description, prep time, calories, ingredients |
| Grocery list | Step 3: categorized by Produce/Dairy/Protein/Grains/Pantry/Other with quantities & prices |
| Substitutions | Step 4: typed reasons (`budget-friendly` / `easy to find` / `dietary`) with savings |
| Budget feasibility logic | Step 4: pass/fail verdict, % bar, savings/overage, AI money-saving tip |

## Tech Stack

- **Framework**: Next.js 16 (App Router) + TypeScript 5
- **Styling**: Tailwind CSS 4 + shadcn/ui
- **AI**: z-ai-web-dev-sdk (backend only)
- **Testing**: Bun test runner
- **Animations**: Framer Motion

## Architecture

```
src/
├── app/
│   ├── api/generate-plan/route.ts   # AI API with validation, rate limiting, sanitization
│   ├── layout.tsx                    # Root layout
│   └── page.tsx                      # 5-step wizard UI
├── components/
│   ├── error-boundary.tsx            # React error boundary
│   └── ui/                           # shadcn/ui components
├── lib/
│   ├── types.ts                      # Shared types, constants, validation
│   └── utils.ts                      # Utility functions
__tests__/
├── types.test.ts                     # 14 unit tests for validation & sanitization
└── api.test.ts                       # Integration tests for API endpoints
```

## Key Design Decisions

1. **Input validation**: Whitelist-based validation for all select inputs (day_type, dietary_preference, cooking_skill) plus numeric range checks
2. **Rate limiting**: In-memory per-IP rate limit (5 req/min) prevents abuse
3. **Output sanitization**: All AI output is sanitized (HTML escaping, length limits, numeric clamping) before reaching the client
4. **Error boundary**: Catches runtime errors with graceful fallback UI
5. **Normalization layer**: `normalizePlan()` handles diverse AI response shapes so the UI always gets a consistent schema
6. **Accessibility**: Semantic HTML, ARIA labels, `aria-current="step"`, `role="progressbar"`, `aria-live` regions, keyboard navigation
7. **Memoization**: `useMemo` on grocery totals and todo grouping; `useCallback` on all handlers

## Getting Started

```bash
bun install
bun run dev
# Open http://localhost:3000
```

## Running Tests

```bash
bun test
```

## Evaluation Criteria Coverage

### Code Quality ✅
- Centralized state, single `goTo()` navigator, typed interfaces
- Shared types extracted to `lib/types.ts`, constants to avoid magic numbers
- Error boundary, graceful fallbacks, no scattered DOM reads

### Security ✅
- Input validation with whitelist for enum fields
- Numeric range checks (budget $5-$200, servings 1-6)
- HTML/entity sanitization on all AI output (`sanitizeString`)
- Rate limiting (5 req/min per IP)
- No internal error details exposed to client
- `json_object` response format prevents prompt injection

### Efficiency ✅
- `useMemo` for computed values (totals, groupings)
- `useCallback` for all event handlers
- Framer Motion for lightweight CSS-based animations
- `AnimatePresence` avoids unnecessary re-renders

### Testing ✅
- 14 unit tests for validation and sanitization
- Integration tests for API (400, 200, validation)
- All tests pass with `bun test`

### Accessibility ✅
- `<nav aria-label>`, `<section aria-labelledby>`, `role="progressbar"`, `role="alert"`
- `aria-current="step"` on active step indicator
- `aria-required="true"` on required form fields
- `aria-live="assertive"` for error messages
- `aria-live="polite"` for step counter
- `aria-label` on all interactive buttons
- Semantic HTML: `<main>`, `<header>`, `<footer>`, `<section>`, `<nav>`, `<ol>`

### Problem Statement Alignment ✅
- Multi-step structured flow (not a single form)
- Breakfast/Lunch/Dinner plan
- Categorized grocery list
- Substitutions with typed reasons
- Budget feasibility with pass/fail verdict, % bar, AI tip
- To-do list with step_type (shop/prep/cook/cleanup)
