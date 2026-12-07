import { lazy, Suspense, useEffect , Component, type ReactNode} from "react";
import { Switch, Route, Redirect } from "wouter";
import { ARCHIVE_COPY, CLIENT_FINDER_HIDDEN } from "@shared/flags";
import { queryClient, apiRequest } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { AppLoader, RouteLoader } from "@/components/app-loader";
import { AgentModeFab, BackToChat } from "@/components/mode-switch";
import { useUiMode } from "@/hooks/use-ui-mode";
import { useAgentModeEnabled } from "@/hooks/use-agent-mode";
import { DesktopTopNav } from "@/components/desktop-topnav";
import { InstallPrompt } from "@/components/install-prompt";
import { ConfirmProvider } from "@/components/confirm-dialog";
import { UpgradeModalProvider } from "@/components/upgrade-modal";
import { trackPageView, trackEvent } from "@/lib/analytics";
import { setAppShell, setDocumentLight } from "@/lib/theme";
import { useAudience } from "@/hooks/use-audience";
import { useLocation } from "wouter";

// Eagerly loaded — always needed for first render
import NotFound from "@/pages/not-found";
import { CookieBanner } from "@/components/cookie-banner";
import { RouteTransition } from "@/components/motion/route-transition";
import { MotionConfig } from "framer-motion";
import { showsOnboarding, useFinishingOnboarding } from "@/lib/onboarding-finish";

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
const DashboardPage           = lazy(() => import("@/pages/dashboard"));
const AgentPage               = lazy(() => import("@/pages/agent"));
const AiLeaguePage            = lazy(() => import("@/pages/ai-league"));
const DealsPage               = lazy(() => import("@/pages/deals"));
const LeadsPage               = lazy(() => import("@/pages/leads"));
const OutboundPage            = lazy(() => import("@/pages/outbound"));
const StartPage               = lazy(() => import("@/pages/start"));
const LeadDetailsPage         = lazy(() => import("@/pages/lead-details"));
const OutreachStudioPage      = lazy(() => import("@/pages/outreach-studio"));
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
const PricingPage             = lazy(() => import("@/pages/pricing"));
const PitchPage               = lazy(() => import("@/pages/pitch"));
const TermsPage               = lazy(() => import("@/pages/legal/terms"));
const PrivacyPage             = lazy(() => import("@/pages/legal/privacy"));
const CookiePage              = lazy(() => import("@/pages/legal/cookies"));
const RefundPage              = lazy(() => import("@/pages/legal/refund"));
const SettingsPage            = lazy(() => import("@/pages/settings"));
const WalletPage              = lazy(() => import("@/pages/wallet"));
const AdminCreditsPage        = lazy(() => import("@/pages/admin-credits"));
const AcceptInvitePage        = lazy(() => import("@/pages/accept-invite"));
const DealsImportPage         = lazy(() => import("@/pages/deals-import"));
const AuthPage                = lazy(() => import("@/pages/auth"));
const ForgotPasswordPage      = lazy(() => import("@/pages/forgot-password"));
const ResetPasswordPage       = lazy(() => import("@/pages/reset-password"));

// Routes where the desktop sidebar + content offset should NOT apply
// (full-bleed marketing / auth / standalone routes).
const FULL_BLEED_ROUTES = new Set([
  "/",
  "/pitch",
  "/terms",
  "/privacy",
  "/cookies",
  "/refund",
  "/onboarding",
  // The first run after onboarding: its own header, no app navigation until the first leads are found.
  "/start",
]);

