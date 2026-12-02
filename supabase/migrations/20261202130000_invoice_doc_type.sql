-- A customer invoice is a payment invoice or a quotation (chosen when editing it; a quotation is turned into a
-- payment invoice with one click). Quotations aren't sales: nothing is paid or owed on them.
do $$
declare s text;
begin
  foreach s in array array['public', 'demo'] loop
    execute format($q$
      alter table %1$I.invoices add column if not exists doc_type text not null default 'payment' check (doc_type in ('payment', 'quotation'));
    $q$, s);
  end loop;
end;
$$;
