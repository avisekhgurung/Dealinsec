/**
 * Chat with Mika about the draft itself (Outreach Studio): the person tells her what to change in their own words —
 * "add a link to my product: https://…", "mention I can start next week" — and Mika answers IN THE CHAT with a
 * proposed version. The draft on screen is untouched until the person clicks "Put it in the draft" on a proposal;
 * until then every new instruction refines Mika's latest proposal, so the conversation iterates freely. Approving a
 * proposal applies it through the ordinary edit (the same thing as typing it by hand), so the usual save rules hold
 * and the previous text stays one click away. Nothing here ever sends anything.
 */
import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Check, Loader2, SendHorizontal } from "lucide-react";
import { MikaCharacter } from "@/components/ai-league/nest-character";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { channelMessageUrl } from "@/lib/channels";
import { leadCall, leadError, messageUrl } from "@/lib/leads";
import type { StudioMessage } from "@/lib/studio";
import { cn } from "@/lib/utils";

/** The server refuses longer instructions (rewrite-prompt.ts TWEAK_MAX). */
const TWEAK_MAX = 500;

interface Proposal { subject: string; body: string }
interface Line { who: "you" | "mika"; text: string; proposal?: Proposal; failed?: boolean; applied?: boolean }

export function TweakChat({ message: m, dirty, busy, onApplied }: {
  message: StudioMessage;
  /** Unsaved edits in the editor: Mika must work on the text the person sees, so the chat waits for a save. */
  dirty: boolean;
  busy: boolean;
  /** A proposal went into the draft: refresh, and keep the old text so the person can put it back. */
  onApplied: (before: { subject: string; body: string }) => void;
}) {
  const isEmail = m.channel === "email";
  const [lines, setLines] = useState<Line[]>([]);
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { setLines([]); setText(""); }, [m.id]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "nearest" }); }, [lines.length]);

  // Mika's newest proposal is what the next instruction refines, and the only one that can go into the draft.
  const latest = [...lines].reverse().find((l) => l.proposal);

  const tweak = useMutation({
    mutationFn: (v: { instruction: string; base: Proposal | null }) =>
      leadCall("POST", isEmail ? messageUrl(m.id, "tweak") : channelMessageUrl(m.id, "tweak"), {
        instruction: v.instruction, bodyHash: m.bodyHash,
        ...(v.base ? { base: isEmail ? v.base : { text: v.base.body } } : {}),
      }) as Promise<{ proposal?: { subject?: string; body?: string; text?: string }; note?: string | null }>,
    onMutate: (v) => setLines((l) => [...l, { who: "you", text: v.instruction }]),
    onSuccess: (r) => {
      const p: Proposal = { subject: r.proposal?.subject ?? "", body: r.proposal?.body ?? r.proposal?.text ?? "" };
      setLines((l) => [...l, { who: "mika", text: r.note?.trim() || "Here's that version.", proposal: p }]);
    },
    onError: (e) => setLines((l) => [...l, { who: "mika", text: leadError(e, "I couldn't write that version. The draft is unchanged."), failed: true }]),
  });

  const apply = useMutation({
    mutationFn: (v: { p: Proposal; index: number }) => leadCall("PATCH", isEmail ? messageUrl(m.id) : channelMessageUrl(m.id), isEmail ? { subject: v.p.subject, body: v.p.body } : { text: v.p.body }),
    onSuccess: (_r, v) => {
      onApplied({ subject: m.subject ?? "", body: m.body });
      // The proposal is the draft now: its button goes, so it can't be "put in" twice.
      setLines((l) => [...l.map((x, i) => (i === v.index ? { ...x, applied: true } : x)), { who: "mika", text: "It's in the draft now. Read it there, save is done — approve it when you're happy." }]);
    },
    onError: (e) => setLines((l) => [...l, { who: "mika", text: leadError(e, "I couldn't put it in the draft. The draft is unchanged."), failed: true }]),
  });

  const blocked = dirty || busy || tweak.isPending || apply.isPending;
  const send = () => {
    const t = text.trim();
    if (t.length < 3 || blocked) return;
    setText("");
    tweak.mutate({ instruction: t, base: latest?.proposal ?? null });
  };

  return (
    <section className="rounded-xl border border-border/70 bg-muted/20" data-testid="studio-tweak-chat">
      <div className="flex flex-wrap items-center gap-2 px-3 py-2">
        <MikaCharacter size={20} />
        <p className="text-sm font-semibold">Ask Mika to change it</p>
        <p className="text-xs text-muted-foreground">She proposes here; the draft changes only when you approve. Nothing is sent.</p>
      </div>
      <div className="space-y-2 border-t border-border/60 px-3 py-3">
        {lines.length === 0 ? (
          <p className="text-xs text-muted-foreground" data-testid="studio-tweak-hint">
            Tell her what to change, in your own words — your link included: “Add a link to my product: https://…” · “Mention I can start next week” · “End with a question about their site”.
          </p>
        ) : (
          <div className="max-h-80 space-y-1.5 overflow-y-auto" aria-live="polite">
            {lines.map((l, i) => (
              <div key={i} className={cn("w-fit max-w-[90%] rounded-lg px-2.5 py-1.5 text-sm", l.who === "you" ? "ml-auto bg-primary/10" : l.failed ? "bg-destructive/10 text-destructive" : "border border-border/60 bg-background")} data-testid={`studio-tweak-${l.who}`}>
                <p className="whitespace-pre-wrap">{l.text}</p>
                {l.proposal && (
                  <div className={cn("mt-2 rounded-md border border-border/60 bg-muted/30 p-2", l !== latest && "opacity-60")} data-testid="studio-tweak-proposal">
                    {isEmail && l.proposal.subject && <p className="text-xs font-semibold">{l.proposal.subject}</p>}
                    <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">{l.proposal.body}</p>
                    {l === latest && !l.applied && (
                      <Button size="sm" className="mt-2" disabled={blocked} onClick={() => apply.mutate({ p: l.proposal!, index: i })} data-testid="studio-tweak-apply">
                        {apply.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <Check className="mr-1.5 h-4 w-4" aria-hidden />}Put it in the draft
                      </Button>
                    )}
                    {l === latest && !l.applied && <p className="mt-1 text-[11px] text-muted-foreground">Or keep telling her what to change — she'll rework this version.</p>}
                    {l.applied && <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground" data-testid="studio-tweak-applied"><Check className="h-3.5 w-3.5" aria-hidden />In the draft</p>}
                  </div>
                )}
              </div>
            ))}
            {tweak.isPending && <p className="text-xs text-muted-foreground">Mika is writing a version…</p>}
            <div ref={endRef} />
          </div>
        )}
        <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <Input value={text} onChange={(e) => setText(e.target.value)} maxLength={TWEAK_MAX}
            placeholder={dirty ? "Save your changes first, so Mika works on the text you see" : latest ? "What should change in her version?" : "What should Mika change?"}
            disabled={blocked} aria-label="Tell Mika what to change" data-testid="studio-tweak-input" />
          <Button type="submit" size="icon" variant="secondary" className="shrink-0" disabled={blocked || text.trim().length < 3} aria-label="Send to Mika" data-testid="studio-tweak-send">
            {tweak.isPending ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <SendHorizontal className="h-4 w-4" aria-hidden />}
          </Button>
        </form>
      </div>
    </section>
  );
}
