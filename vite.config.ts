import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";
import { VitePWA } from "vite-plugin-pwa";
import { SSR_PATH_PATTERN, swNavigationMatcher } from "./shared/ssr-paths";

export default defineConfig({
  plugins: [
    react(),
    runtimeErrorOverlay(),
    VitePWA({
      registerType: "autoUpdate",
      // Registration happens in main.tsx (registerSW) so we can poll for new
      // versions and reload open tabs — the injected script can't do that.
      injectRegister: null,
      includeAssets: ["favicon.svg", "favicon.png", "apple-touch-icon.png"],
      manifest: {
        name: "DealInSec: Find clients. Win deals. Get paid.",
        short_name: "DealInSec",
        description:
          "Find clients, close deals and get paid: prospect research with evidence, a clear pipeline, and quotations, signed agreements, invoices and payment tracking in one workspace. For small agencies, consultants and freelancers.",
        // Dark end to end (client/src/lib/theme.ts); the icons sit on this same navy.
        theme_color: "#0B1220",
        background_color: "#0B1220",
        display: "standalone",
        orientation: "portrait",
        scope: "/",
        start_url: "/dashboard",
        categories: ["business", "productivity", "finance"],
        icons: [
          // "?v=dark" so phones that installed the app with the old white icons fetch these on their next manifest check.
          { src: "/icon-192.png?v=dark", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png?v=dark", sizes: "512x512", type: "image/png" },
          { src: "/icon-maskable-512.png?v=dark", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // A new deploy takes over immediately: the fresh SW skips waiting and
        // claims every open tab, and main.tsx reloads them (safely) so no
        // device keeps running yesterday's build.
        skipWaiting: true,
        clientsClaim: true,
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
        // Server-rendered routes that live OUTSIDE the React SPA must NOT be
        // shadowed by the navigation fallback (index.html) — otherwise the SW
        // serves the SPA shell and /tools etc. render the landing page.
        navigateFallbackDenylist: [
          /^\/api\//,
          // Every top-level path Express renders itself — one list, shared
          // with the server and its tests (shared/ssr-paths.ts).
          SSR_PATH_PATTERN,
          /^\/sitemap\.xml$/,
          /^\/robots\.txt$/,
          /^\/llms\.txt$/,
          // The IndexNow key file (shared/indexnow.ts): served by Express, so a person opening it sees the key.
          /^\/[0-9a-f]{32}\.txt$/,
        ],
        runtimeCaching: [
          {
            // App shell — network first so users get fresh deploys. Exclude the
            // server-rendered pages (/tools, /blog, category pages) so the SW
            // never caches/handles them.
            // Self-contained on purpose: this function is serialised into sw.js,
            // so it must not reference anything imported here.
            urlPattern: swNavigationMatcher,
            handler: "NetworkFirst",
            options: { cacheName: "pages", networkTimeoutSeconds: 3 },
          },
          {
            // Static assets — cache first
            urlPattern: ({ request }) =>
              ["style", "script", "worker", "font"].includes(request.destination),
            handler: "StaleWhileRevalidate",
            options: { cacheName: "assets" },
          },
          {
            // ImageKit + uploaded images
            urlPattern: ({ url }) => url.hostname.includes("imagekit.io"),
            handler: "CacheFirst",
            options: {
              cacheName: "images",
              expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            // Never cache API responses (always fresh data)
            urlPattern: ({ url }) => url.pathname.startsWith("/api/"),
            handler: "NetworkOnly",
          },
        ],
      },
      devOptions: { enabled: false },
    }),
    ...(process.env.NODE_ENV !== "production" &&
    process.env.REPL_ID !== undefined
      ? [
          await import("@replit/vite-plugin-cartographer").then((m) =>
            m.cartographer(),
          ),
          await import("@replit/vite-plugin-dev-banner").then((m) =>
            m.devBanner(),
          ),
        ]
      : []),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
    // .vite/manifest.json: which files each page needs. The server reads it to tell a browser opening "/" to fetch the
    // homepage's chunks at once, alongside the main script, instead of only after it has run (server/static.ts
    // landingPreloadTags). express.static ignores dot-folders, so the manifest itself is never served.
    manifest: true,
    // Split vendor libraries into separate cached chunks
    rollupOptions: {
      output: {
        manualChunks: {
          // React core — cached across all page navigations
          "vendor-react": ["react", "react-dom"],
          // Routing + data fetching — used on every page
          "vendor-query": ["@tanstack/react-query", "wouter"],
          // Lucide icons together (~8 KB compressed): left alone, each icon shared by two pages became its own tiny file
          // (16 on the homepage), and on a phone every extra request costs a round trip.
          "vendor-icons": ["lucide-react"],
          // NOT grouped on purpose: Radix, the form libraries (react-hook-form, zod) and react-icons. A named group
          // loads whole wherever any one member is used, so the homepage's single button (Radix Slot) used to pull
          // dialog/select/menu/toast/tooltip, and an eager zod import pulled react-hook-form: ~340 KB of script a
          // first-time visitor's phone ran before the page could respond. Left to Rollup, each page loads only what
          // it uses, and pieces shared by many pages still land in shared chunks.
          // Tiny utilities every page uses: in their own chunk, so cn()'s clsx can never be hoisted
          // into a heavy vendor chunk (it once landed in vendor-charts, which then loaded on EVERY page).
          "vendor-utils": ["clsx", "tailwind-merge"],
          // Charts — only used in billing/analytics pages
          "vendor-charts": ["recharts"],
        },
      },
    },
  },
  server: {
    fs: {
      strict: true,
      deny: ["**/.*"],
    },
  },
});
