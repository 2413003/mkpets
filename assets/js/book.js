// Booking: pick, book, and change it yourself. Free times and every rule come from the database (see api.js).
import { PRICE, SECOND, CLASSES, SERVICE, AREAS } from './data.js';
import { $, $$, esc, money, plural, and, address, add, weekday, long, short, plain, dayname, days, clock, slot, chips, group, input, select, WEEK, picked, value, wrong, check, PHONE, busy } from './kit.js';
import { call, save } from './api.js';

let ui, id, B, O, T, turn = 0, eager;                                       // B what they have picked · O where we are and the next classes · T who is free then · eager: Next was tapped before T arrived
let kept = {};                                                              // what was picked for each service, if they close it, or the page reloads, and they come back
try { kept = JSON.parse(sessionStorage.mkpets || '{}'); } catch (e) {}
const hold = () => { try { sessionStorage.mkpets = JSON.stringify(kept); } catch (e) {} };
export const setup = x => { ui = x; };
let got = 0; export const forget = () => { O = null; };                     // the team page calls this when estates or classes change
export const where = () => O && Date.now() - got < 3e5 ? Promise.resolve(O) : call('open').then(o => { got = Date.now(); return O = o; });
const FINE = () => `<details class="fine"><summary>How we use this</summary>${PRIVACY}</details>`;
export const PRIVACY = `<p>We keep your name, mobile, address and bookings to look after your pet and take payment. Only MK Pets and your two neighbours see them.</p>
  <p>Supabase stores them for us. They’re wiped a year after your last booking.</p><p>To see, change or delete yours, email <a href="mailto:${esc(address())}">${esc(address())}</a>. You can complain to the <a href="https://ico.org.uk/make-a-complaint/">Information Commissioner</a>.</p>`;

/* ---------- drawing the sheet ---------- */
const H = h => +h;
function draw(body, bar, kind = '') {
  $('.body', ui.sheet)?.remove(); $('.bar', ui.sheet)?.remove();
  ui.sheet.insertAdjacentHTML('beforeend', `<form class="body" id="form" novalidate>${body}</form>${bar ? `<div class="bar ${kind}">${bar}</div>` : ''}`);
  $('#form').onsubmit = e => e.preventDefault();
}
const oops = m => { const p = $('#oops'); if (p) { p.textContent = m; p.hidden = !m; } };
const OOPS = '<p class="err" id="oops" role="alert" hidden></p>';
function down(e, again) {
  draw(`<div class="done"><h3>${esc(e.message)}</h3><p>Still stuck? Email <a href="mailto:${esc(address())}">${esc(address())}</a>.</p></div>`, '<button class="btn" id="go">Try again</button>');
  $('#go').onclick = again;
}
export async function book(which) {
  id = which; B = kept[id] ||= { days: [], times: [], walk: 'group', key: crypto.randomUUID() };
  const s = SERVICE[id]; ui.sheet.innerHTML = ui.head(`${s.v} ${ui.called()}`, `${ui.me.kind}-${id}`, s); draw('', '');
  try { await where(); } catch (e) { return down(e, () => book(which)); }
  if (location.hash === '#' + which) id === 'train' ? classes() : when();
}

