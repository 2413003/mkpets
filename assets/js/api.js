// Talks to the booking database. Every rule (free times, prices, who may see what) is in supabase/booking.sql.
import { db } from './data.js';
export async function call(name, d = {}) {
  let r;
  try { r = await fetch(`${db.url}/rest/v1/rpc/mkpets_${name}`, { method: 'POST', headers: { apikey: db.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ d }), signal: AbortSignal.timeout(12000) }); }
  catch (e) { throw Object.assign(new Error('No connection. Try again.'), { down: true }); }
  const j = await r.json().catch(() => null);
  if (!r.ok) throw Object.assign(new Error(j?.code === 'P0001' ? j.message : 'Something went wrong. Try again.'), { hint: j?.hint, down: j?.code !== 'P0001' });
  return j;
}
export function save(name, text, type) {                                    // hands the person a file
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
}
