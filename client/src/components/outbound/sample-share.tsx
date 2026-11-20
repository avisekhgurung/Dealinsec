/**
 * "Share sample": freeze up to five ticked prospects into a public page (/sample/<token>) to attach to a message,
 * with a ready first message to copy. The page shows business facts and the proof from each site, never a person's
 * name, email or phone (shared/sample-pack.ts). Lists this workspace's recent links with how often each was opened.
 */
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Check, Copy, ExternalLink, Eye, Link2, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { leadCall, leadError } from "@/lib/leads";
import { SAMPLES_URL } from "@/lib/outbound";
import { SAMPLE_FOR_MAX, SAMPLE_MAX, SAMPLE_TITLE_MAX, defaultSampleTitle } from "@shared/sample-pack";

interface SampleView { id: number; url: string; title: string; forWhom: string | null; names: string[]; createdAt: string; views: number; lastViewedAt: string | null; revoked: boolean; message: string }

const when = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });

function CopyButton({ text, label, testId }: { text: string; label: string; testId: string }) {
  const { toast } = useToast();
  const [done, setDone] = useState(false);
  return (
    <Button size="sm" variant="outline" data-testid={testId} onClick={() => navigator.clipboard.writeText(text).then(
      () => { setDone(true); setTimeout(() => setDone(false), 1500); },
      () => toast({ title: "Couldn't copy it", description: "Select the text and copy it yourself.", variant: "destructive" }),
    )}>
      {done ? <Check className="mr-1.5 h-4 w-4" /> : <Copy className="mr-1.5 h-4 w-4" />}{done ? "Copied" : label}
    </Button>
  );
}

export function SampleShareDialog({ open, onOpenChange, prospectIds }: { open: boolean; onOpenChange: (o: boolean) => void; prospectIds: number[] }) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [forWhom, setForWhom] = useState("");
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState<SampleView | null>(null);
  const [message, setMessage] = useState("");
  const recent = useQuery<{ samples: SampleView[] }>({ queryKey: [SAMPLES_URL], enabled: open });

  const close = (o: boolean) => {
    if (busy) return;
    onOpenChange(o);
    if (!o) { setMade(null); setTitle(""); setForWhom(""); }
  };
  const create = async () => {
    setBusy(true);
    try {
      const r = await leadCall<{ sample: SampleView }>("POST", SAMPLES_URL, { prospectIds, title: title.trim() || null, forWhom: forWhom.trim() || null });
      setMade(r.sample); setMessage(r.sample.message);
      void qc.invalidateQueries({ queryKey: [SAMPLES_URL] });
    } catch (e) {
      toast({ title: "The sample wasn't made", description: leadError(e), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };
  const revoke = async (id: number) => {
    try {
      await leadCall("POST", `${SAMPLES_URL}/${id}/revoke`);
      void qc.invalidateQueries({ queryKey: [SAMPLES_URL] });
      if (made?.id === id) setMade(null);
      toast({ title: "Link switched off", description: "Anyone who opens it now sees that it's no longer shared." });
    } catch (e) {
      toast({ title: "Couldn't switch it off", description: leadError(e), variant: "destructive" });
    }
  };

  const others = (recent.data?.samples ?? []).filter((s) => s.id !== made?.id);
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg" data-testid="sample-dialog">
        <DialogHeader>
          <DialogTitle>{made ? "Your sample link is ready" : `Share a sample of ${prospectIds.length}`}</DialogTitle>
          <DialogDescription>
            {made ? "Send the link with the message below. You'll see here when it's opened."
              : "A public page anyone with the link can open: each business, the reason to reach out and the proof from its own website. Names, emails and phone numbers are never on it."}
          </DialogDescription>
        </DialogHeader>

        {!made ? (
          <div className="space-y-3">
            <label className="block space-y-1 text-sm">
              <span className="font-medium">Who is it for? <span className="font-normal text-muted-foreground">(optional)</span></span>
              <Input value={forWhom} onChange={(e) => setForWhom(e.target.value)} maxLength={SAMPLE_FOR_MAX} placeholder="e.g. Pixelcraft Studio" data-testid="sample-for" />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium">Heading <span className="font-normal text-muted-foreground">(optional)</span></span>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={SAMPLE_TITLE_MAX} placeholder={defaultSampleTitle(prospectIds.length)} data-testid="sample-title" />
            </label>
            <p className="text-xs text-muted-foreground">The page is frozen as it is now; later research doesn't change it. You can switch the link off any time.</p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => close(false)} disabled={busy}>Cancel</Button>
              <Button onClick={() => void create()} disabled={busy || !prospectIds.length || prospectIds.length > SAMPLE_MAX} data-testid="sample-create">
                {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Link2 className="mr-1.5 h-4 w-4" />}Make the link
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input readOnly value={made.url} onFocus={(e) => e.currentTarget.select()} className="font-mono text-xs" data-testid="sample-url" />
              <CopyButton text={made.url} label="Copy link" testId="sample-copy-link" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">Message to send with it</p>
              <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={6} className="text-sm" data-testid="sample-message" />
              <div className="flex flex-wrap gap-2">
                <CopyButton text={message} label="Copy message" testId="sample-copy-message" />
                <Button size="sm" variant="outline" asChild><a href={made.url} target="_blank" rel="noopener noreferrer" data-testid="sample-open"><ExternalLink className="mr-1.5 h-4 w-4" />Open the page</a></Button>
              </div>
            </div>
          </div>
        )}

        {others.length > 0 && (
          <div className="border-t pt-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Recent sample links</p>
            <ul className="space-y-2" data-testid="sample-recent">
              {others.map((s) => (
                <li key={s.id} className="flex items-start gap-2 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{s.forWhom ? `For ${s.forWhom}` : s.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">{when(s.createdAt)} · {s.names.join(", ")}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground" title={s.lastViewedAt ? `Last opened ${when(s.lastViewedAt)}` : "Not opened yet"}>
                    <Eye className="h-3.5 w-3.5" />{s.views}
                  </span>
                  {s.revoked ? <span className="shrink-0 text-xs text-muted-foreground">Off</span> : (
                    <>
                      <CopyButton text={s.url} label="Link" testId={`sample-copy-${s.id}`} />
                      <Button size="sm" variant="ghost" className="h-8 px-2 text-xs" onClick={() => void revoke(s.id)} data-testid={`sample-revoke-${s.id}`}>Switch off</Button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
