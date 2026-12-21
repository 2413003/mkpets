import { FOR, KIND, SERVICE, OOH, POISON, WARDEN, VETS, AREAS, PRICE, SHARE } from './data.js';
import { $, $$, esc, tel, money, address, chips, group, input, select, picked, value, wrong, check, PHONE, busy } from './kit.js';
import { call } from './api.js';
import { setup, book, booking, pill, where, PRIVACY } from './book.js';
const img = f => `assets/img/${f}.webp`;

/* ---------- what this device remembers: the pet, and who and where you are ---------- */
let me = { kind: 'dog', pets: {}, area: '', who: '', phone: '', address: '', keys: [] };          // keys: the private links of bookings made here
try { me = { ...me, ...JSON.parse(localStorage.mkpets || '{}') }; } catch (e) {}
if (!KIND[me.kind]) me.kind = 'dog';
const save = () => { try { localStorage.mkpets = JSON.stringify(me); } catch (e) {} };
const pet = () => me.pets[me.kind] ||= { name: '' };
const called = () => pet().name.trim() || KIND[me.kind].a;
const many = () => /\s(and|&|\+)\s|&|,/i.test(pet().name.trim());
const heads = () => many() ? pet().name.split(/\s(?:and|&|\+)\s|[&,]/i).filter(x => x.trim()).length || 1 : 1;                      // how many pets are named on the bowl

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
  words(); tiles();
}
$('#kinds').insertAdjacentHTML('beforeend', Object.entries(KIND).map(([k, v]) =>
  `<label><input type="radio" name="kind" value="${k}"${k === me.kind ? ' checked' : ''}><i style="--c:${v.c};background-image:url(${img(k + '-face')})"></i>${v.n}</label>`).join(''));
$('#kinds').onchange = e => { me.kind = e.target.value; save(); show(true); };
name.oninput = () => { pet().name = name.value; save(); words(); };
name.onkeydown = e => { if (e.key === 'Enter') { name.blur(); $('#grid').scrollIntoView({ behavior: 'smooth', block: 'start' }); } };
document.fonts?.load('700 100px Sora').then(fit); document.fonts?.ready.then(fit);

/* ---------- the services for that pet ---------- */
const line = (s, k = me.kind) => typeof s === 'string' ? s : s[k];
function tiles() {
  const L = FOR[me.kind], N = L.length, X = (4 - (N + 1) % 4) % 4;                                                                     // X tiles go double so that whole rows are filled, 2 across on a phone and 4 on a desktop
  $('#grid').innerHTML = L.map((id, i) => {
    const s = SERVICE[id], w = i === 0 || (i === N - 1 && N % 2 === 0) ? ' wide' : i >= N - X ? ' wider' : '';
    return `<a class="tile${w}${s.dark ? ' dark' : ''}" href="#${id}" style="--c:${s.c}"><div><h2>${s.n}</h2><p>${line(s.s)}</p><span class="go">${s.b}</span></div><img src="${img(me.kind + '-' + id)}" width="640" height="640" alt="" loading="lazy" decoding="async"></a>`;
  }).join('');
}

/* ---------- the sheet ---------- */
const sheet = $('#sheet'), CROSS = '<button class="x" type="button" aria-label="Close"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15"/></svg></button>';
let inPage = false;
const head = (title, id, s) => `<div class="sh${s.dark ? ' dark' : ''}" style="--c:${s.c}"><h2 id="st" tabindex="-1" autofocus>${esc(title)}</h2>${id ? `<img src="${img(id)}" width="640" height="640" alt="">` : ''}${CROSS}</div>`;
const areas = v => `<option value="">Choose</option>${[...Object.keys(AREAS), 'Somewhere else'].map(a => `<option${a === v ? ' selected' : ''}>${esc(a)}</option>`).join('')}`;
setup({ sheet, head, remember: save, called, heads, pet: () => pet().name.trim(), close: () => shut(), get me() { return me; } });

