/**
 * "Find contact on social" (shared/social-paths.ts): the best way to reach the person who decides (shared/reach-owner.ts,
 * which says when the address is only a shared inbox), then one link per place to look for the owner — LinkedIn, Instagram, Facebook, their Google listing, WhatsApp, their contact page.
 *
 * A link is either a profile their own website links to ("On their website") or a public Google search the person
 * opens themselves ("Search"). DealInSec doesn't log in to, read or store anything from these sites, and nothing is
 * sent from here: "Write" opens the message page on that channel, where the person copies or opens the message.
 */
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { ArrowRight, ExternalLink, Globe, Inbox, MapPin, Phone } from "lucide-react";
import { CHANNEL_LABEL, type Channel } from "@shared/channels";
import { reachPlan, type ReachStep } from "@shared/reach-owner";
import { placeWord, socialContactPaths, type ContactPath } from "@shared/social-paths";
import { ChannelIcon } from "@/components/studio/channel-selector";
import { contactLinksUrl, intelligenceUrl, isShownChannel, type LeadIntelligence } from "@/lib/studio";
import { detailUrl, leadCall } from "@/lib/leads";
import { queryClient } from "@/lib/queryClient";
import { cn } from "@/lib/utils";

type Contact = LeadIntelligence["contact"];
interface LeadBits { website?: string | null; archivedAt?: string | Date | null; doNotContact?: boolean | null }

/**
 * Once per lead (the server keeps the answer for 7 days): read the company's own website for its social profiles and
 * a WhatsApp link. Returns true while it is looking.
 */
export function useContactLinkLookup(id: number, lead: LeadBits | undefined, contact: Contact | undefined, canEdit: boolean): boolean {
  const looked = useRef(false);
  const [looking, setLooking] = useState(false);
  useEffect(() => {
    if (looked.current || !contact || contact.socialsCheckedAt !== null || contact.socials === undefined || !lead?.website || !canEdit || lead.archivedAt || lead.doNotContact) return;
    looked.current = true;
    setLooking(true);
    leadCall("POST", contactLinksUrl(id), {})
      .then(() => Promise.all([queryClient.invalidateQueries({ queryKey: [intelligenceUrl(id)] }), queryClient.invalidateQueries({ queryKey: [detailUrl(id)] })]))
      .catch(() => undefined)
      .finally(() => setLooking(false));
  }, [contact, lead?.website, lead?.archivedAt, lead?.doNotContact, canEdit, id]);
  return looking;
}

function PathIcon({ p }: { p: ContactPath }) {
  if (p.kind === "google_listing") return <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />;
  if (p.kind === "contact_page" || !p.channel) return <Globe className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />;
  return <ChannelIcon channel={p.channel} size={14} />;
}

/** What the best step opens (a search, a profile, the dialler) and, away from the message page, its message. */
function StepLinks({ step, leadId, inStudio }: { step: ReachStep; leadId: number; inStudio: boolean }) {
  const writeTo: Channel | null = step.channel && isShownChannel(step.channel) ? step.channel : null;
  const link = "inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary underline-offset-2 hover:underline sm:min-h-0 sm:text-xs";
  const tel = step.href?.startsWith("tel:");
  if (!step.href && (inStudio || !writeTo)) return null;
  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-4">
      {step.href && step.action && (
        <a href={step.href} {...(tel ? {} : { target: "_blank", rel: "noopener noreferrer nofollow" })} className={link} data-testid="reach-open">
          {tel ? <Phone className="h-3 w-3" aria-hidden /> : null}{step.action}{tel ? null : <ExternalLink className="h-3 w-3" aria-hidden />}
        </a>
      )}
      {!inStudio && writeTo && (
        <Link href={`/leads/${leadId}/outreach?channel=${writeTo}`} className={link} data-testid="social-best-write">
          Write {/^[aeiou]/i.test(CHANNEL_LABEL[writeTo]) ? "an" : "a"} {CHANNEL_LABEL[writeTo] === "Messenger" ? "Facebook" : CHANNEL_LABEL[writeTo]} message<ArrowRight className="h-3 w-3" aria-hidden />
        </Link>
      )}
    </div>
  );
}

export interface SocialContactPathsProps {
  leadId: number;
  company: string;
  location?: string | null;
  contact: Contact | undefined;
  /** On the message page the tabs are right there, so no "Write" link. */
  inStudio?: boolean;
  looking?: boolean;
  className?: string;
}

