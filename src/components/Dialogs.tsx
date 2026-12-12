import { useEffect, useState, type FormEvent } from "react";
import { useApp } from "../ctx";
import { Modal } from "./ui";
import { Avatar, PERSONAS, personaName } from "../lib/personas";
import { Character } from "./Character";
import { fmtNum, levelOf, points } from "../lib/util";
import type { Challenge } from "../types";

export function AuthDialog() {
  const { authMode, closeAuth, openAuth, backend, t, lang, errText, toast, reloadMine } = useApp();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [nick, setNick] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => { setMsg(null); setErr(null); setPw(""); }, [authMode]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr(null); setMsg(null);
    if (authMode === "signup") {
      if (!/^[\p{L}\p{N} ._-]{3,24}$/u.test(nick.trim())) return setErr(t("err.nickname"));
    }
    if ((authMode === "signup" || authMode === "newpw") && pw.length < 8) return setErr(t("err.password"));
    setBusy(true);
    try {
      if (authMode === "signin") {
        await backend.signIn(email.trim(), pw);
        await reloadMine();
        closeAuth();
      } else if (authMode === "signup") {
        const r = await backend.signUp(email.trim(), pw, nick.trim());
        if (r.needsConfirm) setMsg(t("auth.confirm"));
        else { await reloadMine(); closeAuth(); }
      } else if (authMode === "forgot") {
        await backend.resetPassword(email.trim());
        setMsg(t("auth.reset.sent"));
      } else if (authMode === "newpw") {
        await backend.updatePassword(pw);
        toast(t("auth.newpw.done"));
        closeAuth();
      }
    } catch (ex) {
      setErr(errText(ex));
    } finally {
      setBusy(false);
    }
  }

  const heading = authMode === "signup" ? t("auth.signup") : authMode === "forgot" ? t("auth.forgot") : authMode === "newpw" ? t("auth.newpw") : t("auth.signin");
  void lang;
  return (
    <Modal open={authMode !== null} onClose={closeAuth} label={heading}>
      <form onSubmit={submit} className="stack" noValidate>
        <div className="modal-head">
          <h2>{heading}</h2>
          <button type="button" className="x" onClick={closeAuth} aria-label={t("common.close")}>×</button>
        </div>
        {authMode !== "newpw" && (
          <label>{t("auth.email")}
            <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
        )}
        {authMode === "signup" && (
          <label>{t("auth.nickname")}
            <input value={nick} maxLength={24} autoComplete="nickname" onChange={(e) => setNick(e.target.value)} />
            <small className="muted">{t("auth.nickname.hint")}</small>
          </label>
        )}
        {authMode !== "forgot" && (
          <label>{authMode === "newpw" ? t("auth.newpw") : t("auth.password")}
            <input type="password" autoComplete={authMode === "signin" ? "current-password" : "new-password"} minLength={8} required value={pw} onChange={(e) => setPw(e.target.value)} />
          </label>
        )}
        {err && <p className="form-err" role="alert">{err}</p>}
        {msg && <p className="form-ok" role="status">{msg}</p>}
        <button className="btn" disabled={busy}>
          {authMode === "signup" ? t("auth.signup") : authMode === "forgot" ? t("auth.reset.send") : authMode === "newpw" ? t("auth.newpw.save") : t("auth.signin")}
        </button>
        {authMode === "signup" && <p className="small muted" dangerouslySetInnerHTML={{ __html: t("auth.consent") }} />}
        {backend.signInGoogle && authMode !== "forgot" && authMode !== "newpw" && (
          <button type="button" className="btn ghost" onClick={() => backend.signInGoogle!().catch((ex) => setErr(errText(ex)))}>{t("auth.google")}</button>
        )}
        <div className="auth-links">
          {authMode === "signin" && <>
            <button type="button" className="link" onClick={() => openAuth("signup")}>{t("auth.switch.up")}</button>
            <button type="button" className="link" onClick={() => openAuth("forgot")}>{t("auth.forgot")}</button>
          </>}
          {authMode === "signup" && <button type="button" className="link" onClick={() => openAuth("signin")}>{t("auth.switch.in")}</button>}
          {authMode === "forgot" && <button type="button" className="link" onClick={() => openAuth("signin")}>{t("auth.back")}</button>}
        </div>
      </form>
    </Modal>
  );
}

