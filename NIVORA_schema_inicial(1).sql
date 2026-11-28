-- NIVORA | Fundação do banco de dados
-- PostgreSQL / Supabase
-- Esta é a primeira base de dados do projeto, não o sistema completo.
-- Execute no SQL Editor de um projeto Supabase novo.
-- O elevador nunca é comandado por este sistema: os módulos ALERT/DISPATCH
-- são de monitoramento, registro e comunicação.

create extension if not exists pgcrypto;

-- 1. Empresas e usuários
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  cnpj text,
  phone text,
  email text,
  address text,
  logo_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.company_memberships (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('owner','admin','technical_manager','supervisor','technician','dispatcher')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (company_id, user_id)
);

-- 2. Clientes e permissões individuais do portal
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  document_number text,
  email text,
  phone text,
  address text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (company_id, id)
);

create table if not exists public.client_user_access (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  client_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('owner','manager','assistant_manager','building_staff','viewer')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  foreign key (company_id, client_id) references public.clients(company_id, id) on delete cascade,
  unique (company_id, client_id, user_id)
);

-- 3. Elevadores
create table if not exists public.elevators (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  client_id uuid not null,
  identification text not null,
  elevator_type text not null check (elevator_type in ('passenger','cargo')),
  manufacturer text,
  model text,
  serial_number text,
  address text,
  operational_status text not null default 'unknown'
    check (operational_status in ('operational','unavailable','under_review','unknown')),
  created_at timestamptz not null default now(),
  foreign key (company_id, client_id) references public.clients(company_id, id) on delete restrict,
  unique (company_id, id)
);

-- 4. Técnicos vinculados a membros da empresa
create table if not exists public.technicians (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  membership_id uuid not null references public.company_memberships(id) on delete cascade,
  qualifications text[] not null default '{}',
  available_for_dispatch boolean not null default false,
  created_at timestamptz not null default now(),
  unique (company_id, membership_id)
);

-- 5. Ordens de manutenção
create table if not exists public.maintenance_orders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  client_id uuid not null,
  elevator_id uuid not null,
  assigned_technician_id uuid references public.technicians(id) on delete set null,
  maintenance_type text not null check (maintenance_type in ('preventive','corrective')),
  status text not null default 'draft'
    check (status in ('draft','scheduled','in_progress','awaiting_company_review','returned_for_correction','company_approved','awaiting_client_acknowledgment','client_approved','client_requested_correction','completed','cancelled')),
  title text not null,
  description text,
  urgency text not null default 'P4'
    check (urgency in ('P1','P2','P3','P4')),
  scheduled_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  foreign key (company_id, client_id) references public.clients(company_id, id) on delete restrict,
  foreign key (company_id, elevator_id) references public.elevators(company_id, id) on delete restrict
);

-- 6. Inspeção vinculada à manutenção preventiva
create table if not exists public.inspections (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  maintenance_order_id uuid not null unique references public.maintenance_orders(id) on delete cascade,
  completed_by uuid references auth.users(id),
  completed_at timestamptz,
  observations text,
  created_at timestamptz not null default now()
);

create table if not exists public.inspection_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  inspection_id uuid not null references public.inspections(id) on delete cascade,
  area text not null check (area in ('machine_room_control','cabin_interior','shaft_top','landing_doors','pit')),
  item_label text not null,
  result text not null default 'not_checked'
    check (result in ('conforming','nonconforming','not_applicable','not_checked')),
  observations text,
  created_at timestamptz not null default now()
);

-- 7. Histórico técnico e anexos (fotos/documentos)
create table if not exists public.technical_events (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  client_id uuid not null,
  elevator_id uuid not null,
  maintenance_order_id uuid references public.maintenance_orders(id) on delete set null,
  event_type text not null,
  description text not null,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  foreign key (company_id, client_id) references public.clients(company_id, id) on delete restrict,
  foreign key (company_id, elevator_id) references public.elevators(company_id, id) on delete restrict
);

