/**
 * SBK Icon Kit — สร้างไอคอนแอปสไตล์เดียวกันทั้งระบบ
 * พื้นหลังเข้มไล่เฉด + วงแหวนจางๆ + รูปสัญลักษณ์ (มีมิติ/เงา) + ตัวอักษรด้านล่าง
 * ใช้โดย: icons/generator.html (สร้างไอคอนหน้าใหม่) และสคริปต์สร้างไอคอนของหน้าที่มีอยู่
 */

/** ธีมสี: bg = [กลาง, ระหว่าง, ขอบ], ac = ไล่เฉดของรูปสัญลักษณ์ [สว่าง, กลาง, เข้ม] */
export const THEMES = {
  teal:    { label: 'เขียวอมฟ้า', bg: ['#14605b', '#0b3b3b', '#06201f'], ac: ['#7cf5df', '#2cc7b8', '#3b82f6'], dark: '#0a5b56', glow: '#5eead4' },
  navy:    { label: 'กรมท่า',     bg: ['#1e3a5f', '#0f1f3a', '#070d1c'], ac: ['#93c5fd', '#3b82f6', '#1d4ed8'], dark: '#1e3a8a', glow: '#60a5fa' },
  violet:  { label: 'ม่วง',       bg: ['#4c1d95', '#2e1065', '#14072e'], ac: ['#ddd6fe', '#a78bfa', '#7c3aed'], dark: '#4c1d95', glow: '#a78bfa' },
  amber:   { label: 'ส้มอำพัน',   bg: ['#7c3a10', '#451a03', '#1c0a02'], ac: ['#fde68a', '#f59e0b', '#ea580c'], dark: '#7c2d12', glow: '#fbbf24' },
  rose:    { label: 'ชมพูแดง',    bg: ['#881337', '#4c0519', '#1f020b'], ac: ['#fecdd3', '#fb7185', '#e11d48'], dark: '#881337', glow: '#fb7185' },
  emerald: { label: 'เขียว',      bg: ['#166534', '#052e16', '#021a0c'], ac: ['#bbf7d0', '#4ade80', '#16a34a'], dark: '#14532d', glow: '#4ade80' },
  slate:   { label: 'เทาเข้ม',    bg: ['#334155', '#1e293b', '#0b1120'], ac: ['#f1f5f9', '#94a3b8', '#475569'], dark: '#334155', glow: '#94a3b8' },
};