/* ---------- step 1: where and when ---------- */
const does = a => O.areas['*']?.includes(id) || O.areas[a]?.includes(id);
function areas(a) {
  const all = Object.keys(AREAS), one = x => `<option${x === a ? ' selected' : ''}>${esc(x)}</option>`, here = all.filter(does);
  return `<option value="">Choose</option>` + (here.length === all.length || !here.length ? all.map(one).join('') : `<optgroup label="Book now">${here.map(one).join('')}</optgroup><optgroup label="Not yet">${all.filter(x => !does(x)).map(one).join('')}</optgroup>`) + one('Somewhere else');
}
const covered = () => B.area && B.area !== 'Somewhere else' && does(B.area), each = () => PRICE * (1 + (ui.heads() - 1) * SECOND);
function cost() {
  const n = ui.heads(), dogs = n > 1 ? plural(n, 'dog') : '';
  if (id === 'train') return [money(PRICE * CLASSES * n), plural(CLASSES, 'class') + (n > 1 ? ', ' + plural(n, 'puppy').replace('puppys', 'puppies') : '')];
  if (id === 'walk') return B.days.length ? [money(B.days.length * each()) + ' a week', [plural(B.days.length, 'walk'), dogs].filter(Boolean).join(', ')] : [money(each()) + ' a walk', dogs];
  const v = B.times.length && B.to >= B.from ? B.times.length * (Math.round((new Date(B.to) - new Date(B.from)) / 864e5) + 1) : 0;
  return v ? [money(v * PRICE), plural(v, 'visit')] : [money(PRICE) + ' a visit', ''];
}
function when(message) {
  const s = SERVICE[id], walk = id === 'walk'; B.area ??= ui.me.area || '';
  draw(`${s.d ? `<p class="what">${s.d}</p>` : ''}${select('area', 'Where are you?', areas(B.area))}
    <div class="more" id="more" hidden>
    ${walk ? group('walk', 'Which walk?', chips('walk', [['group', 'An hour in a group'], ['alone', '30 minutes alone']], true, [B.walk])) + group('days', 'Which days?', chips('days', WEEK, false, B.days, 'days'))
      : `<div class="two">${input('from', 'First day', B.from, { type: 'date', min: O.today })}${input('to', 'Last day', B.to, { type: 'date', min: O.today })}</div>`}
    ${group('times', walk ? 'What time?' : 'What time each day?', '<div id="slots"></div>')}
    <ul class="terms">${s.t.map(t => `<li>${t}</li>`).join('')}</ul></div><div class="more" id="wait" hidden></div>`,
  `${OOPS}<div id="cost" aria-live="polite"></div><button class="btn" id="go" form="form">Next</button>`, 'sum');
  const f = $('#form'); f.onsubmit = e => { e.preventDefault(); covered() && !full() ? next() : join(); };
  f.oninput = e => { const n = e.target.name; if (!n || n === 'name' || n === 'phone') return wrong(n); wrong(n); oops(''); read(n); }; times(); oops(message || '');
}
const full = () => T && !T.error && !T.people.length && id === 'walk' && B.walk === 'alone';
function read(n) {
  B.area = value('area'); B.days = picked('days').map(H); if ($('[name=times]')) B.times = picked('times').map(H);
  if (id === 'walk') B.walk = picked('walk')[0]; else { B.from = value('from'); B.to = value('to'); $('[name=to]').min = B.from || O.today; }
  if (n === 'area') { ui.me.area = B.area; ui.remember(); }
  B.key = crypto.randomUUID(); hold();
  if (['area', 'walk', 'from', 'to'].includes(n)) times(); else paint();
}
async function times() {
  const t = ++turn; T = null; eager = false; paint();
  if (!covered() || (id === 'home' && !(B.from && B.to >= B.from))) return;
  let r; try { r = await call('times', { service: id, walk: id === 'walk' ? B.walk : null, area: B.area, pets: ui.heads(), from: B.from, to: B.to, keys: ui.me.keys }); } catch (e) { r = { people: [], error: e.message }; }
  if (t !== turn || !$('#slots')) return; T = r; paint(); if (eager) next();
}
const fits = (p, d, h) => d.every(x => h.every(y => p.free.some(f => f[0] === x && f[1] === y))), who = (d, h) => T ? T.people.filter(p => fits(p, d, h)) : [];
const dogs = (p, d, h) => Math.min(...d.map(x => p.free.find(f => f[0] === x && f[1] === h)?.[2] ?? 0));     // already in that group on all of those days
function paint() {
  const walk = id === 'walk', here = covered() && !full(), hours = T ? [...new Set(T.people.flatMap(p => p.free.map(f => f[1])))].sort((a, b) => a - b) : [];
  $('#more').hidden = !here; waiting(B.area && !here); $('#go').textContent = B.area && !here ? 'Put me on the list' : 'Next'; $('#cost').hidden = !here && !!B.area; $('#go').disabled = here && walk && !!T && !T.people.length; $('.bar').classList.toggle('sum', here || !B.area);
  if (walk) {
    const tip = $('[data-f=walk] .tip'), none = T && !T.people.length; tip.hidden = B.walk !== 'group' && !none;
    tip.textContent = T?.error || (none ? 'Groups are full here just now. 30 minutes alone is free.' : 'Up to four local dogs. Starts when three have joined. Until then, walks are 30 minutes alone.');
    if (T) { B.days = B.days.filter(x => T.people.some(p => p.free.some(f => f[0] === x))); $$('[name=days]').forEach(i => { i.checked = B.days.includes(+i.value); }); }   // a weekend picked before changing to a group, say
    $$('[name=days]').forEach(i => { i.disabled = !!T && !i.checked && !hours.some(h => who([...B.days, +i.value], [h]).length); });
  }
  const d = walk ? B.days : [0], free = h => who(d.length ? d : [1], walk ? [h] : [...new Set([...B.times, h])]).length || (walk && !d.length && T.people.some(p => p.free.some(f => f[1] === h)));
  if (T) B.times = B.times.filter(h => hours.includes(h) && who(d, walk ? [h] : B.times).length);
  const box = $('#slots'), list = hours.join(); if (T && box.dataset.h !== list) { box.dataset.h = list; box.innerHTML = chips('times', hours.map(h => [h, slot(h) + '<small hidden></small>']), walk, B.times); }
  $$('[name=times]').forEach(i => { const h = +i.value; if (T) { i.checked = B.times.includes(h); i.disabled = !i.checked && !free(h); const n = d.length ? Math.max(0, ...who(d, [h]).map(p => dogs(p, d, h))) : 0, s = $('small', i.parentNode); s.hidden = !n; s.textContent = plural(n, 'dog') + ' so far'; } });
  const t = $('[data-f=times]'), tip = $('.tip', t); t.hidden = !T || (walk && !hours.length); tip.hidden = false;
  tip.textContent = T?.error || (!hours.length || (walk && d.length && !hours.some(h => who(d, [h]).length)) ? 'Nobody is free on all of those days. Try fewer days.' : walk ? 'The same time each day. We’ll agree exactly when, once we’ve met.' : 'Pick one or more.');
  const [a, b] = cost(); $('#cost').innerHTML = `<b>${a}</b>${b ? `<span>${b}</span>` : ''}`;
}

