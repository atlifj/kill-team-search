-- Settu admin netfangið í línuna hér fyrir neðan (bara á þessum eina stað) og keyrðu skrána í SQL Editor.
create or replace function is_admin() returns boolean language sql stable as
  $$ select coalesce(auth.jwt()->>'email' = 'NETFANG@DAEMI.IS', false) $$;

create table if not exists settings (id int primary key check (id = 1), data jsonb not null);

-- Allir mega lesa, bara admin má breyta.
do $$ declare t text; begin
  foreach t in array array['settings'] loop
    execute format('alter table %I enable row level security', t);
    execute format('grant select on %I to anon, authenticated', t);
    execute format('grant insert, update, delete on %I to authenticated', t);
    execute format('drop policy if exists "read" on %I', t);
    execute format('drop policy if exists "admin" on %I', t);
    execute format('create policy "read" on %I for select using (true)', t);
    execute format('create policy "admin" on %I for all to authenticated using (is_admin()) with check (is_admin())', t);
  end loop;
end $$;
