/**
 * Chat with Mika about the draft itself (Outreach Studio): each line is one instruction in the person's own words —
 * "add a link to my product: https://…", "mention I can start next week", "end with a question about their site".
 * One line is one bounded rewrite on the server (the tweak endpoints), under the same costs as Improve: never a new
 * AI draft against the plan. Nothing here sends anything: the person still reads, saves and approves the result.
 * The thread lives only on this screen; the draft itself carries the state, so closing the page loses nothing.
 */
import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Loader2, SendHorizontal } from "lucide-react";
import { MikaCharacter } from "@/components/ai-league/nest-character";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { channelMessageUrl } from "@/lib/channels";
import { leadCall, leadError, messageUrl } from "@/lib/leads";
import type { StudioMessage } from "@/lib/studio";
import { cn } from "@/lib/utils";

/** The server refuses longer instructions (rewrite-prompt.ts TWEAK_MAX). */
const TWEAK_MAX = 500;

interface Line { who: "you" | "mika"; text: string; failed?: boolean }

export function TweakChat({ message: m, dirty, busy, onApplied }: {
  message: StudioMessage;
  /** Unsaved edits in the editor: Mika must work on the text the person sees, so the chat waits for a save. */
  dirty: boolean;
  busy: boolean;
  /** The text was replaced: refresh, and keep the old text so the person can put it back. */
  onApplied: (before: { subject: string; body: string }) => void;
}) {
  const isEmail = m.channel === "email";
  const [lines, setLines] = useState<Line[]>([]);
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { setLines([]); setText(""); }, [m.id]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "nearest" }); }, [lines.length]);

  const tweak = useMutation({
    mutationFn: (instruction: string) =>
      leadCall("POST", isEmail ? messageUrl(m.id, "tweak") : channelMessageUrl(m.id, "tweak"), { instruction, bodyHash: m.bodyHash }) as Promise<{ note?: string | null }>,
    onMutate: (instruction) => setLines((l) => [...l, { who: "you", text: instruction }]),
    onSuccess: (r) => {
      onApplied({ subject: m.subject ?? "", body: m.body });
      setLines((l) => [...l, { who: "mika", text: r.note?.trim() || "Done. Read the new text, then save or approve it." }]);
    },
    onError: (e) => setLines((l) => [...l, { who: "mika", text: leadError(e, "I couldn't change it. Your message is unchanged."), failed: true }]),
  });

  const blocked = dirty || busy || tweak.isPending;
  const send = () => {
    const t = text.trim();
    if (t.length < 3 || blocked) return;
    setText("");
    tweak.mutate(t);
  };

  return (
    <section className="rounded-xl border border-border/70 bg-muted/20" data-testid="studio-tweak-chat">
      <div className="flex flex-wrap items-center gap-2 px-3 py-2">
        <MikaCharacter size={20} />
        <p className="text-sm font-semibold">Ask Mika to change it</p>
        <p className="text-xs text-muted-foreground">Your words are hers to use — your link included. Nothing is sent.</p>
      </div>
      <div className="space-y-2 border-t border-border/60 px-3 py-3">
        {lines.length === 0 ? (
          <p className="text-xs text-muted-foreground" data-testid="studio-tweak-hint">
            Tell her what to change, in your own words: “Add a link to my product: https://…” · “Mention I can start next week” · “End with a question about their site”.
          </p>
        ) : (
          <div className="max-h-48 space-y-1.5 overflow-y-auto" aria-live="polite">
            {lines.map((l, i) => (
              <p key={i} className={cn("w-fit max-w-[85%] whitespace-pre-wrap rounded-lg px-2.5 py-1.5 text-sm", l.who === "you" ? "ml-auto bg-primary/10" : l.failed ? "bg-destructive/10 text-destructive" : "border border-border/60 bg-background")} data-testid={`studio-tweak-${l.who}`}>
                {l.text}
              </p>
            ))}
            {tweak.isPending && <p className="text-xs text-muted-foreground">Mika is rewriting…</p>}
            <div ref={endRef} />
          </div>
        )}
        <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <Input value={text} onChange={(e) => setText(e.target.value)} maxLength={TWEAK_MAX}
            placeholder={dirty ? "Save your changes first, so Mika works on the text you see" : "What should Mika change?"}
            disabled={blocked} aria-label="Tell Mika what to change" data-testid="studio-tweak-input" />
          <Button type="submit" size="icon" variant="secondary" className="shrink-0" disabled={blocked || text.trim().length < 3} aria-label="Send to Mika" data-testid="studio-tweak-send">
            {tweak.isPending ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <SendHorizontal className="h-4 w-4" aria-hidden />}
          </Button>
        </form>
      </div>
    </section>
  );
}
