import { NO_PROBLEM } from './config.js?v=20261203d';
import { sb, renderAuthChip } from './supabase-client.js?v=20261203d';
import {
  initLayout, THAI_MONTHS, getFloor, compareStores, escapeHtml, paginate, renderPagination, toast, adminGate,
} from './utils.js?v=20261203d';

initLayout('compare');

const $ = (id) => document.getElementById(id);
const THAI_MONTHS_SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const COLOR_A = '#0f766e';
const COLOR_B = '#94a3b8';
const CATS = [
  { k: 'ALL', l: 'ทุกปัญหา', color: '#0f766e' },
  { k: 'หนู', l: '🐀 หนู', color: '#257de0' },
  { k: 'แมลงสาบ', l: '🪳 แมลงสาบ', color: '#f47230' },
  { k: 'หนู-แมลงสาบ', l: '🐀🪳 หนู-แมลงสาบ', color: '#00b894' },
];
const TOP = 10;

const today = new Date();
/** ช่วงเริ่มต้น: 7 วันแรกของเดือน (หรือเดือน ม.ค. สำหรับรายปี) ยังมีข้อมูลน้อย → ใช้เดือน/ปีที่ผ่านมาล่าสุดแทน */
function defaults(mode) {
  if (mode === 'year') {
    const y = today.getMonth() === 0 ? today.getFullYear() - 1 : today.getFullYear();
    return { a: { y, m: 0 }, b: { y: y - 1, m: 0 } };
  }
  const a = normalize({ y: today.getFullYear(), m: today.getMonth() - (today.getDate() <= 7 ? 1 : 0) });
  return { a, b: normalize({ y: a.y, m: a.m - 1 }) };
}
const state = {
  mode: 'month',
  a: null,
  b: null,
  cat: 'ALL',
  rank: 'most',
  change: 'all',
  search: '',
  page: 1,
  stores: new Map(),
  rowsA: [], rowsB: [],
  loaded: false,
  chart: null,
};
try { const m = localStorage.getItem('cmpMode'); if (m === 'year' || m === 'month') state.mode = m; } catch { /* ignore */ }
Object.assign(state, defaults(state.mode));

function normalize(p) { const d = new Date(p.y, p.m, 1); p.y = d.getFullYear(); p.m = d.getMonth(); return p; }
const rangeOf = (p) => (state.mode === 'year'
  ? { start: new Date(p.y, 0, 1), end: new Date(p.y + 1, 0, 1) }
  : { start: new Date(p.y, p.m, 1), end: new Date(p.y, p.m + 1, 1) });
const labelOf = (p, short = false) => (state.mode === 'year'
  ? `ปี ${p.y + 543}`
  : short ? `${THAI_MONTHS_SHORT[p.m]} ${String(p.y + 543).slice(2)}` : `${THAI_MONTHS[p.m]} ${p.y + 543}`);

/* ================= ตัวเลือกช่วงเวลา ================= */
function renderModeTabs() {
  $('modeTabs').innerHTML = [['month', '📅 เดือนต่อเดือน'], ['year', '🗓️ ปีต่อปี']].map(([k, l]) =>
    `<button type="button" role="tab" class="seg-tab ${k === state.mode ? 'active' : ''}" data-mode="${k}" aria-selected="${k === state.mode}">${l}</button>`).join('');
  $('modeTabs').querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
    if (state.mode === b.dataset.mode) return;
    state.mode = b.dataset.mode;
    try { localStorage.setItem('cmpMode', state.mode); } catch { /* ignore */ }
    Object.assign(state, defaults(state.mode));
    renderModeTabs(); renderFields(); load();
  }));
}

function yearOptions(sel) {
  const out = [];
  for (let y = today.getFullYear() + 1; y >= today.getFullYear() - 6; y--) out.push(`<option value="${y}" ${y === sel ? 'selected' : ''}>${y + 543}</option>`);
  return out.join('');
}

