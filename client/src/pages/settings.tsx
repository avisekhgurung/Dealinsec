/**
 * Settings — Business details, Team, Email, Plan & billing, Preferences, Activity log.
 *
 * One page with a sticky left tab column (desktop) / scrolling tab strip (mobile). The open tab is in the URL
 * (?tab=<key>); the rules live in shared/settings-tabs.ts. What each member can DO is role-gated with the shared
 * permission map; the server is the authority, this only hides what would 403 anyway.
 */
import { useEffect, useId, useRef, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { BottomNav } from "@/components/bottom-nav";
import { useAuth } from "@/hooks/useAuth";
import { useLocale } from "@/hooks/use-locale";
import { useToast } from "@/hooks/use-toast";
import { usePlanPrices, formatRupees, usePlanCheckoutAvailable } from "@/hooks/use-plan-prices";
import { useConfirm } from "@/components/confirm-dialog";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { parseApiError } from "@/lib/api-error";
import {
  memberCan, ROLE_META, INVITABLE_ROLES, PERMISSION_MATRIX,
  type OrgRole, type Permission,
  PRO_INCLUDED_SEATS,
} from "@shared/permissions";
import {
  ArrowLeft, Building2, Users, ScrollText, CreditCard, UserPlus, Crown,
  Mail, RotateCw, Trash2, Loader2, Sparkles, Rocket, Download, Zap,
  SlidersHorizontal, Check, Shield, Pencil, Plus, AtSign, Briefcase, Cookie, Settings2, ArrowRight,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { DateRangeFilter, ALL_TIME, inRange, type DateRange } from "@/components/date-range-filter";
import { pageNumbers } from "@/components/data-table/data-table";
import { FeedbackCard } from "@/components/feedback-card";
import { DocumentStyleCard } from "@/components/settings/document-style-card";
import { PaymentDetailsCard } from "@/components/deal-link/payment-details-card";
import { IdealClientCard } from "@/components/settings/ideal-client-card";
import { EmailSendingCard } from "@/components/settings/email-sending-card";
import { PermissionNote, SectionSkeleton, SettingsSection } from "@/components/settings/section-card";
import { AppearanceCard } from "@/components/settings/appearance-card";
import { DARK_MODE_ENABLED } from "@/lib/theme";
import { SettingsTabsNav, settingsPanelId, settingsTabId, type SettingsTabItem } from "@/components/settings/settings-tabs-nav";
import { LoadError } from "@/components/load-error";
import { cn } from "@/lib/utils";
import { settingsPlan } from "@/lib/settings-plan";
import {
  SETTINGS_TAB_META, pickSettingsTab, requestedSettingsTab, settingsTabSearch, visibleSettingsTabs,
  type SettingsTab,
} from "@shared/settings-tabs";
import { normalizeAudience, type Audience } from "@shared/audience";
import type { LocaleFields } from "@shared/schema";
import { CLIENT_FINDER_HIDDEN, DEAL_SUITE_HIDDEN } from "@shared/flags";
import { OUTBOUND_ALLOWANCE_DEFAULTS, OUTBOUND_WINDOW_DAYS } from "@shared/outbound-plans";
import { trackEvent } from "@/lib/analytics";
import { consentChoice, openConsentSettings, OPEN_CONSENT_EVENT } from "@/lib/consent";

/** Entity tints for the activity table — money events read green, documents
 *  blue/teal, people violet; everything else stays neutral. */
const ACTIVITY_TONE: Record<string, string> = {
  deal: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400",
  quotation: "bg-teal-100 text-teal-700 dark:bg-teal-950/40 dark:text-teal-400",
  agreement: "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400",
  invoice: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
  member: "bg-violet-100 text-violet-700 dark:bg-violet-950/40 dark:text-violet-400",
  organization: "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300",
  default: "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300",
};
const ACTION_TONE = (action: string) => {
  if (/paid|received|completed|signed/i.test(action)) return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400";
  if (/removed|deleted|revoked/i.test(action)) return "bg-rose-500/15 text-rose-700 dark:text-rose-400";
  if (/created|generated|invited/i.test(action)) return "bg-primary/10 text-primary";
  return "bg-muted text-muted-foreground";
};

interface OrgSummary extends LocaleFields {
  id: string; name: string; slug: string | null; industry: string | null;
  audience?: string | null;
  seatLimit: number; seatsUsed: number; pendingInvites: number;
  ownerPlan: string; ownerPlanExpiresAt: string | null;
  ownerOnTrial?: boolean; ownerTrialEndsAt?: string | null;
  extraSeats: number; extraSeatsExpiresAt: string | null;
}
interface Member {
  id: string; firstName: string | null; lastName: string | null; email: string;
  avatar: string | null; orgRole: OrgRole | "CUSTOM"; memberStatus: string; joinedAt: string | null;
  customRoleId: string | null; customRoleName: string | null;
}
interface CustomRole {
  id: string; name: string; permissions: string[];
  usage: { members: number; invites: number };
}
interface Invite {
  id: number; email: string; orgRole: OrgRole; createdAt: string; expiresAt: string;
}
interface Activity {
  id: number; userName: string | null; action: string; entityType: string;
  detail: string | null; createdAt: string;
}

/** The role editor's permission groups. With the deal suite hidden, the
 *  quotation/agreement/invoice modules go with it and "Deals" reads as the
 *  pipeline (converting a lead still uses deals.create under the hood).
 *  Permissions a role already holds are kept — only the checkboxes hide. */
const PERMISSION_GROUPS = DEAL_SUITE_HIDDEN
  ? PERMISSION_MATRIX.flatMap((g) =>
      g.module === "Deals" ? [{ ...g, module: "Pipeline" }]
      : ["Quotations", "Agreements", "Invoices"].includes(g.module) ? []
      : [g])
  // The one-link product has no client finding: its group goes (28 Nov 2026 audit). Permissions a role holds stay.
  : CLIENT_FINDER_HIDDEN
    ? PERMISSION_MATRIX.filter((g) => g.module !== "Client finding")
    : PERMISSION_MATRIX;

/** The permission checkboxes, shared by the role editor and the invite dialog. */
function PermissionChecklist({ selected, onToggle }: { selected: string[]; onToggle: (perm: Permission) => void }) {
  return (
    <div className="rounded-xl border border-border/60 overflow-hidden">
      <div className="px-3.5 py-2.5 bg-muted/50 flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Permissions</span>
        <span className="text-xs text-muted-foreground tabular-nums">{selected.length} selected</span>
      </div>
      <div className="divide-y divide-border/50">
        {PERMISSION_GROUPS.map((group) => (
          <div key={group.module} className="px-3.5 py-2.5 flex items-start gap-3">
            <span className="w-24 lg:w-28 flex-shrink-0 text-sm font-semibold pt-0.5">{group.module}</span>
            <div className="flex flex-wrap gap-x-4 gap-y-2 flex-1">
              {group.items.map(({ perm, label }) => (
                <label key={perm} className="flex items-center gap-1.5 text-sm cursor-pointer select-none" data-testid={`perm-${perm}`}>
                  <Checkbox checked={selected.includes(perm)} onCheckedChange={() => onToggle(perm)} />
                  {label}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const fmtDate = (d: string | null | undefined, locale: string) =>
  d ? new Date(d).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }) : "—";

export default function SettingsPage() {
  const { user } = useAuth();
  // Dates follow the VIEWER's locale: a date is the same day for everyone, only
  // how it is written differs. (Currency is the opposite — it follows the money.)
  const { locale, country: accountCountry } = useLocale();
  const { toast } = useToast();
  const confirm = useConfirm();
  // The tab the URL (or a click) asked for, kept apart from permissions so a role that loads late can still open it.
  const [requestedTab, setRequestedTab] = useState<SettingsTab | null>(() =>
    typeof window === "undefined" ? null : requestedSettingsTab(window.location.search));
  // Theme is a per-device preference (localStorage), not an account setting.
  const [activityRange, setActivityRange] = useState<DateRange>(ALL_TIME);

  const myRole = (user as any)?.orgRole as OrgRole | undefined;
  const me = { orgRole: myRole, customPermissions: (user as any)?.customPermissions as string[] | undefined };
  const isOwner = myRole === "OWNER";
  const canInvite = memberCan(me, "team.invite");
  const canManageTeam = memberCan(me, "team.manage");
  const canEditOrg = memberCan(me, "org.settings");
  const canBilling = memberCan(me, "billing.manage");
  const canActivity = memberCan(me, "activity.view");
  const { data: org, isLoading: orgLoading, error: orgError, refetch: refetchOrg, isFetching: orgFetching } = useQuery<OrgSummary>({ queryKey: ["/api/org"] });
  const visibleTabs = visibleSettingsTabs({
    canViewActivity: canActivity,
    showEmail: !CLIENT_FINDER_HIDDEN,
    // Paid plans and top-ups belong to the switched-off client finder (shared/flags.ts): DealInSec is free, so there
    // is no plan to show or buy (found in the 27 Nov 2026 audit: Pro ₹999 and packs were still on sale here).
    showPlan: !CLIENT_FINDER_HIDDEN,
    hasTeam: !!org && (org.seatsUsed > 1 || org.pendingInvites > 0),
  });
  const tab = pickSettingsTab(requestedTab, visibleTabs);
  const tabIdBase = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const firstTabRender = useRef(true);

  // Record the open tab in the URL (replaceState: switching tabs isn't a page to go Back to).
  useEffect(() => {
    const next = settingsTabSearch(window.location.search, tab);
    if (next !== window.location.search) {
      window.history.replaceState(window.history.state, "", `${window.location.pathname}${next}${window.location.hash}`);
    }
    // A switch made while scrolled down shows the new tab from its top. Not on first render: the Gmail return
    // scrolls to its own card.
    if (firstTabRender.current) { firstTabRender.current = false; return; }
    // The panel's start can sit under the sticky header well before it leaves the viewport, so any scroll counts.
    if (panelRef.current && window.scrollY > 0) window.scrollTo({ top: 0 });
  }, [tab]);

  const { extraSeatPrice, proMonthlyPrice } = usePlanPrices();
  // Seats, like plans, can only be bought from India for now; elsewhere no
  // rupee seat price is quoted (see usePlanCheckoutAvailable). Always true for
  // Indian accounts.
  const checkoutAvailable = usePlanCheckoutAvailable();
  const { data: members = [], isLoading: membersLoading, error: membersError, refetch: refetchMembers, isFetching: membersFetching } = useQuery<Member[]>({ queryKey: ["/api/org/members"] });
  const { data: invites = [] } = useQuery<Invite[]>({
    queryKey: ["/api/org/invitations"],
    enabled: canInvite,
  });
  const [activityPage, setActivityPage] = useState(0);
  const ACTIVITY_PAGE_SIZE = 20;
  const { data: activity = [], isLoading: activityLoading, error: activityError, refetch: refetchActivity, isFetching: activityFetching } = useQuery<Activity[]>({
    queryKey: ["/api/org/activity"],
    enabled: canActivity && tab === "activity",
  });
  const { data: customRoles = [] } = useQuery<CustomRole[]>({
    queryKey: ["/api/org/roles"],
    enabled: canManageTeam,
  });

  // ── Custom-role editor (owner only) ──
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [roleName, setRoleName] = useState("");
  const [rolePerms, setRolePerms] = useState<string[]>([]);
  const openRoleEditor = (role?: CustomRole) => {
    setEditingRoleId(role?.id ?? null);
    setRoleName(role?.name ?? "");
    setRolePerms(role?.permissions ?? []);
    setRoleDialogOpen(true);
  };
  const togglePerm = (perm: Permission) =>
    setRolePerms((prev) => (prev.includes(perm) ? prev.filter((x) => x !== perm) : [...prev, perm]));
  const saveRole = useMutation({
    mutationFn: async () =>
      (await apiRequest(
        editingRoleId ? "PATCH" : "POST",
        editingRoleId ? `/api/org/roles/${editingRoleId}` : "/api/org/roles",
        { name: roleName.trim(), permissions: rolePerms },
      )).json(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/org/roles"] });
      queryClient.invalidateQueries({ queryKey: ["/api/org/members"] });
      setRoleDialogOpen(false);
      toast({ title: editingRoleId ? "Role saved" : "Role created" });
    },
    onError: (err) => toast({ title: "Couldn't save the role", description: parseApiError(err).error || "Nothing was changed. Please try again.", variant: "destructive" }),
  });
  const deleteRole = useMutation({
    mutationFn: async (id: string) => (await apiRequest("DELETE", `/api/org/roles/${id}`)).json(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/org/roles"] });
      toast({ title: "Role deleted" });
    },
    onError: (err) => toast({ title: "Couldn't delete the role", description: parseApiError(err).error || "The role is still there. If anyone has it, give them another role first, then try again.", variant: "destructive" }),
  });

  // ── Org profile edit ──
  const [orgName, setOrgName] = useState<string | null>(null);
  const [orgIndustry, setOrgIndustry] = useState<string | null>(null);
  const saveOrg = useMutation({
    mutationFn: async () =>
      (await apiRequest("PATCH", "/api/org", {
        name: orgName ?? org?.name,
        industry: orgIndustry ?? org?.industry ?? "",
      })).json(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/org"] });
      toast({ title: "Business details saved" });
    },
    onError: (err) => toast({ title: "Couldn't save your business details", description: parseApiError(err).error || "Your changes weren't saved. Please try again.", variant: "destructive" }),
  });

  // ── Work type ──
  // Saved the moment it is chosen: it only changes wording and what the
  // new-deal picker offers first, so there is nothing to confirm and nothing
  // existing that it can affect.
  const saveAudience = useMutation({
    mutationFn: async (next: Audience) => (await apiRequest("PATCH", "/api/org", { audience: next })).json(),
    onSuccess: (_data, next) => {
      trackEvent("audience_selected", { audience: next, source: "settings" });
      queryClient.invalidateQueries({ queryKey: ["/api/org"] });
      toast({ title: "Work type updated" });
    },
    onError: (err) => toast({ title: "Couldn't change the work type", description: parseApiError(err).error || "It wasn't changed. Please try again.", variant: "destructive" }),
  });

  // ── Invite flow ──
  const [inviteOpen, setInviteOpen] = useState(false);
  const [seatDialogOpen, setSeatDialogOpen] = useState(false);
  const [seatMessage, setSeatMessage] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<string>("");
  // "Create a new role" inside the invite: the Owner names it and ticks permissions right here.
  const NEW_ROLE = "__new__";
  const [newRoleName, setNewRoleName] = useState("");
  const [newRolePerms, setNewRolePerms] = useState<string[]>([]);
  const toggleNewRolePerm = (perm: Permission) =>
    setNewRolePerms((prev) => (prev.includes(perm) ? prev.filter((x) => x !== perm) : [...prev, perm]));
  const sendInvite = useMutation({
    mutationFn: async () => {
      let role = inviteRole;
      if (role === NEW_ROLE) {
        const created = await (await apiRequest("POST", "/api/org/roles", { name: newRoleName.trim(), permissions: newRolePerms })).json();
        role = `custom:${created.id}`;
        // Keep the new role chosen if the invitation itself is refused, so a retry does not try to create it twice.
        setInviteRole(role);
        queryClient.invalidateQueries({ queryKey: ["/api/org/roles"] });
      }
      return (await apiRequest("POST", "/api/org/invitations", {
        email: inviteEmail.trim(),
        ...(role.startsWith("custom:") ? { customRoleId: role.slice(7) } : { orgRole: role }),
      })).json();
    },
    onSuccess: () => {
      setNewRoleName("");
      setNewRolePerms([]);
      queryClient.invalidateQueries({ queryKey: ["/api/org/invitations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/org"] });
      setInviteOpen(false);
      setInviteEmail("");
      toast({ title: "Invitation created", description: `We're emailing ${inviteEmail.trim()} a link to join. If it doesn't arrive, use Resend under Pending invitations.` });
    },
    onError: (err) => {
      const parsed = parseApiError(err);
      const raw = err instanceof Error ? err.message : "";
      if (raw.includes("SEAT_LIMIT")) {
        setInviteOpen(false);
        setSeatMessage(parsed.error || "You've reached your plan's team limit.");
        setSeatDialogOpen(true);
        return;
      }
      toast({ title: "Couldn't create the invitation", description: parsed.error || "No invitation was sent. Please try again.", variant: "destructive" });
    },
  });

  const resendInvite = useMutation({
    mutationFn: async (id: number) => (await apiRequest("POST", `/api/org/invitations/${id}/resend`)).json(),
    onSuccess: () => toast({ title: "Sending the invitation again", description: "We're emailing the link again. It now works for the next 7 days." }),
    onError: (err) => toast({ title: "Couldn't resend the invitation", description: parseApiError(err).error || "Please try again.", variant: "destructive" }),
  });
  const revokeInvite = useMutation({
    mutationFn: async (id: number) => (await apiRequest("DELETE", `/api/org/invitations/${id}`)).json(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/org/invitations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/org"] });
      toast({ title: "Invitation cancelled", description: "The join link no longer works." });
    },
    onError: (err) => toast({ title: "Couldn't cancel the invitation", description: parseApiError(err).error || "The link may still work. Please try again.", variant: "destructive" }),
  });

  // ── Member management ──
  const changeRole = useMutation({
    mutationFn: async ({ id, value }: { id: string; value: string }) =>
      (await apiRequest("PATCH", `/api/org/members/${id}`,
        value.startsWith("custom:") ? { customRoleId: value.slice(7) } : { orgRole: value },
      )).json(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/org/members"] });
      toast({ title: "Role changed" });
    },
    onError: (err) => toast({ title: "Couldn't change the role", description: parseApiError(err).error || "Their role wasn't changed. Please try again.", variant: "destructive" }),
  });
  const removeMember = useMutation({
    mutationFn: async (id: string) => (await apiRequest("DELETE", `/api/org/members/${id}`)).json(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/org/members"] });
      queryClient.invalidateQueries({ queryKey: ["/api/org"] });
      toast({ title: "Member removed" });
    },
    onError: (err) => toast({ title: "Couldn't remove this member", description: parseApiError(err).error || "They still have access. Please try again.", variant: "destructive" }),
  });

  const TAB_ICONS: Record<SettingsTab, SettingsTabItem["icon"]> = {
    organization: Building2, team: Users, email: AtSign, subscription: CreditCard,
    preferences: SlidersHorizontal, activity: ScrollText,
  };
  const TABS: SettingsTabItem[] = visibleTabs.map((key) => ({ key, label: SETTINGS_TAB_META[key].label, icon: TAB_ICONS[key] }));

  const seatsFree = org ? Math.max(0, org.seatLimit - org.seatsUsed - org.pendingInvites) : 0;
  // Most accounts are one freelancer. Seat counts, role matrices and "team"
  // language are noise until a second person exists, so they stay out of the
  // way until the first invite (or bought seats) — nothing is removed.
  const isSolo = org ? org.seatsUsed <= 1 && org.pendingInvites === 0 && org.extraSeats === 0 : false;
  const plan = org ? settingsPlan(org) : null;
  // Extra seats are an add-on for Pro and Agency; on the other plans the server refuses them, so they are never offered.
  const canAddSeats = plan?.kind === "pro" || plan?.kind === "agency" || plan?.kind === "trial";
  // With no roles yet, the invite starts on "Create a new role" so the owner names one and ticks its permissions
  // right there; nothing is pre-made.
  const openInvite = () =>
    seatsFree > 0
      ? (setInviteRole(customRoles.length === 0 && isOwner ? NEW_ROLE : ""), setInviteOpen(true))
      : (setSeatMessage(`Your current plan allows ${org?.seatLimit ?? 1} team member${(org?.seatLimit ?? 1) === 1 ? "" : "s"}. ${canAddSeats ? "Upgrade your plan or buy extra seats." : "Upgrade to Pro or Agency to add people."}`), setSeatDialogOpen(true));


  /** Erasure. The server anonymises the row rather than dropping it, because
   *  deals and invoices reference it and financial records have a retention
   *  period — see anonymizeUser in storage.ts. */
  const deleteAccount = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("DELETE", "/api/account", { confirm: "DELETE" });
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Account deleted", description: "Your personal data has been erased." });
      window.location.href = "/";
    },
    onError: (err) => {
      toast({
        title: "Couldn't delete your account",
        description: parseApiError(err).error || "Your account wasn't deleted. Please try again.",
        variant: "destructive",
      });
    },
  });

  return (
    <div className="min-h-screen bg-background pb-20 lg:pb-12">
      <header className="glass-header sticky top-0 z-40 lg:border-b lg:border-neutral-200/60 dark:lg:border-neutral-800/60">
        <div className="flex items-center gap-3 px-4 py-3 lg:mx-auto lg:max-w-[1600px] lg:px-8 lg:py-5">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon" className="lg:hidden" data-testid="button-back"><ArrowLeft className="h-5 w-5" /></Button>
          </Link>
          <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-600/25 sm:flex" aria-hidden><Settings2 className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold leading-tight tracking-tight lg:text-2xl">Settings</h1>
            {org && <p className="truncate text-xs text-muted-foreground lg:text-sm">{org.name}</p>}
          </div>
          {org && !isSolo && (
            <div className="hidden items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-sm font-bold text-primary sm:flex" data-testid="header-seats">
              <Users className="h-3.5 w-3.5" aria-hidden />
              {org.seatsUsed} / {org.seatLimit}
            </div>
          )}
          {plan && !CLIENT_FINDER_HIDDEN && (
            <button
              type="button"
              onClick={() => setRequestedTab("subscription")}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold transition hover:opacity-90",
                plan.kind === "free"
                  ? "border border-border bg-muted/60 text-muted-foreground"
                  : "bg-gradient-to-r from-amber-400 to-amber-500 text-amber-950 shadow-sm shadow-amber-500/30",
              )}
              aria-label={`Your plan: ${plan.label}. Open Plan & billing`}
              data-testid="header-plan"
            >
              {plan.kind === "free" ? <Sparkles className="h-3.5 w-3.5" aria-hidden /> : <Crown className="h-3.5 w-3.5" aria-hidden />}
              {plan.label}
            </button>
          )}
        </div>
      </header>

      <main className="p-4 lg:max-w-[1600px] lg:mx-auto lg:px-8 lg:py-6">
        <div className="flex flex-col lg:flex-row gap-5 lg:gap-8">
          {/* Tab column (desktop, sticky under the page header) / scrolling strip (phones) */}
          <nav aria-label="Settings" className="lg:w-56 lg:shrink-0">
            <div className="lg:sticky lg:top-[calc(var(--dis-topnav-h)+6.5rem)] lg:rounded-3xl lg:border lg:bg-card lg:p-2 lg:shadow-sm">
              <SettingsTabsNav idBase={tabIdBase} tabs={TABS} value={tab} onChange={setRequestedTab} />
            </div>
          </nav>

          {/* Panel. Keyed on the tab so each switch replays a short opacity-only CSS fade (dis-route-in: it
              completes even where no animation frames run, and is off for reduced motion). */}
          <div
            key={tab}
            ref={panelRef}
            role="tabpanel"
            id={settingsPanelId(tabIdBase)}
            aria-labelledby={settingsTabId(tabIdBase, tab)}
            className="dis-route-in flex-1 min-w-0 space-y-4 outline-none"
            data-testid={`settings-panel-${tab}`}
          >
            <div className="px-1">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">{SETTINGS_TAB_META[tab].label}</p>
              <p className="mt-0.5 text-sm text-muted-foreground" data-testid="settings-panel-intro">{SETTINGS_TAB_META[tab].description}</p>
            </div>

            {/* ── Business profile ── */}
            {tab === "organization" && (
              <>
                {orgError && !org ? (
                  <Card className="rounded-3xl border bg-card shadow-sm">
                    <LoadError what="your business details" onRetry={() => void refetchOrg()} retrying={orgFetching} />
                  </Card>
                ) : (
                  <>
                    <SettingsSection
                      title="Business details"
                      icon={Building2}
                      description={DEAL_SUITE_HIDDEN ? <>
                        How your business is named inside DealInSec{isSolo ? "" : " and to your team"}. Freelancing under your
                        own name? Use it here.
                      </> : <>
                        How your business is named inside DealInSec{isSolo ? "" : " and to your team"}. Freelancing under your
                        own name? Use it here. Your contact, tax and bank details for documents live in your{" "}
                        <Link href="/profile" className="text-primary font-medium hover:underline">profile</Link>.
                      </>}
                    >
                      {orgLoading ? (
                        <Skeleton className="h-24 w-full rounded-xl" />
                      ) : (
                        <div className="space-y-4 max-w-md">
                          <div className="space-y-1.5">
                            <Label htmlFor="org-name">Business or trading name</Label>
                            <Input
                              id="org-name"
                              value={orgName ?? org?.name ?? ""}
                              onChange={(e) => setOrgName(e.target.value)}
                              disabled={!canEditOrg}
                              data-testid="input-org-name"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label htmlFor="org-industry">What you do</Label>
                            <Input
                              id="org-industry"
                              placeholder="e.g. Design, Development, Video editing"
                              value={orgIndustry ?? org?.industry ?? ""}
                              onChange={(e) => setOrgIndustry(e.target.value)}
                              disabled={!canEditOrg}
                            />
                          </div>
                          {canEditOrg ? (
                            <Button
                              onClick={() => saveOrg.mutate()}
                              disabled={saveOrg.isPending}
                              className="gradient-btn text-white"
                              data-testid="button-save-org"
                            >
                              {saveOrg.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                              Save changes
                            </Button>
                          ) : (
                            <PermissionNote>Only the Owner or an Admin can edit the business details.</PermissionNote>
                          )}
                        </div>
                      )}
                    </SettingsSection>

                    {/* DealInSec is for client work only (21 Nov 2026, founder's call): there is no work-type choice any more.
                        A workspace set to brand collaborations before then sees one way out, and nothing else. */}
                    {!orgLoading && normalizeAudience(org?.audience) === "brand_collaboration" && (
                      <SettingsSection
                        title="Work type"
                        icon={Briefcase}
                        description="This workspace still uses the wording for brand collaborations, which DealInSec no longer offers. Switch to client work to match the rest of the product; your existing deals, quotations, agreements and invoices are not changed."
                      >
                        {canEditOrg ? (
                          <Button onClick={() => saveAudience.mutate("client_work")} disabled={saveAudience.isPending} className="gradient-btn text-white" data-testid="button-switch-client-work">
                            {saveAudience.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Switch to client work
                          </Button>
                        ) : (
                          <PermissionNote>Only the Owner or an Admin can change the work type.</PermissionNote>
                        )}
                      </SettingsSection>
                    )}
                  </>
                )}

                {/* Where clients pay the advance on the one-link deal (UPI ID / payment link). */}
                {!DEAL_SUITE_HIDDEN && <PaymentDetailsCard canEdit={memberCan(user as any, "org.settings")} />}

                {/* Styles the printed quotations/agreements/invoices — hidden with the suite. */}
                {!DEAL_SUITE_HIDDEN && <DocumentStyleCard canEdit={memberCan(user as any, "org.settings")} />}

                {/* The saved ideal client and offer: same record and dialog as the Leads page, made findable here. */}
                {/* It only feeds Client Radar searches and AI messages, both off in the one-link product. */}
                {!CLIENT_FINDER_HIDDEN && <IdealClientCard canEdit={memberCan(user as any, "leads.manage")} />}
              </>
            )}

            {/* ── Team ── */}
            {tab === "team" && orgLoading && <SectionSkeleton testId="team-loading" />}

            {tab === "team" && !org && !orgLoading && (
              <Card className="rounded-3xl border bg-card shadow-sm">
                <LoadError what="your team" onRetry={() => void refetchOrg()} retrying={orgFetching} />
              </Card>
            )}

            {tab === "team" && org && isSolo && (
              <SettingsSection
                title="Team"
                icon={Users}
                testId="team-solo"
                description="Invite people and choose what each can do."
                action={canInvite ? (
                  <Button className="gradient-btn text-white" onClick={openInvite} data-testid="button-invite-member">
                    <UserPlus className="w-4 h-4 mr-2" />
                    Invite someone
                  </Button>
                ) : undefined}
              >
                {!canInvite && <PermissionNote>Only the Owner or an Admin can invite people.</PermissionNote>}
              </SettingsSection>
            )}

            {tab === "team" && org && !isSolo && (
              <>
                <SettingsSection
                  title="Team members"
                  icon={Users}
                  description={`${org.seatsUsed} of ${org.seatLimit} seats used${org.pendingInvites ? ` · ${org.pendingInvites} pending` : ""}`}
                  action={canInvite ? (
                    <Button
                      className="gradient-btn text-white"
                      onClick={openInvite}
                      data-testid="button-invite-member"
                    >
                      <UserPlus className="w-4 h-4 mr-2" />
                      Invite member
                    </Button>
                  ) : undefined}
                >
                  {membersLoading ? (
                    <div className="space-y-3" aria-busy="true">
                      {[0, 1, 2].map((i) => <Skeleton key={i} className="h-12 w-full rounded-lg" />)}
                    </div>
                  ) : membersError && members.length === 0 ? (
                    <div className="-mx-4">
                      <LoadError compact what="team members" onRetry={() => void refetchMembers()} retrying={membersFetching} />
                    </div>
                  ) : (
                  <div className="divide-y divide-border/60">
                    {members.map((m) => (
                      <div key={m.id} className="py-3 flex items-center gap-3" data-testid={`member-${m.email}`}>
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary to-primary/70 dark:to-primary/80 text-white dark:text-primary-foreground text-sm font-bold flex items-center justify-center flex-shrink-0 overflow-hidden">
                          {m.avatar
                            ? <img src={m.avatar} alt="" className="w-full h-full object-cover" />
                            : ((m.firstName?.[0] ?? "") + (m.lastName?.[0] ?? "") || m.email[0].toUpperCase())}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold truncate">
                              {[m.firstName, m.lastName].filter(Boolean).join(" ") || m.email}
                            </p>
                            {m.orgRole === "OWNER" && <Crown className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />}
                            {m.id === (user as any)?.id && <Badge variant="secondary" className="text-[10px] px-1.5">You</Badge>}
                          </div>
                          <p className="text-xs text-muted-foreground truncate">{m.email} · joined {fmtDate(m.joinedAt, locale)}</p>
                        </div>
                        {canManageTeam && m.orgRole !== "OWNER" && m.id !== (user as any)?.id ? (
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            <Select
                              value={m.customRoleId ? `custom:${m.customRoleId}` : m.orgRole}
                              onValueChange={(v) => changeRole.mutate({ id: m.id, value: v })}
                            >
                              <SelectTrigger className="h-8 w-[130px] text-xs" data-testid={`role-select-${m.email}`}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {customRoles.map((r) => (
                                  <SelectItem key={r.id} value={`custom:${r.id}`} className="text-xs">
                                    {r.name}
                                  </SelectItem>
                                ))}
                                {/* Legacy literal role (pre-editable-roles member): shown so the
                                    select reads correctly until the owner reassigns them.
                                    (This block only renders for non-OWNER rows.) */}
                                {!m.customRoleId && (
                                  <SelectItem value={m.orgRole} className="text-xs">
                                    {ROLE_META[m.orgRole as OrgRole]?.label ?? m.orgRole} (legacy)
                                  </SelectItem>
                                )}
                              </SelectContent>
                            </Select>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-rose-500"
                              aria-label={`Remove ${m.email}`}
                              onClick={async () => {
                                if (await confirm({ title: `Remove ${m.email}?`, description: "They lose access to this workspace straight away. Anything they created stays in the workspace.", destructive: true, confirmText: "Remove" })) {
                                  removeMember.mutate(m.id);
                                }
                              }}
                              data-testid={`remove-${m.email}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        ) : (
                          <Badge variant="outline" className="flex-shrink-0 text-xs">
                            {m.customRoleName ?? ROLE_META[m.orgRole as OrgRole]?.label ?? m.orgRole}
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                  )}
                  {!canInvite && !canManageTeam && (
                    <PermissionNote>Only the Owner or an Admin can invite people or change roles.</PermissionNote>
                  )}
                </SettingsSection>

                {canInvite && invites.length > 0 && (
                  <SettingsSection title="Pending invitations" icon={Mail} description="Waiting for these people to accept.">
                    <div className="divide-y divide-border/60">
                      {invites.map((inv) => (
                        <div key={inv.id} className="py-3 flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                            <Mail className="w-4 h-4 text-muted-foreground" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold truncate">{inv.email}</p>
                            <p className="text-xs text-muted-foreground">
                              {ROLE_META[inv.orgRole]?.label
                                ?? customRoles.find((r) => r.id === (inv as any).customRoleId)?.name
                                ?? "Custom role"} · invited {fmtDate(inv.createdAt, locale)} · expires {fmtDate(inv.expiresAt, locale)}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            <Button variant="ghost" size="icon" className="h-8 w-8" title="Resend" aria-label={`Resend invitation to ${inv.email}`}
                              onClick={() => resendInvite.mutate(inv.id)} data-testid={`resend-${inv.email}`}>
                              <RotateCw className="w-3.5 h-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-rose-500" title="Cancel invitation" aria-label={`Cancel invitation to ${inv.email}`}
                              onClick={() => revokeInvite.mutate(inv.id)}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </SettingsSection>
                )}

                {/* ── Roles & permissions matrix ── */}
                {canManageTeam && (
                  <SettingsSection
                    title={<>Roles &amp; permissions</>}
                    icon={Shield}
                    description="Nothing is built in: create each role with exactly the permissions it needs, for finding clients as much as for the paperwork."
                    action={isOwner ? (
                      <Button
                        variant="outline"
                        className="font-semibold border-primary/40 text-primary"
                        onClick={() => openRoleEditor()}
                        data-testid="button-create-role"
                      >
                        <Plus className="w-4 h-4 mr-1.5" />
                        Create role
                      </Button>
                    ) : undefined}
                  >
                    {customRoles.length === 0 && (
                      <p className="text-sm text-muted-foreground" data-testid="roles-empty">No roles yet. Create one here, or while inviting someone.</p>
                    )}
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      {customRoles.map((r) => (
                        <div key={r.id} className="rounded-xl border border-primary/30 bg-primary/[0.03] p-3" data-testid={`custom-role-${r.name}`}>
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold flex items-center gap-1.5 min-w-0">
                              <Shield className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                              <span className="truncate">{r.name}</span>
                            </p>
                            {isOwner && (
                              <span className="flex items-center gap-0.5 flex-shrink-0">
                                <Button variant="ghost" size="icon" className="h-7 w-7" title="Edit role" aria-label={`Edit role ${r.name}`}
                                  onClick={() => openRoleEditor(r)} data-testid={`edit-role-${r.name}`}>
                                  <Pencil className="w-3.5 h-3.5" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-rose-500" title="Delete role" aria-label={`Delete role ${r.name}`}
                                  onClick={async () => {
                                    if (await confirm({ title: `Delete the role "${r.name}"?`, description: "This can't be undone. Anyone who still has this role must be given another role first.", destructive: true, confirmText: "Delete role" })) {
                                      deleteRole.mutate(r.id);
                                    }
                                  }}>
                                  <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {r.permissions.length} permission{r.permissions.length !== 1 ? "s" : ""}
                            {" · "}{r.usage.members} member{r.usage.members !== 1 ? "s" : ""}
                          </p>
                        </div>
                      ))}
                    </div>
                    {!isOwner && <PermissionNote>Only the Owner can create, edit or delete roles.</PermissionNote>}
                  </SettingsSection>
                )}
              </>
            )}

            {/* ── Activity ── */}
            {/* ── Email: your own mailbox by its server and an app password ── */}
            {tab === "email" && <EmailSendingCard />}

            {tab === "activity" && (
              <SettingsSection
                title="Activity"
                icon={ScrollText}
                description="Everything your team did, newest first."
                action={<DateRangeFilter value={activityRange} onChange={setActivityRange} />}
              >
                {activityLoading ? (
                  <div className="space-y-2" aria-busy="true">
                    {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-9 w-full rounded-md" />)}
                  </div>
                ) : activityError && activity.length === 0 ? (
                  <LoadError what="the activity log" onRetry={() => void refetchActivity()} retrying={activityFetching} />
                ) : (() => {
                  const rows = activity.filter((a) => inRange(a.createdAt, activityRange));
                  const pageCount = Math.max(1, Math.ceil(rows.length / ACTIVITY_PAGE_SIZE));
                  const page = Math.min(activityPage, pageCount - 1);
                  const pageRows = rows.slice(page * ACTIVITY_PAGE_SIZE, (page + 1) * ACTIVITY_PAGE_SIZE);
                  if (!rows.length) {
                    return (
                      <div className="py-10 text-center">
                        <ScrollText className="w-7 h-7 mx-auto text-muted-foreground/40 mb-2" />
                        <p className="text-sm font-semibold">
                          {activity.length ? "Nothing in this date range" : "No activity yet"}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {activity.length ? "Try a wider date range." : "Actions in this workspace will be recorded here."}
                        </p>
                      </div>
                    );
                  }
                  return (
                    <div className="rounded-xl border border-border/60 overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="bg-muted/40 text-left">
                              {["Sr.", "Who", "Action", "Record", "Detail", "When"].map((h) => (
                                <th key={h} className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border/50">
                            {pageRows.map((a, idx) => {
                              const tone = ACTIVITY_TONE[a.entityType] ?? ACTIVITY_TONE.default;
                              return (
                                <tr key={a.id} className="hover:bg-muted/30 transition-colors">
                                  <td className="px-3 py-2.5 text-xs text-muted-foreground tabular-nums w-[44px]">
                                    {page * ACTIVITY_PAGE_SIZE + idx + 1}
                                  </td>
                                  <td className="px-3 py-2.5 whitespace-nowrap">
                                    <span className="inline-flex items-center gap-2">
                                      <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-[10px] font-bold flex items-center justify-center shrink-0">
                                        {(a.userName ?? "?").slice(0, 1).toUpperCase()}
                                      </span>
                                      <span className="font-medium truncate max-w-[140px]">{a.userName || "Someone"}</span>
                                    </span>
                                  </td>
                                  <td className="px-3 py-2.5 whitespace-nowrap">
                                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${ACTION_TONE(a.action)}`}>
                                      {a.action}
                                    </span>
                                  </td>
                                  <td className="px-3 py-2.5 whitespace-nowrap">
                                    <span className={`text-[11px] font-medium px-2 py-0.5 rounded-md ${tone}`}>
                                      {a.entityType}
                                    </span>
                                  </td>
                                  <td className="px-3 py-2.5 text-muted-foreground max-w-[280px] truncate">{a.detail || "—"}</td>
                                  <td className="px-3 py-2.5 text-muted-foreground whitespace-nowrap text-xs">
                                    {new Date(a.createdAt).toLocaleString(locale, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                      {pageCount > 1 && (
                        <div className="flex items-center justify-between px-3 py-2 border-t border-border/60 bg-muted/20 text-xs">
                          <span className="text-muted-foreground tabular-nums">
                            Showing {page * ACTIVITY_PAGE_SIZE + 1}–{Math.min(rows.length, (page + 1) * ACTIVITY_PAGE_SIZE)} of {rows.length}
                          </span>
                          <span className="flex items-center gap-1">
                            <Button variant="outline" size="sm" className="h-7 px-2"
                              onClick={() => setActivityPage(Math.max(0, page - 1))} disabled={page === 0}
                              data-testid="activity-prev">Prev</Button>
                            {pageNumbers(page, pageCount).map((p, i) =>
                              p === "…" ? (
                                <span key={`gap-${i}`} className="px-1 text-muted-foreground select-none">…</span>
                              ) : (
                                <Button
                                  key={p}
                                  variant={p === page ? "default" : "outline"}
                                  size="icon"
                                  className={`h-7 w-7 text-xs tabular-nums ${p === page ? "gradient-btn text-white" : ""}`}
                                  aria-label={`Page ${p + 1}`}
                                  aria-current={p === page ? "page" : undefined}
                                  onClick={() => setActivityPage(p)}
                                  data-testid={`activity-page-${p + 1}`}
                                >
                                  {p + 1}
                                </Button>
                              ),
                            )}
                            <span className="px-2 text-muted-foreground tabular-nums">{page + 1} / {pageCount}</span>
                            <Button variant="outline" size="sm" className="h-7 px-2"
                              onClick={() => setActivityPage(Math.min(pageCount - 1, page + 1))} disabled={page >= pageCount - 1}
                              data-testid="activity-next">Next</Button>
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </SettingsSection>
            )}

            {/* ── Preferences (per-device) and your data ── */}
            {tab === "preferences" && (
              <>
                {DARK_MODE_ENABLED && <AppearanceCard />}

                <AnalyticsConsentCard />

                <FeedbackCard />

                {/* ── Your data (DPDP Act rights) ──────────────────────────────
                    The privacy policy promises access and erasure. These are the
                    controls that make those promises real rather than an email
                    address the user has to trust. */}
                <SettingsSection
                  title="Your data"
                  icon={Download}
                  testId="your-data"
                  description={accountCountry === "IN"
                    ? "Your rights under the Digital Personal Data Protection Act, 2023."
                    : "Your data protection rights."}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:justify-between rounded-xl border border-border p-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">Download my data</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {DEAL_SUITE_HIDDEN
                          ? "Your profile plus every record your role can see, as JSON."
                          : "Your profile plus every deal, quotation, agreement and invoice your role can see, as JSON."}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      className="shrink-0"
                      data-testid="button-export-data"
                      onClick={() => { window.location.href = "/api/account/export"; }}
                    >
                      <Download className="w-4 h-4 mr-2" /> Download
                    </Button>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:justify-between rounded-xl border border-destructive/30 bg-destructive/[0.04] p-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-destructive">Delete my account</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Erases your personal details and logs you out for good. Financial records are kept for
                        the period the law requires, with your identity removed from them.
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      className="shrink-0 border-destructive/40 text-destructive hover:bg-destructive/10"
                      disabled={deleteAccount.isPending}
                      data-testid="button-delete-account"
                      onClick={async () => {
                        const ok = await confirm({
                          title: "Delete your account?",
                          description:
                            accountCountry === "IN"
                              ? "This can't be undone. Your name, email, PAN, GSTIN, bank details and signature are erased, and you're logged out straight away. Download your data first if you want a copy."
                              : "This can't be undone. Your name, email, tax ID, bank details and signature are erased, and you're logged out straight away. Download your data first if you want a copy.",
                          confirmText: "Delete my account",
                          cancelText: "Keep my account",
                          destructive: true,
                        });
                        if (ok) deleteAccount.mutate();
                      }}
                    >
                      {deleteAccount.isPending
                        ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Deleting…</>
                        : <><Trash2 className="w-4 h-4 mr-2" /> Delete</>}
                    </Button>
                  </div>
                </SettingsSection>
              </>
            )}

            {/* ── Plan & billing ── */}
            {tab === "subscription" && orgLoading && <SectionSkeleton lines={2} testId="plan-loading" />}

            {tab === "subscription" && !org && !orgLoading && (
              <Card className="rounded-3xl border bg-card shadow-sm">
                <LoadError what="your plan" onRetry={() => void refetchOrg()} retrying={orgFetching} />
              </Card>
            )}

            {tab === "subscription" && org && (
              <SettingsSection
                title={isSolo ? "Plan & billing" : "Subscription & seats"}
                icon={CreditCard}
                action={canBilling ? (
                  <>
                    <Link href="/pricing">
                      <Button className="gradient-btn text-white" data-testid="button-manage-plan">
                        <Sparkles className="w-4 h-4 mr-2" /> Manage plan
                      </Button>
                    </Link>
                    <Link href="/wallet#boosters">
                      <Button variant="outline" data-testid="button-boosters">
                        <Zap className="w-4 h-4 mr-2" /> Top-up packs
                      </Button>
                    </Link>
                    {!isSolo && canAddSeats && (
                      <Link href="/pricing#seats">
                        <Button variant="outline" data-testid="button-buy-seats">
                          <Rocket className="w-4 h-4 mr-2" /> Buy extra seats
                        </Button>
                      </Link>
                    )}
                  </>
                ) : undefined}
              >
                <div className={cn("grid max-w-2xl gap-3", !isSolo && "sm:grid-cols-[1.4fr_1fr]")}>
                  <div
                    className={cn(
                      "relative overflow-hidden rounded-2xl p-5",
                      plan?.kind === "free"
                        ? "border border-border/70 bg-muted/40"
                        : "bg-gradient-to-br from-emerald-600 via-emerald-600 to-teal-700 text-white shadow-lg shadow-emerald-700/20",
                    )}
                    data-testid="plan-tile"
                  >
                    {plan?.kind !== "free" && <span className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10" aria-hidden />}
                    <p className={cn("text-[11px] font-bold uppercase tracking-wider", plan?.kind === "free" ? "text-muted-foreground" : "text-emerald-100")}>Your plan</p>
                    <p className="mt-1 flex items-center gap-2 text-2xl font-extrabold tracking-tight" data-testid="plan-name">
                      {plan?.kind === "free"
                        ? plan.label
                        : <><Crown className="h-5 w-5 text-amber-300" aria-hidden />{plan?.label}</>}
                    </p>
                    {plan?.until ? (
                      <p className={cn("mt-1 text-xs", plan.kind === "free" ? "text-muted-foreground" : "text-emerald-100")}>Active until {fmtDate(plan.until, locale)}</p>
                    ) : plan?.endedOn ? (
                      <p className="mt-1 text-xs text-muted-foreground" data-testid="plan-ended">Your paid plan ended on {fmtDate(plan.endedOn, locale)}</p>
                    ) : (
                      <p className="mt-1 text-xs text-muted-foreground">A sample of researched leads and drafts to try DealInSec</p>
                    )}
                  </div>
                  {!isSolo && (
                    <div className="rounded-2xl border border-border/70 bg-card p-5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Seats</p>
                      <p className="mt-1 text-2xl font-extrabold tabular-nums tracking-tight">{org.seatsUsed} / {org.seatLimit}</p>
                      {org.extraSeats > 0 && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          incl. {org.extraSeats} extra · until {fmtDate(org.extraSeatsExpiresAt, locale)}
                        </p>
                      )}
                    </div>
                  )}
                </div>
                {plan?.kind === "free" && canBilling && checkoutAvailable && (
                  <div className="flex max-w-2xl flex-col gap-3 rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/[0.08] via-emerald-500/[0.03] to-transparent p-4 sm:flex-row sm:items-center sm:justify-between" data-testid="plan-upgrade">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-sm font-bold"><Crown className="h-4 w-4 text-amber-500" aria-hidden />Pro · {formatRupees(proMonthlyPrice)}/month</p>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        Up to {OUTBOUND_ALLOWANCE_DEFAULTS.pro.monthlyProspects} researched client leads every {OUTBOUND_WINDOW_DAYS} days, each with the reason to contact and a message drafted for you.
                      </p>
                    </div>
                    <Link href="/pricing">
                      <Button className="gradient-btn dis-cta-shine relative shrink-0 overflow-hidden text-white" data-testid="button-plan-upgrade">
                        See Pro<ArrowRight className="ml-1.5 h-4 w-4" aria-hidden />
                      </Button>
                    </Link>
                  </div>
                )}
                {isSolo ? (
                  <p className="text-sm text-muted-foreground max-w-md">
                    {DEAL_SUITE_HIDDEN
                      ? `Pro unlocks more researched client leads, outreach drafts and helper tasks — and room for up to ${PRO_INCLUDED_SEATS} people if you ever need help.`
                      : `Deals, quotations, signed agreements, invoices and payment tracking are free, with no monthly cap. Pro adds more researched client leads and AI outreach drafts — and room for up to ${PRO_INCLUDED_SEATS} people if you ever need help.`}
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground max-w-md">
                    Free and Starter include 1 user. Pro includes 3 team members; Agency 10.{" "}
                    {checkoutAvailable
                      ? <>Need more? Extra seats are {formatRupees(extraSeatPrice)}/seat per month.</>
                      : <>Need more? Extra seats aren't available in your country yet.</>}
                  </p>
                )}
                <p className="text-sm text-muted-foreground max-w-md">
                  See what your plan includes, buy a top-up pack when a month runs short, and see the credits you&apos;ve bought and your history.{" "}
                  <Link href="/wallet" className="font-semibold text-primary hover:underline" data-testid="link-wallet">Credits &amp; usage</Link>
                </p>
                {!canBilling && (
                  <PermissionNote>Only the Owner can manage billing{isSolo ? "" : " and seats"}.</PermissionNote>
                )}
              </SettingsSection>
            )}
          </div>
        </div>
      </main>

      {/* ── Invite dialog ── */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto" data-testid="invite-dialog">
          <DialogHeader>
            <DialogTitle>Invite a team member</DialogTitle>
            <DialogDescription>They'll get an email with a link to join {org?.name}.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="invite-email">Email</Label>
              <Input
                id="invite-email"
                type="email"
                placeholder="teammate@company.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                data-testid="input-invite-email"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select value={inviteRole} onValueChange={(v) => setInviteRole(v as OrgRole)}>
                <SelectTrigger data-testid="select-invite-role"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {/* Roles come from the org's own list only — Admin/Sales/
                      Accounts are seeded rows there, so listing the legacy
                      constants as well showed every role twice. */}
                  {customRoles.map((r) => (
                    <SelectItem key={r.id} value={`custom:${r.id}`}>
                      <span className="font-semibold">{r.name}</span>
                      <span className="text-muted-foreground text-xs"> — {r.permissions.length} permission{r.permissions.length !== 1 ? "s" : ""}</span>
                    </SelectItem>
                  ))}
                  {isOwner && (
                    <SelectItem value={NEW_ROLE} data-testid="invite-role-new">
                      <span className="font-semibold">+ Create a new role</span>
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            {inviteRole === NEW_ROLE && (
              <div className="space-y-3" data-testid="invite-new-role">
                <Input
                  placeholder="Role name, e.g. Junior sales"
                  value={newRoleName}
                  maxLength={40}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  data-testid="input-invite-new-role-name"
                />
                <PermissionChecklist selected={newRolePerms} onToggle={toggleNewRolePerm} />
              </div>
            )}
            <Button
              className="w-full gradient-btn text-white"
              disabled={sendInvite.isPending || !inviteEmail.trim() || !inviteRole || (inviteRole === NEW_ROLE && newRoleName.trim().length < 2)}
              onClick={() => sendInvite.mutate()}
              data-testid="button-send-invite"
            >
              {sendInvite.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Send invitation
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Custom role editor: the permission matrix ── */}
      <Dialog open={roleDialogOpen} onOpenChange={setRoleDialogOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto" data-testid="role-dialog">
          <DialogHeader>
            <DialogTitle>{editingRoleId ? "Edit role" : "Create a custom role"}</DialogTitle>
            <DialogDescription>
              Pick exactly what members with this role can do. Changes apply to every
              member on the role immediately.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="role-name">Role name</Label>
              <Input
                id="role-name"
                placeholder="e.g. Site engineer, Junior sales, Auditor"
                value={roleName}
                maxLength={40}
                onChange={(e) => setRoleName(e.target.value)}
                data-testid="input-role-name"
              />
            </div>

            <PermissionChecklist selected={rolePerms} onToggle={togglePerm} />
            <p className="text-[11px] text-muted-foreground">
              Every active member can <b>view</b> the workspace's records. Billing and deleting the workspace always stay with the Owner.
            </p>

            <Button
              className="w-full gradient-btn text-white"
              disabled={saveRole.isPending || roleName.trim().length < 2}
              onClick={() => saveRole.mutate()}
              data-testid="button-save-role"
            >
              {saveRole.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {editingRoleId ? "Save changes" : "Create role"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Seat limit dialog ── */}
      <Dialog open={seatDialogOpen} onOpenChange={setSeatDialogOpen}>
        <DialogContent className="max-w-sm" data-testid="seat-limit-dialog">
          <DialogHeader>
            <DialogTitle>Team limit reached</DialogTitle>
            <DialogDescription>{seatMessage}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {canBilling ? (
              <>
                <Link href="/pricing">
                  <Button className="w-full gradient-btn text-white">Upgrade plan</Button>
                </Link>
                {canAddSeats && (
                  <Link href="/pricing#seats">
                    <Button variant="outline" className="w-full">
                      {checkoutAvailable
                        ? <>Buy extra seats — {formatRupees(extraSeatPrice)}/seat</>
                        : <>Additional seats — not available in your country yet</>}
                    </Button>
                  </Link>
                )}
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Ask the workspace Owner to upgrade the plan or buy extra seats.</p>
            )}
            <Button variant="ghost" className="w-full" onClick={() => setSeatDialogOpen(false)}>Cancel</Button>
          </div>
        </DialogContent>
      </Dialog>

      <BottomNav />
    </div>
  );
}

/** Cookies and analytics on this device: the current choice, and a way to change it (reopens the cookie banner). */
function AnalyticsConsentCard() {
  const [choice, setChoice] = useState(consentChoice());
  useEffect(() => {
    const refresh = () => setChoice(consentChoice());
    window.addEventListener("dis:consent", refresh);
    window.addEventListener(OPEN_CONSENT_EVENT, refresh);
    return () => { window.removeEventListener("dis:consent", refresh); window.removeEventListener(OPEN_CONSENT_EVENT, refresh); };
  }, []);
  return (
    <SettingsSection
      title="Cookies and analytics"
      icon={Cookie}
      description="Google Analytics helps us see how DealInSec is used. It only runs if you allow it. Saved on this device."
    >
      <p className="text-sm" data-testid="settings-consent-state">
        Analytics: <span className="font-semibold">{choice === "granted" ? "allowed" : choice === "denied" ? "off" : "not chosen (off)"}</span>
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" size="sm" onClick={openConsentSettings} data-testid="settings-cookie-settings">Change cookie settings</Button>
        <a href="/cookies" className="text-sm text-muted-foreground underline-offset-2 hover:underline">Cookie policy</a>
      </div>
    </SettingsSection>
  );
}