/** รูปสัญลักษณ์ (พิกัดในกรอบ 1024×1024, พื้นที่รูปประมาณ y 150–720) — t = ธีม */
export const SYMBOLS = {
  notebook: { label: 'สมุดตรวจ', svg: (t) => `
    <g transform="rotate(-8 500 430)">
      <rect x="336" y="186" width="350" height="470" rx="46" fill="${t.dark}"/>
      <rect x="318" y="168" width="350" height="470" rx="46" fill="url(#ac)"/>
      <rect x="368" y="210" width="262" height="388" rx="26" fill="url(#paper)"/>
      <rect x="404" y="248" width="150" height="24" rx="12" fill="${t.ac[0]}"/>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <rect x="404" y="312" width="46" height="46" rx="12" stroke="${t.dark}" stroke-width="9"/>
        <path d="M414 336l11 11 22-26" stroke="#16a34a" stroke-width="12"/>
        <rect x="404" y="392" width="46" height="46" rx="12" stroke="${t.dark}" stroke-width="9"/>
        <path d="M414 416l11 11 22-26" stroke="#16a34a" stroke-width="12"/>
        <rect x="404" y="472" width="46" height="46" rx="12" stroke="${t.dark}" stroke-width="9"/>
      </g>
      <rect x="474" y="324" width="122" height="20" rx="10" fill="#cbd5e1"/>
      <rect x="474" y="404" width="100" height="20" rx="10" fill="#cbd5e1"/>
      <rect x="474" y="484" width="112" height="20" rx="10" fill="#e2e8f0"/>
      <g fill="#f8fafc" stroke="${t.dark}" stroke-width="7">
        <rect x="290" y="222" width="62" height="28" rx="14"/><rect x="290" y="298" width="62" height="28" rx="14"/>
        <rect x="290" y="374" width="62" height="28" rx="14"/><rect x="290" y="450" width="62" height="28" rx="14"/>
        <rect x="290" y="526" width="62" height="28" rx="14"/>
      </g>
    </g>
    <path d="M700 612l70 70" stroke="#0f172a" stroke-width="44" stroke-linecap="round"/>
    <path d="M700 612l70 70" stroke="#f59e0b" stroke-width="30" stroke-linecap="round"/>
    <circle cx="640" cy="552" r="92" fill="url(#lens)" stroke="#ffffff" stroke-width="22"/>
    <path d="M590 512a62 62 0 0 1 52-30" fill="none" stroke="#ffffff" stroke-width="12" stroke-linecap="round" opacity=".9"/>` },

  dashboard: { label: 'กราฟ Dashboard', svg: (t) => `
    <g transform="rotate(-6 512 430)">
      <rect x="232" y="214" width="560" height="430" rx="54" fill="url(#paper)"/>
      <path d="M286 214h452a54 54 0 0 1 54 54v24H232v-24a54 54 0 0 1 54-54z" fill="url(#ac)"/>
      <circle cx="290" cy="253" r="13" fill="#fb7185"/><circle cx="330" cy="253" r="13" fill="#fbbf24"/><circle cx="370" cy="253" r="13" fill="#34d399"/>
      <path d="M300 584h430" stroke="#94a3b8" stroke-width="8" stroke-linecap="round"/>
      <rect x="322" y="452" width="78" height="132" rx="16" fill="url(#b1)"/>
      <rect x="432" y="380" width="78" height="204" rx="16" fill="url(#b2)"/>
      <rect x="542" y="420" width="78" height="164" rx="16" fill="url(#b3)"/>
      <rect x="652" y="330" width="78" height="254" rx="16" fill="url(#b1)"/>
      <path d="M361 420L471 344L581 384L691 300" fill="none" stroke="#f59e0b" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
      <g fill="#ffffff" stroke="#f59e0b" stroke-width="10">
        <circle cx="361" cy="420" r="16"/><circle cx="471" cy="344" r="16"/><circle cx="581" cy="384" r="16"/><circle cx="691" cy="300" r="16"/>
      </g>
    </g>
    <circle cx="772" cy="640" r="92" fill="#16a34a" stroke="#ffffff" stroke-width="16"/>
    <path d="M726 642l32 32 62-70" fill="none" stroke="#ffffff" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>` },

  scale: { label: 'ตาชั่ง (เปรียบเทียบ)', svg: (t) => `
    <rect x="384" y="660" width="256" height="36" rx="18" fill="${t.dark}"/>
    <path d="M430 664h164l-26-58H456z" fill="url(#ac)"/>
    <rect x="496" y="246" width="32" height="372" rx="16" fill="url(#ac)"/>
    <rect x="228" y="250" width="568" height="30" rx="15" fill="#ffffff"/>
    <circle cx="512" cy="236" r="38" fill="url(#ac)" stroke="#ffffff" stroke-width="10"/>
    <g stroke="#ffffff" stroke-width="7" stroke-linecap="round" opacity=".9">
      <path d="M262 278L184 486M262 278L340 486"/>
      <path d="M762 278L684 430M762 278L840 430"/>
    </g>
    <rect x="206" y="396" width="32" height="90" rx="9" fill="url(#ac)"/>
    <rect x="246" y="356" width="32" height="130" rx="9" fill="url(#ac)"/>
    <rect x="286" y="416" width="32" height="70" rx="9" fill="url(#ac)"/>
    <rect x="706" y="384" width="32" height="46" rx="9" fill="#cbd5e1"/>
    <rect x="746" y="400" width="32" height="30" rx="9" fill="#cbd5e1"/>
    <rect x="786" y="374" width="32" height="56" rx="9" fill="#cbd5e1"/>
    <path d="M168 486h188a94 58 0 0 1-188 0z" fill="url(#paper)" stroke="#ffffff" stroke-width="6"/>
    <path d="M668 430h188a94 58 0 0 1-188 0z" fill="url(#paper)" stroke="#ffffff" stroke-width="6"/>
    <text x="262" y="532" text-anchor="middle" font-family="Inter Display, Inter, 'Segoe UI', Arial, sans-serif" font-weight="800" font-size="48" fill="${t.dark}">A</text>
    <text x="762" y="476" text-anchor="middle" font-family="Inter Display, Inter, 'Segoe UI', Arial, sans-serif" font-weight="800" font-size="48" fill="#64748b">B</text>` },

  calendar: { label: 'ปฏิทิน (สรุปรายการ)', svg: (t) => {
    const cells = [];
    const heat = [0, 1, 2, 0, 3, 1, 0, 2, 1, 0, 3, 2, 1, 0, 2, 1, 0, 3, 1, 2];
    const fills = ['#e2e8f0', t.ac[0], t.ac[1], t.ac[2]];
    heat.forEach((h, i) => {
      const c = i % 5; const r = Math.floor(i / 5);
      cells.push(`<rect x="${300 + c * 88}" y="${352 + r * 66}" width="70" height="50" rx="12" fill="${fills[h]}"/>`);
    });
    return `
    <g transform="rotate(-6 512 440)">
      <rect x="256" y="214" width="512" height="470" rx="52" fill="url(#paper)"/>
      <path d="M308 214h408a52 52 0 0 1 52 52v58H256v-58a52 52 0 0 1 52-52z" fill="url(#ac)"/>
      <g fill="${t.dark}" stroke="#ffffff" stroke-width="10">
        <rect x="350" y="176" width="34" height="86" rx="17"/><rect x="640" y="176" width="34" height="86" rx="17"/>
      </g>
      ${cells.join('')}
      <rect x="388" y="418" width="70" height="50" rx="12" fill="none" stroke="#0f172a" stroke-width="8"/>
    </g>
    <circle cx="768" cy="650" r="88" fill="#ffffff"/>
    <circle cx="768" cy="650" r="72" fill="url(#ac)"/>
    <path d="M768 606v48l32 22" fill="none" stroke="#ffffff" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>`;
  } },

  store: { label: 'ร้านค้า', svg: (t) => `
    <rect x="286" y="360" width="452" height="330" rx="24" fill="url(#paper)"/>
    <rect x="300" y="250" width="424" height="70" rx="20" fill="${t.dark}"/>
    <text x="512" y="302" text-anchor="middle" font-family="Inter Display, Inter, 'Segoe UI', Arial, sans-serif" font-weight="800" font-size="46" letter-spacing="6" fill="#ffffff">SHOP</text>
    <g>
      ${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${262 + i * 83.3} 330h83.3v58a41.6 41.6 0 0 1-83.3 0z" fill="${i % 2 ? '#ffffff' : 'url(#ac)'}"/>`).join('')}
    </g>
    <rect x="336" y="470" width="150" height="220" rx="16" fill="url(#ac)"/>
    <circle cx="462" cy="584" r="10" fill="#ffffff"/>
    <rect x="530" y="470" width="160" height="120" rx="16" fill="url(#lens)" stroke="${t.dark}" stroke-width="8"/>
    <path d="M552 560l40-40M590 568l60-60" stroke="#ffffff" stroke-width="10" stroke-linecap="round" opacity=".8"/>
    <rect x="250" y="682" width="524" height="24" rx="12" fill="${t.dark}"/>` },

  clipboard: { label: 'คลิปบอร์ด/รายงาน', svg: (t) => `
    <g transform="rotate(-5 512 440)">
      <rect x="300" y="200" width="424" height="500" rx="48" fill="url(#ac)"/>
      <rect x="336" y="248" width="352" height="420" rx="26" fill="url(#paper)"/>
      <rect x="420" y="176" width="184" height="80" rx="26" fill="${t.dark}" stroke="#ffffff" stroke-width="10"/>
      <rect x="380" y="320" width="264" height="22" rx="11" fill="${t.ac[1]}"/>
      <rect x="380" y="380" width="220" height="18" rx="9" fill="#cbd5e1"/>
      <rect x="380" y="428" width="250" height="18" rx="9" fill="#cbd5e1"/>
      <rect x="380" y="476" width="190" height="18" rx="9" fill="#cbd5e1"/>
      <rect x="380" y="524" width="230" height="18" rx="9" fill="#e2e8f0"/>
    </g>
    <circle cx="742" cy="640" r="90" fill="#16a34a" stroke="#ffffff" stroke-width="16"/>
    <path d="M698 642l30 30 60-66" fill="none" stroke="#ffffff" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>` },

  shield: { label: 'โล่ป้องกัน (ศัตรูพืช)', svg: (t) => `
    <path d="M512 180l250 90v170c0 150-108 246-250 300-142-54-250-150-250-300V270z" fill="url(#ac)" stroke="#ffffff" stroke-width="14"/>
    <path d="M512 236l196 70v134c0 118-84 196-196 240z" fill="#ffffff" opacity=".18"/>
    <path d="M420 446l64 64 128-140" fill="none" stroke="#ffffff" stroke-width="44" stroke-linecap="round" stroke-linejoin="round"/>` },

  gear: { label: 'ฟันเฟือง (ตั้งค่า)', svg: (t) => {
    const teeth = Array.from({ length: 8 }, (_, i) => `<rect x="474" y="166" width="76" height="110" rx="18" fill="url(#ac)" transform="rotate(${i * 45} 512 440)"/>`).join('');
    return `${teeth}<circle cx="512" cy="440" r="200" fill="url(#ac)" stroke="#ffffff" stroke-width="12"/>
      <circle cx="512" cy="440" r="84" fill="url(#paper)" stroke="${t.dark}" stroke-width="16"/>`;
  } },

  users: { label: 'กลุ่มคน (พนักงาน)', svg: (t) => `
    <circle cx="352" cy="360" r="74" fill="#ffffff" opacity=".85"/>
    <path d="M226 650c0-90 56-150 126-150s126 60 126 150z" fill="#ffffff" opacity=".85"/>
    <circle cx="672" cy="360" r="74" fill="#ffffff" opacity=".85"/>
    <path d="M546 650c0-90 56-150 126-150s126 60 126 150z" fill="#ffffff" opacity=".85"/>
    <circle cx="512" cy="320" r="100" fill="url(#ac)" stroke="#ffffff" stroke-width="12"/>
    <path d="M336 700c0-130 78-210 176-210s176 80 176 210z" fill="url(#ac)" stroke="#ffffff" stroke-width="12"/>` },

  pin: { label: 'หมุดแผนที่ (สาขา/โซน)', svg: (t) => `
    <ellipse cx="512" cy="690" rx="150" ry="34" fill="#000000" opacity=".25"/>
    <path d="M512 690c-120-150-200-250-200-350a200 200 0 0 1 400 0c0 100-80 200-200 350z" fill="url(#ac)" stroke="#ffffff" stroke-width="14"/>
    <circle cx="512" cy="340" r="82" fill="url(#paper)"/>
    <circle cx="512" cy="340" r="36" fill="${t.dark}"/>` },
};

/** สร้าง SVG ไอคอน 1024×1024 */
export function buildIconSVG({ symbol = 'notebook', theme = 'teal', label = 'SBK' } = {}) {
  const t = THEMES[theme] || THEMES.teal;
  const sym = (SYMBOLS[symbol] || SYMBOLS.notebook).svg(t);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const text = String(label || '').trim().slice(0, 8);
  const size = text.length <= 3 ? 132 : text.length <= 5 ? 112 : 92;
  const spacing = text.length <= 3 ? 22 : 10;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <defs>
    <radialGradient id="bg" cx="50%" cy="40%" r="75%">
      <stop offset="0" stop-color="${t.bg[0]}"/><stop offset=".55" stop-color="${t.bg[1]}"/><stop offset="1" stop-color="${t.bg[2]}"/>
    </radialGradient>
    <linearGradient id="ac" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${t.ac[0]}"/><stop offset=".5" stop-color="${t.ac[1]}"/><stop offset="1" stop-color="${t.ac[2]}"/>
    </linearGradient>
    <linearGradient id="paper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e2e8f0"/></linearGradient>
    <linearGradient id="lens" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e0f2fe" stop-opacity=".95"/><stop offset="1" stop-color="#7dd3fc" stop-opacity=".55"/></linearGradient>
    <linearGradient id="b1" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#0f766e"/><stop offset="1" stop-color="#2dd4bf"/></linearGradient>
    <linearGradient id="b2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#1d4ed8"/><stop offset="1" stop-color="#60a5fa"/></linearGradient>
    <linearGradient id="b3" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#6d28d9"/><stop offset="1" stop-color="#a78bfa"/></linearGradient>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${t.glow}" stop-opacity=".35"/><stop offset="1" stop-color="${t.glow}" stop-opacity="0"/></radialGradient>
    <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="22" stdDeviation="24" flood-color="#000" flood-opacity=".45"/></filter>
  </defs>
  <rect width="1024" height="1024" fill="url(#bg)"/>
  <g fill="none" stroke="${t.glow}" stroke-opacity=".10" stroke-width="3">
    <circle cx="512" cy="430" r="250"/><circle cx="512" cy="430" r="340"/><circle cx="512" cy="430" r="430"/>
  </g>
  <circle cx="512" cy="430" r="300" fill="url(#glow)"/>
  <g filter="url(#shadow)">${sym}</g>
  ${text ? `<text x="512" y="900" text-anchor="middle" font-family="Inter Display, Inter, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif" font-weight="800" font-size="${size}" letter-spacing="${spacing}" fill="#ffffff">${esc(text)}</text>` : ''}
</svg>`;
}

