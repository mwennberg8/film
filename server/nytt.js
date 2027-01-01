'use strict';
/* Film & Serier: vad som är nytt på tjänsterna, och vad som snart försvinner. Körs av brygga.js.

   En gång om dagen hämtas ändringarna från Movie of the Night. Det är ägarens egen nyckel, med
   1 000 frågor i månaden som också ska räcka till priserna i appen. Därför hämtas bara det som
   kommit sedan sist, och det som försvinner bara var tredje dag.

   Resultatet läggs i Homey som film_nytt_v1, det mest sedda först:
     { t, n:[['m603', när, 'netflix,svt', säsong eller 0]], b:[['m562', sista tiden, 'svt']] }
   Det som ska kommas ihåg ligger i MINNE, som bara bryggan ser. */
const fs = require('fs'), path = require('path');
const MINNE = process.env.FILM_MINNE || '/minne', FIL = path.join(MINNE, 'nytt.json');
const TMDB = process.env.FILM_PROV_TMDB || 'https://api.themoviedb.org/3/', MOTN = process.env.FILM_PROV_MOTN || 'https://api.movieofthenight.com/v4/';
const DYGN = 86400, BAKAT = 7, FRAMAT = 14, VARTREDJE = 3, MAXSIDOR = 12, MAXNYA = 90, MAXBORTA = 60, KVOTMAX = 0.9;
const PAUS = Number(process.env.FILM_NYTTPAUS) || 18e5, TIMME = 5;
/* Deras namn på tjänsten, och våra (TJANSTER). Bara det som ingår eller är gratis. */
const KATALOG = { netflix:['netflix', 'subscription'], prime:['prime', 'subscription'], disney:['disney', 'subscription'], hbo:['hbo', 'subscription'], apple:['appletv', 'subscription'], skyshowtime:['skyshowtime', 'subscription'],
  viaplay:['viaplay', 'subscription'], svtplay:['svt', 'free'], tv4play:['tv4', 'free', 'subscription'] };
const KATALOGER = Object.entries(KATALOG).flatMap(([id, [, ...typer]]) => typer.map((t) => id + '.' + t)).join(',');

let m = null, text = '', jobbar = false, vilaTill = 0;
const nu = () => Math.floor(Date.now() / 1000);
function las() {
  if (m) return;
  try { m = JSON.parse(fs.readFileSync(FIL, 'utf8')); } catch (e) { m = {}; }
  for (const f of ['nya', 'borta', 'titlar']) if (!m[f] || typeof m[f] !== 'object') m[f] = {};
  text = m.hamtat ? bygg() : '';
}
function spara() { fs.writeFileSync(FIL + '.ny', JSON.stringify(m), { mode:0o600 }); fs.renameSync(FIL + '.ny', FIL); }

