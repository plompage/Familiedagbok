-- =====================================================================
-- PluriDiary fase 2: «Min familie» + tettere tilgangskontroll
-- Kjøres i Supabase → SQL Editor. Alt skjer i én transaksjon:
-- går noe galt, blir ingenting endret.
-- =====================================================================
begin;

-- ---------------------------------------------------------------
-- 1. Hjelpefunksjon: er innlogget bruker admin i familien?
-- ---------------------------------------------------------------
create or replace function public.is_family_admin(fid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.family_members
                 where family_id = fid and user_id = auth.uid() and role = 'admin');
$$;

-- ---------------------------------------------------------------
-- 2. SIKKERHET: stram inn familier og medlemskap
--    Før: alle innloggede kunne se alle familier (med kode) og
--    melde seg inn i hvilken som helst familie uten kode.
--    Nå: man ser bare egne familier, og innmelding skjer kun via
--    funksjoner som sjekker koden eller invitasjonen.
-- ---------------------------------------------------------------
drop policy if exists "Users can view their own families" on public.families;
drop policy if exists "Authenticated users can create a family" on public.families;
drop policy if exists "Users can join or add themselves to a family" on public.family_members;

create policy "Members can view their families" on public.families
  for select to authenticated using (id in (select public.my_family_ids()));
create policy "Admins can rename family" on public.families
  for update to authenticated using (public.is_family_admin(id)) with check (public.is_family_admin(id));

create policy "Admins can change member roles" on public.family_members
  for update to authenticated using (public.is_family_admin(family_id)) with check (public.is_family_admin(family_id));
create policy "Admins can remove members, members can leave" on public.family_members
  for delete to authenticated using (public.is_family_admin(family_id) or user_id = auth.uid());

-- Bare kjente roller
alter table public.family_members drop constraint if exists family_members_role_check;
-- (Gjester kommer i fase 3, sammen med regler for hva de får se.)
alter table public.family_members add constraint family_members_role_check check (role in ('admin', 'member'));
-- Samme bruker kan ikke være med i samme familie to ganger
create unique index if not exists family_members_family_user_uq on public.family_members (family_id, user_id);

-- ---------------------------------------------------------------
-- 3. Personer i «Min familie» (med eller uten konto)
-- ---------------------------------------------------------------
create table if not exists public.persons (
  id            uuid primary key default gen_random_uuid(),
  family_id     uuid not null references public.families(id) on delete cascade,
  name          text not null check (length(trim(name)) > 0),
  relation      text not null default 'annen'
                check (relation in ('meg', 'partner', 'barn', 'forelder', 'besteforelder', 'søsken', 'annen')),
  birth_date    date,                     -- første dag i måneden hvis bare måned er kjent
  birth_precision text not null default 'month' check (birth_precision in ('month', 'day')),
  color         text not null default 'accent',
  portion       numeric(3,2) not null default 1.0 check (portion > 0 and portion <= 3),
  user_id       uuid,                     -- kobling til konto, valgfri
  sort_order    int not null default 0,
  archived      boolean not null default false,
  created_at    timestamptz not null default now()
);
create unique index if not exists persons_family_user_uq on public.persons (family_id, user_id) where user_id is not null;
create index if not exists persons_family_idx on public.persons (family_id);
alter table public.persons enable row level security;

create policy "Members can view persons" on public.persons
  for select to authenticated using (family_id in (select public.my_family_ids()));
create policy "Admins can add persons" on public.persons
  for insert to authenticated with check (public.is_family_admin(family_id));
create policy "Admins can edit persons" on public.persons
  for update to authenticated using (public.is_family_admin(family_id)) with check (public.is_family_admin(family_id));
create policy "Admins can delete persons" on public.persons
  for delete to authenticated using (public.is_family_admin(family_id));

