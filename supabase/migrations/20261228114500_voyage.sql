-- Dedicated VOYAGE project only. Do not apply to TradeHQ or Competition HQ.
begin;
create table public.voyage_config (
 id boolean primary key default true check (id),
 intake_enabled boolean not null default false,
 invitations_enabled boolean not null default false
);
insert into public.voyage_config default values;
create table public.voyage_owner (
 id boolean primary key default true check (id),
 user_id uuid not null unique references auth.users(id) on delete restrict
);
create table public.voyage_state (
 key text primary key,
 value jsonb not null,
 etag uuid not null default gen_random_uuid()
);
create table public.voyage_entries (
 id text primary key check (id ~ '^[0-9a-f]{64}$'),
 data jsonb not null,
 size bigint not null check (size between 1 and 50000000),
 submitted timestamptz not null default now(),
 upload_digest text not null check (upload_digest ~ '^[0-9a-f]{64}$'),
 complete boolean not null default false,
 created_at timestamptz not null default now()
);
create index voyage_entries_complete_idx on public.voyage_entries (id) where complete;
alter table public.voyage_config enable row level security;
alter table public.voyage_owner enable row level security;
alter table public.voyage_state enable row level security;
alter table public.voyage_entries enable row level security;
revoke all on public.voyage_config, public.voyage_owner, public.voyage_state, public.voyage_entries from public, anon, authenticated;
grant select, insert, update, delete on public.voyage_config, public.voyage_owner, public.voyage_state, public.voyage_entries to service_role;
insert into storage.buckets (id,name,public,file_size_limit)
values ('voyage-private','voyage-private',false,50000000);
-- No bucket policy granting clients access. Explicit restrictive policy protects
-- even if an unrelated permissive policy is later added.
create policy voyage_deny_direct_access on storage.objects as restrictive
 for all to anon, authenticated
 using (bucket_id <> 'voyage-private') with check (bucket_id <> 'voyage-private');

-- Bound all outstanding storage capabilities to the free-tier budget.
-- Count each incomplete reservation at maximum bucket size, not declared size.
create function public.voyage_reserve(p_id text,p_data jsonb,p_size bigint,p_digest text)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(20271228);
 if not exists(select 1 from public.voyage_config where id and intake_enabled) then return false; end if;
 if exists(select 1 from public.voyage_entries where id=p_id) then
  return exists(select 1 from public.voyage_entries where id=p_id and upload_digest=p_digest and size=p_size and data=p_data);
 end if;
 if (select coalesce(sum(case when complete then size else 50000000 end),0) from public.voyage_entries)+50000000>800000000 then return false; end if;
 insert into public.voyage_entries(id,data,size,upload_digest) values(p_id,p_data,p_size,p_digest);
 return true;
end $$;
revoke all on function public.voyage_reserve(text,jsonb,bigint,text) from public, anon, authenticated;
grant execute on function public.voyage_reserve(text,jsonb,bigint,text) to service_role;
-- Storage metadata is the server-side authoritative file-size check.
create function public.voyage_finalize(p_id text,p_digest text)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if not exists(select 1 from public.voyage_config where id and intake_enabled) then return false; end if;
 update public.voyage_entries e set complete=true
 where e.id=p_id and e.upload_digest=p_digest
 and exists(select 1 from storage.objects o where o.bucket_id='voyage-private'
 and o.name=p_id and (o.metadata->>'size')::bigint=e.size);
 return found;
end $$;
revoke all on function public.voyage_finalize(text,text) from public, anon, authenticated;
grant execute on function public.voyage_finalize(text,text) to service_role;
commit;
