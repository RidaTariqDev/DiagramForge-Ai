-- Run this entire file in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.diagrams (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 title text not null,
 diagram_type text not null check (diagram_type in ('flowchart','class','sequence','er','architecture','usecase')),
 prompt text not null,
 mermaid_code text not null,
 execution_log jsonb not null default '[]'::jsonb,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table if not exists public.diagram_versions (
 id uuid primary key default gen_random_uuid(),
 diagram_id uuid not null references public.diagrams(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 version_number integer not null,
 title text not null,
 mermaid_code text not null,
 created_at timestamptz not null default now(),
 unique(diagram_id,version_number)
);

create index if not exists diagrams_user_updated_idx on public.diagrams(user_id,updated_at desc);
create index if not exists versions_diagram_idx on public.diagram_versions(diagram_id,version_number desc);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
 new.updated_at=now();
 return new;
end;
$$;

drop trigger if exists diagrams_set_updated_at on public.diagrams;
create trigger diagrams_set_updated_at before update on public.diagrams
for each row execute function public.set_updated_at();

alter table public.diagrams enable row level security;
alter table public.diagram_versions enable row level security;

drop policy if exists "Owners manage diagrams" on public.diagrams;
create policy "Owners manage diagrams" on public.diagrams for all to authenticated
using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);

drop policy if exists "Owners manage versions" on public.diagram_versions;
create policy "Owners manage versions" on public.diagram_versions for all to authenticated
using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);

grant select,insert,update,delete on public.diagrams to authenticated;
grant select,insert,update,delete on public.diagram_versions to authenticated;