create table if not exists public.maintenance_attachments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  maintenance_order_id uuid not null references public.maintenance_orders(id) on delete cascade,
  category text not null check (category in ('initial_condition','final_condition','damaged_part','worn_part','nonconformity','work_performed','replaced_part','complementary_evidence','report')),
  storage_path text not null,
  description text,
  released_to_client boolean not null default false,
  uploaded_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- 8. Aprovações separadas: empresa e ciência documental do cliente
create table if not exists public.approvals (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  maintenance_order_id uuid not null references public.maintenance_orders(id) on delete cascade,
  approval_type text not null check (approval_type in ('company_technical','client_acknowledgment')),
  decision text not null check (decision in ('approved','correction_requested')),
  reason text,
  decided_by uuid not null references auth.users(id),
  decided_at timestamptz not null default now()
);

-- 9. ALERT: eventos de monitoramento, sem comando do elevador
create table if not exists public.alert_events (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  elevator_id uuid not null,
  event_state text not null check (event_state in ('suspected_stop','possible_unavailability','under_review','confirmed','not_confirmed','inconclusive','device_communication_failure')),
  movement_state text not null default 'unknown' check (movement_state in ('moving','stopped','unknown')),
  trip_state text not null default 'unknown' check (trip_state in ('in_progress','not_in_progress','unknown')),
  occupancy_state text not null default 'unknown' check (occupancy_state in ('occupied','unoccupied','unknown','unavailable')),
  signal_quality text,
  occurred_at timestamptz not null,
  received_at timestamptz not null default now(),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  notes text,
  foreign key (company_id, elevator_id) references public.elevators(company_id, id) on delete restrict
);

-- 10. DISPATCH: atribuição e localização consentida do técnico
create table if not exists public.dispatch_assignments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  maintenance_order_id uuid not null references public.maintenance_orders(id) on delete cascade,
  technician_id uuid not null references public.technicians(id),
  assignment_status text not null default 'offered'
    check (assignment_status in ('offered','accepted','declined','reassigned','completed')),
  offered_at timestamptz not null default now(),
  responded_at timestamptz
);

create table if not exists public.technician_locations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  technician_id uuid not null references public.technicians(id) on delete cascade,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  accuracy_meters double precision,
  recorded_at timestamptz not null default now(),
  sharing_enabled boolean not null default true
);

-- 11. Funções de autorização. SECURITY DEFINER evita recursão nas políticas RLS.
create or replace function public.is_company_member(target_company uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.company_memberships m
    where m.company_id = target_company
      and m.user_id = auth.uid()
      and m.active = true
  );
$$;

