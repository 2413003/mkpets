import { requestUrl, PRICE, SHARE, SECOND, FOR, KIND, SERVICE, OOH, POISON, WARDEN, VETS, AREAS } from './data.js';
const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const img = f => `assets/img/${f}.webp`, tel = p => 'tel:' + p.replace(/\D/g, '');
const X = '6456505557545457240611070f0d0a030c05094a05074a110f';          // the MK contact address, scrambled so spam bots can't read it
const address = () => { const b = X.match(/../g).map(h => parseInt(h, 16)); return String.fromCharCode(...b.slice(1).map(c => c ^ b[0])); };

/* ---------- what this device remembers: the pet, and who and where you are ---------- */
let me = { kind: 'dog', pets: {}, area: '', who: '', phone: '', email: '' };
try { me = { ...me, ...JSON.parse(localStorage.mkpets || '{}') }; } catch (e) {}
if (!KIND[me.kind]) me.kind = 'dog';
const save = () => { try { localStorage.mkpets = JSON.stringify(me); } catch (e) {} };
const pet = () => me.pets[me.kind] ||= { name: '' };
const called = () => pet().name.trim() || KIND[me.kind].a;
const many = () => /\s(and|&|\+)\s|&|,/i.test(pet().name.trim());
const heads = () => many() ? pet().name.split(/\s(?:and|&|\+)\s|[&,]/i).filter(x => x.trim()).length || 1 : 1;                      // how many pets are named on the bowl
const money = n => '£' + (n % 1 ? n.toFixed(2) : n.toLocaleString('en-GB'));

/* ---------- the pet and its bowl ---------- */
const name = $('#name'), pic = $('#pic'), face = $('#pet'), wink = $('#blink'), pen = document.createElement('canvas').getContext('2d');
const wide = (t, w = 700) => { pen.font = `${w} 100px Sora`; return pen.measureText(t).width - t.length * 4.5; };
function fit() {                                                            // the biggest lettering that fits the front of the bowl
  const t = name.value || name.placeholder, W = 58, s = Math.min(11.4, W / wide(t) * 100);
  pic.style.setProperty('--fs', s.toFixed(2) + 'cqw'); pic.style.setProperty('--cx', (50 - wide(t) * s / 100 / 62 * 50 - 1.6).toFixed(1) + '%');
}
function words() {
  $('#who').textContent = called(); $('#do').textContent = many() ? 'do' : 'does'; fit();
}
function hop() { pic.classList.remove('pop'); void pic.offsetWidth; pic.classList.add('pop'); }
face.onclick = hop;
function show(pop) {
  const k = me.kind, K = KIND[k];
  pic.style.setProperty('--lift', -(K.up || 4) + 'px');
  document.documentElement.style.setProperty('--pet', K.c); $('meta[name=theme-color]').content = K.c;
  wink.hidden = true; wink.src = img(k + '-blink'); wink.onload = () => { wink.hidden = false; }; wink.onerror = () => { wink.hidden = true; };
  if (!face.src.endsWith(img(k))) face.src = img(k);
  face.alt = K.alt; name.value = pet().name; name.placeholder = K.a.replace('your', 'Your') + '’s name';
  if (pop) hop();
  $('#offer').textContent = k === 'dog' ? `${money(PRICE)} a walk, visit or puppy class.` : `${money(PRICE)} a visit, any day of the year.`;
  words(); tiles();
}
$('#kinds').insertAdjacentHTML('beforeend', Object.entries(KIND).map(([k, v]) =>
  `<label><input type="radio" name="kind" value="${k}"${k === me.kind ? ' checked' : ''}><i style="--c:${v.c};background-image:url(${img(k + '-face')})"></i>${v.n}</label>`).join(''));
$('#kinds').onchange = e => { me.kind = e.target.value; save(); show(true); };
name.oninput = () => { pet().name = name.value; save(); words(); };
name.onkeydown = e => { if (e.key === 'Enter') { name.blur(); $('#grid').scrollIntoView({ behavior: 'smooth', block: 'start' }); } };
document.fonts?.load('700 100px Sora').then(fit); document.fonts?.ready.then(fit);

