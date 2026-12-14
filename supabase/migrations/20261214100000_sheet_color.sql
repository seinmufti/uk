-- The colour an invoice or purchase prints in (its company name and striped rows); null is the default blue.
do $$
declare s text;
begin
  foreach s in array array['public', 'demo'] loop
    execute format($q$
      alter table %1$I.invoices add column if not exists accent_color text check (accent_color ~ '^#[0-9a-fA-F]{6}$');
      alter table %1$I.purchases add column if not exists accent_color text check (accent_color ~ '^#[0-9a-fA-F]{6}$');
    $q$, s);
  end loop;
end;
$$;
