import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useApp, useLoad } from "../ctx";
import { Avatar } from "../lib/personas";
import { Bar, ErrorBox, Spinner } from "../components/ui";
import { timeAgo, title, fmtNum } from "../lib/util";
import type { Kind, Post } from "../types";

export default function Community() {
  const { backend, t, lang, profile, openAuth, toast, errText } = useApp();
  const feed = useLoad(() => backend.feed(), [backend, profile?.id]);
  const chs = useLoad(() => backend.challenges(), [backend]);
  const props = useLoad(() => backend.proposals(), [backend, profile?.id]);
  const [body, setBody] = useState("");
  const [km, setKm] = useState("");
  const [ch, setCh] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [sp, setSp] = useSearchParams();
  const filter = sp.get("challenge") ?? "";
  const [prefilled, setPrefilled] = useState(false);
  useEffect(() => {
    const txt = sp.get("text");
    if (txt) {
      setBody(txt.slice(0, 500));
      const k = Number((sp.get("km") ?? "").replace(",", "."));
      if (k > 0 && k <= 500) setKm(String(k));
      setPrefilled(true);
      const n = new URLSearchParams(sp); n.delete("text"); n.delete("km"); setSp(n, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (filter) setCh(filter); }, [filter]);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pk, setPk] = useState<Kind>("cleanup");
  const [pt, setPt] = useState("");
  const [pd, setPd] = useState("");
  const [pp, setPp] = useState("");

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return openAuth("signin");
    const b = body.trim();
    if (!b) return;
    const d = km ? Number(km.replace(",", ".")) : null;
    if (d !== null && !(d > 0 && d <= 500)) return toast(t("err.invalid_amount"), "err");
    setBusy(true);
    try {
      await backend.createPost({ body: b, challengeId: ch ? Number(ch) : null, distanceKm: d, photo });
      setBody(""); setKm(""); setCh(""); setPhoto(null);
      if (fileRef.current) fileRef.current.value = "";
      feed.reload();
    } catch (ex) { toast(errText(ex), "err"); } finally { setBusy(false); }
  }
  async function kudos(p: Post) {
    if (!profile) return openAuth("signin");
    try { await backend.toggleKudos(p.id); feed.reload(); } catch (ex) { toast(errText(ex), "err"); }
  }
  async function flag(p: Post) {
    if (!profile) return openAuth("signin");
    const reason = window.prompt(t("com.flag.ask"));
    if (reason === null) return;
    try { await backend.flagPost(p.id, reason.slice(0, 200)); toast(t("com.flagged")); } catch (ex) { toast(errText(ex), "err"); }
  }
  async function del(p: Post) {
    if (!window.confirm(t("com.delete.ask"))) return;
    try { await backend.deletePost(p); feed.reload(); } catch (ex) { toast(errText(ex), "err"); }
  }
  async function propose(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return openAuth("signin");
    if (pt.trim().length < 3) return toast(t("err.fields"), "err");
    try {
      await backend.createProposal({ kind: pk, title: pt.trim(), description: pd.trim(), place: pp.trim() });
      setPt(""); setPd(""); setPp("");
      props.reload();
    } catch (ex) { toast(errText(ex), "err"); }
  }
  async function support(id: number) {
    if (!profile) return openAuth("signin");
    try { await backend.toggleSupport(id); props.reload(); } catch (ex) { toast(errText(ex), "err"); }
  }
  const chName = (id: number | null) => {
    const c = (chs.data ?? []).find((x) => x.id === id);
    return c ? title(c, lang) : null;
  };

  return (
    <>
      <header className="page-head">
        <h1>{t("com.title")}</h1>
        <p className="muted">{t("com.sub")}</p>
      </header>
      <div className="two-col">
        <div>
          {profile ? (
            <form className="card stack" onSubmit={send}>
              <label className="sr" htmlFor="post-body">{t("com.post.ph")}</label>
              <textarea id="post-body" rows={3} maxLength={500} placeholder={t("com.post.ph")} value={body} onChange={(e) => setBody(e.target.value)} />
              <div className="row gap wrap">
                <label className="grow">{t("com.post.km")}
                  <input inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value)} />
                </label>
                <label className="grow">{t("com.post.ch")}
                  <select value={ch} onChange={(e) => setCh(e.target.value)}>
                    <option value="">{t("com.post.none")}</option>
                    {(chs.data ?? []).filter((c) => c.status === "published").map((c) => <option key={c.id} value={c.id}>{title(c, lang)}</option>)}
                  </select>
                </label>
              </div>
              <div className="row gap wrap between">
                <div className="row gap">
                  <input ref={fileRef} id="post-photo" type="file" accept="image/jpeg,image/png,image/webp" className="sr"
                    onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
                  <label htmlFor="post-photo" className="btn ghost sm">{t("com.post.photo")}{photo ? `: ${photo.name.slice(0, 18)}` : ""}</label>
                  {photo && <button type="button" className="link" onClick={() => { setPhoto(null); if (fileRef.current) fileRef.current.value = ""; }}>{t("com.post.removePhoto")}</button>}
                </div>
                <button className="btn" disabled={busy || !body.trim()}>{t("com.post.send")}</button>
              </div>
              <p className="small muted">{t("com.post.hint")}</p>
            </form>
          ) : (
            <div className="card"><button className="btn ghost" onClick={() => openAuth("signin")}>{t("com.post.signin")}</button></div>
          )}

          {prefilled && <p className="small muted">{t("com.prefill")}</p>}
          <div className="chips" role="group" aria-label={t("com.filter")}>
            <button className={"chip" + (!filter ? " on" : "")} onClick={() => { const n = new URLSearchParams(sp); n.delete("challenge"); setSp(n); }}>{t("com.filter.all")}</button>
            {(chs.data ?? []).filter((c) => c.status === "published").map((c) => (
              <button key={c.id} className={"chip" + (filter === String(c.id) ? " on" : "")} onClick={() => { const n = new URLSearchParams(sp); n.set("challenge", String(c.id)); setSp(n); }}>{title(c, lang)}</button>
            ))}
          </div>
          {feed.loading ? <Spinner /> : feed.error ? <ErrorBox error={feed.error} retry={feed.reload} /> : (feed.data ?? []).length === 0 ? (
            <p className="muted">{t("com.empty")}</p>
          ) : (
            <ul className="feed">
              {(feed.data ?? []).filter((p) => !filter || String(p.challengeId) === filter).map((p) => (
                <li key={p.id} className="card post">
                  <div className="post-head">
                    <Avatar i={p.avatar} size={38} />
                    <div className="grow">
                      <strong>{p.nickname}</strong>
                      <div className="small muted">{timeAgo(p.createdAt, lang)}{p.challengeId && chName(p.challengeId) ? ` · ${chName(p.challengeId)}` : ""}{p.distanceKm ? ` · ${fmtNum(p.distanceKm, lang, 1)} km` : ""}</div>
                    </div>
                  </div>
                  <p className="post-body">{p.body}</p>
                  {p.challengeId && chName(p.challengeId) && <Link className="link small" to={`/challenges/${p.challengeId}`}>→ {t("com.to.room")}: {chName(p.challengeId)}</Link>}
                  {p.photoUrl && <img className="post-photo" src={p.photoUrl} alt="" loading="lazy" />}
                  <div className="row gap">
                    <button className={"btn ghost sm" + (p.kudoed ? " on" : "")} aria-pressed={p.kudoed} onClick={() => kudos(p)}>♥ {t("com.kudos")} {p.kudos}</button>
                    {p.mine ? <button className="link" onClick={() => del(p)}>{t("com.delete")}</button> : <button className="link" onClick={() => flag(p)}>{t("com.flag")}</button>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside>
          <section className="card stack">
            <h2>{t("com.prop.title")}</h2>
            <p className="small muted">{t("com.prop.sub")}</p>
            <form className="stack" onSubmit={propose}>
              <label>{t("adm.f.kind")}
                <select value={pk} onChange={(e) => setPk(e.target.value as Kind)}>
                  {(["run", "cleanup", "steps"] as const).map((k) => <option key={k} value={k}>{t("ch.kind." + k)}</option>)}
                </select>
              </label>
              <label>{t("com.prop.name")}<input value={pt} maxLength={80} onChange={(e) => setPt(e.target.value)} /></label>
              <label>{t("com.prop.desc")}<textarea rows={2} maxLength={400} value={pd} onChange={(e) => setPd(e.target.value)} /></label>
              <label>{t("com.prop.place")}<input value={pp} maxLength={80} onChange={(e) => setPp(e.target.value)} /></label>
              <button className="btn" disabled={!profile && false}>{t("com.prop.send")}</button>
            </form>
          </section>
          {props.loading ? <Spinner /> : (props.data ?? []).length === 0 ? <p className="muted">{t("com.prop.empty")}</p> : (
            <ul className="props">
              {(props.data ?? []).map((p) => (
                <li key={p.id} className="card">
                  <div className="small muted">{t("ch.kind." + p.kind)} · {p.place} · {t("com.prop.by", { n: p.nickname })}</div>
                  <h3>{p.title}</h3>
                  {p.description && <p className="muted small">{p.description}</p>}
                  <Bar value={p.supports} max={10} />
                  <div className="row between">
                    <span className="small">{t("com.prop.of", { n: p.supports })}</span>
                    {p.status === "approved" ? <span className="phase ph-active">{t("com.prop.approved")}</span> : (
                      <button className={"btn ghost sm" + (p.supported ? " on" : "")} aria-pressed={p.supported} onClick={() => support(p.id)}>
                        {p.supported ? t("com.prop.supported") : t("com.prop.support")}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </>
  );
}
