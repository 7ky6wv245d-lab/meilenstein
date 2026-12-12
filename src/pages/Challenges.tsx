import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp, useLoad } from "../ctx";
import { ChallengeCard, ErrorBox, Spinner } from "../components/ui";
import { MapView } from "../components/MapView";
import type { Kind } from "../types";

export default function Challenges() {
  const { backend, t } = useApp();
  const nav = useNavigate();
  const [f, setF] = useState<"all" | Kind>("all");
  const { data, loading, error, reload } = useLoad(() => backend.challenges(), [backend]);
  const items = useMemo(
    () => (data ?? []).filter((c) => c.status === "published" && (f === "all" || c.kind === f)),
    [data, f],
  );
  return (
    <>
      <header className="page-head">
        <h1>{t("ch.title")}</h1>
        <p className="muted">{t("ch.sub")}</p>
      </header>
      <div className="chips" role="tablist" aria-label="Filter">
        {(["all", "run", "cleanup", "steps"] as const).map((k) => (
          <button key={k} role="tab" aria-selected={f === k} className={"chip" + (f === k ? " on" : "")} onClick={() => setF(k)}>
            {t("ch.filter." + k)}
          </button>
        ))}
      </div>
      {error ? <ErrorBox error={error} retry={reload} /> : loading ? <Spinner /> : (
        <>
          <MapView items={items} onPick={(c) => nav(`/challenges/${c.id}`)} />
          {items.length === 0 ? <p className="muted">{t("ch.none")}</p> : (
            <div className="grid">{items.map((c) => <ChallengeCard key={c.id} c={c} />)}</div>
          )}
        </>
      )}
    </>
  );
}
