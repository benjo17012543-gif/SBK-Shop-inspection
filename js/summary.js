import {
  STORAGE_BUCKET, PROBLEM_OPTIONS, NO_PROBLEM, SOLUTION_OPTIONS, OTHER_SOLUTION, IMAGE_OPTIONS, MAX_PHOTOS,
} from './config.js?v=20261203d';
import { sb, getSession, signIn, renderAuthChip, uploadBlob } from './supabase-client.js?v=20261203d';
import {
  initLayout, THAI_MONTHS, getFloor, compareStores, escapeHtml, paginate, renderPagination, toast, setBusy,
  openModal, openLightbox, confirmDialog, uuid, formatBytes, applySolutionLocks,
} from './utils.js?v=20261203d';
import { compressImage } from './image-compress.js?v=20261203d';

initLayout('summary');

const $ = (id) => document.getElementById(id);

/* ================= วันที่ ================= */
const THAI_MONTHS_SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const THAI_DAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
const DOW_SHORT = ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.']; // เริ่มวันจันทร์
const sod = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const mondayOf = (d) => addDays(sod(d), -((d.getDay() + 6) % 7));
const fmtD = (d) => `${d.getDate()} ${THAI_MONTHS_SHORT[d.getMonth()]} ${d.getFullYear() + 543}`;
const longDate = (d) => `วัน${THAI_DAYS[d.getDay()]}ที่ ${d.getDate()} ${THAI_MONTHS[d.getMonth()]} พ.ศ. ${d.getFullYear() + 543}`;
const hhmm = (iso) => { const d = new Date(iso); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

function weeksOfMonth(year, month) {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const weeks = [];
  for (let s = mondayOf(first); s <= last; s = addDays(s, 7)) {
    const e = addDays(s, 6);
    weeks.push({ start: s, label: `สัปดาห์ที่ ${weeks.length + 1} · ${s.getDate()} ${THAI_MONTHS_SHORT[s.getMonth()]} – ${e.getDate()} ${THAI_MONTHS_SHORT[e.getMonth()]}` });
  }
  return weeks;
}

const MODES = [{ k: 'day', l: 'รายวัน' }, { k: 'week', l: 'รายสัปดาห์' }, { k: 'month', l: 'รายเดือน' }];
const today = new Date();

const state = {
  mode: 'day',
  anchor: sod(today),
  weekMonth: null,   // เดือนที่ใช้แสดงรายการสัปดาห์
  day: null,         // วันที่เลือกในปฏิทิน (กรองเฉพาะวัน) — โหมดสัปดาห์/เดือน
  range: null,
  rows: [],
  stores: [],
  filter: 'ALL',
  search: '',
  page: 1,
};
try { const m = localStorage.getItem('summaryMode'); if (MODES.some((x) => x.k === m)) state.mode = m; } catch { /* ignore */ }

function computeRange() {
  const a = state.anchor;
  if (state.mode === 'day') return { start: a, end: addDays(a, 1), label: longDate(a) };
  if (state.mode === 'week') {
    const s = mondayOf(a);
    return { start: s, end: addDays(s, 7), label: `สัปดาห์ ${fmtD(s)} – ${fmtD(addDays(s, 6))}` };
  }
  const s = new Date(a.getFullYear(), a.getMonth(), 1);
  return { start: s, end: new Date(a.getFullYear(), a.getMonth() + 1, 1), label: `เดือน${THAI_MONTHS[s.getMonth()]} พ.ศ. ${s.getFullYear() + 543}` };
}

/* ================= Auth ================= */
async function boot() {
  const session = await renderAuthChip();
  $('loginCard').classList.toggle('hidden', !!session);
  $('content').classList.toggle('hidden', !session);
  if (session) {
    renderModeTabs();
    renderFields();
    await loadStores();
    load();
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

/* ================= ตัวเลือกช่วงเวลา ================= */
function renderModeTabs() {
  $('modeTabs').innerHTML = MODES.map((m) => `<button type="button" role="tab" class="seg-tab ${m.k === state.mode ? 'active' : ''}"
    data-mode="${m.k}" aria-selected="${m.k === state.mode}">${m.l}</button>`).join('');
  $('modeTabs').querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
    state.mode = b.dataset.mode;
    state.day = null; state.weekMonth = null;
    try { localStorage.setItem('summaryMode', state.mode); } catch { /* ignore */ }
    renderModeTabs(); renderFields(); load();
  }));
}

