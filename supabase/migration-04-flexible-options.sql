-- =====================================================================
--  ปลดล็อกรายการ "ปัญหาที่พบ" และ "วิธีการแก้ไขปัญหา" ที่ตายตัวในฐานข้อมูล
--  หลังรันไฟล์นี้ เพิ่ม/แก้ตัวเลือกได้ที่ js/config.js ที่เดียว
--  (PROBLEM_OPTIONS และ SOLUTION_OPTIONS)
--  วิธีใช้: SQL Editor → วางทั้งไฟล์ → Run (รันซ้ำได้ ไม่กระทบข้อมูลเดิม)
-- =====================================================================
alter table shop_inspection.inspections drop constraint if exists inspections_problem_check;
alter table shop_inspection.inspections drop constraint if exists inspections_solution_method_check;

-- ยังบังคับว่าต้องมี "ปัญหาที่พบ" เสมอ
alter table shop_inspection.inspections drop constraint if exists inspections_problem_not_blank;
alter table shop_inspection.inspections add constraint inspections_problem_not_blank
  check (length(trim(problem)) > 0);

-- ตรวจผล: ควรเหลือเฉพาะ constraint ที่ไม่ล็อกรายการตัวเลือก
select conname, pg_get_constraintdef(oid) from pg_constraint
where conrelid = 'shop_inspection.inspections'::regclass and contype = 'c';
