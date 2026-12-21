// The team page, at #team. A private link signs a phone in once. The database decides who sees what: neighbours see their own diary, MK Pets sees everything.
import { AREAS, SERVICE } from './data.js';
import { $, $$, esc, tel, money, plural, and, add, long, short, plain, days, clock, slot, chips, group, input, select, WEEK, picked, value, wrong, check, busy } from './kit.js';
import { call } from './api.js';
import { forget } from './book.js';

let ui, T, tab = 'Diary', week = 0, key = '';
try { key = localStorage.mkpetsTeam || ''; } catch (e) {}
const sign = k => { key = k; try { k ? localStorage.mkpetsTeam = k : localStorage.removeItem('mkpetsTeam'); } catch (e) {} };
const HOURS = [8, 10, 12, 14, 16, 18], ALL = 'All of Milton Keynes', name = k => k.pet || (k.kind === 'other' ? 'Pet' : k.kind[0].toUpperCase() + k.kind.slice(1)), first = s => (s || '').split(' ')[0];
const kind = k => k.service === 'walk' ? (k.walk === 'group' ? 'Group walk' : 'Walk alone') + (k.pets > 1 ? `, ${k.pets} dogs` : '') : k.service === 'home' ? 'Visit' + (k.kind === 'other' ? '' : ', ' + k.kind) : 'Puppy class';
const what = k => k.service === 'walk' ? `${days(k.days)}, ${slot(k.times[0])}` : k.service === 'home' ? `${plain(k.starts)} to ${plain(k.ends)}, ${and(k.times.map(slot))}` : `Class from ${plain(k.starts)}`;
const map = k => k.address ? `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${k.address}, ${k.area}, Milton Keynes`)}" target="_blank" rel="noopener">${esc(k.address)}, ${esc(k.area)}</a>` : '';
const whose = k => T.boss && T.people.length > 1 ? T.people.find(p => p.id === k.person)?.name || 'Nobody yet' : '', ring = (p, n) => p ? `<a class="tel" href="${tel(p)}" aria-label="Call ${esc(n)}">Call</a>` : '';

const span = L => { const R = []; L.forEach(h => R.at(-1)?.[1] === h ? R.at(-1)[1] = h + 2 : R.push([h, h + 2])); return and(R.map(([a, b]) => `${clock(a + ':00')} to ${clock(b + ':00')}`)); };
export async function team(x) {
  ui = x; ui.sheet.innerHTML = ui.head('Team', '', { c: '#f3f3f0' }).replace('class="sh', 'class="slim sh') + '<div class="body" id="team"></div>';
  if (x.invite) {
    try { sign((await call('team_in', { invite: x.invite })).key); } catch (e) { if (!key) return out(e.message); }
    history.replaceState(null, '', '#team');                                // the link has been used, so it need not stay in the address bar
  }
  load();
}
const out = m => { sign(''); page(`<div class="done"><h3>${esc(m)}</h3></div>`); };
const page = (html, bar) => { $('.bar', ui.sheet)?.remove(); $('.body', ui.sheet).outerHTML = `<form class="body" id="form" novalidate>${html}</form>`; if (bar) ui.sheet.insertAdjacentHTML('beforeend', `<div class="bar"><p class="err" id="oops" role="alert" hidden></p>${bar}</div>`); $('#form').onsubmit = e => e.preventDefault(); $('.body', ui.sheet).scrollTop = 0; };
const oops = m => { const p = $('#oops'); if (p) { p.textContent = m; p.hidden = !m; } };
async function load() {
  if (!key) return out('This page is for the MK Pets team. Ask for your private link.');
  try { T = await call('team', { key, week }); } catch (e) { return e.hint === 'out' ? out(e.message) : page(`<div class="done"><h3>${esc(e.message)}</h3></div>`); }
  $('#st').textContent = T.boss ? 'MK Pets team' : `Hello ${first(T.name)}`; draw();
}
const act = (b, d, then = load) => busy(b, 'One moment', async () => { try { const r = await call('team_do', { key, ...d }); forget(); await then(r); } catch (e) { oops(e.message); if (!$('#oops')) page(`<div class="done"><h3>${esc(e.message)}</h3></div>`, '<button class="btn" type="button" id="ok">Back</button>'), $('#ok').onclick = load; } });

