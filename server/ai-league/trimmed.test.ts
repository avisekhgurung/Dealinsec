/**
 * Two helpers, not a team (shared/flags.ts AI_TEAM_TRIMMED = true), pinned whatever the flag says today: who is
 * shown, which tasks can start, and a prompt that names only the helper that exists and the tools it was given.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("@shared/flags", async (orig) => ({ ...(await orig() as object), AI_TEAM_TRIMMED: true, CLIENT_FINDER_HIDDEN: false }));
vi.mock("../db", () => ({ db: {} }));
import { BOT_IDENTITY, SHOWN_BOTS, SHOWN_TASKS, isShownBot } from "@shared/ai-league";
import { memoryLeagueStore } from "./memory-store";
import * as svc from "./service";
import { personaPrompt } from "./chat";
import { NAV_ITEMS } from "@shared/nav-model";

const NOW = new Date("2026-11-20T10:00:00Z");
const OWNER = { id: "u1", organizationId: "org-1", orgRole: "OWNER" } as any;
let mem: ReturnType<typeof memoryLeagueStore>;
let kicks = 0;
const d = () => ({ store: mem.store, now: () => NOW, ready: async () => true, kick: () => { kicks++; }, tier: async () => "pro" as const });
beforeEach(() => { mem = memoryLeagueStore(); kicks = 0; });

describe("who is shown", () => {
  it("Nibo the Lead Finder and Mika the Message Writer; Zee is not offered", () => {
    expect(SHOWN_BOTS).toEqual(["nibo", "mika"]);
    expect(isShownBot("zee")).toBe(false);
    expect(BOT_IDENTITY.nibo.role).toBe("Lead Finder");
    expect(BOT_IDENTITY.mika.role).toBe("Message Writer");
  });
  it("neither helper's words promise a follow-up, a campaign, a teammate to ask or a send", () => {
    for (const bot of SHOWN_BOTS) {
      const text = `${BOT_IDENTITY[bot].pitch} ${BOT_IDENTITY[bot].suggestions.join(" ")}`;
      expect(text, bot).not.toMatch(/follow-up|campaign|huddle|Zee|Ask (Mika|Nibo)/i);
    }
    expect(BOT_IDENTITY.mika.pitch).toMatch(/send it yourself/);
  });
});

describe("which tasks can start", () => {
  it("one search and one batch of first messages start as before", async () => {
    expect(SHOWN_TASKS).toEqual(["nibo.find_clients", "mika.first_messages"]);
    expect(await svc.startLeagueRun(OWNER, "nibo.find_clients", { request: "10 dentists in Siliguri" }, { source: "page" }, d())).toMatchObject({ ok: true });
    expect(await svc.startLeagueRun(OWNER, "mika.first_messages", {}, { source: "page" }, d())).toMatchObject({ ok: true });
    expect(mem.runs).toHaveLength(2);
  });
  it("a briefing, a huddle and both campaigns refuse from every way in, before anything is stored or spent", async () => {
    for (const source of ["page", "chat", "schedule"] as const) {
      for (const [task, input] of [["zee.briefing", {}], ["team.huddle", { topic: "How do we land three clients this month?" }], ["mika.campaign", {}], ["nibo.campaign", {}]] as const) {
        expect(await svc.startLeagueRun(OWNER, task, input, { source }, d()), `${task} from ${source}`).toMatchObject({ ok: false, status: 409, code: "task_unavailable" });
      }
    }
    expect(mem.runs).toHaveLength(0);
    expect(kicks).toBe(0);
  });
  it("something that was never a task is still simply invalid", async () => {
    expect(await svc.startLeagueRun(OWNER, "nibo.wire_money", {}, { source: "page" }, d())).toMatchObject({ ok: false, status: 400 });
  });
});

describe("what a helper is told", () => {
  const nibo = personaPrompt("nibo", [], { now: NOW, tz: "Asia/Kolkata" });
  const mika = personaPrompt("mika", []);
  it("it is a helper, not one of three, and Zee is never named", () => {
    for (const p of [nibo, mika]) {
      expect(p).toMatch(/an AI helper inside DealInSec/);
      expect(p).not.toMatch(/three AI coworkers|AI Team|\bZee\b/);
    }
  });
  it("no tool it was not given is mentioned: no huddle, no ask_teammate, no campaign", () => {
    for (const p of [nibo, mika]) expect(p).not.toMatch(/ask_teammate|_huddle|league_nibo_campaign|league_mika_campaign|handoff_nibo_to_mika_campaign|list_campaigns|get_campaign/);
  });
  it("Nibo can hand found companies to Mika; Mika writes one first message and nothing more", () => {
    expect(nibo).toMatch(/handoff_nibo_to_mika \(/);
    expect(nibo).toMatch(/list_client_profiles/); // the saved-profile rule stays
    expect(mika).toMatch(/ONE first message per lead/);
    expect(mika).toMatch(/do not write follow-ups, run campaigns or keep track of replies/);
    expect(mika).toMatch(/get_ideal_client/); // the only source for what a message says about the sender
  });
  it("nothing is ever sent, and nothing that no longer exists is offered", () => {
    for (const p of [nibo, mika]) {
      expect(p).toMatch(/Nothing is ever sent to anyone by you or by DealInSec/);
      expect(p).toMatch(/no voice calls, team huddles, schedules or follow-up reminders/);
    }
  });
  it("the full team's prompt is still there when asked for", () => {
    const full = personaPrompt("nibo", [], undefined, false);
    expect(full).toMatch(/ask_teammate/);
    expect(full).toMatch(/league_nibo_huddle/);
  });
});

describe("what the app calls them", () => {
  it("navigation says AI Helpers, never AI Team", () => {
    const item = NAV_ITEMS.find((i) => i.key === "league")!;
    expect([item.label, item.shortLabel]).toEqual(["AI Helpers", "Helpers"]);
    expect(item.href).toBe("/ai-league"); // the address is unchanged, so old links keep working
  });
});