export function SocialContactPaths({ leadId, company, location, contact, inStudio = false, looking = false, className }: SocialContactPathsProps) {
  const paths = socialContactPaths({
    company, place: placeWord(location), personName: contact?.name ?? null, socials: contact?.socials ?? null,
    listingUrl: contact?.listingUrl ?? null, contactForm: contact?.contactForm ?? null,
  });
  if (!paths.length) return null;
  const plan = reachPlan({
    company, email: contact?.email, emailTied: contact?.emailSource === "you", contactName: contact?.name, contactRole: contact?.role, size: contact?.size,
    phone: contact?.phone, phoneSource: contact?.phoneSource ?? null, socials: contact?.socials ?? null, contactForm: contact?.contactForm ?? null,
  });
  const [best, ...rest] = plan.steps;
  const next = rest.slice(0, 2);
  return (
    <section className={cn("space-y-2.5", className)} data-testid="social-contact-paths" aria-labelledby={`social-paths-h-${leadId}`}>
      <div>
        <h3 id={`social-paths-h-${leadId}`} className={inStudio ? "text-[11px] font-semibold uppercase tracking-wider text-muted-foreground" : "text-sm font-semibold"}>Find contact on social</h3>
        <p className="text-xs text-muted-foreground">Look for the owner or the person who decides. Links open in a new tab.</p>
      </div>

      {plan.note && contact?.email && (
        <p className="flex items-start gap-2 rounded-lg border border-amber-300/70 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200" data-testid="reach-mailbox-note" data-kind={plan.mailbox}>
          <Inbox className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          <span className="min-w-0"><span className="break-all font-semibold">{contact.email}</span> · {plan.note}</span>
        </p>
      )}

      <div className="rounded-lg border border-primary/25 bg-primary/5 px-3 py-2 text-sm" data-testid="social-best-route" data-step={best.key}>
        <p><span className="text-muted-foreground">Best way to reach them: </span><span className="font-semibold">{best.label}</span></p>
        <p className="text-xs text-muted-foreground">{best.why}</p>
        <StepLinks step={best} leadId={leadId} inStudio={inStudio} />
        {next.length > 0 && (
          <div className="mt-1.5 border-t border-primary/15 pt-1.5" data-testid="reach-next-steps">
            <p className="text-[11px] font-semibold text-muted-foreground">If that doesn't work</p>
            <ol className="mt-0.5 space-y-1 text-xs">
              {next.map((x, n) => <li key={x.key} data-testid={`reach-step-${x.key}`}><span className="text-muted-foreground">{n + 2}.</span> <span className="font-medium">{x.label}.</span> <span className="text-muted-foreground">{x.why}</span></li>)}
            </ol>
          </div>
        )}
      </div>

      {/* Each whole row is the link, at least 44px tall on a phone so a thumb can hit it; compact from sm up. */}
      <ul className="-mx-1.5 text-sm sm:space-y-0.5">
        {paths.map((p) => (
          <li key={p.kind} data-testid={`social-path-${p.kind}`} data-found={p.found ? "yes" : "no"}>
            <a href={p.href} target="_blank" rel="noopener noreferrer nofollow" className="group flex min-h-11 items-center gap-2 rounded-md px-1.5 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8">
              <PathIcon p={p} />
              <span className="min-w-0 truncate text-primary underline-offset-2 group-hover:underline">{p.label}</span>
              <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground" aria-hidden />
              <span className={cn("ml-auto shrink-0 rounded-full border px-1.5 py-0.5 text-[10px]", p.found ? "border-emerald-300/70 text-emerald-700 dark:border-emerald-800 dark:text-emerald-300" : "text-muted-foreground")}>
                {p.found ? (p.kind === "google_listing" ? "From your Maps search" : "On their website") : "Search"}
              </span>
            </a>
          </li>
        ))}
      </ul>
      {looking && <p className="text-xs text-muted-foreground" aria-live="polite">Looking on their website for social profiles…</p>}
      <p className="text-[11px] leading-snug text-muted-foreground">DealInSec doesn't log in to or read these sites. You find the person and send the message yourself.</p>
    </section>
  );
}

/** The lead page's card: loads the same research the message page uses (one request, shared cache). */
export function LeadSocialCard({ leadId, company, location, lead, canWrite }: { leadId: number; company: string; location?: string | null; lead: LeadBits; canWrite: boolean }) {
  const q = useQuery<{ intelligence: LeadIntelligence }>({ queryKey: [intelligenceUrl(leadId)], enabled: leadId > 0, retry: false });
  const contact = q.data?.intelligence.contact;
  const looking = useContactLinkLookup(leadId, lead, contact, canWrite);
  if (lead.doNotContact || lead.archivedAt) return null;
  return <SocialContactPaths leadId={leadId} company={company} location={location} contact={contact} looking={looking} />;
}