function draw() {
  const wait = T.waiting?.length, tabs = T.boss ? ['Diary', 'Bookings', 'Fridays', 'Neighbours', 'Classes', 'Waiting'] : ['Diary', 'Bookings']; if (!tabs.includes(tab)) tab = 'Diary';
  page(chips('tab', tabs.map(t => [t, t === 'Waiting' && wait ? `Waiting ${wait}` : t]), true, [tab], 'tabs') + { Diary: diary, Bookings: bookings, Fridays: fridays, Neighbours: people, Classes: courses, Waiting: waiting }[tab]());
  $('.tabs :checked').parentNode.scrollIntoView({ block: 'nearest', inline: 'center' });
  $('#form').onchange = e => { if (e.target.name === 'tab') { tab = e.target.value; draw(); $(`[value="${tab}"]`).focus(); } };
  $$('[data-k]').forEach(b => { b.onclick = () => view(T.bookings.find(k => k.id === b.dataset.k)); });
  $$('[data-p]').forEach(b => { b.onclick = () => person(T.people.find(p => p.id === b.dataset.p)); });
  $$('[data-week]').forEach(b => { b.onclick = () => { week += +b.dataset.week; load(); }; });
  $$('[data-heard]').forEach(b => { b.onclick = () => act(b, { what: 'heard', id: b.dataset.heard }); });
  $$('[data-off]').forEach(b => { b.onclick = () => act(b, { what: 'course off', id: b.dataset.off }); });
  if ($('#start')) $('#start').onclick = () => person(T.people.find(p => p.boss)); if ($('#more')) $('#more').onclick = () => tab === 'Classes' ? course() : person();
}
const none = t => `<p class="what">${t}</p>`, row = (k, t, extra) => `<li><button class="open" type="button" data-k="${k.id}"><b>${t}</b></button><p>${extra}</p>${ring(k.phone, k.name)}</li>`;

function diary() {
  const L = [], find = Object.fromEntries(T.bookings.map(k => [k.id, k]));
  T.jobs.forEach(j => { const k = find[j.id]; if (k) L.push([j.day, j.hour * 60, row(k, `${slot(j.hour)} · ${esc(name(k))}`, [kind(k), map(k), esc(whose(k))].filter(Boolean).join('<br>'))]); });
  T.bookings.filter(k => k.meet && k.meet.slice(0, 10) >= T.today).forEach(k => { const [h, m] = k.meet.slice(11).split(':'); L.push([k.meet.slice(0, 10), h * 60 + +m, row(k, `${clock(k.meet)} · Meet ${esc(name(k))}`, [map(k), esc(whose(k))].filter(Boolean).join('<br>'))]); });
  const on = [...new Set(L.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]).map(x => x[0]))], shut = T.boss && !T.people.some(p => p.areas.length && !p.off);
  return (shut ? '<div class="ask"><b>Nobody can book yet.</b><p>Choose the estates you cover. Booking opens there straight away.</p><button class="btn" type="button" id="start">Choose estates</button></div>' : '') +
    (on.length ? on.map(d => `<div><h3>${d === T.today ? 'Today' : d === add(T.today, 1) ? 'Tomorrow' : long(d)}</h3><ul class="rows">${L.filter(x => x[0] === d).map(x => x[2]).join('')}</ul></div>`).join('') : shut ? '' : none('Nothing in the next two weeks.'));
}
const bookings = () => T.bookings.length ? `<ul class="rows">${T.bookings.map(k => row(k, `${esc(name(k))}, ${esc(k.name)}`, [kind(k), what(k), esc(whose(k))].filter(Boolean).join('<br>'))).join('')}</ul>` : none('No bookings yet.');
function fridays() {
  const sum = L => L.reduce((a, o) => a + +o.sum, 0), list = (h, L, w) => L.length ? `<div><h3>${h} ${money(sum(L))}</h3><ul class="rows">${L.map(o => `<li><b>${esc(o.name)}</b><p>${plural(o.n, w)}</p><span class="sumof">${money(+o.sum)}</span></li>`).join('')}</ul></div>` : '';
  return `<div class="week"><button class="link" type="button" data-week="-1">Earlier</button><b>${long(T.friday)}</b><button class="link" type="button" data-week="1">Later</button></div>` + (T.owed.length ? list('To collect', T.owed, 'session') + list('To pay out', T.pay, 'session') : none('Nothing that week.'));
}
const covers = p => p.areas.includes('*') ? ALL : and(p.areas) || 'No estates yet';
const people = () => `<ul class="rows">${T.people.map(p => `<li><b>${esc(p.name)}</b><p>${esc(covers(p))}${p.areas.length ? `<br>${days(p.days)}, ${span(p.times)}` : ''}${p.off ? '<br>Not taking bookings' : ''}</p><button class="tel" type="button" data-p="${p.id}">Edit</button></li>`).join('')}</ul><button class="btn" type="button" id="more">Add a neighbour</button>`;
const courses = () => (T.courses.length ? `<ul class="rows">${T.courses.map(c => `<li><b>${long(c.starts)}, ${clock(c.at)}</b><p>${esc(c.place)}<br>${c.size - c.left} of ${c.size} booked</p>${c.left === c.size ? `<button class="tel" type="button" data-off="${c.id}">Remove</button>` : ''}</li>`).join('')}</ul>` : none('No classes yet. Add one and people can book it straight away.')) + '<button class="btn" type="button" id="more">Add a class</button>';
function waiting() {
  const P = T.waiting.filter(w => w.sort === 'place'), J = T.waiting.filter(w => w.sort === 'join'), areas = [...new Set(P.map(w => w.area))].map(a => [a, P.filter(w => w.area === a)]).sort((a, b) => b[1].length - a[1].length);
  const li = (w, t) => `<li><b>${esc(w.name)}</b><p>${t}</p><span class="pair">${ring(w.phone, w.name)}<button class="tel" type="button" data-heard="${w.id}" aria-label="Done with ${esc(w.name)}">Done</button></span></li>`;
  return (J.length ? `<div><h3>Want to work with you</h3><ul class="rows">${J.map(w => li(w, `${esc(w.area)}. ${esc(w.more.does)}<br>Insured: ${esc(w.more.insured)}. DBS check: ${esc(w.more.dbs)}${w.more.note ? `<br>${esc(w.more.note)}` : ''}`)).join('')}</ul></div>` : '') +
    areas.map(([a, L]) => `<div><h3>${esc(a)}, ${L.length}</h3><ul class="rows">${L.map(w => li(w, `${esc(SERVICE[w.service]?.n || '')}, since ${short(w.made)}`)).join('')}</ul></div>`).join('') || none('Nobody is waiting.');
}

