-- The app reads and writes expense categories (tables made after the demo schema need their own grant)
grant all on table public.expense_categories to service_role;
grant all on table demo.expense_categories to service_role;