create or replace function public.can_access_client(target_company uuid, target_client uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select public.is_company_member(target_company)
  or exists (
    select 1 from public.client_user_access a
    where a.company_id = target_company
      and a.client_id = target_client
      and a.user_id = auth.uid()
      and a.active = true
  );
$$;

create or replace function public.is_company_admin(target_company uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.company_memberships m
    where m.company_id = target_company
      and m.user_id = auth.uid()
      and m.active = true
      and m.role in ('owner','admin','technical_manager')
  );
$$;

-- 12. RLS: isolamento por empresa e acesso limitado do cliente.
alter table public.companies enable row level security;
alter table public.company_memberships enable row level security;
alter table public.clients enable row level security;
alter table public.client_user_access enable row level security;
alter table public.elevators enable row level security;
alter table public.technicians enable row level security;
alter table public.maintenance_orders enable row level security;
alter table public.inspections enable row level security;
alter table public.inspection_items enable row level security;
alter table public.technical_events enable row level security;
alter table public.maintenance_attachments enable row level security;
alter table public.approvals enable row level security;
alter table public.alert_events enable row level security;
alter table public.dispatch_assignments enable row level security;
alter table public.technician_locations enable row level security;

create policy "company members read own company"
on public.companies for select
using (public.is_company_member(id));

create policy "company admins update own company"
on public.companies for update
using (public.is_company_admin(id))
with check (public.is_company_admin(id));

create policy "members read own memberships"
on public.company_memberships for select
using (user_id = auth.uid() or public.is_company_admin(company_id));

create policy "admins manage memberships"
on public.company_memberships for all
using (public.is_company_admin(company_id))
with check (public.is_company_admin(company_id));

create policy "company and authorized client users read clients"
on public.clients for select
using (public.can_access_client(company_id, id));

create policy "company staff manage clients"
on public.clients for all
using (public.is_company_member(company_id))
with check (public.is_company_member(company_id));

create policy "authorized users read client access"
on public.client_user_access for select
using (user_id = auth.uid() or public.is_company_admin(company_id));

create policy "admins manage client access"
on public.client_user_access for all
using (public.is_company_admin(company_id))
with check (public.is_company_admin(company_id));

create policy "authorized users read elevators"
on public.elevators for select
using (public.can_access_client(company_id, client_id));

create policy "company staff manage elevators"
on public.elevators for all
using (public.is_company_member(company_id))
with check (public.is_company_member(company_id));

create policy "company staff read technicians"
on public.technicians for select
using (public.is_company_member(company_id));

create policy "admins manage technicians"
on public.technicians for all
using (public.is_company_admin(company_id))
with check (public.is_company_admin(company_id));

create policy "authorized users read maintenance orders"
on public.maintenance_orders for select
using (public.can_access_client(company_id, client_id));

create policy "company staff manage maintenance orders"
on public.maintenance_orders for all
using (public.is_company_member(company_id))
with check (public.is_company_member(company_id));

create policy "authorized users read inspections"
on public.inspections for select
using (exists (
  select 1 from public.maintenance_orders mo
  where mo.id = maintenance_order_id
    and public.can_access_client(mo.company_id, mo.client_id)
));

create policy "company staff manage inspections"
on public.inspections for all
using (public.is_company_member(company_id))
with check (public.is_company_member(company_id));

create policy "authorized users read inspection items"
on public.inspection_items for select
using (exists (
  select 1 from public.inspections i
  join public.maintenance_orders mo on mo.id = i.maintenance_order_id
  where i.id = inspection_id
    and public.can_access_client(mo.company_id, mo.client_id)
));

create policy "company staff manage inspection items"
on public.inspection_items for all
using (public.is_company_member(company_id))
with check (public.is_company_member(company_id));

create policy "authorized users read technical events"
on public.technical_events for select
using (public.can_access_client(company_id, client_id));

create policy "company staff manage technical events"
on public.technical_events for all
using (public.is_company_member(company_id))
with check (public.is_company_member(company_id));

create policy "authorized users read released attachments"
on public.maintenance_attachments for select
using (
  (released_to_client and exists (
    select 1 from public.maintenance_orders mo
    where mo.id = maintenance_order_id
      and public.can_access_client(mo.company_id, mo.client_id)
  ))
  or public.is_company_member(company_id)
);

create policy "company staff manage attachments"
on public.maintenance_attachments for all
using (public.is_company_member(company_id))
with check (public.is_company_member(company_id));

create policy "authorized users read approvals"
on public.approvals for select
using (exists (
  select 1 from public.maintenance_orders mo
  where mo.id = maintenance_order_id
    and public.can_access_client(mo.company_id, mo.client_id)
));

create policy "company staff create approvals"
on public.approvals for insert
with check (public.is_company_member(company_id));

create policy "company staff read alert events"
on public.alert_events for select
using (public.is_company_member(company_id));

create policy "company staff manage alert events"
on public.alert_events for all
using (public.is_company_member(company_id))
with check (public.is_company_member(company_id));

create policy "company staff manage dispatch assignments"
on public.dispatch_assignments for all
using (public.is_company_member(company_id))
with check (public.is_company_member(company_id));

create policy "company staff manage technician locations"
on public.technician_locations for all
using (public.is_company_member(company_id))
with check (public.is_company_member(company_id));

-- Nota de implantação:
-- 1) Criar usuários no Supabase Auth.
-- 2) Criar a empresa e associar o primeiro usuário como owner por processo
--    administrativo confiável (não permitir que qualquer usuário se promova).
-- 3) Configurar bucket privado para anexos e políticas de Storage por company_id.
-- 4) Antes de produção, revisar políticas, fluxos de aprovação, auditoria,
--    retenção de localização e testes de isolamento com especialista.
