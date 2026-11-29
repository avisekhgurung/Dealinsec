import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { INDEXNOW_KEY, INDEXNOW_KEY_PATH } from "./indexnow";

describe("IndexNow key", () => {
  it("is a key the protocol accepts (8–128 of a-z A-Z 0-9 -)", () => {
    expect(INDEXNOW_KEY).toMatch(/^[0-9a-f]{32}$/);
    expect(INDEXNOW_KEY_PATH).toBe(`/${INDEXNOW_KEY}.txt`);
  });

  it("is the one deploy.sh reads, so submissions name the file the site serves", () => {
    const src = readFileSync("shared/indexnow.ts", "utf8");
    // deploy.sh pulls the key out with this exact sed pattern; keep the declaration on one line in this shape.
    expect(src).toMatch(new RegExp(`^export const INDEXNOW_KEY = "${INDEXNOW_KEY}";$`, "m"));
    expect(readFileSync("script/deploy.sh", "utf8")).toContain('export const INDEXNOW_KEY = "');
  });

  it("is let through by the service worker, so a person opening it sees the key, not the app", () => {
    expect(readFileSync("vite.config.ts", "utf8")).toContain("/^\\/[0-9a-f]{32}\\.txt$/");
    expect(/^\/[0-9a-f]{32}\.txt$/.test(INDEXNOW_KEY_PATH)).toBe(true);
  });
});
