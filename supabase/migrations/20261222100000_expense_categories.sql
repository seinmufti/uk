-- Expense categories are edited in Admin: the built-in ones (their names come from the app's languages until
-- renamed) and any added. An expense keeps its category's key.
do $$
declare s text;
begin
  foreach s in array array['public', 'demo'] loop
    execute format($q$
      create table if not exists %1$I.expense_categories (
        key text primary key,
        name text,
        sort int not null default 0,
        created_at timestamptz not null default now()
      );
      alter table %1$I.expense_categories enable row level security;
      insert into %1$I.expense_categories (key, sort) values
        ('rent', 1), ('utilities', 2), ('salaries', 3), ('fuel', 4), ('supplies', 5), ('maintenance', 6), ('marketing', 7), ('taxes', 8), ('other', 9)
      on conflict (key) do nothing;
    $q$, s);
  end loop;
end;
$$;
