'use strict';
// Fastboot Studio Mobile: the pages. The phone is reached only through window.fbsNative
// (the app's bridge); every check is decided there, the page only shows it and passes on
// what the person pressed or typed.

// ---------------------------------------------------------------- bridge

const calls = new Map();
let seq = 0;
function call(method, args) {
  return new Promise((resolve, reject) => {
    const id = 'c' + (++seq);
    calls.set(id, { resolve, reject });
    try { window.fbsNative.call(id, method, JSON.stringify(args || {})); }
    catch (e) { calls.delete(id); reject(e); }
  });
}
window.fbsReply = (id, r) => {
  const c = calls.get(id);
  if (!c) return;
  calls.delete(id);
  if (r && r.ok) c.resolve(r.data); else c.reject(new Error(r ? r.error : 'internal'));
};
const listeners = {};
window.fbsEvent = (name, data) => (listeners[name] || []).forEach(f => { try { f(data); } catch (e) { console.error(e); } });
const on = (name, f) => (listeners[name] = listeners[name] || []).push(f);

// ---------------------------------------------------------------- icons

const ic = {
  device: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>',
  flash: '<path d="M13 2.5 5 13.5h6l-1 8 8-11h-6z"/>',
  backup: '<path d="M12 3v12M7 10l5 5 5-5M4 19.5h16"/>',
  otg: '<path d="M8 3v5M16 3v5M6 8h12v4a6 6 0 0 1-12 0zM12 18v3"/>',
  more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
  zip: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M11 6h1M11 9h1M11 12h1M10.5 15h2v3h-2z"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  warn: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  log: '<path d="M4 6h16M4 10h16M4 14h10M4 18h7"/>',
  about: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  tg: '<path d="m21 4-18 7 6 2 2 6 3-4 5 4z"/><path d="m9 13 7-5"/>',
  gh: '<path d="M9 19c-4 1.5-4-2-6-2.5M15 21v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>',
  pc: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  restore: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  power: '<path d="M12 3v9"/><path d="M6.3 7.5a8 8 0 1 0 11.4 0"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  check: '<path d="M5 12.5 10 17 19 7"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  sun: '<path d="M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"/>',
  sound: '<path d="M4 9h3l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
};
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ic[k]}</svg>`;

// ---------------------------------------------------------------- state

const ALLOWED = ['boot', 'init_boot', 'vendor_boot', 'dtbo', 'vbmeta', 'vbmeta_system', 'recovery'];
// The partition a file's name names, as a whole word (FlashTargets.NamedIn): "init_boot.img" is
// init_boot, "bootloader.img" is none. Longest first; vendor_kernel_boot so it is not read as boot.
const namedIn = name => ALLOWED.concat('vendor_kernel_boot').sort((a, b) => b.length - a.length)
  .find(b => new RegExp(`(?<![a-z])${b}(?![a-z])`).test((name || '').toLowerCase())) || null;
// The partition chosen for a picked file: the one its name names when the phone has it; a patched
// boot image without a name goes to init_boot or boot; otherwise none, for the person to choose.
function guessBase(name, targets, namedOnly) {
  const have = targets || [], named = namedIn(name);
  if (named) return have.includes(named) ? named : null;
  if (!namedOnly && /magisk|kernelsu|apatch|patched/i.test(name || '')) return have.includes('init_boot') ? 'init_boot' : 'boot';
  return null;
}
const st = {
  ready: false, s: { theme: 'auto', lang: 'ar', dev: false, backupFirst: true, readBack: true, minBattery: 50 },
  systemDark: true, version: '1.5.0', backupRoot: '/sdcard/FastbootStudio/Backups',
  tab: 'device', page: null,
  phone: null, phoneErr: null, refreshing: false,
  backups: null, bk: {}, bkOpen: null,
  // Backups whose last check was also against the app's own record, and what a new backup takes against what is free.
  bkRec: {}, space: null, exporting: null,
  // The Companion module, looked for only with root: {installed, version, enabled, usable}.
  comp: null,
  // The update check: {checking, result {installed, latest, newer, page, none}, err, hidden}.
  upd: {},
  // This phone's flash page: src is {type:'backup', name, file} or {type:'file', token, name, size}.
  f: { src: null, base: null, other: false, expected: '', check: null, checking: false, err: null },
  // An AnyKernel3 zip picked on the flash page.
  k: null,
  o: { devices: [], phone: null, id: null, connecting: false, err: null, src: null, folder: null, base: null, other: false, expected: '', check: null, checking: false },
  run: null,
  sheet: null,
  logs: [],
  toast: null,
};

// ---------------------------------------------------------------- small parts

const head = (title, sub, chip, back) => `<header>${back ? `<button class="back" data-act="back" aria-label="${M.back()}">${A ? '›' : '‹'}</button>` : '<img class="appic" src="icon.webp" alt="">'}
<div class="t"><h1>${title}</h1><p>${sub || ''}</p></div>${chip || ''}</header>`;
const rows = r => `<div class="rows">${r.filter(Boolean).map(([k, v, ar]) => `<div class="k">${k}</div><div class="v${ar ? ' ar' : ''}">${v}</div>`).join('')}</div>`;
const fileCard = (icon, name, meta, side, act) => `<button class="file"${act ? ` data-act="${act}"` : ''}><div class="ico">${svg(icon)}</div><div style="flex:1;min-width:0"><div class="n">${esc(name)}</div><div class="m">${meta}</div></div>${side || ''}</button>`;
const vrow = (kind, mark, text, small, extra) => `<div class="vrow"><span class="i ${kind}">${mark}</span><div>${text}${small ? `<small>${small}</small>` : ''}${extra || ''}</div></div>`;
const chip = (kind, text) => `<span class="chip ${kind || ''}">${text}</span>`;
const LEVEL = { ok: ['ok', '✓'], notice: ['info', '!'], warn: ['warn', '!'], block: ['bad', '✗'] };
const navItems = () => [['device', t('الجهاز', 'Device')], ['flash', t('التفليش', 'Flash')], ['backup', t('النسخ', 'Backups')], ['otg', 'OTG'], ['more', t('المزيد', 'More')]];
// Liquid Tabs: one mint pill under the tab that is open; fx.js moves it, leading edge first.
const nav = () => {
  const items = navItems(), i = Math.max(0, items.findIndex(([k]) => k === st.tab));
  return `<nav class="ltabs" role="tablist" aria-label="${t('التبويبات', 'Tabs')}" data-n="${items.length}" data-i="${i}" style="--n:${items.length};--i:${i}"><span class="ind" aria-hidden="true"></span>${items.map(([k, l], j) => `<button role="tab" aria-selected="${j === i}" class="${j === i ? 'on' : ''}" data-act="tab" data-v="${k}">${svg(k)}<span>${l}</span></button>`).join('')}</nav>`;
};
const sheet = (color, body) => `<div class="scrim" data-act="sheetClose" aria-hidden="true"></div><div class="sheet" role="dialog" aria-modal="true" tabindex="-1" data-k="${st.sheet ? esc(st.sheet.type + (st.sheet.name || '')) : ''}" style="border-top-color:var(--${color})"><div class="grab"></div>${body}</div>`;

// ---------------------------------------------------------------- the new parts

// Ghosty, in the theme's colours: load, ok, err, empty.
const ghost = (k, size) => `<div class="ghosty" style="--g:${size || 132}px"><img class="g-dark" src="ghosty/${k}-dark.webp" alt=""><img class="g-light" src="ghosty/${k}-light.webp" alt=""></div>`;
// Range Dial: a 270 degree meter with a knob at its end.
const DIAL_LEN = +(2 * Math.PI * 52 * 0.75).toFixed(1);
const dial = (key, v, label, unit) => {
  const x = Math.max(0, Math.min(100, Math.round(v)));
  return `<div class="dial" role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${x}" data-key="${key}" data-v="${x}" data-len="${DIAL_LEN}">
    <svg viewBox="0 0 128 128" aria-hidden="true"><circle class="trk" cx="64" cy="64" r="52" stroke-dasharray="${DIAL_LEN} 999"/><circle class="arc" cx="64" cy="64" r="52" stroke-dasharray="${DIAL_LEN} 999" style="stroke-dashoffset:${(DIAL_LEN * (1 - x / 100)).toFixed(1)}"/><g class="knob" style="transform:rotate(${(270 * x / 100).toFixed(1)}deg)"><circle cx="116" cy="64" r="9"/></g></svg>
    <span class="dv"><strong class="ltr"><span class="n">${x}</span><small>${unit}</small></strong><span>${label}</span></span></div>`;
};
// Slide to Confirm: go is the action it runs, attrs go on the track (data-v, data-notice).
const slide = (label, done, go, attrs, off) => `<div class="slide${off ? ' off' : ''}" data-go="${go}" ${attrs || ''}><div class="sfill" aria-hidden="true"></div><span class="slbl" aria-hidden="true">${label}</span><span class="sdone" aria-hidden="true">${svg('check')}${done}</span>
  <button type="button" class="knob" id="typedGo" role="slider" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"${off ? ' disabled' : ''}><span class="fl">${svg('arrow')}</span></button></div>`;
// Switch: a recessed track and a raised knob; theme draws the sun and the moon.
const sw = (on, act, key, extra, theme, warn) => `<button type="button" class="sw${on ? ' on' : ''}${warn ? ' warn' : ''}" role="switch" aria-checked="${!!on}" data-act="${act}" data-k="${key}" ${extra || ''}><span class="knob">${theme ? svg(on ? 'moon' : 'sun') : ''}</span></button>`;
// Segmented control: a raised thumb slides under the choice.
const segc = (key, value, opts, label) => {
  const i = Math.max(0, opts.findIndex(o => String(o[0]) === String(value)));
  return `<div class="segc" role="radiogroup" aria-label="${label || ''}" style="--n:${opts.length};--i:${i}"><span class="thumb" aria-hidden="true"></span>${opts.map(([v, l], j) => `<button type="button" role="radio" aria-checked="${j === i}" class="${j === i ? 'on' : ''}" data-act="set" data-k="${key}" data-v="${v}" data-j="${j}">${l}</button>`).join('')}</div>`;
};
// Liquid Dial: the flash time on an arc ruler, against the estimate.
const LD = (() => {
  const cx = 160, cy = 330, r = 280, a0 = -118, a1 = -62, P = (a, rr) => [cx + (rr || r) * Math.cos(a * Math.PI / 180), cy + (rr || r) * Math.sin(a * Math.PI / 180)];
  const [x0, y0] = P(a0), [x1, y1] = P(a1), len = +(r * (a1 - a0) * Math.PI / 180).toFixed(1);
  let ticks = '';
  for (let i = 0; i <= 28; i++) { const a = a0 + (a1 - a0) * i / 28, big = i % 7 === 0, [p, q] = P(a, r - (big ? 10 : 6)), [u, v] = P(a, r + (big ? 10 : 6)); ticks += `<line x1="${p.toFixed(1)}" y1="${q.toFixed(1)}" x2="${u.toFixed(1)}" y2="${v.toFixed(1)}" class="${big ? 'big' : ''}"/>`; }
  return { arc: `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`, len, ticks };
})();
const mmss = n => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(Math.floor(n % 60)).padStart(2, '0');
const liquidDial = (e, total) => `<div class="ldial" role="timer" aria-label="${t('مدة العملية', 'Time so far')}"><div class="lt"><strong class="ltr" data-ld="tm">${mmss(e)}</strong><span class="ltr">/ ${mmss(total)}</span></div>
  <svg viewBox="0 0 320 96" aria-hidden="true" class="flip"><path class="trk" d="${LD.arc}"/><path class="band" data-ld="band" d="${LD.arc}" style="stroke-dasharray:${LD.len} 9999;stroke-dashoffset:${(LD.len * (1 - Math.min(1, e / total))).toFixed(1)}"/><g class="ticks">${LD.ticks}</g></svg>
  <span class="note" data-ld="lbl">${e > total ? t('تاخذ وقت أطول من التقدير، عادي', 'Taking longer than the estimate; that is fine') : t(`التقدير ${L(mmss(total))}`, `About ${mmss(total)}`)}</span></div>`;
