import {
  STORAGE_BUCKET, PROBLEM_OPTIONS, NO_PROBLEM, SOLUTION_OPTIONS, OTHER_SOLUTION, IMAGE_OPTIONS, MAX_PHOTOS,
} from './config.js?v=20261129a';
import { sb, getSession, signIn, renderAuthChip, uploadBlob } from './supabase-client.js?v=20261129a';
import {
  initLayout, getFloor, compareStores, escapeHtml, paginate, renderPagination, toast, setBusy,
  openModal, openLightbox, confirmDialog, uuid, formatBytes,
} from './utils.js?v=20261129a';
import { compressImage } from './image-compress.js?v=20261129a';

initLayout('summary');

const $ = (id) => document.getElementById(id);
const THAI_DAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
const THAI_MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];

const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const hhmm = (iso) => { const d = new Date(iso); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const longDate = (d) => `วัน${THAI_DAYS[d.getDay()]}ที่ ${d.getDate()} ${THAI_MONTHS[d.getMonth()]} พ.ศ. ${d.getFullYear() + 543}`;

const state = {
  day: new Date(),
  rows: [],
  stores: [],
  filter: 'ALL',
  search: '',
  page: 1,
};

/* ================= Auth ================= */
async function boot() {
  const session = await renderAuthChip();
  $('loginCard').classList.toggle('hidden', !!session);
  $('content').classList.toggle('hidden', !session);
  if (session) {
    await loadStores();
    loadDay();
  }
}

$('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('loginBtn');
  setBusy(btn, true, 'กำลังเข้าสู่ระบบ...');
  try {
    await signIn($('email').value.trim(), $('password').value);
    $('password').value = '';
    toast('เข้าสู่ระบบสำเร็จ', 'success');
    await boot();
  } catch (err) {
    toast(err.message === 'Invalid login credentials' ? 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' : err.message, 'error');
  } finally {
    setBusy(btn, false);
  }
});

async function requireAdmin() {
  if (await getSession()) return true;
  toast('Session หมดอายุ กรุณาเข้าสู่ระบบใหม่', 'warn');
  boot();
  return false;
}

/* ================= ข้อมูล ================= */
async function loadStores() {
  const { data, error } = await sb.from('stores').select('id, store_code, store_name, is_active').order('store_code');
  if (error) { toast(`โหลดรายชื่อร้านไม่สำเร็จ: ${error.message}`, 'error'); return; }
  state.stores = data.sort((a, b) => compareStores(a, b));
}

async function loadDay() {
  const start = new Date(state.day.getFullYear(), state.day.getMonth(), state.day.getDate());
  const end = addDays(start, 1);
  $('dayInput').value = isoDate(start);
  $('dayLabel').textContent = longDate(start);
  $('dayTable').innerHTML = '<div class="empty"><span class="spinner dark"></span> กำลังโหลด...</div>';
  const { data, error } = await sb.from('inspections').select('*')
    .gte('created_at', start.toISOString()).lt('created_at', end.toISOString())
    .order('created_at', { ascending: true });
  if (error) {
    $('dayTable').innerHTML = `<div class="empty">โหลดข้อมูลไม่สำเร็จ: ${escapeHtml(error.message)}</div>`;
    return;
  }
  state.rows = data;
  state.page = 1;
  render();
}

/* ================= แสดงผล ================= */
function problemBadge(p) {
  const cls = p === NO_PROBLEM ? 'badge-ok' : p === 'หนู-แมลงสาบ' ? 'badge-danger' : 'badge-warn';
  return `<span class="badge ${cls}">${escapeHtml(p)}</span>`;
}

function render() {
  const rows = state.rows;
  const count = (p) => rows.filter((r) => r.problem === p).length;
  $('sRecords').textContent = rows.length;
  $('sStores').textContent = `${new Set(rows.map((r) => r.store_id)).size} ร้าน`;
  $('sRat').textContent = count('หนู');
  $('sRoach').textContent = count('แมลงสาบ');
  $('sBoth').textContent = count('หนู-แมลงสาบ');
  $('sNone').textContent = count(NO_PROBLEM);

  const chips = [['ALL', 'ทั้งหมด', rows.length], ...PROBLEM_OPTIONS.map((p) => [p, p, count(p)])];
  $('problemChips').innerHTML = chips.map(([k, l, n]) =>
    `<button type="button" class="floor-tab ${state.filter === k ? 'active' : ''}" data-f="${escapeHtml(k)}">${escapeHtml(l)}<span class="count">${n}</span></button>`).join('');
  $('problemChips').querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => {
    state.filter = b.dataset.f; state.page = 1; render();
  }));

  const q = state.search.trim().toLowerCase();
  const list = rows.filter((r) => (state.filter === 'ALL' || r.problem === state.filter)
    && (!q || `${r.store_code} ${r.store_name} ${r.inspector_name || ''}`.toLowerCase().includes(q)));
  const pg = paginate(list, state.page, 15);
  state.page = pg.page;

  const el = $('dayTable');
  if (!pg.items.length) {
    el.innerHTML = `<div class="empty">${rows.length ? 'ไม่พบรายการตามเงื่อนไข' : 'ไม่มีบันทึกการตรวจในวันนี้'}</div>`;
  } else {
    el.innerHTML = `<table class="table responsive day-table">
      <thead><tr><th>เวลา</th><th>ชั้น</th><th>รหัสร้าน</th><th>ชื่อร้าน</th><th>ปัญหา</th><th>วิธีแก้ไข</th><th>ผู้ตรวจ</th><th>รูป</th><th class="right">จัดการ</th></tr></thead>
      <tbody>${pg.items.map((r) => `<tr>
        <td data-th="เวลา"><b>${hhmm(r.created_at)}</b></td>
        <td data-th="ชั้น">${getFloor(r.store_code)}</td>
        <td data-th="รหัสร้าน"><span class="store-code">${escapeHtml(r.store_code)}</span></td>
        <td data-th="ชื่อร้าน">${escapeHtml(r.store_name)}</td>
        <td data-th="ปัญหา">${problemBadge(r.problem)}</td>
        <td data-th="วิธีแก้ไข">${escapeHtml(r.solution_method || '-')}</td>
        <td data-th="ผู้ตรวจ">${escapeHtml(r.inspector_name || '-')}</td>
        <td data-th="รูป">${(r.image_urls || []).length ? `📷 ${(r.image_urls || []).length}` : '-'}</td>
        <td class="td-action right">
          <button type="button" class="btn btn-ghost btn-sm" data-view="${r.id}">👁 ดู</button>
          <button type="button" class="btn btn-ghost btn-sm" data-edit="${r.id}">✏️ แก้ไข</button>
          <button type="button" class="btn btn-ghost btn-sm danger" data-del="${r.id}">🗑️ ลบ</button>
        </td></tr>`).join('')}</tbody></table>`;
    const find = (id) => state.rows.find((r) => r.id === id);
    el.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => viewRecord(find(b.dataset.view))));
    el.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => openForm(find(b.dataset.edit))));
    el.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => removeRecord(find(b.dataset.del))));
  }
  renderPagination($('pager'), pg, (p) => { state.page = p; render(); });
}

