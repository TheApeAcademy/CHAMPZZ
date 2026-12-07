-- Monthly prices for GBP, EUR and USD (Banks, 2026-12-07): Starter 20, Basic 45, Pro 85.
-- Hand-set per currency, not converted from NGN. Network stays custom. Editable by Super Admin.
insert into public.plan_prices (plan_id, currency, billing_interval, amount_minor)
select p.id, c.currency, 'month', v.amount
from (values ('starter', 2000::bigint), ('basic', 4500::bigint), ('pro', 8500::bigint)) v(code, amount)
join public.plans p using (code)
cross join (values ('GBP'), ('EUR'), ('USD')) c(currency)
on conflict (plan_id, currency, billing_interval) do nothing;