function renderFields() {
  for (const key of ['a', 'b']) {
    const p = state[key];
    const id = key.toUpperCase();
    $(`fields${id}`).innerHTML = (state.mode === 'month'
      ? `<label class="field"><span class="label">เดือน</span><select class="input" id="m${id}" aria-label="เดือนของช่วง ${id}">
          ${THAI_MONTHS.map((x, i) => `<option value="${i}" ${i === p.m ? 'selected' : ''}>${x}</option>`).join('')}</select></label>`
      : '')
      + `<label class="field"><span class="label">ปี (พ.ศ.)</span><select class="input" id="y${id}" aria-label="ปีของช่วง ${id}">${yearOptions(p.y)}</select></label>`;
    $(`fields${id}`).querySelectorAll('select').forEach((el) => el.addEventListener('change', () => {
      p.y = Number($(`y${id}`).value);
      if (state.mode === 'month') p.m = Number($(`m${id}`).value);
      load();
    }));
  }
  // ปุ่มลัด
  const presets = state.mode === 'month'
    ? [['prev', '↩ เทียบเดือนก่อนหน้า'], ['lastyear', '📆 เทียบเดือนเดียวกันปีก่อน'], ['now', '⏱ เดือนนี้ vs เดือนก่อน']]
    : [['prev', '↩ เทียบปีก่อนหน้า'], ['now', '⏱ ปีนี้ vs ปีก่อน']];
  $('presets').innerHTML = `<span class="muted small">ทางลัด:</span>${presets.map(([k, l]) =>
    `<button type="button" class="btn btn-ghost btn-sm" data-preset="${k}">${l}</button>`).join('')}`;
  $('presets').querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.preset;
    if (k === 'now') state.a = { y: today.getFullYear(), m: state.mode === 'month' ? today.getMonth() : 0 };
    if (state.mode === 'year') state.b = { y: state.a.y - 1, m: 0 };
    else state.b = normalize(k === 'lastyear' ? { y: state.a.y - 1, m: state.a.m } : { y: state.a.y, m: state.a.m - 1 });
    renderFields(); load();
  }));
}

$('swapBtn').addEventListener('click', () => {
  [state.a, state.b] = [state.b, state.a];
  renderFields(); load();
});

/* ================= ข้อมูล ================= */
async function fetchRange(r) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from('inspections')
      .select('id, store_id, store_code, store_name, problem, created_at')
      .gte('created_at', r.start.toISOString()).lt('created_at', r.end.toISOString())
      .order('created_at').range(from, from + 999);
    if (error) throw error;
    out.push(...data);
    if (data.length < 1000) break;
  }
  return out;
}

let seq = 0;
async function load() {
  $('cmpLabel').textContent = `${labelOf(state.a)} เทียบกับ ${labelOf(state.b)}`;
  if (!sb) { render(); return; }
  const my = ++seq;
  $('changeTable').innerHTML = '<div class="empty"><span class="spinner dark"></span> กำลังโหลด...</div>';
  try {
    const [stores, a, b] = await Promise.all([
      state.stores.size ? null : sb.from('stores').select('id, store_code, store_name, is_active'),
      fetchRange(rangeOf(state.a)),
      fetchRange(rangeOf(state.b)),
    ]);
    if (my !== seq) return;
    if (stores) {
      if (stores.error) throw stores.error;
      stores.data.forEach((s) => state.stores.set(s.id, s));
    }
    state.rowsA = a; state.rowsB = b; state.loaded = true;
  } catch (err) {
    console.error(err);
    toast(`โหลดข้อมูลไม่สำเร็จ: ${err.message}`, 'error', 5000);
  }
  state.page = 1;
  render();
}

/* ================= คำนวณ ================= */
const isHit = (problem) => (state.cat === 'ALL' ? problem !== NO_PROBLEM : problem === state.cat);