-- ---------------------------------------------------------------
-- 4. Hvem et innlegg gjelder: liste med personer (tom = hele familien)
--    Kolonnen «tag» beholdes, så den gamle versjonen fortsatt virker.
-- ---------------------------------------------------------------
alter table public.entries add column if not exists person_ids uuid[] not null default '{}';
create index if not exists entries_person_ids_idx on public.entries using gin (person_ids);

-- ---------------------------------------------------------------
-- 5. Invitasjoner med lang, tilfeldig lenke-kode
-- ---------------------------------------------------------------
create table if not exists public.invitations (
  id          uuid primary key default gen_random_uuid(),
  family_id   uuid not null references public.families(id) on delete cascade,
  person_id   uuid references public.persons(id) on delete set null,
  role        text not null default 'member' check (role in ('admin', 'member')),
  token       text not null unique default replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
  created_by  uuid default auth.uid(),
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '14 days',
  used_by     uuid,
  used_at     timestamptz
);
alter table public.invitations enable row level security;
create policy "Admins can view invitations" on public.invitations
  for select to authenticated using (public.is_family_admin(family_id));
create policy "Admins can create invitations" on public.invitations
  for insert to authenticated with check (public.is_family_admin(family_id));
create policy "Admins can delete invitations" on public.invitations
  for delete to authenticated using (public.is_family_admin(family_id));

-- ---------------------------------------------------------------
-- 6. Funksjoner for å opprette og bli med i en familie
-- ---------------------------------------------------------------
-- Kobler en konto til en person: finnes en person uten konto med samme navn, brukes den.
create or replace function public._link_person(p_family uuid, p_user uuid, p_name text, p_person uuid, p_relation text)
returns uuid language plpgsql security definer set search_path = public as $$
declare pid uuid;
begin
  select id into pid from persons where family_id = p_family and user_id = p_user;
  if pid is not null then return pid; end if;
  if p_person is not null then
    update persons set user_id = p_user where id = p_person and family_id = p_family and user_id is null returning id into pid;
  end if;
  if pid is null then
    update persons set user_id = p_user
      where id = (select id from persons where family_id = p_family and user_id is null and not archived
                  and lower(trim(name)) = lower(trim(p_name)) order by created_at limit 1)
      returning id into pid;
  end if;
  if pid is null then
    insert into persons (family_id, name, relation, user_id, sort_order)
      values (p_family, trim(p_name), p_relation, p_user, (select coalesce(max(sort_order), 0) + 1 from persons where family_id = p_family))
      returning id into pid;
  end if;
  return pid;
end $$;
revoke all on function public._link_person(uuid, uuid, text, uuid, text) from public, anon, authenticated;

create or replace function public.create_family(p_family_name text, p_display_name text)
returns json language plpgsql security definer set search_path = public as $$
declare fam families; mem family_members; uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Du må være logget inn.'; end if;
  if coalesce(trim(p_display_name), '') = '' then raise exception 'Skriv inn navnet ditt.'; end if;
  insert into families (name, created_by) values (coalesce(nullif(trim(p_family_name), ''), 'Vår familie'), uid) returning * into fam;
  insert into family_members (family_id, user_id, display_name, role) values (fam.id, uid, trim(p_display_name), 'admin') returning * into mem;
  perform _link_person(fam.id, uid, p_display_name, null, 'meg');
  return json_build_object('family', row_to_json(fam), 'member', row_to_json(mem));
end $$;

create or replace function public.join_family(p_code text, p_display_name text)
returns json language plpgsql security definer set search_path = public as $$
declare fam families; mem family_members; uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Du må være logget inn.'; end if;
  if coalesce(trim(p_display_name), '') = '' then raise exception 'Skriv inn navnet ditt.'; end if;
  select * into fam from families where invite_code = upper(trim(p_code));
  if fam.id is null then raise exception 'Fant ingen familie med denne koden. Sjekk at koden er skrevet riktig.'; end if;
  select * into mem from family_members where family_id = fam.id and user_id = uid;
  if mem.id is null then
    insert into family_members (family_id, user_id, display_name, role) values (fam.id, uid, trim(p_display_name), 'member') returning * into mem;
  end if;
  perform _link_person(fam.id, uid, p_display_name, null, 'annen');
  return json_build_object('family', row_to_json(fam), 'member', row_to_json(mem));
