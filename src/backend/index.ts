import type { Backend } from "../types";
import { demoBackend } from "./demo";
import { makeSupabaseBackend } from "./supabase";

export function createBackend(): Backend {
  const cfg = window.MS_CONFIG ?? {};
  const url = (cfg.url ?? "").trim();
  const key = (cfg.key ?? "").trim();
  if (url && key) {
    try {
      return makeSupabaseBackend(url, key, !!cfg.google);
    } catch (e) {
      console.error("Supabase init failed, falling back to demo mode", e);
    }
  }
  return demoBackend;
}