function view(k) {
  const L = [[kind(k), what(k)], ['Customer', k.name, k.phone], ...(k.address ? [['Address', map(k)]] : []), ...(k.note ? [['Note', k.note]] : []), ...(k.meet ? [['First meeting', `${long(k.meet)}, ${clock(k.meet)}`]] : []), ['First day', long(k.starts)], ...(k.ends ? [['Last day', long(k.ends)]] : []), ['Price', k.service === 'train' ? money(k.price) : `${money(k.price)} each time`]];
  page(`<h3>${esc(name(k))}</h3><dl class="facts">${L.map(([a, b, c]) => `<div><dt>${a}</dt><dd><b>${a === 'Address' ? b : esc(b)}</b>${c ? esc(c) : ''}</dd></div>`).join('')}</dl>
    ${T.boss && k.service !== 'train' && T.people.length > 1 ? select('person', 'Who does it', T.people.map(p => `<option value="${p.id}"${p.id === k.person ? ' selected' : ''}>${esc(p.name)}</option>`).join('')) : ''}
    ${T.boss ? `<div id="end"><button class="link" type="button" id="stop">Cancel this booking</button></div>` : ''}`, `<a class="btn" href="${tel(k.phone)}">Call ${esc(first(k.name))}</a><p><button class="link" type="button" id="ok">Back</button></p>`);
  $('#ok').onclick = draw; if ($('#f-person')) $('#f-person').onchange = e => act($('#ok'), { what: 'move', id: k.id, person: e.target.value });
  if ($('#stop')) $('#stop').onclick = () => { $('#end').innerHTML = `<div class="ask"><b>Cancel it?</b><p>${esc(first(k.name))} isn’t told, so call them first.</p><button class="btn" type="button" id="yes">Cancel it</button><button class="link" type="button" id="no">Keep it</button></div>`; $('#no').onclick = () => view(k); $('#yes').onclick = () => act($('#yes'), { what: 'stop', id: k.id }); };
}

