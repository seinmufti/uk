-- Stock comes only from purchases: every purchase's lines become its stock rows (purchases saved before this
-- that were never "sent to inventory" get theirs now), in the purchase's currency and rate. Stock typed in by
-- hand (from no purchase) is removed.
do $$
declare s text;
begin
  foreach s in array array['public', 'demo'] loop
    execute format($q$
      insert into %1$I.inventory_items (kind, name, qty, value_usd, date, source_purchase_id, currency, rate_per_100)
      select 'stock', pi.description, pi.qty, round((pi.qty * pi.unit_cost_usd)::numeric, 6), p.date, p.id,
        case when p.currency_mode = 'iqd' then 'iqd' else 'usd' end, p.rate_per_100
      from %1$I.purchases p
      join %1$I.purchase_items pi on pi.purchase_id = p.id
      where not exists (select 1 from %1$I.inventory_items x where x.source_purchase_id = p.id and x.kind = 'stock');
      update %1$I.purchases set sent_to_inventory = true where not sent_to_inventory;
      delete from %1$I.inventory_items where kind = 'stock' and source_purchase_id is null;
    $q$, s);
  end loop;
end;
$$;
