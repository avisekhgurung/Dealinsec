/**
 * Everything every page EXCEPT the public homepage needs around it: framer-motion's reduced-motion setting, Radix
 * tooltips, the confirm dialog and the link-credits purchase dialog, plus the signed-in desktop nav and the audience
 * tag for analytics.
 *
 * It is its own lazy chunk on purpose (App.tsx). The homepage is the page phones and search engines measure; loading
 * this for it meant framer-motion, the Radix dialog/menu/popover/tooltip stack and the form libraries all ran before
 * a visitor's first screen could respond (Lighthouse mobile "Total Blocking Time" ~580 ms, score in the 80s). Any
 * route that renders without this wrapper must not use Tooltip, useConfirm, useLinkCredits or framer-motion's
 * reduced-motion default; shared/landing-perf.test.ts guards the homepage.
 */
import type { ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ConfirmProvider } from "@/components/confirm-dialog";
import { LinkCreditsProvider } from "@/components/link-credits";
import { useAudience } from "@/hooks/use-audience";

export default function AppProviders({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider>
        <ConfirmProvider>
          <LinkCreditsProvider>{children}</LinkCreditsProvider>
        </ConfirmProvider>
      </TooltipProvider>
    </MotionConfig>
  );
}

/** Sets the audience every analytics event from a signed-in page carries. */
export function AudienceAnalytics() {
  useAudience();
  return null;
}

export { DesktopTopNav } from "@/components/desktop-topnav";
