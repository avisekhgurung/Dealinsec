import { describe, it, expect } from "vitest";
import { clientIp, isCloudflareIp } from "./client-ip";

describe("clientIp", () => {
  it("believes CF-Connecting-IP only from a Cloudflare peer", () => {
    expect(isCloudflareIp("104.16.1.1")).toBe(true);
    expect(isCloudflareIp("8.8.8.8")).toBe(false);
    expect(clientIp({ headers: { "cf-connecting-ip": "1.2.3.4", "x-forwarded-for": "104.16.1.1" } })).toBe("1.2.3.4");
    // Reached the server directly: the faked header is ignored, the real peer is recorded.
    expect(clientIp({ headers: { "cf-connecting-ip": "1.2.3.4", "x-forwarded-for": "9.9.9.9" } })).toBe("9.9.9.9");
  });
  it("takes the rightmost X-Forwarded-For hop, never the sender's own entries", () => {
    expect(clientIp({ headers: { "x-forwarded-for": "6.6.6.6, 5.5.5.5" } })).toBe("5.5.5.5");
    expect(clientIp({ headers: {}, ip: "::ffff:7.7.7.7" })).toBe("7.7.7.7");
    expect(clientIp({ headers: {} })).toBe("unknown");
  });
});