function yearOptions(sel) {
  const ys = [];
  for (let y = today.getFullYear() + 1; y >= today.getFullYear() - 6; y--) ys.push(y);
  return ys.map((y) => `<option value="${y}" ${y === sel ? 'selected' : ''}>${y + 543}</option>`).join('');
}

function renderFields() {
  const a = state.anchor;
  const f = $('periodFields');
  const monthSel = (m) => `<label class="field"><span class="label">เดือน</span><select class="input" id="fMonth">
      ${THAI_MONTHS.map((x, i) => `<option value="${i}" ${i === m ? 'selected' : ''}>${x}</option>`).join('')}</select></label>`;
  const yearSel = (y) => `<label class="field"><span class="label">ปี (พ.ศ.)</span><select class="input" id="fYear">${yearOptions(y)}</select></label>`;
  if (state.mode === 'day') {
    f.innerHTML = `<label class="field"><span class="label">วันที่</span><input type="date" class="input" id="fDate" value="${isoDate(a)}"></label>`;
  } else if (state.mode === 'week') {
    const ref = state.weekMonth || a;
    const weeks = weeksOfMonth(ref.getFullYear(), ref.getMonth());
    const mon = isoDate(mondayOf(a));
    f.innerHTML = `${monthSel(ref.getMonth())}${yearSel(ref.getFullYear())}
      <label class="field field-wide"><span class="label">สัปดาห์</span><select class="input" id="fWeek">
        ${weeks.map((w) => `<option value="${isoDate(w.start)}" ${isoDate(w.start) === mon ? 'selected' : ''}>${w.label}</option>`).join('')}
      </select></label>`;
  } else {
    f.innerHTML = monthSel(a.getMonth()) + yearSel(a.getFullYear());
  }
  f.dataset.mode = state.mode;
  f.querySelectorAll('input,select').forEach((el) => el.addEventListener('change', () => { readFields(el.id); renderFields(); load(); }));
}

function readFields(changedId) {
  const v = (id) => $(id)?.value;
  state.day = null;
  if (state.mode === 'day') { if (v('fDate')) state.anchor = parseDate(v('fDate')); return; }
  const y = Number(v('fYear')); const m = Number(v('fMonth'));
  if (state.mode === 'month') { state.anchor = new Date(y, m, 1); return; }
  if (changedId === 'fWeek' && v('fWeek')) {
    state.anchor = parseDate(v('fWeek'));
  } else {
    const inMonth = today.getFullYear() === y && today.getMonth() === m;
    state.anchor = inMonth ? sod(today) : weeksOfMonth(y, m)[0].start;
  }
  state.weekMonth = new Date(y, m, 1);
}

function shift(dir) {
  const a = state.anchor;
  state.day = null;
  if (state.mode === 'day') state.anchor = addDays(a, dir);
  else if (state.mode === 'week') { state.anchor = addDays(mondayOf(a), 7 * dir); state.weekMonth = null; }
  else state.anchor = new Date(a.getFullYear(), a.getMonth() + dir, 1);
  renderFields(); load();
}
$('prevBtn').addEventListener('click', () => shift(-1));
$('nextBtn').addEventListener('click', () => shift(1));
$('todayBtn').addEventListener('click', () => {
  state.anchor = sod(today); state.weekMonth = null;
  state.day = state.mode === 'day' ? null : sod(today);
  renderFields(); load();
});
$('clearDay').addEventListener('click', () => { state.day = null; state.page = 1; render(); });

/* ================= ข้อมูล ================= */
async function loadStores() {
  const { data, error } = await sb.from('stores').select('id, store_code, store_name, is_active').order('store_code');
  if (error) { toast(`โหลดรายชื่อร้านไม่สำเร็จ: ${error.message}`, 'error'); return; }
  state.stores = data.sort((a, b) => compareStores(a, b));
}

async function fetchAll(buildQuery) {
  const size = 1000;
  const out = [];
  for (let from = 0; ; from += size) {
    const { data, error } = await buildQuery().range(from, from + size - 1);
    if (error) throw error;
    out.push(...data);
    if (data.length < size) break;
  }
  return out;
}

