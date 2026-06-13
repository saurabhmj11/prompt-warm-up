"use client";

import { useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sun, UtensilsCrossed, ShoppingCart, Wallet, ClipboardList,
  ChevronRight, ChevronLeft, Sparkles, Leaf, Beef, Milk,
  Wheat, Package, MoreHorizontal, Clock, Flame, ArrowRight,
  CheckCircle2, XCircle, AlertTriangle, Store, ChefHat,
  BrushCleaning, RefreshCw, Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { ErrorBoundary } from "@/components/error-boundary";
import {
  type MealPlan, type UserState, type StepType, type SubstitutionReason,
  DAY_TYPES, DIETARY_OPTIONS, SKILL_LEVELS,
  BUDGET_MIN, BUDGET_MAX, SERVINGS_MIN, SERVINGS_MAX,
} from "@/lib/types";

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const STEPS = [
  { id: 1, label: "Your Day", icon: Sun },
  { id: 2, label: "Meals", icon: UtensilsCrossed },
  { id: 3, label: "Groceries", icon: ShoppingCart },
  { id: 4, label: "Budget", icon: Wallet },
  { id: 5, label: "To-do List", icon: ClipboardList },
] as const;

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  Produce: Leaf, Dairy: Milk, Protein: Beef,
  Grains: Wheat, Pantry: Package, Other: MoreHorizontal,
};

const STEP_TYPE_CONFIG: Record<StepType, { icon: React.ElementType; color: string; bg: string; label: string }> = {
  shop: { icon: Store, color: "text-emerald-600", bg: "bg-emerald-50", label: "Shopping" },
  prep: { icon: ChefHat, color: "text-amber-600", bg: "bg-amber-50", label: "Prep Work" },
  cook: { icon: Flame, color: "text-orange-600", bg: "bg-orange-50", label: "Cooking" },
  cleanup: { icon: BrushCleaning, color: "text-sky-600", bg: "bg-sky-50", label: "Cleanup" },
};

const STEP_ORDER: StepType[] = ["shop", "prep", "cook", "cleanup"];

const REASON_COLORS: Record<SubstitutionReason, string> = {
  "budget-friendly": "bg-emerald-100 text-emerald-700",
  "easy to find": "bg-sky-100 text-sky-700",
  dietary: "bg-violet-100 text-violet-700",
};

const INITIAL_STATE: UserState = {
  day_type: "", dietary_preference: "none",
  budget: "", servings: "", cooking_skill: "beginner",
};

/* ------------------------------------------------------------------ */
/*  Step Indicator                                                     */
/* ------------------------------------------------------------------ */