/* ---------- where each £13 goes ---------- */
$$('[data-price]').forEach(e => { e.textContent = money({ all: PRICE, share: SHARE, us: PRICE - SHARE }[e.dataset.price]); });
$('#coins').innerHTML = Array.from({ length: Math.round(PRICE) }, (_, i) => `<i${i < SHARE ? '' : ' class="us"'}></i>`).join('');
$('#coins').parentNode.style.cssText = `--n:${Math.round(PRICE)};--a:${SHARE};--b:${PRICE - SHARE}`;

/* ---------- the services for that pet ---------- */
const line = (s, k = me.kind) => typeof s === 'string' ? s : s[k];
function tiles() {
  const L = FOR[me.kind], N = L.length, X = (4 - (N + 1) % 4) % 4;                                                                     // X tiles go double so that whole rows are filled, 2 across on a phone and 4 on a desktop
  $('#grid').innerHTML = L.map((id, i) => {
    const s = SERVICE[id], w = i === 0 || (i === N - 1 && N % 2 === 0) ? ' wide' : i >= N - X ? ' wider' : '';
    return `<a class="tile${w}${s.dark ? ' dark' : ''}" href="#${id}" style="--c:${s.c}"><div><h2>${s.n}</h2><p>${line(s.s)}</p>${s.u ? `<em>${money(PRICE)} <small>${s.u}</small></em>` : ''}</div><img src="${img(me.kind + '-' + id)}" width="640" height="640" alt="" loading="lazy" decoding="async"></a>`;
  }).join('');
}