/* ================= ดูรายละเอียด ================= */
function viewRecord(r) {
  const imgs = (r.image_urls || []).map((u) => `<img src="${escapeHtml(u)}" alt="รูปประกอบ" data-zoom="${escapeHtml(u)}">`).join('');
  const m = openModal({
    title: `${r.store_code} · ${r.store_name}`,
    wide: true,
    body: `<article class="ins-item">
      <div class="ins-head"><span>🕒 ${longDate(new Date(r.created_at))} เวลา ${hhmm(r.created_at)} น.</span>${problemBadge(r.problem)}</div>
      <dl class="ins-dl">
        <dt>ชั้น</dt><dd>${getFloor(r.store_code)}</dd>
        <dt>วิธีแก้ไข</dt><dd>${escapeHtml(r.solution_method || '-')}</dd>
        <dt>รายละเอียด</dt><dd>${escapeHtml(r.solution_detail || '-')}</dd>
        <dt>หมายเหตุ</dt><dd>${escapeHtml(r.remarks || '-')}</dd>
        <dt>ผู้ตรวจ</dt><dd>${escapeHtml(r.inspector_name || '-')}</dd>
      </dl>
      ${imgs ? `<div class="ins-photos">${imgs}</div>` : '<p class="muted small">ไม่มีรูปภาพประกอบ</p>'}
      ${r.signature_url ? `<div class="ins-sig"><span class="muted small">ลายเซ็น</span><img src="${escapeHtml(r.signature_url)}" alt="ลายเซ็น" data-zoom="${escapeHtml(r.signature_url)}"></div>` : ''}
    </article>`,
    footer: `<button type="button" class="btn btn-ghost" data-close>ปิด</button>
             <button type="button" class="btn btn-primary" data-edit>✏️ แก้ไข</button>`,
  });
  m.el.querySelectorAll('[data-zoom]').forEach((img) => img.addEventListener('click', () => openLightbox(img.dataset.zoom)));
  m.el.querySelector('[data-edit]').addEventListener('click', () => { m.close(); openForm(r); });
}