/** Sets the audience every analytics event from a signed-in page carries. */
function AudienceAnalytics() {
  useAudience();
  return null;
}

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
  const storedUiMode = useUiMode();
  // Agent mode exists only where the server switches it on; a remembered "agent" preference means nothing without it.
  const agentOn = useAgentModeEnabled();
  const uiMode = agentOn === false && storedUiMode === "agent" ? "app" : storedUiMode;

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
        <PublicQuotePage />
      </Suspense>
    );
  }
  if (location.startsWith("/s/")) {
    return (
      <Suspense fallback={<RouteLoader />}>
        <PublicSignPage />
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
          <Route path="/" component={LandingPage} />
          <Route path="/auth" component={AuthPage} />
          <Route path="/forgot-password" component={ForgotPasswordPage} />
          <Route path="/reset-password" component={ResetPasswordPage} />
          {/* /pricing is intentionally NOT here — it's the in-app credit
              purchase page, secured to logged-in users only. Public pricing
              info lives in the LandingPage's #pricing section. */}
          <Route path="/pitch" component={PitchPage} />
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
      </Suspense>
    );
  }

  if (needsOnboarding) {
    return (
      <Suspense fallback={<RouteLoader />}>
        <Switch>
          <Route path="/onboarding" component={OnboardingPage} />
          <Route component={OnboardingPage} />
        </Switch>
      </Suspense>
    );
  }

  // Agent mode: the chat page owns the whole screen (no navigation bars); other pages (opened from a card)
  // keep the shell and get a one-tap way back to the chat.
  const agentFocus = uiMode === "agent" && location.startsWith("/agent");
  const showShell = !isFullBleedRoute(location) && !agentFocus;
  const home = uiMode === "agent" ? "/agent" : "/dashboard";

  return (
    <>
      <AudienceAnalytics />
      {showShell && <DesktopTopNav />}
      {/* One way into the agent on every authed workspace page (not on print/full-bleed views, nor the agent page itself) */}
      {/* Not over a coworker's chat (AI League): its composer sits where the floating button would. */}
      {showShell && agentOn === true && uiMode !== "agent" && !location.startsWith("/agent") && !location.startsWith("/ai-league/") && isAuthenticated && <AgentModeFab />}
      {showShell && uiMode === "agent" && !location.startsWith("/agent") && !location.startsWith("/ai-league/") && <BackToChat />}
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
            <Route path="/dashboard" component={CLIENT_FINDER_HIDDEN ? DealHomePage : DashboardPage} />
            {/* Hidden while Agent mode is off (The Nest is the AI surface); only a definite "off" bounces a deep link. */}
            <Route path="/agent/:id?">{agentOn === false ? <Redirect to="/dashboard" /> : <AgentPage />}</Route>
            {/* Finding clients is out of the product (shared/flags.ts CLIENT_FINDER_HIDDEN): its pages send people to
                the quick New deal, so an old bookmark or email link never opens a paid search. */}
            {CLIENT_FINDER_HIDDEN ? (
              <>
                <Route path="/ai-league"><Redirect to="/dashboard" /></Route>
                <Route path="/ai-league/:bot"><Redirect to="/dashboard" /></Route>
                <Route path="/start"><Redirect to="/deals/new" /></Route>
                <Route path="/outbound"><Redirect to="/dashboard" /></Route>
                <Route path="/leads"><Redirect to="/dashboard" /></Route>
                <Route path="/leads/:id/outreach"><Redirect to="/dashboard" /></Route>
                <Route path="/leads/:id"><Redirect to="/dashboard" /></Route>
              </>
            ) : (
              <>
                <Route path="/ai-league" component={AiLeaguePage} />
                <Route path="/ai-league/:bot" component={AiLeaguePage} />
                <Route path="/start" component={StartPage} />
                <Route path="/outbound" component={OutboundPage} />
                <Route path="/leads" component={LeadsPage} />
                <Route path="/leads/:id/outreach" component={OutreachStudioPage} />
                <Route path="/leads/:id" component={LeadDetailsPage} />
              </>
            )}
            <Route path="/deals" component={DealsPage} />
            <Route path="/deals/new/full" component={CreateDealPage} />
            <Route path="/deals/new" component={NewDealPage} />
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
            <Route path="/wallet" component={WalletPage} />
            <Route path="/admin/credits" component={AdminCreditsPage} />
            <Route path="/invite/:token" component={AcceptInvitePage} />
            <Route path="/pricing">{CLIENT_FINDER_HIDDEN ? <Redirect to="/dashboard" /> : <PricingPage />}</Route>
            <Route path="/pitch" component={PitchPage} />
            <Route path="/terms" component={TermsPage} />
            <Route path="/privacy" component={PrivacyPage} />
            <Route path="/cookies" component={CookiePage} />
            <Route path="/refund" component={RefundPage} />
            <Route component={NotFound} />
          </Switch>
          </RouteTransition>
        </Suspense>
      </div>
    </>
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
  /^\/(d|s)\//.test(path) || /^\/contracts\/\d+\/export/.test(path) || /^\/deals\/[^/]+\/quote/.test(path) || /^\/brand-invoices\/\d+$/.test(path);

function App() {
  const [docLocation] = useLocation();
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
    <MotionConfig reducedMotion="user">
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <ConfirmProvider>
          <UpgradeModalProvider>
            <div className="min-h-screen bg-background text-foreground">
              <CrashGuard>
                <Router />
              </CrashGuard>
            </div>
            {ARCHIVE_COPY && !isEmbedded() && (
              <a href="https://www.dealinsec.com" target="_blank" rel="noopener" data-testid="archive-note"
                className="fixed bottom-[76px] left-3 z-[90] max-w-[calc(100vw-24px)] rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-900 shadow-sm lg:bottom-3 print:hidden">
                Demo copy of the earlier product (26 Nov 2026) · payments off · live product: dealinsec.com
              </a>
            )}
            {!isEmbedded() && <InstallPrompt />}
            {!isEmbedded() && !ARCHIVE_COPY && <CookieBanner />}
            <Toaster />
          </UpgradeModalProvider>
        </ConfirmProvider>
      </TooltipProvider>
    </QueryClientProvider>
    </MotionConfig>
  );
}

export default App;
