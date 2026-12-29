-- Allow one short-lived, non-student QA receipt while the public intake gate is closed.
-- The operator sets the hashed receipt and expiry in service-only voyage_state.
begin;
create function public.voyage_qa_allowed(p_id text,p_digest text)
returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select 1 from public.voyage_state
 where key='qa/upload-v1' and value->>'id'=p_id and value->>'digest'=p_digest
 and (value->>'until')::timestamptz>pg_catalog.now()
 and (value->>'until')::timestamptz<=pg_catalog.now()+interval '30 minutes');
$$;
revoke all on function public.voyage_qa_allowed(text,text) from public, anon, authenticated;
grant execute on function public.voyage_qa_allowed(text,text) to service_role;
create or replace function public.voyage_reserve(p_id text,p_data jsonb,p_size bigint,p_digest text)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(20271228);
 if not exists(select 1 from public.voyage_config where id and intake_enabled) then
  if not public.voyage_qa_allowed(p_id,p_digest) or p_size>1024 or p_data->>'name' is distinct from 'VOYAGE-SYNTHETIC-QA-TEST.txt' or p_data->'answers'->>'fullName' is distinct from 'SYNTHETIC QA TEST — NOT A STUDENT' or p_data->'answers'->>'email' is distinct from 'voyage-synthetic@example.com' then return false; end if;
 end if;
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
create or replace function public.voyage_finalize(p_id text,p_digest text)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if not exists(select 1 from public.voyage_config where id and intake_enabled) then
  if not public.voyage_qa_allowed(p_id,p_digest) then return false; end if;
 end if;
 update public.voyage_entries e set complete=true
 where e.id=p_id and e.upload_digest=p_digest
 and exists(select 1 from storage.objects o where o.bucket_id='voyage-private'
 and o.name=p_id and (o.metadata->>'size')::bigint=e.size);
 return found;
end $$;
revoke all on function public.voyage_finalize(text,text) from public, anon, authenticated;
grant execute on function public.voyage_finalize(text,text) to service_role;
commit;
