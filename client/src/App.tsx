import { lazy, Suspense, useEffect, useState, Component, type ReactNode } from "react";
import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { AppLoader, RouteLoader } from "@/components/app-loader";
import { InstallPrompt } from "@/components/install-prompt";
import { trackPageView, trackEvent } from "@/lib/analytics";
import { setAppShell, setDocumentLight } from "@/lib/theme";
import { useLocation } from "wouter";

// Eagerly loaded — always needed for first render
import NotFound from "@/pages/not-found";
import { CookieBanner } from "@/components/cookie-banner";
import { hasGuestDeal } from "@/lib/guest-deal";
import { RouteTransition } from "@/components/motion/route-transition";
import { showsOnboarding, useFinishingOnboarding } from "@/lib/onboarding-finish";

// Every page but the public homepage sits inside AppProviders (framer-motion, Radix tooltip/dialogs, link credits),
// a lazy chunk, so a first-time visitor's phone runs none of it before the homepage can respond. See app-providers.tsx.
const AppProviders = lazy(() => import("@/components/app-providers"));
const DesktopTopNav = lazy(() => import("@/components/app-providers").then((m) => ({ default: m.DesktopTopNav })));
const AudienceAnalytics = lazy(() => import("@/components/app-providers").then((m) => ({ default: m.AudienceAnalytics })));
const Toaster = lazy(() => import("@/components/ui/toaster").then((m) => ({ default: m.Toaster })));

/** The toast viewport, mounted once the page has loaded and the browser is idle: toasts only follow something the
 *  person did, and use-toast keeps any raised earlier in memory, so they still show the moment it mounts. */
function DeferredToaster() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let idle: number | undefined;
    const go = () => {
      const ric = (window as any).requestIdleCallback as ((cb: () => void, o?: { timeout: number }) => number) | undefined;
      idle = ric ? ric(() => setReady(true), { timeout: 2000 }) : window.setTimeout(() => setReady(true), 200);
    };
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
    return () => {
      window.removeEventListener("load", go);
      if (idle !== undefined) ((window as any).cancelIdleCallback ?? window.clearTimeout)(idle);
    };
  }, []);
  return ready ? <Suspense fallback={null}><Toaster /></Suspense> : null;
}

// Lazy-loaded — only fetched when the user navigates to that route
// The marketing page (~130 KB with its demo) is its own chunk, so people working in the app never download it. On
// "/" it starts loading at once, during the sign-in check, and once loaded renders with no loader in between.
const loadLanding = () => import("@/pages/landing");
let landingModule: Awaited<ReturnType<typeof loadLanding>> | null = null;
const preloadLanding = () => loadLanding().then((m) => (landingModule = m));
if (typeof window !== "undefined" && window.location.pathname === "/") void preloadLanding().catch(() => undefined);
const LandingLazy = lazy(loadLanding);
function LandingPage() {
  const Loaded = landingModule?.default;
  return Loaded ? <Loaded /> : <LandingLazy />;
}
const PublicQuotePage         = lazy(() => import("@/pages/public-quote"));
const PublicSignPage          = lazy(() => import("@/pages/public-sign"));
const OnboardingPage          = lazy(() => import("@/pages/onboarding"));
const DealsPage               = lazy(() => import("@/pages/deals"));
const CreateDealPage          = lazy(() => import("@/pages/create-deal"));
const NewDealPage             = lazy(() => import("@/pages/new-deal"));
const DealHomePage            = lazy(() => import("@/pages/deal-home"));
const EditDealPage            = lazy(() => import("@/pages/edit-deal"));
const DealDetailsPage         = lazy(() => import("@/pages/deal-details"));
const QuotePreviewPage        = lazy(() => import("@/pages/quote-preview"));
const QuotationsPage          = lazy(() => import("@/pages/quotations"));
const ContractConfirmationPage = lazy(() => import("@/pages/contract-confirmation"));
const ContractsPage           = lazy(() => import("@/pages/contracts"));
const ContractDetailsPage     = lazy(() => import("@/pages/contract-details"));
const ContractPdfPage         = lazy(() => import("@/pages/contract-pdf"));
const BillingPage             = lazy(() => import("@/pages/billing"));
const BrandInvoiceDetailsPage = lazy(() => import("@/pages/brand-invoice-details"));
const BrandInvoiceNewPage     = lazy(() => import("@/pages/brand-invoice-new"));
const ProfilePage             = lazy(() => import("@/pages/profile"));
const TermsPage               = lazy(() => import("@/pages/legal/terms"));
const PrivacyPage             = lazy(() => import("@/pages/legal/privacy"));
const CookiePage              = lazy(() => import("@/pages/legal/cookies"));
const RefundPage              = lazy(() => import("@/pages/legal/refund"));
const SettingsPage            = lazy(() => import("@/pages/settings"));
const AcceptInvitePage        = lazy(() => import("@/pages/accept-invite"));
const DealsImportPage         = lazy(() => import("@/pages/deals-import"));
const AuthPage                = lazy(() => import("@/pages/auth"));
const ForgotPasswordPage      = lazy(() => import("@/pages/forgot-password"));
const ResetPasswordPage       = lazy(() => import("@/pages/reset-password"));

