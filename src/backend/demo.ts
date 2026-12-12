import type {
  Backend, Certificate, Challenge, ClaimResult, FlagItem, Impact, NewChallenge, NewPost, NewProposal, Participant,
  Post, Profile, Proposal, VerifyResult, Voucher, VoucherStats,
} from "../types";
import { addDays, berlinToday } from "../lib/util";
import { blobToDataUrl, resizeImage } from "../lib/img";

const KEY = "ms_demo_v1";

interface DPost extends Omit<Post, "mine" | "kudoed" | "photoUrl"> { author: string; hidden: boolean; photoUrl: string | null }
interface DProposal extends Omit<Proposal, "supported"> { author: string }
interface DemoState {
  me: { nickname: string; avatar: number } | null;
  joined: number[];
  logs: { ch: number; amount: number }[];
  challenges: Challenge[];
  posts: DPost[];
  kudoed: number[];
  proposals: DProposal[];
  supported: number[];
  certs: Certificate[];
  vouchers: (Voucher & { mine: boolean })[];
  flags: { postId: number; reason: string; resolved: boolean }[];
  seq: number;
}

const NAMES = [
  ["Der Spree-Wanderer", 0], ["Hüterin des Tiergartens", 1], ["Falke vom Kreuzberg", 2], ["Tempelhof-Läufer", 3],
  ["Alchemistin von Neukölln", 4], ["Kurier der Spree", 5], ["Mauerläuferin", 6], ["Kiez-Kartograph", 7],
] as const;

function seed(): DemoState {
  const t = berlinToday();
  const mk = (id: number, kind: Challenge["kind"], de: string, en: string, dd: string, de2: string, place: string, lat: number, lng: number, goal: number, featured: boolean, startOff: number, len: number, parts: number, total: number): Challenge => ({
    id, kind, titleDe: de, titleEn: en, descDe: dd, descEn: de2, place, lat, lng,
    startsOn: addDays(t, startOff), endsOn: addDays(t, startOff + len), goal, featured, status: "published", participants: parts, total,
  });
  const challenges = [
    mk(1, "run", "Tempelhof Sunset 10k", "Tempelhof Sunset 10k", "Zehn Kilometer auf der Rollbahn des Tempelhofer Felds, am besten zum Sonnenuntergang. Am Stück oder in Etappen.", "Ten kilometres on the runways of Tempelhofer Feld, ideally at sunset. In one go or in stages.", "Tempelhofer Feld", 52.473, 13.401, 10, true, -5, 90, 38, 212.5),
    mk(2, "cleanup", "Spreeufer Clean-up Sprint", "Spreeufer Clean-up Sprint", "Sammle am Spreeufer zwischen Oberbaumbrücke und Treptower Park Müll und trage das Gewicht ein.", "Collect litter along the Spree between Oberbaumbrücke and Treptower Park and log the weight.", "Spreeufer, Friedrichshain", 52.5016, 13.4455, 15, false, -2, 60, 21, 96.5),
    mk(3, "steps", "100.000 Schritte Winter-Challenge", "100,000 Steps Winter Challenge", "Geh dir den Winter warm: 100.000 Schritte in Berlin, verteilt wie du magst.", "Walk the winter warm: 100,000 steps in Berlin, spread however you like.", "Berlin", 52.52, 13.405, 100000, false, -10, 45, 64, 1480000),
    mk(4, "cleanup", "Tiergarten Plogging Morning", "Tiergarten Plogging Morning", "Laufen und aufheben: Plogge eine Runde durch den Tiergarten und trage ein, wie viel Müll du gesammelt hast.", "Run and pick up: plog a lap through Tiergarten and log how much litter you collected.", "Tiergarten", 52.5145, 13.3501, 5, false, 6, 75, 12, 0),
    mk(5, "run", "Mauerweg Ultra Clean-up", "Mauerweg Ultra Clean-up", "Ein Marathon in Etappen entlang des Mauerwegs, ab Bernauer Straße. 42 Kilometer voller Geschichte.", "A marathon in stages along the Berlin Wall Trail, starting at Bernauer Straße. 42 kilometres full of history.", "Mauerweg, Bernauer Straße", 52.5352, 13.3903, 42, false, -1, 120, 17, 388),
  ];
  const hoursAgo = (h: number) => new Date(Date.now() - h * 3600e3).toISOString();
  const mkPost = (id: number, who: number, body: string, km: number | null, ch: number | null, h: number, kudos: number): DPost => ({
    id, author: NAMES[who][0], nickname: NAMES[who][0], avatar: NAMES[who][1], body, distanceKm: km, challengeId: ch, createdAt: hoursAgo(h),
    kudos, photoPath: null, photoUrl: null, hidden: false,
  });
  return {
    me: null, joined: [], logs: [], challenges,
    posts: [
      mkPost(1, 3, "Sonnenuntergang über der Rollbahn, die letzten zwei Kilometer liefen wie von selbst.", 10, 1, 3, 12),
      mkPost(2, 0, "Zwei volle Beutel am Spreeufer, dazu ein Fahrradreifen. Das Wasser sieht gleich besser aus.", null, 2, 9, 21),
      mkPost(3, 1, "Plogging im Nebel: kaum jemand unterwegs, aber die Wege sind jetzt sauber.", 6.4, 4, 26, 8),
      mkPost(4, 6, "Etappe 3 am Mauerweg geschafft. Jede Gedenkstele ist ein Grund, kurz stehen zu bleiben.", 14.2, 5, 30, 17),
      mkPost(5, 2, "Kleiner Kiez-Lauf nach der Arbeit. Hauptsache raus.", 5, null, 50, 5),
    ],
    kudoed: [],
    proposals: [
      { id: 1, author: NAMES[4][0], nickname: NAMES[4][0], kind: "cleanup", title: "Landwehrkanal Putztag", description: "Ein Samstag, ein Kanal, so viele Hände wie möglich.", place: "Kreuzberg", status: "open", createdAt: hoursAgo(70), supports: 6 },
      { id: 2, author: NAMES[7][0], nickname: NAMES[7][0], kind: "run", title: "Berliner Parkrunde", description: "Zehn Parks in zehn Tagen, eine Karte, ein Stempel pro Park.", place: "Ganz Berlin", status: "open", createdAt: hoursAgo(120), supports: 3 },
    ],
    supported: [],
    certs: [],
    vouchers: [
      { id: 1, code: "DEMO-SEEDSHIRT-20", partner: "Seedshirt.de", label: "Demo-Gutschein", discount: "20 %", assignedAt: null, redeemedAt: null, mine: false },
      { id: 2, code: "DEMO-MEILENSTEIN-15", partner: "Seedshirt.de", label: "Demo-Gutschein", discount: "15 %", assignedAt: null, redeemedAt: null, mine: false },
    ],
    flags: [],
    seq: 100,
  };
}

