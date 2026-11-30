import { SUPABASE_URL, SUPABASE_ANON_KEY, DB_SCHEMA } from './config.js?v=20261130a';

/** true เมื่อผู้ใช้ใส่ค่า URL/KEY จริงใน config.js แล้ว */
export const isConfigured =
  !!SUPABASE_URL && !!SUPABASE_ANON_KEY &&
  !SUPABASE_URL.includes('YOUR-') && !SUPABASE_ANON_KEY.includes('YOUR-');

/** Supabase client (null ถ้ายังไม่ได้ตั้งค่า หรือโหลดไลบรารีไม่สำเร็จ) */
export const sb = isConfigured && window.supabase
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true },
      db: { schema: DB_SCHEMA },
    })
  : null;

export async function getSession() {
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data.session || null;
}

export async function signIn(email, password) {
  if (!sb) throw new Error('ยังไม่ได้ตั้งค่า Supabase');
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.session;
}

export async function signOut() {
  if (sb) await sb.auth.signOut();
}

/** แสดงสถานะ Admin ในแถบด้านบน (slot #authSlot) */
export async function renderAuthChip() {
  const slot = document.getElementById('authSlot');
  if (!slot) return;
  const session = await getSession();
  if (session) {
    slot.innerHTML = `
      <span class="auth-chip" title="${session.user.email}">
        <span class="dot"></span>Admin
      </span>
      <button class="btn btn-ghost btn-sm" id="logoutBtn" type="button">ออกจากระบบ</button>`;
    slot.querySelector('#logoutBtn').addEventListener('click', async () => {
      await signOut();
      location.reload();
    });
  } else {
    slot.innerHTML = `<a class="btn btn-ghost btn-sm" href="stores.html">เข้าสู่ระบบ Admin</a>`;
  }
  return session;
}

/** อัปโหลด Blob ขึ้น Storage แล้วคืน public URL */
export async function uploadBlob(bucket, path, blob, contentType) {
  const { error } = await sb.storage.from(bucket).upload(path, blob, {
    contentType, cacheControl: '31536000', upsert: false,
  });
  if (error) throw error;
  return sb.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

/** ตรวจว่า API มองเห็น schema ของระบบหรือยัง → คืนข้อความเตือน (หรือ null ถ้าปกติ) */
export async function checkSchema() {
  if (!sb) return null;
  const { error, status } = await sb.from('stores').select('id').limit(1);
  if (!error) return null;
  if (status === 406 || error.code === 'PGRST106' || /schema must be|invalid schema/i.test(error.message || '')) {
    return `ยังไม่ได้เปิด schema "${DB_SCHEMA}" ให้ API — ไปที่ Supabase → Project Settings → Data API → Exposed schemas → เพิ่ม ${DB_SCHEMA} แล้วกด Save`;
  }
  if (error.code === '42P01' || error.code === 'PGRST205' || /does not exist|could not find the table/i.test(error.message)) {
    return `ไม่พบตารางใน schema "${DB_SCHEMA}" — กรุณารัน supabase/migration-03-separate-schema.sql ใน SQL Editor`;
  }
  return null;
}
