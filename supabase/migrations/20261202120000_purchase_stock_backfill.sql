-- Purchases saved before their lines went to Stock / Assets by themselves get them now (expense purchases have none).
do $$
declare s text;
begin
  foreach s in array array['public', 'demo'] loop
    execute format($q$
      insert into %1$I.inventory_items (kind, name, qty, value_usd, date, source_purchase_id, currency, rate_per_100)
      select p.purpose, pi.description, pi.qty, round((pi.qty * pi.unit_cost_usd)::numeric, 6), p.date, p.id,
        case when p.currency_mode = 'iqd' then 'iqd' else 'usd' end, p.rate_per_100
      from %1$I.purchases p
      join %1$I.purchase_items pi on pi.purchase_id = p.id
      where p.purpose in ('stock', 'asset')
        and (pi.qty > 0 or pi.unit_cost_usd > 0)
        and not exists (select 1 from %1$I.inventory_items x where x.source_purchase_id = p.id);
      update %1$I.purchases set sent_to_inventory = true where not sent_to_inventory;
    $q$, s);
  end loop;
end;
$$;
