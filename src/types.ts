export type Kind = "run" | "cleanup" | "steps";
export type Lang = "de" | "en";

export interface Profile {
  id: string;
  nickname: string;
  avatar: number;
  isAdmin: boolean;
}

export interface Challenge {
  id: number;
  kind: Kind;
  titleDe: string;
  titleEn: string;
  descDe: string;
  descEn: string;
  place: string;
  lat: number;
  lng: number;
  startsOn: string; // YYYY-MM-DD
  endsOn: string;
  goal: number;
  featured: boolean;
  status: "draft" | "published" | "archived";
  participants: number;
  total: number;
}

export interface NewChallenge {
  kind: Kind;
  titleDe: string;
  titleEn: string;
  descDe: string;
  descEn: string;
  place: string;
  lat: number;
  lng: number;
  startsOn: string;
  endsOn: string;
  goal: number;
  featured: boolean;
  status: "draft" | "published";
}

export interface Participant {
  nickname: string;
  avatar: number;
  amount: number;
}

export interface Post {
  id: number;
  body: string;
  photoPath: string | null;
  photoUrl: string | null;
  distanceKm: number | null;
  challengeId: number | null;
  createdAt: string;
  nickname: string;
  avatar: number;
  kudos: number;
  kudoed: boolean;
  mine: boolean;
}

export interface NewPost {
  body: string;
  challengeId: number | null;
  distanceKm: number | null;
  photo: File | null;
}

export interface Proposal {
  id: number;
  kind: Kind;
  title: string;
  description: string;
  place: string;
  status: "open" | "approved";
  createdAt: string;
  nickname: string;
  supports: number;
  supported: boolean;
}

export interface NewProposal {
  kind: Kind;
  title: string;
  description: string;
  place: string;
}

export interface Certificate {
  serial: number;
  code: string;
  challengeId: number;
  issuedOn: string;
  issuedBy: "auto" | "admin";
}

export interface ClaimResult {
  code: string;
  serial: number;
  isNew: boolean;
  voucher: boolean;
}

export interface Voucher {
  id: number;
  code: string;
  partner: string;
  label: string;
  discount: string;
  assignedAt: string | null;
  redeemedAt: string | null;
}

export interface VoucherStats {
  total: number;
  available: number;
  assigned: number;
  redeemed: number;
}

export interface Impact {
  members: number;
  km: number;
  steps: number;
  kg: number;
  certificates: number;
}

export interface FlagItem {
  postId: number;
  body: string;
  photoUrl: string | null;
  nickname: string;
  flags: number;
  reasons: string[];
  hidden: boolean;
}

export interface VerifyResult {
  nickname: string;
  titleDe: string;
  titleEn: string;
  issuedOn: string;
  serial: number;
}

export interface Backend {
  mode: "live" | "demo";
  // auth
  currentProfile(): Promise<Profile | null>;
  onAuthChange(cb: (event: string) => void): () => void;
  signUp(email: string, password: string, nickname: string): Promise<{ needsConfirm: boolean }>;
  signIn(email: string, password: string): Promise<void>;
  signInGoogle?(): Promise<void>;
  signOut(): Promise<void>;
  resetPassword(email: string): Promise<void>;
  updatePassword(password: string): Promise<void>;
  updateProfile(patch: { nickname?: string; avatar?: number }): Promise<void>;
  deleteAccount(): Promise<void>;
  exportMine(): Promise<unknown>;
  // data
  impact(): Promise<Impact>;
  challenges(): Promise<Challenge[]>;
  participants(challengeId: number): Promise<Participant[]>;
  myJoined(): Promise<number[]>;
  myProgress(): Promise<Record<number, number>>;
  join(challengeId: number): Promise<void>;
  leave(challengeId: number): Promise<void>;
  logProgress(challengeId: number, amount: number, note?: string): Promise<number>;
  importActivity(challengeId: number, km: number, day: string, fingerprint: string): Promise<number>;
  feed(): Promise<Post[]>;
  createPost(p: NewPost): Promise<void>;
  deletePost(post: Post): Promise<void>;
  toggleKudos(postId: number): Promise<{ kudos: number; kudoed: boolean }>;
  flagPost(postId: number, reason: string): Promise<void>;
  proposals(): Promise<Proposal[]>;
  createProposal(p: NewProposal): Promise<void>;
  toggleSupport(id: number): Promise<{ supports: number; supported: boolean }>;
  myCertificates(): Promise<Certificate[]>;
  claimCertificate(challengeId: number): Promise<ClaimResult>;
  verifyCertificate(code: string): Promise<VerifyResult | null>;
  myVouchers(): Promise<Voucher[]>;
  markVoucherRedeemed(id: number): Promise<void>;
  // admin
  createChallenge(c: NewChallenge): Promise<void>;
  setChallengeStatus(id: number, status: "draft" | "published" | "archived"): Promise<void>;
  deleteChallenge(id: number): Promise<void>;
  approveProposal(id: number, startsOn: string, endsOn: string, goal: number): Promise<void>;
  rejectProposal(id: number): Promise<void>;
  mintVouchers(label: string, discount: string, codes: string[]): Promise<number>;
  voucherStats(): Promise<VoucherStats>;
  adminFlags(): Promise<FlagItem[]>;
  resolveFlag(postId: number, hide: boolean): Promise<void>;
  issueCertificate(nickname: string, challengeId: number): Promise<ClaimResult>;
}

declare global {
  interface Window {
    MS_CONFIG?: { url?: string; key?: string; google?: boolean };
  }
}
