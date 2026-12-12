import { useApp, useLoad } from "../ctx";
import { levelOf, points } from "./util";

/** The member's real level, derived from logged progress across all challenges. */
export function useLevel() {
  const { backend, progress, profile } = useApp();
  const chs = useLoad(() => backend.challenges(), [backend, profile?.id]);
  let km = 0, steps = 0, kg = 0;
  (chs.data ?? []).forEach((c) => {
    const v = progress[c.id] ?? 0;
    if (c.kind === "run") km += v; else if (c.kind === "steps") steps += v; else kg += v;
  });
  const pts = points(km, steps, kg);
  return { pts, ...levelOf(pts), km, steps, kg };
}
