-- Banco do VoltaAí na Supabase. As regras de acesso são testadas com: npm run test:banco
create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  specialty text not null check (char_length(specialty) <= 80),
  pix_key text check (char_length(pix_key) <= 77),
  pix_type text check (pix_type in ('cpf','telefone','email','aleatoria')),
  city text check (char_length(city) <= 40), message text check (char_length(message) <= 600)
);
create table public.services (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  interval_days int not null check (interval_days between 1 and 365),
  price numeric(10,2) not null default 0 check (price between 0 and 99999.99),
  unique (id, user_id)
);
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  service_id uuid not null,
  name text not null check (char_length(name) between 1 and 80),
  phone text not null check (phone ~ '^55[0-9]{10,11}$'),
  last_visit date not null, value numeric(10,2) not null default 0 check (value between 0 and 99999.99),
  status text check (status in ('agendou','sem_resposta','nao_quer')), status_at date, contacted_at date,
  unique (user_id, phone), unique (id, user_id),
  foreign key (service_id, user_id) references public.services (id, user_id)
);
create table public.visits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id uuid not null, date date not null,
  value numeric(10,2) not null check (value between 0 and 99999.99), recovered boolean not null,
  unique (user_id, client_id, date),
  foreign key (client_id, user_id) references public.clients (id, user_id) on delete cascade
);
create table public.contacts_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id uuid not null, date date not null default current_date,
  unique (user_id, client_id, date),
  foreign key (client_id, user_id) references public.clients (id, user_id) on delete cascade
);
-- assinatura: a usuária só lê; quem escreve é o servidor (webhook de pagamento)
create table public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  status text not null check (status in ('teste','ativa','atrasada','cancelada')),
  provider_id text unique, current_period_end date
);

-- O Supabase pode dar acesso amplo às tabelas novas por padrão: tira tudo e devolve só o necessário.
do $$
declare t text;
begin
  foreach t in array array['profiles','services','clients','visits','contacts_log','subscriptions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
  foreach t in array array['profiles','services','clients','visits','contacts_log'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy own_rows on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;
grant select on public.subscriptions to authenticated;
create policy own_subscription on public.subscriptions for select to authenticated using ((select auth.uid()) = user_id);

-- Limite do plano grátis no banco: no app seria só um aviso, fácil de burlar pela API.
-- Mantenha o 30 igual a FREE_LIMIT em src/lib/core.ts.
create function public.enforce_free_limit() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.status is not distinct from 'nao_quer' then return new; end if;
  if tg_op = 'UPDATE' and old.user_id = new.user_id and old.status is distinct from 'nao_quer' then return new; end if;
  -- um cadastro por vez por usuária, para pedidos simultâneos não passarem do limite
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text, 0));
  if exists (select 1 from public.subscriptions s where s.user_id = new.user_id and s.status in ('teste','ativa')
             and (s.current_period_end is null or s.current_period_end >= current_date)) then return new; end if;
  if (select count(*) from public.clients c where c.user_id = new.user_id and c.id <> new.id
      and c.status is distinct from 'nao_quer') >= 30 then
    raise exception 'limite do plano gratis' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke execute on function public.enforce_free_limit() from public, anon, authenticated;
create trigger free_limit before insert or update on public.clients
  for each row execute function public.enforce_free_limit();

-- Exclusão de conta (LGPD). A parte com privilégio fica fora do esquema exposto na API
-- e só apaga quem está chamando; o resto dos dados some em cascata.
create schema private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
create function private.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'sem login' using errcode = '42501'; end if;
  delete from auth.users where id = (select auth.uid());
end $$;
create function public.delete_account() returns void
language sql security invoker set search_path = '' as $$ select private.delete_account() $$;
revoke execute on function private.delete_account(), public.delete_account() from public, anon;
grant execute on function private.delete_account(), public.delete_account() to authenticated;

create index on public.services (user_id);
create index on public.clients (service_id);
create index on public.contacts_log (client_id);