export function ProfileDialog() {
  const { profileOpen, closeProfile, profile, backend, t, lang, errText, toast, reloadMine, progress } = useApp();
  const [nick, setNick] = useState("");
  const [av, setAv] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pts, setPts] = useState(0);

  useEffect(() => {
    if (!profileOpen || !profile) return;
    setNick(profile.nickname); setAv(profile.avatar); setErr(null);
    backend.challenges().then((cs: Challenge[]) => {
      let km = 0, steps = 0, kg = 0;
      cs.forEach((c) => {
        const v = progress[c.id] ?? 0;
        if (c.kind === "run") km += v; else if (c.kind === "steps") steps += v; else kg += v;
      });
      setPts(points(km, steps, kg));
    }).catch(() => undefined);
  }, [profileOpen, profile, backend, progress]);

  if (!profile) return <Modal open={false} onClose={closeProfile} label={t("prof.title")}>{null}</Modal>;
  const lv = levelOf(pts);

  async function save(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    if (!/^[\p{L}\p{N} ._-]{3,24}$/u.test(nick.trim())) return setErr(t("err.nickname"));
    setBusy(true);
    try {
      await backend.updateProfile({ nickname: nick.trim(), avatar: av });
      await reloadMine();
      toast(t("prof.saved"));
    } catch (ex) { setErr(errText(ex)); } finally { setBusy(false); }
  }
  async function exportData() {
    try {
      const data = await backend.exportMine();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "meilenstein-daten.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (ex) { toast(errText(ex), "err"); }
  }
  async function remove() {
    if (!window.confirm(t("prof.delete.ask"))) return;
    try {
      await backend.deleteAccount();
      await reloadMine();
      closeProfile();
      toast(t("prof.deleted"));
    } catch (ex) { toast(errText(ex), "err"); }
  }
  async function out() {
    await backend.signOut();
    await reloadMine();
    closeProfile();
    toast(t("auth.out"));
  }

  return (
    <Modal open={profileOpen} onClose={closeProfile} label={t("prof.title")} wide>
      <form onSubmit={save} className="stack">
        <div className="modal-head">
          <h2>{t("prof.title")}</h2>
          <button type="button" className="x" onClick={closeProfile} aria-label={t("common.close")}>×</button>
        </div>
        <div className="level">
          <Character i={av} level={lv.idx} size={96} title={personaName(av, "en")} />
          <div>
            <div className="small muted">{t("prof.level")}</div>
            <div className="level-name">{lang === "de" ? lv.cur.de : lv.cur.en}</div>
            <div className="bar"><i style={{ width: `${lv.pct * 100}%` }} /></div>
            <div className="small muted">
              {lv.next ? t("prof.next", { v: fmtNum(Math.ceil(lv.next.min - pts), lang), n: lang === "de" ? lv.next.de : lv.next.en }) : t("prof.max")}
            </div>
          </div>
        </div>
        <label>{t("auth.nickname")}
          <input value={nick} maxLength={24} onChange={(e) => setNick(e.target.value)} />
        </label>
        <fieldset className="avatars">
          <legend>{t("prof.avatar")}</legend>
          {PERSONAS.map((_, i) => (
            <label key={i} className={"av" + (av === i ? " on" : "")} title={personaName(i, lang)}>
              <input type="radio" name="avatar" checked={av === i} onChange={() => setAv(i)} />
              <Avatar i={i} size={52} />
              <span>{personaName(i, lang)}</span>
            </label>
          ))}
        </fieldset>
        {err && <p className="form-err" role="alert">{err}</p>}
        <button className="btn" disabled={busy}>{t("prof.save")}</button>
        <div className="row wrap gap">
          <button type="button" className="btn ghost sm" onClick={exportData}>{t("prof.export")}</button>
          <button type="button" className="btn ghost sm" onClick={out}>{t("prof.signout")}</button>
          <button type="button" className="btn danger sm" onClick={remove}>{t("prof.delete")}</button>
        </div>
      </form>
    </Modal>
  );
}
