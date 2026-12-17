-- 在 Supabase Dashboard > SQL Editor 執行
create table if not exists public.soreness_logs (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_date date not null,
  exercise text not null,
  detail text default '',
  areas jsonb not null default '[]'::jsonb,
  pain integer not null check (pain between 1 and 5),
  notes text default '',
  updated_at timestamptz not null default now()
);
alter table public.soreness_logs enable row level security;
create policy "Users can read own soreness logs" on public.soreness_logs
 for select to authenticated using (auth.uid() = user_id);
create policy "Users can insert own soreness logs" on public.soreness_logs
 for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can update own soreness logs" on public.soreness_logs
 for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own soreness logs" on public.soreness_logs
 for delete to authenticated using (auth.uid() = user_id);
create index if not exists soreness_logs_user_date_idx
 on public.soreness_logs(user_id, workout_date desc);