/** Map store_id → { store, count, total } */
function tally(rows) {
  const m = new Map();
  for (const r of rows) {
    if (!m.has(r.store_id)) {
      const s = state.stores.get(r.store_id) || { id: r.store_id, store_code: r.store_code, store_name: r.store_name };
      m.set(r.store_id, { store: s, count: 0, total: 0 });
    }
    const t = m.get(r.store_id);
    t.total++;
    if (isHit(r.problem)) t.count++;
  }
  return m;
}

function ranked(map, dir) {
  const list = [...map.values()].filter((x) => x.count > 0);
  return list.sort((x, y) => (dir === 'most' ? y.count - x.count : x.count - y.count)
    || (dir === 'most' ? (y.count / y.total) - (x.count / x.total) : (x.count / x.total) - (y.count / y.total))
    || compareStores(x.store, y.store));
}

function changeRows(tA, tB) {
  const ids = new Set([...tA.keys(), ...tB.keys()]);
  const rows = [];
  ids.forEach((id) => {
    const a = tA.get(id); const b = tB.get(id);
    const ca = a?.count || 0; const cb = b?.count || 0;
    if (!ca && !cb) return;
    const status = ca && !cb ? 'new' : !ca && cb ? 'gone' : ca > cb ? 'worse' : ca < cb ? 'better' : 'same';
    rows.push({ store: (a || b).store, a: ca, b: cb, diff: ca - cb, status, totalA: a?.total || 0, totalB: b?.total || 0 });
  });
  return rows.sort((x, y) => y.diff - x.diff || y.a - x.a || compareStores(x.store, y.store));
}

const STATUS = {
  worse: { l: 'แย่ลง', cls: 'badge-danger', icon: '▲' },
  new: { l: 'พบใหม่', cls: 'badge-danger', icon: '✚' },
  better: { l: 'ดีขึ้น', cls: 'badge-ok', icon: '▼' },
  gone: { l: 'ไม่พบแล้ว', cls: 'badge-ok', icon: '✓' },
  same: { l: 'เท่าเดิม', cls: '', icon: '●' },
};

/* ================= แสดงผล ================= */
function deltaText(a, b, { pct = true, goodWhenUp = false } = {}) {
  const d = a - b;
  if (d === 0) return '<span class="delta flat">● เท่ากับช่วง B</span>';
  const good = (d > 0) === goodWhenUp;
  const p = pct && b ? ` (${Math.round(Math.abs(d) / b * 100)}%)` : '';
  return `<span class="delta ${good ? 'good' : 'bad'}">${d > 0 ? '▲' : '▼'} ${Math.abs(Math.round(d * 10) / 10)}${p} จากช่วง B</span>`;
}

