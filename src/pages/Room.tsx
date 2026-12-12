import { useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useApp, useLoad } from "../ctx";
import type { Challenge } from "../types";
import { Avatar } from "../lib/personas";
import { Bar, DragJoin, ErrorBox, KindBadge, Ring, Spinner } from "../components/ui";
import { ArtImg, KindGlyph } from "../components/Art";
import { parseActivityFile, type ParsedActivity } from "../lib/activity";
import { MapView } from "../components/MapView";
import { berlinToday as _bt, CAP, QUICK, addDays, berlinToday, desc, fmtAmount, fmtDate, fmtNum, phaseOf, timeAgo, title, unitOf } from "../lib/util";


function ImportBox({ c, onDone }: { c: Challenge; onDone: () => Promise<void> }) {
  const { backend, t, lang, toast, errText } = useApp();
  const [act, setAct] = useState<ParsedActivity | null>(null);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const inRange = act ? act.day >= c.startsOn && act.day <= c.endsOn && act.day <= _bt() : false;
  async function pick(f: File | undefined) {
    setAct(null);
    if (!f) return;
    try { setAct(await parseActivityFile(f)); } catch (e) { toast(errText(e), "err"); if (ref.current) ref.current.value = ""; }
  }
  async function add() {
    if (!act || busy) return;
    setBusy(true);
    try {
      await backend.importActivity(c.id, act.km, act.day, act.fingerprint);
      toast(t("imp.added", { km: fmtNum(act.km, lang, 2) }));
      setAct(null);
      if (ref.current) ref.current.value = "";
      await onDone();
    } catch (e) { toast(errText(e), "err"); } finally { setBusy(false); }
  }
  return (
    <div className="import-box stack">
      <h3>{t("imp.title")}</h3>
      <p className="small muted">{t("imp.sub")}</p>
      <input ref={ref} id={"imp-" + c.id} type="file" accept=".gpx,.tcx,application/gpx+xml,application/xml,text/xml" className="sr" onChange={(e) => pick(e.target.files?.[0])} />
      <label htmlFor={"imp-" + c.id} className="btn ghost sm">{t("imp.pick")}</label>
      {act && (
        <div className="import-found">
          <strong>{t("imp.found", { km: fmtNum(act.km, lang, 2), d: fmtDate(act.day) })}</strong>
          {act.skippedJumps > 0 && <span className="small muted">{t("imp.jumps", { n: act.skippedJumps })}</span>}
          {inRange ? <button className="btn" disabled={busy} onClick={add}>{t("imp.add")}</button>
            : <span className="small muted">{t("imp.outside", { a: fmtDate(c.startsOn), b: fmtDate(c.endsOn) })}</span>}
        </div>
      )}
    </div>
  );
}

