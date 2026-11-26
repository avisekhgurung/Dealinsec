/**
 * Which plan Settings shows for the workspace, from the billing owner's plan. Agency is its own tier (Pro gates open for
 * it too), and a paid plan whose date has passed is Free again: the badge must agree with what the gates allow.
 */
import { hasActiveAgency, hasActivePro, hasActiveStarter } from "@shared/schema-values";

export type SettingsPlanKind = "agency" | "pro" | "starter" | "trial" | "free";

export interface SettingsPlan {
  kind: SettingsPlanKind;
  label: string;
  /** When the current paid plan or trial runs out, if it does. */
  until: string | null;
  /** A paid plan that has run out: when it ended. */
  endedOn: string | null;
}

export function settingsPlan(org: {
  ownerPlan?: string | null;
  ownerPlanExpiresAt?: string | null;
  ownerOnTrial?: boolean;
  ownerTrialEndsAt?: string | null;
}): SettingsPlan {
  const owner = { plan: org.ownerPlan ?? null, planExpiresAt: org.ownerPlanExpiresAt ?? null };
  if (hasActiveAgency(owner)) return { kind: "agency", label: "Agency", until: owner.planExpiresAt, endedOn: null };
  if (hasActivePro(owner)) return { kind: "pro", label: "Pro", until: owner.planExpiresAt, endedOn: null };
  if (org.ownerOnTrial) return { kind: "trial", label: "Pro trial", until: org.ownerTrialEndsAt ?? null, endedOn: null };
  if (hasActiveStarter(owner)) return { kind: "starter", label: "Starter", until: owner.planExpiresAt, endedOn: null };
  const paid = owner.plan === "starter" || owner.plan === "pro" || owner.plan === "agency";
  return { kind: "free", label: "Free", until: null, endedOn: paid && owner.planExpiresAt ? owner.planExpiresAt : null };
}
