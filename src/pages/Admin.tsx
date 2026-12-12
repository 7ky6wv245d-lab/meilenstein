import { useState } from "react";
import { useApp, useLoad } from "../ctx";
import { ErrorBox, KindBadge, Spinner } from "../components/ui";
import { addDays, berlinToday, fmtAmount, fmtDate, title } from "../lib/util";
import type { Challenge, Kind, NewChallenge, Proposal } from "../types";

type Tab = "challenges" | "proposals" | "vouchers" | "moderation" | "certs";

const blank = (): NewChallenge => ({
  kind: "run", titleDe: "", titleEn: "", descDe: "", descEn: "", place: "Berlin", lat: 52.52, lng: 13.405,
  startsOn: berlinToday(), endsOn: addDays(berlinToday(), 30), goal: 10, featured: false, status: "draft",
});

export default function Admin() {
  const { profile, t, ready } = useApp();
  const [tab, setTab] = useState<Tab>("challenges");
  if (!ready) return <Spinner />;
  if (!profile?.isAdmin) return <div className="card"><p>{t("adm.noaccess")}</p></div>;
  const tabs: Tab[] = ["challenges", "proposals", "vouchers", "moderation", "certs"];
  return (
    <>
      <header className="page-head"><h1>{t("adm.title")}</h1></header>
      <div className="chips" role="tablist">
        {tabs.map((k) => <button key={k} role="tab" aria-selected={tab === k} className={"chip" + (tab === k ? " on" : "")} onClick={() => setTab(k)}>{t("adm.tab." + k)}</button>)}
      </div>
      {tab === "challenges" && <ChallengesTab />}
      {tab === "proposals" && <ProposalsTab />}
      {tab === "vouchers" && <VouchersTab />}
      {tab === "moderation" && <ModerationTab />}
      {tab === "certs" && <CertsTab />}
    </>
  );
}

