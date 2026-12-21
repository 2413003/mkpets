// Small helpers shared by the site, booking and the team page.
export const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const tel = p => 'tel:' + String(p).replace(/[^\d+]/g, ''), money = n => '£' + (n % 1 ? n.toFixed(2) : n.toLocaleString('en-GB'));
export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : w.endsWith('s') ? 'es' : 's'}`, and = L => L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L.at(-1) : L[0] || '';
const X = '6456505557545457240611070f0d0a030c05094a05074a110f';          // the MK contact address, scrambled so spam bots can't read it
export const address = () => { const b = X.match(/../g).map(h => parseInt(h, 16)); return String.fromCharCode(...b.slice(1).map(c => c ^ b[0])); };

/* Dates are plain text such as 2026-12-28, on Milton Keynes time, so no phone's time zone can move them. */
const W = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], show = o => { const f = new Intl.DateTimeFormat('en-GB', o); return s => f.format(date(s)).replace(',', ''); };
export const date = s => { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const add = (s, n) => { const d = date(s); d.setDate(d.getDate() + n); return iso(d); }, weekday = s => date(s).getDay() || 7;   // 1 is Monday
export const long = show({ weekday: 'long', day: 'numeric', month: 'long' }), short = show({ weekday: 'short', day: 'numeric', month: 'short' }), plain = show({ day: 'numeric', month: 'long' }), dayname = show({ weekday: 'long' });
export const days = a => a.length === 7 ? 'Every day' : a.join() === '1,2,3,4,5' ? 'Mon to Fri' : and(a.map(d => W[d - 1]));
const twelve = h => (h + 11) % 12 + 1;
export const clock = t => { const [h, m] = t.slice(-5).split(':').map(Number); return twelve(h) + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? 'am' : 'pm'); };
export const slot = h => `${twelve(h)} to ${twelve(h + 2)}${h === 10 ? '' : h < 10 ? 'am' : 'pm'}`;

/* Form parts */
export const ERR = '<p class="err" role="alert" hidden></p>';
export const chips = (id, o, one, picked = [], look = '') => `<div class="chips ${look}">${o.map(x => { const [v, t = v, a] = [].concat(x); return `<label><input type="${one ? 'radio' : 'checkbox'}" name="${id}" value="${esc(v)}"${picked.map(String).includes(String(v)) ? ' checked' : ''}${a ? ` aria-label="${esc(a)}"` : ''}><span>${t}</span></label>`; }).join('')}</div>`;
export const group = (id, q, body, lead = '') => `<fieldset class="f" data-f="${id}"><legend>${q}</legend>${lead ? `<p class="lead">${lead}</p>` : ''}${body}<p class="tip" hidden></p>${ERR}</fieldset>`;
export const input = (id, q, value = '', o = {}) => `<div class="f" data-f="${id}"><label for="f-${id}">${q}${o.optional ? ' <small>Optional</small>' : ''}</label>${o.lines ? `<textarea class="in" id="f-${id}" name="${id}" rows="${o.lines}" maxlength="600"></textarea>`
  : `<input class="in" id="f-${id}" name="${id}" type="${o.type || 'text'}" value="${esc(value)}" maxlength="120"${o.type === 'date' || o.type === 'time' ? ' required' : ''}${o.min ? ` min="${o.min}"` : ''}${o.auto ? ` autocomplete="${o.auto}"` : ''}>`}${ERR}</div>`;
export const select = (id, q, options) => `<div class="f" data-f="${id}"><label for="f-${id}">${q}</label><select class="in" id="f-${id}" name="${id}">${options}</select>${ERR}</div>`;
export const WEEK = W.map((d, i) => [i + 1, d]);
export const picked = n => $$(`#form [name="${n}"]:checked`).map(i => i.value), value = n => $(`#form [name="${n}"]`)?.value.trim() || '';
export function wrong(n, m) {                                                // show or clear what is wrong with one question
  const w = $(`#form [data-f="${n}"]`); if (!w) return; const p = $('.err', w); w.classList.toggle('bad', !!m); p.hidden = !m; p.textContent = m || '';
}
export function check(rules) {                                              // [question, is it right, what to say]. Goes to the first that is wrong
  let first; for (const [n, ok, m] of rules) { wrong(n, ok ? '' : m); if (!ok && !first) first = $(`#form [data-f="${n}"]`); }
  if (first) { first.scrollIntoView({ block: 'center' }); $('input:not(:disabled),select,textarea', first)?.focus({ preventScroll: true }); } return !first;
}
export const PHONE = /^(\+44|0044)?\s*\(?0?\)?\s*[1-37-9](\D*\d){8,9}\D*$/;
export async function busy(b, text, f) {                                    // one tap at a time, with the button saying what is happening
  if (b.disabled) return; const t = b.textContent; b.disabled = true; b.textContent = text;
  try { return await f(); } finally { b.disabled = false; b.textContent = t; }
}