/* ---------- not on their estate yet ---------- */
function waiting(on) {
  const w = $('#wait'); w.hidden = !on; if (!on) return;
  const line = full() ? `We’re full in ${B.area} just now.` : B.area === 'Somewhere else' ? 'We’re only in Milton Keynes for now.' : `We’re not in ${B.area} yet.`;
  if (!w.innerHTML) w.innerHTML = `<div class="done"><h3></h3><p>Leave your number and you’ll be first to know.</p></div>${input('name', 'Your name', ui.me.who, { auto: 'name' })}${input('phone', 'Mobile', ui.me.phone, { type: 'tel', auto: 'tel' })}${FINE()}`;
  $('h3', w).textContent = line;
}
function join() {
  if (!check([['area', B.area, 'Choose your area.'], ...(B.area ? [['name', value('name'), 'Add your name.'], ['phone', PHONE.test(value('phone')), 'Check your mobile number.']] : [])])) return;
  const name = value('name'), phone = value('phone'); ui.me.who = name; ui.me.phone = phone; ui.remember();
  busy($('#go'), 'Adding you', async () => {
    try { await call('wait', { area: B.area, service: id, name, phone }); draw(`<div class="done" role="status"><h3>You’re on the list.</h3><p>We’ll be in touch as soon as there’s a place${B.area === 'Somewhere else' ? '' : ' in ' + esc(B.area)}.</p></div>`, '<button class="btn" id="go">Done</button>'); $('#go').onclick = ui.close; }
    catch (e) { oops(e.message); }
  });
}

