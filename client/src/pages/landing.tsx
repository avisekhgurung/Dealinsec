/**
 * The homepage ("/"): the header, the one-link page (components/landing/deal-link-landing.tsx) and the footer.
 * The old client-finder homepage lives on the archive/client-finder branch.
 */
import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Briefcase, ReceiptIndianRupee as Receipt, ChevronDown, LayoutDashboard, LogOut, Menu, UserCircle, X } from "lucide-react";
import { SiInstagram, SiLinkedin } from "react-icons/si";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useLocation, Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { trackEvent } from "@/lib/analytics";
import { DealLinkLanding } from "@/components/landing/deal-link-landing";
import { openConsentSettings } from "@/lib/consent";
import { DealinsecLogo } from "@/components/dealinsec-logo";
import { onSectionLinkClick, scrollToSection } from "@/components/landing-shared";

// Server-rendered routes that live OUTSIDE the React SPA (Express pages). Links to these must be plain <a>
// navigations: wouter has no such routes and would silently swallow the click. ONE list, used by header and footer.
const SERVER_ROUTE_PREFIXES = [
  "/tools",
  "/blog",
  "/quotation-software",
  "/contract-management",
  "/proposal-management",
  "/invoice-management",
  "/e-signature",
  "/interior-design-software",
  "/freelancer-invoice-software",
  "/refrens-alternative",
  "/vyapar-alternative",
  "/for-freelancers",
  "/for-wedding-photographers",
  "/for-interior-designers",
  "/about",
  "/freelance-business-management-software",
  "/bonsai-alternatives",
  "/bonsai-vs-dealinsec",
];
const isServerRoute = (href: string) => SERVER_ROUTE_PREFIXES.some((p) => href.startsWith(p));

/** The homepage nav (signed out). Hash links stay on this page; server pages are real links. */
type NavLink = { label: string; href: string; note?: string };
const NAV_LINKS: (NavLink | { label: string; items: NavLink[] })[] = [
  { label: "How it works", href: "#how" },
  { label: "Features", href: "#features" },
  { label: "Pricing", href: "#pricing" },
  { label: "Resources", items: [
    { label: "Blog", href: "/blog" },
    { label: "Free tools", href: "/tools" },
    { label: "Quotation maker", href: "/tools/quotation-maker" },
    { label: "Service agreement template", href: "/tools/service-agreement-template" },
    { label: "GST invoice generator", href: "/tools/gst-invoice-generator" },
    { label: "FAQ", href: "#faq" },
  ] },
];
const flatNav = (links: typeof NAV_LINKS): NavLink[] => links.flatMap((l) => ("items" in l ? l.items : [l]));

const DASHBOARD_LINKS = [
  { label: "Home", href: "/dashboard", icon: LayoutDashboard },
  { label: "Deals", href: "/deals", icon: Briefcase },
  { label: "Invoices", href: "/invoices", icon: Receipt },
  { label: "Profile", href: "/profile", icon: UserCircle },
];

