-- ============================================================
--  ALjazeera — تسجيل الطلبات (اختياري) بدون أي حسابات أو تسجيل دخول
--  شغّل هذا الملف مرة واحدة في Supabase → SQL Editor.
--  يستخدم الموقع المفتاح العام (anon) ولا يستطيع إلا استدعاء دالتين:
--    place_order(...)         ← يسجّل طلب جديد (بحد أقصى للمعدل لمنع السبام)
--    get_orders_status(refs)  ← يُرجع حالة طلبات بأرقامها المرجعية فقط (دون تصفح الجدول)
--  تدخل التطبيقات بمفتاح service_role (يُخزَّن مشفّرًا على الجهاز) وتدير الطلبات.
-- ============================================================

create table if not exists public.orders (
  id              bigint generated always as identity primary key,
  ref             text unique not null,
  customer_name   text not null,
  phone           text not null,
  address         text not null default '',
  note            text not null default '',
  delivery_method text not null default 'delivery' check (delivery_method in ('delivery','pickup')),
  coupon          text not null default '',
  subtotal        numeric not null default 0,
  discount        numeric not null default 0,
  shipping        numeric not null default 0,
  total           numeric not null default 0,
  paid_amount     numeric not null default 0,
  status          text not null default 'pending' check (status in ('pending','confirmed','processing','shipped','delivered','completed','cancelled')),
  payment_status  text not null default 'unpaid' check (payment_status in ('unpaid','partial','paid','refunded')),
  admin_note      text not null default '',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists orders_created_idx on public.orders (created_at desc);
create index if not exists orders_phone_idx on public.orders (phone);

create table if not exists public.order_items (
  id          bigint generated always as identity primary key,
  order_id    bigint not null references public.orders(id) on delete cascade,
  product_id  text not null,
  name        text not null,
  qty         int  not null check (qty > 0 and qty <= 99),
  price       numeric          -- null = السعر بالاستفسار
);
create index if not exists order_items_order_idx on public.order_items (order_id);

-- نسخة اختيارية من الكتالوج للمطابقة (npm run sync-sql)
create table if not exists public.catalog_products (
  id text primary key, name text not null, price numeric, in_stock boolean not null default true
);

-- RLS: مغلق تمامًا على الجداول للمفتاح العام. الوصول فقط عبر الدوال أدناه وservice_role.
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.catalog_products enable row level security;
revoke all on public.orders, public.order_items, public.catalog_products from anon, authenticated;

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders for each row execute function public.touch_updated_at();

-- تسجيل طلب جديد
create or replace function public.place_order(
  p_ref text, p_name text, p_phone text, p_address text, p_note text, p_method text, p_coupon text,
  p_discount numeric, p_shipping numeric, p_total numeric, p_items jsonb
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id bigint; v_sub numeric := 0; it jsonb; v_recent int; v_burst int;
begin
  if p_ref is null or p_ref !~ '^ALJ-[A-Z0-9]{6}$' then raise exception 'invalid ref'; end if;
  if length(trim(coalesce(p_name,''))) < 2 or length(p_name) > 80 then raise exception 'invalid name'; end if;
  if coalesce(p_phone,'') !~ '^\+[0-9]{8,16}$' then raise exception 'invalid phone'; end if;
  if p_method not in ('delivery','pickup') then raise exception 'invalid method'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 60 then raise exception 'invalid items'; end if;
  if coalesce(p_discount,0) < 0 or coalesce(p_shipping,0) < 0 or coalesce(p_total,0) < 0 then raise exception 'invalid amounts'; end if;

  -- منع السبام: 5 طلبات/ساعة لنفس الرقم، و40 طلب/دقيقة إجمالي
  select count(*) into v_recent from public.orders where phone = p_phone and created_at > now() - interval '1 hour';
  if v_recent >= 5 then raise exception 'rate limit'; end if;
  select count(*) into v_burst from public.orders where created_at > now() - interval '1 minute';
  if v_burst >= 40 then raise exception 'rate limit'; end if;

  for it in select * from jsonb_array_elements(p_items) loop
    if coalesce((it->>'price')::numeric, 0) > 0 then v_sub := v_sub + (it->>'price')::numeric * (it->>'qty')::int; end if;
  end loop;

  insert into public.orders (ref, customer_name, phone, address, note, delivery_method, coupon, subtotal, discount, shipping, total)
  values (p_ref, trim(p_name), p_phone, left(coalesce(p_address,''),300), left(coalesce(p_note,''),400), p_method, left(coalesce(p_coupon,''),40),
          v_sub, coalesce(p_discount,0), coalesce(p_shipping,0), p_total)
  returning id into v_id;

  insert into public.order_items (order_id, product_id, name, qty, price)
  select v_id, left(x->>'product_id',160), left(x->>'name',200), (x->>'qty')::int, nullif(x->>'price','')::numeric
  from jsonb_array_elements(p_items) x;

  return jsonb_build_object('id', v_id, 'ref', p_ref);
end $$;

-- متابعة حالة طلبات بالرقم المرجعي (الرقم عشوائي من 6 خانات، دون كشف بيانات العميل)
create or replace function public.get_orders_status(p_refs text[])
returns table (ref text, status text, payment_status text)
language sql security definer set search_path = public stable as $$
  select o.ref, o.status, o.payment_status from public.orders o
  where o.ref = any (p_refs[1:30]) and o.ref ~ '^ALJ-[A-Z0-9]{6}$';
$$;

grant execute on function public.place_order(text,text,text,text,text,text,text,numeric,numeric,numeric,jsonb) to anon, authenticated;
grant execute on function public.get_orders_status(text[]) to anon, authenticated;

-- إبقاء الاتصال حيًّا (يستدعيه الـ workflow حتى لا يتوقف المشروع المجاني)
create or replace function public.keep_alive() returns text language sql security definer set search_path = public as $$ select 'ok'::text $$;
grant execute on function public.keep_alive() to anon;
