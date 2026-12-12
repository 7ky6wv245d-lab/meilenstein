-- =====================================================================
-- Meilenstein database schema (Supabase / PostgreSQL)
-- Run the WHOLE file once in Supabase: SQL Editor -> New query -> paste -> Run.
-- It is safe to run again later (idempotent).
-- Make yourself admin afterwards (see the bottom of this file).
-- =====================================================================

-- ---------- helpers ----------
create or replace function public.berlin_today() returns date
language sql stable as $$ select (now() at time zone 'Europe/Berlin')::date $$;

-- ---------- profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (nickname ~ '^[[:alnum:] ._-]{3,24}$'),
  avatar int not null default 0 check (avatar between 0 and 7),
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index if not exists profiles_nickname_key on public.profiles (lower(nickname));

create or replace function public.is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false)
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare nk text;
begin
  nk := trim(coalesce(new.raw_user_meta_data->>'nickname', ''));
  if nk !~ '^[[:alnum:] ._-]{3,24}$' or exists (select 1 from public.profiles where lower(nickname) = lower(nk)) then
    nk := 'Gast-' || substr(replace(new.id::text, '-', ''), 1, 8);
  end if;
  insert into public.profiles (id, nickname, avatar)
  values (new.id, nk, abs(hashtext(new.id::text)) % 8);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select (id, nickname, avatar) on public.profiles to anon, authenticated;
grant update (nickname, avatar) on public.profiles to authenticated;
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select using (true);
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create or replace function public.my_profile()
returns table (id uuid, nickname text, avatar int, is_admin boolean)
language sql security definer stable set search_path = public as $$
  select p.id, p.nickname, p.avatar, p.is_admin from public.profiles p where p.id = auth.uid()
$$;

