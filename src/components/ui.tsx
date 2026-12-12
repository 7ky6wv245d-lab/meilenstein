import { useEffect, useRef, useState, type ReactNode, type KeyboardEvent, type PointerEvent } from "react";
import { Link } from "react-router-dom";
import type { Challenge } from "../types";
import { useApp } from "../ctx";
import { ContourArt, KindGlyph } from "./Art";
import { clamp, desc, fmtAmount, fmtDate, fmtNum, phaseOf, title } from "../lib/util";

export function Modal({ open, onClose, label, children, wide }: { open: boolean; onClose: () => void; label: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={"modal" + (wide ? " wide" : "")}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
    >
      {open ? children : null}
    </dialog>
  );
}

export function Spinner() {
  const { t } = useApp();
  return <div className="loading" role="status">{t("common.loading")}</div>;
}

export function ErrorBox({ error, retry }: { error: unknown; retry?: () => void }) {
  const { t, errText } = useApp();
  return (
    <div className="errbox" role="alert">
      <p>{errText(error)}</p>
      {retry && <button className="btn ghost" onClick={retry}>{t("common.retry")}</button>}
    </div>
  );
}

export function Ring({ value, goal, size = 148, label }: { value: number; goal: number; size?: number; label?: string }) {
  const r = size / 2 - 10;
  const c = 2 * Math.PI * r;
  const pct = clamp(goal > 0 ? value / goal : 0, 0, 1);
  return (
    <svg className="ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img"
      aria-label={label ?? `${Math.round(pct * 100)} %`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--outline-soft)" strokeWidth="8" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="url(#rg)" strokeWidth="8" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: "stroke-dashoffset .8s cubic-bezier(.2,.8,.2,1)" }} />
      <defs>
        <linearGradient id="rg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--primary-hi)" />
          <stop offset="1" stopColor="var(--copper)" />
        </linearGradient>
      </defs>
      <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central" className="ring-num">{Math.round(pct * 100)}%</text>
    </svg>
  );
}

export function Bar({ value, max }: { value: number; max: number }) {
  return (
    <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(value, max)}>
      <i style={{ width: `${clamp(max > 0 ? (value / max) * 100 : 0, 0, 100)}%` }} />
    </div>
  );
}

/** Slider you drag to the right to confirm joining. Keyboard: Enter, Space or ArrowRight. */
export function DragJoin({ onJoin, label, disabled }: { onJoin: () => Promise<void> | void; label: string; disabled?: boolean }) {
  const { t } = useApp();
  const track = useRef<HTMLDivElement>(null);
  const [x, setX] = useState(0);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const HANDLE = 52;
  const max = () => Math.max(1, (track.current?.clientWidth ?? 280) - HANDLE - 8);

  async function fire() {
    if (busy || disabled) return;
    setBusy(true);
    setX(max());
    try { await onJoin(); } finally { setBusy(false); setX(0); }
  }
  function down(e: PointerEvent<HTMLButtonElement>) {
    if (disabled || busy) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setDrag(true);
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    if (!drag || !track.current) return;
    const rect = track.current.getBoundingClientRect();
    setX(clamp(e.clientX - rect.left - HANDLE / 2 - 4, 0, max()));
  }
  function up() {
    if (!drag) return;
    setDrag(false);
    if (x > max() * 0.82) void fire(); else setX(0);
  }
  function key(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") { e.preventDefault(); void fire(); }
  }
  return (
    <div className={"dragjoin" + (disabled ? " off" : "")} ref={track} style={{ ["--fill" as string]: `${x + HANDLE}px` }}>
      <span className="dj-label">{label}</span>
      <button type="button" className={"dj-handle" + (drag ? " dragging" : "")} style={{ transform: `translateX(${x}px)` }}
        aria-label={t("join.aria")} disabled={disabled}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
      </button>
    </div>
  );
}

export function KindBadge({ kind }: { kind: Challenge["kind"] }) {
  const { t } = useApp();
  return <span className={"badge k-" + kind}>{t("ch.kind." + kind)}</span>;
}

export function ChallengeCard({ c, big }: { c: Challenge; big?: boolean }) {
  const { lang, t, joined, progress } = useApp();
  const phase = phaseOf(c);
  const mine = progress[c.id] ?? 0;
  const isIn = joined.includes(c.id);
  return (
    <article className={"card ccard k-" + c.kind + (big ? " big" : "")}>
      <Link to={`/challenges/${c.id}`} className="ccard-art" aria-hidden="true" tabIndex={-1}>
        <ContourArt seed={c.id} kind={c.kind} />
        <span className="glyph"><KindGlyph kind={c.kind} size={big ? 34 : 26} /></span>
      </Link>
      <div className="ccard-top">
        <KindBadge kind={c.kind} />
        <span className={"phase ph-" + phase}>{t("ch.phase." + phase)}</span>
      </div>
      <h3><Link to={`/challenges/${c.id}`}>{title(c, lang)}</Link></h3>
      <p className="muted">{desc(c, lang)}</p>
      <dl className="facts">
        <div><dt>{t("room.where")}</dt><dd>{c.place}</dd></div>
        <div><dt>{t("ch.lbl.goal")}</dt><dd>{fmtAmount(c.kind, c.goal, lang)}</dd></div>
        <div><dt>{t("ch.lbl.joined")}</dt><dd>{fmtNum(c.participants, lang)}</dd></div>
      </dl>
      <p className="small muted">{t("ch.dates", { a: fmtDate(c.startsOn), b: fmtDate(c.endsOn) })}</p>
      {isIn && (
        <div className="ccard-mine">
          <Bar value={mine} max={c.goal} />
          <span className="small">{fmtAmount(c.kind, mine, lang)} {t("room.of", { v: fmtAmount(c.kind, c.goal, lang) })}</span>
        </div>
      )}
      <Link className="btn ghost sm" to={`/challenges/${c.id}`}>{t("ch.open")}</Link>
    </article>
  );
}

export function Toasts() {
  const { toasts } = useApp();
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((x) => <div key={x.id} className={"toast " + x.kind}>{x.msg}</div>)}
    </div>
  );
}
