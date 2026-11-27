/**
 * The real IP of whoever sent a request. One copy for every route that records or rate-limits by IP, above all the
 * agreement signature's audit record.
 *
 * nginx on the VPS appends the address it was connected from to X-Forwarded-For ($proxy_add_x_forwarded_for), so the
 * RIGHTMOST entry is the true network peer; everything left of it was written by the sender and can be faked.
 * CF-Connecting-IP is believed only when that peer is Cloudflare itself (28 Nov 2026 audit: it was read first from
 * anyone, so a signer reaching the server directly could put any IP into the signed record).
 *
 * Cloudflare's published ranges, https://www.cloudflare.com/ips/ (they change rarely; a missing range only means the
 * Cloudflare edge's own IP is recorded, never a faked one).
 */
import { BlockList, isIP } from "net";

const CLOUDFLARE_V4 = [
  "173.245.48.0/20", "103.21.244.0/22", "103.22.200.0/22", "103.31.4.0/22", "141.101.64.0/18", "108.162.192.0/18",
  "190.93.240.0/20", "188.114.96.0/20", "197.234.240.0/22", "198.41.128.0/17", "162.158.0.0/15", "104.16.0.0/13",
  "104.24.0.0/14", "172.64.0.0/13", "131.0.72.0/22",
];
const CLOUDFLARE_V6 = ["2400:cb00::/32", "2606:4700::/32", "2803:f800::/32", "2405:b500::/32", "2405:8100::/32", "2a06:98c0::/29", "2c0f:f248::/32"];

const cloudflare = new BlockList();
for (const r of CLOUDFLARE_V4) { const [a, p] = r.split("/"); cloudflare.addSubnet(a, Number(p), "ipv4"); }
for (const r of CLOUDFLARE_V6) { const [a, p] = r.split("/"); cloudflare.addSubnet(a, Number(p), "ipv6"); }

const bare = (ip: string) => ip.trim().replace(/^::ffff:/i, "");

export function isCloudflareIp(ip: string): boolean {
  const a = bare(ip);
  const v = isIP(a);
  return v === 4 ? cloudflare.check(a, "ipv4") : v === 6 ? cloudflare.check(a, "ipv6") : false;
}

export function clientIp(req: { headers: Record<string, unknown>; ip?: string; socket?: { remoteAddress?: string } }): string {
  const xff = String(req.headers["x-forwarded-for"] || "").split(",").map((s) => s.trim()).filter(Boolean);
  const peer = bare(xff.length ? xff[xff.length - 1] : req.ip || req.socket?.remoteAddress || "");
  const cf = String(req.headers["cf-connecting-ip"] || "").trim();
  if (cf && peer && isCloudflareIp(peer) && isIP(bare(cf))) return bare(cf);
  return peer || "unknown";
}
