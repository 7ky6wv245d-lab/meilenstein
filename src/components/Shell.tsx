import { NavLink, Link } from "react-router-dom";
import { useApp } from "../ctx";
import { Avatar } from "../lib/personas";

const Icon = ({ d }: { d: string }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const ICONS = {
  home: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  ch: "M4 20V9l8-5 8 5v11M9 20v-6h6v6",
  com: "M4 5h16v11H9l-5 4z",
  rw: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
  adm: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
};

export function Header() {
  const { t, lang, setLang, profile, openAuth, openProfile } = useApp();
  const links: [string, string, string][] = [
    ["/", t("nav.home"), ICONS.home],
    ["/challenges", t("nav.challenges"), ICONS.ch],
    ["/community", t("nav.community"), ICONS.com],
    ["/rewards", t("nav.rewards"), ICONS.rw],
  ];
  if (profile?.isAdmin) links.push(["/admin", t("nav.admin"), ICONS.adm]);
  return (
    <>
      <header className="site-header">
        <Link to="/" className="brand" aria-label={t("brand")}>
          <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true"><path d="M4 26L12 8l6 12 4-8 6 14" fill="none" stroke="var(--primary-hi)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /><circle cx="22" cy="6" r="2.6" fill="var(--copper)" /></svg>
          <span>{t("brand")}</span>
        </Link>
        <nav className="top-nav" aria-label="Main">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === "/"}>{label}</NavLink>
          ))}
        </nav>
        <div className="head-actions">
          <div className="langswitch" role="group" aria-label={t("common.lang")}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" /></svg>
            {(["de", "en"] as const).map((l) => (
              <button key={l} type="button" className={lang === l ? "on" : ""} aria-pressed={lang === l} lang={l}
                title={l === "de" ? "Deutsch" : "English"} onClick={() => setLang(l)}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
          {profile ? (
            <button className="me" onClick={openProfile} aria-label={t("nav.profile")}>
              <Avatar i={profile.avatar} size={34} />
              <span className="me-name">{profile.nickname}</span>
            </button>
          ) : (
            <>
              <button className="btn ghost sm" onClick={() => openAuth("signin")}>{t("nav.signin")}</button>
              <button className="btn sm hide-sm" onClick={() => openAuth("signup")}>{t("nav.signup")}</button>
            </>
          )}
        </div>
      </header>
      <nav className="tabbar" aria-label="Main">
        {links.map(([to, label, ic]) => (
          <NavLink key={to} to={to} end={to === "/"}>
            <Icon d={ic} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}

export function Footer() {
  const { t } = useApp();
  return (
    <footer className="site-footer">
      <div>
        <strong>{t("brand")}</strong> · {t("tagline")}
      </div>
      <div className="foot-links">
        <a href="/impressum.html">{t("foot.legal")}</a>
        <a href="/datenschutz.html">{t("foot.privacy")}</a>
        <span>{t("foot.made")}</span>
      </div>
    </footer>
  );
}