let seq = 0;
async function load() {
  state.range = computeRange();
  const my = ++seq;
  $('listTable').innerHTML = '<div class="empty"><span class="spinner dark"></span> กำลังโหลด...</div>';
  try {
    const rows = await fetchAll(() => sb.from('inspections').select('*')
      .gte('created_at', state.range.start.toISOString()).lt('created_at', state.range.end.toISOString())
      .order('created_at', { ascending: false }));
    if (my !== seq) return;
    state.rows = rows;
  } catch (err) {
    if (my !== seq) return;
    state.rows = [];
    toast(`โหลดข้อมูลไม่สำเร็จ: ${err.message}`, 'error', 5000);
  }
  state.page = 1;
  render();
}

/* ================= แสดงผล ================= */
function problemBadge(p) {
  const cls = p === NO_PROBLEM ? 'badge-ok' : p === 'หนู-แมลงสาบ' ? 'badge-danger' : 'badge-warn';
  return `<span class="badge ${cls}">${escapeHtml(p)}</span>`;
}

function renderCalendar() {
  const wrap = $('calWrap');
  if (state.mode === 'day') { wrap.classList.add('hidden'); return; }
  wrap.classList.remove('hidden');
  const counts = {};
  state.rows.forEach((r) => { const k = isoDate(new Date(r.created_at)); counts[k] = (counts[k] || 0) + 1; });
  const max = Math.max(1, ...Object.values(counts));
  const { start, end } = state.range;
  // รายเดือน: ปฏิทินเต็มเดือน (เริ่มวันจันทร์) ; รายสัปดาห์: 7 วัน
  const gridStart = mondayOf(start);
  const cells = [];
  for (let d = gridStart; d < end || cells.length % 7; d = addDays(d, 1)) cells.push(d);
  const sel = state.day ? isoDate(state.day) : '';
  const todayKey = isoDate(today);
  $('calendar').innerHTML = DOW_SHORT.map((w) => `<div class="cal-dow">${w}</div>`).join('') + cells.map((d) => {
    const k = isoDate(d);
    const inRange = d >= start && d < end;
    if (!inRange) return '<div class="cal-cell out"></div>';
    const n = counts[k] || 0;
    const level = n ? Math.min(4, Math.ceil((n / max) * 4)) : 0;
    return `<button type="button" class="cal-cell lv${level} ${k === sel ? 'sel' : ''} ${k === todayKey ? 'today' : ''}" data-day="${k}"
      aria-label="${longDate(d)} ${n} รายการ" aria-pressed="${k === sel}">
      <span class="cal-date">${d.getDate()}</span><span class="cal-n">${n || ''}</span></button>`;
  }).join('');
  $('calendar').querySelectorAll('[data-day]').forEach((b) => b.addEventListener('click', () => {
    state.day = b.dataset.day === sel ? null : parseDate(b.dataset.day);
    state.page = 1;
    render();
  }));
  $('calTitle').textContent = state.day ? `แสดงเฉพาะ ${longDate(state.day)}` : 'กดเลือกวันเพื่อดูเฉพาะวันนั้น (ตัวเลข = จำนวนบันทึก)';
  $('clearDay').classList.toggle('hidden', !state.day);
}

