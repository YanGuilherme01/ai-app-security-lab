-- Execute SOMENTE no SQL Editor de um Supabase descartável de laboratório.
-- Troque estado abaixo e execute este arquivo inteiro para alternar o cenário.
-- A tabela public.pacientes é exclusiva deste laboratório.
begin;
create table if not exists public.pacientes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  nome text not null check (nome like 'FICTÍCIO%'),
  observacao text not null default 'Registro artificial, sem informação clínica real.'
);
insert into public.pacientes (id, user_id, nome) values
  ('00000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'FICTÍCIO — Paciente A'),
  ('00000000-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222', 'FICTÍCIO — Paciente B')
on conflict (id) do nothing;
-- Grants são necessários para demonstrar leitura E escrita sem RLS.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.pacientes to anon, authenticated, service_role;
do $$
declare
  estado text := 'sem_rls'; -- sem_rls | permissivo | por_dono
  politica record;
begin
  if estado not in ('sem_rls', 'permissivo', 'por_dono') then
    raise exception 'Estado de laboratório inválido: %', estado;
  end if;
  -- Remove políticas anteriores: políticas permissivas podem se combinar com OR.
  for politica in select policyname from pg_policies
    where schemaname = 'public' and tablename = 'pacientes'
  loop
    execute format('drop policy %I on public.pacientes', politica.policyname);
  end loop;
  if estado = 'sem_rls' then
    alter table public.pacientes disable row level security;
  else
    alter table public.pacientes enable row level security;
    if estado = 'permissivo' then
      create policy laboratorio_aberto on public.pacientes
        for all to anon, authenticated using (true) with check (true);
    else
      create policy ler_proprio on public.pacientes
        for select to authenticated using ((select auth.uid()) = user_id);
      create policy inserir_proprio on public.pacientes
        for insert to authenticated with check ((select auth.uid()) = user_id);
      create policy atualizar_proprio on public.pacientes
        for update to authenticated using ((select auth.uid()) = user_id)
        with check ((select auth.uid()) = user_id);
      create policy excluir_proprio on public.pacientes
        for delete to authenticated using ((select auth.uid()) = user_id);
    end if;
  end if;
end $$;
commit;
-- Avisa a API REST (PostgREST) para recarregar o esquema; sem isso, a primeira chamada pode dar 404.
notify pgrst, 'reload schema';
select relrowsecurity from pg_class where oid = 'public.pacientes'::regclass;
select policyname, cmd, roles, qual, with_check from pg_policies
where schemaname = 'public' and tablename = 'pacientes';
