import { z } from "zod";

/** API base URL from VITE_API_URL (validated; trailing slashes dropped). Defaults to the local server. */
export const API_URL = z
  .url({ protocol: /^https?$/, error: "VITE_API_URL must be an http(s) URL" })
  .parse(import.meta.env.VITE_API_URL ?? "http://localhost:4000")
  .replace(/\/+$/, "");