/* ---------- step 2: we meet, and who they are ---------- */
function next() {
  const walk = id === 'walk';
  if (!check([...(walk ? [['days', B.days.length, 'Pick at least one day.']]
    : [['from', B.from >= O.today, B.from ? 'That day has passed.' : 'Pick a day.'], ['to', B.to >= B.from && B.to, B.to ? 'This is before the first day.' : 'Pick a day.']]), ...(T?.people.length ? [['times', B.times.length, 'Pick a time.']] : [])])) return;
  if (!T) return void (eager = true); if (T.error) return oops(T.error); if (!walk && B.from < T.soonest) return check([['from', false, `The soonest visit is ${short(T.soonest)}.`]]);
  const P = who(walk ? B.days : [0], B.times); if (!P.length) return;
  if (B.walk === 'group' && walk) P.sort((a, b) => dogs(b, B.days, B.times[0]) - dogs(a, B.days, B.times[0]));   // the fullest group first, so that groups fill up
  const known = P.find(p => p.known && (walk || !(p.from > B.from))), all = (walk && B.walk === 'group' && P.find(p => p.meet?.length)?.meet) || [...new Set(P.flatMap(p => p.meet || []))].sort(), meets = known ? [] : all.filter(m => walk || after(m) <= B.from);
  if (!known && !meets.length) return check([[walk ? 'times' : 'from', false, all.length && !walk ? `We need to meet first. The soonest visit is ${short(after(all[0]))}.` : 'Nobody can meet you in the next two weeks. Try another time.']]);
  you(known, meets);
}
const said = () => id === 'walk' ? [B.walk === 'group' ? 'An hour in a group' : '30 minutes alone', days(B.days), slot(B.times[0])] : id === 'home' ? [B.from === B.to ? long(B.from) : `${plain(B.from)} to ${plain(B.to)}`, and(B.times.map(slot))] : [`${dayname(B.course.starts)}s at ${clock(B.course.at)}`, `from ${plain(B.course.starts)}`, B.course.place];
const after = m => add(m, +m.slice(11, 13) < 18 ? 1 : 2);                    // the first day after we meet, leaving time to change their mind for free
function you(known, meets) {
  const dates = [...new Set(meets.map(m => m.slice(0, 10)))], total = cost()[0], train = id === 'train';
  if (!dates.includes(B.on)) B.on = dates[0];
  const chip = (d, i) => [d, `<small>${short(d).slice(0, 3)}</small>${+d.slice(8)}${i && +d.slice(8) > 1 && d.slice(5, 7) === dates[i - 1].slice(5, 7) ? '' : short(d).slice(-4)}`, long(d)];
  draw(`<button class="said" type="button" id="back"><span>${said().map((x, i) => i ? `<span>${esc(x)}</span>` : `<b>${esc(x)}</b>`).join('')}</span><u>Change</u></button>
    ${meets.length ? group('meet', 'First, we meet', `${chips('on', dates.map(chip), true, [B.on], 'dates')}<div id="at"></div>`, '15 minutes at yours. It’s free.') : ''}
    ${id === 'walk' ? select('starts', 'First walk', '') : ''}
    ${input('name', 'Your name', ui.me.who, { auto: 'name' })}${input('phone', 'Mobile', ui.me.phone, { type: 'tel', auto: 'tel' })}${train ? '' : input('address', 'House number and street', ui.me.address, { auto: 'address-line1' })}
    ${FINE()}`,
  `${OOPS}<button class="btn" id="go" form="form">Book for ${total}</button><p>${train ? 'Free to cancel until 6pm the day before the first class.' : `Pay on Fridays. Free to cancel until 6pm the day before.`}</p>`);
  const first = () => {                                                     // times to meet that day, and the walks that could follow
    if (meets.length) { const list = meets.filter(m => m.startsWith(B.on)); if (!list.includes(B.meet)) B.meet = ''; $('#at').innerHTML = chips('meet', list.map(m => [m, clock(m)]), true, [B.meet]); }
    if (id !== 'walk') return; let d = meets.length ? after(B.meet || meets.find(m => m.startsWith(B.on))) : known.from || ''; if (d < T.soonest) d = T.soonest; const L = []; for (; L.length < 8; d = add(d, 1)) if (B.days.includes(weekday(d))) L.push(d);
    if (!L.includes(B.starts)) B.starts = L[0]; $('[name=starts]').innerHTML = L.map(x => `<option value="${x}"${x === B.starts ? ' selected' : ''}>${long(x)}</option>`).join('');
  }; first();
  const f = $('#form'); $('#back').onclick = () => train ? classes() : when();
  f.oninput = e => { const n = e.target.name; wrong(n); oops(''); if (n === 'on') { B.on = e.target.value; first(); } if (n === 'meet') { B.meet = e.target.value; first(); $(`[value="${B.meet}"]`).focus(); } if (n === 'starts') B.starts = e.target.value; if (n === 'name') ui.me.who = e.target.value.trim(); if (n === 'phone') ui.me.phone = e.target.value.trim(); if (n === 'address') ui.me.address = e.target.value.trim(); ui.remember(); hold(); };
  f.onsubmit = e => { e.preventDefault(); send(!!meets.length); }; $('.body', ui.sheet).scrollTop = 0; $('#st').focus({ preventScroll: true });
}
function send(meet) {
  const train = id === 'train';
  if (!check([...(meet ? [['meet', B.meet, 'Pick a time to meet.']] : []), ['name', value('name'), 'Add your name.'], ['phone', PHONE.test(value('phone')), 'Check your mobile number.'], ...(train ? [] : [['address', value('address'), 'Add your house number and street.']])])) return;
  const n = ui.heads(), d = { key: B.key, service: id, kind: ui.me.kind, pet: ui.pet(), pets: n, area: train ? '' : B.area, name: value('name'), phone: value('phone'), address: value('address'), keys: ui.me.keys, meet: meet ? B.meet : null,
    ...(id === 'walk' ? { walk: B.walk, days: B.days, times: B.times, starts: B.starts, seen: each() } : id === 'home' ? { times: B.times, starts: B.from, ends: B.to, seen: PRICE } : { course: B.course.id, seen: PRICE * CLASSES * n }) };
  busy($('#go'), 'Booking', async () => {
    try { const k = await call('book', d); ui.me.keys = [k.key, ...(ui.me.keys || []).filter(x => x !== k.key)].slice(0, 12); ui.remember(); delete kept[id]; hold(); O = null; where().catch(() => {}); done(k); pill(); }
    catch (e) { if (e.hint !== 'gone') return oops(e.message); O = train ? null : O; await where().catch(() => {}); train ? classes(e.message) : when(e.message); }
  });
}