end $$;

create or replace function public.accept_invitation(p_token text, p_display_name text)
returns json language plpgsql security definer set search_path = public as $$
declare inv invitations; fam families; mem family_members; uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Du må være logget inn.'; end if;
  select * into inv from invitations where token = trim(p_token) for update;
  if inv.id is null then raise exception 'Invitasjonen finnes ikke.'; end if;
  if inv.used_at is not null then raise exception 'Invitasjonen er allerede brukt. Be om en ny.'; end if;
  if inv.expires_at < now() then raise exception 'Invitasjonen har gått ut. Be om en ny.'; end if;
  select * into fam from families where id = inv.family_id;
  select * into mem from family_members where family_id = fam.id and user_id = uid;
  if mem.id is null then
    insert into family_members (family_id, user_id, display_name, role)
      values (fam.id, uid, coalesce(nullif(trim(p_display_name), ''), 'Ny'), inv.role) returning * into mem;
  end if;
  perform _link_person(fam.id, uid, coalesce(nullif(trim(p_display_name), ''), mem.display_name), inv.person_id, 'annen');
  update invitations set used_by = uid, used_at = now() where id = inv.id;
  return json_build_object('family', row_to_json(fam), 'member', row_to_json(mem));
end $$;

-- Lar admin lage ny familiekode (f.eks. hvis den gamle er delt for vidt)
create or replace function public.new_invite_code(p_family uuid)
returns text language plpgsql security definer set search_path = public as $$
declare code text;
begin
  if not is_family_admin(p_family) then raise exception 'Bare admin kan lage ny kode.'; end if;
  code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  update families set invite_code = code where id = p_family;
  return code;
end $$;

revoke all on function public.create_family(text, text), public.join_family(text, text),
  public.accept_invitation(text, text), public.new_invite_code(uuid) from public, anon;
grant execute on function public.create_family(text, text), public.join_family(text, text),
  public.accept_invitation(text, text), public.new_invite_code(uuid), public.is_family_admin(uuid) to authenticated;

-- ---------------------------------------------------------------
-- 7. Flytt over dagens data
-- ---------------------------------------------------------------
-- Den som opprettet familien er admin
update public.family_members fm set role = 'admin'
  from public.families f where f.id = fm.family_id and f.created_by = fm.user_id and fm.role <> 'admin';

-- Hver konto blir en person i familien sin
insert into public.persons (family_id, name, relation, user_id, sort_order)
select fm.family_id, fm.display_name,
       case when f.created_by = fm.user_id then 'meg' else 'partner' end,
       fm.user_id, row_number() over (partition by fm.family_id order by fm.joined_at)
from public.family_members fm join public.families f on f.id = fm.family_id
where not exists (select 1 from public.persons p where p.family_id = fm.family_id and p.user_id = fm.user_id);

-- Barna fra merkelappene blir personer uten konto
insert into public.persons (family_id, name, relation, color, sort_order)
select distinct e.family_id, e.tag, 'barn', lower(e.tag), case e.tag when 'Liv' then 10 else 11 end
from public.entries e
where e.tag in ('Liv', 'Lara')
  and not exists (select 1 from public.persons p where p.family_id = e.family_id and p.name = e.tag);

-- Innleggene får riktig person (Felles = hele familien = tom liste)
update public.entries e set person_ids = array[p.id]
from public.persons p
where p.family_id = e.family_id and p.name = e.tag and e.tag in ('Liv', 'Lara') and e.person_ids = '{}';

-- Sanntidsoppdatering for personer
do $$ begin
  alter publication supabase_realtime add table public.persons;
exception when duplicate_object then null; end $$;

commit;
