/**
 * Shown when the freelancer opens their OWN client link while signed in (1 Dec 2026, server/owner-preview.ts):
 * they can tap through every step, and nothing is saved, signed, emailed or invoiced.
 */
import { Eye } from "lucide-react";

export function OwnerPreviewBanner({ clientName }: { clientName?: string }) {
  return (
    <div className="mb-4 rounded-2xl bg-sky-50 px-4 py-3 ring-1 ring-inset ring-sky-300/70" data-testid="owner-preview-banner" role="status">
      <p className="flex items-center gap-2 text-sm font-bold text-sky-900"><Eye className="h-4 w-4" /> Preview: only you see this</p>
      <p className="mt-0.5 text-xs leading-relaxed text-sky-900/80">
        This is what {clientName || "your client"} sees. You can tap every step, but nothing is saved, signed or sent.
        To try it as your client, open the link in an Incognito window or on another phone.
      </p>
    </div>
  );
}