function ChallengesTab() {
  const { backend, t, lang, toast, errText } = useApp();
  const { data, loading, error, reload } = useLoad(() => backend.challenges(), [backend]);
  const [f, setF] = useState<NewChallenge>(blank());
  const set = <K extends keyof NewChallenge>(k: K, v: NewChallenge[K]) => setF((x) => ({ ...x, [k]: v }));

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (f.titleDe.trim().length < 3 || f.titleEn.trim().length < 3 || !(f.goal > 0)) return toast(t("err.fields"), "err");
    if (f.endsOn < f.startsOn) return toast(t("err.dates"), "err");
    try { await backend.createChallenge(f); setF(blank()); reload(); } catch (ex) { toast(errText(ex), "err"); }
  }
  async function status(c: Challenge, s: "draft" | "published" | "archived") {
    try { await backend.setChallengeStatus(c.id, s); reload(); } catch (ex) { toast(errText(ex), "err"); }
  }
  async function del(c: Challenge) {
    if (!window.confirm(t("adm.delete.ask"))) return;
    try { await backend.deleteChallenge(c.id); reload(); } catch (ex) { toast(errText(ex), "err"); }
  }
  return (
    <div className="two-col">
      <div>
        {loading ? <Spinner /> : error ? <ErrorBox error={error} retry={reload} /> : (
          <ul className="admin-list">
            {(data ?? []).map((c) => (
              <li key={c.id} className="card">
                <div className="row gap wrap"><KindBadge kind={c.kind} /><span className={"phase ph-" + (c.status === "published" ? "active" : "upcoming")}>{t("adm.status." + c.status)}</span></div>
                <h3>{title(c, lang)}</h3>
                <p className="small muted">{fmtDate(c.startsOn)} – {fmtDate(c.endsOn)} · {fmtAmount(c.kind, c.goal, lang)}</p>
                <div className="row gap wrap">
                  {c.status !== "published" && <button className="btn ghost sm" onClick={() => status(c, "published")}>{t("adm.publish")}</button>}
                  {c.status === "published" && <button className="btn ghost sm" onClick={() => status(c, "archived")}>{t("adm.archive")}</button>}
                  {c.status === "archived" && <button className="btn ghost sm" onClick={() => status(c, "draft")}>{t("adm.todraft")}</button>}
                  <button className="btn danger sm" onClick={() => del(c)}>{t("adm.delete")}</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <form className="card stack" onSubmit={create}>
        <h2>{t("adm.new")}</h2>
        <label>{t("adm.f.kind")}
          <select value={f.kind} onChange={(e) => set("kind", e.target.value as Kind)}>
            {(["run", "cleanup", "steps"] as const).map((k) => <option key={k} value={k}>{t("ch.kind." + k)}</option>)}
          </select>
        </label>
        <label>{t("adm.f.titleDe")}<input value={f.titleDe} maxLength={90} onChange={(e) => set("titleDe", e.target.value)} /></label>
        <label>{t("adm.f.titleEn")}<input value={f.titleEn} maxLength={90} onChange={(e) => set("titleEn", e.target.value)} /></label>
        <label>{t("adm.f.descDe")}<textarea rows={2} maxLength={600} value={f.descDe} onChange={(e) => set("descDe", e.target.value)} /></label>
        <label>{t("adm.f.descEn")}<textarea rows={2} maxLength={600} value={f.descEn} onChange={(e) => set("descEn", e.target.value)} /></label>
        <label>{t("adm.f.place")}<input value={f.place} onChange={(e) => set("place", e.target.value)} /></label>
        <div className="row gap">
          <label className="grow">{t("adm.f.lat")}<input type="number" step="any" value={f.lat} onChange={(e) => set("lat", Number(e.target.value))} /></label>
          <label className="grow">{t("adm.f.lng")}<input type="number" step="any" value={f.lng} onChange={(e) => set("lng", Number(e.target.value))} /></label>
        </div>
        <div className="row gap">
          <label className="grow">{t("adm.f.start")}<input type="date" value={f.startsOn} onChange={(e) => set("startsOn", e.target.value)} /></label>
          <label className="grow">{t("adm.f.end")}<input type="date" value={f.endsOn} onChange={(e) => set("endsOn", e.target.value)} /></label>
        </div>
        <label>{t("adm.f.goal")}<input type="number" step="any" min="0" value={f.goal} onChange={(e) => set("goal", Number(e.target.value))} /></label>
        <label className="check"><input type="checkbox" checked={f.featured} onChange={(e) => set("featured", e.target.checked)} /> {t("adm.f.featured")}</label>
        <label>{t("adm.f.status")}
          <select value={f.status} onChange={(e) => set("status", e.target.value as "draft" | "published")}>
            <option value="draft">{t("adm.status.draft")}</option>
            <option value="published">{t("adm.status.published")}</option>
          </select>
        </label>
        <button className="btn">{t("adm.create")}</button>
      </form>
    </div>
  );
}

function ProposalRow({ p, onDone }: { p: Proposal; onDone: () => void }) {
  const { backend, t, toast, errText } = useApp();
  const [open, setOpen] = useState(false);
  const [s, setS] = useState(berlinToday());
  const [e, setE] = useState(addDays(berlinToday(), 30));
  const [g, setG] = useState(10);
  async function approve() {
    if (e < s || !(g > 0)) return toast(t("err.dates"), "err");
    try { await backend.approveProposal(p.id, s, e, g); onDone(); } catch (ex) { toast(errText(ex), "err"); }
  }
  async function reject() {
    try { await backend.rejectProposal(p.id); onDone(); } catch (ex) { toast(errText(ex), "err"); }
  }
  return (
    <li className="card">
      <div className="small muted">{t("ch.kind." + p.kind)} · {p.place} · {t("com.prop.by", { n: p.nickname })} · {t("com.prop.of", { n: p.supports })}</div>
      <h3>{p.title}</h3>
      <p className="muted small">{p.description}</p>
      {p.status === "approved" ? <span className="phase ph-active">{t("com.prop.approved")}</span> : open ? (
        <div className="stack">
          <p className="small">{t("adm.approve.hint")}</p>
          <div className="row gap wrap">
            <input type="date" value={s} onChange={(x) => setS(x.target.value)} aria-label={t("adm.f.start")} />
            <input type="date" value={e} onChange={(x) => setE(x.target.value)} aria-label={t("adm.f.end")} />
            <input type="number" min="1" step="any" value={g} onChange={(x) => setG(Number(x.target.value))} aria-label={t("adm.f.goal")} />
          </div>
          <div className="row gap"><button className="btn sm" onClick={approve}>{t("adm.approve")}</button><button className="btn ghost sm" onClick={() => setOpen(false)}>{t("common.cancel")}</button></div>
        </div>
      ) : (
        <div className="row gap"><button className="btn sm" onClick={() => setOpen(true)}>{t("adm.approve")}</button><button className="btn danger sm" onClick={reject}>{t("adm.reject")}</button></div>
      )}
    </li>
  );
}

function ProposalsTab() {
  const { backend, t } = useApp();
  const { data, loading, error, reload } = useLoad(() => backend.proposals(), [backend]);
  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} retry={reload} />;
  if (!data?.length) return <p className="muted">{t("com.prop.empty")}</p>;
  return <ul className="admin-list">{data.map((p) => <ProposalRow key={p.id} p={p} onDone={reload} />)}</ul>;
}

function VouchersTab() {
  const { backend, t, toast, errText } = useApp();
  const stats = useLoad(() => backend.voucherStats(), [backend]);
  const [label, setLabel] = useState("Seedshirt.de");
  const [discount, setDiscount] = useState("");
  const [codes, setCodes] = useState("");
  async function add(e: React.FormEvent) {
    e.preventDefault();
    const list = codes.split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean);
    if (!list.length) return toast(t("err.fields"), "err");
    try {
      const n = await backend.mintVouchers(label, discount, list);
      toast(t("adm.vouchers.added", { n }));
      setCodes("");
      stats.reload();
    } catch (ex) { toast(errText(ex), "err"); }
  }
  const s = stats.data;
  return (
    <div className="two-col">
      <div className="stats small-stats">
        {s ? ([["total", s.total], ["available", s.available], ["assigned", s.assigned], ["redeemed", s.redeemed]] as const).map(([k, v]) => (
          <div key={k} className="stat"><strong>{v}</strong><span>{t("adm.vouchers." + k)}</span></div>
        )) : stats.error ? <ErrorBox error={stats.error} retry={stats.reload} /> : <Spinner />}
      </div>
      <form className="card stack" onSubmit={add}>
        <h2>{t("adm.vouchers.mint")}</h2>
        <label>{t("adm.vouchers.label")}<input value={label} onChange={(e) => setLabel(e.target.value)} /></label>
        <label>{t("adm.vouchers.discount")}<input value={discount} onChange={(e) => setDiscount(e.target.value)} /></label>
        <label>{t("adm.vouchers.codes")}<textarea rows={5} value={codes} onChange={(e) => setCodes(e.target.value)} /></label>
        <button className="btn">{t("adm.vouchers.add")}</button>
      </form>
    </div>
  );
}

function ModerationTab() {
  const { backend, t, toast, errText } = useApp();
  const { data, loading, error, reload } = useLoad(() => backend.adminFlags(), [backend]);
  async function act(id: number, hide: boolean) {
    try { await backend.resolveFlag(id, hide); reload(); } catch (ex) { toast(errText(ex), "err"); }
  }
  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} retry={reload} />;
  if (!data?.length) return <p className="muted">{t("adm.mod.empty")}</p>;
  return (
    <ul className="admin-list">
      {data.map((f) => (
        <li key={f.postId} className="card">
          <div className="small muted">{f.nickname} · {t("adm.mod.flags", { n: f.flags })}</div>
          <p>{f.body}</p>
          {f.photoUrl && <img className="post-photo" src={f.photoUrl} alt="" loading="lazy" />}
          {f.reasons.length > 0 && <ul className="small muted">{f.reasons.map((r, i) => <li key={i}>{r}</li>)}</ul>}
          <div className="row gap"><button className="btn danger sm" onClick={() => act(f.postId, true)}>{t("adm.mod.hide")}</button><button className="btn ghost sm" onClick={() => act(f.postId, false)}>{t("adm.mod.keep")}</button></div>
        </li>
      ))}
    </ul>
  );
}

function CertsTab() {
  const { backend, t, toast, errText, lang } = useApp();
  const chs = useLoad(() => backend.challenges(), [backend]);
  const [nick, setNick] = useState("");
  const [cid, setCid] = useState("");
  async function issue(e: React.FormEvent) {
    e.preventDefault();
    if (!nick.trim() || !cid) return toast(t("err.fields"), "err");
    try {
      const r = await backend.issueCertificate(nick.trim(), Number(cid));
      toast(t("adm.cert.done", { s: r.serial, c: r.code }));
    } catch (ex) { toast(errText(ex), "err"); }
  }
  return (
    <form className="card stack narrow" onSubmit={issue}>
      <h2>{t("adm.cert.issue")}</h2>
      <label>{t("adm.cert.nick")}<input value={nick} onChange={(e) => setNick(e.target.value)} /></label>
      <label>{t("nav.challenges")}
        <select value={cid} onChange={(e) => setCid(e.target.value)}>
          <option value="" />
          {(chs.data ?? []).map((c) => <option key={c.id} value={c.id}>{title(c, lang)}</option>)}
        </select>
      </label>
      <button className="btn">{t("adm.cert.btn")}</button>
    </form>
  );
}