function render() {
  const cat = CATS.find((c) => c.k === state.cat);
  $('catTabs').innerHTML = CATS.map((c) => `<button type="button" role="tab" class="seg-tab ${c.k === state.cat ? 'active' : ''}" data-cat="${c.k}"
    aria-selected="${c.k === state.cat}"><span class="rank-dot" style="background:${c.color}"></span>${c.l}</button>`).join('');
  $('catTabs').querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => { state.cat = b.dataset.cat; state.page = 1; render(); }));

  const tA = tally(state.rowsA);
  const tB = tally(state.rowsB);
  const sum = (t) => [...t.values()].reduce((n, x) => n + x.count, 0);
  const storesHit = (t) => [...t.values()].filter((x) => x.count > 0).length;
  const rate = (rows) => (rows.length ? (rows.filter((r) => isHit(r.problem)).length / rows.length) * 100 : 0);
  const hitsA = sum(tA); const hitsB = sum(tB);
  const sA = storesHit(tA); const sB = storesHit(tB);
  const rA = rate(state.rowsA); const rB = rate(state.rowsB);
  const card = (title, a, b, extra = '', unit = '') => `<div class="stat-card cmp-card">
      <div class="stat-label">${title}</div>
      <div class="cmp-values"><span class="stat-value">${a}${unit}</span><span class="cmp-vs">vs</span><span class="cmp-b">${b}${unit}</span></div>
      <div class="stat-delta">${extra}</div></div>`;
  $('cmpStats').innerHTML = [
    card(`ครั้งที่พบ${state.cat === 'ALL' ? 'ปัญหา' : ` "${state.cat}"`}`, hitsA, hitsB, deltaText(hitsA, hitsB)),
    card('จำนวนร้านที่พบ', sA, sB, deltaText(sA, sB)),
    card('อัตราที่พบต่อการตรวจ', rA.toFixed(1), rB.toFixed(1), deltaText(Math.round(rA * 10) / 10, Math.round(rB * 10) / 10, { pct: false }), '%'),
    card('จำนวนครั้งที่ตรวจ', state.rowsA.length, state.rowsB.length, deltaText(state.rowsA.length, state.rowsB.length, { goodWhenUp: true })),
  ].join('');

  // ----- อันดับ A vs B -----
  const listA = ranked(tA, state.rank).slice(0, TOP);
  const listB = ranked(tB, state.rank).slice(0, TOP);
  const inA = new Set(listA.map((x) => x.store.id));
  const inB = new Set(listB.map((x) => x.store.id));
  const max = Math.max(1, ...listA.map((x) => x.count), ...listB.map((x) => x.count));
  const item = (x, i, color, both, other) => `<li><div class="rank-item static">
      <span class="rank-no ${i < 3 ? `top${i + 1}` : ''}">${i + 1}</span>
      <span class="rank-main">
        <span class="rank-name"><span class="store-code">${escapeHtml(x.store.store_code)}</span> ${escapeHtml(x.store.store_name)}${both ? ' <span title="ติดอันดับทั้งสองช่วง">🔁</span>' : ''}</span>
        <span class="rank-bar"><span style="width:${(x.count / max) * 100}%;background:${color}"></span></span>
      </span>
      <span class="rank-val"><b>${x.count}</b> ครั้ง<small>${other}</small></span>
    </div></li>`;
  const empty = '<li class="empty">ไม่มีร้านที่พบในช่วงนี้</li>';
  $('rankTitleA').textContent = `ช่วง A · ${labelOf(state.a)}`;
  $('rankTitleB').textContent = `ช่วง B · ${labelOf(state.b)}`;
  $('rankA').innerHTML = listA.length ? listA.map((x, i) => item(x, i, COLOR_A, inB.has(x.store.id), `ช่วง B: ${tB.get(x.store.id)?.count || 0} ครั้ง`)).join('') : empty;
  $('rankB').innerHTML = listB.length ? listB.map((x, i) => item(x, i, COLOR_B, inA.has(x.store.id), `ช่วง A: ${tA.get(x.store.id)?.count || 0} ครั้ง`)).join('') : empty;

  // ----- กราฟ Top 10 ของ A เทียบ B -----
  renderChart(tA, tB);

  // ----- ตารางการเปลี่ยนแปลง -----
  const all = changeRows(tA, tB);
  const counts = { all: all.length };
  all.forEach((r) => { counts[r.status] = (counts[r.status] || 0) + 1; });
  const chips = [['all', 'ทั้งหมด'], ['worse', '▲ แย่ลง'], ['new', '✚ พบใหม่'], ['better', '▼ ดีขึ้น'], ['gone', '✓ ไม่พบแล้ว'], ['same', '● เท่าเดิม']];
  $('changeChips').innerHTML = chips.map(([k, l]) => `<button type="button" class="floor-tab ${state.change === k ? 'active' : ''}" data-ch="${k}">${l}<span class="count">${counts[k] || 0}</span></button>`).join('');
  $('changeChips').querySelectorAll('[data-ch]').forEach((b) => b.addEventListener('click', () => { state.change = b.dataset.ch; state.page = 1; render(); }));

  const q = state.search.trim().toLowerCase();
  const rows = all.filter((r) => (state.change === 'all' || r.status === state.change)
    && (!q || `${r.store.store_code} ${r.store.store_name}`.toLowerCase().includes(q)));
  if (state.change === 'better' || state.change === 'gone') rows.sort((x, y) => x.diff - y.diff);
  const pg = paginate(rows, state.page, 15);
  state.page = pg.page;
  $('changeTable').innerHTML = !sb ? '<div class="empty">ยังไม่ได้เชื่อมต่อฐานข้อมูล</div>'
    : !pg.items.length ? '<div class="empty">ไม่มีข้อมูล</div>'
      : `<table class="table responsive">
      <thead><tr><th>ชั้น</th><th>รหัสร้าน</th><th>ชื่อร้าน</th><th class="right">ช่วง A<br><small class="muted">${labelOf(state.a, true)}</small></th>
        <th class="right">ช่วง B<br><small class="muted">${labelOf(state.b, true)}</small></th><th class="right">เปลี่ยนแปลง</th><th>สถานะ</th></tr></thead>
      <tbody>${pg.items.map((r) => {
        const st = STATUS[r.status];
        return `<tr>
          <td data-th="ชั้น">${getFloor(r.store.store_code)}</td>
          <td data-th="รหัสร้าน"><span class="store-code">${escapeHtml(r.store.store_code)}</span></td>
          <td data-th="ชื่อร้าน">${escapeHtml(r.store.store_name)}</td>
          <td data-th="ช่วง A" class="right"><b>${r.a}</b></td>
          <td data-th="ช่วง B" class="right">${r.b}</td>
          <td data-th="เปลี่ยนแปลง" class="right"><span class="delta ${r.diff > 0 ? 'bad' : r.diff < 0 ? 'good' : 'flat'}">${r.diff > 0 ? `+${r.diff}` : r.diff}</span></td>
          <td data-th="สถานะ"><span class="badge ${st.cls}">${st.icon} ${st.l}</span></td></tr>`;
      }).join('')}</tbody></table>`;
  renderPagination($('pager'), pg, (p) => { state.page = p; render(); });

  state.export = { all, listA, listB, tA, tB, cat };
}