/** แปลง SVG → PNG (data URL) ด้วย Canvas ในเบราว์เซอร์ */
export async function svgToPng(svg, size) {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('วาดไอคอนไม่สำเร็จ')); img.src = url; });
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, size, size);
    return c.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** รายการไฟล์ที่ต้องมีต่อ 1 หน้า */
export const ICON_SIZES = [
  { size: 180, file: (k) => `icons/${k}-180.png`, use: 'apple-touch-icon (iPhone/iPad)' },
  { size: 192, file: (k) => `icons/${k}-192.png`, use: 'Android' },
  { size: 512, file: (k) => `icons/${k}-512.png`, use: 'Android / ติดตั้งแอป' },
  { size: 32, file: (k) => `icons/${k}-32.png`, use: 'favicon แท็บเบราว์เซอร์' },
];

export function buildManifest({ key, name, shortName, page, theme }) {
  const t = THEMES[theme] || THEMES.teal;
  return JSON.stringify({
    name,
    short_name: shortName,
    lang: 'th',
    start_url: page,
    scope: './',
    display: 'standalone',
    background_color: t.bg[2],
    theme_color: '#0f766e',
    icons: [
      { src: `icons/${key}-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
      { src: `icons/${key}-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
    ],
  }, null, 2);
}

/** โค้ดที่ต้องวางใน <head> ของหน้า (แทน <meta name="theme-color"> เดิม) */
export function buildHeadSnippet({ key, shortName }) {
  return `  <meta name="theme-color" content="#0f766e">
  <!-- ไอคอนแอป / ปักหน้าโฮม -->
  <link rel="icon" type="image/png" sizes="32x32" href="icons/${key}-32.png">
  <link rel="apple-touch-icon" sizes="180x180" href="icons/${key}-180.png">
  <link rel="manifest" href="manifest-${key}.webmanifest">
  <meta name="apple-mobile-web-app-title" content="${shortName}">
  <meta name="application-name" content="${shortName}">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">`;
}
