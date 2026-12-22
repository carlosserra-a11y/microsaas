-- Preparado para a nuvem. AINDA NÃO APLICADO nem testado em um banco.
create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null, specialty text not null,
  pix_key text, pix_type text, city text, message text
);
create table public.services (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null, interval_days int not null check (interval_days between 1 and 365),
  price numeric(10,2) not null default 0,
  unique (id, user_id)
);
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  service_id uuid not null,
  name text not null, phone text not null, last_visit date not null, value numeric(10,2) not null default 0,
  status text check (status in ('agendou','sem_resposta','nao_quer')), status_at date, contacted_at date,
  unique (user_id, phone), unique (id, user_id),
  foreign key (service_id, user_id) references public.services (id, user_id)
);
create table public.visits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id uuid not null, date date not null, value numeric(10,2) not null, recovered boolean not null,
  unique (client_id, date),
  foreign key (client_id, user_id) references public.clients (id, user_id) on delete cascade
);
create table public.contacts_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id uuid not null, date date not null default current_date,
  foreign key (client_id, user_id) references public.clients (id, user_id) on delete cascade
);
-- assinatura: a usuária só lê; quem escreve é o servidor (webhook de pagamento)
create table public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  status text not null check (status in ('teste','ativa','atrasada','cancelada')),
  provider_id text unique, current_period_end date
);

do $$
declare t text;
begin
  foreach t in array array['profiles','services','clients','visits','contacts_log'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy own_rows on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;
alter table public.subscriptions enable row level security;
grant select on public.subscriptions to authenticated;
create policy own_subscription on public.subscriptions for select to authenticated using ((select auth.uid()) = user_id);
create index on public.clients (service_id);
create index on public.visits (user_id);
create index on public.contacts_log (user_id);
create index on public.contacts_log (client_id);
