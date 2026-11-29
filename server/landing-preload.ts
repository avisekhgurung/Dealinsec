/**
 * The homepage's own code is a lazy chunk (client/src/App.tsx), so a browser only learns it needs it after the main
 * script has downloaded and run: page → main script → homepage chunks, three round trips before the hero can paint.
 * On "/" alone the server adds <link rel="modulepreload"> for the homepage chunk and everything it imports, read from
 * the build's manifest (vite.config.ts `manifest: true`), so they download alongside the main script. Other routes get
 * the bare shell: a signed-in person opening /dashboard never downloads the marketing page.
 */
import fs from "fs";
import path from "path";

interface ManifestChunk {
  file: string;
  src?: string;
  imports?: string[];
}
export type ViteManifest = Record<string, ManifestChunk>;

export const LANDING_ENTRY = "src/pages/landing.tsx";

/** modulepreload tags for `entry` and its static imports, skipping any file `html` already references. */
export function landingPreloadTags(manifest: ViteManifest, html: string, entry: string = LANDING_ENTRY): string {
  if (!manifest[entry]) return "";
  const seen = new Set<string>();
  const files: string[] = [];
  const walk = (key: string) => {
    if (seen.has(key)) return;
    seen.add(key);
    const chunk = manifest[key];
    if (!chunk) return;
    if (chunk.file.endsWith(".js") && !html.includes(`/${chunk.file}`)) files.push(chunk.file);
    for (const dep of chunk.imports ?? []) walk(dep);
  };
  walk(entry);
  return files.map((f) => `<link rel="modulepreload" crossorigin href="/${f}">`).join("");
}

/** `html` with the homepage chunk preloads just before </head>; unchanged when the manifest is missing or unreadable. */
export function withLandingPreloads(html: string, distPath: string): string {
  let manifest: ViteManifest;
  try {
    manifest = JSON.parse(fs.readFileSync(path.join(distPath, ".vite", "manifest.json"), "utf8"));
  } catch {
    return html;
  }
  const tags = landingPreloadTags(manifest, html);
  return tags && html.includes("</head>") ? html.replace("</head>", `${tags}</head>`) : html;
}
