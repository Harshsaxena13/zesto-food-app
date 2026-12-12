import { defineConfig, defaultClientConditions, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { HERO_IMAGE } from './src/features/home/sections/hero/heroImage.ts'

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
const DAY = 24 * 60 * 60

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const apiOrigin = new URL(env.VITE_API_URL || 'http://localhost:4000').origin
  // The Tauri CLI sets TAURI_ENV_PLATFORM when it runs the dev server or the build for the desktop
  // app (src-tauri). That build has no service worker or install prompt, and goes to its own folder.
  const desktop = Boolean(process.env.TAURI_ENV_PLATFORM)
  // Rules are serialised into the service worker, so they must be RegExps (a function there can't
  // see variables from this file). Matches the path and anything under it, with or without a query.
  const api = (...paths: string[]) => new RegExp(`^${escapeRegExp(apiOrigin)}(?:${paths.join('|')})(?:[/?]|$)`)

  return {
    plugins: [
      react(),
      {
        // Start the home page's largest image downloading straight away (home page only), and
        // connect to the API early.
        name: 'zesto:early-hints',
        transformIndexHtml: () => [
          // Open the connection to the API (another origin) while the app's JavaScript downloads.
          // "use-credentials": API requests carry cookies, and a preconnect is only reused by a request in the same mode.
          // (Not on desktop, where API requests go through the Tauri HTTP plugin instead of the webview.)
          ...(desktop ? [] : [{ tag: 'link', injectTo: 'head' as const, attrs: { rel: 'preconnect', href: apiOrigin, crossorigin: 'use-credentials' } }]),
          {
            tag: 'script',
            injectTo: 'head',
            children: `if (location.pathname === "/") { const l = document.createElement("link"); l.rel = "preload"; l.as = "image"; l.fetchPriority = "high"; l.imageSrcset = ${JSON.stringify(HERO_IMAGE.srcSet)}; l.imageSizes = ${JSON.stringify(HERO_IMAGE.sizes)}; l.href = ${JSON.stringify(HERO_IMAGE.src)}; document.head.append(l); }`,
          },
        ],
      },
      VitePWA({
        // The desktop app updates through the Tauri updater; its virtual:pwa-register is a no-op.
        disable: desktop,
        // The app asks before reloading into a new version (src/pwa/UpdatePrompt.tsx), so nobody
        // loses a half-filled checkout to an automatic reload.
        registerType: 'prompt',
        injectRegister: false,
        // Precaching is left to the glob below (which covers favicon.svg and the small icons). The
        // plugin's own copy of the manifest icons would list each one twice, and add the 512px ones.
        includeManifestIcons: false,
        manifest: {
          id: '/',
          name: 'Zesto',
          short_name: 'Zesto',
          description: 'Food from the best restaurants near you, delivered fast.',
          lang: 'en-IN',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          theme_color: '#FF5200',
          background_color: '#FFFAF6',
          categories: ['food', 'shopping'],
          icons: [
            { src: '/icons/pwa-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icons/pwa-512.png', sizes: '512x512', type: 'image/png' },
            { src: '/icons/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
            { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
          shortcuts: [
            { name: 'Your orders', url: '/orders', icons: [{ src: '/icons/pwa-192.png', sizes: '192x192' }] },
            { name: 'Offers', url: '/offers', icons: [{ src: '/icons/pwa-192.png', sizes: '192x192' }] },
          ],
        },
        workbox: {
          // The app shell (and the self-hosted fonts), precached: every route opens offline.
          // It's a single-page app, so every navigation gets index.html.
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          // icons.svg: unused template sprite. The 512px icons: only the OS reads them, when installing.
          globIgnores: ['icons.svg', 'icons/*-512.png'],
          navigateFallback: '/index.html',
          cleanupOutdatedCaches: true,
          // First match wins. Only GET requests are handled, so POSTs (checkout, coupons) never are.
          runtimeCaching: [
            // Personal and changing by the second: always from the network, never a saved copy.
            { urlPattern: api('/orders', '/payments'), handler: 'NetworkOnly' },
            // Restaurants and menus: show the saved copy at once, refresh it in the background.
            {
              urlPattern: api('/restaurants'),
              handler: 'StaleWhileRevalidate',
              options: { cacheName: 'api-restaurants', expiration: { maxEntries: 100, maxAgeSeconds: 7 * DAY }, cacheableResponse: { statuses: [200] } },
            },
            // The rest of the public catalogue the home page shows, so it also works offline.
            {
              urlPattern: api('/offers', '/categories', '/dishes', '/stats'),
              handler: 'StaleWhileRevalidate',
              options: { cacheName: 'api-catalogue', expiration: { maxEntries: 50, maxAgeSeconds: 7 * DAY }, cacheableResponse: { statuses: [200] } },
            },
            // Food photos. Unsplash ones load with CORS (FoodImage), so they're stored at their real
            // size; an image from a host without CORS is opaque (status 0) and counts as megabytes
            // against storage quota, hence the cap and the purge on quota errors.
            {
              urlPattern: ({ request }) => request.destination === 'image',
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'images',
                expiration: { maxEntries: 60, maxAgeSeconds: 30 * DAY, purgeOnQuotaError: true },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
          ],
        },
      }),
    ],
    resolve: {
      // Compile @zesto/shared from its TypeScript source (see its package.json exports).
      conditions: ['@zesto/source', ...defaultClientConditions],
    },
    // A constant, so the web build drops every desktop-only branch (and the Tauri packages with them).
    define: { __DESKTOP__: JSON.stringify(desktop) },
    // `tauri dev` loads the app from this exact port (src-tauri/tauri.conf.json, devUrl).
    server: { strictPort: desktop },
    clearScreen: !desktop,
    build: {
      // Never mixed up with the web build that gets deployed.
      outDir: desktop ? 'dist-desktop' : 'dist',
      rolldownOptions: {
        output: {
          codeSplitting: {
            // Everything the first screen needs (whatever the entry imports statically) goes in one chunk,
            // instead of a dozen small chunks shared with the lazy pages. Over HTTP/1.1 each extra request
            // costs a round trip; the lazy pages still load on demand and reuse this chunk.
            groups: [{ name: (id, ctx) => (isStartupModule(id, ctx) ? 'app' : null) }],
          },
        },
      },
    },
  }
})

type ModuleGraph = { getModuleInfo(id: string): { isEntry: boolean; importers: readonly string[] } | null }
const startup = new Map<string, boolean>()
/** Whether the entry reaches this module through static imports alone. */
function isStartupModule(id: string, graph: ModuleGraph, visiting = new Set<string>()): boolean {
  const known = startup.get(id)
  if (known !== undefined) return known
  if (visiting.has(id)) return false
  visiting.add(id)
  const info = graph.getModuleInfo(id)
  const result = !!info && (info.isEntry || info.importers.some((importer) => isStartupModule(importer, graph, visiting)))
  startup.set(id, result)
  return result
}
