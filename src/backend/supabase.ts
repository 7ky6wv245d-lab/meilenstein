import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  Backend, Certificate, Challenge, ClaimResult, FlagItem, Impact, Participant, Post, Profile, Proposal,
  VerifyResult, Voucher, VoucherStats,
} from "../types";
import { resizeImage } from "../lib/img";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

export function makeSupabaseBackend(url: string, key: string, google: boolean): Backend {
  const sb: SupabaseClient = createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });

  const photoUrl = (path: string | null) =>
    path ? sb.storage.from("post-photos").getPublicUrl(path).data.publicUrl : null;

  async function rpc<T = any>(fn: string, args?: Record<string, unknown>): Promise<T> {
    const { data, error } = await sb.rpc(fn, args);
    if (error) throw new Error(error.message);
    return data as T;
  }
  const uid = async () => {
    const { data } = await sb.auth.getSession();
    const id = data.session?.user.id;
    if (!id) throw new Error("not_signed_in");
    return id;
  };
  const num = (v: unknown) => Number(v ?? 0);

  const mapChallenge = (r: Row): Challenge => ({
    id: r.id, kind: r.kind, titleDe: r.title_de, titleEn: r.title_en, descDe: r.desc_de, descEn: r.desc_en,
    place: r.place, lat: r.lat, lng: r.lng, startsOn: r.starts_on, endsOn: r.ends_on, goal: num(r.goal),
    featured: r.featured, status: r.status, participants: 0, total: 0,
  });
  const mapClaim = (r: Row): ClaimResult => ({ code: r.code, serial: r.serial, isNew: r.is_new, voucher: r.voucher });

  return {
    mode: "live",

    async currentProfile(): Promise<Profile | null> {
      const { data } = await sb.auth.getSession();
      if (!data.session) return null;
      const rows = await rpc<Row[]>("my_profile");
      const r = rows?.[0];
      return r ? { id: r.id, nickname: r.nickname, avatar: r.avatar, isAdmin: !!r.is_admin } : null;
    },
    onAuthChange(cb) {
      const { data } = sb.auth.onAuthStateChange((event) => cb(event));
      return () => data.subscription.unsubscribe();
    },
    async signUp(email, password, nickname) {
      const { data, error } = await sb.auth.signUp({
        email, password,
        options: { data: { nickname }, emailRedirectTo: window.location.origin },
      });
      if (error) throw new Error(error.message);
      return { needsConfirm: !data.session };
    },
    async signIn(email, password) {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
    },
    signInGoogle: google
      ? async () => {
          const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin } });
          if (error) throw new Error(error.message);
        }
      : undefined,
    async signOut() { await sb.auth.signOut(); },
    async resetPassword(email) {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
      if (error) throw new Error(error.message);
    },
    async updatePassword(password) {
      const { error } = await sb.auth.updateUser({ password });
      if (error) throw new Error(error.message);
    },
    async updateProfile(patch) {
      const id = await uid();
      const upd: Row = {};
      if (patch.nickname !== undefined) upd.nickname = patch.nickname;
      if (patch.avatar !== undefined) upd.avatar = patch.avatar;
      const { error } = await sb.from("profiles").update(upd).eq("id", id);
      if (error) throw new Error(error.message.includes("duplicate") || error.code === "23505" ? "nickname_taken" : error.message);
    },
    async deleteAccount() {
      const id = await uid();
      // remove own photos first (storage rows are not cascaded by the database)
      const { data: files } = await sb.storage.from("post-photos").list(id, { limit: 1000 });
      if (files?.length) await sb.storage.from("post-photos").remove(files.map((f) => `${id}/${f.name}`));
      await rpc("delete_my_account");
      await sb.auth.signOut();
    },
    async exportMine() {
      const id = await uid();
      const [profile, signups, logs, posts, certs, vouchers] = await Promise.all([
        sb.from("profiles").select("id,nickname,avatar,created_at").eq("id", id),
        sb.from("signups").select("*").eq("user_id", id),
        sb.from("progress_logs").select("*").eq("user_id", id),
        sb.from("posts").select("*").eq("user_id", id),
        sb.from("certificates").select("*").eq("user_id", id),
        sb.from("vouchers").select("*").eq("user_id", id),
      ]);
      const { data: u } = await sb.auth.getUser();
      return {
        exported_at: new Date().toISOString(), email: u.user?.email,
        profile: profile.data, signups: signups.data, progress_logs: logs.data, posts: posts.data,
        certificates: certs.data, vouchers: vouchers.data,
      };
    },

    async impact(): Promise<Impact> {
      const r = await rpc<Row>("impact_stats");
      return { members: num(r.members), km: num(r.km), steps: num(r.steps), kg: num(r.kg), certificates: num(r.certificates) };
    },
    async challenges() {
      const { data, error } = await sb.from("challenges").select("*").order("starts_on", { ascending: false });
      if (error) throw new Error(error.message);
      const ov = await rpc<Row[]>("challenge_overview");
      const map = new Map<number, Row>((ov ?? []).map((o) => [Number(o.challenge_id), o]));
      return (data ?? []).map((r) => {
        const c = mapChallenge(r);
        const o = map.get(c.id);
        c.participants = num(o?.participants);
        c.total = num(o?.total);
        return c;
      });
    },
    async participants(id): Promise<Participant[]> {
      const rows = await rpc<Row[]>("participants", { p_challenge: id });
      return (rows ?? []).map((r) => ({ nickname: r.nickname, avatar: r.avatar, amount: num(r.amount) }));
    },
    async myJoined() {
      const { data: s } = await sb.auth.getSession();
      if (!s.session) return [];
      const { data, error } = await sb.from("signups").select("challenge_id").eq("user_id", s.session.user.id);
      if (error) throw new Error(error.message);
      return (data ?? []).map((r) => r.challenge_id as number);
    },
    async myProgress() {
      const { data: s } = await sb.auth.getSession();
      if (!s.session) return {};
      const rows = await rpc<Row[]>("my_progress");
      const out: Record<number, number> = {};
      (rows ?? []).forEach((r) => (out[Number(r.challenge_id)] = num(r.total)));
      return out;
    },
    async join(id) {
      const { error } = await sb.from("signups").insert({ challenge_id: id, user_id: await uid() });
      if (error && error.code !== "23505") throw new Error(error.message);
    },
    async leave(id) {
      const { error } = await sb.from("signups").delete().eq("challenge_id", id).eq("user_id", await uid());
      if (error) throw new Error(error.message);
    },
    async logProgress(id, amount, note) {
      return num(await rpc("log_progress", { p_challenge: id, p_amount: amount, p_note: note ?? null }));
    },

    async importActivity(id, km, day, fingerprint) {
      return num(await rpc("import_activity", { p_challenge: id, p_km: km, p_day: day, p_fingerprint: fingerprint }));
    },

    async feed(): Promise<Post[]> {
      const rows = await rpc<Row[]>("feed", { p_limit: 60 });
      return (rows ?? []).map((r) => ({
        id: Number(r.id), body: r.body, photoPath: r.photo_path, photoUrl: photoUrl(r.photo_path),
        distanceKm: r.distance_km === null ? null : num(r.distance_km), challengeId: r.challenge_id === null ? null : Number(r.challenge_id),
        createdAt: r.created_at, nickname: r.nickname, avatar: r.avatar, kudos: num(r.kudos), kudoed: !!r.kudoed, mine: !!r.mine,
      }));
    },
    async createPost(p) {
      const id = await uid();
      let path: string | null = null;
      if (p.photo) {
        const blob = await resizeImage(p.photo, 1400, 0.82);
        path = `${id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
        const up = await sb.storage.from("post-photos").upload(path, blob, { contentType: "image/jpeg", upsert: false });
        if (up.error) throw new Error(up.error.message);
      }
      const { error } = await sb.from("posts").insert({
        user_id: id, body: p.body, challenge_id: p.challengeId, distance_km: p.distanceKm, photo_path: path,
      });
      if (error) {
        if (path) await sb.storage.from("post-photos").remove([path]);
        throw new Error(error.message.includes("rate") ? "rate_limited" : error.message);
      }
    },
    async deletePost(post) {
      const { error } = await sb.from("posts").delete().eq("id", post.id);
      if (error) throw new Error(error.message);
      if (post.photoPath) await sb.storage.from("post-photos").remove([post.photoPath]);
    },
    async toggleKudos(id) { return rpc("toggle_kudos", { p_post: id }); },
    async flagPost(id, reason) { await rpc("flag_post", { p_post: id, p_reason: reason }); },

    async proposals(): Promise<Proposal[]> {
      const rows = await rpc<Row[]>("proposal_list");
      return (rows ?? []).map((r) => ({
        id: Number(r.id), kind: r.kind, title: r.title, description: r.description, place: r.place, status: r.status,
        createdAt: r.created_at, nickname: r.nickname, supports: num(r.supports), supported: !!r.supported,
      }));
    },
    async createProposal(p) {
      await rpc("create_proposal", { p_kind: p.kind, p_title: p.title, p_description: p.description, p_place: p.place });
    },
    async toggleSupport(id) { return rpc("toggle_support", { p_proposal: id }); },

    async myCertificates(): Promise<Certificate[]> {
      const { data: s } = await sb.auth.getSession();
      if (!s.session) return [];
      const { data, error } = await sb.from("certificates").select("*").eq("user_id", s.session.user.id).order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((r) => ({ serial: Number(r.id), code: r.code, challengeId: Number(r.challenge_id), issuedOn: r.issued_on, issuedBy: r.issued_by }));
    },
    async claimCertificate(id) { return mapClaim(await rpc("claim_certificate", { p_challenge: id })); },
    async verifyCertificate(code): Promise<VerifyResult | null> {
      const rows = await rpc<Row[]>("verify_certificate", { p_code: code });
      const r = rows?.[0];
      return r ? { nickname: r.nickname, titleDe: r.title_de, titleEn: r.title_en, issuedOn: r.issued_on, serial: Number(r.serial) } : null;
    },
    async myVouchers(): Promise<Voucher[]> {
      const { data: s } = await sb.auth.getSession();
      if (!s.session) return [];
      const { data, error } = await sb.from("vouchers").select("*").eq("user_id", s.session.user.id).order("assigned_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((r) => ({
        id: Number(r.id), code: r.code, partner: r.partner, label: r.label, discount: r.discount,
        assignedAt: r.assigned_at, redeemedAt: r.redeemed_at,
      }));
    },
    async markVoucherRedeemed(id) { await rpc("mark_voucher_redeemed", { p_voucher: id }); },

    async createChallenge(c) {
      const { error } = await sb.from("challenges").insert({
        kind: c.kind, title_de: c.titleDe, title_en: c.titleEn, desc_de: c.descDe, desc_en: c.descEn, place: c.place,
        lat: c.lat, lng: c.lng, starts_on: c.startsOn, ends_on: c.endsOn, goal: c.goal, featured: c.featured, status: c.status,
      });
      if (error) throw new Error(error.message);
    },
    async setChallengeStatus(id, status) {
      const { error } = await sb.from("challenges").update({ status }).eq("id", id);
      if (error) throw new Error(error.message);
    },
    async deleteChallenge(id) {
      const { error } = await sb.from("challenges").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    async approveProposal(id, s, e, g) { await rpc("approve_proposal", { p_proposal: id, p_starts: s, p_ends: e, p_goal: g }); },
    async rejectProposal(id) { await rpc("reject_proposal", { p_proposal: id }); },
    async mintVouchers(label, discount, codes) { return num(await rpc("mint_vouchers", { p_label: label, p_discount: discount, p_codes: codes })); },
    async voucherStats(): Promise<VoucherStats> {
      const r = await rpc<Row>("voucher_stats");
      return { total: num(r.total), available: num(r.available), assigned: num(r.assigned), redeemed: num(r.redeemed) };
    },
    async adminFlags(): Promise<FlagItem[]> {
      const rows = await rpc<Row[]>("admin_flags");
      return (rows ?? []).map((r) => ({
        postId: Number(r.post_id), body: r.body, photoUrl: photoUrl(r.photo_path), nickname: r.nickname,
        flags: num(r.flags), reasons: r.reasons ?? [], hidden: !!r.hidden,
      }));
    },
    async resolveFlag(id, hide) { await rpc("resolve_flag", { p_post: id, p_hide: hide }); },
    async issueCertificate(nick, id) { return mapClaim(await rpc("issue_certificate", { p_nickname: nick, p_challenge: id })); },
  };
}