function StepIndicator({ currentStep, onStepClick, completedSteps }: {
  currentStep: number; onStepClick: (n: number) => void; completedSteps: Set<number>;
}) {
  return (
    <nav aria-label="Meal planner progress" className="w-full" role="navigation">
      <div className="relative mb-2">
        <Progress
          value={(currentStep / STEPS.length) * 100}
          className="h-2"
          aria-label={`Step ${currentStep} of ${STEPS.length}`}
        />
      </div>
      <div className="flex justify-between">
        {STEPS.map((step) => {
          const Icon = step.icon;
          const isActive = currentStep === step.id;
          const isCompleted = completedSteps.has(step.id);
          const isClickable = isCompleted || step.id <= currentStep;
          return (
            <button
              key={step.id}
              onClick={() => isClickable && onStepClick(step.id)}
              disabled={!isClickable}
              aria-current={isActive ? "step" : undefined}
              aria-label={`Step ${step.id}: ${step.label}${isCompleted ? " (completed)" : ""}${isActive ? " (current)" : ""}`}
              className={`flex flex-col items-center gap-1 transition-all ${
                isClickable ? "cursor-pointer" : "cursor-not-allowed opacity-40"
              }`}
            >
              <div className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all ${
                isActive ? "border-primary bg-primary text-primary-foreground scale-110 shadow-lg"
                  : isCompleted ? "border-emerald-500 bg-emerald-500 text-white"
                  : "border-muted-foreground/30 bg-muted text-muted-foreground"
              }`}>
                {isCompleted && !isActive ? <CheckCircle2 className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
              </div>
              <span className={`text-xs font-medium ${
                isActive ? "text-primary" : isCompleted ? "text-emerald-600" : "text-muted-foreground"
              }`}>{step.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/*  Step 1: Your Day                                                   */
/* ------------------------------------------------------------------ */

function StepYourDay({ state, setState }: { state: UserState; setState: (s: UserState) => void }) {
  return (
    <section aria-labelledby="step1-heading" className="space-y-6">
      <div className="text-center space-y-2">
        <h2 id="step1-heading" className="text-2xl font-bold tracking-tight">Tell us about your day</h2>
        <p className="text-muted-foreground">We&apos;ll craft a meal plan that fits your schedule, preferences, and budget.</p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="day_type" className="text-sm font-semibold">What kind of day is it?</Label>
          <Select value={state.day_type} onValueChange={(v) => setState({ ...state, day_type: v })}>
            <SelectTrigger id="day_type" aria-required="true"><SelectValue placeholder="Select day type" /></SelectTrigger>
            <SelectContent>{DAY_TYPES.map((d) => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="diet" className="text-sm font-semibold">Dietary preference</Label>
          <Select value={state.dietary_preference} onValueChange={(v) => setState({ ...state, dietary_preference: v })}>
            <SelectTrigger id="diet"><SelectValue placeholder="Select preference" /></SelectTrigger>
            <SelectContent>{DIETARY_OPTIONS.map((d) => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="budget" className="text-sm font-semibold">Daily food budget ($)</Label>
          <Input id="budget" type="number" min={BUDGET_MIN} max={BUDGET_MAX} step="1"
            placeholder="e.g. 25" value={state.budget}
            onChange={(e) => setState({ ...state, budget: e.target.value })}
            aria-required="true" aria-describedby="budget-hint" />
          <p id="budget-hint" className="text-xs text-muted-foreground">Typical range: ${BUDGET_MIN}-${BUDGET_MAX} per day</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="servings" className="text-sm font-semibold">Servings per meal</Label>
          <Select value={state.servings} onValueChange={(v) => setState({ ...state, servings: v })}>
            <SelectTrigger id="servings" aria-required="true"><SelectValue placeholder="How many?" /></SelectTrigger>
            <SelectContent>
              {Array.from({ length: SERVINGS_MAX }, (_, i) => i + 1).map((n) => (
                <SelectItem key={n} value={String(n)}>{n} {n === 1 ? "person" : "people"}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="skill" className="text-sm font-semibold">Cooking skill level</Label>
          <Select value={state.cooking_skill} onValueChange={(v) => setState({ ...state, cooking_skill: v })}>
            <SelectTrigger id="skill"><SelectValue placeholder="Your skill level" /></SelectTrigger>
            <SelectContent>{SKILL_LEVELS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Step 2: Meals                                                      */
/* ------------------------------------------------------------------ */

const MealCard = ({ meal, label, emoji }: { meal: MealPlan["meals"]["breakfast"]; label: string; emoji: string }) => (
  <Card>
    <CardHeader className="pb-3">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <CardTitle className="text-lg">{emoji} {label}</CardTitle>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="gap-1"><Clock className="h-3 w-3" />{meal.prep_time}</Badge>
          <Badge variant="outline" className="gap-1"><Flame className="h-3 w-3" />{meal.calories} cal</Badge>
        </div>
      </div>
    </CardHeader>
    <CardContent className="space-y-3">
      <h3 className="text-xl font-semibold">{meal.name}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed">{meal.description}</p>
      <Separator />
      <div>
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Ingredients</p>
        <div className="flex flex-wrap gap-1.5">
          {meal.ingredients.map((ing, i) => <Badge key={i} variant="secondary" className="font-normal">{ing}</Badge>)}
        </div>
      </div>
    </CardContent>
  </Card>
);

function StepMeals({ plan }: { plan: MealPlan }) {
  const { breakfast, lunch, dinner } = plan.meals;
  return (
    <section aria-labelledby="step2-heading" className="space-y-6">
      <div className="text-center space-y-2">
        <h2 id="step2-heading" className="text-2xl font-bold tracking-tight">Your Meal Plan</h2>
        <p className="text-muted-foreground">Three balanced meals tailored to your day</p>
      </div>
      <div className="grid gap-4">
        <MealCard meal={breakfast} label="Breakfast" emoji="🌅" />
        <MealCard meal={lunch} label="Lunch" emoji="☀️" />
        <MealCard meal={dinner} label="Dinner" emoji="🌙" />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Step 3: Groceries                                                  */
/* ------------------------------------------------------------------ */

function StepGroceries({ plan }: { plan: MealPlan }) {
  const totalItems = useMemo(() => plan.groceries.reduce((s, c) => s + c.items.length, 0), [plan.groceries]);
  const totalCost = useMemo(() => plan.groceries.reduce((s, c) => s + c.items.reduce((a, i) => a + i.estimated_price, 0), 0), [plan.groceries]);

  return (
    <section aria-labelledby="step3-heading" className="space-y-6">
      <div className="text-center space-y-2">
        <h2 id="step3-heading" className="text-2xl font-bold tracking-tight">Grocery List</h2>
        <p className="text-muted-foreground">{totalItems} items across {plan.groceries.length} categories — estimated ${totalCost.toFixed(2)}</p>
      </div>
      <div className="grid gap-4">
        {plan.groceries.map((cat, ci) => {
          const Icon = CATEGORY_ICONS[cat.category] || MoreHorizontal;
          const catTotal = cat.items.reduce((s, i) => s + i.estimated_price, 0).toFixed(2);
          return (
            <Card key={ci}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />{cat.category}
                  </CardTitle>
                  <Badge variant="outline">${catTotal}</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2" role="list">
                  {cat.items.map((item, ii) => (
                    <li key={ii} className="flex items-center justify-between py-1.5 px-2 rounded-md hover:bg-muted/50 transition-colors">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{item.name}</span>
                        <span className="text-xs text-muted-foreground">{item.quantity}</span>
                      </div>
                      <span className="text-sm font-semibold tabular-nums">${item.estimated_price.toFixed(2)}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Step 4: Budget                                                     */
/* ------------------------------------------------------------------ */

function StepBudget({ plan }: { plan: MealPlan }) {
  const { budget } = plan;
  const pct = Math.min(budget.percentage_used, 150);
  const barColor = pct <= 75 ? "bg-emerald-500" : pct <= 100 ? "bg-amber-500" : "bg-red-500";
  const VerdictIcon = budget.is_feasible ? CheckCircle2 : XCircle;

  return (
    <section aria-labelledby="step4-heading" className="space-y-6">
      <div className="text-center space-y-2">
        <h2 id="step4-heading" className="text-2xl font-bold tracking-tight">Budget Check</h2>
        <p className="text-muted-foreground">Can you afford this meal plan? Let&apos;s find out.</p>
      </div>

      <Card className={`border-2 ${budget.is_feasible ? "border-emerald-200 bg-emerald-50/50" : "border-red-200 bg-red-50/50"}`}>
        <CardContent className="pt-6">
          <div className="flex flex-col items-center gap-3 text-center">
            <VerdictIcon className={`h-12 w-12 ${budget.is_feasible ? "text-emerald-600" : "text-red-600"}`} aria-hidden="true" />
            <div>
              <p className={`text-2xl font-bold ${budget.is_feasible ? "text-emerald-600" : "text-red-600"}`}>
                {budget.is_feasible ? "Within Budget" : "Over Budget"}
              </p>
              <p className="text-sm text-muted-foreground mt-1">{budget.verdict}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-4" role="list" aria-label="Budget statistics">
        {[
          { label: "Total Cost", value: `$${budget.total_estimated_cost.toFixed(2)}` },
          { label: "Your Budget", value: `$${budget.user_budget.toFixed(2)}` },
          { label: budget.is_feasible ? "You Save" : "You Over", value: `$${Math.abs(budget.savings_or_overage).toFixed(2)}`, color: budget.is_feasible ? "text-emerald-600" : "text-red-600" },
          { label: "Budget Used", value: `${budget.percentage_used.toFixed(0)}%`, color: pct <= 100 ? "text-emerald-600" : "text-red-600" },
        ].map((stat, i) => (
          <Card key={i} role="listitem">
            <CardContent className="pt-4 pb-4 text-center">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{stat.label}</p>
              <p className={`text-2xl font-bold mt-1 ${stat.color || ""}`}>{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="pt-5 space-y-3">
          <div className="flex justify-between text-sm">
            <span className="font-medium">Budget Utilization</span>
            <span className="font-semibold" aria-label={`${budget.percentage_used.toFixed(0)} percent used`}>{budget.percentage_used.toFixed(0)}%</span>
          </div>
          <div className="h-4 w-full rounded-full bg-muted overflow-hidden" role="progressbar" aria-valuenow={Math.min(pct, 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Budget utilization">
            <div className={`h-full rounded-full transition-all duration-700 ${barColor}`} style={{ width: `${Math.min(pct, 100)}%` }} />
          </div>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>$0</span><span>${budget.user_budget.toFixed(0)}</span>
          </div>
        </CardContent>
      </Card>

      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="pt-5">
          <div className="flex gap-3">
            <Sparkles className="h-5 w-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold mb-1">AI Money-Saving Tip</p>
              <p className="text-sm text-muted-foreground leading-relaxed">{budget.ai_tip}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {plan.substitutions.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <RefreshCw className="h-4 w-4" aria-hidden="true" />Suggested Substitutions
          </h3>
          {plan.substitutions.map((sub, i) => (
            <Card key={i}>
              <CardContent className="pt-4">
                <div className="flex items-start gap-3 flex-wrap">
                  <div className="flex items-center gap-1 flex-1 min-w-0">
                    <span className="text-sm line-through text-muted-foreground truncate">{sub.original}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
                    <span className="text-sm font-medium truncate">{sub.substitute}</span>
                  </div>
                  <Badge className={REASON_COLORS[sub.reason]}>{sub.reason}</Badge>
                  <span className="text-sm font-semibold text-emerald-600 shrink-0">-${sub.savings.toFixed(2)}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Step 5: To-do List                                                 */
/* ------------------------------------------------------------------ */

function StepTodoList({ plan }: { plan: MealPlan }) {
  const grouped = useMemo(() =>
    plan.todo_list.reduce((acc, item) => {
      if (!acc[item.step_type]) acc[item.step_type] = [];
      acc[item.step_type].push(item);
      return acc;
    }, {} as Record<StepType, MealPlan["todo_list"]>),
    [plan.todo_list]
  );

  return (
    <section aria-labelledby="step5-heading" className="space-y-6">
      <div className="text-center space-y-2">
        <h2 id="step5-heading" className="text-2xl font-bold tracking-tight">Your Cooking To-Do List</h2>
        <p className="text-muted-foreground">{plan.todo_list.length} tasks to get you through the day</p>
      </div>
      <div className="grid gap-4">
        {STEP_ORDER.map((stepType) => {
          const items = grouped[stepType];
          if (!items || items.length === 0) return null;
          const config = STEP_TYPE_CONFIG[stepType];
          const Icon = config.icon;
          return (
            <Card key={stepType}>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <div className={`flex h-7 w-7 items-center justify-center rounded-full ${config.bg}`}>
                    <Icon className={`h-4 w-4 ${config.color}`} aria-hidden="true" />
                  </div>
                  {config.label}
                  <Badge variant="secondary" className="ml-auto">{items.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ol className="space-y-2" role="list">
                  {items.map((item, i) => (
                    <li key={i} className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${config.color} border-current/30 shrink-0`} aria-hidden="true">
                          <span className="text-[10px] font-bold">{i + 1}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{item.task}</p>
                          <p className="text-xs text-muted-foreground">{item.meal}</p>
                        </div>
                      </div>
                      <Badge variant="outline" className="shrink-0 gap-1"><Clock className="h-3 w-3" aria-hidden="true" />{item.duration}</Badge>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Page                                                          */
/* ------------------------------------------------------------------ */

export default function Home() {
  const [currentStep, setCurrentStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<MealPlan | null>(null);
  const [state, setState] = useState<UserState>(INITIAL_STATE);

  const goTo = useCallback((n: number) => {
    if (n >= 1 && n <= STEPS.length) setCurrentStep(n);
  }, []);

  const canProceed = useCallback((): boolean => {
    if (currentStep === 1) return !!(state.day_type && state.budget && state.servings);
    return plan !== null;
  }, [currentStep, state, plan]);

  const handleGenerate = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/generate-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          day_type: state.day_type,
          dietary_preference: state.dietary_preference,
          budget: parseFloat(state.budget),
          servings: parseInt(state.servings, 10),
          cooking_skill: state.cooking_skill,
        }),
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Generation failed");
      }
      const data = await res.json();
      setPlan(data.plan);
      setCompletedSteps((prev) => new Set([...prev, 1]));
      setCurrentStep(2);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [state]);

  const handleNext = useCallback(() => {
    if (currentStep === 1) { handleGenerate(); return; }
    setCompletedSteps((prev) => new Set([...prev, currentStep]));
    goTo(currentStep + 1);
  }, [currentStep, handleGenerate, goTo]);

  const handleBack = useCallback(() => { goTo(Math.max(1, currentStep - 1)); }, [currentStep, goTo]);

  const handleReset = useCallback(() => {
    setPlan(null); setCurrentStep(1); setCompletedSteps(new Set()); setState(INITIAL_STATE); setError(null);
  }, []);

  const stepTitle = STEPS.find((s) => s.id === currentStep)?.label ?? "";

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-gradient-to-b from-background to-muted/30">
        <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-lg" role="banner">
          <div className="mx-auto max-w-2xl px-4 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary" aria-hidden="true">
                <UtensilsCrossed className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight">Meal Planner</h1>
                <p className="text-xs text-muted-foreground">AI-powered cooking to-do list</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-2xl px-4 py-6 pb-28 space-y-6" role="main" aria-label={`Step ${currentStep}: ${stepTitle}`}>
          <StepIndicator currentStep={currentStep} onStepClick={goTo} completedSteps={completedSteps} />

          <AnimatePresence mode="wait">
            <motion.div key={currentStep} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.25 }}>
              {currentStep === 1 && <StepYourDay state={state} setState={setState} />}
              {currentStep === 2 && plan && <StepMeals plan={plan} />}
              {currentStep === 3 && plan && <StepGroceries plan={plan} />}
              {currentStep === 4 && plan && <StepBudget plan={plan} />}
              {currentStep === 5 && plan && <StepTodoList plan={plan} />}
            </motion.div>
          </AnimatePresence>

          {error && (
            <Card className="border-red-200 bg-red-50" role="alert" aria-live="assertive">
              <CardContent className="pt-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-red-700">Generation Failed</p>
                    <p className="text-sm text-red-600">{error}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </main>

        <footer className="sticky bottom-0 border-t bg-background/80 backdrop-blur-lg" role="contentinfo">
          <div className="mx-auto max-w-2xl px-4 py-4 flex items-center justify-between">
            <Button variant="outline" onClick={handleBack} disabled={currentStep === 1 || loading} className="gap-1" aria-label="Go back">
              <ChevronLeft className="h-4 w-4" />Back
            </Button>
            <span className="text-sm text-muted-foreground" aria-live="polite">Step {currentStep} of {STEPS.length}</span>
            {currentStep < STEPS.length ? (
              <Button onClick={handleNext} disabled={!canProceed() || loading} className="gap-1" aria-label={currentStep === 1 ? "Generate meal plan" : "Go to next step"}>
                {loading ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />Generating...</>
                  : currentStep === 1 ? <><Sparkles className="h-4 w-4" aria-hidden="true" />Generate Plan</>
                  : <>Next<ChevronRight className="h-4 w-4" aria-hidden="true" /></>}
              </Button>
            ) : (
              <Button onClick={handleReset} className="gap-1" aria-label="Start over">
                <RefreshCw className="h-4 w-4" aria-hidden="true" />Start Over
              </Button>
            )}
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}