-- ---------- challenges ----------
create table if not exists public.challenges (
  id bigint generated always as identity primary key,
  slug text unique,
  kind text not null check (kind in ('run', 'cleanup', 'steps')),
  title_de text not null check (char_length(title_de) between 3 and 90),
  title_en text not null check (char_length(title_en) between 3 and 90),
  desc_de text not null default '' check (char_length(desc_de) <= 600),
  desc_en text not null default '' check (char_length(desc_en) <= 600),
  place text not null default 'Berlin',
  lat double precision not null default 52.52,
  lng double precision not null default 13.405,
  starts_on date not null,
  ends_on date not null,
  goal numeric not null check (goal > 0),
  featured boolean not null default false,
  status text not null default 'published' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on)
);
alter table public.challenges enable row level security;
drop policy if exists ch_read on public.challenges;
create policy ch_read on public.challenges for select using (status <> 'draft' or public.is_admin());
drop policy if exists ch_admin on public.challenges;
create policy ch_admin on public.challenges for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------- sign-ups and progress ----------
create table if not exists public.signups (
  challenge_id bigint not null references public.challenges(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (challenge_id, user_id)
);
alter table public.signups enable row level security;
drop policy if exists su_read on public.signups;
create policy su_read on public.signups for select to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists su_insert on public.signups;
create policy su_insert on public.signups for insert to authenticated with check (
  user_id = auth.uid()
  and exists (select 1 from public.challenges c where c.id = challenge_id and c.status = 'published')
);
drop policy if exists su_delete on public.signups;
create policy su_delete on public.signups for delete to authenticated using (user_id = auth.uid());

create table if not exists public.progress_logs (
  id bigint generated always as identity primary key,
  challenge_id bigint not null references public.challenges(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric not null check (amount > 0),
  note text check (note is null or char_length(note) <= 200),
  logged_at timestamptz not null default now()
);
create index if not exists progress_logs_ch_user on public.progress_logs (challenge_id, user_id);
alter table public.progress_logs enable row level security;
drop policy if exists pl_read on public.progress_logs;
create policy pl_read on public.progress_logs for select to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists pl_delete on public.progress_logs;
create policy pl_delete on public.progress_logs for delete to authenticated using (user_id = auth.uid());

create or replace function public.log_progress(p_challenge bigint, p_amount numeric, p_note text default null)
returns numeric language plpgsql security definer set search_path = public as $$
declare c public.challenges; cap numeric; tot numeric; today date := public.berlin_today();
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select * into c from public.challenges where id = p_challenge and status = 'published';
  if not found then raise exception 'challenge_not_found'; end if;
  if not exists (select 1 from public.signups where challenge_id = p_challenge and user_id = auth.uid()) then
    raise exception 'not_joined';
  end if;
  if today < c.starts_on or today > c.ends_on then raise exception 'outside_dates'; end if;
  cap := case c.kind when 'steps' then 60000 when 'run' then 100 else 200 end;
  if p_amount is null or p_amount <= 0 or p_amount > cap then raise exception 'invalid_amount'; end if;
  insert into public.progress_logs (challenge_id, user_id, amount, note)
  values (p_challenge, auth.uid(), p_amount, nullif(trim(p_note), ''));
  select coalesce(sum(amount), 0) into tot from public.progress_logs
    where challenge_id = p_challenge and user_id = auth.uid();
  return tot;
end $$;

create or replace function public.challenge_overview()
returns table (challenge_id bigint, participants bigint, total numeric)
language sql security definer stable set search_path = public as $$
  select c.id,
    (select count(*) from public.signups s where s.challenge_id = c.id),
    coalesce((select sum(l.amount) from public.progress_logs l where l.challenge_id = c.id), 0)
  from public.challenges c where c.status <> 'draft' or public.is_admin()
$$;

create or replace function public.my_progress()
returns table (challenge_id bigint, total numeric)
language sql security definer stable set search_path = public as $$
  select l.challenge_id, sum(l.amount) from public.progress_logs l where l.user_id = auth.uid() group by l.challenge_id
$$;

create or replace function public.participants(p_challenge bigint)
returns table (nickname text, avatar int, amount numeric)
language sql security definer stable set search_path = public as $$
  select pr.nickname, pr.avatar,
    coalesce((select sum(l.amount) from public.progress_logs l where l.challenge_id = s.challenge_id and l.user_id = s.user_id), 0)
  from public.signups s join public.profiles pr on pr.id = s.user_id
  where s.challenge_id = p_challenge order by 3 desc, pr.nickname limit 100
$$;

-- ---------- community wall ----------
create table if not exists public.posts (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  challenge_id bigint references public.challenges(id) on delete set null,
  body text not null check (char_length(body) between 1 and 500),
  photo_path text,
  distance_km numeric check (distance_km is null or (distance_km > 0 and distance_km <= 500)),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists posts_created on public.posts (created_at desc);
alter table public.posts enable row level security;
drop policy if exists posts_read on public.posts;
create policy posts_read on public.posts for select using (not hidden or user_id = auth.uid() or public.is_admin());
drop policy if exists posts_insert on public.posts;
create policy posts_insert on public.posts for insert to authenticated with check (
  user_id = auth.uid() and hidden = false
  and (photo_path is null or photo_path like auth.uid()::text || '/%')
);
drop policy if exists posts_delete on public.posts;
create policy posts_delete on public.posts for delete to authenticated using (user_id = auth.uid() or public.is_admin());

create or replace function public.posts_rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.posts where user_id = new.user_id and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'rate_limited';
  end if;
  return new;
end $$;
drop trigger if exists posts_rate on public.posts;
create trigger posts_rate before insert on public.posts for each row execute function public.posts_rate_limit();

create table if not exists public.kudos (
  post_id bigint not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
alter table public.kudos enable row level security;

create or replace function public.toggle_kudos(p_post bigint) returns json
language plpgsql security definer set search_path = public as $$
declare n bigint; mine boolean;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if not exists (select 1 from public.posts where id = p_post and not hidden) then raise exception 'post_not_found'; end if;
  if exists (select 1 from public.kudos where post_id = p_post and user_id = auth.uid()) then
    delete from public.kudos where post_id = p_post and user_id = auth.uid(); mine := false;
  else
    insert into public.kudos (post_id, user_id) values (p_post, auth.uid()); mine := true;
  end if;
  select count(*) into n from public.kudos where post_id = p_post;
  return json_build_object('kudos', n, 'kudoed', mine);
end $$;

create or replace function public.feed(p_limit int default 40)
returns table (id bigint, body text, photo_path text, distance_km numeric, challenge_id bigint,
  created_at timestamptz, nickname text, avatar int, kudos bigint, kudoed boolean, mine boolean)
language sql security definer stable set search_path = public as $$
  select p.id, p.body, p.photo_path, p.distance_km, p.challenge_id, p.created_at, pr.nickname, pr.avatar,
    (select count(*) from public.kudos k where k.post_id = p.id),
    exists (select 1 from public.kudos k where k.post_id = p.id and k.user_id = auth.uid()),
    (p.user_id = auth.uid())
  from public.posts p join public.profiles pr on pr.id = p.user_id
  where not p.hidden order by p.created_at desc limit least(greatest(p_limit, 1), 100)
$$;

-- moderation
create table if not exists public.flags (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reason text check (reason is null or char_length(reason) <= 200),
  resolved boolean not null default false,
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);
alter table public.flags enable row level security;

create or replace function public.flag_post(p_post bigint, p_reason text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  insert into public.flags (post_id, user_id, reason) values (p_post, auth.uid(), nullif(trim(p_reason), ''))
  on conflict (post_id, user_id) do nothing;
end $$;

create or replace function public.admin_flags()
returns table (post_id bigint, body text, photo_path text, nickname text, flags bigint, reasons text[], hidden boolean)
language plpgsql security definer stable set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query
    select p.id, p.body, p.photo_path, pr.nickname,
      count(f.id), array_remove(array_agg(f.reason), null), p.hidden
    from public.flags f join public.posts p on p.id = f.post_id join public.profiles pr on pr.id = p.user_id
    where not f.resolved group by p.id, pr.nickname order by count(f.id) desc, p.id desc;
end $$;

create or replace function public.resolve_flag(p_post bigint, p_hide boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_hide then update public.posts set hidden = true where id = p_post; end if;
  update public.flags set resolved = true where post_id = p_post;
end $$;

-- ---------- proposals ----------
create table if not exists public.proposals (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('run', 'cleanup', 'steps')),
  title text not null check (char_length(title) between 3 and 80),
  description text not null default '' check (char_length(description) <= 400),
  place text not null default 'Berlin' check (char_length(place) <= 80),
  status text not null default 'open' check (status in ('open', 'approved', 'rejected')),
  challenge_id bigint references public.challenges(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.proposals enable row level security;

create table if not exists public.proposal_supports (
  proposal_id bigint not null references public.proposals(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (proposal_id, user_id)
);
alter table public.proposal_supports enable row level security;

create or replace function public.proposal_list()
returns table (id bigint, kind text, title text, description text, place text, status text,
  created_at timestamptz, nickname text, supports bigint, supported boolean)
language sql security definer stable set search_path = public as $$
  select p.id, p.kind, p.title, p.description, p.place, p.status, p.created_at, pr.nickname,
    (select count(*) from public.proposal_supports s where s.proposal_id = p.id),
    exists (select 1 from public.proposal_supports s where s.proposal_id = p.id and s.user_id = auth.uid())
  from public.proposals p join public.profiles pr on pr.id = p.user_id
  where p.status <> 'rejected' order by (p.status = 'open') desc, p.created_at desc limit 50
$$;

create or replace function public.create_proposal(p_kind text, p_title text, p_description text, p_place text)
returns bigint language plpgsql security definer set search_path = public as $$
declare new_id bigint;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if (select count(*) from public.proposals where user_id = auth.uid() and status = 'open') >= 3 then
    raise exception 'too_many_proposals';
  end if;
  insert into public.proposals (user_id, kind, title, description, place)
  values (auth.uid(), p_kind, trim(p_title), coalesce(trim(p_description), ''), coalesce(nullif(trim(p_place), ''), 'Berlin'))
  returning id into new_id;
  insert into public.proposal_supports (proposal_id, user_id) values (new_id, auth.uid());
  return new_id;
end $$;

create or replace function public.toggle_support(p_proposal bigint) returns json
language plpgsql security definer set search_path = public as $$
declare n bigint; mine boolean;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if not exists (select 1 from public.proposals where id = p_proposal and status = 'open') then raise exception 'proposal_not_open'; end if;
  if exists (select 1 from public.proposal_supports where proposal_id = p_proposal and user_id = auth.uid()) then
    delete from public.proposal_supports where proposal_id = p_proposal and user_id = auth.uid(); mine := false;
  else
    insert into public.proposal_supports (proposal_id, user_id) values (p_proposal, auth.uid()); mine := true;
  end if;
  select count(*) into n from public.proposal_supports where proposal_id = p_proposal;
  return json_build_object('supports', n, 'supported', mine);
end $$;

create or replace function public.approve_proposal(p_proposal bigint, p_starts date, p_ends date, p_goal numeric)
returns bigint language plpgsql security definer set search_path = public as $$
declare pr public.proposals; cid bigint;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select * into pr from public.proposals where id = p_proposal and status = 'open';
  if not found then raise exception 'proposal_not_open'; end if;
  insert into public.challenges (kind, title_de, title_en, desc_de, desc_en, place, starts_on, ends_on, goal)
  values (pr.kind, pr.title, pr.title, pr.description, pr.description, pr.place, p_starts, p_ends, p_goal)
  returning id into cid;
  update public.proposals set status = 'approved', challenge_id = cid where id = p_proposal;
  return cid;
end $$;

create or replace function public.reject_proposal(p_proposal bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.proposals set status = 'rejected' where id = p_proposal and status = 'open';
end $$;

-- ---------- certificates and vouchers ----------
create table if not exists public.certificates (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  challenge_id bigint not null references public.challenges(id) on delete cascade,
  code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  issued_on date not null default public.berlin_today(),
  issued_by text not null default 'auto' check (issued_by in ('auto', 'admin')),
  created_at timestamptz not null default now(),
  unique (user_id, challenge_id)
);
alter table public.certificates enable row level security;
drop policy if exists cert_read on public.certificates;
create policy cert_read on public.certificates for select to authenticated using (user_id = auth.uid() or public.is_admin());

create table if not exists public.vouchers (
  id bigint generated always as identity primary key,
  code text not null unique,
  partner text not null default 'Seedshirt.de',
  label text not null default '',
  discount text not null default '',
  user_id uuid references public.profiles(id) on delete set null,
  certificate_id bigint references public.certificates(id) on delete set null,
  assigned_at timestamptz,
  redeemed_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.vouchers enable row level security;
drop policy if exists vo_read on public.vouchers;
create policy vo_read on public.vouchers for select to authenticated using (user_id = auth.uid() or public.is_admin());

create or replace function public.award_certificate(p_user uuid, p_challenge bigint, p_by text)
returns json language plpgsql security definer set search_path = public as $$
declare cert public.certificates; got_voucher boolean := false; vid bigint; is_new boolean := false;
begin
  select * into cert from public.certificates where user_id = p_user and challenge_id = p_challenge;
  if not found then
    insert into public.certificates (user_id, challenge_id, issued_by) values (p_user, p_challenge, p_by)
    returning * into cert;
    is_new := true;
    select v.id into vid from public.vouchers v where v.user_id is null order by v.id limit 1 for update skip locked;
    if vid is not null then
      update public.vouchers set user_id = p_user, certificate_id = cert.id, assigned_at = now() where id = vid;
      got_voucher := true;
    end if;
  end if;
  return json_build_object('code', cert.code, 'serial', cert.id, 'is_new', is_new, 'voucher', got_voucher);
end $$;
revoke execute on function public.award_certificate(uuid, bigint, text) from public, anon, authenticated;

create or replace function public.claim_certificate(p_challenge bigint) returns json
language plpgsql security definer set search_path = public as $$
declare c public.challenges; tot numeric;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select * into c from public.challenges where id = p_challenge and status <> 'draft';
  if not found then raise exception 'challenge_not_found'; end if;
  if not exists (select 1 from public.signups where challenge_id = p_challenge and user_id = auth.uid()) then
    raise exception 'not_joined';
  end if;
  select coalesce(sum(amount), 0) into tot from public.progress_logs where challenge_id = p_challenge and user_id = auth.uid();
  if tot < c.goal then raise exception 'goal_not_reached'; end if;
  return public.award_certificate(auth.uid(), p_challenge, 'auto');
end $$;

create or replace function public.issue_certificate(p_nickname text, p_challenge bigint) returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select id into uid from public.profiles where lower(nickname) = lower(trim(p_nickname));
  if uid is null then raise exception 'member_not_found'; end if;
  if not exists (select 1 from public.challenges where id = p_challenge) then raise exception 'challenge_not_found'; end if;
  return public.award_certificate(uid, p_challenge, 'admin');
end $$;

create or replace function public.verify_certificate(p_code text)
returns table (nickname text, title_de text, title_en text, issued_on date, serial bigint)
language sql security definer stable set search_path = public as $$
  select pr.nickname, c.title_de, c.title_en, ce.issued_on, ce.id
  from public.certificates ce join public.profiles pr on pr.id = ce.user_id join public.challenges c on c.id = ce.challenge_id
  where ce.code = upper(trim(p_code))
$$;

create or replace function public.mint_vouchers(p_label text, p_discount text, p_codes text[]) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  insert into public.vouchers (code, label, discount)
  select distinct upper(trim(x)), coalesce(trim(p_label), ''), coalesce(trim(p_discount), '')
  from unnest(p_codes) as x where char_length(trim(x)) between 4 and 40
  on conflict (code) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.voucher_stats() returns json
language plpgsql security definer stable set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return (select json_build_object(
    'total', count(*), 'available', count(*) filter (where user_id is null),
    'assigned', count(*) filter (where user_id is not null), 'redeemed', count(*) filter (where redeemed_at is not null)
  ) from public.vouchers);
end $$;

create or replace function public.mark_voucher_redeemed(p_voucher bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  update public.vouchers set redeemed_at = coalesce(redeemed_at, now()) where id = p_voucher and user_id = auth.uid();
end $$;

create or replace function public.impact_stats() returns json
language sql security definer stable set search_path = public as $$
  select json_build_object(
    'members', (select count(*) from public.profiles),
    'km', coalesce((select sum(l.amount) from public.progress_logs l join public.challenges c on c.id = l.challenge_id where c.kind = 'run'), 0),
    'steps', coalesce((select sum(l.amount) from public.progress_logs l join public.challenges c on c.id = l.challenge_id where c.kind = 'steps'), 0),
    'kg', coalesce((select sum(l.amount) from public.progress_logs l join public.challenges c on c.id = l.challenge_id where c.kind = 'cleanup'), 0),
    'certificates', (select count(*) from public.certificates)
  )
$$;

-- ---------- account deletion ----------
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  delete from auth.users where id = auth.uid();
end $$;

-- ---------- photo storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-photos', 'post-photos', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 3145728,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "photos read" on storage.objects;
create policy "photos read" on storage.objects for select using (bucket_id = 'post-photos');
drop policy if exists "photos insert own" on storage.objects;
create policy "photos insert own" on storage.objects for insert to authenticated
  with check (bucket_id = 'post-photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "photos delete own" on storage.objects;
create policy "photos delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'post-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- starter challenges (only inserted once) ----------
insert into public.challenges (slug, kind, title_de, title_en, desc_de, desc_en, place, lat, lng, starts_on, ends_on, goal, featured) values
('tempelhof-sunset-10k', 'run', 'Tempelhof Sunset 10k', 'Tempelhof Sunset 10k',
 'Zehn Kilometer auf der Rollbahn des Tempelhofer Felds, am besten zum Sonnenuntergang. Du kannst sie am Stück laufen oder in Etappen sammeln.',
 'Ten kilometres on the runways of Tempelhofer Feld, ideally at sunset. Run them in one go or collect them in stages.',
 'Tempelhofer Feld', 52.4730, 13.4010, public.berlin_today(), public.berlin_today() + 90, 10, true),
('spreeufer-cleanup-sprint', 'cleanup', 'Spreeufer Clean-up Sprint', 'Spreeufer Clean-up Sprint',
 'Sammle am Spreeufer zwischen Oberbaumbrücke und Treptower Park Müll und trage das Gewicht ein. Handschuhe und Beutel bringst du selbst mit.',
 'Collect litter along the Spree between Oberbaumbrücke and Treptower Park and log the weight. Bring your own gloves and bags.',
 'Spreeufer, Friedrichshain', 52.5016, 13.4455, date '2027-03-20', date '2027-06-20', 5, false),
('winter-100k-schritte', 'steps', '100.000 Schritte Winter-Challenge', '100,000 Steps Winter Challenge',
 'Geh dir den Winter warm: 100.000 Schritte in Berlin, verteilt wie du magst. Trage deine Schritte täglich ein.',
 'Walk the winter warm: 100,000 steps in Berlin, spread however you like. Log your steps daily.',
 'Berlin', 52.5200, 13.4050, public.berlin_today(), public.berlin_today() + 45, 100000, false),
('tiergarten-plogging-morning', 'cleanup', 'Tiergarten Plogging Morning', 'Tiergarten Plogging Morning',
 'Laufen und aufheben: Plogge eine Runde durch den Tiergarten und trage ein, wie viel Müll du gesammelt hast.',
 'Run and pick up: plog a lap through Tiergarten and log how much litter you collected.',
 'Tiergarten', 52.5145, 13.3501, date '2027-04-10', date '2027-07-10', 5, false),
('mauerweg-ultra-cleanup', 'run', 'Mauerweg Ultra Clean-up', 'Mauerweg Ultra Clean-up',
 'Ein Marathon in Etappen entlang des Mauerwegs, ab Bernauer Straße. 42 Kilometer, ein Weg voller Geschichte.',
 'A marathon in stages along the Berlin Wall Trail, starting at Bernauer Straße. 42 kilometres along a path full of history.',
 'Mauerweg, Bernauer Straße', 52.5352, 13.3903, public.berlin_today(), public.berlin_today() + 120, 42, false)
on conflict (slug) do nothing;

notify pgrst, 'reload schema';

-- =====================================================================
-- Make yourself admin: first register on your website, then run:
--   update public.profiles set is_admin = true
--   where id = (select id from auth.users where email = 'DEINE@EMAIL.DE');
-- =====================================================================

-- ---------- hardening: who may call which function (applied on the live project) ----------
alter function public.berlin_today() set search_path = public;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.posts_rate_limit() from public, anon, authenticated;
revoke execute on function public.my_profile() from public, anon;
revoke execute on function public.my_progress() from public, anon;
revoke execute on function public.log_progress(bigint, numeric, text) from public, anon;
revoke execute on function public.toggle_kudos(bigint) from public, anon;
revoke execute on function public.flag_post(bigint, text) from public, anon;
revoke execute on function public.admin_flags() from public, anon;
revoke execute on function public.resolve_flag(bigint, boolean) from public, anon;
revoke execute on function public.create_proposal(text, text, text, text) from public, anon;
revoke execute on function public.toggle_support(bigint) from public, anon;
revoke execute on function public.approve_proposal(bigint, date, date, numeric) from public, anon;
revoke execute on function public.reject_proposal(bigint) from public, anon;
revoke execute on function public.claim_certificate(bigint) from public, anon;
revoke execute on function public.issue_certificate(text, bigint) from public, anon;
revoke execute on function public.mint_vouchers(text, text, text[]) from public, anon;
revoke execute on function public.voucher_stats() from public, anon;
revoke execute on function public.mark_voucher_redeemed(bigint) from public, anon;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.challenge_overview() to anon, authenticated;
grant execute on function public.participants(bigint) to anon, authenticated;
grant execute on function public.feed(int) to anon, authenticated;
grant execute on function public.proposal_list() to anon, authenticated;
grant execute on function public.verify_certificate(text) to anon, authenticated;
grant execute on function public.impact_stats() to anon, authenticated;
grant execute on function public.berlin_today() to anon, authenticated;

-- Activity file import (GPX/TCX): one log per activity, de-duplicated by fingerprint
alter table public.progress_logs add column if not exists fingerprint text;
alter table public.progress_logs add column if not exists activity_on date;
create unique index if not exists progress_logs_fp on public.progress_logs (user_id, challenge_id, fingerprint) where fingerprint is not null;

create or replace function public.import_activity(p_challenge bigint, p_km numeric, p_day date, p_fingerprint text)
returns numeric language plpgsql security definer set search_path = public as $$
declare c public.challenges; tot numeric;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select * into c from public.challenges where id = p_challenge and status = 'published';
  if not found then raise exception 'challenge_not_found'; end if;
  if c.kind <> 'run' then raise exception 'invalid_amount'; end if;
  if not exists (select 1 from public.signups where challenge_id = p_challenge and user_id = auth.uid()) then
    raise exception 'not_joined';
  end if;
  if p_day is null or p_day < c.starts_on or p_day > c.ends_on or p_day > public.berlin_today() then raise exception 'outside_dates'; end if;
  if p_km is null or p_km < 0.1 or p_km > 100 then raise exception 'invalid_amount'; end if;
  if p_fingerprint is null or char_length(p_fingerprint) < 8 or char_length(p_fingerprint) > 120 then raise exception 'invalid_amount'; end if;
  begin
    insert into public.progress_logs (challenge_id, user_id, amount, note, fingerprint, activity_on)
    values (p_challenge, auth.uid(), round(p_km, 2), 'import', p_fingerprint, p_day);
  exception when unique_violation then
    raise exception 'duplicate_activity';
  end;
  select coalesce(sum(amount), 0) into tot from public.progress_logs where challenge_id = p_challenge and user_id = auth.uid();
  return tot;
end $$;

revoke execute on function public.import_activity(bigint, numeric, date, text) from public, anon;
grant execute on function public.import_activity(bigint, numeric, date, text) to authenticated;
notify pgrst, 'reload schema';