let state: DemoState = (() => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as DemoState;
  } catch { /* ignore */ }
  return seed();
})();
const listeners = new Set<(e: string) => void>();
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ }
};
const emit = (e: string) => listeners.forEach((f) => f(e));
const need = () => { if (!state.me) throw new Error("not_signed_in"); return state.me; };
const myTotal = (ch: number) => state.logs.filter((l) => l.ch === ch).reduce((a, l) => a + l.amount, 0);
const withStats = (c: Challenge): Challenge => ({
  ...c,
  participants: c.participants + (state.joined.includes(c.id) ? 1 : 0),
  total: c.total + myTotal(c.id),
});
const wait = <T,>(v: T): Promise<T> => new Promise((r) => setTimeout(() => r(structuredClone(v)), 60));
const profile = (): Profile | null =>
  state.me ? { id: "demo", nickname: state.me.nickname, avatar: state.me.avatar, isAdmin: true } : null;

export const demoBackend: Backend = {
  mode: "demo",
  currentProfile: () => wait(profile()),
  onAuthChange(cb) { listeners.add(cb); return () => listeners.delete(cb); },
  async signUp(_e, _p, nickname) {
    state.me = { nickname: nickname || "Gast", avatar: 0 };
    save(); emit("SIGNED_IN"); return { needsConfirm: false };
  },
  async signIn(email) {
    state.me = state.me ?? { nickname: email.split("@")[0].slice(0, 24) || "Gast", avatar: 0 };
    save(); emit("SIGNED_IN");
  },
  async signOut() { state.me = null; save(); emit("SIGNED_OUT"); },
  async resetPassword() { /* demo: nothing to send */ },
  async updatePassword() { /* demo */ },
  async updateProfile(patch) {
    const me = need();
    if (patch.nickname) me.nickname = patch.nickname;
    if (patch.avatar !== undefined) me.avatar = patch.avatar;
    save(); emit("PROFILE");
  },
  async deleteAccount() { state = seed(); save(); emit("SIGNED_OUT"); },
  async exportMine() { return wait({ profile: state.me, joined: state.joined, logs: state.logs, certificates: state.certs, vouchers: state.vouchers.filter((v) => v.mine) }); },

  async impact(): Promise<Impact> {
    const cs = state.challenges.map(withStats);
    const sum = (k: Challenge["kind"]) => cs.filter((c) => c.kind === k).reduce((a, c) => a + c.total, 0);
    return wait({ members: 143 + (state.me ? 1 : 0), km: sum("run"), steps: sum("steps"), kg: sum("cleanup"), certificates: 31 + state.certs.length });
  },
  challenges: () => wait(state.challenges.filter((c) => c.status !== "archived" || true).map(withStats)),
  async participants(id): Promise<Participant[]> {
    const base: Participant[] = NAMES.slice(0, 6).map(([nickname, avatar], i) => ({ nickname, avatar, amount: Math.round((state.challenges.find((c) => c.id === id)?.goal ?? 10) * (0.9 - i * 0.13) * 10) / 10 }));
    if (state.me && state.joined.includes(id)) base.push({ nickname: state.me.nickname, avatar: state.me.avatar, amount: myTotal(id) });
    return wait(base.sort((a, b) => b.amount - a.amount));
  },
  myJoined: () => wait(state.joined),
  async myProgress() {
    const out: Record<number, number> = {};
    state.logs.forEach((l) => (out[l.ch] = (out[l.ch] ?? 0) + l.amount));
    return wait(out);
  },
  async join(id) { need(); if (!state.joined.includes(id)) state.joined.push(id); save(); },
  async leave(id) { need(); state.joined = state.joined.filter((x) => x !== id); save(); },
  async logProgress(id, amount) {
    need();
    const c = state.challenges.find((x) => x.id === id);
    if (!c) throw new Error("challenge_not_found");
    if (!state.joined.includes(id)) throw new Error("not_joined");
    const cap = c.kind === "steps" ? 60000 : c.kind === "run" ? 100 : 200;
    if (!(amount > 0) || amount > cap) throw new Error("invalid_amount");
    const t = berlinToday();
    if (t < c.startsOn || t > c.endsOn) throw new Error("outside_dates");
    state.logs.push({ ch: id, amount });
    save();
    return myTotal(id);
  },

  async importActivity(id, km, day, fingerprint) {
    need();
    const c = state.challenges.find((x) => x.id === id);
    if (!c) throw new Error("challenge_not_found");
    if (!state.joined.includes(id)) throw new Error("not_joined");
    if (c.kind !== "run" || !(km >= 0.1 && km <= 100)) throw new Error("invalid_amount");
    if (day < c.startsOn || day > c.endsOn || day > berlinToday()) throw new Error("outside_dates");
    const fps = ((state as unknown as { fps?: string[] }).fps ??= []);
    const key = `${id}|${fingerprint}`;
    if (fps.includes(key)) throw new Error("duplicate_activity");
    fps.push(key);
    state.logs.push({ ch: id, amount: Math.round(km * 100) / 100 });
    save();
    return myTotal(id);
  },

  async feed(): Promise<Post[]> {
    return wait(state.posts.filter((p) => !p.hidden).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((p) => ({
      ...p, kudoed: state.kudoed.includes(p.id), kudos: p.kudos + (state.kudoed.includes(p.id) ? 1 : 0), mine: state.me?.nickname === p.author,
    })));
  },
  async createPost(p: NewPost) {
    const me = need();
    let photoUrl: string | null = null;
    if (p.photo) photoUrl = await blobToDataUrl(await resizeImage(p.photo, 700, 0.7));
    state.posts.push({ id: ++state.seq, author: me.nickname, nickname: me.nickname, avatar: me.avatar, body: p.body, distanceKm: p.distanceKm, challengeId: p.challengeId, createdAt: new Date().toISOString(), kudos: 0, photoPath: null, photoUrl, hidden: false });
    save();
  },
  async deletePost(post) { state.posts = state.posts.filter((p) => p.id !== post.id); save(); },
  async toggleKudos(id) {
    need();
    const on = state.kudoed.includes(id);
    state.kudoed = on ? state.kudoed.filter((x) => x !== id) : [...state.kudoed, id];
    save();
    const p = state.posts.find((x) => x.id === id);
    return { kudos: (p?.kudos ?? 0) + (on ? 0 : 1), kudoed: !on };
  },
  async flagPost(postId, reason) { need(); state.flags.push({ postId, reason, resolved: false }); save(); },

  async proposals(): Promise<Proposal[]> {
    return wait(state.proposals.map((p) => ({ ...p, supports: p.supports + (state.supported.includes(p.id) ? 1 : 0), supported: state.supported.includes(p.id) })));
  },
  async createProposal(p: NewProposal) {
    const me = need();
    state.proposals.unshift({ id: ++state.seq, author: me.nickname, nickname: me.nickname, ...p, status: "open", createdAt: new Date().toISOString(), supports: 1 });
    state.supported.push(state.seq); save();
  },
  async toggleSupport(id) {
    need();
    const on = state.supported.includes(id);
    state.supported = on ? state.supported.filter((x) => x !== id) : [...state.supported, id];
    save();
    const p = state.proposals.find((x) => x.id === id);
    return { supports: (p?.supports ?? 0) + (on ? 0 : 1), supported: !on };
  },

  myCertificates: () => wait(state.certs),
  async claimCertificate(challengeId): Promise<ClaimResult> {
    need();
    const c = state.challenges.find((x) => x.id === challengeId);
    if (!c) throw new Error("challenge_not_found");
    if (myTotal(challengeId) < c.goal) throw new Error("goal_not_reached");
    return award(challengeId);
  },
  async verifyCertificate(code): Promise<VerifyResult | null> {
    const c = state.certs.find((x) => x.code === code.trim().toUpperCase());
    if (!c || !state.me) return null;
    const ch = state.challenges.find((x) => x.id === c.challengeId)!;
    return { nickname: state.me.nickname, titleDe: ch.titleDe, titleEn: ch.titleEn, issuedOn: c.issuedOn, serial: c.serial };
  },
  myVouchers: () => wait(state.vouchers.filter((v) => v.mine)),
  async markVoucherRedeemed(id) { const v = state.vouchers.find((x) => x.id === id); if (v) v.redeemedAt = new Date().toISOString(); save(); },

  async createChallenge(c: NewChallenge) {
    state.challenges.push({ ...c, id: ++state.seq, participants: 0, total: 0 }); save();
  },
  async setChallengeStatus(id, status) { const c = state.challenges.find((x) => x.id === id); if (c) c.status = status; save(); },
  async deleteChallenge(id) { state.challenges = state.challenges.filter((c) => c.id !== id); save(); },
  async approveProposal(id, startsOn, endsOn, goal) {
    const p = state.proposals.find((x) => x.id === id);
    if (!p) throw new Error("proposal_not_open");
    state.challenges.push({ id: ++state.seq, kind: p.kind, titleDe: p.title, titleEn: p.title, descDe: p.description, descEn: p.description, place: p.place, lat: 52.52, lng: 13.405, startsOn, endsOn, goal, featured: false, status: "published", participants: 0, total: 0 });
    p.status = "approved"; save();
  },
  async rejectProposal(id) { state.proposals = state.proposals.filter((p) => p.id !== id); save(); },
  async mintVouchers(label, discount, codes) {
    let n = 0;
    codes.forEach((c) => {
      const code = c.trim().toUpperCase();
      if (code.length >= 4 && !state.vouchers.some((v) => v.code === code)) {
        state.vouchers.push({ id: ++state.seq, code, partner: "Seedshirt.de", label, discount, assignedAt: null, redeemedAt: null, mine: false }); n++;
      }
    });
    save(); return n;
  },
  async voucherStats(): Promise<VoucherStats> {
    const v = state.vouchers;
    return wait({ total: v.length, available: v.filter((x) => !x.mine).length, assigned: v.filter((x) => x.mine).length, redeemed: v.filter((x) => x.redeemedAt).length });
  },
  async adminFlags(): Promise<FlagItem[]> {
    const out: FlagItem[] = [];
    state.flags.filter((f) => !f.resolved).forEach((f) => {
      const p = state.posts.find((x) => x.id === f.postId);
      if (!p) return;
      const ex = out.find((o) => o.postId === p.id);
      if (ex) { ex.flags++; if (f.reason) ex.reasons.push(f.reason); }
      else out.push({ postId: p.id, body: p.body, photoUrl: p.photoUrl, nickname: p.nickname, flags: 1, reasons: f.reason ? [f.reason] : [], hidden: p.hidden });
    });
    return wait(out);
  },
  async resolveFlag(postId, hide) {
    if (hide) { const p = state.posts.find((x) => x.id === postId); if (p) p.hidden = true; }
    state.flags.forEach((f) => { if (f.postId === postId) f.resolved = true; });
    save();
  },
  async issueCertificate(_nick, challengeId) { return award(challengeId); },
};

function award(challengeId: number): ClaimResult {
  const ex = state.certs.find((c) => c.challengeId === challengeId);
  if (ex) return { code: ex.code, serial: ex.serial, isNew: false, voucher: false };
  const code = Math.random().toString(36).slice(2, 12).toUpperCase().padEnd(10, "X");
  const serial = state.certs.length + 1;
  state.certs.push({ serial, code, challengeId, issuedOn: berlinToday(), issuedBy: "auto" });
  const v = state.vouchers.find((x) => !x.mine);
  if (v) { v.mine = true; v.assignedAt = new Date().toISOString(); }
  save();
  return { code, serial, isNew: true, voucher: !!v };
}