function render() {
  renderCalendar();
  const dayKey = state.day ? isoDate(state.day) : null;
  const rows = dayKey ? state.rows.filter((r) => isoDate(new Date(r.created_at)) === dayKey) : state.rows;
  $('periodLabel').textContent = state.day ? `${longDate(state.day)} · ${state.range.label}` : state.range.label;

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
  const showDate = state.mode !== 'day' && !state.day;

  const el = $('listTable');
  if (!pg.items.length) {
    el.innerHTML = `<div class="empty">${rows.length ? 'ไม่พบรายการตามเงื่อนไข' : 'ไม่มีบันทึกการตรวจในช่วงนี้'}</div>`;
  } else {
    el.innerHTML = `<table class="table responsive day-table">
      <thead><tr>${showDate ? '<th>วันที่</th>' : ''}<th>เวลา</th><th>ชั้น</th><th>รหัสร้าน</th><th>ชื่อร้าน</th><th>ปัญหา</th><th>วิธีแก้ไข</th><th>ผู้ตรวจ</th><th>รูป</th><th class="right">จัดการ</th></tr></thead>
      <tbody>${pg.items.map((r) => `<tr>
        ${showDate ? `<td data-th="วันที่">${fmtD(new Date(r.created_at))}</td>` : ''}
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
  if (!(await confirmDialog(`ลบบันทึกการตรวจร้าน ${r.store_code} · ${r.store_name} (${fmtD(new Date(r.created_at))} ${hhmm(r.created_at)} น.) ใช่หรือไม่? รูปภาพจะถูกลบด้วย`, 'ลบ'))) return;
  if (!(await requireAdmin())) return;
  const { error } = await sb.from('inspections').delete().eq('id', r.id);
  if (error) { toast(`ลบไม่สำเร็จ: ${error.message}`, 'error'); return; }
  const paths = [...(r.image_urls || []), r.signature_url].map(storagePath).filter(Boolean);
  if (paths.length) sb.storage.from(STORAGE_BUCKET).remove(paths); // best-effort
  state.rows = state.rows.filter((x) => x.id !== r.id);
  toast('ลบบันทึกเรียบร้อย', 'success');
  render();
}

/* ================= แก้ไข ================= */
function openForm(rec) {
  let store = state.stores.find((s) => s.id === rec.store_id)
    || { id: rec.store_id, store_code: rec.store_code, store_name: rec.store_name };
  let photos = (rec.image_urls || []).map((url) => ({ id: uuid(), url }));
  const removedUrls = [];

  const m = openModal({
    title: `แก้ไขบันทึก · ${rec.store_code}`,
    wide: true,
    body: `<form id="insForm" novalidate>
      <p class="hint mt0">🕒 บันทึกเมื่อ ${longDate(new Date(rec.created_at))} เวลา ${hhmm(rec.created_at)} น. (วันเวลาบันทึกแก้ไขไม่ได้)</p>
      <label class="label">ร้านค้า <span class="req">*</span></label>
      <div id="fStoreSel" class="selected-store hidden"></div>
      <div id="fStorePick">
        <input type="search" class="input" id="fStoreSearch" placeholder="🔍 พิมพ์รหัสหรือชื่อร้าน" autocomplete="off">
        <div class="pick-list" id="fStoreList"></div>
      </div>
      <label class="label" for="fProblem">ปัญหาที่พบ <span class="req">*</span></label>
      <select class="input" id="fProblem">${[...new Set([...PROBLEM_OPTIONS, rec.problem])].map((p) => `<option ${rec.problem === p ? 'selected' : ''}>${escapeHtml(p)}</option>`).join('')}</select>
      <div id="fMethodWrap">
        <label class="label" for="fMethod">วิธีแก้ไข <span class="req">*</span></label>
        <select class="input" id="fMethod"><option value="">— เลือก —</option>
          ${[...new Set([...SOLUTION_OPTIONS, ...(rec.solution_method ? [rec.solution_method] : [])])].map((p) => `<option value="${escapeHtml(p)}" ${rec.solution_method === p ? 'selected' : ''}>${escapeHtml(p)}</option>`).join('')}</select>
      </div>
      <div id="fDetailWrap">
        <label class="label" for="fDetail">ระบุวิธีแก้ไขปัญหา <span class="req" id="fDetailReq">*</span></label>
        <textarea class="input" id="fDetail" rows="2">${escapeHtml(rec.solution_detail || '')}</textarea>
      </div>
      <label class="label" for="fRemarks">หมายเหตุ</label>
      <textarea class="input" id="fRemarks" rows="2">${escapeHtml(rec.remarks || '')}</textarea>
      <label class="label" for="fInspector">ผู้ตรวจ <span class="req">*</span></label>
      <input class="input" id="fInspector" value="${escapeHtml(rec.inspector_name || '')}" autocomplete="name">
      <label class="label">รูปภาพ <span class="muted small" id="fPhotoCount"></span></label>
      <div class="btn-row"><label class="btn btn-outline btn-sm">📷 เพิ่มรูป<input type="file" id="fPhotos" accept="image/*" multiple hidden></label></div>
      <div class="photo-grid" id="fPhotoGrid"></div>
      ${rec.signature_url ? `<div class="ins-sig"><span class="muted small">ลายเซ็นพนักงาน (แก้ไขไม่ได้)</span><img src="${escapeHtml(rec.signature_url)}" alt="ลายเซ็น"></div>` : ''}
    </form>`,
    footer: `<button type="button" class="btn btn-ghost" data-close>ยกเลิก</button>
             <button type="submit" form="insForm" class="btn btn-primary" id="fSave">💾 บันทึกการแก้ไข</button>`,
    onClose: () => photos.forEach((p) => p.preview && URL.revokeObjectURL(p.preview)),
  });
  const q = (sel) => m.el.querySelector(sel);

  // ----- ร้าน -----
  const showStore = () => {
    q('#fStoreSel').classList.toggle('hidden', !store);
    q('#fStorePick').classList.toggle('hidden', !!store);
    if (!store) return;
    q('#fStoreSel').innerHTML = `<div><div class="muted small">ชั้น ${getFloor(store.store_code)}</div>
      <div class="selected-name"><span class="store-code">${escapeHtml(store.store_code)}</span> ${escapeHtml(store.store_name)}</div></div>
      <button type="button" class="btn btn-ghost btn-sm" id="fChange">เปลี่ยนร้าน</button>`;
    q('#fChange').addEventListener('click', () => { store = null; showStore(); q('#fStoreSearch').focus(); });
  };
  const searchStores = () => {
    const t = q('#fStoreSearch').value.trim().toLowerCase();
    const list = q('#fStoreList');
    if (!t) { list.innerHTML = '<div class="muted small pick-hint">พิมพ์เพื่อค้นหาร้าน</div>'; return; }
    const found = state.stores.filter((s) => `${s.store_code} ${s.store_name}`.toLowerCase().includes(t)).slice(0, 8);
    list.innerHTML = found.length ? found.map((s) => `<button type="button" class="store-item" data-id="${s.id}">
        <span class="store-code">${escapeHtml(s.store_code)}</span><span class="store-name">${escapeHtml(s.store_name)}</span>
        <span class="tag">ชั้น ${getFloor(s.store_code)}</span></button>`).join('')
      : '<div class="muted small pick-hint">ไม่พบร้าน</div>';
    list.querySelectorAll('[data-id]').forEach((b) => b.addEventListener('click', () => {
      store = state.stores.find((s) => s.id === b.dataset.id); showStore();
    }));
  };
  q('#fStoreSearch').addEventListener('input', searchStores);
  showStore(); searchStores();

  // ----- ปัญหา -----
  const sync = () => {
    const none = q('#fProblem').value === NO_PROBLEM;
    q('#fMethodWrap').classList.toggle('hidden', none);
    if (none) q('#fMethod').value = '';
    applySolutionLocks(q('#fMethod')); // เลือก กรง/ถาดกาว/ยาเบื่อ → ล็อกหยอดเจล
    // รายละเอียด: แสดงเมื่อเลือก "อื่นๆ" (หรือบันทึกเดิมมีรายละเอียดอยู่แล้ว)
    const other = q('#fMethod').value === OTHER_SOLUTION;
    q('#fDetailWrap').classList.toggle('hidden', !other && !q('#fDetail').value.trim());
    q('#fDetailReq').classList.toggle('hidden', !other);
  };
  q('#fProblem').addEventListener('change', sync);
  q('#fMethod').addEventListener('change', sync);
  sync();

  // ----- รูป -----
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
    const err = !store ? 'กรุณาเลือกร้านค้า'
      : problem !== NO_PROBLEM && !method ? 'กรุณาเลือกวิธีแก้ไข'
      : method === OTHER_SOLUTION && !detail ? 'กรุณาระบุวิธีแก้ไขปัญหา (เลือก "อื่นๆ")'
      : !inspector ? 'กรุณากรอกชื่อผู้ตรวจ'
      : photos.some((p) => p.pending) ? 'กรุณารอให้บีบอัดรูปเสร็จก่อน' : '';
    if (err) { toast(err, 'warn'); return; }
    if (!(await requireAdmin())) return;

    const btn = q('#fSave');
    setBusy(btn, true, 'กำลังบันทึก...');
    try {
      const d = new Date(rec.created_at);
      const folder = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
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
      };
      const { error } = await sb.from('inspections').update(payload).eq('id', rec.id);
      if (error) throw error;
      const paths = removedUrls.map(storagePath).filter(Boolean);
      if (paths.length) sb.storage.from(STORAGE_BUCKET).remove(paths); // best-effort
      Object.assign(rec, payload);
      toast('แก้ไขบันทึกเรียบร้อย', 'success');
      m.close();
      render();
    } catch (ex) {
      console.error(ex);
      toast(`บันทึกไม่สำเร็จ: ${ex.message}`, 'error', 5000);
    } finally {
      setBusy(btn, false);
    }
  });
}

/* ================= Events ================= */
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