function renderChart(tA, tB) {
  if (!window.Chart) return;
  const C = window.Chart;
  C.defaults.font.family = "'Sarabun', system-ui, sans-serif";
  C.defaults.color = '#64748b';
  if (state.chart) state.chart.destroy();
  // Top 10 จากยอดรวม A + B (เทียบได้แม้ช่วงใดช่วงหนึ่งไม่มีข้อมูล)
  const ids = new Set([...tA.keys(), ...tB.keys()]);
  const top = [...ids].map((id) => {
    const a = tA.get(id); const b = tB.get(id);
    return { store: (a || b).store, a: a?.count || 0, b: b?.count || 0 };
  }).filter((x) => x.a + x.b > 0)
    .sort((x, y) => (y.a + y.b) - (x.a + x.b) || y.a - x.a || compareStores(x.store, y.store)).slice(0, TOP);
  const labels = top.map((x) => `${x.store.store_code} ${x.store.store_name}`.slice(0, 32));
  state.chart = new C($('cmpChart'), {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: `ช่วง A · ${labelOf(state.a)}`, data: top.map((x) => x.a), backgroundColor: COLOR_A, borderRadius: 4, borderSkipped: 'start', maxBarThickness: 16 },
        { label: `ช่วง B · ${labelOf(state.b)}`, data: top.map((x) => x.b), backgroundColor: COLOR_B, borderRadius: 4, borderSkipped: 'start', maxBarThickness: 16 },
      ],
    },
    options: {
      indexAxis: 'y',
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      scales: {
        x: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#eef2f6' }, border: { display: false }, title: { display: true, text: 'ครั้งที่พบ' } },
        y: { grid: { display: false }, ticks: { color: '#0f172a', font: { size: 12 } } },
      },
      plugins: {
        legend: { position: 'bottom', labels: { usePointStyle: true, pointStyle: 'rectRounded', color: '#0f172a' } },
        tooltip: {
          backgroundColor: '#0f172a', padding: 10, cornerRadius: 8,
          callbacks: {
            label: (it) => ` ${it.dataset.label}: ${it.raw} ครั้ง`,
            footer: (items) => {
              if (items.length < 2) return '';
              const d = items[0].raw - items[1].raw;
              return d === 0 ? 'เท่ากัน' : `A ${d > 0 ? 'มากกว่า' : 'น้อยกว่า'} B ${Math.abs(d)} ครั้ง`;
            },
          },
        },
      },
    },
  });
}