/* ---------- puppy classes ---------- */
function classes(message) {
  const s = SERVICE.train, L = O.courses, n = ui.heads(), open = L.filter(c => c.left >= n); if (!open.some(c => c.id === B.course?.id)) B.course = open.length === 1 ? open[0] : null;
  if (!open.length) { B.area = ui.me.area || ''; draw(`<p class="what">${s.d}</p><div class="done"><h3>${L.length ? 'Every class is full.' : 'The next dates aren’t out yet.'}</h3><p>Leave your number and you’ll be first to know.</p></div>${select('area', 'Where are you?', areas(B.area).replace(/<\/?optgroup[^>]*>/g, ''))}${input('name', 'Your name', ui.me.who, { auto: 'name' })}${input('phone', 'Mobile', ui.me.phone, { type: 'tel', auto: 'tel' })}${FINE()}`, `${OOPS}<button class="btn" id="go" form="form">Put me on the list</button>`); const f = $('#form'); f.oninput = e => { wrong(e.target.name); B.area = value('area'); }; f.onsubmit = e => { e.preventDefault(); join(); }; return; }
  draw(`<p class="what">${s.d}</p>${group('course', 'Which class?', `<div class="chips list">${L.map(c => `<label><input type="radio" name="course" value="${c.id}"${c.left < n ? ' disabled' : ''}${c.id === B.course?.id ? ' checked' : ''}><span><b>${dayname(c.starts)}s at ${clock(c.at)}</b>From ${plain(c.starts)}, ${esc(c.place)}<i>${c.left < n ? 'Full' : plural(c.left, 'place') + ' left'}</i></span></label>`).join('')}</div>`)}
    <ul class="terms">${s.t.map(t => `<li>${t}</li>`).join('')}</ul>`, `${OOPS}<div id="cost"><b>${cost()[0]}</b><span>${cost()[1]}</span></div><button class="btn" id="go" form="form">Next</button>`, 'sum');
  const f = $('#form'); f.oninput = () => { B.course = L.find(c => c.id === picked('course')[0]); B.key = crypto.randomUUID(); hold(); wrong('course'); oops(''); }; f.onsubmit = e => { e.preventDefault(); if (check([['course', B.course, 'Pick a class.']])) you(true, []); }; oops(message || '');
}