/* ---------- work with us, and privacy ---------- */
function join() {
  sheet.innerHTML = head('Work with us', 'dog-walk', { c: '#f3f3f0' }) + `<form class="body" id="form" novalidate><p class="what">Look after pets on your own estate and keep ${money(SHARE)} of every ${money(PRICE)}.</p>
    ${group('does', 'What do you do?', chips('does', ['Walk dogs', 'Visit pets', 'Teach puppies']))}${select('area', 'Where are you based?', areas(me.area))}
    ${group('insured', 'Are you insured?', chips('insured', ['Yes', 'Not yet'], true))}${group('dbs', 'Do you have a DBS check?', chips('dbs', ['Yes', 'Not yet'], true))}
    ${input('note', 'Your experience with animals', '', { lines: 2, optional: true })}${input('name', 'Your name', me.who, { auto: 'name' })}${input('phone', 'Mobile', me.phone, { type: 'tel', auto: 'tel' })}
    <details class="fine"><summary>How we use this</summary>${PRIVACY}</details></form><div class="bar"><p class="err" id="oops" role="alert" hidden></p><button class="btn" id="go" form="form">Send</button></div>`;
  const f = $('#form'), oops = m => { $('#oops').textContent = m; $('#oops').hidden = !m; };
  f.oninput = e => { wrong(e.target.name); oops(''); };
  f.onsubmit = e => {
    e.preventDefault(); const d = { sort: 'join', does: picked('does').join(', '), area: value('area'), insured: picked('insured')[0], dbs: picked('dbs')[0], note: value('note'), name: value('name'), phone: value('phone') };
    if (!check([['does', d.does, 'Pick at least one.'], ['area', d.area, 'Choose your area.'], ['insured', d.insured, 'Pick one.'], ['dbs', d.dbs, 'Pick one.'], ['name', d.name, 'Add your name.'], ['phone', PHONE.test(d.phone), 'Check your mobile number.']])) return;
    me.who = d.name; me.phone = d.phone; save();
    busy($('#go'), 'Sending', async () => {
      try { await call('wait', d); } catch (x) { return oops(x.message); }
      $('.bar', sheet).remove(); f.innerHTML = '<div class="done" role="status"><h3>Thank you.</h3><p>We’ll call you soon.</p></div>';
    });
  };
}
const privacy = () => { sheet.innerHTML = head('Privacy', '', { c: '#f3f3f0' }) + `<div class="body prose">${PRIVACY}</div>`; };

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
  const s = SERVICE.vets, open = vetsNowOpen(), call = p => `<a class="call" href="${tel(p)}">Call ${p}</a>`;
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

/* ---------- opening and closing: each service has its own address, such as #walk, and so has a booking and the team page ---------- */
function route() {
  const h = location.hash.slice(1), [, b, key] = h.match(/^(b|team)-?([a-z0-9-]*)$/) || [];
  if (h === 'vets') vets(); else if (h === 'join') join(); else if (h === 'privacy') privacy(); else if (b === 'b') booking(key);
  else if (b === 'team') import('./team.js').then(t => t.team({ sheet, head, invite: key }));
  else if (h in SERVICE && FOR[me.kind].includes(h)) book(h);
  else { if (sheet.open) sheet.close(); return; }
  if (!sheet.open) sheet.showModal(); document.documentElement.style.overflow = 'hidden';
}
function shut() { if (sheet.open) sheet.close(); }
sheet.addEventListener('close', () => { document.documentElement.style.overflow = ''; if (location.hash.length > 1) { if (inPage) { inPage = false; history.back(); } else history.replaceState(null, '', location.pathname + location.search); } });
sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('.x')) shut(); });
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href^="#"]'); if (!a || a.hasAttribute('data-contact') || a.hash.length < 2) return;
  if (sheet.open) { e.preventDefault(); location.replace(a.hash); return; }   // from one sheet to another: closing still goes back to the homepage
  inPage = true; if (a.hash === location.hash) route();
});
addEventListener('hashchange', route);
$$('[data-contact]').forEach(a => { a.href = 'mailto:' + address(); });

where().catch(() => {});                                                     // so that free estates are ready before anyone asks
show(); route(); pill();
addEventListener('load', () => setTimeout(() => Object.keys(KIND).forEach(k => { new Image().src = img(k); }), 1200));