function person(p = { name: '', phone: '', areas: [], does: ['walk', 'home'], days: [1, 2, 3, 4, 5, 6, 7], times: [8, 10, 12, 14, 16], off: false }) {
  let areas = p.areas.map(a => a === '*' ? ALL : a);
  page(`${input('name', p.boss ? 'Name customers see' : 'Name', p.name)}${input('phone', 'Mobile', p.phone, { type: 'tel', optional: true })}
    <div class="f" data-f="area"><label for="f-area">Estates</label><div class="chips" id="have"></div><select class="in" id="f-area" name="area"></select><p class="err" role="alert" hidden></p></div>
    ${group('does', 'What they do', chips('does', [['walk', 'Walks'], ['home', 'Visits']], false, p.does))}${group('days', 'Days', chips('days', WEEK, false, p.days, 'days'))}${group('times', 'Times', chips('times', HOURS.map(h => [h, slot(h)]), false, p.times))}
    ${group('off', 'Taking bookings?', chips('off', [['', 'Yes'], ['1', 'No']], true, [p.off ? '1' : '']))}
    ${p.id ? `<div class="f"><h3>${p.boss ? 'Another phone' : 'Their diary'}</h3><p class="tip">A private link that works once. ${p.boss ? 'Open it on the other phone.' : 'Send it only to them.'}</p><div id="link"><button class="link" type="button" id="make">Make a link</button></div></div>${p.boss ? '' : '<button class="link" type="button" id="gone">Remove them</button>'}` : ''}`,
  '<button class="btn" id="go" form="form">Save</button><p><button class="link" type="button" id="ok">Back</button></p>');
  const list = () => { $('#have').innerHTML = areas.map(a => `<button class="chip" type="button" data-a="${esc(a)}" aria-label="Remove ${esc(a)}">${esc(a)} ×</button>`).join(''); $('#f-area').innerHTML = `<option value="">Add an estate</option>${[ALL, ...Object.keys(AREAS)].filter(a => !areas.includes(a)).map(a => `<option>${esc(a)}</option>`).join('')}`; $$('[data-a]').forEach(b => { b.onclick = () => { areas = areas.filter(a => a !== b.dataset.a); list(); }; }); }; list();
  $('#f-area').onchange = e => { const a = e.target.value; if (a) areas = a === ALL ? [ALL] : [...areas.filter(x => x !== ALL), a]; list(); wrong('area'); }; $('#form').oninput = e => { wrong(e.target.name); oops(''); }; $('#ok').onclick = draw;
  if ($('#make')) $('#make').onclick = () => act($('#make'), { what: 'invite', id: p.id }, r => {
    const url = location.href.split(/[?#]/)[0] + '#team-' + r.invite; $('#link').innerHTML = `<input class="in" readonly aria-label="Private link" value="${esc(url)}"><button class="btn" type="button" id="copy">Copy</button>`;
    $('#link').scrollIntoView({ block: 'center' }); $('#copy').onclick = async () => { const i = $('#link input'); i.select(); try { await navigator.clipboard.writeText(url); } catch (e) { document.execCommand('copy'); } $('#copy').textContent = 'Copied'; };
  });
  if ($('#gone')) $('#gone').onclick = () => act($('#gone'), { what: 'remove', id: p.id });
  $('#form').onsubmit = e => {
    e.preventDefault(); const d = { what: 'person', id: p.id, name: value('name'), phone: value('phone'), areas: areas.map(a => a === ALL ? '*' : a), does: picked('does'), days: picked('days').map(Number), times: picked('times').map(Number), off: picked('off')[0] === '1' };
    if (check([['name', d.name, 'Add a name.'], ['does', d.does.length, 'Pick at least one.'], ['days', d.days.length, 'Pick at least one.'], ['times', d.times.length, 'Pick at least one.']])) act($('#go'), d, () => { tab = 'Neighbours'; return load(); });
  };
}
function course() {
  page(`${input('starts', 'First class', '', { type: 'date', min: add(T.today, 1) })}${input('at', 'Time', '', { type: 'time' })}${input('place', 'Place')}${input('size', 'How many puppies', '8', { type: 'number' })}<p class="tip">Six classes, the same time each week.</p>`, '<button class="btn" id="go" form="form">Add it</button><p><button class="link" type="button" id="ok">Back</button></p>');
  $('#ok').onclick = draw; $('#form').oninput = e => { wrong(e.target.name); oops(''); };
  $('#form').onsubmit = e => { e.preventDefault(); const d = { what: 'course', starts: value('starts'), at: value('at'), place: value('place'), size: value('size') }; if (check([['starts', d.starts > T.today, 'Pick a day from tomorrow.'], ['at', d.at, 'Pick a time.'], ['place', d.place, 'Add the place.']])) act($('#go'), d); };
}