/* ---------- booked ---------- */
const its = k => k.pet ? k.pet + '’s' : 'Your ' + (k.kind === 'other' ? 'pet' : k.kind) + '’s', thing = k => SERVICE[k.service].w;
function facts(k) {
  const L = [], n = (k.days || []).length, one = k.starts === k.ends;
  if (!k.met) L.push(['We meet', `${long(k.meet)}, ${clock(k.meet)}`, '15 minutes, at yours']);
  if (k.service === 'walk') L.push(['Walks', `${days(k.days)}, ${slot(k.times[0])}`, k.walk === 'group' ? 'An hour in a group' : '30 minutes alone'], ['First walk', long(k.starts)], ...(k.ends ? [['Last day', long(k.ends)]] : []));
  if (k.service === 'home') L.push([one ? 'Visit' : 'Visits', one ? long(k.starts) : `${plain(k.starts)} to ${plain(k.ends)}`, and(k.times.map(slot))]);
  if (k.service === 'train') L.push(['Classes', `${dayname(k.course.starts)}s at ${clock(k.course.at)}`, `${plain(k.starts)} to ${plain(k.ends)}`], ['Where', k.course.place]);
  L.push(['Price', k.service === 'walk' ? `${money(k.price * n)} a week` : money(k.service === 'home' ? k.price * k.visits : k.price), k.service === 'train' ? plural(CLASSES, 'class') : 'Paid on Fridays']);
  if (k.who && k.who !== 'MK') L.push(['Neighbour', k.who]);
  return `<dl class="facts">${L.map(([a, b, c]) => `<div><dt>${a}</dt><dd><b>${esc(b)}</b>${c ? esc(c) : ''}</dd></div>`).join('')}</dl>`;
}
const link = k => location.href.split(/[?#]/)[0] + '#b-' + k.key;
function done(k) {
  const s = SERVICE[k.service]; ui.sheet.innerHTML = ui.head(`${its(k)} booked`, `${k.kind}-${k.service}`, s).replace('class="sh', 'class="yes sh');
  draw(facts(k), '<button class="btn" id="cal" type="button">Add to calendar</button><p><a href="#b-' + k.key + '">See or change it any time</a></p>');
  $('#cal').onclick = () => save('mk-pets.ics', ics(k), 'text/calendar'); $('#st').focus({ preventScroll: true });
}
export function ics(k) {                                                    // the booking as calendar entries, and a copy of what was agreed
  const t = x => String(x).replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n'), n = s => s.replace(/[-:]/g, ''), at = (d, h, m = 0) => `${n(d)}T${String(h).padStart(2, '0')}${String(m).padStart(2, '0')}00`, Z = 'TZID=Europe/London:', ev = [];
  const price = k.service === 'walk' ? `${money(k.price * k.days.length)} a week, paid on Fridays for the walks you had.` : k.service === 'home' ? `${money(k.price * k.visits)}, paid on Fridays for the visits you had.` : `${money(k.price)} for ${CLASSES} classes.`;
  const note = `${price} Free to cancel until 6pm the day before.\nSee or change it: ${link(k)}`, pet = k.pet || 'your ' + (k.kind === 'other' ? 'pet' : k.kind);
  const put = (i, from, to, what, rule, place) => ev.push('BEGIN:VEVENT', `UID:${k.key}-${i}@mkpets`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;${Z}${from}`, `DTEND;${Z}${to}`, ...(rule ? ['RRULE:' + rule] : []), `SUMMARY:${t(what)}`, ...(place ? [`LOCATION:${t(place)}`] : []), `DESCRIPTION:${t(note)}`, 'END:VEVENT');
  if (!k.met) { const [h, m] = k.meet.slice(11).split(':').map(Number); put('meet', at(k.meet.slice(0, 10), h, m), at(k.meet.slice(0, 10), h, m + 15), `MK Pets meets ${pet}`); }
  if (k.service === 'walk') put('walk', at(k.starts, k.times[0]), at(k.starts, k.times[0] + 2), `Walk for ${pet}`, 'FREQ=WEEKLY;BYDAY=' + k.days.map(d => ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'][d - 1]).join());
  if (k.service === 'home') k.times.forEach(h => put('visit' + h, at(k.starts, h), at(k.starts, h + 2), `Visit for ${pet}`, `FREQ=DAILY;COUNT=${Math.round((new Date(k.ends) - new Date(k.starts)) / 864e5) + 1}`));
  if (k.service === 'train') { const [h, m] = k.course.at.split(':').map(Number); put('class', at(k.starts, h, m), at(k.starts, h + 1, m), `Puppy class for ${pet}`, 'FREQ=WEEKLY;COUNT=' + CLASSES, k.course.place); }
  const zone = ['BEGIN:VTIMEZONE', 'TZID:Europe/London', 'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0000', 'TZOFFSETTO:+0100', 'TZNAME:BST', 'DTSTART:19700329T010000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT', 'BEGIN:STANDARD', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0000', 'TZNAME:GMT', 'DTSTART:19701025T020000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD', 'END:VTIMEZONE'];
  const fold = l => { let out = '', w = 0; for (const c of l) { const b = new TextEncoder().encode(c).length; if (w + b > 73) { out += '\r\n '; w = 1; } out += c; w += b; } return out; };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MK Pets//Booking//EN', 'CALSCALE:GREGORIAN', ...zone, ...ev, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}

/* ---------- a booking, to see or change: #b- and its private key ---------- */
export async function booking(key, k) {
  if (!k) {
    ui.sheet.innerHTML = ui.head('Your booking', ui.me.kind + '-walk', SERVICE.walk); draw('', '');
    try { k = await call('booking', { key }); } catch (e) { return down(e, () => booking(key)); }
    if (location.hash !== '#b-' + key) return;
    if (k && !k.gone && !ui.me.keys?.includes(key)) { ui.me.keys = [key, ...(ui.me.keys || [])].slice(0, 12); ui.remember(); }
  }
  if (!k || k.gone) { draw(`<div class="done"><h3>${k ? 'Cancelled.' : 'This booking isn’t here any more.'}</h3>${k ? '<p>There’s nothing to pay.</p>' : ''}</div>`, '<button class="btn" id="go">Done</button>'); $('#go').onclick = ui.close; return; }
  const s = SERVICE[k.service], w = thing(k), over = k.ends && !k.next.length && k.service !== 'train', stop = k.service === 'walk' ? 'Stop the walks' : k.service === 'home' ? 'Cancel these visits' : 'Cancel this place';
  ui.sheet.innerHTML = ui.head(`${its(k)} ${k.service === 'train' ? 'class' : w + 's'}`, `${k.kind}-${k.service}`, s);
  draw(`${facts(k)}${k.next.length ? `<div><h3>Next</h3><ul class="rows">${k.next.map(x => `<li${x.skipped ? ' class="off"' : ''}><b>${short(x.day)}</b><p>${x.skipped ? 'Skipped' : slot(x.hour)}</p>${x.open ? `<button class="tel" type="button" data-day="${x.day}" data-hour="${x.hour}" data-what="${x.skipped ? 'back' : 'skip'}" aria-label="${x.skipped ? 'Put back' : 'Skip'} ${long(x.day)}, ${slot(x.hour)}">${x.skipped ? 'Undo' : 'Skip'}</button>` : ''}</li>`).join('')}</ul><p class="tip">Free to skip until 6pm the day before.</p></div>` : ''}${over ? '<p class="what">All done. Book again any time.</p>' : ''}
    <div id="end">${over || (k.service === 'train' && k.starts < k.soonest) || (k.ends && k.service === 'walk') ? '' : `<button class="link" type="button" id="stop">${stop}</button>`}</div>`,
  `${OOPS}<button class="btn" id="cal" type="button">Add to calendar</button>`);
  $('#cal').onclick = () => save('mk-pets.ics', ics(k), 'text/calendar');
  const change = async (b, d) => busy(b, 'One moment', async () => { try { const x = await call('change', { key, ...d }); O = null; where().catch(() => {}); pill(); booking(key, x); } catch (e) { oops(e.message); } });
  $$('[data-day]', ui.sheet).forEach(b => { b.onclick = () => change(b, { what: b.dataset.what, day: b.dataset.day, hour: +b.dataset.hour }); });
  if ($('#stop')) $('#stop').onclick = () => {                              // asks once, in place
    const started = k.starts < k.soonest; $('#end').innerHTML = `<div class="ask"><b>${started ? `${stop} from ${long(k.soonest)}?` : `${stop.replace('Stop the walks', 'Cancel the walks')}?`}</b><button class="btn" type="button" id="yes">${started && k.service === 'walk' ? 'Stop' : 'Cancel'} ${k.service === 'train' ? 'it' : 'them'}</button><button class="link" type="button" id="no">Keep ${k.service === 'train' ? 'it' : 'them'}</button></div>`;
    $('#no').onclick = () => booking(key, k); $('#yes').onclick = () => change($('#yes'), { what: 'stop' }); $('#yes').focus(); $('#end').scrollIntoView({ block: 'center' });
  };
}

/* ---------- on the homepage: what's next for this phone's bookings ---------- */
export async function pill() {
  const keys = ui.me.keys || [], line = $('.line'); if (!keys.length) return;
  const L = await Promise.all(keys.slice(0, 6).map(key => call('booking', { key }).catch(() => undefined)));
  const dead = keys.filter((key, i) => L[i] === null || L[i]?.gone); if (dead.length) { ui.me.keys = keys.filter(k => !dead.includes(k)); ui.remember(); }
  const E = L.filter(k => k && !k.gone).flatMap(k => { const n = k.next.find(x => !x.skipped), one = SERVICE[k.service].w; return [...(k.met ? [] : [[k.meet, `We meet ${short(k.meet)}, ${clock(k.meet)}`, k]]), ...(n ? [[`${n.day}T${String(n.hour).padStart(2, '0')}`, `Next ${one} ${short(n.day)}, ${slot(n.hour)}`, k]] : []), ...(k.course && k.ends >= k.now.slice(0, 10) ? [[k.starts, `Class starts ${short(k.starts)}, ${clock(k.course.at)}`, k]] : [])]; }).sort((a, b) => a[0] < b[0] ? -1 : 1);
  line.innerHTML = E.length ? `<a class="next" href="#b-${E[0][2].key}">${esc(E[0][1])}</a>` : 'Pet care from your neighbours.';
}