// Routes where the desktop sidebar + content offset should NOT apply
// (full-bleed marketing / auth / standalone routes).
const FULL_BLEED_ROUTES = new Set([
  "/",
  "/terms",
  "/privacy",
  "/cookies",
  "/refund",
  "/onboarding",
]);

function isFullBleedRoute(pathname: string) {
  if (FULL_BLEED_ROUTES.has(pathname)) return true;
  if (pathname.startsWith("/invite/")) return true;
  // Contract PDF print-friendly view also goes full-bleed
  if (pathname.match(/^\/contracts\/[^/]+\/export$/)) return true;
  return false;
}

function Router() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const [location, setLocation] = useLocation();

  // Fire a GA4 page_view on every SPA route change (and on first render).
  // The gtag config in index.html has send_page_view:false, so this is the
  // single source of truth for page views.
  useEffect(() => {
    trackPageView(location);
  }, [location]);

  // Google OAuth signups redirect back with ?signup=google (email signups
  // fire sign_up client-side already). Fire the GA4 conversion once, then
  // strip the param so a refresh can't double-count.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("signup") === "google") {
      trackEvent("sign_up", { method: "google" });
      params.delete("signup");
      const qs = params.toString();
      window.history.replaceState({}, "", window.location.pathname + (qs ? `?${qs}` : ""));
    }
  }, []);

  // The phone's status bar wears the workspace green inside the app only.
  const finishingOnboarding = useFinishingOnboarding();
  const inAppShell = !isLoading && isAuthenticated && !!user?.onboardingComplete && !finishingOnboarding && !isFullBleedRoute(location);
  useEffect(() => {
    setAppShell(inAppShell);
  }, [inAppShell]);


  // A shared quotation link needs no account and no auth check — a client
  // (or the freelancer, previewing it) sees exactly this page regardless of
  // whether they're signed in, before anything else in this function runs.
  if (location.startsWith("/d/")) {
    return (
      <Suspense fallback={<RouteLoader />}>
        <AppProviders><PublicQuotePage /></AppProviders>
      </Suspense>
    );
  }
  if (location.startsWith("/s/")) {
    return (
      <Suspense fallback={<RouteLoader />}>
        <AppProviders><PublicSignPage /></AppProviders>
      </Suspense>
    );
  }

  // Initial app load (auth check) → full branded splash, shown once per session. Not inside an embedded preview
  // (the agreement page shows its export in an iframe): a splash inside a document preview is noise.
  if (isLoading) {
    return isEmbedded() ? null : <AppLoader />;
  }

  // Incomplete, OR complete on the server with the last (optional) screen still open: see lib/onboarding-finish.ts.
  const needsOnboarding = isAuthenticated && showsOnboarding(user, finishingOnboarding);

  // Landing page lives at "/" for everyone — logged-out visitors see marketing,
  // logged-in visitors see the same page with a Dashboard button in the header.
  // All authenticated app routes sit under /dashboard, /deals, /contracts, etc.
  if (!isAuthenticated) {
    return (
      <Suspense fallback={<RouteLoader />}>
        <Switch>
          {/* The homepage alone renders without AppProviders: it is what a phone measures first. */}
          <Route path="/" component={LandingPage} />
          <Route>
            <AppProviders>
              <Switch>
                <Route path="/auth" component={AuthPage} />
                {/* A visitor makes their first deal before signing up (1 Dec 2026): "Make my link" saves it and opens
                    sign-up, and the signed-in /deals/new picks it up (lib/guest-deal.ts). */}
                <Route path="/deals/new">{() => <NewDealPage guest />}</Route>
                <Route path="/forgot-password" component={ForgotPasswordPage} />
                <Route path="/reset-password" component={ResetPasswordPage} />
                {/* /pricing is intentionally NOT here — it's the in-app credit
                    purchase page, secured to logged-in users only. Public pricing
                    info lives in the LandingPage's #pricing section. */}
                <Route path="/pitch"><Redirect to="/" /></Route>
                <Route path="/terms" component={TermsPage} />
                <Route path="/privacy" component={PrivacyPage} />
                <Route path="/cookies" component={CookiePage} />
                <Route path="/refund" component={RefundPage} />
                <Route path="/invite/:token" component={AcceptInvitePage} />
                {/* Any protected/unknown route while logged out (e.g. the PWA
                    opening at its start_url /dashboard) → bounce to landing so the
                    user can log in, instead of a dead 404. */}
                <Route>
                  <Redirect to="/" />
                </Route>
              </Switch>
            </AppProviders>
          </Route>
        </Switch>
      </Suspense>
    );
  }

  if (needsOnboarding) {
    return (
      <Suspense fallback={<RouteLoader />}>
        <AppProviders>
          <Switch>
            <Route path="/onboarding" component={OnboardingPage} />
            <Route component={OnboardingPage} />
          </Switch>
        </AppProviders>
      </Suspense>
    );
  }

  const showShell = !isFullBleedRoute(location);
  // A deal made before sign-up is waiting: finish it first (Google sign-in comes back to "/").
  const home = hasGuestDeal() ? "/deals/new" : "/dashboard";

  return (
    <Suspense fallback={<RouteLoader />}>
    <AppProviders>
      <AudienceAnalytics />
      {showShell && <DesktopTopNav />}
      {/* Content sits below the desktop top bar via --dis-topnav-h
          (see .app-shell in index.css). */}
      <div className={showShell ? "app-shell" : ""}>
        <Suspense fallback={<RouteLoader />}>
          <RouteTransition location={location} disabled={!showShell}>
          <Switch>
            {/* Authenticated users hitting `/` go straight to the dashboard
                — the marketing landing page is for logged-out visitors only. */}
            <Route path="/">
              <Redirect to={home} />
            </Route>
            <Route path="/auth"><Redirect to={home} /></Route>
            <Route path="/forgot-password"><Redirect to={home} /></Route>
            <Route path="/reset-password"><Redirect to={home} /></Route>
            <Route path="/dashboard" component={DealHomePage} />
            {/* Old addresses from the retired client finder (kept on the archive/client-finder branch): an old
                bookmark or email link lands on Home instead of a 404. */}
            {["/agent/:id?", "/ai-league", "/ai-league/:bot", "/outbound", "/leads", "/leads/:id/outreach", "/leads/:id", "/wallet", "/pricing", "/admin/credits"].map((p) => (
              <Route key={p} path={p}><Redirect to="/dashboard" /></Route>
            ))}
            <Route path="/start"><Redirect to="/deals/new" /></Route>
            <Route path="/deals" component={DealsPage} />
            <Route path="/deals/new/full" component={CreateDealPage} />
            <Route path="/deals/new">{() => <NewDealPage />}</Route>
            <Route path="/deals/import" component={DealsImportPage} />
            <Route path="/deals/:id/quote" component={QuotePreviewPage} />
            <Route path="/deals/:id/edit" component={EditDealPage} />
            <Route path="/deals/:id/contract" component={ContractConfirmationPage} />
            <Route path="/deals/:id" component={DealDetailsPage} />
            <Route path="/quotations" component={QuotationsPage} />
            <Route path="/contracts" component={ContractsPage} />
            <Route path="/contracts/:id/export" component={ContractPdfPage} />
            <Route path="/contracts/:id" component={ContractDetailsPage} />
            <Route path="/invoices" component={BillingPage} />
            <Route path="/brand-invoices/new" component={BrandInvoiceNewPage} />
            <Route path="/brand-invoices/:id" component={BrandInvoiceDetailsPage} />
            <Route path="/profile" component={ProfilePage} />
            <Route path="/settings" component={SettingsPage} />
            <Route path="/invite/:token" component={AcceptInvitePage} />
            <Route path="/pitch"><Redirect to="/dashboard" /></Route>
            <Route path="/terms" component={TermsPage} />
            <Route path="/privacy" component={PrivacyPage} />
            <Route path="/cookies" component={CookiePage} />
            <Route path="/refund" component={RefundPage} />
            <Route component={NotFound} />
          </Switch>
          </RouteTransition>
        </Suspense>
      </div>
    </AppProviders>
    </Suspense>
  );
}