/* ================= Export Excel ================= */
$('exportXlsx').addEventListener('click', () => {
  if (!state.loaded || !state.export) { toast('ยังไม่มีข้อมูล', 'warn'); return; }
  if (!window.XLSX) { toast('ไลบรารี Excel ยังโหลดไม่เสร็จ ลองใหม่อีกครั้ง', 'warn'); return; }
  const { all, tA, tB, cat } = state.export;
  const la = labelOf(state.a); const lb = labelOf(state.b);
  const wb = XLSX.utils.book_new();
  const head = ['ชั้น', 'รหัสร้าน', 'ชื่อร้าน', `ช่วง A (${la})`, `ช่วง B (${lb})`, 'เปลี่ยนแปลง', 'สถานะ'];
  const ws1 = XLSX.utils.aoa_to_sheet([[`เปรียบเทียบร้านค้า: ${cat.l.replace(/^\S+ /, '')} · ${la} เทียบ ${lb}`], [], head,
    ...all.map((r) => [getFloor(r.store.store_code), r.store.store_code, r.store.store_name, r.a, r.b, r.diff, STATUS[r.status].l])]);
  ws1['!cols'] = [6, 10, 36, 16, 16, 12, 12].map((wch) => ({ wch }));
  XLSX.utils.book_append_sheet(wb, ws1, 'การเปลี่ยนแปลง');
  const top = (t, dir) => ranked(t, dir).slice(0, TOP).map((x, i) => [i + 1, x.store.store_code, x.store.store_name, x.count, x.total]);
  const sheetTop = [['อันดับ', 'รหัสร้าน', 'ชื่อร้าน', 'ครั้งที่พบ', 'ครั้งที่ตรวจ']];
  const ws2 = XLSX.utils.aoa_to_sheet([
    [`พบมากที่สุด · ช่วง A (${la})`], ...sheetTop, ...top(tA, 'most'), [],
    [`พบมากที่สุด · ช่วง B (${lb})`], ...sheetTop, ...top(tB, 'most'), [],
    [`พบน้อยที่สุด · ช่วง A (${la})`], ...sheetTop, ...top(tA, 'least'), [],
    [`พบน้อยที่สุด · ช่วง B (${lb})`], ...sheetTop, ...top(tB, 'least'),
  ]);
  ws2['!cols'] = [8, 10, 36, 12, 12].map((wch) => ({ wch }));
  XLSX.utils.book_append_sheet(wb, ws2, 'อันดับ');
  const tag = state.mode === 'year' ? `${state.a.y}_vs_${state.b.y}` : `${state.a.y}-${String(state.a.m + 1).padStart(2, '0')}_vs_${state.b.y}-${String(state.b.m + 1).padStart(2, '0')}`;
  XLSX.writeFile(wb, `compare-stores-${tag}.xlsx`);
  toast('ส่งออก Excel เรียบร้อย', 'success');
});

/* ================= Events ================= */
$('rankMode').querySelectorAll('[data-rank]').forEach((b) => b.addEventListener('click', () => {
  state.rank = b.dataset.rank;
  $('rankMode').querySelectorAll('[data-rank]').forEach((x) => x.classList.toggle('active', x === b));
  render();
}));
let st;
$('search').addEventListener('input', (e) => {
  clearTimeout(st);
  st = setTimeout(() => { state.search = e.target.value; state.page = 1; render(); }, 200);
});

renderModeTabs();
renderFields();
// ต้องเข้าสู่ระบบ Admin ก่อนจึงจะโหลดข้อมูล
renderAuthChip().then(() => adminGate(() => load()));