/* ---------- the sheet ---------- */
const sheet = $('#sheet'), CROSS = '<button class="x" type="button" aria-label="Close"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15"/></svg></button>';
let inPage = false;
const head = (title, id, s) => `<div class="sh${s.dark ? ' dark' : ''}" style="--c:${s.c}"><h2 id="st" tabindex="-1" autofocus>${esc(title)}</h2>${id ? `<img src="${img(id)}" width="640" height="640" alt="">` : ''}${CROSS}</div>`;
const chips = (id, o, t, v = []) => `<div class="chips${o.length === 7 ? ' days' : ''}">${o.map(x => `<label><input type="${t === 'one' ? 'radio' : 'checkbox'}" name="${id}" value="${esc(x)}"${v.includes(x) ? ' checked' : ''}><span>${esc(x)}</span></label>`).join('')}</div>`;
const iso = (d = 0) => { const t = new Date(); t.setDate(t.getDate() + d); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
const areas = v => `<option value="">Choose</option>${Object.keys(AREAS).map(a => `<option${a === v ? ' selected' : ''}>${esc(a)}</option>`).join('')}<option${v === 'Somewhere else' ? ' selected' : ''}>Somewhere else</option>`;
const WHO = [{ id: 'area', t: 'area', q: 'Where are you?' }, { id: 'note', t: 'long', q: 'Anything we should know?', p: 'Medicine, nerves, other pets', opt: true }, { id: 'who', t: 'text', q: 'Your name', auto: 'name' }];
const REACH = requestUrl ? [{ id: 'email', t: 'email', q: 'Email', auto: 'email' }] : [];
const PHONE = { id: 'phone', t: 'tel', q: 'Phone', auto: 'tel', opt: true };
const ASK = { id: 'type', t: 'text', q: 'What kind of pet?', p: 'Guinea pig, parrot, tortoise', only: 'other', pet: true };
const JOIN = { n: 'Work with us', c: '#f3f3f0', f: [
  { id: 'do', t: 'many', q: 'What do you do?', k: 'I can', o: ['Walk dogs', 'Visit pets', 'Teach puppies'] }, { id: 'area', t: 'area', q: 'Where are you based?' },
  { id: 'ins', t: 'one', q: 'Are you insured?', k: 'Insured', o: ['Yes', 'Not yet'] }, { id: 'dbs', t: 'one', q: 'Do you have a DBS check?', k: 'DBS check', o: ['Yes', 'Not yet'] },
  { id: 'note', t: 'long', q: 'Your experience with animals', opt: true }, { id: 'who', t: 'text', q: 'Your name', auto: 'name' }, ...REACH, PHONE] };

function field(f) {
  const v = f.pet ? pet()[f.id] : me[f.id], o = Array.isArray(f.o) ? f.o : f.o?.[me.kind], req = f.opt ? ' <small>Optional</small>' : '', a = `class="in" id="f-${f.id}" name="${f.id}"`;
  if (o) return `<fieldset class="f" data-f="${f.id}"${f.when ? ' hidden' : ''}><legend>${f.q}</legend>${chips(f.id, o, f.t, v ? [v] : [])}${f.tip ? '<p class="tip" hidden></p>' : ''}<p class="err" role="alert" hidden></p></fieldset>`;
  const c = f.t === 'area' ? `<select ${a}>${areas(v)}</select>` : f.t === 'long' ? `<textarea ${a} rows="2" maxlength="600" placeholder="${f.p || ''}"></textarea>`
    : `<input ${a} type="${f.t}"${/date|time/.test(f.t) ? ' required' : ''}${f.t === 'date' ? ` min="${iso()}"` : ''} placeholder="${f.p || ''}" maxlength="120"${f.auto ? ` autocomplete="${f.auto}"` : ''} value="${esc(v || '')}">`;
  return `<div class="f" data-f="${f.id}"><label for="f-${f.id}">${f.q}${req}</label>${c}<p class="err" role="alert" hidden></p></div>`;
}
let F = [], id = '';
function form(which) {
  id = which; const join = id === 'join', s = join ? JOIN : SERVICE[id];
  F = join ? JOIN.f : [ASK, ...s.f, ...WHO, ...REACH, PHONE].filter(f => !f.only || f.only === me.kind);
  const pair = F.some(f => f.id === 'from'), out = [];
  F.forEach(f => { if (pair && f.id === 'from') out.push(`<div class="two">${field(f)}${field(F.find(x => x.after === 'from'))}</div>`); else if (!(pair && f.after)) out.push(field(f)); });
  sheet.innerHTML = head(join ? s.n : `${s.v} ${called()}`, join ? 'dog-walk' : me.kind + '-' + id, s) +
    `<form class="body" id="form" novalidate>${out.join('')}</form>` + (join ? '<div class="bar"><button class="btn" form="form">Send</button><p>We’ll reply by email.</p></div>'
      : '<div class="bar sum"><div id="cost" aria-live="polite"></div><button class="btn" form="form">Send request</button><p>Nothing’s booked until you’ve met us.</p></div>');
  const form = $('#form');
  form.oninput = e => { const n = e.target.name, w = e.target.closest('.f'); w?.classList.remove('bad'); $('.err', w)?.setAttribute('hidden', ''); react(); keep(n); };
  form.onsubmit = e => { e.preventDefault(); send(); };
  react();
}
const got = n => { const e = $$(`#form [name="${n}"]`); if (!e.length) return ''; return /radio|checkbox/.test(e[0].type) ? e.filter(i => i.checked).map(i => i.value).join(', ') : e[0].value.trim(); };
function react() { for (const f of F) { const w = $(`#form [data-f="${f.id}"]`); if (f.when) w.hidden = got(f.when[0]) !== f.when[1]; if (f.alt) $('label', w).textContent = got(f.alt[0]) === f.alt[1] ? f.alt[2] : f.q; if (f.after) $('input', w).min = got(f.after) || iso();
  if (f.tip) { const p = $('.tip', w), t = f.tip[got(f.id)]; p.hidden = !t; p.textContent = t || ''; }
  if (f.not) $$('input', w).forEach(i => { const off = got(f.not[0]) === f.not[1] && f.not[2].includes(i.value); i.parentNode.hidden = off; if (off) i.checked = false; }); }
  const c = $('#cost'); if (c) { const [a, b] = cost(); c.innerHTML = `<b>${a}</b>${b ? `<span>${b}</span>` : ''}`; } }
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : w.endsWith('s') ? 'es' : 's'}`;
function cost() {                                                            // what the request comes to so far, and what that is made of
  if (id === 'walk') { const d = got('days').split(', ').filter(Boolean).length, n = heads(), each = PRICE * (1 + (n - 1) * SECOND), dogs = n > 1 ? plural(n, 'dog') : ''; return d ? [money(d * each) + ' a week', [plural(d, 'walk'), dogs].filter(Boolean).join(', ')] : [money(each) + ' a walk', dogs]; }
  if (id === 'train') return [money(PRICE * CLASSES), plural(CLASSES, 'class')];
  const v = +got('visits'), a = got('from'), b = got('to'), n = v && a && b >= a ? v * (Math.round((new Date(b) - new Date(a)) / 864e5) + 1) : 0;
  return n ? [money(n * PRICE), plural(n, 'visit')] : [money(PRICE) + ' a visit', ''];
}
function keep(n) { const f = F.find(x => x.id === n); if (f?.pet) pet()[n] = got(n); else if (['area', 'who', 'phone', 'email'].includes(n)) me[n] = got(n); save(); }
const nice = d => new Date(d + 'T12:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(',', '');
const CLASSES = 6, NEED = { date: 'Pick a day.', time: 'Pick a time.', area: 'Choose your area.', email: 'Add your email address.' };
function send() {
  let first;
  for (const f of F) {
    const w = $(`#form [data-f="${f.id}"]`), v = got(f.id); let m = '';
    if (w.hidden) continue;
    if (!v) m = f.opt ? '' : f.o ? (f.t === 'one' ? 'Pick one.' : 'Pick at least one.') : NEED[f.t] || (f.id === 'who' ? 'Add your name.' : 'Fill this in.');
    else if (f.t === 'date' && v < iso()) m = 'That day has passed.';
    else if (f.after && v < got(f.after)) m = 'This is before the first one.';
    else if (f.t === 'email' && !/^\S+@\S+\.\S+$/.test(v)) m = 'Check your email address.';
    w.classList.toggle('bad', !!m); const p = $('.err', w); p.hidden = !m; p.textContent = m; if (m && !first) first = w;
  }
  if (first) { const e = $('input,select,textarea', first); first.scrollIntoView({ block: 'center' }); e.focus({ preventScroll: true }); return; }
  const join = id === 'join', s = SERVICE[id], n = pet().name.trim(), k = me.kind, kind = k === 'other' ? got('type').toLowerCase() : k, big = got('size').toLowerCase();
  const what = n ? `${n} (${big ? big + ' ' : ''}${kind})` : `my ${big ? big + ' ' : ''}${kind}`;
  const say = F.filter(f => !['type', 'size', 'who', 'phone', 'email', 'note'].includes(f.id) && !$(`#form [data-f="${f.id}"]`).hidden).map(f => {
    const q = f.id === 'area' ? 'Area' : f.alt && got(f.alt[0]) === f.alt[1] ? f.alt[2] : f.k || f.q; let v = got(f.id); if (f.t === 'date') v = nice(v); return `${q.replace(/\?$/, '')}: ${v}`; });
  if (!join) say.push('Price: ' + cost()[0] + (cost()[1] ? ` (${cost()[1]})` : ''));
  const body = ['Hi MK Pets,', '', join ? 'I’d like to work with MK Pets.' : `I’d like ${s.e} for ${what}.`, '', ...say, ...(got('note') ? [(join ? 'Experience: ' : 'Good to know: ') + got('note')] : []), '', got('who'), got('phone')].join('\n').trim();
  const subject = join ? `MK Pets: work with us (${got('who')})` : `MK Pets: ${s.n.toLowerCase()} for ${n || KIND[k].a.replace('your', 'my')}`;
  requestUrl ? post(subject, body) : mail(subject, body);
}
function finish(title, inner) {
  const s = id === 'join' ? JOIN : SERVICE[id];
  sheet.innerHTML = head(id === 'join' ? s.n : `${s.v} ${called()}`, id === 'join' ? 'dog-walk' : me.kind + '-' + id, s) + `<div class="body"><div class="done" role="status"><h3>${title}</h3>${inner}</div></div>`;
}
function mail(subject, body) {
  const to = `mailto:${address()}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  finish('Now press send in your email app.', `<a class="btn" id="again" href="${esc(to)}">Open my email app</a><p>Didn’t open? <button class="link" type="button" id="copy">Copy your request</button> and email it to <a href="mailto:${esc(address())}">${esc(address())}</a>.</p><pre>${esc(body)}</pre>`);
  $('#copy').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(body); } catch (x) { const t = document.createElement('textarea'); t.value = body; $('.done').append(t); t.select(); document.execCommand('copy'); t.remove(); } b.textContent = 'Copied'; };
  $('#again').click();
}
async function post(subject, body) {
  const b = $('.bar .btn'), t = b.textContent; b.disabled = true; b.textContent = 'Sending';
  try {
    const r = await fetch(requestUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ subject, email: got('email'), message: body }), signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw 0; finish('Sent.', '<p>We’ll reply by email.</p>');
  } catch (e) { b.disabled = false; b.textContent = t; mail(subject, body); }
}

/* ---------- vets, and who to call right now ---------- */
function easter(y) { const a = y % 19, b = y / 100 | 0, c = y % 100, d = b / 4 | 0, e = b % 4, f = (b + 8) / 25 | 0, g = (b - f + 1) / 3 | 0, h = (19 * a + b - d - g + 15) % 30, i = c / 4 | 0, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = (a + 11 * h + 22 * l) / 451 | 0, n = h + l - 7 * m + 114; return Date.UTC(y, (n / 31 | 0) - 1, n % 31 + 1); }
export function bankHoliday(y, m, d) {                                       // England: m is 1 to 12
  const D = 864e5, u = (a, b) => Date.UTC(y, a - 1, b), dow = t => new Date(t).getUTCDay(), t = u(m, d), E = easter(y), mon = (a, b) => { let x = u(a, b); while (dow(x) !== 1) x += D; return x; }, back = (a, b) => { let x = u(a, b); while (dow(x) !== 1) x -= D; return x; };
  const off = [E - 2 * D, E + D, mon(5, 1), back(5, 31), back(8, 31)]; let n = u(1, 1); while ([0, 6].includes(dow(n))) n += D; off.push(n);
  const c = dow(u(12, 25)); off.push(u(12, 25), u(12, 26)); if (c === 6) off.push(u(12, 27), u(12, 28)); if (c === 5) off.push(u(12, 28)); if (c === 0) off.push(u(12, 27));
  return off.includes(t);
}
export function vetsNowOpen(now = new Date()) {                              // nights, weekends and bank holidays, on Milton Keynes time
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'short', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23' }).formatToParts(now).map(x => [x.type, x.value])), h = +p.hour;
  if (p.weekday === 'Sun' || bankHoliday(+p.year, +p.month, +p.day)) return true;
  return p.weekday === 'Sat' ? h < 8 || h >= 12 : h < 8 || h >= 19;
}
function vets() {
  id = 'vets'; const s = SERVICE.vets, open = vetsNowOpen(), call = p => `<a class="call" href="${tel(p)}">Call ${p}</a>`;
  sheet.innerHTML = head('Vets', me.kind + '-vets', s) + `<div class="body">
    ${open ? `<div class="now"><b>Emergency? ${OOH.n} is open.</b><p>${OOH.w}. Call before you set off.</p>${call(OOH.p)}</div>`
      : `<div class="now day"><b>Emergency? Call your own vet.</b><p>No vet yet? Call the nearest one below.</p><p>From ${sat() ? 'midday' : '7pm'}, call ${OOH.n} on <a href="${tel(OOH.p)}">${OOH.p}</a>.</p></div>`}
    <div class="f" id="near"><label for="f-near">Nearest to</label><select class="in" id="f-near">${areas(me.area)}</select><ul class="rows" id="list" style="margin-top:14px"></ul></div>
    <div><h3>Eaten something bad?</h3><ul class="rows" style="margin-top:12px"><li><b>${POISON.n}</b><p>24 hours. ${POISON.cost}.</p><a class="tel" href="${tel(POISON.p)}">${POISON.p}</a></li></ul></div>
    <div><h3>Lost or found a dog?</h3><ul class="rows" style="margin-top:12px"><li><b>Found one</b><p>The council’s dog warden collects, day and night.</p><a class="tel" href="${tel(WARDEN.found)}">${WARDEN.found}</a></li><li><b>Lost yours</b><p>See the dogs found in MK.</p><a class="tel" href="${WARDEN.lost}" target="_blank" rel="noopener">Lost Dogs UK</a></li></ul></div></div>`;
  const list = all => {
    const c = AREAS[me.area], L = VETS.map(v => ({ ...v, d: c ? Math.hypot(v.c[0] - c[0], v.c[1] - c[1]) / 1609 : 0 })); if (c) L.sort((a, b) => a.d - b.d); else L.sort((a, b) => a.a.localeCompare(b.a));
    $('#list').innerHTML = (all ? L : L.slice(0, 4)).map(v => `<li><b>${esc(v.n)}</b><p><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v.n + ' ' + v.z)}" target="_blank" rel="noopener">${esc(v.a)}</a>${v.i ? ', ' + esc(v.i) : ''}</p><a class="tel" href="${tel(v.p)}">${v.p}</a></li>`).join('') + (all ? '' : `<li style="border:0"><button class="link" type="button" id="all" style="min-height:44px;text-align:left">Show all ${L.length}</button></li>`);
    const b = $('#all'); if (b) b.onclick = () => list(true);
  };
  $('#f-near').onchange = e => { me.area = e.target.value; save(); list(); }; list();
}
const sat = () => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'short' }).format(new Date()) === 'Sat';

