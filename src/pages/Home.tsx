import { Link } from "react-router-dom";
import { useApp, useLoad } from "../ctx";
import { ChallengeCard, ErrorBox, Spinner } from "../components/ui";
import { ART } from "../components/Art";
import { Avatar, PERSONAS, LORE } from "../lib/personas";
import { Character } from "../components/Character";
import { fmtNum, phaseOf, timeAgo } from "../lib/util";

export default function Home() {
  const { backend, lang, t } = useApp();
  const imp = useLoad(() => backend.impact(), [backend]);
  const chs = useLoad(() => backend.challenges(), [backend]);
  const feed = useLoad(() => backend.feed(), [backend]);
  const live = (chs.data ?? []).filter((c) => c.status === "published" && phaseOf(c) !== "done");
  const featured = live.find((c) => c.featured) ?? live[0];
  const rest = live.filter((c) => c !== featured).slice(0, 3);
  const stats: [string, string][] = imp.data
    ? [
        [fmtNum(imp.data.members, lang), t("impact.members")],
        [fmtNum(imp.data.km, lang), t("impact.km")],
        [fmtNum(imp.data.steps, lang), t("impact.steps")],
        [fmtNum(imp.data.kg, lang), t("impact.kg")],
        [fmtNum(imp.data.certificates, lang), t("impact.certs")],
      ]
    : [];
  return (
    <>
      <section className="poster">
        <div className="poster-text">
          <p className="eyebrow">{t("hero.eyebrow")}</p>
          <h1>{t("hero.title")}</h1>
          <p className="lead">{t("hero.sub")}</p>
          <div className="row gap wrap">
            <Link className="btn" to="/challenges">{t("hero.cta")}</Link>
            <a className="btn ghost" href="#how">{t("hero.cta2")}</a>
          </div>
        </div>
        <div className="tri" aria-hidden="true">
          <img className="t1" src={ART.steps} alt="" width="1000" height="1327" />
          <img className="t2" src={ART.run} alt="" width="1000" height="1327" />
          <img className="t3" src={ART.cleanup} alt="" width="1000" height="1327" />
        </div>
      </section>
      <div className="band" aria-hidden="true">
        <div className="band-track">
          {[0, 1].map((k) => <span key={k}>{t("band")}</span>)}
        </div>
      </div>

      <section className="stats" aria-label="Impact">
        {imp.error ? <ErrorBox error={imp.error} retry={imp.reload} /> : stats.length === 0 ? <Spinner /> : stats.map(([v, l]) => (
          <div key={l} className="stat"><strong>{v}</strong><span>{l}</span></div>
        ))}
      </section>

      <section className="section">
        <h2>{t("home.featured")}</h2>
        {chs.error ? <ErrorBox error={chs.error} retry={chs.reload} /> : chs.loading ? <Spinner /> : featured ? <ChallengeCard c={featured} big /> : <p className="muted">{t("ch.none")}</p>}
      </section>

      {rest.length > 0 && (
        <section className="section">
          <div className="row between">
            <h2>{t("home.latest")}</h2>
            <Link to="/challenges" className="link">{t("home.all")}</Link>
          </div>
          <div className="grid">{rest.map((c) => <ChallengeCard key={c.id} c={c} />)}</div>
        </section>
      )}

      <section className="section">
        <div className="row between">
          <h2>{t("home.community")}</h2>
          <Link to="/community" className="link">{t("home.community.all")}</Link>
        </div>
        {feed.loading ? <Spinner /> : (feed.data ?? []).length === 0 ? (
          <p className="muted">{t("home.community.empty")} <Link className="link" to="/community">{t("room.wall.cta")}</Link></p>
        ) : (
          <div className="grid">
            {(feed.data ?? []).slice(0, 3).map((p) => (
              <Link key={p.id} to={p.challengeId ? `/community?challenge=${p.challengeId}` : "/community"} className="card mini-post">
                <div className="post-head"><Avatar i={p.avatar} size={30} /><div><strong>{p.nickname}</strong><div className="small muted">{timeAgo(p.createdAt, lang)}</div></div></div>
                <p className="clamp">{p.body}</p>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <h2>{t("home.cast")}</h2>
        <p className="muted">{t("home.cast.sub")}</p>
        <ul className="cast">
          {PERSONAS.map((p, i) => (
            <li key={i} className="card cast-card" style={{ ["--c" as string]: p.color }}>
              <Character i={i} level={i % 6} size={104} />
              <strong>{p[lang]}</strong>
              <span className="small muted">{LORE[i][lang]}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" id="how">
        <h2>{t("home.how")}</h2>
        <ol className="how">
          {[1, 2, 3].map((n) => (
            <li key={n} className="card">
              <span className="how-n">{n}</span>
              <h3>{t(`how.${n}.t`)}</h3>
              <p className="muted">{t(`how.${n}.d`)}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
