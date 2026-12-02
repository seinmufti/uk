-- What a purchase was bought for: stock (the default; its lines are Stock), assets (its lines are Assets) or
-- expenses (spent; it shows on the Expenses page).
do $$
declare s text;
begin
  foreach s in array array['public', 'demo'] loop
    execute format($q$
      alter table %1$I.purchases add column if not exists purpose text not null default 'stock' check (purpose in ('stock', 'asset', 'expense'));
    $q$, s);
  end loop;
end;
$$;
