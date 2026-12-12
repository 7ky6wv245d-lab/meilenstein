import { useState } from "react";
import { useApp, useLoad } from "../ctx";
import { ErrorBox, Spinner } from "../components/ui";
import { Character } from "../components/Character";
import { PERSONAS, LORE, personaName } from "../lib/personas";
import { useLevel } from "../lib/useLevel";
import { Bar } from "../components/ui";
import { LEVELS, fmtNum } from "../lib/util";
import { CertCanvas } from "../components/CertCanvas";
import { fmtAmount, fmtDate } from "../lib/util";
import type { Voucher } from "../types";

function VoucherCard({ v, onChange }: { v: Voucher; onChange: () => void }) {
  const { t, backend, toast, errText } = useApp();
  const [show, setShow] = useState(false);
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(v.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { toast(v.code); }
  }
  async function mark() {
    try { await backend.markVoucherRedeemed(v.id); onChange(); } catch (e) { toast(errText(e), "err"); }
  }
  return (
    <li className={"card voucher" + (v.redeemedAt ? " used" : "")}>
      <div className="row between">
        <strong>{v.partner}</strong>
        <span className="badge">{v.discount}</span>
      </div>
      <p className="muted small">{v.label}</p>
      {show ? <code className="vcode">{v.code}</code> : <button className="btn ghost sm" onClick={() => setShow(true)}>{t("rw.voucher.reveal")}</button>}
      <div className="row gap wrap">
        {show && <button className="btn ghost sm" onClick={copy}>{copied ? t("rw.voucher.copied") : t("rw.voucher.copy")}</button>}
        {show && <a className="btn ghost sm" href="https://www.seedshirt.de" target="_blank" rel="noopener noreferrer">{t("rw.voucher.use")}</a>}
        {v.redeemedAt ? <span className="phase ph-done">{t("rw.voucher.redeemed")} · {fmtDate(v.redeemedAt)}</span> : show && <button className="link" onClick={mark}>{t("rw.voucher.mark")}</button>}
      </div>
    </li>
  );
}

export default function Rewards() {
  const { backend, t, lang, profile, openAuth } = useApp();
  const certs = useLoad(() => backend.myCertificates(), [backend, profile?.id]);
  const vouchers = useLoad(() => backend.myVouchers(), [backend, profile?.id]);
  const chs = useLoad(() => backend.challenges(), [backend]);
  const lv = useLevel();
  const [code, setCode] = useState("");
  const [res, setRes] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setRes(null);
    try {
      const r = await backend.verifyCertificate(code.trim());
      if (!r) { setOk(false); setRes(t("rw.verify.no")); return; }
      setOk(true);
      setRes(t("rw.verify.ok", { n: r.nickname, t: lang === "de" ? r.titleDe : r.titleEn, d: fmtDate(r.issuedOn), s: String(r.serial).padStart(4, "0") }));
    } catch { setOk(false); setRes(t("rw.verify.no")); }
  }

  return (
    <>
      <header className="page-head">
        <h1>{t("rw.title")}</h1>
        <p className="muted">{t("rw.sub")}</p>
      </header>

      {!profile ? (
        <div className="card"><p>{t("rw.signin")}</p><button className="btn" onClick={() => openAuth("signin")}>{t("nav.signin")}</button></div>
      ) : (
        <>
          <section className="card hero-char">
            <Character i={profile.avatar} level={lv.idx} size={150} />
            <div className="stack grow">
              <div className="small muted">{personaName(profile.avatar, lang)}</div>
              <h2>{t("prof.level")} {lv.idx + 1} · {lang === "de" ? lv.cur.de : lv.cur.en}</h2>
              <p className="muted">{LORE[profile.avatar % 8][lang]}</p>
              <Bar value={lv.pct} max={1} />
              <p className="small muted">{lv.next ? t("prof.next", { v: fmtNum(Math.ceil(lv.next.min - lv.pts), lang), n: lang === "de" ? lv.next.de : lv.next.en }) : t("prof.max")}</p>
              <div className="evo" aria-label={t("char.evo")}>
                {LEVELS.map((l, k) => <span key={k} className={k <= lv.idx ? "on" : ""} title={lang === "de" ? l.de : l.en}><Character i={profile.avatar} level={k} size={46} /></span>)}
              </div>
            </div>
          </section>
          <section className="section">
            <h2>{t("rw.certs")}</h2>
            {certs.loading || chs.loading ? <Spinner /> : certs.error ? <ErrorBox error={certs.error} retry={certs.reload} /> : (certs.data ?? []).length === 0 ? (
              <p className="muted">{t("rw.certs.empty")}</p>
            ) : (
              <div className="certs">
                {(certs.data ?? []).map((c) => {
                  const ch = (chs.data ?? []).find((x) => x.id === c.challengeId);
                  if (!ch) return null;
                  return (
                    <CertCanvas key={c.code} filename={`meilenstein-urkunde-${c.code}.png`} opts={{
                      nickname: profile.nickname,
                      challengeTitle: lang === "de" ? ch.titleDe : ch.titleEn,
                      kind: ch.kind,
                      goalText: fmtAmount(ch.kind, ch.goal, lang),
                      place: ch.place,
                      dateStr: fmtDate(c.issuedOn),
                      serial: c.serial,
                      code: c.code,
                      lat: ch.lat,
                      lng: ch.lng,
                      lang,
                    }} />
                  );
                })}
              </div>
            )}
          </section>

          <section className="section">
            <h2>{t("rw.vouchers")}</h2>
            {vouchers.loading ? <Spinner /> : vouchers.error ? <ErrorBox error={vouchers.error} retry={vouchers.reload} /> : (vouchers.data ?? []).length === 0 ? (
              <p className="muted">{t("rw.vouchers.empty")}</p>
            ) : (
              <ul className="grid">{(vouchers.data ?? []).map((v) => <VoucherCard key={v.id} v={v} onChange={vouchers.reload} />)}</ul>
            )}
          </section>
        </>
      )}

      <section className="section two">
        <form className="card stack" onSubmit={verify}>
          <h2>{t("rw.verify")}</h2>
          <label className="sr" htmlFor="vcode">{t("rw.verify")}</label>
          <input id="vcode" value={code} onChange={(e) => setCode(e.target.value)} placeholder={t("rw.verify.ph")} maxLength={20} />
          <button className="btn" disabled={code.trim().length < 4}>{t("rw.verify.btn")}</button>
          {res && <p className={ok ? "form-ok" : "form-err"} role="status">{res}</p>}
        </form>
        <div className="card locked">
          <span className="badge">🔒</span>
          <h2>{t("rw.medal")}</h2>
          <p className="muted">{t("rw.medal.sub")}</p>
        </div>
      </section>
    </>
  );
}