/** Last-resort net: an uncaught render error used to leave a white screen —
 *  fatal in a demo. Shows a reload card instead. Class component because
 *  error boundaries still cannot be hooks. */
class CrashGuard extends Component<{ children: ReactNode }, { crashed: boolean }> {
  state = { crashed: false };
  static getDerivedStateFromError() {
    return { crashed: true };
  }
  render() {
    if (!this.state.crashed) return this.props.children;
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-6">
        <div className="text-center max-w-sm">
          <p className="text-3xl mb-3" aria-hidden="true">😵</p>
          <h1 className="font-semibold text-lg mb-1">Something went wrong</h1>
          <p className="text-sm text-muted-foreground mb-5">
            Your data is safe — this screen just crashed. Reload to continue.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="h-11 px-6 rounded-xl gradient-btn text-white font-semibold"
            data-testid="button-crash-reload"
          >
            Reload
          </button>
        </div>
      </div>
    );
  }
}

/** True inside an iframe (the agreement page's PDF preview embeds the export route). */
function isEmbedded(): boolean {
  try { return typeof window !== "undefined" && window.self !== window.top; } catch { return true; }
}

/** Pages that ARE a document (formal, white): the quotation preview, the agreement export, an invoice, and the
 *  public accept / sign links. Everything else follows the person's theme (client/src/lib/theme.ts). */
