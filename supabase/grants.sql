grant usage on schema public to anon, authenticated;
grant select on public.tenants, public.tenant_devices, public.products, public.sales, public.sale_items, public.invoice_settings to anon;
grant all on public.tenant_devices, public.products, public.sales, public.sale_items, public.invoice_settings to authenticated;
grant update on public.tenants to authenticated;