async function hamta(url, huvud, forsok = 2) {
  for (;;) {
    try {
      const r = await fetch(url, { headers:{ accept:'application/json', ...huvud }, redirect:'manual', signal:AbortSignal.timeout(15000) });
      if (!r.ok) throw Object.assign(new Error(new URL(url).host + ' svarade ' + r.status), { status:r.status });
      const g = Number(r.headers.get('x-quota-granted')), a = Number(r.headers.get('x-quota-used')); if (g > 0) kvot = a / g;
      return await r.json();
    } catch (e) { if (!forsok-- || (e.status && e.status < 500)) throw e; await new Promise((k) => setTimeout(k, 2000)); }
  }
}
let kvot = 0;
/* En sorts ändringar: [[titel, tid, tjänst, säsong]]. */
async function andringar(nyckel, fraga) {
  const ut = []; let cursor = '', sidor = 0;
  do {
    const p = new URLSearchParams({ country:'se', catalogs:KATALOGER, ...fraga, ...(cursor ? { cursor } : {}) });
    const j = await hamta(MOTN + 'changes?' + p, { 'X-API-Key':nyckel }); sidor++;
    for (const x of Array.isArray(j.changes) ? j.changes : []) {
      const s = j.shows && j.shows[x.showId], id = /^(movie|tv)\/(\d{1,9})$/.exec((s && s.tmdbId) || ''), t = KATALOG[x.service && x.service.id];
      if (id && t && t.includes(x.streamingOptionType, 1) && x.timestamp > 0) ut.push([id[1][0] + id[2], x.timestamp, t[0], id[1] === 'tv' && x.season > 0 ? x.season : 0]);
    }
    cursor = j.hasMore ? String(j.nextCursor || '') : '';
  } while (cursor && sidor < MAXSIDOR && kvot < KVOTMAX);
  return ut;
}
/* Hur känd en titel är, för ordningen. Det utan affisch visas inte. */
async function kand(nyckel, k) {
  const kort = /^[0-9a-f]{32}$/i.test(nyckel), vag = (k[0] === 't' ? 'tv/' : 'movie/') + k.slice(1);
  try { const t = await hamta(TMDB + vag + (kort ? '?api_key=' + nyckel : ''), kort ? {} : { Authorization:'Bearer ' + nyckel }); return t.poster_path && !t.adult ? Math.round((Number(t.popularity) || 0) * 10) / 10 + Math.min(40, Math.sqrt(Number(t.vote_count) || 0) / 3) : 0; }
  catch (e) { if (e.status === 404) return 0; throw e; }
}
function bygg() {
  const t = nu(), plats = {};   // så många filmer och lika många serier
  const rad = (l, max, ok) => Object.entries(l).filter(([k, x]) => m.titlar[k] > 0 && ok(x)).sort((a, b) => m.titlar[b[0]] - m.titlar[a[0]]).filter(([k]) => { const p = max + k[0]; plats[p] = (plats[p] || 0) + 1; return plats[p] <= max; }).map(([k, x]) => [k, ...x]);
  return JSON.stringify({ t:m.hamtat, n:rad(m.nya, MAXNYA, (x) => x[0] >= t - (BAKAT + 1) * DYGN), b:rad(m.borta, MAXBORTA, (x) => x[0] > t).map((x) => x.slice(0, 3)) });
}
async function dagens(app, dag, logga) {
  const v = (f) => (app[f] && app[f].v) || '', pris = v('prisnyckel'), tmdb = v('nyckel'), t = nu(); if (!pris.startsWith('motn-key-') || !tmdb) return false;
  const nya = { ...m.nya }, fran = Math.max(t - BAKAT * DYGN, (m.hamtat || 0) - DYGN);
  const tjanster = (a, b) => [...new Set([...(a ? a.split(',') : []), b])].join(',');
  /* Hela titlar först. En ny säsong räknas bara när serien inte själv är ny. */
  const hela = await andringar(pris, { change_type:'new', item_type:'show', from:fran }), sasong = await andringar(pris, { change_type:'new', item_type:'season', from:fran });
  for (const [k, nar, tj] of hela) nya[k] = [Math.max(nar, nya[k] ? nya[k][0] : 0), tjanster(nya[k] && nya[k][1], tj), 0];
  for (const [k, nar, tj, s] of sasong) { const har = nya[k]; if (!har) nya[k] = [nar, tj, s]; else if (har[2]) nya[k] = [Math.max(nar, har[0]), tjanster(har[1], tj), Math.max(s, har[2])]; }
  for (const k of Object.keys(nya)) if (nya[k][0] < t - (BAKAT + 1) * DYGN) delete nya[k];
  let borta = m.borta, bortaDag = m.bortaDag;
  if (!bortaDag || dag - bortaDag >= VARTREDJE) {
    borta = {};
    for (const [k, nar, tj] of await andringar(pris, { change_type:'expiring', item_type:'show', from:t, to:t + (FRAMAT + VARTREDJE) * DYGN })) borta[k] = [Math.min(nar, borta[k] ? borta[k][0] : Infinity), tjanster(borta[k] && borta[k][1], tj)];
    bortaDag = dag;
  }
  const titlar = {}, alla = [...new Set([...Object.keys(nya), ...Object.keys(borta)])];
  for (let i = 0; i < alla.length; i += 8) await Promise.all(alla.slice(i, i + 8).map(async (k) => { titlar[k] = k in m.titlar ? m.titlar[k] : await kand(tmdb, k); }));
  Object.assign(m, { nya, borta, bortaDag, titlar, hamtat:t, dag }); spara(); text = bygg();
  logga('nytt på tjänsterna: ' + Object.keys(nya).length + ' nya, ' + Object.keys(borta).length + ' försvinner snart, ' + Math.round(kvot * 100) + ' % av månadens frågor använda');
  return true;
}
/* Kallas efter varje varv. Ger true när det finns något nytt att lägga i Homey. */
async function kor(app, logga) {
  las(); const d = new Date(), dag = Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5);
  if (jobbar || Date.now() < vilaTill || m.dag === dag || (m.hamtat && d.getHours() < TIMME)) return false;
  jobbar = true;
  try { const ny = await dagens(app, dag, logga); if (!ny) vilaTill = Date.now() + PAUS; return ny; }
  catch (e) { vilaTill = Date.now() + (e.status === 429 || e.status === 401 || e.status === 403 ? 12 * PAUS : PAUS); logga('FEL nytt på tjänsterna: ' + e.message); return false; }
  finally { jobbar = false; }
}
module.exports = { kor, text:() => { las(); return text; } };