const isDocumentRoute = (path: string) =>
  /^\/s\//.test(path) || /^\/contracts\/\d+\/export/.test(path) || /^\/deals\/[^/]+\/quote/.test(path) || /^\/brand-invoices\/\d+$/.test(path);

/** The client's own pages (the one link and the sign link): the person reading them is someone's client, not a
 *  DealInSec user, so no cookie question and no "install the app" prompt. Analytics stays off there. */
const isClientLinkRoute = (path: string) => /^\/(d|s)\//.test(path);

function App() {
  const [docLocation] = useLocation();
  const clientLink = isClientLinkRoute(docLocation);
  useEffect(() => { setDocumentLight(isDocumentRoute(docLocation)); }, [docLocation]);

  // Documents must print on white whatever theme the screen uses. Overriding
  // 128 CSS variables in @media print would drift; stripping the dark class
  // for the duration of the print flips the entire cascade to light at once.
  useEffect(() => {
    let wasDark = false;
    const before = () => {
      wasDark = document.documentElement.classList.contains("dark");
      if (wasDark) document.documentElement.classList.remove("dark");
    };
    const after = () => {
      if (wasDark) document.documentElement.classList.add("dark");
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen bg-background text-foreground">
        <CrashGuard>
          <Router />
        </CrashGuard>
      </div>
      {!isEmbedded() && !clientLink && <InstallPrompt />}
      {!isEmbedded() && !clientLink && <CookieBanner />}
      <DeferredToaster />
    </QueryClientProvider>
  );
}

export default App;
