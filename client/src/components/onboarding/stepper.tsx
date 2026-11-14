/**
 * The onboarding stepper: four stops on one line, on every screen size.
 *
 * What moves, and why:
 *   - the line fills with a spring as each step is finished, so progress is felt rather than read
 *   - the step you are on carries a soft halo, the only thing on the page that keeps moving, so the eye knows where it is
 *   - a finished step draws its tick once
 * Everything stands still for anyone who asked their device for less motion. Nothing here is decoration that hides
 * state: the same facts are in the text ("Step 2 of 4", aria-current) for people who never see the animation.
 */
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { canReturnTo, railFill, stepCounter, stepState } from "@/lib/onboarding-steps";
import { cn } from "@/lib/utils";

export interface StepperStep {
  key: string;
  label: string;
  /** One word for a phone, where four full labels don't fit on a line. */
  short: string;
  Icon: LucideIcon;
}

interface Props {
  steps: readonly StepperStep[];
  current: number;
  /** The first step that comes after the workspace is saved; nothing before it opens again from there. */
  savedAt: number;
  onGo: (index: number) => void;
  busy?: boolean;
  reduceMotion?: boolean | null;
}

export function OnboardingStepper({ steps, current, savedAt, onGo, busy, reduceMotion }: Props) {
  const n = steps.length;
  const still = !!reduceMotion;
  const spring = still ? { duration: 0 } : { type: "spring" as const, stiffness: 170, damping: 24 };
  const pop = still ? { duration: 0 } : { type: "spring" as const, stiffness: 520, damping: 24 };

  return (
    <nav aria-label="Setup progress" className="mb-6 sm:mb-8" data-testid="onboarding-stepper">
      <p className="sr-only" aria-live="polite">{stepCounter(current, n)}: {steps[Math.min(current, n - 1)].label}</p>
      <div className="relative">
        {/* The line runs from the centre of the first stop to the centre of the last. */}
        <div aria-hidden className="absolute top-5 h-[3px] -translate-y-1/2 rounded-full bg-border/80" style={{ left: `${50 / n}%`, right: `${50 / n}%` }}>
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-emerald-600 via-emerald-400 to-teal-300 shadow-[0_0_14px_rgba(16,185,129,0.6)]"
            initial={false}
            animate={{ width: `${railFill(current, n)}%` }}
            transition={spring}
          />
        </div>

        <ol className="relative grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
          {steps.map((s, i) => {
            const state = stepState(i, current);
            const open = canReturnTo(i, current, savedAt) && !busy;
            return (
              <li key={s.key} className="flex flex-col items-center gap-2">
                <button
                  type="button"
                  disabled={!open}
                  onClick={() => onGo(i)}
                  aria-current={state === "current" ? "step" : undefined}
                  aria-label={`${s.label}${state === "done" ? ", done" : state === "current" ? ", current step" : ""}${open ? ". Go back to this step" : ""}`}
                  className={cn(
                    "group relative flex h-10 w-10 items-center justify-center rounded-full outline-none",
                    "focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    open ? "cursor-pointer" : "cursor-default",
                  )}
                  data-testid={`onboarding-stepper-${s.key}`}
                  data-state={state}
                >
                  {state === "current" && !still && (
                    <motion.span
                      aria-hidden
                      className="absolute inset-0 rounded-full bg-emerald-400/40"
                      initial={{ scale: 1, opacity: 0.55 }}
                      animate={{ scale: 1.7, opacity: 0 }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
                    />
                  )}
                  <motion.span
                    key={state}
                    initial={still ? false : { scale: 0.6, opacity: 0.4 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={pop}
                    className={cn(
                      "relative flex h-10 w-10 items-center justify-center rounded-full border-2 transition-colors",
                      state === "done" && "border-transparent bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-md shadow-emerald-900/30",
                      state === "current" && "border-emerald-400 bg-background text-emerald-600 shadow-[0_0_0_4px_rgba(16,185,129,0.16)] dark:text-emerald-300",
                      state === "todo" && "border-border bg-background text-muted-foreground",
                      open && "group-hover:brightness-110",
                    )}
                  >
                    {state === "done" ? (
                      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <motion.path
                          d="M5 12.5l4.5 4.5L19 7.5"
                          initial={still ? false : { pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{ duration: still ? 0 : 0.32, delay: still ? 0 : 0.08, ease: "easeOut" }}
                        />
                      </svg>
                    ) : (
                      <s.Icon className="h-[18px] w-[18px]" aria-hidden />
                    )}
                  </motion.span>
                </button>
                <span
                  aria-hidden
                  className={cn(
                    "px-0.5 text-center text-[11px] font-semibold leading-tight transition-colors sm:text-xs",
                    state === "todo" ? "text-muted-foreground" : "text-foreground",
                    state === "current" && "text-emerald-700 dark:text-emerald-300",
                  )}
                >
                  <span className="sm:hidden">{s.short}</span>
                  <span className="hidden sm:inline">{s.label}</span>
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
