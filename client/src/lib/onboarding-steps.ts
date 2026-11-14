/**
 * The rules behind the onboarding stepper, kept apart from its markup so they can be tested without a browser.
 *
 * The one rule that is easy to get wrong: the first three steps are a form, and the workspace is SAVED when the third
 * is submitted. After that there is nothing to go back to. A stepper that still let someone click "About you" would
 * hand them a form whose answers are already stored and whose submit button finishes onboarding a second time.
 */
export type StepState = "done" | "current" | "todo";

export const stepState = (index: number, current: number): StepState =>
  index < current ? "done" : index === current ? "current" : "todo";

/** How much of the line between the first and last step is filled, 0 to 100. The line runs centre to centre. */
export function railFill(current: number, count: number): number {
  if (count < 2) return 0;
  const clamped = Math.min(Math.max(current, 0), count - 1);
  return Math.round((clamped / (count - 1)) * 100);
}

/**
 * May the person jump back to step `index`? Only to a step already done, and only while the form is still open:
 * `savedAt` is the first step that comes after the save (the email step), and from there on nothing behind it opens.
 */
export const canReturnTo = (index: number, current: number, savedAt: number): boolean =>
  index < current && current < savedAt;

/** "Step 2 of 4", for the screen reader and the small counter beside the logo. */
export const stepCounter = (current: number, count: number): string =>
  `Step ${Math.min(current + 1, count)} of ${count}`;
