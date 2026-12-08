-- ============================================================
--  ALjazeera — تقليل استهلاك التخزين في Supabase (شغّله مرة واحدة بعد 001)
--   1) تنظيف تلقائي: تُحذف الطلبات المنتهية (مكتمل/ملغي/تم التسليم) الأقدم من 90 يومًا
--      عند تسجيل أي طلب جديد (دون الحاجة إلى مهام مجدولة أو إضافات).
--   2) دوال حذف جماعي وإحصاءات الاستهلاك (تعمل بمفتاح service_role فقط): تستخدمها التطبيقات.
--   3) فهارس أقل وحدود أقصر للنصوص لتصغير حجم الصفوف.
--   4) حذف جدول catalog_products الاختياري إن لم تستخدمه (وفّر مساحة).
-- ============================================================

-- فهرس رقم الهاتف غير ضروري (الحد الأقصى للمعدل يعمل بفهرس التاريخ)
drop index if exists public.orders_phone_idx;
create index if not exists orders_status_created_idx on public.orders (status, created_at);

-- حدود أقصر للنصوص الجديدة
create or replace function public.trim_order_text() returns trigger language plpgsql as $$
begin
  new.address := left(new.address, 200); new.note := left(new.note, 300); new.admin_note := left(new.admin_note, 300);
  return new;
end $$;
drop trigger if exists orders_trim on public.orders;
create trigger orders_trim before insert or update on public.orders for each row execute function public.trim_order_text();

-- تنظيف تلقائي مع كل طلب جديد (حتى 200 صف في المرة، بالأقدم أولًا)
create or replace function public.auto_purge_orders() returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from public.orders where id in (
    select id from public.orders
    where status in ('completed','cancelled','delivered') and created_at < now() - interval '90 days'
    order by created_at limit 200);
  return null;
end $$;
drop trigger if exists orders_auto_purge on public.orders;
create trigger orders_auto_purge after insert on public.orders for each statement execute function public.auto_purge_orders();

-- حذف جماعي: الطلبات المنتهية الأقدم من عدد أيام محدد (p_days = 0 يعني كل المنتهية)
create or replace function public.purge_finished_orders(p_days int default 30) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from public.orders where status in ('completed','cancelled','delivered') and created_at < now() - make_interval(days => greatest(coalesce(p_days,0),0));
  get diagnostics n = row_count; return n;
end $$;

-- إحصاءات الاستهلاك
create or replace function public.storage_stats() returns jsonb
language sql security definer set search_path = public stable as $$
  select jsonb_build_object(
    'orders', (select count(*) from public.orders),
    'items', (select count(*) from public.order_items),
    'finished', (select count(*) from public.orders where status in ('completed','cancelled','delivered')),
    'bytes', pg_total_relation_size('public.orders') + pg_total_relation_size('public.order_items'));
$$;

revoke all on function public.purge_finished_orders(int), public.storage_stats(), public.auto_purge_orders() from public, anon, authenticated;
grant execute on function public.purge_finished_orders(int), public.storage_stats() to service_role;

-- (اختياري) إزالة نسخة الكتالوج إن لم تكن تستخدمها
-- drop table if exists public.catalog_products;