export default function Room() {
  const { id } = useParams();
  const cid = Number(id);
  const { backend, t, lang, profile, joined, progress, reloadMine, toast, errText, openAuth } = useApp();
  const chs = useLoad(() => backend.challenges(), [backend]);
  const parts = useLoad(() => backend.participants(cid), [backend, cid]);
  const certs = useLoad(() => backend.myCertificates(), [backend, profile?.id]);
  const wall = useLoad(() => backend.feed(), [backend, profile?.id]);
  const nav = useNavigate();
  const [lastLog, setLastLog] = useState<number | null>(null);
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);

  if (chs.loading) return <Spinner />;
  if (chs.error) return <ErrorBox error={chs.error} retry={chs.reload} />;
  const c = (chs.data ?? []).find((x) => x.id === cid);
  if (!c) return (
    <div className="card">
      <p>{t("ch.notfound")}</p>
      <Link className="btn ghost" to="/challenges">{t("ch.back")}</Link>
    </div>
  );

  const phase = phaseOf(c);
  const isIn = joined.includes(c.id);
  const mine = progress[c.id] ?? 0;
  const reached = mine >= c.goal;
  const haveCert = (certs.data ?? []).some((x) => x.challengeId === c.id);
  const canLog = isIn && phase === "active";

  async function refresh() {
    await reloadMine();
    chs.reload();
    parts.reload();
    certs.reload();
  }
  async function join() {
    if (!profile) { openAuth("signup"); return; }
    try { await backend.join(c!.id); await refresh(); } catch (e) { toast(errText(e), "err"); }
  }
  async function leave() {
    try { await backend.leave(c!.id); await refresh(); } catch (e) { toast(errText(e), "err"); }
  }
  async function log(v: number) {
    if (busy) return;
    if (!(v > 0) || v > CAP[c!.kind]) { toast(t("err.invalid_amount"), "err"); return; }
    setBusy(true);
    try {
      await backend.logProgress(c!.id, v);
      toast(t("room.logged", { v: fmtAmount(c!.kind, v, lang) }));
      setCustom("");
      setLastLog(v);
      await refresh();
    } catch (e) { toast(errText(e), "err"); } finally { setBusy(false); }
  }
  async function claim() {
    setBusy(true);
    try {
      const r = await backend.claimCertificate(c!.id);
      toast(t(r.voucher ? "room.claimed.voucher" : "room.claimed"));
      await refresh();
    } catch (e) { toast(errText(e), "err"); } finally { setBusy(false); }
  }

  const joinBlock = isIn ? (
    <div className="joined-note"><span className="dot" /> {t("join.done")} <button className="link" onClick={leave}>{t("join.leave")}</button></div>
  ) : phase === "done" ? (
    <p className="muted">{t("join.over")}</p>
  ) : !profile ? (
    <button className="btn" onClick={() => openAuth("signup")}>{t("join.signin")}</button>
  ) : (
    <>
      <DragJoin label={t("join.drag")} onJoin={join} />
      {phase === "upcoming" && <p className="small muted">{t("join.upcoming", { d: fmtDate(c.startsOn) })}</p>}
    </>
  );

  return (
    <>
      <p><Link className="link" to="/challenges">← {t("ch.back")}</Link></p>
      <div className="room-banner">
        <ArtImg kind={c.kind} seed={c.id} />
        <span className="glyph"><KindGlyph kind={c.kind} size={44} /></span>
      </div>
      <header className="room-head">
        <div>
          <div className="row gap"><KindBadge kind={c.kind} /><span className={"phase ph-" + phase}>{t("ch.phase." + phase)}</span></div>
          <h1>{title(c, lang)}</h1>
          <p className="lead">{desc(c, lang)}</p>
          <p className="small muted">{c.place} · {t("ch.dates", { a: fmtDate(c.startsOn), b: fmtDate(c.endsOn) })} · {t("ch.goal", { v: fmtAmount(c.kind, c.goal, lang) })}</p>
          <p className="small muted">{t("ch.participants", { n: fmtNum(c.participants, lang) })} · {t("ch.total", { v: fmtAmount(c.kind, c.total, lang) })}</p>
          <div className="join-zone">{joinBlock}</div>
        </div>
        <div className="room-map"><MapView items={[c]} single height={260} /></div>
      </header>

      {isIn && (
        <section className="card progress-card">
          <h2>{t("room.progress")}</h2>
          <div className="progress-grid">
            <Ring value={mine} goal={c.goal} label={`${fmtAmount(c.kind, mine, lang)} ${t("room.of", { v: fmtAmount(c.kind, c.goal, lang) })}`} />
            <div className="stack">
              <p className="big-num">{fmtAmount(c.kind, mine, lang)} <span className="muted small">{t("room.of", { v: fmtAmount(c.kind, c.goal, lang) })}</span></p>
              <Bar value={mine} max={c.goal} />
              {reached && (
                <div className="claim">
                  <p>{t("room.goalmsg")}</p>
                  {haveCert ? <Link className="btn" to="/rewards">{t("room.haveCert")}</Link> : <button className="btn" onClick={claim} disabled={busy}>{t("room.claim")}</button>}
                </div>
              )}
              {canLog ? (
                <div className="stack">
                  <h3>{t("room.log")}</h3>
                  <div className="row gap wrap">
                    {QUICK[c.kind].map((v) => (
                      <button key={v} className="btn ghost" disabled={busy} onClick={() => log(v)}>+ {fmtNum(v, lang, 1)} {unitOf(c.kind, lang)}</button>
                    ))}
                  </div>
                  <form className="row gap wrap" onSubmit={(e) => { e.preventDefault(); log(Number(custom.replace(",", "."))); }}>
                    <label className="grow">
                      <span className="sr">{t("room.custom")}</span>
                      <input inputMode="decimal" placeholder={`${t("room.custom")} (${unitOf(c.kind, lang)})`} value={custom} onChange={(e) => setCustom(e.target.value)} />
                    </label>
                    <button className="btn" disabled={busy || !custom}>{t("room.add")}</button>
                  </form>
                  {lastLog !== null && (
                    <button className="btn ghost sm share-btn" onClick={() => nav(`/community?challenge=${c.id}&km=${c.kind === "steps" ? "" : lastLog}&text=${encodeURIComponent(t("room.share.text", { v: fmtAmount(c.kind, lastLog, lang), c: title(c, lang) }))}`)}>
                      ↗ {t("room.share")}
                    </button>
                  )}
                  {c.kind === "run" && <ImportBox c={c} onDone={refresh} />}
                  <p className="small muted">{fmtDate(berlinToday())} · max. {fmtNum(CAP[c.kind], lang)} {unitOf(c.kind, lang)}</p>
                </div>
              ) : phase === "upcoming" ? <p className="muted">{t("join.upcoming", { d: fmtDate(addDays(c.startsOn, 0)) })}</p> : null}
            </div>
          </div>
        </section>
      )}
      {!isIn && phase !== "done" && <p className="muted">{t("room.joinfirst")}</p>}

      <section className="section">
        <div className="row between">
          <h2>{t("room.wall")}</h2>
          <Link className="link" to={`/community?challenge=${c.id}`}>{t("home.community.all")}</Link>
        </div>
        {wall.loading ? <Spinner /> : (() => {
          const ps = (wall.data ?? []).filter((p) => p.challengeId === c.id).slice(0, 3);
          return ps.length === 0 ? (
            <p className="muted">{t("room.wall.empty")} <Link className="link" to={`/community?challenge=${c.id}`}>{t("room.wall.cta")}</Link></p>
          ) : (
            <div className="grid">{ps.map((p) => (
              <Link key={p.id} to={`/community?challenge=${c.id}`} className="card mini-post">
                <div className="post-head"><Avatar i={p.avatar} size={30} /><div><strong>{p.nickname}</strong><div className="small muted">{timeAgo(p.createdAt, lang)}</div></div></div>
                <p className="clamp">{p.body}</p>
              </Link>
            ))}</div>
          );
        })()}
      </section>

      <section className="section">
        <h2>{t("room.leaderboard")}</h2>
        {parts.loading ? <Spinner /> : parts.error ? <ErrorBox error={parts.error} retry={parts.reload} /> : (parts.data ?? []).length === 0 ? (
          <p className="muted">{t("room.noone")}</p>
        ) : (
          <ol className="board">
            {(parts.data ?? []).slice(0, 20).map((p, i) => (
              <li key={p.nickname} className={p.nickname === profile?.nickname ? "me" : ""}>
                <span className="rank">{i + 1}</span>
                <Avatar i={p.avatar} size={34} />
                <span className="grow">{p.nickname}</span>
                <strong>{fmtAmount(c.kind, p.amount, lang)}</strong>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
