-- =====================================================================
--  แยกตาราง stores + inspections ออกจาก schema public (ที่มีตาราง toilet_paper_* อยู่)
--  ไปไว้ใน schema ใหม่ชื่อ "shop_inspection"
--  ข้อมูล, RLS policies, index, FK ย้ายตามไปทั้งหมด (ไม่มีข้อมูลหาย)
--
--  วิธีใช้: SQL Editor → วางทั้งไฟล์ → Run (รันซ้ำได้)
--  ⚠ จากนั้นต้องเปิดให้ API มองเห็น schema นี้:
--     Project Settings → Data API → Exposed schemas → เพิ่ม "shop_inspection" → Save
-- =====================================================================
create schema if not exists shop_inspection;

do $$
begin
  if to_regclass('public.stores') is not null and to_regclass('shop_inspection.stores') is null then
    alter table public.stores set schema shop_inspection;
  end if;
  if to_regclass('public.inspections') is not null and to_regclass('shop_inspection.inspections') is null then
    alter table public.inspections set schema shop_inspection;
  end if;
end $$;

-- ฟังก์ชัน trigger ของระบบนี้ย้ายมาอยู่ใน schema เดียวกัน
create or replace function shop_inspection.set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

-- พนักงาน (anon): เวลาบันทึก = เวลาเซิร์ฟเวอร์เสมอ
-- Admin (ล็อกอิน): กำหนดวัน-เวลาเองได้ (ใช้ในหน้าสรุปรายวัน เพิ่ม/แก้ไขย้อนหลัง)
create or replace function shop_inspection.force_created_at() returns trigger
language plpgsql security invoker as $$
begin
  if new.created_at is null or coalesce(auth.role(), 'anon') <> 'authenticated' then
    new.created_at = now();
  end if;
  return new;
end $$;

drop trigger if exists stores_updated_at on shop_inspection.stores;
create trigger stores_updated_at before update on shop_inspection.stores
  for each row execute function shop_inspection.set_updated_at();
drop trigger if exists inspections_created_at on shop_inspection.inspections;
create trigger inspections_created_at before insert on shop_inspection.inspections
  for each row execute function shop_inspection.force_created_at();

-- ลบฟังก์ชันเดิมใน public เฉพาะเมื่อไม่มีตารางอื่นใช้อยู่ (ไม่กระทบตาราง toilet_paper_*)
do $$
begin
  if not exists (select 1 from pg_trigger t join pg_proc p on p.oid = t.tgfoid
                 join pg_namespace n on n.oid = p.pronamespace
                 where n.nspname = 'public' and p.proname = 'force_created_at') then
    drop function if exists public.force_created_at();
  end if;
  if not exists (select 1 from pg_trigger t join pg_proc p on p.oid = t.tgfoid
                 join pg_namespace n on n.oid = p.pronamespace
                 where n.nspname = 'public' and p.proname = 'set_updated_at') then
    drop function if exists public.set_updated_at();
  end if;
end $$;

-- สิทธิ์การเข้าถึงผ่าน API (สิทธิ์จริงควบคุมด้วย RLS เหมือนเดิม)
grant usage on schema shop_inspection to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema shop_inspection to anon, authenticated, service_role;
alter default privileges in schema shop_inspection
  grant select, insert, update, delete on tables to anon, authenticated, service_role;

-- ตรวจผล
select table_schema, table_name from information_schema.tables
where table_name in ('stores', 'inspections') order by 1, 2;
