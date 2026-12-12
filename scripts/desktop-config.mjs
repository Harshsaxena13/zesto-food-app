#!/usr/bin/env node
// Writes src-tauri/tauri.generated.conf.json, the part of the desktop app's Tauri config that depends
// on where its API lives. `npm run desktop:dev` / `desktop:build` (and the release workflow) pass it
// to the Tauri CLI with --config, on top of src-tauri/tauri.conf.json:
//
//  - the "api" capability: the HTTP plugin may reach VITE_API_URL's origin, and nothing else;
//  - the CSP's connect-src, plus that origin (live order updates connect to it directly);
//  - the version: ZESTO_VERSION (the release tag, v1.2.3) when set, else tauri.conf.json's;
//  - Windows code signing, when WINDOWS_CERTIFICATE_THUMBPRINT is set (the workflow imports the certificate).
//
// Usage: node scripts/desktop-config.mjs dev|build
// VITE_API_URL comes from the environment or, like Vite, from .env files (development or production mode).
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";

const fail = (message) => {
  console.error(`desktop-config: ${message}`);
  process.exit(1);
};

const target = process.argv[2];
if (target !== "dev" && target !== "build") fail("usage: node scripts/desktop-config.mjs dev|build");

const root = fileURLToPath(new URL("..", import.meta.url));
const configPath = fileURLToPath(new URL("../src-tauri/tauri.conf.json", import.meta.url));
const outPath = fileURLToPath(new URL("../src-tauri/tauri.generated.conf.json", import.meta.url));

// ── The API ──
const env = loadEnv(target === "dev" ? "development" : "production", root, "VITE_");
const rawApi = env.VITE_API_URL || (target === "dev" ? "http://localhost:4000" : "");
if (!rawApi) fail("set VITE_API_URL to the hosted API (for example https://api.zesto.example) to build the desktop app.");
let api;
try {
  api = new URL(rawApi);
} catch {
  fail(`VITE_API_URL isn't a URL: ${rawApi}`);
}
const local = api.hostname === "localhost" || api.hostname === "127.0.0.1";
if (api.protocol !== "https:" && !(api.protocol === "http:" && local)) {
  fail(`VITE_API_URL must use https (plain http only for localhost): ${rawApi}`);
}
const origin = api.origin;
const socketOrigin = origin.replace(/^http/, "ws"); // https → wss, http → ws

// ── The version ──
const base = JSON.parse(readFileSync(configPath, "utf8"));
const tag = process.env.ZESTO_VERSION?.replace(/^v/, "");
if (tag !== undefined && !/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(tag)) {
  fail(`ZESTO_VERSION must look like v1.2.3 (got ${process.env.ZESTO_VERSION})`);
}
const version = tag ?? base.version;

// ── The generated config ──
const connectSrc = `${base.app.security.csp["connect-src"]} ${origin} ${socketOrigin}`;
const thumbprint = process.env.WINDOWS_CERTIFICATE_THUMBPRINT?.trim();
const generated = {
  version,
  app: {
    security: {
      csp: { "connect-src": connectSrc },
      capabilities: [
        "desktop",
        {
          identifier: "api",
          description: `Lets the window call the Zesto API at ${origin} through the HTTP plugin, and no other address.`,
          windows: ["main"],
          permissions: [{ identifier: "http:default", allow: [{ url: `${origin}/*` }] }],
        },
      ],
    },
  },
  ...(thumbprint ? { bundle: { windows: { certificateThumbprint: thumbprint } } } : {}),
};

writeFileSync(outPath, `${JSON.stringify(generated, null, 2)}\n`);
console.log(`desktop-config: Zesto ${version}, API ${origin}${thumbprint ? ", Windows signing on" : ""}`);
