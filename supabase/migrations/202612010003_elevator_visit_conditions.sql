-- Campos para registrar a condição do elevador no início e no fim da visita.
alter table public.maintenance_plan_items
  add column if not exists elevator_condition_arrival text,
  add column if not exists elevator_condition_departure text;

-- A justificativa já é usada pelo fluxo de correção do checklist.
-- Garantimos que a coluna exista para instalações que ainda não a tenham.
alter table public.maintenance_checklist_results
  add column if not exists justification text,
  add column if not exists observations text;