export default function LandingPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isAuthenticated, user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("error") !== "google_auth_failed") return;
    toast({ title: "Google sign-in didn't finish", description: "Nothing was created. Try again, or sign up with your email.", variant: "destructive" });
    params.delete("error");
    const rest = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${rest ? `?${rest}` : ""}${window.location.hash}`);
  }, [toast]);

  // Arriving at /#pricing (or any section) from another page: the SPA renders after the browser's own jump, so go
  // there once the sections exist.
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash || hash.length < 2) return;
    const t = window.setTimeout(() => scrollToSection(hash), 150);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // `ref` says which button it was, in the address only (the server's request log is how signups are traced to a button).
  const openAuth = (tab: "signup" | "login", ref?: string) => {
    setLocation(tab === "login" ? "/auth?mode=signin" : `/auth?mode=signup${ref ? `&ref=${ref}` : ""}`);
  };

  return (
    <div className="min-h-screen bg-white text-neutral-900 relative overflow-x-clip antialiased">
      <AmbientBackdrop />
      <Header
        isAuthenticated={isAuthenticated}
        user={user}
        scrolled={scrolled}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        onAuthClick={openAuth}
      />
      <main className="relative z-[1]">
        <DealLinkLanding onPrimary={(ref) => { trackEvent("hero_cta_click", { location: ref, signed_in: isAuthenticated }); setLocation(isAuthenticated ? "/deals/new" : `/deals/new?ref=${ref}`); }} />
      </main>
      <Footer />
    </div>
  );
}

function AmbientBackdrop() {
  return (
    <>
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.35] dark:opacity-[0.12]"
        style={{
          backgroundImage: "radial-gradient(circle, rgba(5, 150, 105, 0.12) 1px, transparent 1px)",
          backgroundSize: "26px 26px",
        }}
        aria-hidden
      />
      <div
        className="fixed -top-32 -right-32 w-[720px] h-[720px] pointer-events-none opacity-50 dark:opacity-25 blur-3xl"
        style={{
          background: "radial-gradient(circle at center, rgba(16, 185, 129, 0.28) 0%, transparent 70%)",
        }}
        aria-hidden
      />
      <div
        className="fixed -bottom-40 -left-32 w-[680px] h-[680px] pointer-events-none opacity-40 dark:opacity-20 blur-3xl"
        style={{
          background: "radial-gradient(circle at center, rgba(13, 148, 136, 0.22) 0%, transparent 70%)",
        }}
        aria-hidden
      />
    </>
  );
}

function Header({
  isAuthenticated,
  user,
  scrolled,
  mobileMenuOpen,
  setMobileMenuOpen,
  onAuthClick,
}: {
  isAuthenticated: boolean;
  user: any;
  scrolled: boolean;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (v: boolean) => void;
  onAuthClick: (tab: "signup" | "login") => void;
}) {
  const handleLogout = async () => {
    try {
      await apiRequest("POST", "/api/auth/logout");
      await queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      window.location.href = "/";
    } catch {}
  };

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-white/80 dark:bg-neutral-950/80 backdrop-blur-xl border-b border-neutral-200/70 dark:border-neutral-800/70"
          : "bg-transparent border-b border-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo: compact header, no slogan */}
          <DealinsecLogo size="md" withText asLink />

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Main">
            {isAuthenticated
              ? DASHBOARD_LINKS.map((link) => <NavItem key={link.label} href={link.href} label={link.label} />)
              : NAV_LINKS.map((link) => ("items" in link ? <NavMenu key={link.label} label={link.label} items={link.items} /> : <NavItem key={link.label} href={link.href} label={link.label} />))}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <>
                <Link href="/dashboard">
                  <Button
                    className="hidden sm:inline-flex h-9 px-4 text-sm font-semibold text-white border-0 shadow-sm shadow-emerald-500/20"
                    style={{ background: "linear-gradient(135deg, #059669 0%, #0D9488 100%)" }}
                    data-testid="button-go-dashboard"
                  >
                    <LayoutDashboard className="w-4 h-4 mr-1.5" />
                    Go to Home
                  </Button>
                </Link>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleLogout}
                  className="h-9 w-9 text-neutral-500 hover:text-rose-600"
                  title="Log out"
                >
                  <LogOut className="w-4 h-4" />
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="ghost"
                  onClick={() => onAuthClick("login")}
                  className="hidden sm:inline-flex h-9 px-4 text-sm font-medium"
                  data-testid="button-nav-signin"
                >
                  Log in
                </Button>
                <Button
                  onClick={() => { trackEvent("landing_cta_click", { location: "header", signed_in: false }); onAuthClick("signup"); }}
                  className="h-9 px-4 text-sm font-semibold text-white border-0 shadow-sm shadow-emerald-500/20"
                  style={{ background: "linear-gradient(135deg, #059669 0%, #0D9488 100%)" }}
                  data-testid="button-nav-signup"
                >
                  <span>Get started<span className="hidden sm:inline"> free</span></span>
                </Button>
              </>
            )}

            {/* Mobile menu toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 -mr-1 rounded-md text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu. A CSS entrance, not an animation library: the homepage is the first thing a visitor's phone
          runs, and every kilobyte of script here is time before the page answers a tap (Lighthouse "blocking time"). */}
      {mobileMenuOpen && (
          <div
            className="lg:hidden overflow-hidden border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 animate-in fade-in slide-in-from-top-2 duration-200 motion-reduce:animate-none"
          >
            <div className="px-4 py-4 space-y-1">
              {(isAuthenticated ? DASHBOARD_LINKS : flatNav(NAV_LINKS)).map((link: any) => {
                const Icon = link.icon;
                return (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={(e) => { onSectionLinkClick(e, 280); setMobileMenuOpen(false); }}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    {Icon && <Icon className="w-4 h-4 text-emerald-600" />}
                    {link.label}
                  </a>
                );
              })}
              {!isAuthenticated && (
                <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 mt-2 flex flex-col gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onAuthClick("login");
                    }}
                    className="w-full h-10"
                  >
                    Log in
                  </Button>
                  <Button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onAuthClick("signup");
                    }}
                    className="w-full h-10 text-white border-0"
                    style={{ background: "linear-gradient(135deg, #059669 0%, #0D9488 100%)" }}
                  >
                    Get started free
                  </Button>
                </div>
              )}
            </div>
          </div>
      )}
    </header>
  );
}

function NavItem({ href, label }: { href: string; label: string }) {
  // Hash anchors AND the server-rendered /tools/* pages must be real <a> links
  // (a wouter <Link> would client-route /tools into the SPA, which has no such
  // route, and fall through to the landing page).
  const isPlainAnchor = href.startsWith("#") || href.startsWith("mailto:") || isServerRoute(href);
  if (isPlainAnchor) {
    return (
      <a
        href={href}
        onClick={(e) => onSectionLinkClick(e)}
        className="px-3 py-2 text-sm font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors rounded-md hover:bg-neutral-100/70 dark:hover:bg-neutral-800/50"
      >
        {label}
      </a>
    );
  }
  return (
    <Link href={href} className="px-3 py-2 text-sm font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors rounded-md hover:bg-neutral-100/70 dark:hover:bg-neutral-800/50">
      {label}
    </Link>
  );
}

/**
 * A header menu (Product, Resources): hash and server links as real anchors. Hand-built on purpose, not the app's
 * Radix dropdown: that one brings the whole menu, positioning and focus stack (~150 KB of script) to the homepage,
 * where it was the largest single cost of the page becoming usable on a phone. Keyboard: Enter/Space/ArrowDown opens
 * and focuses the first item, arrows move, Escape closes and returns focus, Tab out or a click elsewhere closes.
 */
function NavMenu({ label, items }: { label: string; items: NavLink[] }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemLinks = () => Array.from(wrapRef.current?.querySelectorAll<HTMLAnchorElement>("[role=menuitem]") ?? []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!wrapRef.current?.contains(e.target as Node)) setOpen(false); };
    // Escape closes it wherever focus is (after a mouse click focus is still on the button, not in the list).
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      if (wrapRef.current?.contains(document.activeElement)) triggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  // Which item to focus once the list exists: set by the keyboard, applied right after the list renders (no animation
  // frame: a background tab may not draw one).
  const focusOnOpen = useRef<number | null>(null);
  const focusItem = (index: number) => { const l = itemLinks(); l[(index + l.length) % l.length]?.focus(); };
  useEffect(() => {
    if (open && focusOnOpen.current !== null) { focusItem(focusOnOpen.current); focusOnOpen.current = null; }
  }, [open]);
  const openAndFocus = (index: number) => {
    if (open) return focusItem(index);
    focusOnOpen.current = index;
    setOpen(true);
  };
  const onTriggerKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") { e.preventDefault(); openAndFocus(0); }
    else if (e.key === "ArrowUp") { e.preventDefault(); openAndFocus(-1); }
  };
  const onMenuKey = (e: React.KeyboardEvent) => {
    const l = itemLinks();
    const at = l.indexOf(document.activeElement as HTMLAnchorElement);
    if (e.key === "ArrowDown") { e.preventDefault(); l[(at + 1) % l.length]?.focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); l[(at - 1 + l.length) % l.length]?.focus(); }
    else if (e.key === "Home") { e.preventDefault(); l[0]?.focus(); }
    else if (e.key === "End") { e.preventDefault(); l[l.length - 1]?.focus(); }
  };

  return (
    <div
      ref={wrapRef}
      className="relative"
      onBlur={(e) => { if (!wrapRef.current?.contains(e.relatedTarget as Node)) setOpen(false); }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        data-state={open ? "open" : "closed"}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={onTriggerKey}
        className="inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium text-neutral-600 outline-none transition-colors hover:bg-neutral-100/70 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-emerald-500/50 data-[state=open]:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800/50 dark:hover:text-white"
      >
        {label}<ChevronDown className={`h-3.5 w-3.5 opacity-60 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open && (
        <div
          role="menu"
          aria-label={label}
          onKeyDown={onMenuKey}
          className="absolute left-0 top-full z-50 mt-2 w-64 rounded-xl border border-neutral-200 bg-white p-1.5 text-neutral-900 shadow-lg animate-in fade-in zoom-in-95 duration-150 motion-reduce:animate-none"
        >
          {items.map((i) => (
            <a
              key={i.href}
              role="menuitem"
              href={i.href}
              onClick={(e) => { onSectionLinkClick(e, 30); setOpen(false); }}
              className="flex flex-col items-start rounded-lg px-3 py-2 outline-none hover:bg-neutral-100 focus-visible:bg-neutral-100"
            >
              <span className="text-sm font-medium">{i.label}</span>
              {i.note && <span className="text-xs text-neutral-500">{i.note}</span>}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function Footer() {
  const main = [
    { label: "How it works", href: "#how" }, { label: "Features", href: "#features" }, { label: "Pricing", href: "#pricing" }, { label: "FAQ", href: "#faq" },
    { label: "Blog", href: "/blog" }, { label: "Support", href: "mailto:support@dealinsec.com" }, { label: "Privacy", href: "/privacy" }, { label: "Terms", href: "/terms" },
  ];
  const more = [
    { label: "For freelancers", href: "/for-freelancers" }, { label: "Free tools", href: "/tools" },
    { label: "Quotation maker", href: "/tools/quotation-maker" }, { label: "Service agreement template", href: "/tools/service-agreement-template" },
    { label: "GST invoice generator", href: "/tools/gst-invoice-generator" }, { label: "Freelancer invoice software", href: "/freelancer-invoice-software" },
    { label: "Quotation software", href: "/quotation-software" }, { label: "E-signature", href: "/e-signature" },
    { label: "Refund policy", href: "/refund" }, { label: "Cookies", href: "/cookies" },
  ];
  const link = (l: { label: string; href: string }, cls: string) =>
    l.href.startsWith("#") || l.href.startsWith("mailto:") || isServerRoute(l.href)
      ? <a key={l.label} href={l.href} onClick={(e) => onSectionLinkClick(e)} className={cls}>{l.label}</a>
      : <Link key={l.label} href={l.href} className={cls}>{l.label}</Link>;
  return (
    <footer className="relative z-[1] border-t border-neutral-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-6 md:flex-row md:justify-between">
          <DealinsecLogo size="md" withText tagline asLink />
          <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-neutral-600">
            {main.map((l) => link(l, "transition-colors hover:text-emerald-700"))}
          </nav>
          <div className="flex items-center gap-2">
            {[
              // No X icon: x.com/dealinsec is a 404 and the handle is not ours. Add it back only once the handle exists,
              // and add it to ORGANIZATION_SAME_AS in server/site-head.ts at the same time.
              { Icon: SiLinkedin, href: "https://www.linkedin.com/company/dealinsec", label: "LinkedIn" },
              { Icon: SiInstagram, href: "https://www.instagram.com/dealinsec", label: "Instagram" },
            ].map(({ Icon, href, label }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-emerald-50 hover:text-emerald-700">
                <Icon className="h-3.5 w-3.5" aria-hidden focusable="false" />
              </a>
            ))}
          </div>
        </div>
        <div className="mt-8 flex flex-wrap justify-center gap-x-4 gap-y-1.5 border-t border-neutral-100 pt-6 text-xs text-neutral-500">
          {more.map((l) => link(l, "hover:text-emerald-700"))}
          <button type="button" onClick={openConsentSettings} className="hover:text-emerald-700">Cookie settings</button>
        </div>
        <p className="mt-4 text-center text-xs text-neutral-500">© {new Date().getFullYear()} DealInSec. All rights reserved. Your client pays you directly. DealInSec never handles that money.</p>
      </div>
    </footer>
  );
}