/* ---------- opening and closing: each service has its own address, such as #walk ---------- */
function route() {
  const h = location.hash.slice(1);
  if (h === 'vets') vets(); else if (h === 'join' || (SERVICE[h]?.f && FOR[me.kind].includes(h))) form(h);
  else { if (sheet.open) sheet.close(); return; }
  if (!sheet.open) sheet.showModal(); $('.body', sheet).scrollTop = 0; document.documentElement.style.overflow = 'hidden';
}
function shut() { if (sheet.open) sheet.close(); }
sheet.addEventListener('close', () => { document.documentElement.style.overflow = ''; if (location.hash.length > 1) { if (inPage) { inPage = false; history.back(); } else history.replaceState(null, '', location.pathname + location.search); } });
sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('.x')) shut(); });
document.addEventListener('click', e => { const a = e.target.closest?.('a[href^="#"]'); if (a && !a.hasAttribute('data-contact') && a.hash.length > 1) { inPage = true; if (a.hash === location.hash) route(); } });
addEventListener('hashchange', route);
$$('[data-contact]').forEach(a => { a.href = 'mailto:' + address(); });

function start(d) {                                                          // d: what was typed, when a preview of this page refreshes itself
  if (d.me) { me = d.me; $(`#kinds [value="${me.kind}"]`).checked = true; }
  show(); route();
  if (d.form && $('#form')) { for (const [n, v] of d.form) for (const e of $$(`#form [name="${n}"]`)) if (/radio|checkbox/.test(e.type)) e.checked ||= e.value === v; else e.value = v; react(); }
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ me, form: $('#form') ? [...new FormData($('#form'))] : null }));
hot?.ready ? hot.ready(d => start(d || {})) : start({});
addEventListener('load', () => setTimeout(() => Object.keys(KIND).forEach(k => { new Image().src = img(k); }), 1200));