/* ================= ลบ ================= */
const storagePath = (url) => decodeURIComponent((url || '').split(`/object/public/${STORAGE_BUCKET}/`)[1] || '');

async function removeRecord(r) {
  if (!(await confirmDialog(`ลบบันทึกการตรวจร้าน ${r.store_code} · ${r.store_name} เวลา ${hhmm(r.created_at)} น. ใช่หรือไม่? (ลบรูปภาพด้วย)`, 'ลบ'))) return;
  if (!(await requireAdmin())) return;
  const { error } = await sb.from('inspections').delete().eq('id', r.id);
  if (error) { toast(`ลบไม่สำเร็จ: ${error.message}`, 'error'); return; }
  const paths = [...(r.image_urls || []), r.signature_url].map(storagePath).filter(Boolean);
  if (paths.length) sb.storage.from(STORAGE_BUCKET).remove(paths); // best-effort
  toast('ลบบันทึกเรียบร้อย', 'success');
  loadDay();
}

/* ================= เพิ่ม / แก้ไข ================= */
function openForm(rec = null) {
  const edit = !!rec;
  const when = edit ? new Date(rec.created_at) : (() => {
    const n = new Date();
    return new Date(state.day.getFullYear(), state.day.getMonth(), state.day.getDate(), n.getHours(), n.getMinutes());
  })();
  let store = edit ? (state.stores.find((s) => s.id === rec.store_id)
    || { id: rec.store_id, store_code: rec.store_code, store_name: rec.store_name }) : null;
  // รูป: เดิม (url) + ใหม่ (blob ที่บีบอัดแล้ว)
  let photos = (rec?.image_urls || []).map((url) => ({ id: uuid(), url }));
  const removedUrls = [];

  const m = openModal({
    title: edit ? `แก้ไขบันทึก · ${rec.store_code}` : 'เพิ่มบันทึกการตรวจ',
    wide: true,
    body: `<form id="insForm" novalidate>
      <label class="label">ร้านค้า <span class="req">*</span></label>
      <div id="fStoreSel" class="selected-store hidden"></div>
      <div id="fStorePick">
        <input type="search" class="input" id="fStoreSearch" placeholder="🔍 พิมพ์รหัสหรือชื่อร้าน" autocomplete="off">
        <div class="pick-list" id="fStoreList"></div>
      </div>
      <div class="form-grid">
        <label class="field"><span class="label">วันที่ <span class="req">*</span></span>
          <input type="date" class="input" id="fDate" value="${isoDate(when)}" required></label>
        <label class="field"><span class="label">เวลา <span class="req">*</span></span>
          <input type="time" class="input" id="fTime" value="${String(when.getHours()).padStart(2, '0')}:${String(when.getMinutes()).padStart(2, '0')}" required></label>
      </div>
      <div class="form-grid">
        <label class="field"><span class="label">ปัญหาที่พบ <span class="req">*</span></span>
          <select class="input" id="fProblem"><option value="">— เลือก —</option>
            ${PROBLEM_OPTIONS.map((p) => `<option ${rec?.problem === p ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
        <label class="field" id="fMethodWrap"><span class="label">วิธีแก้ไข <span class="req">*</span></span>
          <select class="input" id="fMethod"><option value="">— เลือก —</option>
            ${SOLUTION_OPTIONS.map((p) => `<option ${rec?.solution_method === p ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
      </div>
      <label class="label" for="fDetail">รายละเอียดวิธีแก้ไข</label>
      <textarea class="input" id="fDetail" rows="2">${escapeHtml(rec?.solution_detail || '')}</textarea>
      <label class="label" for="fRemarks">หมายเหตุ</label>
      <textarea class="input" id="fRemarks" rows="2">${escapeHtml(rec?.remarks || '')}</textarea>
      <label class="label" for="fInspector">ผู้ตรวจ <span class="req">*</span></label>
      <input class="input" id="fInspector" value="${escapeHtml(rec?.inspector_name || '')}" autocomplete="name">
      <label class="label">รูปภาพ <span class="muted small" id="fPhotoCount"></span></label>
      <div class="btn-row">
        <label class="btn btn-outline btn-sm">📷 เพิ่มรูป<input type="file" id="fPhotos" accept="image/*" multiple hidden></label>
      </div>
      <div class="photo-grid" id="fPhotoGrid"></div>
      ${rec?.signature_url ? `<div class="ins-sig"><span class="muted small">ลายเซ็นพนักงาน (ไม่สามารถแก้ไขได้)</span><img src="${escapeHtml(rec.signature_url)}" alt="ลายเซ็น"></div>` : ''}
    </form>`,
    footer: `<button type="button" class="btn btn-ghost" data-close>ยกเลิก</button>
             <button type="submit" form="insForm" class="btn btn-primary" id="fSave">💾 บันทึก</button>`,
    onClose: () => photos.forEach((p) => p.blob && URL.revokeObjectURL(p.preview)),
  });
  const q = (sel) => m.el.querySelector(sel);

  // ----- เลือกร้าน -----
  const showStore = () => {
    q('#fStoreSel').classList.toggle('hidden', !store);
    q('#fStorePick').classList.toggle('hidden', !!store);
    if (store) {
      q('#fStoreSel').innerHTML = `<div><div class="muted small">ชั้น ${getFloor(store.store_code)}</div>
        <div class="selected-name"><span class="store-code">${escapeHtml(store.store_code)}</span> ${escapeHtml(store.store_name)}</div></div>
        <button type="button" class="btn btn-ghost btn-sm" id="fChange">เปลี่ยนร้าน</button>`;
      q('#fChange').addEventListener('click', () => { store = null; showStore(); q('#fStoreSearch').focus(); });
    }
  };
  const searchStores = () => {
    const t = q('#fStoreSearch').value.trim().toLowerCase();
    const list = q('#fStoreList');
    if (!t) { list.innerHTML = '<div class="muted small pick-hint">พิมพ์เพื่อค้นหาร้าน</div>'; return; }
    const found = state.stores.filter((s) => `${s.store_code} ${s.store_name}`.toLowerCase().includes(t)).slice(0, 8);
    list.innerHTML = found.length ? found.map((s) => `<button type="button" class="store-item" data-id="${s.id}">
        <span class="store-code">${escapeHtml(s.store_code)}</span><span class="store-name">${escapeHtml(s.store_name)}</span>
        <span class="tag">ชั้น ${getFloor(s.store_code)}</span>${s.is_active ? '' : '<span class="badge badge-warn">Inactive</span>'}</button>`).join('')
      : '<div class="muted small pick-hint">ไม่พบร้าน</div>';
    list.querySelectorAll('[data-id]').forEach((b) => b.addEventListener('click', () => {
      store = state.stores.find((s) => s.id === b.dataset.id); showStore();
    }));
  };
  q('#fStoreSearch').addEventListener('input', searchStores);
  showStore(); searchStores();

  // ----- ปัญหา / วิธีแก้ไข -----
  const sync = () => {
    const none = q('#fProblem').value === NO_PROBLEM;
    q('#fMethodWrap').classList.toggle('hidden', none);
    if (none) q('#fMethod').value = '';
  };
  q('#fProblem').addEventListener('change', sync);
  sync();

  // ----- รูปภาพ -----
  const renderPhotos = () => {
    q('#fPhotoCount').textContent = `(${photos.length}/${MAX_PHOTOS})`;
    q('#fPhotoGrid').innerHTML = photos.map((p) => (p.pending
      ? '<div class="photo-item loading"><span class="spinner dark"></span></div>'
      : `<div class="photo-item"><img src="${escapeHtml(p.preview || p.url)}" alt="รูป" data-zoom="${escapeHtml(p.preview || p.url)}">
          <button type="button" class="photo-del" data-del="${p.id}" aria-label="ลบรูป">✕</button>
          ${p.blob ? `<small class="photo-size">ใหม่ · ${formatBytes(p.blob.size)}</small>` : ''}</div>`)).join('');
    q('#fPhotoGrid').querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
      const p = photos.find((x) => x.id === b.dataset.del);
      if (p.url) removedUrls.push(p.url);
      if (p.preview) URL.revokeObjectURL(p.preview);
      photos = photos.filter((x) => x !== p);
      renderPhotos();
    }));
    q('#fPhotoGrid').querySelectorAll('[data-zoom]').forEach((img) => img.addEventListener('click', () => openLightbox(img.dataset.zoom)));
  };
  q('#fPhotos').addEventListener('change', async (e) => {
    const files = [...e.target.files].slice(0, MAX_PHOTOS - photos.length);
    e.target.value = '';
    if (!files.length) { toast(`แนบรูปได้สูงสุด ${MAX_PHOTOS} รูป`, 'warn'); return; }
    for (const f of files) {
      const p = { id: uuid(), pending: true };
      photos.push(p); renderPhotos();
      try {
        const r = await compressImage(f, IMAGE_OPTIONS);
        Object.assign(p, { pending: false, blob: r.blob, ext: r.ext, type: r.type, preview: URL.createObjectURL(r.blob) });
      } catch (err) { photos = photos.filter((x) => x !== p); toast(err.message, 'error'); }
      renderPhotos();
    }
  });
  renderPhotos();

  // ----- บันทึก -----
  q('#insForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const problem = q('#fProblem').value;
    const method = q('#fMethod').value;
    const detail = q('#fDetail').value.trim();
    const inspector = q('#fInspector').value.trim();
    const [hh, mm] = (q('#fTime').value || '00:00').split(':').map(Number);
    const date = q('#fDate').value ? parseDate(q('#fDate').value) : null;
    const err = !store ? 'กรุณาเลือกร้านค้า'
      : !date ? 'กรุณาเลือกวันที่'
      : !problem ? 'กรุณาเลือกปัญหาที่พบ'
      : problem !== NO_PROBLEM && !method ? 'กรุณาเลือกวิธีแก้ไข'
      : method === OTHER_SOLUTION && !detail ? 'กรุณากรอกรายละเอียด (เลือก "อื่นๆ")'
      : !inspector ? 'กรุณากรอกชื่อผู้ตรวจ'
      : photos.some((p) => p.pending) ? 'กรุณารอให้บีบอัดรูปเสร็จก่อน' : '';
    if (err) { toast(err, 'warn'); return; }
    if (!(await requireAdmin())) return;

    const btn = q('#fSave');
    setBusy(btn, true, 'กำลังบันทึก...');
    try {
      const createdAt = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hh, mm);
      const folder = `${createdAt.getFullYear()}-${String(createdAt.getMonth() + 1).padStart(2, '0')}`;
      const urls = [];
      for (const p of photos) {
        urls.push(p.blob ? await uploadBlob(STORAGE_BUCKET, `photos/${folder}/${uuid()}.${p.ext}`, p.blob, p.type) : p.url);
      }
      const payload = {
        store_id: store.id,
        store_code: store.store_code,
        store_name: store.store_name,
        problem,
        solution_method: problem === NO_PROBLEM ? null : method,
        solution_detail: detail || null,
        remarks: q('#fRemarks').value.trim() || null,
        inspector_name: inspector,
        image_urls: urls,
        created_at: createdAt.toISOString(),
      };
      const { error } = edit
        ? await sb.from('inspections').update(payload).eq('id', rec.id)
        : await sb.from('inspections').insert(payload);
      if (error) throw error;
      const paths = removedUrls.map(storagePath).filter(Boolean);
      if (paths.length) sb.storage.from(STORAGE_BUCKET).remove(paths); // best-effort
      toast(edit ? 'แก้ไขบันทึกเรียบร้อย' : 'เพิ่มบันทึกเรียบร้อย', 'success');
      m.close();
      // ไปยังวันที่ของบันทึก (กรณีเปลี่ยนวัน)
      state.day = createdAt;
      loadDay();
    } catch (ex) {
      console.error(ex);
      toast(`บันทึกไม่สำเร็จ: ${ex.message}`, 'error', 5000);
    } finally {
      setBusy(btn, false);
    }
  });
}

/* ================= Events ================= */
$('dayInput').addEventListener('change', (e) => { if (e.target.value) { state.day = parseDate(e.target.value); loadDay(); } });
$('prevDay').addEventListener('click', () => { state.day = addDays(state.day, -1); loadDay(); });
$('nextDay').addEventListener('click', () => { state.day = addDays(state.day, 1); loadDay(); });
$('todayBtn').addEventListener('click', () => { state.day = new Date(); loadDay(); });
$('addBtn').addEventListener('click', () => openForm());
let st;
$('search').addEventListener('input', (e) => {
  clearTimeout(st);
  st = setTimeout(() => { state.search = e.target.value; state.page = 1; render(); }, 200);
});

if (sb) {
  sb.auth.onAuthStateChange((event) => { if (event === 'SIGNED_OUT') boot(); });
  boot();
} else {
  $('loginCard').classList.remove('hidden');
}