// Capsule Fill: the progress, a mint fill with a sheen while it runs.
const capsule = (pct, busy) => `<div class="capsule${busy ? ' busy' : ''}" role="progressbar" aria-label="${t('التقدّم', 'Progress')}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><div class="ct"><div class="cf" style="--v:${pct}"><span class="sheen"></span></div></div><span class="cv ltr">${pct}%</span></div>`;
// About how long a run takes, in seconds, for the Liquid Dial.
function estimate(r) {
  const m = (r.size || r.total || 0) / 1048576;
  if (r.kind === 'image') return Math.max(15, Math.round((m / 24 + 6) * (r.backupFirst ? 2 : 1) * (r.readBack ? 1.4 : 1)));
  if (r.kind === 'kernel') return r.backupFirst ? 75 : 40;
  if (r.kind === 'otg') return Math.max(15, Math.round(m / 6 + 8));
  return 60;
}
const spinner = text => `<div class="banner plain" role="status"><span class="spin"></span><div class="body note" style="color:var(--text)">${text}</div></div>`;
const errBanner = code => `<div class="banner bad" role="alert">${svg('warn')}<div class="body"><div class="big" style="font-size:14px">${errText(code)}</div></div></div>`;
const backupDate = name => {
  const m = /(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})\d{2}$/.exec(name || '');
  if (!m) return '';
  const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  return d.toLocaleDateString(A ? 'ar-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};
const isToday = name => {
  const n = new Date(), p = x => String(x).padStart(2, '0');
  return (name || '').includes(`_${n.getFullYear()}${p(n.getMonth() + 1)}${p(n.getDate())}-`);
};
const setLabel = s => ({ boot: t('إقلاع', 'boot'), critical: t('حرجة', 'critical'), 'before-flash': t('قبل التفليش', 'before a flash'), 'before-kernel': t('قبل كيرنل', 'before a kernel') })[s] || esc(s || '');
const imagesCount = n => A ? (n === 1 ? 'صورة وحدة' : n === 2 ? 'صورتين' : n <= 10 ? `${n} صور` : `${n} صورة`) : `${n} image${n === 1 ? '' : 's'}`;
const slotName = (p, other) => {
  if (!p || !p.slot) return '';
  return other ? (p.slot === '_a' ? '_b' : '_a') : p.slot;
};

// The banner a check gets on the flash pages, and the rows of its items.
function checkRows(check, ctx, onlyIssues) {
  return check.items.filter(i => !onlyIssues || i.level !== 'ok').map(i => {
    const [kind, mark] = LEVEL[i.level] || LEVEL.block;
    const [text, small, extra] = checkText(i, ctx);
    let dev = '';
    if (i.override && i.original === 'block' && i.level === 'warn') dev = `<small class="dev">${t('عادةً ممنوع؛ وضع المطور يسمح فيه بعد ما تكتب الاسم', 'Normally refused; developer mode allows it once you type the name')}</small>`;
    else if (i.override && i.level === 'block') dev = `<small>${t('وضع المطور (من الإعدادات) يقدر يسمح فيه', 'Developer mode (Settings) can allow it')}</small>`;
    return vrow(kind, mark, i.level === 'block' ? `<b class="bad">${text}</b>` : text, small, (extra || '') + dev);
  }).join('');
}
function checkBanner(check, ctx, onlyIssues) {
  const v = check.verdict;
  const kind = { ok: 'ok', notice: 'info', warn: 'warn', block: 'bad' }[v] || 'bad';
  const icon = { ok: 'shield', notice: 'info', warn: 'warn', block: 'warn' }[v] || 'warn';
  const title = {
    ok: ctx === 'kernel' ? t('يناسب جوالك ✓', 'Fits your phone ✓') : t('الملف مطابق ✓', 'The file checks out ✓'),
    notice: t('سليم، مع تنبيه خفيف', 'Fine, with something worth knowing'),
    warn: t('انتبه: يحتاج تأكيد منك', 'Careful: this needs your confirmation'),
    block: t('ممنوع: ما ينفلش', 'Refused: this will not be flashed'),
  }[v];
  return `<div class="banner ${kind}">${svg(icon)}<div class="body"><div class="big">${title}</div>${checkRows(check, ctx, onlyIssues)}</div></div>`;
}

// A refused file: the reasons, and whether developer mode could ever allow it, on a sheet.
const whyButton = ctx => `<button class="btn danger" data-act="why" data-v="${ctx}">${svg('lock')}<span>${t('ليش ممنوع؟', 'Why is it refused?')}</span></button>`;

// ---------------------------------------------------------------- pages

const P = {};

P.device = () => {
  const p = st.phone;
  if (!p) return head(t('الجهاز', 'Device'), t('يقرا الجوال…', 'Reading the phone…')) + `<main>${st.phoneErr ? errBanner(st.phoneErr) : spinner(t('يقرا معلومات الجهاز…', 'Reading the device…'))}</main>`;
  const unlocked = p.unlocked === true ? (p.bootHidden ? t('مفتوح (مخفي بإضافة)', 'Unlocked (hidden by a module)') : t('مفتوح', 'Unlocked')) : p.unlocked === false ? t('مقفل', 'Locked') : t('غير معروف', 'Unknown');
  const avbKind = { green: 'ok', yellow: 'warn', orange: 'warn', red: 'bad' }[p.avb] || '';
  const mine = (st.backups || []).filter(b => b.mine);
  const today = mine.some(b => isToday(b.name));
  const battOk = p.battery < 0 || p.battery >= st.s.minBattery;
  const sub = t('هذا الجوال، وهو شغّال على أندرويد', 'This phone, running Android');
  const top = head(t('الجهاز', 'Device'), sub, p.root ? chip('ok', esc(p.rootManager ? p.rootManager.split(' ')[0] : t('روت', 'Root'))) : chip('bad', t('بدون روت', 'No root')));
  const device = `<div class="card"><h2>${t('الجهاز', 'Device')} ${p.vendor ? chip('', esc(p.vendor)) : ''}</h2>
    ${rows([[t('الموديل', 'Model'), esc(p.name && p.name !== p.model ? `${p.name} (${p.model})` : p.model)], [t('الاسم الرمزي', 'Codename'), esc(p.codename)], p.platform ? [t('المعالج', 'Chip'), esc([p.platform, p.abi].filter(Boolean).join(' · '))] : null,
      [t('أندرويد', 'Android'), esc(`${p.android || '?'} (SDK ${p.sdk || '?'})`)], p.patch ? [t('التصحيح الأمني', 'Security patch'), esc(p.patch)] : null,
      [t('السلوت', 'Slot'), esc([p.slot || t('بدون', 'none'), p.ab ? 'A/B' : null, p.dynamic ? 'dynamic' : null].filter(Boolean).join(' · ')), !p.slot && A],
      p.serial ? [t('الرقم', 'Serial'), esc(p.serial)] : null])}</div>`;
  if (!p.root)
    return top + `<main>${stoppedBanner()}${updateBanner()}${device}
      <div class="banner warn">${svg('lock')}<div class="body"><div class="big">${t('التفليش على هذا الجوال يحتاج روت', 'Flashing this phone needs root')}</div>
      <div class="note">${t('ما لقينا صلاحية الروت. إذا عندك روت، وافق على طلب الصلاحية من مدير الروت وحدّث. وقائمة OTG تشتغل بدون روت عشان تنقذ جوال ثاني.', 'No root access was found. If the phone is rooted, allow the app in your root manager and refresh. The OTG menu works without root to rescue another phone.')}</div></div></div>
      <div class="card"><h2>${t('وش يشتغل', 'What works')}</h2>
        <div class="check"><span class="dot ok"></span><span>${t('معلومات الجهاز', 'Device details')}</span></div>
        <div class="check"><span class="dot ok"></span><span>${t('إنقاذ جوال ثاني بالـ OTG', 'Rescue another phone over OTG')}</span></div>
        <div class="check"><span class="dot bad"></span><span>${t('التفليش والنسخ على هذا الجوال', 'Flashing and backups on this phone')}</span></div></div>
      <button class="btn" data-act="refresh">${svg('refresh')}<span>${t('تحديث', 'Refresh')}</span></button>
      <button class="btn sm" data-act="copyDevice">${svg('file')}<span>${M.copyDetails()}</span></button></main>` + nav();
  const tile = (cls, icon, big, label) => `<div class="tile2 ${cls}">${svg(icon)}<div><b>${big}</b><span>${label}</span></div></div>`;
  const tiles = `<div class="sect">${t('نظرة سريعة', 'At a glance')}</div><div class="tiles">
    ${tile('b', 'power', p.battery + '%', t('البطارية', 'Battery'))}${tile('m', 'device', esc(p.android || '?'), 'Android')}${tile('s', 'flash', esc((p.slot || '-').replace('_', '')), t('السلوت', 'Slot'))}
    ${tile('m', 'backup', mine.length, t('نسخ احتياطية', 'Backups'))}${tile('s', 'shield', esc(p.rootManager ? p.rootManager.split(' ')[0] : '?'), t('الروت', 'Root'))}${tile('b', 'lock', p.unlocked ? t('مفتوح', 'Open') : t('مقفل', 'Locked'), 'Bootloader')}</div>
    <div class="sect">${t('التفاصيل', 'Details')}</div>`;
  // Battery and storage on Range Dials. The storage dial shows only when the phone reports it; it is
  // the internal storage of this phone (the one running the app), said so under the dials.
  const hasStorage = typeof p.storageUsed === 'number';
  const dials = p.battery < 0 && !hasStorage ? '' : `<div class="card"><h2>${hasStorage ? t('البطارية والمساحة', 'Battery and storage') : t('البطارية', 'Battery')}</h2><div class="dials">
    ${p.battery >= 0 ? dial('batt', p.battery, t('البطارية', 'Battery'), '%') : ''}${hasStorage ? dial('store', p.storageUsed, t('المساحة', 'Storage'), '%') : `<div class="dialside"><span class="note">${t('أقل بطارية للتفليش', 'Lowest battery to flash')}</span><b class="ltr">${st.s.minBattery}%</b><span class="chip ${battOk ? 'ok' : 'bad'}">${battOk ? t('جاهز', 'Ready') : t('اشحن أول', 'Charge first')}</span></div>`}</div>${hasStorage && p.storageTotal > 0 ? `<div class="note" style="text-align:center;margin-top:6px">${M.phoneSpace(p.storageFree, p.storageTotal)}</div>` : ''}</div>`;
  return top + `<main class="withqa">${stoppedBanner()}${updateBanner()}${tiles}${dials}${device}
    <div class="card"><h2>${t('الكيرنل والحماية', 'Kernel and security')} ${p.avb ? chip(avbKind, 'AVB ' + esc(p.avb)) : ''}</h2>
    ${rows([[t('الكيرنل', 'Kernel'), esc(p.kernel)], p.kmi ? ['KMI', esc(p.kmi)] : null, [t('البوت لودر', 'Bootloader'), unlocked, A],
      p.selinux ? ['SELinux', esc(p.selinux)] : null, [t('الروت', 'Root'), esc(p.rootManager || t('متاح', 'Granted')), !p.rootManager && A]])}</div>
    <div class="card"><h2>${t('جاهزية التفليش', 'Ready to flash')}</h2>
      <div class="check"><span class="dot ${p.unlocked === false ? 'bad' : p.unlocked ? 'ok' : 'info'}"></span><span>${p.unlocked === false ? t('البوت لودر مقفل: الصور المعدّلة ما تقلع', 'Bootloader locked: modified images will not boot') : p.unlocked ? (p.bootHidden ? t('البوت لودر مفتوح، وإضافة عندك تخفيه عن التطبيقات (عادي مع Play Integrity)', 'Bootloader unlocked; a module hides it from apps (normal with Play Integrity)') : t('البوت لودر مفتوح: الصور المعدّلة تقلع', 'Bootloader unlocked: modified images boot')) : t('ما قدرنا نعرف حالة البوت لودر', 'The bootloader state is unknown')}</span></div>
      <div class="check"><span class="dot ok"></span><span>${t('صلاحية الروت متاحة للتطبيق', 'Root access granted to the app')}</span></div>
      <div class="check"><span class="dot ${battOk ? 'ok' : 'bad'}"></span>${p.battery < 0 ? t('ما قدرنا نقرا البطارية', 'Battery level unknown') : battOk
        ? t(`البطارية ${L(p.battery + '%')}: فوق الحد الأدنى ${L(st.s.minBattery + '%')}`, `Battery ${p.battery}%: above the ${st.s.minBattery}% minimum`)
        : t(`البطارية ${L(p.battery + '%')}: أقل من ${L(st.s.minBattery + '%')}، اشحن قبل التفليش`, `Battery ${p.battery}%: below ${st.s.minBattery}%, charge before flashing`)}</div>
      ${st.backups ? `<div class="check"><span class="dot ${today ? 'ok' : 'warn'}"></span><span>${today ? t('فيه نسخة احتياطية من اليوم', 'There is a backup from today') : t('ما فيه نسخة احتياطية من اليوم', 'No backup from today')}</span></div>` : ''}
    </div>
    ${companionCard()}
    <button class="btn" data-act="refresh" ${st.refreshing ? 'disabled' : ''}>${svg('refresh')}<span>${t('تحديث', 'Refresh')}</span></button>
    <button class="btn sm" data-act="copyDevice">${svg('file')}<span>${M.copyDetails()}</span></button>
  </main>${quickMenu()}` + nav();
};

// Quick action: a pill that grows into a menu, its rows rising one by one.
function quickMenu() {
  const items = [['pickFile', 'layers', t('افتح صورة', 'Open an image')], ['bkNew', 'backup', t('نسخة احتياطية', 'Back up now')], ['flashTab', 'flash', t('فلّش صورة', 'Flash an image')], ['refresh', 'refresh', t('تحديث', 'Refresh')]];
  return `<div class="qa${st.qa ? ' open' : ''}" style="--rows:${items.length}"><div class="qbox">
    <div class="qrows" role="menu" id="qa-menu" aria-label="${t('إجراء سريع', 'Quick action')}">${items.map(([a, i, l], j) => `<button type="button" role="menuitem" tabindex="${st.qa ? 0 : -1}" style="--j:${j}" data-act="qaGo" data-v="${a}">${svg(i)}<span>${l}</span></button>`).join('')}</div>
    <button type="button" class="qt" aria-haspopup="menu" aria-controls="qa-menu" aria-expanded="${!!st.qa}" data-act="qa"><span>${t('إجراء سريع', 'Quick action')}</span><span class="rot">${svg('plus')}</span></button></div></div>`;
}

// A newer version on GitHub: shown on the Device page until closed.
// A write job the app was stopped in the middle of: what it was doing, and its copy from before.
function stoppedBanner() {
  const r = st.interrupted;
  if (!r) return '';
  // Nothing is written before the step after the copy: a job stopped at its start or its backup left the partitions as they were.
  const wrote = !/^(start|backup)\b/.test(r.at || '');
  // What it was writing is ticked in the plan of its copy; a kernel's partitions are named without the slot, so all of it.
  const all = r.kind === 'kernel' ? '*' : (r.partitions || []).join(',') || '*';
  return `<div class="banner ${wrote ? 'bad' : 'warn'}" role="alert">${svg('warn')}<div class="body"><div class="big">${M.jobStopped()}</div><div class="note">${M.jobAt(r, wrote)}</div>${r.backup ? `<div class="note">${M.jobCopy(r.backup)}</div>` : ''}</div></div>
    ${wrote && r.backup && st.phone && st.phone.root ? `<button class="btn primary" data-act="restoreFrom" data-v="${esc(r.backup)}" data-all="${esc(all)}">${svg('restore')}<span>${t('رجّع النسخة القديمة', 'Put the previous copy back')}</span></button>` : ''}
    <button class="btn sm" data-act="jobDismiss"><span>${M.jobDismiss()}</span></button>`;
}

function updateBanner() {
  const r = st.upd.result;
  if (!r || !r.newer || st.upd.hidden) return '';
  return `<div class="banner info">${svg('info')}<div class="body"><div class="big">${t(`فيه إصدار جديد ${LE('v' + r.latest)}`, `Version ${esc('v' + r.latest)} is out`)}</div>
    <div class="note">${t(`عندك ${LE('v' + r.installed)}. نزّله من صفحة الإصدار وركّبه فوق اللي عندك.`, `You have ${esc('v' + r.installed)}. Download it from the release page and install it over this one.`)}</div>
    <div class="row2" style="margin-top:10px"><button class="btn sm noticeb" data-act="link" data-v="${esc(r.page)}"><span>${t('صفحة التحميل', 'Download page')}</span></button><button class="btn sm" data-act="updHide"><span>${t('بعدين', 'Later')}</span></button></div></div></div>`;
}

// Shown only when the module is installed (and so only with root).
function companionCard() {
  const c = st.comp;
  if (!c || !c.installed) return '';
  if (!c.usable)
    return `<div class="card"><h2>Fastboot Studio Companion ${chip('warn', t('موقفة', 'Disabled'))}</h2>
      <div class="note">${t('الإضافة مركّبة بس موقفة. فعّلها من برنامج الروت وأعد التشغيل، وبعدها تقدر تستخدمها من هنا.', 'The module is installed but disabled. Turn it on in your root manager and restart to use it from here.')}</div></div>`;
  return `<div class="card"><h2>Fastboot Studio Companion ${chip('ok', '✓ ' + esc(c.version || ''))}</h2>
    <div class="note">${t('الإضافة متصلة بالتطبيق: نسخها تطلع في صفحة النسخ، وتتحقق منها وتفلّشها من التطبيق. وتقدر تاخذ منها نسخة حرجة (البوت لودر والمودم و persist) ما ياخذها التطبيق لحاله.', 'The module works with the app: its backups show on the Backups page, where you check and flash them. It also takes a critical backup (bootloader chain, modem, persist) the app does not take by itself.')}</div>
    <div class="row2" style="margin-top:10px"><button class="btn sm" data-act="compBackup" data-v="critical"><span>${t('نسخة حرجة', 'Critical backup')}</span></button><button class="btn sm" data-act="compBundle"><span>${t('تقرير للدعم', 'Support report')}</span></button></div></div>`;
}

const noRoot = () => `<div class="banner warn">${svg('lock')}<div class="body"><div class="big">${t('يحتاج روت', 'Needs root')}</div><div class="note">${t('التفليش والنسخ على هذا الجوال يحتاج صلاحية الروت. للجوال الثاني استخدم قائمة OTG.', 'Flashing and backups on this phone need root. For another phone use the OTG menu.')}</div></div></div>`;

P.flash = () => {
  if (st.run && st.run.where === 'flash') return P.running();
  if (st.k) return P.kernel();
  const p = st.phone, f = st.f;
  const slot = slotName(p, f.other);
  const sub = t('اكتب صورة على قسم في هذا الجوال', 'Write an image to a partition on this phone');
  const top = head(t('التفليش', 'Flash'), sub, p && p.slot ? chip('ok', LE(p.slot)) : '');
  if (!p || !p.root) return top + `<main>${p ? noRoot() : spinner(t('يقرا الجوال…', 'Reading the phone…'))}</main>` + nav();
  let src = '';
  if (f.src) {
    const meta = f.src.type === 'backup'
      ? t(`من نسخة ${esc(backupDate(f.src.name))}`, `From the ${esc(backupDate(f.src.name))} backup`)
      : t(`ملف · ${LE(mib(f.src.size))}`, `A file · ${esc(mib(f.src.size))}`);
    src = fileCard('file', f.src.file || f.src.name, meta, chip('', t('تغيير', 'Change')), 'pickSource');
  }
  const targets = p.targets || [];
  const flashable = f.check && f.check.check.canFlash;
  return top + `<main>
    <div><div class="label">${t('1. الملف', '1. The file')}</div>${src}
      <div class="files" style="margin-top:${src ? 8 : 0}px"><button class="opt" data-act="pickBackup" style="width:100%;text-align:start"><span class="oi">${svg('backup')}</span><div><b>${t('من النسخ الاحتياطية', 'From backups')}</b><small>${t('صورة من نسخة أخذها التطبيق لهذا الجوال', 'An image from a backup the app made of this phone')}</small></div><span class="chev" style="margin-inline-start:auto;color:var(--faint)">${A ? '‹' : '›'}</span></button>
        <button class="opt" data-act="pickFile" style="width:100%;text-align:start"><span class="oi">${svg('file')}</span><div><b>${t('ملف IMG أو ZIP', 'An IMG or ZIP file')}</b><small>${t('من ملفات الجوال، ويتحقق منه قبل أي كتابة', 'From the phone’s files, checked before any write')}</small></div><span class="chev" style="margin-inline-start:auto;color:var(--faint)">${A ? '‹' : '›'}</span></button></div></div>
    <div><div class="label">${t('2. القسم', '2. Partition')}</div>
      <div class="parts">${ALLOWED.map(b => `<button class="${f.base === b ? 'on' : ''}" data-act="base" data-v="${b}" aria-pressed="${f.base === b}" ${targets.includes(b) ? '' : 'disabled'}>${b}</button>`).join('')}</div></div>
    ${p.ab ? `<div><div class="label">${t('3. السلوت', '3. Slot')}</div>
      <div class="seg"><button class="${f.other ? '' : 'on'}" data-act="slot" data-v="0"><b>${t('الحالي', 'Current')} ${LE(p.slot)}</b>${t('يبان بعد إعادة التشغيل', 'Takes effect on restart')}</button><button class="${f.other ? 'on' : ''}" data-act="slot" data-v="1"><b>${t('الثاني', 'Other')} ${LE(slotName(p, true))}</b>${t('للمتقدمين', 'Advanced')}</button></div></div>` : ''}
    ${f.src && f.src.type === 'file' ? `<div><div class="label">${t('بصمة المطور SHA-256 (اختياري)', 'Developer’s SHA-256 (optional)')}</div><input class="input" data-in="fexp" value="${esc(f.expected)}" placeholder="${t('الصق البصمة اللي نشرها المطور', 'Paste the hash the developer published')}" spellcheck="false" autocomplete="off"></div>` : ''}
    ${f.checking ? spinner(t('يتحقق من الملف…', 'Checking the file…')) : f.err ? errBanner(f.err) : f.check ? checkBanner(f.check.check, 'image') : !f.src ? `<div class="note">${t('اختر الملف والقسم، والتطبيق يتحقق منه قبل أي كتابة.', 'Pick the file and the partition; the app checks it before anything is written.')}</div>` : ''}
    ${f.check && !flashable ? whyButton('image') : ''}<button class="btn primary" data-act="flash" ${flashable ? '' : 'disabled'}><span>${f.base ? t(`فلّش ${LE(f.base)}${slot ? ' على ' + LE(slot) : ''}`, `Flash ${esc(f.base)}${slot ? ' to ' + esc(slot) : ''}`) : t('فلّش', 'Flash')}</span></button>
  </main>` + nav();
};

P.kernel = () => {
  const k = st.k, c = k.check;
  const chipTop = st.s.dev ? chip('warn', t('وضع المطور', 'Developer mode')) : chip('ok', 'AK3');
  const top = head(t('تفليش كيرنل', 'Flash a kernel'), t(`ملف ${L('AnyKernel3 zip')}`, 'An AnyKernel3 zip'), chipTop);
  const info = c ? `<div class="card"><h2>${t('محتوى الملف', 'Inside the zip')} ${c.check.items.some(i => i.code === 'NotAnyKernel' || i.code === 'UnsafeZipEntry') ? chip('bad', '✗') : chip('ok', 'AnyKernel3')}</h2>
    ${rows([c.kernel ? [t('الكيرنل', 'Kernel'), esc(c.kernel)] : null, c.kernelVersion ? [t('الإصدار', 'Version'), esc(c.kernelVersion + (c.kernelKmi ? ' · ' + c.kernelKmi : ''))] : null, c.devices && c.devices.length ? [t('الأجهزة', 'Devices'), esc(c.devices.join(', '))] : null,
      [t('القسم', 'Partition'), esc(c.block && c.block !== 'auto' ? c.block : 'boot (auto)')], c.versions ? [t('أندرويد', 'Android'), esc(c.versions)] : null,
      [t('فحص الجهاز', 'Device check'), c.deviceCheck ? t('مفعّل', 'On') : t('مقفل', 'Off'), A], ['SHA-256', esc(short(c.sha256))]])}</div>` : '';
  return top + `<main>
    ${fileCard('zip', k.file.name, t(`${LE(mib(k.file.size))} · ملف ZIP`, `${esc(mib(k.file.size))} · a zip`), chip('', t('تغيير', 'Change')), 'pickFile')}
    ${info}
    <div><div class="label">${t('بصمة المطور SHA-256 (اختياري)', 'Developer’s SHA-256 (optional)')}</div><input class="input" data-in="kexp" value="${esc(k.expected)}" placeholder="${t('الصق البصمة اللي نشرها المطور', 'Paste the hash the developer published')}" spellcheck="false" autocomplete="off"></div>
    <button class="btn sm" data-act="kernelClose"><span>${t('رجوع لتفليش الصور', 'Back to flashing images')}</span></button>
    <div class="note">${t('التطبيق ياخذ نسخة من boot و init_boot و vendor_boot و vendor_kernel_boot و dtbo (اللي في جوالك منها) قبل التثبيت (إذا مفعّلة في الإعدادات).', 'The app backs up boot, init_boot, vendor_boot, vendor_kernel_boot and dtbo (those your phone has) before installing (when enabled in Settings).')}</div>
    <div class="banner info">${svg('info')}<div class="body note">${M.scanNote()}</div></div>
    ${k.checking ? spinner(t('يفحص الملف…', 'Checking the zip…')) : k.err ? errBanner(k.err) : c ? checkBanner(c.check, 'kernel', true) : ''}
    ${c && !c.check.canFlash ? whyButton('kernel') : ''}<button class="btn primary" data-act="flashKernel" ${c && c.check.canFlash ? '' : 'disabled'}><span>${t('فلّش الكيرنل', 'Flash the kernel')}</span></button>
  </main>` + nav();
};

// Progress and result of a flash, a kernel, an OTG flash or a backup.
P.running = () => {
  const r = st.run;
  const has = prefix => r.lines.some(l => l.startsWith(prefix));
  let steps = [];
  if (r.kind === 'image') {
    steps.push([t('تحقق من الملف', 'Check the file'), 'SHA-256', has('check ok')]);
    if (r.backupFirst) steps.push([t(`نسخة احتياطية من ${LE(r.partition)} الحالي`, `Back up the current ${esc(r.partition)}`), r.backup ? LE('Backups/…' + r.backup.slice(-16)) : '', has('backup ok')]);
    steps.push([t('الكتابة على القسم', 'Write the partition'), LE(mib(r.size)), has('written ') || has('verify ok') || has('done ')]);
    if (r.readBack) steps.push([t('قراءة القسم ومقارنته بالملف', 'Read it back and compare'), 'SHA-256', has('verify ok')]);
  } else if (r.kind === 'kernel') {
    if (r.backupFirst) steps.push([t('نسخة احتياطية من أقسام الإقلاع', 'Back up the boot partitions'), r.backup ? LE('Backups/…' + r.backup.slice(-16)) : '', has('backup ok')]);
    steps.push([t('تثبيت AnyKernel3', 'Run AnyKernel3'), '', has('done')]);
  } else if (r.kind === 'otg') {
    steps.push([t('تحقق من الملف', 'Check the file'), 'SHA-256', true]);
    steps.push([t(`إرسال ${LE(r.partition)}`, `Send ${esc(r.partition)}`), r.total ? L(`${esc(mib(r.sent))} / ${esc(mib(r.total))}`) : '', r.total > 0 && r.sent >= r.total]);
    steps.push([t('الكتابة (من البوت لودر)', 'Write (by the bootloader)'), '', r.state === 'done']);
  } else if (r.kind === 'restore') {
    if (r.backupFirst) steps.push([M.restoreBackupStep(), r.backup ? LE('Backups/…' + r.backup.slice(-16)) : '', has('backup ok')]);
    (r.partitions || []).forEach(p => steps.push([M.restoreStep(p), '', r.lines.includes('done ' + p)]));
  } else if (r.kind === 'sideload') {
    const connected = r.sent > 0 || r.state === 'done';
    steps.push([M.sideConnect(), !connected && has('approve') ? M.sideApprove() : LE(r.name || ''), connected]);
    steps.push([M.sideServe(), r.sent > 0 ? L(`${esc(mib(r.sent))} / ${esc(mib(r.total))}`) : '', r.state === 'done']);
  } else if (r.kind === 'backup') {
    const copied = r.lines.filter(l => l.startsWith('backup ') && !l.startsWith('backup ok')).map(l => l.slice(7));
    const plan = r.lines.find(l => l.startsWith('plan '));
    const failedParts = r.lines.filter(l => l.startsWith('failed ')).map(l => l.slice(7));
    steps.push([t('نسخ الأقسام', 'Copy the partitions') + (plan ? ' ' + L(`${copied.length} / ${esc(plan.slice(5))}`) : ''),
      LE(copied.slice(-6).join(', ')) + (failedParts.length ? `<br><span style="color:var(--warn)">${t('ما انقرت:', 'Could not copy:')} ${LE(failedParts.join(', '))}</span>` : ''), has('backup ok')]);
  }
  // The cable jobs (a fastboot flash, a sideload) show how far the file has gone, and can be called back while it is on its way.
  const cable = r.kind === 'otg' || r.kind === 'sideload';
  if (r.state !== 'running') steps = steps.map(s => [s[0], s[1], s[2] || r.state === 'done']);
  steps.push([t('تم', 'Done'), '', r.state === 'done']);
  let marked = false;
  const stepHtml = steps.map(([label, small, done], i) => {
    let b = 'wait', mark = i + 1, side = '';
    if (done) { b = 'ok'; mark = '✓'; }
    else if (!marked) {
      marked = true;
      if (r.state === 'running') { b = 'run'; mark = ''; if (cable && r.total && r.sent > 0 && r.sent < r.total) side = chip('', L(Math.floor(r.sent * 100 / r.total) + '%')); }
      else if (r.state === 'failed') { b = 'bad'; mark = '✗'; }
    }
    return `<div class="step"><span class="b ${b}">${mark}</span><div>${label}${small ? `<small>${small}</small>` : ''}</div>${side}</div>`;
  }).join('');
  const total = steps.length, done = steps.filter(s => s[2]).length;
  const title = { image: t('التفليش', 'Flash'), kernel: t('تفليش كيرنل', 'Flash a kernel'), otg: t('إنقاذ OTG', 'OTG rescue'), backup: t('النسخ الاحتياطية', 'Backups'), restore: t('النسخ الاحتياطية', 'Backups'), sideload: M.sideTitle() }[r.kind];
  const sub = r.state === 'running' ? (r.kind === 'backup' ? t('ياخذ نسخة', 'Backing up') : r.kind === 'restore' ? M.restoring() : r.kind === 'sideload' ? M.sideRunning() : t(`يكتب ${LE(r.partition || 'boot')}`, `Writing ${esc(r.partition || 'boot')}`)) : r.state === 'done' ? t('تم', 'Done') : t('ما كمل', 'Stopped');
  const pct = cable && r.total && r.state === 'running' ? Math.floor(r.sent * 100 / r.total) : Math.round(done * 100 / total);
  const elapsed = Math.max(0, Math.floor((Date.now() - (r.t0 || Date.now())) / 1000));
  const meter = `<div class="runhead">${ghost('load', 120)}${liquidDial(elapsed, r.est || estimate(r))}${capsule(pct, r.state === 'running')}</div>`;
  const log = r.kind === 'kernel' && r.lines.length ? `<div class="card"><h2>${t('مخرجات AnyKernel3', 'AnyKernel3 output')}</h2><div class="log">${r.lines.map(esc).join('\n')}</div></div>` : '';
  let body;
  if (r.state === 'running') {
    body = `${meter}<div class="card"><h2>${t('الخطوات', 'Steps')} ${chip('ok', L(`${done} / ${total}`))}</h2><div class="steps">${stepHtml}</div></div>
      <div class="banner warn">${svg('warn')}<div class="body"><div class="big" style="font-size:14px">${cable ? t('لا تفصل الكيبل ولا تقفل التطبيق', 'Do not unplug the cable or close the app') : t('لا تطفي الجوال ولا تقفل التطبيق', 'Do not turn off the phone or close the app')}</div></div></div>${log}`;
    // Only what is still on its way can be called back: the image is in the bootloader's memory until it is told to write.
    if (cable && r.total && r.sent < r.total)
      body += `<button class="btn" data-act="otgCancel" ${r.cancelling ? 'disabled' : ''}><span>${r.cancelling ? M.cancelling() : M.cancelSend()}</span></button>${r.kind === 'otg' ? `<div class="note">${M.cancelNote()}</div>` : ''}`;
  } else if (r.state === 'done') body = doneBody(r) + log;
  else body = failBody(r, stepHtml) + log;
  return head(title, sub, r.partition && r.kind !== 'backup' ? chip(r.state === 'failed' ? 'bad' : 'ok', LE(r.partition)) : '') + `<main>${body}</main>` + nav();
};

// What a restore did, partition by partition: the same three lists whether it finished or stopped.
function restoreLists(o) {
  const list = a => a && a.length ? LE(a.join(', ')) : M.rNone();
  return rows([[M.rWritten(), list(o.written), !(o.written && o.written.length) && A], o.failed ? [M.rFailed(), LE(o.failed)] : null,
    o.notWritten && o.notWritten.length ? [M.rNotWritten(), list(o.notWritten)] : null]);
}

// The copy made before the write, kept somewhere else too: saved as one file or sent through the share sheet.
function keepCopy(name) {
  if (!name) return '';
  if (st.exporting === name) return `<div class="note" role="status"><span class="spin"></span> ${st.exportHow === 'share' ? M.sharing() : M.exporting()}</div>`;
  return `<div class="row2"><button class="btn sm" data-act="bkExport" data-v="${esc(name)}" ${st.exporting ? 'disabled' : ''}>${svg('backup')}<span>${M.saveCopy()}</span></button><button class="btn sm" data-act="bkShare" data-v="${esc(name)}" ${st.exporting ? 'disabled' : ''}><span>${M.shareCopy()}</span></button></div>`;
}

function doneBody(r) {
  if (r.kind === 'restore') {
    const o = r.outcome || {}, n = (o.written || []).length;
    return `<div class="card"><div class="big-ok">${ghost('ok', 128)}<h3>${M.restoredAll(n)}</h3><div class="note">${M.restoredNote()}</div></div>
      ${restoreLists(o)}${r.backup ? rows([[t('النسخة القديمة', 'Previous copy'), esc('Backups/…' + r.backup.slice(-16))]]) : ''}</div>
      <button class="btn primary" data-act="reboot" data-v=""><span>${t('إعادة التشغيل الحين', 'Restart now')}</span></button>
      ${keepCopy(r.backup)}
      <button class="btn sm" data-act="runClose"><span>${t('رجوع', 'Back')}</span></button>`;
  }
  if (r.kind === 'sideload')
    return `<div class="card"><div class="big-ok">${ghost('ok', 128)}<h3>${M.sideDone()}</h3><div class="note">${M.sideDoneNote()}</div></div>
      ${rows([[t('الملف', 'File'), esc(r.name || '')], [t('الحجم', 'Size'), esc(mib(r.total))]])}</div>
      <button class="btn primary" data-act="runClose"><span>${t('تم', 'Done')}</span></button>`;
  if (r.kind === 'backup')
    return `<div class="card"><div class="big-ok">${ghost('ok', 128)}<h3>${t('انحفظت النسخة', 'Backup saved')}</h3><div class="note">${t('كل صورة ومعها بصمتها في SHA256SUMS.', 'Every image with its SHA-256 in SHA256SUMS.')}</div></div>
      ${rows([[t('المجلد', 'Folder'), esc(r.name || '')]])}</div><button class="btn primary" data-act="runClose"><span>${t('تم', 'Done')}</span></button>`;
  if (r.kind === 'otg')
    return `<div class="card"><div class="big-ok">${ghost('ok', 128)}<h3>${t(`انكتب ${LE(r.partition)} على الجوال الموصول`, `${esc(r.partition)} written to the connected phone`)}</h3>
      <div class="note">${t('البوت لودر رد بـ OKAY. وضع fastboot ما يسمح بقراءة القسم، فالتحقق كان من الملف قبل الإرسال.', 'The bootloader answered OKAY. Fastboot cannot read a partition back, so the file was verified before sending.')}</div></div>
      ${rows([[t('القسم', 'Partition'), esc(r.partition)], ['SHA-256', esc(short(r.sha256)) + ' ✓'], [t('الجوال', 'Phone'), esc(r.serial || '')]])}</div>
      <div class="row2"><button class="btn primary" data-act="otgReboot" data-v=""><span>${t('تشغيل الجوال', 'Start the phone')}</span></button><button class="btn" data-act="runClose"><span>${t('تفليش ثاني', 'Flash another')}</span></button></div>`;
  if (r.kind === 'kernel') {
    const changed = r.outcome && r.outcome.changed;
    return `<div class="card"><div class="big-ok">${changed ? ghost('ok', 128) : '<div class="c warn">!</div>'}<h3>${changed ? t('انثبّت الكيرنل', 'The kernel is installed') : t('AnyKernel3 خلص، بس القسم ما تغيّر', 'AnyKernel3 finished, but the partition did not change')}</h3>
      <div class="note">${changed ? t('القسم تغيّر بعد التثبيت. شغّل الجوال من جديد عشان يشتغل الكيرنل.', 'The partition changed. Restart the phone to run the new kernel.') : t('شوف مخرجات AnyKernel3 تحت: ممكن رفض الملف.', 'See the AnyKernel3 output below: it may have refused the zip.')}</div></div>
      ${r.backup ? rows([[t('النسخة القديمة', 'Previous copy'), esc('Backups/…' + r.backup.slice(-16))]]) : ''}</div>
      <button class="btn primary" data-act="reboot" data-v=""><span>${t('إعادة التشغيل الحين', 'Restart now')}</span></button>
      ${r.backup ? `<button class="btn" data-act="restoreFrom" data-v="${esc(r.backup)}" data-all="*">${svg('restore')}<span>${t('رجّع النسخة القديمة', 'Put the previous copy back')}</span></button>` : ''}
      ${keepCopy(r.backup)}
      <button class="btn sm" data-act="runClose"><span>${t('رجوع', 'Back')}</span></button>`;
  }
  const verified = r.outcome && r.outcome.verified;
  return `<div class="card"><div class="big-ok">${ghost('ok', 128)}<h3>${verified ? t(`انكتب ${LE(r.partition)} وتطابق`, `${esc(r.partition)} written and verified`) : t(`انكتب ${LE(r.partition)}`, `${esc(r.partition)} written`)}</h3>
    <div class="note">${verified ? t('قرينا القسم بعد الكتابة وبصمته نفس بصمة الملف.', 'The partition was read back and its SHA-256 equals the file’s.') : t('القراءة بعد الكتابة مقفلة في الإعدادات.', 'Reading back is off in Settings.')}</div></div>
    ${rows([[t('القسم', 'Partition'), esc(r.partition)], ['SHA-256', esc(short(r.sha256)) + (verified ? ' ✓' : '')], r.backup ? [t('النسخة القديمة', 'Previous copy'), esc('Backups/…' + r.backup.slice(-16))] : null])}</div>
    <button class="btn primary" data-act="reboot" data-v=""><span>${t('إعادة التشغيل الحين', 'Restart now')}</span></button>
    ${r.backup ? `<button class="btn" data-act="restoreFrom" data-v="${esc(r.backup)}" data-file="${esc(r.partition)}.img">${svg('restore')}<span>${t('رجّع النسخة القديمة', 'Put the previous copy back')}</span></button>` : ''}
    ${keepCopy(r.backup)}
    <div class="note">${t('إذا الجوال ما قلع: رجّع النسخة القديمة من برنامج الويندوز، أو من جوال ثاني بقائمة OTG.', 'If the phone does not start: put the previous copy back from the Windows app, or from another phone with the OTG menu.')}</div>
    <button class="btn sm" data-act="runClose"><span>${t('رجوع', 'Back')}</span></button>`;
}

function failBody(r, stepHtml) {
  if (r.kind === 'restore') {
    const o = r.outcome || {};
    return `<div class="banner bad" role="alert">${svg('warn')}<div class="body"><div class="big">${errText(r.error)}</div><div class="note">${M.restoreHow(!!o.failed, !!r.backup)}</div></div></div>
      <div class="card">${restoreLists(o)}</div>
      <div class="card"><div class="steps">${stepHtml}</div></div>
      ${r.backup ? `<button class="btn primary" data-act="restoreFrom" data-v="${esc(r.backup)}" data-all="${esc((o.written || []).concat(o.failed ? [o.failed] : []).join(',') || '*')}">${svg('restore')}<span>${M.putAllBack()}</span></button>` : ''}
      ${r.backup && o.failed ? `<button class="btn" data-act="restoreFrom" data-v="${esc(r.backup)}" data-file="${esc(o.failed)}.img">${svg('restore')}<span>${M.putOneBack(o.failed)}</span></button>` : ''}
      <button class="btn" data-act="runClose"><span>${t('رجوع', 'Back')}</span></button>`;
  }
  if (r.kind === 'sideload')
    return `<div class="banner bad" role="alert">${svg('warn')}<div class="body"><div class="big">${errText(String(r.error || '').split(':')[0])}</div><div class="note">${M.sideFailNote(String(r.error || '').split(':')[0])}</div></div></div>
      <div class="card"><div class="steps">${stepHtml}</div></div>
      <button class="btn" data-act="runClose"><span>${t('رجوع', 'Back')}</span></button>`;
  // The partition may hold part of the new image: a write that started, or a kernel installer that changed it before failing.
  const written = r.outcome && (r.outcome.written || r.outcome.touched || (r.kind === 'kernel' && r.outcome.changed));
  const code = String(r.error || '').split(':')[0];
  const note = r.kind === 'otg' ? (code === 'cancelled' ? M.otgCancelled() : code === 'usb-gone' ? M.otgGone() : code === 'otg-flash-failed' ? M.otgFlashFailed() : M.otgRetry())
    : written ? (r.backup ? t('القسم ممكن تغيّر كله أو جزء منه. لا تعيد التشغيل: رجّع النسخة القديمة الحين.', 'The partition may be changed, all or part of it. Do not restart: put the previous copy back now.')
      : t('القسم ممكن تغيّر كله أو جزء منه، وما فيه نسخة قبل التفليش. لا تعيد التشغيل: رجّع نسخة من صفحة النسخ، أو من برنامج الويندوز.', 'The partition may be changed, all or part of it, and there is no copy from before. Do not restart: put a backup back from the Backups page, or from the Windows app.'))
    : r.kind === 'backup' ? t('ما انحفظ شي ناقص.', 'Nothing half-written was kept.')
    : t('ما انكتب شي على القسم، والجوال مثل ما كان.', 'Nothing was written; the phone is as it was.');
  return `${ghost('err', 120)}<div class="banner bad">${svg('warn')}<div class="body"><div class="big">${errText(r.error)}</div><div class="note">${note}</div></div></div>
    <div class="card"><div class="steps">${stepHtml}</div></div>
    ${written && r.backup ? `<button class="btn primary" data-act="restoreFrom" data-v="${esc(r.backup)}"${r.kind === 'image' ? ` data-file="${esc(r.partition)}.img"` : ' data-all="*"'}>${svg('restore')}<span>${t('رجّع النسخة القديمة', 'Put the previous copy back')}</span></button>` : ''}
    <button class="btn" data-act="runClose"><span>${t('رجوع', 'Back')}</span></button>`;
}

P.backup = () => {
  if (st.run && st.run.where === 'backup') return P.running();
  const p = st.phone;
  const list = st.backups;
  const top = head(t('النسخ الاحتياطية', 'Backups'), LE(st.backupRoot), list ? chip('ok', A ? `${list.length} ${list.length === 1 ? 'نسخة' : 'نسخ'}` : `${list.length} set${list.length === 1 ? '' : 's'}`) : '');
  if (!p || !p.root) return top + `<main>${p ? noRoot() : spinner(t('يقرا الجوال…', 'Reading the phone…'))}</main>` + nav();
  let items;
  if (!list) items = spinner(t('يقرا النسخ…', 'Reading the backups…'));
  else if (!list.length) items = `<div class="card"><div class="empty">${ghost('empty', 120)}<h3>${t('ما فيه نسخ للحين', 'No backups yet')}</h3><div class="note">${t('خذ نسخة قبل أي تفليش. نفس ترتيب برنامج الويندوز والإضافة.', 'Take one before any flash. The same layout as the Windows app and the Companion.')}</div></div></div>`;
  else items = `<div class="card">${list.map(b => {
    const s = st.bk[b.name];
    const side = !b.mine ? chip('warn', t('جوال ثاني', 'Other phone'))
      : s === 'run' ? '<span class="spin"></span>' : s === 'ok' ? chip('ok', '✓ ' + t('مطابقة', 'Verified'))
      : s && s.failed ? chip('bad', '✗ ' + (A ? `${s.failed.length} ${s.failed.length === 1 ? 'ملف متغيّر' : 'ملفات متغيّرة'}` : `${s.failed.length} changed`)) : chip('', t('ما تحققت', 'Not checked'));
    const meta = b.mine ? `${imagesCount(b.files.length)} · ${LE(mib(b.kb * 1024))} · ${setLabel(b.set)}${b.mode === 'companion' ? ' · ' + t('من الإضافة', 'Companion') : ''}` : t(`${LE(b.model || '?')} · ما تنفلش هنا`, `${esc(b.model || '?')} · not flashable here`);
    return `<button class="bk${st.bkOpen === b.name ? ' open' : ''}" data-act="bkOpen" data-v="${esc(b.name)}" aria-expanded="${st.bkOpen === b.name}"><div class="n">${esc(b.name).replace(/_/g, '_<wbr>')}</div><div class="s">${side}</div><div class="m">${meta}</div></button>`;
  }).join('')}</div>`;
  const open = list && list.find(b => b.name === st.bkOpen);
  let detail = '';
  if (open) {
    const s = st.bk[open.name];
    const failed = s && s.failed ? s.failed : [];
    detail = `<div class="card"><h2>${t('محتوى النسخة', 'Inside the backup')} ${chip('', esc(backupDate(open.name)))}</h2>
      ${rows(open.files.map(f => [LE(f.name.replace(/\.img$/, '')), esc(short(f.sha256)) + (failed.includes(f.name) ? ' ✗' : s === 'ok' ? ' ✓' : '')]))}
      ${s === 'ok' && st.bkRec[open.name] ? `<div class="note" style="margin-top:8px">${M.recordedOk()}</div>` : ''}
      ${open.mine ? '' : `<div class="note" style="margin-top:8px">${t(`النسخة لـ ${LE(open.model || '?')} · ${LE(open.serial || '?')}: تنفلش على جوالها بس (من OTG أو الكمبيوتر).`, `This backup is ${esc(open.model || '?')} · ${esc(open.serial || '?')}’s: it can only go back to that phone (OTG or a computer).`)}</div>`}
      <div class="${open.mine ? 'row3' : 'row2'}" style="margin-top:10px">${open.mine ? `<button class="btn sm" data-act="bkVerify" data-v="${esc(open.name)}"><span>${t('تحقق', 'Verify')}</span></button><button class="btn sm" data-act="bkRestore" data-v="${esc(open.name)}"><span>${t('استرجاع', 'Restore')}</span></button>` : ''}<button class="btn sm danger" data-act="bkDelete" data-v="${esc(open.name)}"><span>${t('حذف', 'Delete')}</span></button></div>
      ${open.mine ? `<button class="btn sm" style="margin-top:8px" data-act="bkRestoreAll" data-v="${esc(open.name)}">${svg('restore')}<span>${M.restoreAll()}</span></button>` : ''}
      <div class="row2" style="margin-top:8px"><button class="btn sm" data-act="bkExport" data-v="${esc(open.name)}" ${st.exporting ? 'disabled' : ''}>${st.exporting === open.name && st.exportHow === 'save' ? '<span class="spin" style="margin-inline-end:8px"></span>' : svg('backup')}<span>${M.exportOne()}</span></button><button class="btn sm" data-act="bkShare" data-v="${esc(open.name)}" ${st.exporting ? 'disabled' : ''}>${st.exporting === open.name && st.exportHow === 'share' ? '<span class="spin" style="margin-inline-end:8px"></span>' : svg('tg')}<span>${M.shareBackup()}</span></button></div>
      ${st.exporting === open.name ? `<div class="note" style="margin-top:6px">${st.exportHow === 'share' ? M.sharing() : M.exporting()}</div>` : ''}</div>`;
  }
  return top + `<main>
    <div class="row2"><button class="btn primary" data-act="bkNew"><span>${t('نسخة جديدة', 'New backup')}</span></button><button class="btn" data-act="bkVerifyAll" ${list && list.some(b => b.mine) ? '' : 'disabled'}><span>${t('تحقق من الكل', 'Verify all')}</span></button></div>
    ${items}${detail}
  </main>` + nav();
};

P.otg = () => {
  if (st.run && st.run.where === 'otg') return P.running();
  const o = st.o, p = o.phone;
  const top = head(t('إنقاذ OTG', 'OTG rescue'), t('فلّش جوال ثاني موصول بكيبل OTG', 'Flash another phone over an OTG cable'),
    p ? chip('ok', 'USB') : o.devices.length ? chip('info', t('موصول', 'Plugged in')) : chip('', t('ما فيه جهاز', 'No device')));
  if (!p && o.side) return top + sidePage(o.side) + nav();
  if (!p) {
    const devs = o.devices.length ? `<div class="card list">${o.devices.map(d => d.mode === 'adb'
      ? `<button class="it" data-act="sideOpen" data-v="${esc(d.id)}" data-name="${esc(d.name || '')}"><div class="ic">${svg('zip')}</div><div><b>${M.sideRow()}</b><small class="ltr">${esc([d.name, d.maker, d.vid + ':' + d.pid].filter(Boolean).join(' · '))}</small></div>${chip('warn', M.experimental())}</button>`
      : `<button class="it" data-act="otgConnect" data-v="${esc(d.id)}"><div class="ic">${svg('otg')}</div><div><b>${esc(d.name || t('جوال في وضع fastboot', 'A phone in fastboot'))}</b><small class="ltr">${esc([d.maker, d.vid + ':' + d.pid].filter(Boolean).join(' · '))}</small></div>${o.connecting === d.id ? '<span class="spin"></span>' : chip('ok', t('اتصل', 'Connect'))}</button>`).join('')}</div>
      ${o.connecting ? `<div class="note">${t('وافق على طلب صلاحية USB اللي يطلع لك.', 'Allow the USB permission request.')}</div>` : ''}`
      : `<div class="card"><div class="empty"><div class="c">${svg('otg')}</div><h3>${t('وصّل الجوال الثاني', 'Connect the other phone')}</h3><div class="note">${t('التطبيق ينتظر جوال في وضع fastboot.', 'Waiting for a phone in fastboot.')}</div></div></div>`;
    return top + `<main>${o.err ? errBanner(o.err) : ''}${devs}
      <div class="card"><h2>${t('الطريقة', 'How to')}</h2><ol class="how">
        <li>${t('طفّ الجوال الثاني، وشغّله على fastboot (غالباً: زر الصوت تحت + التشغيل).', 'Turn the other phone off and start it in fastboot (usually volume down + power).')}</li>
        <li>${t('وصّل كيبل OTG بجوالك، وكيبل USB بالجوال الثاني.', 'Plug the OTG adapter into your phone and the USB cable into the other phone.')}</li>
        <li>${t('وافق على طلب الصلاحية اللي يطلع لك.', 'Allow the USB permission request.')}</li></ol></div>
      <div class="banner info">${svg('info')}<div class="body note">${M.otgNote()}</div></div>
    </main>` + nav();
  }
  const slot = p.slot ? (o.other ? (p.slot === '_a' ? '_b' : '_a') : p.slot) : '';
  let src = '';
  if (o.src) {
    const meta = o.src.type === 'folder' ? t(`من نسخة ${esc(o.folder ? o.folder.name : '')}`, `From the ${esc(o.folder ? o.folder.name : '')} backup`) : t(`ملف · ${LE(mib(o.src.size))}`, `A file · ${esc(mib(o.src.size))}`);
    src = fileCard('file', o.src.file || o.src.name, meta, '', '');
  }
  const folderFiles = o.folder && o.src && o.src.type === 'folder' ? '' : o.folder && !o.src ? `<div class="card"><h2>${t('اختر صورة من النسخة', 'Pick an image from the backup')} ${chip(o.folder.serial === p.serial ? 'ok' : o.folder.serial ? 'bad' : 'info', o.folder.serial ? LE(o.folder.serial) : t('بدون رقم', 'no serial'))}</h2><div class="files">${o.folder.files.filter(f => f.partition && ALLOWED.includes(baseOf(f.partition))).map(f => `<button class="file" data-act="otgFile" data-v="${esc(f.name)}"><div class="ico">${svg('file')}</div><div style="flex:1;min-width:0"><div class="n">${esc(f.name)}</div><div class="m">${f.listed ? 'SHA256SUMS ✓' : t('مو في SHA256SUMS', 'not in SHA256SUMS')}</div></div></button>`).join('') || `<div class="note">${t('ما فيها صور للأقسام المسموحة', 'No images for the allowed partitions')}</div>`}</div></div>` : '';
  const flashable = o.check && o.check.check.canFlash && !o.check.tooBigForDownload;
  return top + `<main>
    <div class="card"><div class="usb"><div class="ph">${svg('otg')}</div><div style="flex:1;min-width:0"><div style="font-weight:600">${p.userspace ? t('جوال في وضع fastbootd', 'A phone in fastbootd') : t('جوال في وضع fastboot', 'A phone in fastboot')}</div><div class="note">${LE(p.serial + (p.product ? ' · ' + p.product : ''))}</div></div><button class="chip ok" data-act="otgClose">${t('افصل', 'Disconnect')}</button></div></div>
    <div class="card"><h2>${t('الجوال الموصول', 'The connected phone')} ${chip('', p.userspace ? 'fastbootd' : 'fastboot')}</h2>
    ${rows([[t('المنتج', 'Product'), esc(p.product || '?')], [t('البوت لودر', 'Bootloader'), p.unlocked === 'yes' ? t('مفتوح', 'Unlocked') : p.unlocked === 'no' ? t('مقفل', 'Locked') : t('غير معروف', 'Unknown'), A],
      [t('السلوت', 'Slot'), esc(p.slot || t('بدون', 'none')), !p.slot && A], p.maxDownload ? ['max-download', esc(mib(p.maxDownload))] : null])}</div>
    ${p.sizesKnown === false ? `<div class="banner info">${svg('info')}<div class="body note">${M.sizesUnknown()}</div></div>` : ''}
    ${p.unlocked === 'no' ? `<div class="banner warn">${svg('lock')}<div class="body note">${t('البوت لودر مقفل: غالباً بيرفض التفليش.', 'The bootloader is locked: it will most likely refuse to flash.')}</div></div>` : ''}
    ${o.err ? errBanner(o.err) : ''}
    <div><div class="label">${t('1. الملف', '1. The file')}</div>${src}
      <div class="row2" style="margin-top:${src ? 8 : 0}px"><button class="btn sm" data-act="otgFolder"><span>${t('من مجلد نسخة', 'From a backup folder')}</span></button><button class="btn sm" data-act="otgPickFile"><span>${t('ملف IMG', 'IMG file')}</span></button></div></div>
    ${folderFiles}
    <div><div class="label">${t('2. القسم', '2. Partition')}</div>
      <div class="parts">${ALLOWED.map(b => `<button class="${o.base === b ? 'on' : ''}" data-act="otgBase" data-v="${b}" aria-pressed="${o.base === b}" ${(p.targets || []).includes(b) ? '' : 'disabled'}>${b}</button>`).join('')}</div></div>
    ${p.slot ? `<div><div class="label">${t('3. السلوت', '3. Slot')}</div><div class="seg"><button class="${o.other ? '' : 'on'}" data-act="otgSlot" data-v="0"><b>${t('الحالي', 'Current')} ${LE(p.slot)}</b></button><button class="${o.other ? 'on' : ''}" data-act="otgSlot" data-v="1"><b>${t('الثاني', 'Other')} ${LE(p.slot === '_a' ? '_b' : '_a')}</b></button></div></div>` : ''}
    ${o.src && o.src.type === 'file' ? `<div><div class="label">${t('بصمة المطور SHA-256 (اختياري)', 'Developer’s SHA-256 (optional)')}</div><input class="input" data-in="oexp" value="${esc(o.expected)}" placeholder="${t('الصق البصمة اللي نشرها المطور', 'Paste the hash the developer published')}" spellcheck="false" autocomplete="off"></div>` : ''}
    ${o.checking ? spinner(t('يتحقق من الملف…', 'Checking the file…')) : o.check ? checkBanner(o.check.check, 'otg') + (o.check.tooBigForDownload ? errBanner('too-big-for-download') : '') : ''}
    ${o.check && !o.check.check.canFlash ? whyButton('otg') : ''}<button class="btn primary" data-act="otgFlash" ${flashable ? '' : 'disabled'}><span>${o.base ? t(`أرسل وفلّش ${LE(o.base)}${slot ? ' على ' + LE(slot) : ''}`, `Send and flash ${esc(o.base)}${slot ? ' to ' + esc(slot) : ''}`) : t('أرسل وفلّش', 'Send and flash')}</span></button>
    <div class="label">${t('تشغيل الجوال الموصول', 'Restart the connected phone')}</div>
    <div class="row3"><button class="btn sm" data-act="otgReboot" data-v=""><span>${t('النظام', 'System')}</span></button><button class="btn sm" data-act="otgReboot" data-v="bootloader"><span>bootloader</span></button><button class="btn sm" data-act="otgReboot" data-v="recovery"><span>recovery</span></button></div>
    <div class="note">${t('يكتب على هذا الجوال الموصول برقمه بس، وما يلمس أي جهاز ثاني.', 'Writes to this connected phone by its serial only, never to another device.')}</div>
  </main>` + nav();
};

// A phone in recovery, waiting for a sideload: pick the zip and send it. Marked experimental on the page itself.
function sidePage(s) {
  return `<main>
    <div class="card"><div class="usb"><div class="ph">${svg('zip')}</div><div style="flex:1;min-width:0"><div style="font-weight:600">${M.sideRow()}</div><div class="note">${LE(s.name || 'adb')}</div></div>${chip('warn', M.experimental())}</div></div>
    <div class="banner warn">${svg('warn')}<div class="body note">${M.sideExp()}</div></div>
    <div class="card"><h2>${t('الطريقة', 'How to')}</h2><ol class="how"><li>${M.sideHow1()}</li><li>${M.sideHow2()}</li><li>${M.sideHow3()}</li></ol></div>
    <div><div class="label">${t('الملف', 'The file')}</div>
      ${s.file ? fileCard('zip', s.file.name, t(`${LE(mib(s.file.size))} · ملف ZIP`, `${esc(mib(s.file.size))} · a zip`), chip('', t('تغيير', 'Change')), 'sidePick') : `<button class="btn sm" data-act="sidePick">${svg('zip')}<span>${M.sidePick()}</span></button>`}</div>
    <div class="banner info">${svg('info')}<div class="body note">${M.sideHonest()}</div></div>
    <button class="btn primary" data-act="sideSend" ${s.file ? '' : 'disabled'}><span>${M.sideSend()}</span></button>
    <button class="btn sm" data-act="sideClose"><span>${M.sideBack()}</span></button>
  </main>`;
}

P.more = () => {
  if (st.page) return P[st.page]();
  const items = [['settings', 'gear', t('الإعدادات', 'Settings'), t('المظهر واللغة ووضع المطور', 'Appearance, language, developer mode')],
    ['logs', 'log', t('السجل', 'Logs'), t('كل أمر تنفذ وكل نتيجة', 'Every command run and its result')],
    ['link:https://github.com/ifoknr/FastbootStudio', 'pc', t('برنامج الويندوز', 'The Windows app'), L('Fastboot Studio')],
    ['link:https://t.me/BeNeXTBrO', 'tg', t('قروب التيليجرام', 'Telegram group'), L('@BeNeXTBrO')],
    ['link:https://github.com/ifoknr', 'gh', t('السورس', 'Source'), L('github.com/ifoknr')],
    ['about', 'about', t('حول', 'About'), L('v' + esc(st.version))]];
  return head(t('المزيد', 'More'), 'Fastboot Studio Mobile') + `<main><div class="card list">
    ${items.map(([to, i, b, s]) => `<button class="it" data-act="${to.startsWith('link:') ? 'link' : 'page'}" data-v="${to.replace(/^link:/, '')}"><div class="ic">${svg(i)}</div><div><b>${b}</b><small>${s}</small></div><span class="chev">${A ? '‹' : '›'}</span></button>`).join('')}
  </div></main>` + nav();
};

P.settings = () => {
  const s = st.s;
  const tog = (key, b, small) => `<div class="setrow"><div class="tx"><b>${b}</b><small>${small}</small></div>${sw(s[key], 'toggle', key, `aria-label="${b}"`)}</div>`;
  const dark = document.documentElement.dataset.theme !== 'light';
  return head(t('الإعدادات', 'Settings'), t('المظهر واللغة والأمان', 'Appearance, language and safety'), '', true) + `<main>
    <div class="card"><h2>${t('المظهر', 'Appearance')}</h2>
      ${segc('theme', s.theme, [['auto', t('تلقائي', 'Auto')], ['dark', t('داكن', 'Dark')], ['light', t('فاتح', 'Light')]], t('المظهر', 'Appearance'))}
      <div class="note" style="margin-top:6px">${{ auto: t('مثل الجوال: داكن بالليل وفاتح بالنهار', 'Like the phone: dark at night, light by day'), dark: t('الألوان المطفية، مريحة للعين', 'Soft muted colours, easy on the eyes'), light: t('خلفية فاتحة وواضحة', 'A bright, clear background') }[s.theme] || ''}</div>
      <div class="setrow"><div class="tx"><b>${t('الوضع الداكن', 'Dark theme')}</b></div>${sw(dark, 'set', 'theme', `data-v="${dark ? 'light' : 'dark'}" aria-label="${t('الوضع الداكن', 'Dark theme')}"`, true)}</div>
      <div class="setrow"><div class="tx"><b>${t('صوت الأزرار', 'Button sound')}</b><small>${t('نقرة خفيفة مع كل ضغطة', 'A soft click on every press')}</small></div>${sw(fx.sound, 'sound', 'sound', `aria-label="${t('صوت الأزرار', 'Button sound')}"`)}</div>
      <div class="label" style="margin-top:12px">${t('حجم الخط', 'Text size')}</div>
      ${segc('textSize', s.textSize || 'm', [['s', t('صغير', 'Small')], ['m', t('عادي', 'Normal')], ['l', t('كبير', 'Large')], ['xl', t('أكبر', 'Larger')]], t('حجم الخط', 'Text size'))}
      <div class="label" style="margin-top:12px">${t('اللغة', 'Language')}</div>
      ${segc('lang', s.lang, [['ar', 'العربية'], ['en', 'English']], t('اللغة', 'Language'))}</div>
    <div class="card"><h2>${t('الأمان', 'Safety')}</h2>
      ${tog('backupFirst', t('نسخة قبل كل تفليش', 'Back up before every flash'), t('ياخذ نسخة من القسم قبل الكتابة', 'Copies the partition before writing'))}
      ${tog('readBack', t('قراءة بعد الكتابة', 'Read back after writing'), t('يقارن القسم بالملف بعد التفليش', 'Compares the partition with the file'))}
      <div class="label" style="margin-top:8px">${t('أقل بطارية للتفليش', 'Lowest battery to flash')}</div>
      ${segc('minBattery', s.minBattery, [[30, L('30%')], [50, L('50%')], [70, L('70%')]], t('أقل بطارية للتفليش', 'Lowest battery to flash'))}</div>
    <div class="card"><h2>${t('التحديثات', 'Updates')}</h2>
      ${tog('autoUpdate', t('تحقق تلقائياً من التحديثات', 'Check for updates automatically'), t('مرة باليوم من صفحة GitHub. لو قفلته، تتحقق بنفسك من هنا', 'Once a day, from GitHub. Off: you check yourself, here'))}
      <div class="setrow"><div class="tx"><b>${t('الإصدار', 'Version')} ${LE('v' + st.version)}</b><small>${updateLine()}</small></div>
        <button class="btn sm" style="width:auto" data-act="updCheck" ${st.upd.checking ? 'disabled' : ''}><span>${t('تحقق الحين', 'Check now')}</span></button></div>
      ${st.upd.result && st.upd.result.newer ? `<button class="btn sm noticeb" data-act="link" data-v="${esc(st.upd.result.page)}"><span>${t(`نزّل ${LE('v' + st.upd.result.latest)}`, `Get ${esc('v' + st.upd.result.latest)}`)}</span></button>` : ''}
      <div class="note" style="margin-top:6px">${t('التطبيق ما ينزّل ولا يركّب شي بنفسه: يفتح لك صفحة الإصدار وأنت تركّب.', 'The app never downloads or installs anything itself: it opens the release page and you install.')}</div></div>
    <div class="card devcard"><h2>${t('وضع المطور', 'Developer mode')} ${sw(s.dev, 'toggle', 'dev', `aria-label="${t('وضع المطور', 'Developer mode')}"`, false, true)}</h2>
      <div class="note" style="color:var(--text)">${t('يسمح بملفات مكتوبة لجهاز ثاني أو أندرويد ثاني أو كيرنل ثاني، وبسكربت ينشئ صورة ملفات مو يمسح قسم. التنبيه يبقى، وبعدها تكتب اسم القسم.', 'Allows files made for another device, Android version or kernel, and a script that creates an image file rather than wiping a partition. The warning stays, then you type the partition name.')}</div>
      <div class="note" style="margin-top:6px;color:var(--danger)">${t('مسح الأقسام والملفات الخبيثة أو التالفة أو نسخ جوال ثاني تبقى ممنوعة دايماً.', 'Wiping a partition, harmful or damaged files, and other phones’ backups stay refused.')}</div></div>
  </main>` + nav();
};

P.logs = () => {
  const cls = l => /error|failed|exit [1-9]/.test(l) ? 'e' : /\bblock\b|Block /.test(l) ? 'w' : /\bok\b|done|Ok /.test(l) ? 'ok' : '';
  const lines = st.logs.map(l => { const m = /^(\d\d:\d\d:\d\d) (.*)$/.exec(l); return m ? `<span class="t">${m[1]}</span> <span class="${cls(m[2])}">${esc(m[2])}</span>` : esc(l); });
  return head(t('السجل', 'Logs'), t('كل أمر تنفذ وكل نتيجة', 'Every command run and its result'), `<button class="chip" data-act="copyLogs">${t('نسخ', 'Copy')}</button>`, true) + `<main>
    <div class="card"><div class="log">${lines.join('\n') || t('السجل فاضي', 'The log is empty')}</div></div>
    <div class="row2"><button class="btn sm" data-act="logs">${svg('refresh')}<span>${t('تحديث', 'Refresh')}</span></button><button class="btn sm" data-act="saveLogs">${svg('backup')}<span>${M.saveLog()}</span></button></div>
    <div class="row2"><button class="btn sm" data-act="supportArchive">${svg('file')}<span>${M.supportArchive()}</span></button><button class="btn sm" data-act="supportShare">${svg('tg')}<span>${M.share()}</span></button></div></main>` + nav();
};

P.about = () => head(t('حول', 'About'), 'Fastboot Studio Mobile', '', true) + `<main>
  <div class="card hero"><div class="hrow"><img class="bigic" src="icon.webp" alt="">
    <div class="hid"><h3 class="appname"><img class="an an-dark" src="appname-dark.svg" alt="Fastboot Studio Mobile"><img class="an an-light" src="appname-light.svg" alt="Fastboot Studio Mobile"></h3>
    <div class="tag">${t('فلّش وخذ نسخة وروّت جوالك من الجوال نفسه، بأمان.', 'Flash, back up and root from the phone itself, safely.')}</div></div></div>
    <div class="tags">${chip('ok', 'v' + esc(st.version))}${chip('', 'MIT')}${chip('', t('مجاني ومفتوح المصدر', 'Free & open source'))}</div>
    <button class="btn primary sm" style="width:auto" data-act="updCheck"><span>${t('افحص التحديثات', 'Check for updates')}</span></button></div>
  <div class="card list"><h2>${t('الروابط', 'Links')}</h2>
    ${[['https://t.me/IFOKNR1', 'tg', 'Telegram', '@IFOKNR1'], ['https://t.me/BeNeXTBrO', 'tg', t('قروب التيليجرام', 'Telegram group'), 't.me/BeNeXTBrO'], ['https://github.com/ifoknr', 'gh', 'GitHub', 'github.com/ifoknr'], ['https://ifoknr.com', 'pc', t('كل أدواتي', 'All my tools'), 'ifoknr.com']].map(([u, i, b, s]) => `<button class="it" data-act="link" data-v="${u}"><div class="ic">${svg(i)}</div><div><b>${b}</b><small class="ltr">${s}</small></div><span class="chev">${A ? '‹' : '›'}</span></button>`).join('')}
  </div>
  <div class="card"><h2>${t('مبني على', 'Built on')}</h2><div class="note" style="color:var(--text)">${t('مكتبة Fastboot Studio، المبنية على Fastboot Enhance من LibXZR (رخصة MIT).', 'The Fastboot Studio library, based on Fastboot Enhance by LibXZR (MIT License).')}</div>
    <div class="note" style="margin-top:8px">${t('التطبيق ما يرسل أي بيانات لأي جهة. الاتصال الوحيد: يسأل GitHub عن آخر إصدار.', 'The app sends no data anywhere. Its only connection asks GitHub for the latest version.')}</div></div>
  <div class="card"><div class="dev"><img class="tile" src="ifoknr-mark.webp" width="40" height="40" alt=""><div class="who"><img class="sig sig-dark" src="ifoknr-dark.svg" alt="IFOKNR"><img class="sig sig-light" src="ifoknr-light.svg" alt="IFOKNR"><div class="role">${t('المطوّر', 'Developer')}</div></div></div></div>
  <div class="made">${t('صُنع بواسطة IFOKNR · 2026', 'Made by IFOKNR · 2026')}</div>
</main>` + nav();

// ---------------------------------------------------------------- sheets

const S = {};

S.confirm = sh => {
  const c = sh.check.check, typed = sh.check.typed, ctx = sh.ctx;
  const go = { image: 'doFlash', kernel: 'doKernel', otg: 'doOtg' }[ctx];
  // Every confirmation names what is about to be written: the partition, its slot, and which phone.
  const part = ctx === 'kernel' ? typed + ((st.phone && st.phone.slot) || '') : sh.check.partition;
  const partSlot = /_[ab]$/.test(part) ? part.slice(-2) : '';
  const target = `<div class="note" style="color:var(--text)">${ctx === 'otg' ? M.targetOtg(part, partSlot, st.o.phone ? st.o.phone.serial : '') : M.targetThis(part, partSlot)}</div>${sh.check.rollback ? `<div class="note">${M.rollbackNote()}</div>` : ''}`;
  if (c.verdict === 'block') {
    const over = c.items.some(i => i.level === 'block' && i.override);
    const hard = c.items.some(i => i.level === 'block' && !i.override);
    return sheet('danger', `<div class="banner bad">${svg('warn')}<div class="body"><div class="big">${t('ممنوع: الملف ما يناسب', 'Refused: this file does not fit')}</div><div class="note">${t('تفليشه ممكن يخلي الجوال ما يقلع.', 'Flashing it may leave the phone unable to start.')}</div></div></div>
      <div class="card" style="padding:10px 14px">${checkRows(c, ctx, true)}</div>
      <div class="note" style="color:var(--text)">${hard ? t('هذا الرفض ما يتغيّر حتى في وضع المطور، لأن الملف تالف أو يمسح قسم أو لجوال ثاني أو لقسم ثاني.', 'This cannot be overridden, not even in developer mode: the file is damaged, wipes a partition, is another phone’s or another partition’s.')
        : over && c.items.some(i => i.code === 'DangerousScript' && i.override) ? t('السكربت ينشئ صورة ملفات، مو يمسح قسم. شغّل وضع المطور من الإعدادات: التنبيه يبقى وتقدر تفلّش على مسؤوليتك.', 'The script creates an image file, it does not wipe a partition. Turn on developer mode in Settings: the warning stays and you can flash at your own risk.')
        : over ? t('الملف مكتوب لجهاز أو أندرويد أو كيرنل ثاني. وضع المطور في الإعدادات يسمح فيه على مسؤوليتك.', 'The file is made for another device, Android version or kernel. Developer mode in Settings allows it at your own risk.') : ''}</div>
      <button class="btn primary" data-act="sheetClose"><span>${t('رجوع واختيار ملف ثاني', 'Back, pick another file')}</span></button>`);
  }
  if (c.verdict === 'warn') {
    const dev = c.items.some(i => i.override && i.level === 'warn');
    const script = c.items.some(i => i.code === 'DangerousScript' && i.override && i.level === 'warn');
    return sheet('warn', `<div class="banner warn">${svg('warn')}<div class="body"><div class="big">${script ? t('وضع المطور: التنبيه باقي', 'Developer mode: the warning stays') : dev ? t('وضع المطور: الملف مكتوب لجهاز ثاني', 'Developer mode: made for another device') : t('انتبه: ما نقدر نتأكد من الملف', 'Careful: this file cannot be confirmed')}</div>
      <div class="note">${script ? t('السكربت ينشئ صورة ملفات. التنبيه يبقى، وتكمل على مسؤوليتك بعد ما تكتب اسم القسم.', 'The script creates an image file. The warning stays, and you go on at your own risk after typing the partition name.') : dev ? t('عادةً هذا ممنوع. تقدر تكمل على مسؤوليتك، والنسخة الاحتياطية ترجّع القسم.', 'Normally refused. You may go ahead at your own risk; the backup puts the partition back.') : t('ما فيه بصمة تثبت إنه الملف الصحيح لجوالك، فلازم تأكيدك.', 'Nothing proves it is the right file for your phone, so it needs your confirmation.')}</div></div></div>
      <div class="card" style="padding:10px 14px">${checkRows(c, ctx)}</div>
      ${target}
      <div class="note">${t(`للمتابعة اكتب اسم القسم ${LE(typed)}:`, `To go ahead, type the partition name ${esc(typed)}:`)}</div>
      <input class="typed" data-in="typed" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(typed)}" aria-label="${t('اسم القسم', 'Partition name')}">
      ${slide(dev ? t('اسحب للتفليش على مسؤوليتي', 'Slide to flash at my own risk') : t('اسحب للتفليش', 'Slide to flash'), t('بدأ التفليش', 'Flashing started'), go, '', true).replace('class="slide', 'class="slide warn')}
      <button class="btn" data-act="sheetClose"><span>${t('إلغاء', 'Cancel')}</span></button>`);
  }
  if (c.verdict === 'ok') {
    // Even a file that checks out is written only after one more tap: no flash from a stray touch.
    const where = ctx === 'kernel' ? t('تثبيت الكيرنل على هذا الجوال', 'Install the kernel on this phone')
      : ctx === 'otg' ? t(`كتابة ${LE(sh.check.partition)} على الجوال الموصول`, `Write ${esc(sh.check.partition)} to the connected phone`)
      : t(`كتابة ${LE(sh.check.partition)} على هذا الجوال`, `Write ${esc(sh.check.partition)} on this phone`);
    return sheet('accent', `<div class="banner ok">${svg('shield')}<div class="body"><div class="big">${t('الملف مطابق ✓', 'The file checks out ✓')}</div><div class="note">${where}${ctx !== 'otg' && st.s.backupFirst && !sh.check.rollback ? t('، بعد نسخة احتياطية من القسم الحالي.', ', after a backup of the current partition.') : '.'}</div></div></div>
      ${target}
      ${slide(t('اسحب للتفليش', 'Slide to flash'), t('بدأ التفليش', 'Flashing started'), go, '', false)}
      <button class="btn" data-act="sheetClose"><span>${t('إلغاء', 'Cancel')}</span></button>`);
  }
  return sheet('notice', `<div class="banner info">${svg('info')}<div class="body"><div class="big">${t('تنبيه خفيف', 'Worth knowing')}</div><div class="note">${t('الملف سليم، بس فيه شي مختلف عن اللي شغّال الحين. أنت تختار.', 'The file is fine, but something differs from what runs now. Your call.')}</div></div></div>
    <div class="card" style="padding:10px 14px">${checkRows(c, ctx)}</div>
    ${target}
    ${slide(t('اسحب للمتابعة', 'Slide to go on'), t('بدأ التفليش', 'Flashing started'), go, 'data-notice="1"', false)}
    <button class="btn" data-act="sheetClose"><span>${t('إلغاء', 'Cancel')}</span></button>`);
};

S.pickBackup = () => {
  const mine = (st.backups || []).filter(b => b.mine);
  const body = !st.backups ? spinner(t('يقرا النسخ…', 'Reading the backups…')) : !mine.length
    ? `<div class="note">${t('ما فيه نسخ لهذا الجوال.', 'No backups of this phone.')}</div>`
    : mine.filter(b => flashableFiles(b).length).map(b => `<div class="label">${esc(backupDate(b.name))} · ${setLabel(b.set)}</div><div class="files">${flashableFiles(b).map(f =>
        `<button class="file" data-act="useBackup" data-v="${esc(b.name)}" data-file="${esc(f.name)}"><div class="ico">${svg('file')}</div><div style="flex:1;min-width:0"><div class="n">${esc(f.name)}</div><div class="m ltr">${esc(short(f.sha256))}</div></div></button>`).join('')}</div>`).join('');
  return sheet('line', `<h3>${t('اختر صورة من نسخة', 'Pick an image from a backup')}</h3>${body}<button class="btn" data-act="sheetClose"><span>${t('إلغاء', 'Cancel')}</span></button>`);
};

S.restore = sh => {
  const b = (st.backups || []).find(x => x.name === sh.name);
  if (!b) return '';
  return sheet('line', `<h3>${t('استرجاع من النسخة', 'Restore from the backup')}</h3><div class="note">${t('اختر الصورة. التطبيق يتحقق منها ثم تفلّشها من صفحة التفليش.', 'Pick the image. The app checks it, then you flash it from the Flash page.')}</div>
    <div class="files">${flashableFiles(b).map(f => `<button class="file" data-act="useBackup" data-v="${esc(b.name)}" data-file="${esc(f.name)}"><div class="ico">${svg('restore')}</div><div style="flex:1;min-width:0"><div class="n">${esc(f.name)}</div><div class="m ltr">${esc(short(f.sha256))}</div></div></button>`).join('')}</div>
    ${flashableFiles(b).length < b.files.length ? `<div class="note">${t('باقي صور النسخة (البوت لودر والمودم وغيرها) ما تنكتب من الجوال: ترجع من برنامج الويندوز بوضع fastboot.', 'The backup’s other images (bootloader chain, modem...) are not written from the phone: they go back from the Windows app, in fastboot.')}</div>` : ''}
    <button class="btn" data-act="sheetClose"><span>${t('إلغاء', 'Cancel')}</span></button>`);
};

S.newBackup = () => {
  const p = st.phone || {};
  // What it takes against what is free: a backup that cannot fit is not offered (and the app refuses it anyway).
  const sp = st.space, MARGIN = 1048576;
  const known = sp && sp.free != null && sp.need != null;
  const short = known && sp.need + MARGIN > sp.free, shortBoth = sp && sp.free != null && sp.needBoth != null && sp.needBoth + MARGIN > sp.free;
  const space = !sp ? `<div class="note">${M.spaceReading()}</div>` : known ? `<div class="note" style="color:var(--text)">${M.spaceLine(sp.need, sp.free)}${p.ab && sp.needBoth != null ? ' · ' + M.spaceBoth(sp.needBoth) : ''}</div>${short ? `<div class="banner warn" role="alert">${svg('warn')}<div class="body note">${M.spaceShort()}</div></div>` : ''}` : '';
  return sheet('accent', `<h3>${t('نسخة جديدة', 'New backup')}</h3><div class="note">${t(`ينسخ أقسام الإقلاع (${L((p.targets || []).join(', '))}) إلى ${LE(st.backupRoot)}`, `Copies the boot partitions (${esc((p.targets || []).join(', '))}) to ${esc(st.backupRoot)}`)}</div>
    ${space}
    <button class="btn primary" data-act="doBackup" data-v="0" ${short ? 'disabled' : ''}><span>${p.ab ? t(`السلوت الحالي ${LE(p.slot)}`, `The current slot ${esc(p.slot)}`) : t('ابدأ', 'Start')}</span></button>
    ${p.ab ? `<button class="btn" data-act="doBackup" data-v="1" ${shortBoth ? 'disabled' : ''}><span>${t('السلوتين a و b', 'Both slots, a and b')}</span></button>` : ''}
    ${st.comp && st.comp.usable ? `<div class="label" style="margin-top:4px">${t('من الإضافة (Companion)', 'With the Companion module')}</div>
    <button class="btn" data-act="compBackup" data-v="critical"><span>${t('حرجة: البوت لودر والمودم و persist', 'Critical: bootloader chain, modem, persist')}</span></button>
    <button class="btn" data-act="compBackup" data-v="full"><span>${t('كاملة: كل شي إلا userdata', 'Full: everything but userdata')}</span></button>
    <div class="note">${t('النسخة الكاملة فيها super، فتاخذ عدة جيجا. الإضافة تتأكد من المساحة قبل ما تبدأ.', 'The full backup includes super, so it takes several GB; the module checks the free space first.')}</div>` : ''}
    <button class="btn sm" data-act="sheetClose"><span>${t('إلغاء', 'Cancel')}</span></button>`);
};

// The list before the first write of a session: what passes, what needs a tick, what stops it.
S.preflight = sh => {
  const d = sh.data, mark = { pass: ['ok', '✓'], warn: ['warn', '!'], fail: ['bad', '✗'] };
  const list = d.items.map(i => { const [k, m] = mark[i.level] || mark.fail; const [text, small] = preText(i); return vrow(k, m, i.level === 'fail' ? `<b class="bad">${text}</b>` : text, small); }).join('');
  const backup = d.items.find(i => i.code === 'backup');
  const tick = (act, on, label) => `<button class="setrow" data-act="${act}" role="switch" aria-checked="${!!on}"><div class="tx"><b style="font-weight:500;font-size:calc(13px * var(--k))">${label}</b></div><span class="sw${on ? ' on' : ''}" aria-hidden="true"><span class="knob"></span></span></button>`;
  return sheet(d.blocked ? 'danger' : d.allPass ? 'accent' : 'warn', `<h3>${M.pfTitle()}</h3><div class="note">${M.pfSub()}</div>
    <div class="card" style="padding:6px 12px">${list}</div>
    ${d.blocked ? `<div class="banner bad" role="alert">${svg('warn')}<div class="body note">${M.pfBlocked()}</div></div>` : d.allPass ? '' : tick('pfAccept', sh.accept, M.pfAccept())}
    ${d.blocked ? '' : `<div class="note">${M.pfOnce()}</div>`}
    ${backup && backup.values[0] !== 'today' && backup.values[0] !== 'rollback' && st.phone && st.phone.root ? `<button class="btn sm" data-act="pfBackup">${svg('backup')}<span>${M.pfBackupNow()}</span></button>` : ''}
    <div class="row2"><button class="btn" data-act="sheetClose"><span>${t('إلغاء', 'Cancel')}</span></button><button class="btn primary" data-act="pfGo" ${d.blocked || (!d.allPass && !sh.accept) ? 'disabled' : ''}><span>${M.pfGo()}</span></button></div>`);
};

// A whole backup back: the plan (what is written where, what is left and why), then one confirmation.
S.restorePlan = sh => {
  const p = sh.plan;
  if (sh.err) return sheet('danger', `<h3>${M.planTitle()}</h3>${errBanner(sh.err)}<button class="btn" data-act="sheetClose"><span>${t('رجوع', 'Back')}</span></button>`);
  if (!p) return sheet('line', `<h3>${M.planTitle()}</h3>${spinner(M.planChecking(sh.progress))}<button class="btn" data-act="sheetClose"><span>${t('إلغاء', 'Cancel')}</span></button>`);
  if (p.refused) return sheet('danger', `<h3>${M.planTitle()}</h3><div class="note ltr">${esc(p.name)}</div>
    <div class="banner bad" role="alert">${svg('lock')}<div class="body note">${M.restoreRefused(p.refused)}</div></div><button class="btn" data-act="sheetClose"><span>${t('رجوع', 'Back')}</span></button>`);
  const can = p.items.filter(i => i.state !== 'skipped'), skipped = p.items.filter(i => i.state === 'skipped');
  const chosen = can.filter(i => sh.sel[i.file]);
  const need = chosen.reduce((n, i) => n + (i.bytes || 0), 0), short = p.backupFirst && p.free != null && chosen.length && need + 1048576 > p.free;
  const row = i => `<button class="setrow" data-act="planTick" data-v="${esc(i.file)}" role="switch" aria-checked="${!!sh.sel[i.file]}"><div class="tx"><b class="ltr" style="font-family:'Roboto Mono',monospace;font-weight:500;font-size:calc(13px * var(--k))">${esc(i.partition)}</b>
    <small>${LE(mib(i.bytes))}${i.check && i.check.verdict === 'notice' ? ' · ' + t('مع تنبيه', 'with a notice') : ''}${i.reason ? '<br>' + M.planReason(i.reason) : ''}</small></div><span class="sw${sh.sel[i.file] ? ' on' : ''}" aria-hidden="true"><span class="knob"></span></span></button>`;
  return sheet(can.length ? 'accent' : 'warn', `<h3>${M.planTitle()}</h3><div class="note" style="color:var(--text)">${M.planTo(p)}</div><div class="note">${M.planNote()}</div>
    ${can.length ? `<div class="card" style="padding:4px 12px">${can.map(row).join('')}</div>` : `<div class="banner warn">${svg('warn')}<div class="body note">${M.planNone()}</div></div>`}
    ${skipped.length ? `<div class="card" style="padding:8px 12px"><h2 style="margin-bottom:4px">${M.planSkipped()}</h2>${skipped.map(i => vrow('plain', '–', LE(i.partition || i.file), M.planReason(i.reason))).join('')}</div>` : ''}
    <div class="note">${p.rollback ? M.rollbackNote() : p.backupFirst ? M.planBackup(chosen.length ? need : null, p.free) : M.planNoBackup()}</div>
    ${short ? `<div class="banner warn" role="alert">${svg('warn')}<div class="body note">${M.spaceShort()}</div></div>` : ''}
    <div class="row2"><button class="btn" data-act="sheetClose"><span>${t('إلغاء', 'Cancel')}</span></button><button class="btn primary" data-act="planGo" ${chosen.length && !short ? '' : 'disabled'}><span>${M.planGo(chosen.length)}</span></button></div>`);
};

S.restoreConfirm = sh => {
  const p = sh.plan, chosen = p.items.filter(i => i.state !== 'skipped' && sh.sel[i.file]);
  return sheet('warn', `<div class="banner warn">${svg('warn')}<div class="body"><div class="big">${M.planTitle()}</div><div class="note">${M.confirmRestore(p, chosen.length)}</div></div></div>
    <div class="card" style="padding:8px 12px">${rows(chosen.map(i => [LE(i.partition), esc(mib(i.bytes))]))}</div>
    <div class="note">${p.rollback ? M.rollbackNote() : p.backupFirst ? M.planBackup(null, null) : M.planNoBackup()}</div>
    ${slide(M.planSlide(chosen.length), t('بدأ الاسترجاع', 'Restore started'), 'doRestore', '', false).replace('class="slide', 'class="slide warn')}
    <button class="btn" data-act="sheetClose"><span>${t('إلغاء', 'Cancel')}</span></button>`);
};

S.sideConfirm = sh => sheet('warn', `<div class="banner warn">${svg('warn')}<div class="body"><div class="big">${M.sideTitle()} ${chip('warn', M.experimental())}</div><div class="note">${M.sideConfirm(sh.file.name, sh.file.size)}</div></div></div>
  <div class="note">${M.sideHonest()}</div>
  ${slide(M.sideSlide(), t('بدأ الإرسال', 'Sending started'), 'doSide', '', false).replace('class="slide', 'class="slide warn')}
  <button class="btn" data-act="sheetClose"><span>${t('إلغاء', 'Cancel')}</span></button>`);

S.deleteBackup = sh => sheet('danger', `<h3>${t('حذف النسخة؟', 'Delete the backup?')}</h3><div class="note ltr">${esc(sh.name)}</div>
  <div class="note" style="color:var(--text)">${t('الحذف نهائي. إذا هذي آخر نسخة لجوالك، خذ نسخة جديدة قبل أي تفليش.', 'This cannot be undone. If it is your phone’s last backup, take a new one before flashing.')}</div>
  ${slide(t('اسحب لحذف النسخة', 'Slide to delete'), t('يحذف', 'Deleting'), 'doDelete', `data-v="${esc(sh.name)}"`, false).replace('class="slide', 'class="slide danger')}
  <button class="btn" data-act="sheetClose"><span>${t('خلّها', 'Keep it')}</span></button>`);

S.dev = () => sheet('warn', `<div class="banner warn">${svg('warn')}<div class="body"><div class="big">${t('تشغيل وضع المطور؟', 'Turn on developer mode?')}</div>
  <div class="note">${t('يسمح بملفات مكتوبة لجهاز ثاني أو أندرويد ثاني، وبسكربت ينشئ صورة ملفات، بعد ما تكتب اسم القسم. التنبيه يبقى. ممكن الجوال ما يقلع، والنسخة الاحتياطية ترجّعه.', 'Files made for another device or Android version, and a script that creates an image file, are allowed once you type the partition name. The warning stays. The phone may not start; the backup puts it back.')}</div></div></div>
  <div class="note" style="color:var(--danger)">${t('مسح الأقسام والملفات الخبيثة أو التالفة أو نسخ جوال ثاني تبقى ممنوعة.', 'Wiping a partition, harmful or damaged files, and other phones’ backups stay refused.')}</div>
  <div class="row2"><button class="btn" data-act="sheetClose"><span>${t('إلغاء', 'Cancel')}</span></button><button class="btn warnb" data-act="devOn"><span>${t('شغّل', 'Turn on')}</span></button></div>`);

S.message = sh => sheet(sh.color || 'line', `<div class="banner ${sh.kind || 'bad'}">${svg('warn')}<div class="body"><div class="big" style="font-size:14px">${sh.html}</div></div></div><button class="btn" data-act="sheetClose"><span>${t('تمام', 'OK')}</span></button>`);

// ---------------------------------------------------------------- render

const root = document.getElementById('root');
let lastView = '', lastToast = null;
// The slide on the warning sheet waits until the partition name is typed.
function setGo(off) {
  const go = root.querySelector('#typedGo');
  if (!go) return;
  go.disabled = off;
  const s = go.closest('.slide');
  if (s) s.classList.toggle('off', off);
}
// render() asks for one draw in the next frame, so a burst of events (steps, bytes sent) draws
// once; while a finger holds a Slide to Confirm the draw waits, or the slide would reset under it.
let frame = 0;
function render() {
  if (!st.ready || frame) return;
  frame = requestAnimationFrame(() => { frame = 0; fx.whenSettled(draw); });
}

// The page, the sheet and the toast are three layers. A layer whose HTML did not change is left as
// it is; one that changed is updated in place where its parts are the same (the run page's steps, a
// sheet's progress), so the focus, a half-typed name with the keyboard's IME, and the scroll stay.
const layer = k => root.querySelector(`.lay[data-l=${k}]`);
const sameNode = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName &&
  (a.nodeType !== 1 || (a.id === b.id && a.getAttribute('data-k') === b.getAttribute('data-k')));
function morph(o, n) {
  if (o.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
  // A sheet whose slide has completed is closing: it stays as it was confirmed (the name box locked).
  if (o.classList.contains('sheet') && o.querySelector('.slide.done')) return;
  for (const at of [...o.attributes]) if (!n.hasAttribute(at.name)) o.removeAttribute(at.name);
  for (const at of [...n.attributes]) if (o.getAttribute(at.name) !== at.value) o.setAttribute(at.name, at.value);
  kids(o, n);
}
function kids(o, n) {
  const on = [...o.childNodes], nn = [...n.childNodes];
  nn.forEach((c, i) => {
    const x = on[i];
    if (!x) o.appendChild(c);
    else if (sameNode(x, c)) morph(x, c);
    else o.replaceChild(c, x);
  });
  on.slice(nn.length).forEach(x => x.remove());
}
const drawn = new WeakMap();
function put(el, html, inPlace) {
  if (drawn.get(el) === html) return false;
  drawn.set(el, html);
  if (!inPlace) { el.innerHTML = html; return true; }
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  kids(el, tpl.content);
  return true;
}
// Which control had the focus, to find it again in a layer drawn anew.
function focusKey(el) {
  if (!el || el === document.body || !root.contains(el)) return null;
  const q = (k, v) => `[${k}="${CSS.escape(v)}"]`;
  if (el.id) return '#' + CSS.escape(el.id);
  if (el.dataset.in) return q('data-in', el.dataset.in);
  if (el.dataset.act) return q('data-act', el.dataset.act) + (el.dataset.v != null ? q('data-v', el.dataset.v) : '') + (el.dataset.k ? q('data-k', el.dataset.k) : '');
  if (el.classList.contains('sheet')) return '.sheet';
  return null;
}
let opener = null, pressed = null;
function draw() {
  if (!st.ready) return;
  if (!layer('page')) root.innerHTML = '<div class="lay" data-l="page"></div><div class="lay" data-l="sheet"></div><div class="lay" data-l="toast"></div>';
  const pageL = layer('page'), sheetL = layer('sheet'), toastL = layer('toast');
  const view = st.tab + '/' + (st.page || '');
  const main = pageL.querySelector('main');
  const scroll = main && view === lastView ? main.scrollTop : 0;
  const sheetEl = sheetL.querySelector('.sheet');
  const typedEl = sheetL.querySelector('[data-in=typed]');
  const typed = typedEl ? typedEl.value : null, typedFocus = typedEl && document.activeElement === typedEl;
  const fk = focusKey(document.activeElement);
  // The control that opened a sheet gets the focus back when the sheet closes.
  if (st.sheet && !sheetEl) opener = fk || pressed;
  fx.pre(root);
  const samePage = view === lastView;
  put(pageL, P[st.tab](), samePage);
  put(sheetL, st.sheet ? S[st.sheet.type](st.sheet) : '', true);
  put(toastL, st.copying ? copyingToast(st.copying) : st.toast ? `<div class="toast" role="status" aria-live="polite">${svg('check')}<span>${st.toast}</span></div>` : '', true);
  // The page behind an open sheet is out of reach: no focus, no touch, not read out.
  pageL.inert = !!st.sheet;
  if (st.sheet) pageL.setAttribute('aria-hidden', 'true'); else pageL.removeAttribute('aria-hidden');
  const m = pageL.querySelector('main');
  if (m && m !== main) m.scrollTop = scroll;
  const sh = sheetL.querySelector('.sheet');
  // A re-render (a toast, a step) keeps what was typed on the warning sheet.
  const typedNew = sheetL.querySelector('[data-in=typed]');
  if (typedNew && typedNew !== typedEl && typed != null) typedNew.value = typed;
  if (typedNew && st.sheet && st.sheet.check) setGo(typedNew.value.trim() !== st.sheet.check.typed);
  // The focus: a sheet that has just opened takes it, so a screen reader or a keyboard starts inside
  // it; a control drawn anew gets it back; a closed sheet gives it back to what opened it.
  const lost = !document.activeElement || document.activeElement === document.body || !document.activeElement.isConnected;
  if (sh && sh !== sheetEl) {
    const again = sheetEl && fk && sh.querySelector(fk);
    (typedFocus && typedNew) ? typedNew.focus() : again ? again.focus({ preventScroll: true }) : sh.focus();
  } else if (lost) {
    const again = fk && root.querySelector(fk);
    const back = !sh && sheetEl && opener && pageL.querySelector(opener);
    if (again && !again.closest('[inert]')) again.focus({ preventScroll: true });
    else if (sh) sh.focus();
    else if (back) back.focus({ preventScroll: true });
  }
  if (!sh) opener = null;
  // Pages to the right of the last one slide in from that side; a page inside a tab comes in forward.
  const order = v => { const [tb, pg] = v.split('/'); return navItems().findIndex(([k]) => k === tb) * 10 + (pg ? 1 : 0); };
  const toastNew = st.toast && st.toast !== lastToast;
  lastToast = st.toast;
  fx.post(root, view, lastView, lastView ? Math.sign(order(view) - order(lastView)) : 0);
  const tEl = toastL.querySelector('.toast');
  if (tEl && toastNew && !fx.rm()) tEl.animate([{ opacity: 0, transform: 'translateY(12px) scale(0.96)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: fx.SPRING });
  lastView = view;
}

function applyLook() {
  A = st.s.lang !== 'en';
  document.documentElement.lang = A ? 'ar' : 'en';
  document.documentElement.dir = A ? 'rtl' : 'ltr';
  const dark = st.s.theme === 'auto' ? st.systemDark : st.s.theme === 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.dataset.size = st.s.textSize || 'm';
  call('ui.bars', { dark }).catch(() => {});
}

let toastTimer = 0;
const copyingToast = c => `<div class="toast" role="status" aria-live="polite"><span class="spin"></span><span>${M.copying(c.name, c.total ? Math.min(100, Math.floor(c.done * 100 / c.total)) : null)}</span></div>`;

function toast(html) {
  st.toast = html;
  render();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { st.toast = null; render(); }, 3200);
}
const fail = e => toast(errText(e && e.message));

// ---------------------------------------------------------------- actions

async function refresh() {
  st.refreshing = true; render();
  try { st.phone = await call('device.refresh'); st.phoneErr = null; }
  catch (e) { st.phoneErr = e.message; }
  st.refreshing = false;
  render();
  if (st.phone && st.phone.root) { loadBackups(); loadCompanion(); }
  else st.comp = null;
}

function updateLine() {
  const u = st.upd;
  if (u.checking) return t('يتحقق…', 'Checking…');
  if (u.err) return errText(u.err);
  const r = u.result;
  if (!r) return st.s.autoUpdate ? t('يتحقق تلقائياً مرة باليوم', 'Checked once a day') : t('التحقق التلقائي مقفل', 'Automatic check is off');
  if (r.none) return t('للحين ما فيه إصدار منشور', 'No release published yet');
  return r.newer ? t(`فيه إصدار جديد ${LE('v' + r.latest)}`, `Version ${esc('v' + r.latest)} is out`) : t('عندك آخر إصدار ✓', 'You have the latest version ✓');
}

async function checkUpdates(force) {
  st.upd.checking = true; st.upd.err = null; render();
  try {
    const r = await call('update.check', { force });
    if (!r.skipped) st.upd.result = r;
  } catch (e) { if (force) st.upd.err = e.message; }
  st.upd.checking = false;
  render();
}

async function loadCompanion() {
  try { st.comp = await call('companion.find'); } catch (e) { st.comp = null; }
  render();
}

// Backups of the partitions the app may write: a critical backup of the Companion has none.
const flashableFiles = b => b.files.filter(f => f.partition && ALLOWED.includes(baseOf(f.partition)));

async function loadBackups() {
  try { st.backups = await call('backup.list'); } catch (e) { st.backups = []; fail(e); }
  render();
}

async function checkImage() {
  const f = st.f;
  // One check at a time: a change made while one runs is checked after it, so the page never shows the answer to an older question.
  if (f.checking) { f.again = true; return; }
  f.check = null; f.err = null;
  if (!f.src || !f.base) { render(); return; }
  f.checking = true; render();
  const args = f.src.type === 'backup' ? { source: 'backup', name: f.src.name, file: f.src.file } : { source: 'file', token: f.src.token, expected: f.expected };
  try { f.check = await call('flash.check', Object.assign(args, { base: f.base, other: f.other })); }
  catch (e) { f.err = e.message; }
  f.checking = false;
  if (f.again) { f.again = false; checkImage(); return; }
  render();
}

async function checkKernel() {
  const k = st.k;
  if (k.checking) { k.again = true; return; }
  k.check = null; k.err = null; k.checking = true; render();
  try { k.check = await call('kernel.check', { token: k.file.token, expected: k.expected }); }
  catch (e) { k.err = e.message; }
  k.checking = false;
  if (k.again) { k.again = false; if (st.k === k) checkKernel(); return; }
  render();
}

async function checkOtg() {
  const o = st.o;
  if (o.checking) { o.again = true; return; }
  o.check = null; o.err = null;
  if (!o.src || !o.base) { render(); return; }
  o.checking = true; render();
  const args = o.src.type === 'folder' ? { source: 'folder', token: o.folder.token, file: o.src.file } : { source: 'file', token: o.src.token, expected: o.expected };
  try { o.check = await call('otg.check', Object.assign(args, { base: o.base, other: o.other })); }
  catch (e) { o.err = e.message; }
  o.checking = false;
  if (o.again) { o.again = false; checkOtg(); return; }
  render();
}

function consent(el) {
  const input = root.querySelector('[data-in=typed]');
  // The name captured when the slide completed (fx.js), else the box as it is now.
  const typed = el && el.dataset.typed != null ? el.dataset.typed : input ? input.value.trim() : null;
  return { notice: !!(el && el.dataset.notice), typed };
}

// How a job ended: its result (a result with an error in it is a failure too), or the error the call gave.
function endRun(r, out, error) {
  if (error) { r.state = 'failed'; r.error = error; return; }
  r.outcome = out;
  if (out && out.backup) r.backup = out.backup;
  if (out && out.sha256) r.sha256 = out.sha256;
  if (out && out.name) r.name = out.name;
  r.state = out && out.error ? 'failed' : 'done';
  r.error = out && out.error;
}

// A job that was already running when this page was made (Android made the activity again): the app kept its steps.
let earlyEnd = null;
async function reattach() {
  let s;
  try { s = await call('run.state'); } catch (e) { return; }
  if (!s || !s.meta) return;
  const r = st.run = Object.assign({ backupFirst: st.s.backupFirst, readBack: st.s.readBack }, s.meta, { lines: s.lines || [], state: 'running', attached: true });
  if (s.total) { r.sent = s.sent; r.total = s.total; }
  if (!r.t0) r.t0 = Date.now();
  r.est = estimate(r);
  const saved = r.lines.map(l => /^backup ok (.*)$/.exec(l)).filter(Boolean).pop();
  if (saved) r.backup = saved[1].split('/').pop();
  if (s.state === 'ended') endRun(r, s.result, s.error);
  else if (earlyEnd) endRun(r, earlyEnd.result, earlyEnd.error);
  if (r.where) { st.tab = r.where; st.page = null; }
}
on('runEnd', d => {
  const r = st.run;
  // The page that started the job gets its answer from the call itself; this is for the one that came back to it.
  if (!r) { earlyEnd = d; return; }
  if (!r.attached || r.state !== 'running') return;
  endRun(r, d && d.result, d && d.error);
  render();
  if (st.phone && st.phone.root) loadBackups();
});

// Before a write: the list shown before the first write of a session (the app decides whether it is due), then what was asked for.
async function gate(kind, then) {
  let d;
  try { d = await call('preflight', { kind }); } catch (e) { fail(e); return; }
  if (!d || !d.needed) { then(); return; }
  st.sheet = { type: 'preflight', kind, data: d, then, accept: false };
  render();
}
// A picked file is copied into the app before it is checked: a big one shows how far the copy is.
on('pickCopy', d => { if (st.copying !== undefined) { st.copying = d; render(); } });
async function pick() {
  st.copying = null;
  try { return await call('pick'); } finally { st.copying = undefined; render(); }
}
on('restorePlan', d => { if (st.sheet && st.sheet.type === 'restorePlan' && !st.sheet.plan) { st.sheet.progress = d; render(); } });

// One flash at a time; steps arrive through fbsEvent('progress').
async function startRun(run, method, args, after) {
  st.sheet = null;
  // A second one started from another tab would take the first one's steps and result.
  if (st.run && st.run.state === 'running') { toast(errText('busy')); return; }
  // t0 goes with the job's record, so the Liquid Dial of a page that comes back to it keeps counting from the start.
  const meta = Object.assign({ backupFirst: st.s.backupFirst, readBack: st.s.readBack, t0: Date.now() }, run);
  const r = st.run = Object.assign({ lines: [], state: 'running' }, meta);
  // A new write on this phone takes the place of the record of the one that was stopped.
  if (['image', 'kernel', 'restore'].includes(run.kind)) st.interrupted = null;
  r.est = estimate(r);
  earlyEnd = null;
  render();
  // "run" is what this page shows for the job: the app keeps it with the steps, for a page made again while the job runs.
  try { endRun(r, await call(method, Object.assign({}, args, { run: meta })), null); }
  catch (e) { endRun(r, null, e.message || 'internal'); }
  render();
  if (after) after();
}

// The Liquid Dial counts the seconds without drawing the page again.
setInterval(() => {
  const r = st.run;
  if (!r || r.state !== 'running') return;
  const tm = root.querySelector('[data-ld=tm]'), band = root.querySelector('[data-ld=band]'), lbl = root.querySelector('[data-ld=lbl]');
  if (!tm) return;
  const e = Math.floor((Date.now() - r.t0) / 1000);
  tm.textContent = mmss(e);
  band.style.strokeDashoffset = (LD.len * (1 - Math.min(1, e / r.est))).toFixed(1);
  if (e > r.est && lbl) lbl.textContent = t('تاخذ وقت أطول من التقدير، عادي', 'Taking longer than the estimate; that is fine');
}, 1000);

on('progress', d => {
  if (!st.run || !d) return;
  st.run.lines.push(String(d.line || ''));
  const m = /^backup ok (.*)$/.exec(d.line || '');
  if (m) st.run.backup = m[1].split('/').pop();
  render();
});
on('otgProgress', d => { if (st.run && (st.run.kind === 'otg' || st.run.kind === 'sideload')) { st.run.sent = d.sent; st.run.total = d.total; render(); } });
on('otg', () => { if (st.tab === 'otg') scanOtg(); });
on('system', d => { st.systemDark = !!d.dark; applyLook(); render(); });

async function scanOtg() {
  try { st.o.devices = await call('otg.scan'); } catch (e) { st.o.devices = []; }
  if (st.o.side && !st.run && !st.o.devices.some(d => d.id === st.o.side.id)) st.o.side = null;
  if (st.o.phone && !st.o.devices.some(d => d.open)) {
    st.o.phone = null; st.o.check = null; st.o.err = 'usb-gone';
  }
  render();
}
setInterval(() => { if (st.ready && st.tab === 'otg' && !st.o.phone && !st.run) scanOtg(); }, 3000);

function resetOtgFile() { Object.assign(st.o, { src: null, folder: null, check: null, expected: '' }); }

const actions = {
  tab: el => {
    if (st.run && st.run.state === 'running' && st.run.where !== el.dataset.v) toast(t('انتظر العملية تخلص', 'Wait for it to finish'));
    st.tab = el.dataset.v; st.page = null; st.sheet = null; st.qa = false; render();
    if (st.tab === 'otg') scanOtg();
    if (st.tab === 'backup' && st.phone && st.phone.root) loadBackups();
  },
  back: () => { st.page = null; render(); },
  page: el => { st.page = el.dataset.v; render(); if (st.page === 'logs') actions.logs(); },
  link: el => call('open', { url: el.dataset.v }).catch(fail),
  refresh: () => refresh(),
  sheetClose: () => { st.sheet = null; render(); },
  // The quick action menu opens in place, so its rows can rise.
  qa: el => {
    st.qa = !st.qa;
    const q = el.closest('.qa');
    q.classList.toggle('open', st.qa);
    el.setAttribute('aria-expanded', String(st.qa));
    q.querySelectorAll('[role=menuitem]').forEach(b => { b.tabIndex = st.qa ? 0 : -1; });
    if (st.qa) { const f = q.querySelector('[role=menuitem]'); if (f) setTimeout(() => f.focus({ preventScroll: true }), 0); }
  },
  qaGo: el => {
    st.qa = false;
    const v = el.dataset.v;
    if (v === 'flashTab') actions.tab({ dataset: { v: 'flash' } });
    else if (v === 'pickFile') { actions.tab({ dataset: { v: 'flash' } }); actions.pickFile(); }
    else actions[v]();
  },
  sound: async el => {
    const on = !fx.sound;
    fx.setSound(on);
    const t0 = flip(el);
    try { st.s = await call('settings.set', { key: 'sound', value: on }); } catch (e) { fail(e); }
    fx.setSound(st.s.sound, true);
    await settle(t0);
    render();
  },

  pickSource: () => { st.sheet = { type: 'pickBackup' }; render(); },
  pickBackup: () => { st.sheet = { type: 'pickBackup' }; render(); if (!st.backups) loadBackups(); },
  pickFile: async () => {
    let r;
    try { r = await pick(); } catch (e) { fail(e); return; }
    if (!r) return;
    if (r.zip) { st.k = { file: r, expected: '', check: null }; render(); checkKernel(); return; }
    st.k = null;
    st.f.src = { type: 'file', token: r.token, name: r.name, size: r.size };
    st.f.expected = '';
    // Guessed again from every file picked, so the partition of the file before is never kept by mistake.
    st.f.base = guessBase(r.name, st.phone.targets);
    checkImage();
  },
  useBackup: el => {
    const file = el.dataset.file;
    st.sheet = null; st.k = null; st.tab = 'flash'; st.page = null;
    st.f.src = { type: 'backup', name: el.dataset.v, file };
    const part = file.replace(/\.img$/, '');
    st.f.base = baseOf(part);
    st.f.other = !!(st.phone && st.phone.slot && /_[ab]$/.test(part) && part.slice(-2) !== st.phone.slot);
    checkImage();
  },
  base: el => { st.f.base = el.dataset.v; checkImage(); },
  slot: el => { st.f.other = el.dataset.v === '1'; checkImage(); },
  flash: () => {
    const c = st.f.check;
    if (!c || !c.check.canFlash) return;
    gate(c.rollback ? 'rollback' : 'image', () => { st.sheet = { type: 'confirm', ctx: 'image', check: c }; render(); });
  },
  doFlash: el => {
    const c = st.f.check, args = Object.assign({ checkId: c.checkId }, consent(el));
    const size = st.f.src && st.f.src.size;
    startRun({ kind: 'image', where: 'flash', partition: c.partition, size, sha256: c.check.sha256, backupFirst: st.s.backupFirst && !c.rollback, rollback: !!c.rollback }, 'flash.run', args, () => { st.f.check = null; loadBackups(); });
  },
  why: el => {
    const c = { image: st.f.check, kernel: st.k && st.k.check, otg: st.o.check }[el.dataset.v];
    if (c) { st.sheet = { type: 'confirm', ctx: el.dataset.v, check: c }; render(); }
  },
  kernelClose: () => { st.k = null; render(); },
  flashKernel: () => {
    const c = st.k.check;
    if (!c || !c.check.canFlash) return;
    gate('kernel', () => { st.sheet = { type: 'confirm', ctx: 'kernel', check: c }; render(); });
  },
  doKernel: el => {
    const c = st.k.check;
    startRun({ kind: 'kernel', where: 'flash', partition: c.typed }, 'kernel.run', Object.assign({ checkId: c.checkId }, consent(el)), () => { st.k.check = null; loadBackups(); });
  },
  runClose: () => {
    const r = st.run;
    st.run = null;
    call('run.clear').catch(() => {});
    if (r && r.kind === 'image') checkImage();
    if (r && r.kind === 'kernel' && st.k) checkKernel();
    if (r && r.kind === 'otg') { checkOtg(); scanOtg(); }
    if (r && r.kind === 'sideload') { st.o.side = null; scanOtg(); }
    if (r && r.kind === 'restore') loadBackups();
    render();
  },
  restoreFrom: el => {
    st.run = null;
    call('run.clear').catch(() => {});
    const name = el.dataset.v;
    if (el.dataset.file) { actions.useBackup({ dataset: { v: name, file: el.dataset.file } }); return; }
    // The whole copy from before, with what the job wrote ticked ("*": all of it).
    if (el.dataset.all) { st.tab = 'backup'; st.bkOpen = name; st.page = null; actions.bkRestoreAll({ dataset: { v: name, pre: el.dataset.all } }); loadBackups(); return; }
    st.tab = 'backup'; st.bkOpen = name; st.sheet = { type: 'restore', name }; render(); loadBackups();
  },
  jobDismiss: () => { st.interrupted = null; call('journal.clear').catch(() => {}); render(); },
  reboot: el => call('reboot', { target: el.dataset.v || null }).catch(fail),

  bkOpen: el => { st.bkOpen = st.bkOpen === el.dataset.v ? null : el.dataset.v; render(); },
  compBackup: el => {
    st.tab = 'backup'; st.page = null;
    startRun({ kind: 'backup', where: 'backup' }, 'companion.backup', { set: el.dataset.v }, () => loadBackups());
  },
  compBundle: async () => {
    toast(t('يجهّز التقرير…', 'Making the report…'));
    try { const r = await call('companion.bundle'); toast(t(`انحفظ التقرير (الرقم و IMEI مخفية): ${LE(r.file)}`, `Report saved (serial and IMEI masked): ${esc(r.file)}`)); }
    catch (e) { fail(e); }
  },
  bkNew: () => {
    st.sheet = { type: 'newBackup' }; st.space = null; render();
    call('backup.space').then(r => { st.space = r || {}; render(); }).catch(() => { st.space = {}; render(); });
  },
  doBackup: el => startRun({ kind: 'backup', where: 'backup' }, 'backup.create', { both: el.dataset.v === '1' }, () => loadBackups()),
  bkVerify: async el => {
    const name = el.dataset.v;
    st.bk[name] = 'run'; render();
    try { const r = await call('backup.verify', { name }); st.bk[name] = r.failed.length ? { failed: r.failed } : 'ok'; st.bkRec[name] = !!r.recorded; }
    catch (e) { delete st.bk[name]; fail(e); }
    render();
  },
  bkVerifyAll: async () => {
    for (const b of (st.backups || []).filter(x => x.mine)) await actions.bkVerify({ dataset: { v: b.name } });
  },
  bkRestore: el => { st.sheet = { type: 'restore', name: el.dataset.v }; render(); },
  bkDelete: el => { st.sheet = { type: 'deleteBackup', name: el.dataset.v }; render(); },
  bkRestoreAll: async el => {
    const sh = st.sheet = { type: 'restorePlan', name: el.dataset.v, plan: null, sel: {} };
    render();
    try {
      const p = await call('restore.plan', { name: sh.name });
      // What the plan includes starts ticked; what it only offers (the other slot, vbmeta) starts unticked.
      // Putting back after a job: what the job wrote is ticked, whatever the plan would have offered.
      const pre = el.dataset.pre ? el.dataset.pre.split(',') : null;
      (p.items || []).forEach(i => { if (pre ? i.state !== 'skipped' && (pre[0] === '*' || pre.includes(i.partition)) : i.state === 'include') sh.sel[i.file] = true; });
      sh.plan = p;
    } catch (e) { sh.err = e.message; }
    if (st.sheet === sh) render();
  },
  planTick: el => { const sh = st.sheet; if (sh && sh.sel) { sh.sel[el.dataset.v] = !sh.sel[el.dataset.v]; render(); } },
  planGo: () => {
    const sh = st.sheet;
    if (!sh || !sh.plan) return;
    gate(sh.plan.rollback ? 'rollback' : 'restore', () => { st.sheet = { type: 'restoreConfirm', plan: sh.plan, sel: sh.sel }; render(); });
  },
  doRestore: () => {
    const sh = st.sheet, p = sh.plan, chosen = p.items.filter(i => i.state !== 'skipped' && sh.sel[i.file]);
    st.tab = 'backup'; st.page = null;
    startRun({ kind: 'restore', where: 'backup', name: p.name, serial: p.serial, slot: p.slot, partitions: chosen.map(i => i.partition), backupFirst: !!p.backupFirst, rollback: !!p.rollback },
      'restore.run', { planId: p.planId, files: chosen.map(i => i.file) }, () => loadBackups());
  },
  bkExport: async el => {
    if (st.exporting) return;
    st.exporting = el.dataset.v; st.exportHow = 'save'; render();
    try { const r = await call('backup.export', { name: el.dataset.v }); toast(r && r.saved ? M.exportDone(r.files) : M.exportNone()); }
    catch (e) { fail(e); }
    st.exporting = null; render();
  },
  bkShare: async el => {
    if (st.exporting) return;
    st.exporting = el.dataset.v; st.exportHow = 'share'; render();
    // The system's share sheet opens once the file is made and its hashes are checked.
    try { await call('backup.share', { name: el.dataset.v }); }
    catch (e) { fail(e); }
    st.exporting = null; render();
  },
  supportShare: () => call('logs.share').catch(fail),
  supportArchive: async () => {
    try { const r = await call('logs.export'); toast(r && r.saved ? M.supportDone() : M.logNotSaved()); }
    catch (e) { fail(e); }
  },
  pfAccept: () => { if (st.sheet) { st.sheet.accept = !st.sheet.accept; render(); } },
  pfBackup: () => { st.sheet = null; st.tab = 'backup'; st.page = null; actions.bkNew(); },
  pfGo: async () => {
    const sh = st.sheet;
    if (!sh || sh.type !== 'preflight' || sh.going) return;
    sh.going = true;
    try { await call('preflight.ack', { kind: sh.kind, accept: sh.accept }); }
    catch (e) { sh.going = false; fail(e); return; }
    st.sheet = null; render();
    sh.then();
  },
  sideOpen: el => { st.o.side = { id: el.dataset.v, name: el.dataset.name, file: null }; st.o.err = null; render(); },
  sideClose: () => { st.o.side = null; render(); scanOtg(); },
  sidePick: async () => {
    let r;
    try { r = await pick(); } catch (e) { fail(e); return; }
    if (!r || !st.o.side) return;
    if (!r.zip) { toast(M.sideNotZip()); return; }
    st.o.side.file = r; render();
  },
  sideSend: () => {
    const s = st.o.side;
    if (!s || !s.file) return;
    gate('sideload', () => { st.sheet = { type: 'sideConfirm', file: s.file }; render(); });
  },
  doSide: () => {
    const s = st.o.side;
    startRun({ kind: 'sideload', where: 'otg', name: s.file.name, sent: 0, total: s.file.size }, 'sideload.run', { id: s.id, token: s.file.token });
  },
  doDelete: async el => {
    st.sheet = null;
    try { await call('backup.delete', { name: el.dataset.v }); toast(t('انحذفت النسخة', 'Backup deleted')); }
    catch (e) { fail(e); }
    st.bkOpen = null;
    loadBackups();
  },

  otgConnect: async el => {
    if (st.o.connecting) return;
    st.o.connecting = el.dataset.v; st.o.err = null; render();
    try { st.o.phone = await call('otg.connect', { id: el.dataset.v }); st.o.id = el.dataset.v; resetOtgFile(); st.o.base = null; }
    catch (e) { st.o.err = e.message; }
    st.o.connecting = false;
    render();
  },
  otgClose: async () => { await call('otg.close').catch(() => {}); st.o.phone = null; resetOtgFile(); scanOtg(); },
  otgFolder: async () => {
    let r;
    try { r = await call('pickFolder'); } catch (e) { fail(e); return; }
    if (!r) return;
    st.o.folder = r; st.o.src = null; st.o.check = null; render();
  },
  otgPickFile: async () => {
    let r;
    try { r = await pick(); } catch (e) { fail(e); return; }
    if (!r) return;
    if (r.zip) { st.sheet = { type: 'message', kind: 'info', color: 'notice', html: M.otgZip() }; render(); return; }
    st.o.folder = null; st.o.src = { type: 'file', token: r.token, name: r.name, size: r.size }; st.o.expected = '';
    st.o.base = guessBase(r.name, st.o.phone.targets, true);
    checkOtg();
  },
  otgFile: el => {
    const file = el.dataset.v, part = file.replace(/\.img$/, '');
    st.o.src = { type: 'folder', file, name: file };
    st.o.base = baseOf(part);
    st.o.other = !!(st.o.phone.slot && /_[ab]$/.test(part) && part.slice(-2) !== st.o.phone.slot);
    checkOtg();
  },
  otgBase: el => { st.o.base = el.dataset.v; checkOtg(); },
  otgSlot: el => { st.o.other = el.dataset.v === '1'; checkOtg(); },
  otgFlash: () => {
    const c = st.o.check;
    if (!c || !c.check.canFlash || c.tooBigForDownload) return;
    gate('otg', () => { st.sheet = { type: 'confirm', ctx: 'otg', check: c }; render(); });
  },
  doOtg: el => {
    const c = st.o.check;
    startRun({ kind: 'otg', where: 'otg', partition: c.partition, sent: 0, total: c.size, serial: st.o.phone.serial, sha256: c.check.sha256 }, 'otg.flash', Object.assign({ checkId: c.checkId }, consent(el)), () => { st.o.check = null; });
  },
  otgCancel: async () => {
    const r = st.run;
    if (!r || (r.kind !== 'otg' && r.kind !== 'sideload') || r.state !== 'running' || r.cancelling) return;
    r.cancelling = true; render();
    try {
      const x = await call('otg.cancel');
      if (!x || !x.cancelled) { r.cancelling = false; if (r.state === 'running') toast(M.cancelTooLate()); }
    } catch (e) { r.cancelling = false; fail(e); }
  },
  otgReboot: async el => {
    try { const r = await call('otg.reboot', { target: el.dataset.v || null }); toast(r && r.answered === false ? M.rebootSilent() : t('انرسل أمر التشغيل', 'Restart sent')); }
    catch (e) { fail(e); }
    st.run = null; st.o.phone = null; resetOtgFile(); scanOtg();
    call('run.clear').catch(() => {});
  },

  set: async el => {
    const key = el.dataset.k, value = key === 'minBattery' ? +el.dataset.v : el.dataset.v;
    const t0 = moveNow(el);
    try { st.s = await call('settings.set', { key, value }); } catch (e) { fail(e); }
    await settle(t0);
    applyLook(); render();
  },
  toggle: async el => {
    const key = el.dataset.k;
    if (key === 'dev' && !st.s.dev) { st.sheet = { type: 'dev' }; render(); return; }
    const t0 = flip(el);
    try { st.s = await call('settings.set', { key, value: !st.s[key] }); } catch (e) { fail(e); }
    await settle(t0);
    recheck(); render();
  },
  devOn: async () => {
    st.sheet = null;
    try { st.s = await call('settings.set', { key: 'dev', value: true }); } catch (e) { fail(e); }
    recheck(); render();
  },
  updCheck: () => checkUpdates(true),
  updHide: () => { st.upd.hidden = true; render(); },
  logs: async () => { try { st.logs = await call('logs'); } catch (e) { st.logs = []; } render(); },
  saveLogs: async () => {
    try { const r = await call('logs.save'); toast(r && r.saved ? M.logSaved() : M.logNotSaved()); }
    catch (e) { fail(e); }
  },
  // The device page as plain lines, for a support message.
  copyDevice: () => {
    const p = st.phone;
    if (!p) return;
    const lines = [['Fastboot Studio Mobile', 'v' + st.version], [t('الموديل', 'Model'), p.name && p.name !== p.model ? `${p.name} (${p.model})` : p.model], [t('الاسم الرمزي', 'Codename'), p.codename], [t('المنتج', 'Product'), p.product],
      [t('المعالج', 'Chip'), [p.vendor, p.platform, p.abi].filter(Boolean).join(' · ')], [t('أندرويد', 'Android'), `${p.android || '?'} (SDK ${p.sdk || '?'})`], [t('التصحيح الأمني', 'Security patch'), p.patch],
      [t('السلوت', 'Slot'), [p.slot || t('بدون', 'none'), p.ab ? 'A/B' : null, p.dynamic ? 'dynamic' : null].filter(Boolean).join(' · ')], [t('الكيرنل', 'Kernel'), p.kernel], ['KMI', p.kmi],
      [t('البوت لودر', 'Bootloader'), p.unlocked === true ? t('مفتوح', 'Unlocked') : p.unlocked === false ? t('مقفل', 'Locked') : t('غير معروف', 'Unknown')], ['AVB', p.avb], ['SELinux', p.selinux],
      [t('الروت', 'Root'), p.root ? (p.rootManager || t('متاح', 'Granted')) : t('بدون روت', 'No root')], [t('الأقسام', 'Partitions'), (p.targets || []).join(', ')]];
    call('copy', { text: lines.filter(l => l[1]).map(l => l[0] + ': ' + l[1]).join('\n') }).then(() => toast(M.detailsCopied())).catch(fail);
  },
  copyLogs: () => call('copy', { text: st.logs.join('\n'), log: true }).then(() => toast(t('انسخ السجل، والأرقام التسلسلية مخفية', 'Log copied, serials masked'))).catch(fail),
};

// A switch or a segmented thumb moves at once, and the page is drawn again once it has arrived.
function flip(el) {
  if (el && el.classList.contains('sw')) {
    const on = !el.classList.contains('on');
    el.classList.toggle('on', on);
    el.setAttribute('aria-checked', String(on));
  }
  return Date.now();
}
function moveNow(el) {
  const g = el && el.closest('.segc');
  if (g) {
    g.style.setProperty('--i', el.dataset.j);
    g.querySelectorAll('[role=radio]').forEach(b => { const a = b === el; b.classList.toggle('on', a); b.setAttribute('aria-checked', String(a)); });
  } else flip(el);
  return Date.now();
}
const settle = t0 => new Promise(r => setTimeout(r, fx.rm() ? 0 : Math.max(0, 260 - (Date.now() - t0))));

// Slide to Confirm reached the end: run what its button used to.
window.fbsSlideDone = s => {
  const f = actions[s.dataset.go];
  if (f && st.sheet) f(s);
};

// Developer mode changes what a check allows: checked again so the page never shows an old verdict.
function recheck() {
  if (st.f.check) checkImage();
  if (st.k && st.k.check) checkKernel();
  if (st.o.check) checkOtg();
}

root.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  if (!st.sheet) pressed = focusKey(el);
  const f = actions[el.dataset.act];
  if (f) f(el);
});
root.addEventListener('input', e => {
  const el = e.target, k = el.dataset && el.dataset.in;
  if (k === 'typed') {
    if (st.sheet) setGo(el.value.trim() !== st.sheet.check.typed);
  } else if (k === 'fexp') st.f.expected = el.value.trim();
  else if (k === 'kexp') st.k.expected = el.value.trim();
  else if (k === 'oexp') st.o.expected = el.value.trim();
});
root.addEventListener('change', e => {
  const k = e.target.dataset && e.target.dataset.in;
  if (k === 'fexp') checkImage();
  else if (k === 'kexp') checkKernel();
  else if (k === 'oexp') checkOtg();
});

// The phone's back button: a sheet, then a page, then the Device tab, then out of the app.
window.fbsBack = () => {
  if (st.qa) { st.qa = false; render(); return true; }
  if (st.sheet) { st.sheet = null; render(); return true; }
  if (st.run && st.run.state === 'running') { toast(t('لا تقفل التطبيق قبل ما تخلص العملية', 'Do not close the app until it finishes')); return true; }
  if (st.page) { st.page = null; render(); return true; }
  if (st.tab === 'flash' && st.k) { st.k = null; render(); return true; }
  if (st.tab !== 'device') { st.tab = 'device'; render(); return true; }
  return false;
};

async function start() {
  try {
    const i = await call('init');
    st.s = i.settings; fx.setSound(st.s.sound, true); st.systemDark = i.systemDark; st.version = i.version || st.version; st.backupRoot = i.backupRoot || st.backupRoot; st.interrupted = i.interrupted || null;
  } catch (e) { console.error(e); }
  await reattach();
  st.ready = true;
  applyLook();
  render();
  refresh();
  checkUpdates(false);
}

if (window.fbsNative) start();
else {
  // In a desktop browser: a pretend phone (demo.js is not packed into the app).
  const s = document.createElement('script');
  s.src = 'demo.js';
  s.onload = start;
  document.head.appendChild(s);
}
