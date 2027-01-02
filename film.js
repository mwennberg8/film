/* film.js — Film & Serier (hette Filmkväll till v1031): vad som finns på streamingtjänsterna i Sverige.
 *
 * Appen spelar inte upp något. Den visar vad som ingår i de tjänster man har,
 * vad som är gratis och vad som går att hyra eller köpa, och länkar vidare.
 *
 * KÄLLOR
 *   TMDB (api.themoviedb.org): titlar, bilder, och vilken tjänst som har vad.
 *     Tjänsteuppgifterna kommer från JustWatch och ska krediteras (#kalla, på sidan Inställningar).
 *     Priser och direktlänkar till titeln finns INTE hos TMDB.
 *   Movie of the Night (api.movieofthenight.com): priser och direktlänkar.
 *     Valfri, egen nyckel, 1 000 frågor i månaden – frågas därför bara när en
 *     titel öppnas, och svaret sparas i tre dygn. Täcker inte SVT Play, TV4 Play
 *     eller Viaplay.
 *   OMDb (www.omdbapi.com): IMDb:s betyg. Valfri, egen nyckel, runt 1 000 frågor
 *     om dagen. Ett betyg sparas i 30 dygn. Utan nyckel gäller TMDB:s betyg.
 *
 * BETYG, SPARADE TITLAR OCH VALDA TJÄNSTER sparas per person, på enheten och i Homeys Logic-variabel film_sedda_v2.
 * Den som satt ett betyg har sett titeln.
 *
 * NYCKLAR OCH VAL sparas på enheten och i Homeys Logic-variabel film_app_v1, så
 * att telefonerna och väggplattan får samma. Nyckeln ska aldrig in i repot, som
 * är öppet.
 */
'use strict';
/* Appens egen version. Höjs vid varje ändring. Visas längst ner på sidan Inställningar. */
const FILM_VERSION = 'v1.24.2';
/* Appens egen adress, mwennberg8.github.io/film/. Till och med v1.10.0 låg den i /dashboard/film/, inuti
   Dashboard-appens område, och då räknade Android den och dess aviseringar till Dashboard. Den gamla adressen
   fungerar fortfarande, för dem som har den på hemskärmen, tv-appen och väggplattan, och laddar sidan härifrån (GAMMAL). */
const ADRESS = new URL('./', document.currentScript.src).href, GAMMAL = !location.href.startsWith(ADRESS);
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const Q = new URLSearchParams(location.search);
/* Tv-appen öppnar sidan med ?tv=1 (se tv/tv.js). Tv:n är en egen person, TVID, som inte sätter betyg,
   inte räknas bland dem som tittar och bara får tips för kvällen, se Tips. */
const TVLAGE = Q.get('tv') === '1', TVID = 'tv';
const DYGN = 864e5;

const IK = {
  bak:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>',
  sok:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
  ned:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9.5 6 6 6-6"/></svg>',
  dela:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 7.500 12 3.500l4 4M7 11H5.500v9h13v-9H17"/></svg>',
  fram:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>',
  spara:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1Z"/></svg>',
  installningar:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>',
  bock:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  stjarna:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>',
  sort:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M4.5 15.5 8 19l3.5-3.5M16 19V5M12.5 8.5 16 5l3.5 3.5"/></svg>',
  filter:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>',
  penna:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  plus:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12"/></svg>',
  svajp:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7.5" y="4" width="9" height="16" rx="2"/><path d="M4 9 1.8 12 4 15M20 9l2.2 3-2.2 3"/></svg>',
  tarning:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.8 8.8h.01M15.2 8.8h.01M12 12h.01M8.8 15.2h.01M15.2 15.2h.01" stroke-width="2.6"/></svg>',
  angra:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
  rutor:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6.500" height="6.500" rx="1.800"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.800"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.800"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.800"/></svg>',
  klocka:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4"/></svg>',
  tv:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="12" rx="2.5"/><path d="M8.5 20.5h7"/></svg>',
  dold:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l16 16M9.500 5.700A9.500 9.500 0 0 1 12 5.400c5 0 8 4 9 6.600a12 12 0 0 1-2.500 3.700M6.300 7.500A12.500 12.500 0 0 0 3 12c1 2.600 4 6.600 9 6.600a9.300 9.300 0 0 0 4-.9"/></svg>',
  kryss:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg>',
  ut:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 16 17 7M9 7h8v8"/></svg>',
  spela:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5Z"/></svg>',
  person:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.500 20c.8-4 3.800-6 7.500-6s6.700 2 7.500 6"/></svg>',
  lank:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.700 0l3.100-3.100a4 4 0 0 0-5.700-5.700L12 6.300M14 10a4 4 0 0 0-5.700 0l-3.100 3.100a4 4 0 0 0 5.700 5.700L12 17.700"/></svg>',
  tema:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>',
  hamta:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14"/></svg>',
  nyckel:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="15.500" r="4"/><path d="m11 12.500 8-8M16 7.500l2.500 2.500"/></svg>',
  nej:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>',
};

/* ===================== Tjänsterna =====================
   re matchar TMDB:s namn. Namnen är säkrare än id:n, som skiljer mellan länder –
   utom för Apple: abonnemanget och butiken har båda hetat "Apple TV", så de
   skiljs åt på id (350 är abonnemanget, 2 är butiken).
   butik: bara hyra och köp, går inte att ha som abonnemang.
   sok:   tjänstens egen sökning. Saknas den används TMDB:s länksida.
   app:   Android-appens paketnamn, ur tjänstens egen assetlinks.json. */
const TJANSTER = [
  { k:'netflix', namn:'Netflix', f:'#b81d24', app:'com.netflix.mediaclient', re:/^netflix\b/i, sok:'https://www.netflix.com/search?q=' },
  { k:'prime', namn:'Prime Video', f:'#1a6fb0', app:'com.amazon.avod.thirdpartyclient', re:/^amazon prime video( with ads)?$|^prime video$/i, sok:'https://www.primevideo.com/search?phrase=' },
  { k:'disney', namn:'Disney+', f:'#123a8c', app:'com.disney.disneyplus', re:/^disney ?(\+|plus)$/i },
  { k:'hbo', namn:'HBO Max', f:'#4b2a9b', app:'com.wbd.stream', re:/^(hbo )?max$/i },
  { k:'appletv', namn:'Apple TV', f:'#3a3f4a', app:'com.apple.atve.androidtv.appletv', id:350, re:/^apple tv ?(\+|plus)$/i, sok:'https://tv.apple.com/se/search?term=' },
  { k:'svt', namn:'SVT Play', f:'#2c7a3d', app:'se.svt.android.svtplay', re:/^svt( ?play)?$/i, sok:'https://www.svtplay.se/sok?q=', gratis:true },
  { k:'tv4', namn:'TV4 Play', f:'#c8321f', app:'se.tv4.tv4playtab', re:/^tv4( ?play)?$/i, sok:'https://www.tv4play.se/sok/' },
  { k:'viaplay', namn:'Viaplay', f:'#a3195b', app:'com.viaplay.android', re:/^viaplay$/i },
  { k:'skyshowtime', namn:'SkyShowtime', f:'#5a2a86', app:'com.skyshowtime.skyshowtime.google', re:/^skyshowtime$/i },
  /* Gratis, men bara med lånekort på ett bibliotek som är med. */
  { k:'cineasterna', namn:'Cineasterna', f:'#4a4f5c', re:/^cineasterna$/i, gratis:true, villkor:'Med lånekort på bibliotek som är med' },
  { k:'applebutik', namn:'Apple TV (butiken)', f:'#3a3f4a', app:'com.apple.atve.androidtv.appletv', id:2, re:/^(apple tv store|apple itunes|itunes)$/i, sok:'https://tv.apple.com/se/search?term=', butik:true },
  { k:'google', namn:'Google Play', f:'#1f7a5c', re:/^google play/i, sok:'https://play.google.com/store/search?c=movies&q=', butik:true },
  { k:'primebutik', namn:'Prime Video (butiken)', f:'#1a6fb0', app:'com.amazon.avod.thirdpartyclient', re:/^amazon video$/i, sok:'https://www.primevideo.com/search?phrase=', butik:true },
  { k:'sfanytime', namn:'SF Anytime', f:'#9a2230', re:/^sf ?anytime$/i, butik:true },
  { k:'rakuten', namn:'Rakuten TV', f:'#a81e2c', re:/^rakuten tv$/i, butik:true },
  { k:'youtube', namn:'YouTube', f:'#b3261e', app:'com.google.android.youtube', re:/^youtube$/i, butik:true },
];
/* Inget man kan ha: JustWatchs egen provkanal. */
const DOLDA = /^justwatch/i;
const TJ = Object.fromEntries(TJANSTER.map((t) => [t.k, t]));

function tjanstNyckel(p) {
  const pid = TJANSTER.find((t) => t.id && t.id === p.provider_id);
  if (pid) return pid.k;
  const t = TJANSTER.find((t) => t.re.test(String(p.provider_name || '').trim()));
  return t ? t.k : 'p' + p.provider_id;
}

/* ===================== Sparat ===================== */
/* Varje fält har en egen tidsstämpel, och det senast ändrade vinner. Annars hade
   en ny film i listan på telefonen slängt tjänsterna någon valt på plattan. */
const SPAR = 'film_app_v1';
/* lista = den gamla gemensamma listan (till v1053). Nu har var och en sin, se nedan.
   mina = de gemensamma tjänsterna. Gäller den som inte har valt egna (från v1057). */
const FALT = { nyckel:'', prisnyckel:'', imdbnyckel:'', mina:null, lista:[] };
let S = lsGet(SPAR, {}) || {};
const val = (f) => (S[f] && S[f].v !== undefined ? S[f].v : FALT[f]);
function satt(f, v) {
  if (DEMO) { DEMOVAL[f] = v; return; }
  S[f] = { v, t: Date.now() }; lsSet(SPAR, S); synkaSnart();
}
let DEMO = Q.get('demo') === '1';
const DEMOVAL = { mina:null, lista:[] };
const mitt = (f) => (DEMO ? (f in DEMOVAL ? DEMOVAL[f] : FALT[f]) : val(f));
const radMina = () => { const id = jagId(), r = id && seddData()['j.' + id]; return r && Array.isArray(r[0]) ? r[0] : mitt('mina') || []; };
/* I samma rad ligger det man har ändrat om vad som är dolt: 'd:<k>' = dold, 'v:<k>' = visas fast den är dold från början. */
const arDoldval = (k) => /^[dv]:/.test(k), mina = () => radMina().filter((k) => !arDoldval(k));
/* En annans tjänster, och allas tillsammans. Den som inte valt några har de gemensamma. */
const minaFor = (id) => { const r = seddData()['j.' + id]; return (r && Array.isArray(r[0]) ? r[0] : mitt('mina') || []).filter((k) => !arDoldval(k)); };
const allasMina = (ids) => [...new Set(ids.flatMap(minaFor))];
const DOLDSTD = ['p283'];   // Crunchyroll
/* Dolda tjänster. En man har valt under "Vilka har du?" är aldrig dold. */
function dolda() {
  const l = radMina(), d = new Set(DOLDSTD.filter((k) => !l.includes('v:' + k)));
  for (const k of l) if (k.startsWith('d:')) d.add(k.slice(2));
  for (const k of l) d.delete(k);
  return d;
}
function sattDold(k, pa) { sattMina([...radMina().filter((x) => x !== 'd:' + k && x !== 'v:' + k), ...(pa !== DOLDSTD.includes(k) ? [(pa ? 'd:' : 'v:') + k] : [])]); }

/* Egna betyg, sparade titlar och valda tjänster, per person. En platt lista, tiderna i sekunder:
     'p.x7k2'    : [namn, ändrat]          personen, namn '' = borttagen
     'j.x7k2'    : [[tjänster], ändrat]    saknas den gäller de gemensamma (radMina ovan)
     'm603.x7k2' : [betyg, ändrat, sedd]   betyg 0 = borttaget
     'sm603.x7k2': [1, ändrat, sparad]     i personens lista Sparade, 0 = borttagen
     'nab12cd34.x7k2': [[adress, nyckel, hemlighet], ändrat]   en enhet med aviseringar, 0 = av
   Det borttagna ligger kvar så att en annan skärm inte lägger tillbaka det. Slås ihop
   rad för rad, till skillnad från fälten ovan: två telefoner kan sätta betyg samtidigt.
   Betygen från v1042–v1049 hade ingen person (film_sedda_v1, 'm603'). De läses in
   som person 0 tills någon säger att de är deras. */
const SEDDSPAR = 'film_sedda_v2', SEDDGAMMAL = 'film_sedda_v1', UTANNAMN = '0';
/* [allt från båda, om b hade något nyare än a] */
function slaIhop(a, b) {
  const ut = Object.assign({}, a); let nytt = false;
  for (const k of Object.keys(b || {})) if (/^(p|j|n[a-z0-9]{8}|[srbx]?[mt]\d+)\.[a-z0-9]+$/.test(k) && Array.isArray(b[k]) && (!a[k] || b[k][1] > a[k][1])) { ut[k] = b[k]; nytt = true; }
  return [ut, nytt];
}
const franGammal = (o) => Object.fromEntries(Object.keys(o || {}).filter((k) => /^[mt]\d+$/.test(k)).map((k) => [k + '.' + UTANNAMN, o[k]]));
const lasSedda = () => slaIhop(slaIhop({}, lsGet(SEDDSPAR, {}))[0], franGammal(lsGet(SEDDGAMMAL, {})))[0];
let SEDDA = lasSedda();
const DEMOSEDDA = { 'p.a':['Alex', 1], 'p.b':['Kim', 1], 'p.tv':['Tv', 1], 'm11.b':[8, 1, 1798000000], 'm12.a':[7, 1, 1797900000], 'm12.b':[5, 1, 1797900000], 'rm18.b':[[['a', 1798000000, 'Den här måste du se!']], 1], 'rm13.b':[[['a', 1797950000, '']], 1], 'bm13.a':[1797950000, 1] };
const seddData = () => (DEMO ? DEMOSEDDA : SEDDA);
const personer = () => Object.keys(seddData()).filter((k) => k.startsWith('p.') && k !== 'p.' + TVID && seddData()[k][0]).map((k) => ({ id:k.slice(2), namn:String(seddData()[k][0]) })).sort((a, b) => a.namn.localeCompare(b.namn, 'sv'));
/* Vem som använder enheten. Väljs en gång, och gäller bara här. */
let JAGVAL = lsGet('film_jag', ''), DEMOJAG = 'a';
function jagId() { const id = DEMO ? DEMOJAG : JAGVAL, p = id && seddData()['p.' + id]; return p && p[0] ? id : ''; }
const namnPa = (id) => { const p = seddData()['p.' + id]; return p && p[0] ? String(p[0]) : 'Utan namn'; };
/* Varje person har sin färg, lika på alla enheter: id:t ger platsen, och är den
   upptagen tas nästa lediga. Alla klarar vit text. */
const FARGER = ['#2f6fb3', '#b5561c', '#3b7d46', '#8050b8', '#1c7f86', '#b83a78', '#7a6a14', '#5b6b86'];
let fargMinne = ['', {}];
function fargAv(id) {
  const alla = Object.keys(seddData()).filter((k) => k.startsWith('p.') && k !== 'p.' + TVID).map((k) => k.slice(2)).sort(), marke = alla.join();
  if (fargMinne[0] !== marke) {
    const f = {}; let lediga = [];
    for (const x of alla) {
      if (!lediga.length) lediga = FARGER.map((c, i) => i);
      let i = [...x].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % FARGER.length; while (!lediga.includes(i)) i = (i + 1) % FARGER.length;
      lediga.splice(lediga.indexOf(i), 1); f[x] = FARGER[i];
    }
    fargMinne = [marke, f];
  }
  return fargMinne[1][id] || '#6b6260';
}
const bokstav = (id) => (id === UTANNAMN ? '?' : esc([...namnPa(id)][0].toUpperCase()));
const betygAv = (k, id) => { const x = id && seddData()[k + '.' + id]; return x && Number(x[0]) > 0 ? { id, b:Number(x[0]), t:Number(x[2]) || 0 } : null; };
const mittAv = (k) => betygAv(k, jagId());
/* De andras betyg på en titel, det senaste först. */
const andrasAv = (k) => [...personer().map((p) => p.id), UTANNAMN].filter((id) => id !== jagId()).map((id) => betygAv(k, id)).filter(Boolean).sort((a, b) => b.t - a.t);
const seddaNycklar = () => [...new Set(Object.keys(seddData()).filter((k) => /^[mt]\d/.test(k) && Number(seddData()[k][0]) > 0).map((k) => k.split('.')[0]))];
const antalAv = (id) => seddaNycklar().filter((k) => betygAv(k, id)).length;
/* Ändrar rader: f får listan och skriver i den. */
function andraSedda(f) {
  const nu = Math.floor(Date.now() / 1000);
  if (DEMO) { f(DEMOSEDDA, nu); return; }
  /* Appen kan vara öppen både för sig och inne i Dashboard, med samma lagring. */
  SEDDA = slaIhop(SEDDA, lsGet(SEDDSPAR, {}))[0]; f(SEDDA, nu);
  lsSet(SEDDSPAR, SEDDA); SPARLAGE = ''; ritaSparlage(); synkaSnart();
}
function sattBetyg(k, b) {
  const id = jagId(), fore = mittAv(k); if (!id) return;
  andraSedda((l, nu) => { l[k + '.' + id] = [b, nu, fore ? fore.t : nu]; });
}
/* Det en person har sparat för att se, det senaste först. Ett betyg som är nyare än
   sparandet flyttar titeln till Sedda. Tas betyget bort är den sparad igen, och det
   går att spara en sedd titel på nytt för att se om den. */
const arSparad = (k) => { const s = seddData()[k], b = seddData()[k.slice(1)]; return Number(s[0]) > 0 && !(b && Number(b[0]) > 0 && b[1] >= s[1]); };
const sparadeAv = (id) => (id ? Object.keys(seddData()).filter((k) => /^s[mt]\d/.test(k) && k.endsWith('.' + id) && arSparad(k))
  .sort((a, b) => seddData()[b][2] - seddData()[a][2]).map((k) => k.slice(1).split('.')[0]) : []);
const listan = () => sparadeAv(jagId());
/* Vilka tjänster man har. Utan person ändras de gemensamma. */
function sattMina(l) {
  const id = jagId(); if (!id) { satt('mina', l); return; }
  /* Flera tryck samma sekund ska ändå få stigande tid, annars vinner inte det sista. */
  andraSedda((alla, nu) => { const r = alla['j.' + id]; alla['j.' + id] = [l, Math.max(nu, r ? r[1] + 1 : 0)]; });
}
const dina = () => (jagId() && !TVLAGE ? 'dina' : 'era');
function spara(k, pa) { const id = jagId(); if (id) andraSedda((l, nu) => { const b = l[k + '.' + id]; l['s' + k + '.' + id] = [pa ? 1 : 0, Math.max(nu, b ? b[1] + 1 : 0), nu]; }); ritaMarken(); }
/* Det som sparades medan listan var gemensam ligger kvar tills någon säger att det är deras. */
const gemensamma = () => (mitt('lista') || []).filter((k) => /^[mt]\d+$/.test(k));
function taOverLista() {
  const id = jagId(), g = gemensamma(), har = listan(); if (!id) return;
  andraSedda((l, nu) => { g.forEach((k, i) => { if (!har.includes(k) && !betygAv(k, id)) l['s' + k + '.' + id] = [1, nu, nu - 1 - i]; }); });
  satt('lista', []);
}
function valjJag(id) { if (DEMO) DEMOJAG = id; else { JAGVAL = id; lsSet('film_jag', id); if (AVIS.pa) setTimeout(() => (jagId() ? avisKolla() : avisSkriv(0)), 0); } }
/* Lägger betygen utan namn på den som använder enheten. */
function taOverBetyg() {
  const id = jagId(); if (!id) return;
  andraSedda((l, nu) => { for (const k of seddaNycklar()) { const g = betygAv(k, UTANNAMN); if (!g) continue; if (!betygAv(k, id)) l[k + '.' + id] = [g.b, nu, g.t]; l[k + '.' + UTANNAMN] = [0, nu, g.t]; } });
}

/* ===================== Homey ===================== */
/* Samma inloggning som dashboarden (homeycred_v1, samma adress på nätet).
   Saknas den fungerar appen ändå, med det som är sparat på enheten. */
function cred() { const c = lsGet('homeycred_v1', null); return c && c.token && c.homeyId ? c : null; }
function homeyVagar(c) {
  const ut = [];
  if (c.lan) {
    let u = String(c.lan).trim().replace(/\/+$/, '');
    const m = u.replace(/^https?:\/\//i, '').match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})/);
    /* Sidan går över https och får inte fråga http://<ip> – Homeys eget namn går. */
    if (m && !/^https:/i.test(u)) u = 'https://' + m.slice(1).join('-') + '.homey.homeylocal.com';
    if (/^https:/i.test(u)) ut.push(u);
  }
  ut.push('https://' + c.homeyId + '.connect.athom.com');
  return ut;
}
/* Frågar hemmets adress och molnet samtidigt, som valjVag i dashboarden. Borta svarar aldrig
   den lokala adressen, och molnet ska inte vänta på den. Hemma vinner den lokala, om den svarar
   senast 250 ms efter molnet. Ger [adress, variabler] eller null. */
function homeyLista(c) {
  return new Promise((klar) => {
    const vagar = homeyVagar(c), svar = []; let kvar = vagar.length;
    const basta = () => { const i = svar.findIndex(Boolean); klar(i < 0 ? null : [vagar[i], svar[i]]); };
    vagar.forEach((bas, i) => homeyAnrop(bas, c, '').then((alla) => { svar[i] = alla || {}; }, () => {}).then(() => {
      kvar--; if (!kvar || svar[0]) basta(); else if (svar[i]) setTimeout(basta, 250);
    }));
  });
}
async function homeyAnrop(bas, c, vag, opt) {
  const ctl = new AbortController(), tid = setTimeout(() => ctl.abort(), 12000);
  try {
    const r = await fetch(bas + '/api/manager/logic/variable/' + vag, Object.assign({ cache:'no-store', signal:ctl.signal,
      headers:{ Authorization:'Bearer ' + c.token, 'Content-Type':'application/json' } }, opt));
    if (!r.ok) throw new Error('Homey svarade ' + r.status);
    return await r.json();
  } finally { clearTimeout(tid); }
}
/* ===================== Inbjudna =====================
   Någon utanför hemmet kan få en egen länk (#bjud/…) med adressen till minidatorn
   och en kod. Deras betyg går dit i stället för till Homey, se server/README.md.
   GAST är {a: adress, k: kod, id: person} eller {av: 1} när inbjudan stängts av. */
const GASTSPAR = 'film_gast_v1';
let GAST = lsGet(GASTSPAR, null), GASTLAGE = '', GASTDAR = null, gastForsok = 0;
const gast = () => (!DEMO && GAST && GAST.k && !cred() ? GAST : null);
function lasLank(text) {
  const m = /#bjud\/([\w-]+)/.exec(text || ''); if (!m) return null;
  try {
    const o = JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')));
    return /^https:\/\/[a-z0-9.-]+\.ts\.net(:\d+)?(\/[\w/-]*)?$/.test(o.a) && /^[\w-]{40,100}$/.test(o.k) ? { a:o.a, k:o.k } : null;
  } catch (e) { return null; }
}
function sattGast(l) {
  if (!GAST || GAST.k !== l.k) { GAST = l; GASTDAR = null; lsSet(GASTSPAR, GAST); }
  GASTLAGE = ''; gastForsok = 0;
}
async function synkaGast(g) {
  const fraga = async (rader) => {
    const ctl = new AbortController(), tid = setTimeout(() => ctl.abort(), 10000);
    try {
      const r = await fetch(g.a + '/synk', { method:'POST', cache:'no-store', signal:ctl.signal, headers:{ Authorization:'Bearer ' + g.k, 'Content-Type':'application/json' }, body:JSON.stringify({ rader, nytt:NYTT.t }) });
      if (!r.ok) throw Object.assign(new Error('Minidatorn svarade ' + r.status), { status:r.status });
      return await r.json();
    } finally { clearTimeout(tid); }
  };
  /* Det egna som inte finns där borta. */
  const osant = (dar) => Object.fromEntries(Object.keys(SEDDA).filter((k) => g.id && k.endsWith('.' + g.id) && (!dar[k] || (SEDDA[k][1] > dar[k][1] && JSON.stringify(SEDDA[k][0]) !== JSON.stringify(dar[k][0])))).map((k) => [k, SEDDA[k]]));
  try {
    let d = await fraga(GASTDAR ? osant(GASTDAR) : {}), nyttKom = sattNytt(d.nytt);
    if (GAST !== g) return false;
    const ny = !g.id; if (ny) { g.id = d.id; lsSet(GASTSPAR, g); }
    const kvar = osant(d.rader); if (Object.keys(kvar).length) d = await fraga(kvar);
    GASTDAR = d.rader; sattPushnyckel(d.push); const nyaTitlar = sattNytt(d.nytt) || nyttKom; nyttKom = false;
    let [ihop, nytt] = slaIhop(SEDDA, d.rader); nytt = nytt || nyaTitlar; if (nytt) { SEDDA = ihop; lsSet(SEDDSPAR, SEDDA); }
    if (JAGVAL !== g.id) valjJag(g.id);
    for (const [f, v] of Object.entries({ ...d.falt, mina:d.mina })) if (f in FALT && v && JSON.stringify(v) !== JSON.stringify(val(f))) { S[f] = { v, t:Date.now() }; nytt = true; }
    lsSet(SPAR, S); GASTLAGE = ''; SPARLAGE = Object.keys(osant(d.rader)).length ? '' : 'homey';
    if (ny) setTimeout(() => { toast(TVLAGE ? 'Tv:n är kopplad' : 'Välkommen, ' + namnPa(g.id)); if (!seddData()['j.' + g.id] && !TVLAGE) location.hash = '#tjanster'; }, 0);
    return nytt || ny;
  } catch (e) {
    SPARLAGE = 'fel'; if (GAST !== g) return false;
    if (e.status === 403) {
      GAST = { av:1 }; lsSet(GASTSPAR, GAST); for (const f of ['nyckel', 'prisnyckel', 'imdbnyckel']) delete S[f];
      lsSet(SPAR, S); MINNE.clear(); UTBUD = null; HEMMARKE = ''; visa_(); return false;
    }
    if (!g.id) {
      /* En ny länk börjar gälla inom en halv minut. */
      const slut = ++gastForsok > 12; GASTLAGE = e.status === 401 ? (slut ? 'okand' : 'vantar') : 'nat';
      if (!slut) setTimeout(() => { if (GAST === g && !g.id) synka().then(efterSynk); }, 8000);
      if (!hem.hidden && !val('nyckel')) visaStart();
    }
    return false;
  }
}
/* Sidan man kommer till från länken. */
function visaBjuden(h) {
  const l = lasLank(h), sida = (rubrik, text, knappar) => {
    topp(APPNAMN); hem.hidden = true; ovrig.hidden = false; SENAST = h;
    ovrig.innerHTML = '<div class="kort"><h3>' + rubrik + '</h3>' + text + '<div class="knappar">' + knappar + '</div></div>';
  };
  if (!l) { sida('Länken är inte komplett', '<p>En del av den saknas. Be om den en gång till, eller kopiera hela länken och öppna den i webbläsaren.</p>', '<button class="knapp" data-gor="bjudhem">Till startsidan</button>'); return; }
  if (cred() && AGARE) { sida('Öppna länken på personens enhet', '<p>Det här är din enhet. Skicka länken till den som ska ha den, eller lås den här enheten till personen.</p>', '<button class="knapp pri" data-gor="bjudkopiera">Kopiera länken</button><button class="knapp" data-gor="bjudfortsatt">Lås den här enheten</button><button class="knapp" data-gor="bjudhem">Avbryt</button>'); return; }
  if (cred()) {
    sida('Kopplar in dig', '<p>Det tar några sekunder.</p>', '');
    kopplaPerson(l).then((fel) => { if (fel && location.hash === h) sida('Det gick inte', '<p>' + esc(fel) + '</p>', '<button class="knapp pri" data-gor="igen">Försök igen</button><button class="knapp" data-gor="bjudhem">Till startsidan</button>'); }); return;
  }
  /* På iPhone har appen på hemskärmen ett eget minne. Läggs den dit från den här adressen
     följer koden med, men bara utan manifestet, som annars bestämmer startadressen. */
  const iOS = TELEFON_IOS;
  if (iOS && !iFonster() && !(GAST && GAST.k === l.k)) {
    const m = document.querySelector('link[rel=manifest]'); if (m) m.remove();
    sida('Välkommen till Film &amp; Serier', '<p>Lägg först appen på hemskärmen, så öppnas den som en vanlig app.</p><ol><li>Tryck på Dela, fyrkanten med en pil uppåt.</li><li>Välj Lägg till på hemskärmen.</li><li>Öppna Film &amp; Serier därifrån.</li></ol><p style="margin-top:12px">Frågar appen efter en inbjudan klistrar du in länken du fick.</p>', '<button class="knapp" data-gor="bjudfortsatt">Fortsätt här i stället</button>'); return;
  }
  oppnaLank(l);
}
function oppnaLank(l) {
  if (cred()) { kopplaPerson(l).then((fel) => { if (fel) toast(fel); }); return; }
  sattGast(l); HEMMARKE = ''; location.replace('#'); if (forstaSynk) synka().then(efterSynk);
}
function startGast() {
  const k = (rubrik, text, knapp) => '<div class="kort"><h3>' + rubrik + '</h3><p>' + text + '</p>' + (knapp || '') + '</div>', igen = '<div class="knappar"><button class="knapp" data-gor="gastigen">Försök igen</button></div>';
  if (gast()) return GASTLAGE === 'okand' ? k('Länken fungerar inte', 'Be den som bjöd in dig om en ny länk.', igen)
    : GASTLAGE === 'nat' ? k('Får ingen kontakt', 'Kontrollera att telefonen har internet. Appen försöker igen av sig själv.', igen)
    : k('Kopplar in dig', GASTLAGE ? 'Länken är ny och börjar gälla om en liten stund.' : 'Det tar några sekunder.');
  return GAST && GAST.av && !cred() ? k('Inbjudan gäller inte längre', 'Be den som bjöd in dig om en ny länk. Klistra in den här, eller öppna den direkt.', lankForm()) : '';
}
const lankForm = () => '<form class="nyperson" data-lank="1"><label for="f-lank">Länken du fick</label><div><input class="t" id="f-lank" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"><button class="knapp pri">Öppna</button></div><p class="fel" role="alert" hidden></p></form>';
function klistradLank(form) {
  const l = lasLank(form.querySelector('input').value), fel = form.querySelector('.fel');
  if (!l) { fel.textContent = 'Det är ingen inbjudan. Kopiera hela länken och prova igen.'; fel.hidden = false; return; }
  oppnaLank(l); if (!hem.hidden && gast()) visaStart();
}

/* Personliga länkar, för både familjen hemma och inbjudna. Koderna ligger i Homey:
   'x7k2': [kod, ändrat, 1 = gäller, [sha256 av tidigare koder]]
   'agare': [person, ändrat, 1]
   Bara ägarens enheter får välja person och skicka länkar. En annan enhet blir den
   person vars länk öppnas där, och är sedan låst till den. */
const BJUDSPAR = 'film_inbjudan_v1';
let AGARE = lsGet('film_agare', ''), FRITT = false, INBJLAST = false;
const kanValja = () => DEMO || (!gast() && (!cred() || !!AGARE || FRITT));
const agarNamn = () => (INBJ.agare && seddData()['p.' + INBJ.agare[0]] ? namnPa(INBJ.agare[0]) : 'den som sköter appen');
function sattAgare(id) { AGARE = id; lsSet('film_agare', id); }
/* Körs när länkarna har lästs från Homey. true om enheten just blev ägarens. */
function kollaAgare() {
  if (!INBJ.agare && jagId() && !INBJ[jagId()] && Q.get('vagg') !== '1') INBJ.agare = [jagId(), Math.floor(Date.now() / 1000), 1];
  FRITT = !INBJ.agare && !personer().length;
  if (!INBJ.agare || INBJ.agare[0] !== JAGVAL || AGARE === JAGVAL) return false;
  sattAgare(JAGVAL); return true;
}
/* En länk öppnad på en enhet som är inloggad på Homey. '' om det gick, annars varför inte. */
async function kopplaPerson(l) {
  INBJLAST = false; await synka(); if (!INBJLAST) return 'Homey svarar inte. Försök igen om en stund.';
  const id = Object.keys(INBJ).find((x) => INBJ[x][0] === l.k);
  if (!id || !INBJ[id][2] || !seddData()['p.' + id]) return 'Länken gäller inte längre. Be ' + agarNamn() + ' om en ny.';
  sattAgare(INBJ.agare && INBJ.agare[0] === id ? id : ''); byterJag = andrarBetyg = false; SF.vem = ''; valjJag(id); HEMMARKE = '';
  const h = seddData()['j.' + id] ? '#' : '#tjanster'; if (location.hash === h) visa_(); else location.replace(h);
  toast('Välkommen, ' + namnPa(id)); return '';
}
let INBJ = {}, BJUDADRESS = '', INBJKLAR = false, bjudFraga = '';
const bjudLank = (id) => ADRESS + '#bjud/' + btoa(JSON.stringify({ a:BJUDADRESS, k:INBJ[id][0] })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function ritaBjud() {
  const e = $('bjudkort'); if (!e) return;
  /* Rita inte om medan någon skriver ett namn. */
  if (e.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
  if (DEMO || !cred() || !AGARE) { insSatt('bjudkort', '', ''); return; }
  if (!INBJLAST) {
    const vantar = synkPagar || SPARLAGE !== 'fel';
    insSatt('bjudkort', vantar ? 'Hämtar från Homey…' : 'Homey svarar inte just nu', '<p role="status">' + (vantar ? 'Hämtar från Homey…</p>' : 'Homey svarar inte just nu.</p><div class="knappar"><button class="knapp" data-gor="synkaom">Försök igen</button></div>'));
    return;
  }
  if (!BJUDADRESS) { insSatt('bjudkort', '', ''); return; }
  const l = [...personer(), ...(INBJ[TVID] ? [{ id:TVID, namn:'Tv' }] : [])], agare = INBJ.agare && INBJ.agare[0];
  insSatt('bjudkort', l.length ? ochLista(l.map((p) => p.namn)) : 'Bjud in någon', '<p>Bara du kan byta person. Alla andra öppnar sin egen länk, och då låses deras telefon till dem. Länken fungerar även för någon som inte bor här, och ger inte tillgång till något annat i hemmet.</p>'
    + (l.length ? '<ul class="betygen">' + l.map((p) => { const x = INBJ[p.id], pa = x && x[2], fraga = bjudFraga === p.id, du = p.id === agare;
      const tv = p.id === TVID, knapp = tv ? '' : pa ? '<button class="knapp pri" data-bjudskicka="' + esc(p.id) + '">Skicka länk</button>' : '<button class="knapp" data-bjudny="' + esc(p.id) + '">Skapa länk</button>';
      return betygPerson(p.id, (tv ? (fraga ? 'Koppla från tv:n?' : pa ? 'Kopplad' : 'Frånkopplad. Skanna koden på tv:n för att koppla den igen.') : fraga ? 'Stänga av länken? Betygen ligger kvar.' : du ? 'Du. Länken är till dina andra enheter' : pa ? 'Har en egen länk' : x ? 'Länken är avstängd' : 'Har ingen länk än') + '</small>'
          + (pa && !fraga ? '<button class="lank" data-bjudfraga="' + esc(p.id) + '" aria-label="Stäng av länken till ' + esc(p.namn) + '">' + (tv ? 'Koppla från' : 'Stäng av') + '</button>' : '') + '<small>', fraga ? '' : knapp)
        + (fraga ? '<li class="valj"><div class="knappar"><button class="knapp pri" data-bjudav="' + esc(p.id) + '">' + (tv ? 'Ja, koppla från' : 'Ja, stäng av') + '</button><button class="knapp" data-gor="bjudavbryt">Avbryt</button></div></li>' : ''); }).join('') + '</ul>' : '')
    + '<form class="nyperson" data-bjud="1"><label for="f-bjud">' + 'Lägg till en person' + '</label><div><input class="t" id="f-bjud" maxlength="20" autocomplete="off" enterkeyhint="done"><button class="knapp">Skapa länk</button></div><p class="fel" role="alert" hidden></p></form>');
}
async function sha256(t) { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((x) => x.toString(16).padStart(2, '0')).join(''); }
/* Sparar i Homey. Går det inte gäller inget, och då ska det inte heller se ut så. */
async function sparaInbj(id, rad) {
  const fore = INBJ[id]; INBJ[id] = rad; INBJKLAR = false; await synka();
  if (INBJKLAR) return true;
  if (fore) INBJ[id] = fore; else delete INBJ[id]; return false;
}
async function nyLank(id) {
  const f = INBJ[id], kod = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return sparaInbj(id, [kod, Math.max(Math.floor(Date.now() / 1000), f ? f[1] + 1 : 0), 1, f ? [...(f[3] || []), await sha256(f[0])].slice(-20) : []]);
}
async function bjudIn(form) {
  const inp = form.querySelector('input'), kn = form.querySelector('button'), fel = form.querySelector('.fel'), namn = inp.value.trim().replace(/\s+/g, ' '), visa = (t) => { fel.textContent = t; fel.hidden = false; };
  if (!namn) { visa('Skriv ett namn först.'); return; }
  const finns = personer().find((p) => p.namn.toLowerCase() === namn.toLowerCase());
  if (finns && INBJ[finns.id] && INBJ[finns.id][2]) { visa(finns.namn + ' har redan en länk.'); return; }
  let id = finns && finns.id; fel.hidden = true; kn.disabled = true;
  if (!id) { id = Math.random().toString(36).slice(2, 8).padEnd(6, '0'); andraSedda((l, nu) => { l['p.' + id] = [namn, nu]; }); }
  const ok = await nyLank(id); kn.disabled = false;
  if (!ok) { if (!finns) andraSedda((l, nu) => { l['p.' + id] = ['', nu + 1]; }); visa('Homey svarar inte. Försök igen om en stund.'); return; }
  inp.blur(); ritaBjud(); ritaVemkort(); toast('Länken till ' + namn + ' är klar att skicka');
}
async function bjudAndra(b, f, klart) {
  b.disabled = true; const ok = await f(); bjudFraga = ''; ritaBjud(); toast(ok ? klart : 'Homey svarar inte. Försök igen om en stund.');
}
function kopiera(text, klart) { try { navigator.clipboard.writeText(text).then(() => toast(klart), () => toast('Det gick inte att kopiera')); } catch (e) { toast('Det gick inte att kopiera'); } }
function skickaLank(id) {
  const url = bjudLank(id), text = 'Här är din länk till ' + APPNAMN + '. Den är personlig, så skicka den inte vidare.';
  /* Länken står i texten. Skickas den för sig letar Chrome upp en ikon till delningsrutan,
     och för en länk som aldrig öppnats blir det en annan sidas på samma adress. */
  if (navigator.share) navigator.share({ title:APPNAMN, text:text + '\n' + url }).catch((e) => { if (e.name !== 'AbortError') kopiera(url, 'Länken är kopierad'); });
  else kopiera(url, 'Länken är kopierad');
}

/* ===================== Koppla tv:n =====================
   QR-koden på tv:n är #tv/<adress på hemnätet>:<port>-<kod>. Tv-appen har en liten server, och
   telefonen lämnar tv:ns egen inbjudan dit, direkt på hemnätet. Sedan hämtar tv:n betyg och
   nycklar från minidatorn som vilken inbjuden som helst. Bara ägarens telefon kan göra det. */
const TVLANK = /^#tv\/((?:10|127|192\.168|172\.(?:1[6-9]|2\d|3[01]))(?:\.\d{1,3}){2,3}):(\d{4,5})-([A-Z0-9]{6})$/;
function visaTvPar(h) {
  const m = TVLANK.exec(h), sida = (rubrik, text, knappar) => {
    topp('Koppla tv:n', true); hem.hidden = true; ovrig.hidden = false; SENAST = h; kalla();
    ovrig.innerHTML = '<div class="kort"><h3>' + rubrik + '</h3><p role="status">' + text + '</p>' + (knappar ? '<div class="knappar">' + knappar + '</div>' : '') + '</div>';
  };
  if (!m) { sida('Koden är inte komplett', 'Skanna koden på tv:n en gång till.'); return; }
  if (!cred() || DEMO) { sida('Öppna koden i Chrome', 'Den här webbläsaren är inte inloggad på hemmet. Skanna koden med kameran och öppna den i Chrome, på telefonen där du använder ' + esc(APPNAMN) + '.'); return; }
  const visa = () => { if (location.hash !== h) return;
    if (!INBJLAST) sida('Homey svarar inte', 'Kontrollera att telefonen har internet och försök igen.', '<button class="knapp pri" data-gor="igen">Försök igen</button>');
    else if (!AGARE) sida('Det går bara från ' + esc(agarNamn().replace(/[^sxz]$/i, '$&s')) + ' telefon', 'Be ' + esc(agarNamn()) + ' skanna koden på tv:n.');
    else if (!BJUDADRESS) sida('Minidatorn saknas', 'Tv:n hämtar allt genom minidatorn, och den har inte lämnat sin adress än.');
    else sida('Ska tv:n visa ' + esc(APPNAMN) + '?', 'Tv:n får se allas betyg men kan inte sätta egna. Telefonen måste vara på samma wifi som tv:n. Frågar Chrome om att hitta enheter på nätverket, svara Tillåt.', '<button class="knapp pri" data-gor="tvkoppla">Koppla tv:n</button>'); };
  if (INBJLAST) { visa(); return; }
  sida('Kontrollerar', 'Det tar några sekunder.'); synka().then(visa);
}
async function kopplaTv(b) {
  const m = TVLANK.exec(location.hash), p = b.closest('.kort').querySelector('p'); if (!m) return;
  b.disabled = true; p.textContent = 'Kopplar tv:n…';
  const fel = (t) => { b.disabled = false; b.textContent = 'Försök igen'; p.textContent = t; };
  andraSedda((l, nu) => { if (!l['p.' + TVID] || !l['p.' + TVID][0]) l['p.' + TVID] = ['Tv', l['p.' + TVID] ? Math.max(nu, l['p.' + TVID][1] + 1) : nu]; if (!l['j.' + TVID]) l['j.' + TVID] = [radMina(), nu]; });
  const x = INBJ[TVID]; if (!(x && x[2]) && !await nyLank(TVID)) { fel('Homey svarar inte. Försök igen om en stund.'); return; }
  const skicka = (extra) => { const ctl = new AbortController(); setTimeout(() => ctl.abort(), 60000);   // Chrome kan stå och vänta på Tillåt
    return fetch('http://' + m[1] + ':' + m[2] + '/koppla?k=' + m[3], { method:'POST', cache:'no-store', signal:ctl.signal, body:JSON.stringify({ a:BJUDADRESS, k:INBJ[TVID][0] }), ...extra }); };
  let s; const start = Date.now();
  /* Med vpn räknar Chrome ibland tv:n till ett annat nät än det utpekade. Då skickas det utan. */
  try { try { s = await skicka({ targetAddressSpace:m[1].startsWith('127.') ? 'loopback' : 'local' }); } catch (e) { if (Date.now() - start > 1500) throw e; s = await skicka({}); } }
  catch (e) { fel('Telefonen når inte tv:n. Kontrollera att de är på samma wifi, att koden syns på tv:n och att Chrome får hitta enheter på nätverket.'); return; }
  if (!s.ok) { fel(s.status === 403 ? 'Koden är gammal. Skanna den som syns på tv:n nu.' : 'Tv:n svarade ' + s.status + '. Försök igen.'); return; }
  b.remove(); p.previousElementSibling.textContent = 'Klart'; p.textContent = 'Tv:n är kopplad och visar snart startsidan. Första gången kan det ta en halv minut.';
}

let synkTid = 0, synkPagar = null, SYNKAD = 0;
/* Var betygen finns just nu, utskrivet där de visas: '' = inte klart, 'homey',
   'ingen' = enheten saknar inloggning till Homey, 'fel' = Homey tog inte emot dem. */
let SPARLAGE = '';
const sparText = () => (DEMO ? '' : gast() ? { homey:'Sparat.', fel:'Sparat bara på den här enheten så länge. Appen försöker igen nästa gång den öppnas.' }[SPARLAGE] || '' : { homey:'Sparat i Homey.', ingen:'Sparat bara på den här enheten. Logga in på Homey i Dashboard för att spara där också.', fel:'Sparat bara på den här enheten, Homey svarar inte. Appen försöker igen nästa gång den öppnas.' }[SPARLAGE] || 'Sparar…');
const sparRad = () => '<span class="sparlage" data-lage="' + SPARLAGE + '">' + sparText() + '</span>';
function ritaSparlage() { for (const e of document.querySelectorAll('.sparlage')) { e.textContent = sparText(); e.dataset.lage = SPARLAGE; } }
function synkaSnart() { clearTimeout(synkTid); synkTid = setTimeout(synka, 1200); }
/* Läser alltid innan den skriver. true när något nytt kom från Homey. */
function synka() {
  if (synkPagar) return synkPagar.then(synka);
  synkPagar = synkaNu().catch(() => false);
  return synkPagar.finally(() => { synkPagar = null; SYNKAD = Date.now(); ritaSparlage(); ritaBjud(); });
}
async function synkaNu() {
  const g = gast(); if (g) return synkaGast(g);
  const c = cred(); if (!c || DEMO) { SPARLAGE = 'ingen'; return false; }
  const vag = await homeyLista(c); if (!vag) { SPARLAGE = 'fel'; return false; }
  const [bas, alla] = vag;
  const las = (namn) => { const v = Object.values(alla || {}).find((x) => x && x.name === namn); let d = {}; try { d = v ? JSON.parse(v.value) || {} : {}; } catch (e) {} return [v, d]; };
  const spara = (v, namn, d) => { const value = JSON.stringify(d);
    return v ? homeyAnrop(bas, c, v.id, { method:'PUT', body:JSON.stringify({ value }) }) : homeyAnrop(bas, c, '', { method:'POST', body:JSON.stringify({ name:namn, type:'string', value }) }); };
  const [v, dar] = las(SPAR), [sv, sdar] = las(SEDDSPAR), gammal = franGammal(las(SEDDGAMMAL)[1]);
  let nytt = false, skriv = false;
  /* Betygen har en egen variabel. Går den inte att spara ska nycklar och listor ändå synkas. */
  const [ihop, nyaBetyg] = slaIhop(SEDDA, slaIhop(sdar, gammal)[0]);
  if (nyaBetyg) { SEDDA = ihop; lsSet(SEDDSPAR, SEDDA); nytt = true; }
  const skickat = SEDDA; let gick = true;
  if (slaIhop(sdar, skickat)[1]) try { await spara(sv, SEDDSPAR, skickat); } catch (e) { gick = false; }
  const adr = Object.values(alla || {}).find((x) => x && x.name === 'film_adress_v1'), [bv, bdar] = las(BJUDSPAR);
  BJUDADRESS = adr && /^https:\/\/[a-z0-9.-]+\.ts\.net(:\d+)?(\/[\w/-]*)?$/.test(adr.value) ? adr.value : '';
  const pn = Object.values(alla || {}).find((x) => x && x.name === 'film_push_v1'); sattPushnyckel(pn && pn.value);
  if (sattNytt((Object.values(alla || {}).find((x) => x && x.name === 'film_nytt_v1') || {}).value)) nytt = true;
  const nyInbj = Object.keys(INBJ).some((id) => !bdar[id] || INBJ[id][1] > bdar[id][1]);
  for (const id of Object.keys(bdar)) if (Array.isArray(bdar[id]) && (!INBJ[id] || bdar[id][1] > INBJ[id][1])) INBJ[id] = bdar[id];
  INBJLAST = true; const hadeAgare = !!INBJ.agare; if (kollaAgare()) nytt = true;
  if (nyInbj || (!hadeAgare && INBJ.agare)) try { await spara(bv, BJUDSPAR, INBJ); INBJKLAR = true; } catch (e) {}
  /* Kom ett nytt betyg medan det sparades är en ny synk redan på väg. */
  SPARLAGE = !gick ? 'fel' : slaIhop(skickat, SEDDA)[1] ? '' : 'homey';
  for (const f of Object.keys(FALT)) {
    const h = S[f], d = dar[f];
    if (d && d.t && (!h || d.t > h.t)) { S[f] = d; nytt = true; }
    else if (h && (!d || h.t > d.t)) skriv = true;
  }
  if (nytt) lsSet(SPAR, S);
  if (skriv) await spara(v, SPAR, S);
  return nytt;
}

/* ===================== TMDB ===================== */
class Fel extends Error { constructor(kod, text) { super(text); this.kod = kod; } }
const API = 'https://api.themoviedb.org/3/';
const bild = (p, b) => (p ? 'https://image.tmdb.org/t/p/' + b + p : '');
const MINNE = new Map();
/* Sex frågor åt gången: märkena på affischerna ger annars ett femtiotal på en gång. */
const KO = []; let igang = 0;
function iKo(f) { return new Promise((ja, nej) => { KO.push([f, ja, nej]); nasta(); }); }
function nasta() {
  while (igang < 6 && KO.length) {
    const [f, ja, nej] = KO.shift(); igang++;
    f().then(ja, nej).finally(() => { igang--; nasta(); });
  }
}
function tmdb(vag, par = {}, nyckel) {
  if (DEMO) return demoSvar(vag, par);
  const n = nyckel || val('nyckel');
  if (!n) return Promise.reject(new Fel('nyckel', 'Nyckel saknas'));
  const p = new URLSearchParams(par), h = { accept:'application/json' };
  /* TMDB har två slags nycklar: den korta går i adressen, den långa i huvudet. */
  if (/^[0-9a-f]{32}$/i.test(n)) p.set('api_key', n); else h.Authorization = 'Bearer ' + n;
  const url = API + vag + '?' + p;
  if (nyckel) return hamta(url, h);
  const m = MINNE.get(url); if (m && Date.now() - m.t < 36e5) return m.p;
  const lofte = iKo(() => hamta(url, h));
  MINNE.set(url, { t:Date.now(), p:lofte });
  lofte.catch(() => MINNE.delete(url));
  return lofte;
}
async function hamta(url, headers, forsok = 0) {
  const ctl = new AbortController(), tid = setTimeout(() => ctl.abort(), 12000);
  let r;
  try { r = await fetch(url, { headers, signal:ctl.signal }); }
  catch (e) { throw new Fel('nat', 'Filmdatabasen svarar inte. Kontrollera internet och försök igen.'); }
  finally { clearTimeout(tid); }
  if (r.status === 401) throw new Fel('nyckel', 'TMDB godkände inte nyckeln.');
  if (r.status === 429 && forsok < 3) { await new Promise((k) => setTimeout(k, 1200 * (forsok + 1))); return hamta(url, headers, forsok + 1); }
  if (!r.ok) throw new Fel(r.status, 'Filmdatabasen svarade med fel ' + r.status + '.');
  return r.json();
}

/* Vilka tjänster TMDB känner till i Sverige. Hämtas en gång i veckan. */
let UTBUD = null;
async function utbud() {
  if (UTBUD) return UTBUD;
  const s = DEMO ? null : lsGet('film_utbud_v2', null);
  if (s && Date.now() - s.t < 7 * DYGN) return (UTBUD = s.v);
  const [a, b] = await Promise.all(['movie', 'tv'].map((t) => tmdb('watch/providers/' + t, { watch_region:'SE', language:'sv-SE' })));
  const ut = {};
  for (const p of [...(a.results || []), ...(b.results || [])]) {
    if (DOLDA.test(p.provider_name)) continue;
    const k = tjanstNyckel(p);
    const o = ut[k] || (ut[k] = { ids:[], namn:TJ[k] ? TJ[k].namn : p.provider_name, logo:p.logo_path || '', ord:p.display_priority == null ? 999 : p.display_priority });
    if (!o.ids.includes(p.provider_id)) o.ids.push(p.provider_id);
  }
  if (!DEMO && Object.keys(ut).length) lsSet('film_utbud_v2', { t:Date.now(), v:ut });
  return (UTBUD = ut);
}
const tjNamn = (k) => (TJ[k] ? TJ[k].namn : (UTBUD && UTBUD[k] ? UTBUD[k].namn : 'Tjänst'));

/* ===================== Domen: ingår, gratis, hyra, köpa ===================== */
/* Slår ihop TMDB:s listor till en rad per tjänst. Netflix med och utan reklam är
   två leverantörer hos TMDB men samma abonnemang här. */
/* Samma tjänst kan säljas även som tillägg i Prime Video ("Crunchyroll Amazon Channel").
   Finns tjänsten själv med visas bara den. */
const KANAL = /\s+amazon channel$/i;
const platt = (n) => String(n).replace(KANAL, '').toLowerCase().replace(/[^a-zåäö0-9+]/g, '');
const utanKanaler = (l, alla) => l.filter((x) => !x.kanal || !alla.some((y) => !y.kanal && platt(y.namn) === platt(x.namn)));
/* m = tjänsterna som räknas som ens egna. I Slumpa och Svajpa är det allas som tittar. */
function erbjudanden(wp, m = mina()) {
  const se = (wp && wp.results && wp.results.SE) || {};
  const rader = (...ns) => {
    const ut = [];
    for (const n of ns) for (const p of se[n] || []) {
      const k = tjanstNyckel(p);
      if (!ut.some((x) => x.k === k)) ut.push({ k, namn:TJ[k] ? TJ[k].namn : p.provider_name.replace(KANAL, ''), logo:p.logo_path, kanal:!TJ[k] && KANAL.test(p.provider_name) });
    }
    return ut;
  };
  const abo = rader('flatrate'), gratis = rader('free', 'ads');
  /* SVT Play ligger ibland under abonnemang, men kostar ingenting. */
  for (const a of abo.filter((x) => TJ[x.k] && TJ[x.k].gratis)) if (!gratis.some((g) => g.k === a.k)) gratis.push(a);
  gratis.sort((a, b) => !!(TJ[a.k] && TJ[a.k].villkor) - !!(TJ[b.k] && TJ[b.k].villkor));
  const betalt = abo.filter((a) => !gratis.some((g) => g.k === a.k)), har = betalt.filter((a) => m.includes(a.k));
  const ovriga = betalt.filter((a) => !m.includes(a.k) && !har.some((h) => platt(h.namn) === platt(a.namn)));
  return { lank:/^https:\/\//.test(se.link || '') ? se.link : '', mina:utanKanaler(har, har), andra:utanKanaler(ovriga, ovriga), gratis, hyr:rader('rent'), kop:rader('buy') };
}
/* Finns titeln bara på tjänster man har dolt? Kanalen hos Amazon räknas som samma tjänst. */
function baraDold(e) {
  const d = dolda(), alla = [...e.andra, ...e.gratis, ...e.hyr, ...e.kop]; if (!d.size || e.mina.length || !alla.length) return false;
  const namn = new Set([...d].map((k) => platt(tjNamn(k)))); if (DOLDSTD.some((k) => d.has(k))) namn.add('crunchyroll');
  return alla.every((x) => d.has(x.k) || namn.has(platt(x.namn)));
}
function dom(e) {
  if (e.mina.length) return { typ:'ingar', t:e.mina[0], kort:'Ingår' };
  if (e.gratis.length) return { typ:'gratis', t:e.gratis[0], kort:'Gratis' };
  if (e.hyr.length) return { typ:'hyr', kort:'Hyr' };
  if (e.andra.length) return { typ:'andra', t:e.andra[0], kort:'Ingår ej' };
  if (e.kop.length) return { typ:'kop', kort:'Köp' };
  return { typ:'inget', kort:'Finns ej' };
}
function logga(t) {
  const c = TJ[t.k], n = t.namn || tjNamn(t.k);
  const ini = esc(n.replace(/[^\p{L}\d+ ]/gu, '').split(' ').map((o) => o[0]).join('').slice(0, 2).toUpperCase());
  return '<span class="logo" style="--f:' + (c ? c.f : '#7a5a5c') + '" aria-hidden="true">'
    + (t.logo ? '<img src="' + esc(bild(t.logo, 'w92')) + '" alt="" loading="lazy" data-reserv="' + ini + '">' : ini) + '</span>';
}

/* ===================== Priser och direktlänkar (valfritt) ===================== */
async function priser(typ, id) {
  if (DEMO) return demoPriser(typ, id);
  const n = val('prisnyckel'); if (!n) return null;
  const lager = lsGet('film_priser_v2', {}) || {}, k = typ + id;
  if (lager[k] && Date.now() - lager[k].t < 3 * DYGN) return lager[k].v;
  /* Nycklar från deras egen sida börjar på motn-key-, övriga är från RapidAPI. */
  const egen = n.startsWith('motn-key-');
  const url = (egen ? 'https://api.movieofthenight.com/v4' : 'https://streaming-availability.p.rapidapi.com')
    + '/shows/' + (typ === 'movie' ? 'movie' : 'tv') + '%2F' + id + '?country=se';
  const ctl = new AbortController(), tid = setTimeout(() => ctl.abort(), 9000);
  try {
    const r = await fetch(url, { headers:{ [egen ? 'X-API-Key' : 'X-RapidAPI-Key']:n }, signal:ctl.signal });
    if (r.status !== 404 && !r.ok) throw new Fel(r.status, 'pris');
    const j = r.status === 404 ? {} : await r.json();
    const v = prisLista((j.streamingOptions && j.streamingOptions.se) || []);
    for (const g of Object.keys(lager)) if (Date.now() - lager[g].t > 3 * DYGN) delete lager[g];
    lager[k] = { t:Date.now(), v }; lsSet('film_priser_v2', lager); try { localStorage.removeItem('film_priser_v1'); } catch (e) {}
    return v;
  } finally { clearTimeout(tid); }
}
/* { "rent:applebutik": {pris, lank} } – lägsta priset när flera kvaliteter finns.
   Källan har fel ibland. Ett pris som inte kan stämma visas inte, men länken är kvar:
   - ören eller bara några kronor: priset i en annan valuta (Heart of the Beast på Prime, 4,99 och 9,99 "kr")
   - hyra som kostar lika mycket som att köpa eller mer: hyrpriset är gammalt (samma film på Apple TV, 149 mot 119 kr) */
function prisLista(opt) {
  const ut = {};
  const par = { netflix:'netflix', disney:'disney', hbo:'hbo', skyshowtime:'skyshowtime', prime:'prime', apple:'appletv', viaplay:'viaplay', rakutentv:'rakuten' };
  for (const o of opt) {
    const s = o.service && o.service.id, typ = { subscription:'flat', free:'flat', rent:'rent', buy:'buy' }[o.type];
    if (!s || !typ || !par[s]) continue;
    let k = par[s];
    if (typ !== 'flat') k = { prime:'primebutik', apple:'applebutik' }[s] || k;
    const tal = o.price && Number(o.price.amount), val = (o.price && o.price.currency) || '', n = typ + ':' + k;
    const ny = { pris:tal > 0 && (val !== 'SEK' || (tal >= 9 && Number.isInteger(tal))) ? tal : null, val, lank:/^https:\/\//.test(o.link || '') ? o.link : '' };
    if (!ut[n] || (ny.pris && (!ut[n].pris || ny.pris < ut[n].pris))) ut[n] = ny;
  }
  for (const n of Object.keys(ut)) if (n.startsWith('rent:')) { const kop = ut['buy:' + n.slice(5)]; if (ut[n].pris && kop && kop.pris && ut[n].pris >= kop.pris) ut[n].pris = null; }
  return ut;
}
const kr = (p) => (p && p.pris ? p.pris.toLocaleString('sv-SE', { minimumFractionDigits:0, maximumFractionDigits:2 }) + ' ' + (p.val === 'SEK' ? 'kr' : p.val) : '');

/* ===================== Tjänsternas egna appar =====================
   TV4, SVT och Viaplay finns inte hos Movie of the Night. Deras titlar ligger i
   lankar/*.json (se lankar/hamta.js) och hittas på namnet, som det står i adressen. */
const LANKLISTOR = {}, LISTADE = ['tv4', 'svt', 'viaplay', 'prime', 'primebutik'], LISTFIL = { primebutik:'prime' };
function lanklista(k) {
  if (DEMO) return Promise.resolve();
  if (LISTFIL[k]) return lanklista(LISTFIL[k]).then(() => { if (LANKLISTOR[LISTFIL[k]]) LANKLISTOR[k] = LANKLISTOR[LISTFIL[k]]; });
  return LANKLISTOR[k] || (LANKLISTOR[k] = fetch(ADRESS + 'lankar/' + k + '.json').then((r) => { if (!r.ok) throw new Error('lankar'); return r.json(); }).then((l) => {
    for (const n of Object.keys(l)) l[n] = Array.isArray(l[n]) ? new Set(l[n]) : new Map(Object.entries(l[n]));
    LANKLISTOR[k].l = l;
  }).catch(() => { delete LANKLISTOR[k]; }));
}
/* Så här kan ett namn stå i en adress: med och utan "och", punkter, och "the" sist som hos Viaplay. */
function adressnamn(namn) {
  const ut = new Set();
  for (const n of namn) for (const och of [' ', ' and ', ' och ']) {
    const a = String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/&/g, och).replace(/['’´`]/g, '').replace(/[^a-z0-9.]+/g, '-').replace(/^-+|-+$/g, '');
    for (const b of [a, a.replace(/[-.]+/g, '-').replace(/^-|-$/g, ''), a.replace(/\./g, '')]) if (b) { ut.add(b); if (b.startsWith('the-')) ut.add(b.slice(4) + '-the'); }
  }
  return [...ut];
}
/* Titelns egen sida hos tjänsten, eller '' när den inte går att hitta säkert. */
function egenSida(k, om, butik) {
  const l = LANKLISTOR[k] && LANKLISTOR[k].l; if (!l || !om || PRIME.test(k)) return '';
  const namn = adressnamn(om.namn), i = (x) => namn.find((n) => x.has(n));
  if (k === 'tv4') { const n = i(l.id); return n ? 'https://www.tv4play.se/program/' + l.id.get(n) + '/' + n : ''; }
  if (k === 'svt') {
    const film = om.typ === 'movie' && i(l.id), n = film || i(l.serie);
    return !n ? '' : 'https://www.svtplay.se/' + (film ? 'video/' + l.id.get(n) + '/' : '') + n;
  }
  if (om.typ !== 'movie') { const n = i(l.serie); return n ? 'https://viaplay.se/serier/' + n : ''; }
  for (const del of butik ? ['butik', 'film'] : ['film', 'butik']) for (const ar of [om.ar, om.ar + 1, om.ar - 1]) {
    const n = namn.find((x) => l[del].has(x + '-' + ar)); if (n) return 'https://viaplay.se/' + (del === 'film' ? 'film/' : 'store/') + n + '-' + ar;
  }
  return '';
}
/* Prime Videos app öppnar bara app.primevideo.com, med Primes egen kod för titeln (gti), så som Primes
   egen sida gör i "Öppna i appen". Koden står i Movie of the Nights länk eller i lankar/prime.json (från
   Wikidata). Annars används numret ur länken, som Primes webb godtar på samma plats. */
const PRIME = /^prime/;
function primeAdress(u, om) {
  const gti = (/[?&]gti=(amzn1\.dv\.gti\.[0-9a-f-]{36})/.exec(u) || [])[1], l = LANKLISTOR.prime && LANKLISTOR.prime.l;
  const h = !gti && l && om && l[om.typ === 'movie' ? 'film' : 'serie'].get(String(om.id));
  const nr = (/\/(?:detail|dp)\/(?:[^/?#]+\/)?([A-Z0-9]{10,26})(?=[/?#]|$)/.exec(u) || [])[1];
  const kod = gti || (h ? 'amzn1.dv.gti.' + h.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5') : '');
  return kod || nr ? 'https://app.primevideo.com/detail?' + (!kod && nr.length === 10 ? 'asin=' : 'gti=') + (kod || nr) : '';
}
/* Adressen så som tjänstens app känner igen den. SkyShowtimes app tar bara emot /watch/. */
const appadress = (u) => u.replace(/^(https:\/\/www\.skyshowtime\.com)\/[a-z]{2}\/stream\//, '$1/watch/asset/');
const TELEFON_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const ANDROID = /Android/.test(navigator.userAgent);
/* En länk till en tjänst. På Android pekar den på appen, och webbläsaren tar själv
   webbsidan när appen saknas eller inte tar emot adressen. Den får inte ha target=_blank,
   då blir en tom flik kvar. På iPhone öppnar vanliga länkar appen. */
function utlank(u, app, iApp) {
  const a = app ? iApp || appadress(u) : u;
  if (!ANDROID || TVLAGE || !app) return 'target="_blank" rel="noopener" href="' + esc(TVLAGE || TELEFON_IOS ? a : u) + '"';
  return 'href="' + esc('intent://' + a.replace(/^https:\/\//, '').replace(/#.*/, '') + '#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;package=' + app + ';S.browser_fallback_url=' + encodeURIComponent(u) + ';end') + '"';
}

/* ===================== IMDb-betyg (valfritt) ===================== */
const harImdb = () => DEMO || !!val('imdbnyckel');
const IMDB = lsGet('film_imdb_v1', {}) || {};   // { m603:[8.7, dag] }, 0 = saknar betyg
let imdbTid = 0;
const dagNr = () => Math.floor(Date.now() / DYGN);
function imdbSparat(typ, t) {
  if (DEMO) return t.vote_average || null;
  const x = IMDB[typ[0] + t.id]; return x && dagNr() - x[1] < 30 ? x[0] : null;
}
async function omdb(id, nyckel) {
  const ctl = new AbortController(), tid = setTimeout(() => ctl.abort(), 10000);
  let r, j;
  /* no-store: OMDb låter annars webbläsaren spara ett nej i en timme, även efter att nyckeln aktiverats. */
  try {
    r = await fetch('https://www.omdbapi.com/?apikey=' + encodeURIComponent(nyckel) + '&i=' + id, { signal:ctl.signal, cache:'no-store' });
    j = await r.json();
  } catch (e) { throw new Fel('imdbnat', 'IMDb-betygen går inte att hämta just nu.'); }
  finally { clearTimeout(tid); }
  /* Både fel nyckel och slut på dagens frågor ger 401. */
  if (r.status === 401) throw /limit/i.test(j.Error || '') ? new Fel('imdbslut', 'Dagens frågor om IMDb-betyg är slut. Prova igen i morgon, eller ta bort betyget ur filtret.')
    : new Fel('imdbnyckel', 'IMDb-nyckeln godkändes inte. Kontrollera att den är aktiverad från mejlet.');
  return j;
}
/* Betyget, eller 0 när IMDb inte har något. */
const IMDBFRAGOR = new Map();
function imdb(typ, t) {
  const har = imdbSparat(typ, t); if (har !== null) return Promise.resolve(har);
  const k = typ[0] + t.id;
  if (!IMDBFRAGOR.has(k)) IMDBFRAGOR.set(k, (async () => {
    const x = await tmdb(typ + '/' + t.id + '/external_ids');
    const j = /^tt\d+$/.test(x.imdb_id || '') ? await omdb(x.imdb_id, val('imdbnyckel')) : {};
    const b = Number(j.imdbRating) || 0;
    IMDB[k] = [b, dagNr()];
    clearTimeout(imdbTid); imdbTid = setTimeout(() => {
      for (const n of Object.keys(IMDB)) if (dagNr() - IMDB[n][1] >= 30) delete IMDB[n];
      lsSet('film_imdb_v1', IMDB);
    }, 500);
    return b;
  })().finally(() => IMDBFRAGOR.delete(k)));
  return IMDBFRAGOR.get(k);
}
/* Betyget att sortera på: IMDb när det går att få, annars TMDB. Är dagens frågor
   slut eller OMDb nere sorteras det på TMDB:s resten av besöket. */
let imdbNere = false;
const sortImdb = () => harImdb() && !imdbNere;
async function betygFor(typ, t) {
  if (sortImdb()) {
    try { return await imdb(typ, t); }
    catch (e) { if (!/^imdb/.test(e.kod)) return 0; if (!imdbNere) { imdbNere = true; toast('IMDb-betygen går inte att hämta. Sorterar på TMDB:s betyg.'); } }
  }
  return t.vote_count > 10 ? t.vote_average : 0;
}
const betygText = (n) => Number(n).toLocaleString('sv-SE', { minimumFractionDigits:1, maximumFractionDigits:1 });

/* ===================== Rader och affischer ===================== */
let TYP = lsGet('film_typ', 'movie') === 'tv' ? 'tv' : 'movie';
const APPNAMN = 'Film & Serier';
/* 'allt', 'mina' (det som ingår), 'hyr' (bara går att hyra eller köpa) eller en tjänstenyckel. Valet i raden är kvar
   nästa gång på enheten. Finns tjänsten inte längre bland ens egna visas Allt, se ritaHem. */
let KALLA = DEMO ? 'allt' : String(lsGet('film_kalla', 'allt') || 'allt');
function sattKalla(k) { KALLA = k; if (!DEMO) lsSet('film_kalla', k); }
const idag = () => new Date().toLocaleDateString('sv-SE');
const forDagar = (n) => new Date(Date.now() - n * DYGN).toLocaleDateString('sv-SE');
const RADER = {
  movie:[
    ['popular', 'Populärt just nu', () => ({ sort_by:'popularity.desc' })],
    ['nya', 'Nya filmer', () => ({ sort_by:'primary_release_date.desc', 'primary_release_date.lte':idag(), 'primary_release_date.gte':forDagar(500), 'vote_count.gte':25 })],
    ['betyg', 'Högst betyg', () => ({ sort_by:'vote_average.desc', 'vote_count.gte':1500 })],
    ['svenskt', 'Svenska filmer', () => ({ sort_by:'popularity.desc', with_original_language:'sv' })],
    ['familj', 'För hela familjen', () => ({ sort_by:'popularity.desc', with_genres:10751 })],
    ['komedi', 'Komedi', () => ({ sort_by:'popularity.desc', with_genres:35 })],
    ['thriller', 'Thriller', () => ({ sort_by:'popularity.desc', with_genres:53 })],
    ['action', 'Action', () => ({ sort_by:'popularity.desc', with_genres:28 })],
    ['dokumentar', 'Dokumentärer', () => ({ sort_by:'popularity.desc', with_genres:99 })],
  ],
  tv:[
    ['popular', 'Populärt just nu', () => ({ sort_by:'popularity.desc' })],
    ['nya', 'Nya serier', () => ({ sort_by:'first_air_date.desc', 'first_air_date.lte':idag(), 'first_air_date.gte':forDagar(500), 'vote_count.gte':10 })],
    ['betyg', 'Högst betyg', () => ({ sort_by:'vote_average.desc', 'vote_count.gte':500 })],
    ['svenskt', 'Svenska serier', () => ({ sort_by:'popularity.desc', with_original_language:'sv' })],
    ['krim', 'Krim', () => ({ sort_by:'popularity.desc', with_genres:80 })],
    ['drama', 'Drama', () => ({ sort_by:'popularity.desc', with_genres:18 })],
    ['komedi', 'Komedi', () => ({ sort_by:'popularity.desc', with_genres:35 })],
    ['barn', 'För barnen', () => ({ sort_by:'popularity.desc', with_genres:10762 })],
    ['dokumentar', 'Dokumentärer', () => ({ sort_by:'popularity.desc', with_genres:99 })],
  ],
};
/* ===================== Filter =====================
   Läggs ovanpå tjänstevalet och Filmer/Serier. Genrerna har olika id för film och
   serier; null = finns inte för den typen och visas då inte. Flera genrer smalnar
   av (komedi OCH animerat). Temat är ett nyckelord hos TMDB – jul är ingen genre. */
const GENRER = [
  ['komedi', 'Komedi', 35, 35], ['action', 'Action', 28, 10759], ['aventyr', 'Äventyr', 12, null], ['animerat', 'Animerat', 16, 16],
  ['drama', 'Drama', 18, 18], ['romantik', 'Romantik', 10749, null], ['thriller', 'Thriller', 53, null], ['krim', 'Krim', 80, 80],
  ['mystik', 'Mysterier', 9648, 9648], ['skrack', 'Skräck', 27, null], ['scifi', 'Science fiction', 878, 10765], ['fantasy', 'Fantasy', 14, null],
  ['dok', 'Dokumentär', 99, 99], ['historia', 'Historiskt', 36, null], ['krig', 'Krig', 10752, 10768], ['musik', 'Musik', 10402, null],
  ['vastern', 'Västern', 37, 37], ['reality', 'Reality', null, 10764],
];
const TEMAN = [
  ['jul', 'Jul', '207317'], ['halloween', 'Halloween', '3335'], ['superhjaltar', 'Superhjältar', '9715'], ['sann', 'Sann historia', '9672'],
  ['bok', 'Byggd på en bok', '818'], ['musikal', 'Musikal', '4344'], ['rymden', 'Rymden', '9882|3801'], ['dinosaurier', 'Dinosaurier', '12616'],
  ['spioner', 'Spioner', '470'], ['kupp', 'Kupper', '10051'], ['tidsresor', 'Tidsresor', '4379'], ['pirater', 'Pirater', '12988'],
  ['hundar', 'Hundar', '15162'], ['mat', 'Matlagning', '1918'], ['sport', 'Sport', '6075'], ['zombier', 'Zombier', '12377'],
];
/* Barnvalen kräver både genren familj och svensk åldersgräns: Love Actually är
   tillåten från 7 år men är ingen barnfilm. Serier har inga åldersgränser att
   filtrera på, där gäller genrerna barn och familj. */
const BARN = [['barn0', 'Alla åldrar', 'Btl'], ['barn7', 'Barn från 7 år', '7'], ['barn11', 'Barn från 11 år', '11']];
const LANGD = [['l90', 'Under 90 min', 89], ['l120', 'Under 2 timmar', 119]];
const AR = [['nytt', 'Senaste två åren', () => [new Date().getFullYear() - 1, 2100]], ['10', '2010-talet', () => [2010, 2019]], ['00', '2000-talet', () => [2000, 2009]],
  ['90', '90-talet', () => [1990, 1999]], ['80', '80-talet', () => [1980, 1989]], ['aldre', 'Äldre', () => [1900, 1979]]];
const SORT = [['', 'Populärast'], ['betyg', 'Högst betyg'], ['nyast', 'Nyast först'], ['aldst', 'Äldst först']];
const TOMT = () => ({ genrer:[], tema:'', barn:'', langd:'', ar:'', betyg:'', sprak:'', sort:'', utan:[] });
let F = TOMT();
/* "Vad ska vi se?" har ett eget filter, där också teman är flerval. Filterknapparna
   (data-f) gäller det filter vars sida är öppen. */
const SLTOMT = () => ({ ...TOMT(), tema:[] });
/* Sådant man väljer bort. Barn finns inte som egen genre för filmer, där gäller familj.
   Det bortvalda sparas på enheten, resten av filtret gäller tills appen stängs.
   Startsidan har sitt eget (v1.20.0). Det gäller också raderna och karusellen, som ligger kvar. */
const UTAN = [['barn', 'Barn och familj', [10751], [10762, 10751]], ['animerat', 'Animerat och tecknat', [16], [16]], ['skrack', 'Skräck', [27], null],
  ['dok', 'Dokumentärer', [99], [99]], ['reality', 'Reality', null, [10764]]];
const UTANSPAR = 'film_slutan', HEMUTANSPAR = 'film_hemutan';
const lasUtan = (n) => { const l = lsGet(n, []); return Array.isArray(l) ? l.filter((k) => UTAN.some((x) => x[0] === k)) : []; };
let SLF = SLTOMT(); SLF.utan = lasUtan(UTANSPAR); F.utan = lasUtan(HEMUTANSPAR);
const slSparaUtan = () => lsSet(UTANSPAR, SLF.utan), sparaUtan = () => lsSet(HEMUTANSPAR, F.utan);
const utanId = (typ) => UTAN.filter((x) => F.utan.includes(x[0])).flatMap((x) => gId(x, typ) || []);
/* Har man bett om genren själv, i Visa alla, går det före. */
function utanBort(typ, par) {
  const med = String(par.with_genres || '').split(/[,|]/).map(Number), bort = utanId(typ).filter((g) => !med.includes(g));
  return bort.length ? { ...par, without_genres:bort.join(',') } : par;
}
/* Raderna som inte handlar om något man valt bort. */
function raderNu() {
  const bort = utanId(TYP), l = RADER[TYP].filter((x) => !bort.includes(x[2]().with_genres)), egna = (k) => [k, EGNARADER[k][0]];
  if (nyaNu('b', TYP).length) l.unshift(egna('snart'));
  if (nyaNu('n', TYP).length) l.unshift(egna('vecka'));
  if (TYP === 'movie' && (KALLA === 'allt' || KALLA === 'mina')) l.splice(l.findIndex((x) => x[0] === 'betyg') + 1, 0, egna('serier'));
  return l;
}
const paSlFilter = () => location.hash === '#slumpfilter';
const filterNu = () => (paSlFilter() ? SLF : F), typNu = () => (paSlFilter() ? SLUMP.typ : TYP);
const gId = (g, typ) => (typ === 'tv' ? g[3] : g[2]);
/* De val som gäller just nu, i ordning, för märkena på startsidan. */
function aktiva(typ, f = F) {
  const ut = [], ta = (n, lista) => { for (const v of [].concat(f[n])) { const x = v && lista.find((y) => y[0] === v); if (x) ut.push([n, x[0], x[1]]); } };
  ta('tema', TEMAN);
  if (f.barn) ut.push(['barn', f.barn, typ === 'tv' ? 'Barn och familj' : BARN.find((b) => b[0] === f.barn)[1]]);
  for (const k of f.genrer) { const g = GENRER.find((x) => x[0] === k); if (gId(g, typ)) ut.push(['genrer', k, g[1]]); }
  if (typ === 'movie') ta('langd', LANGD);
  ta('ar', AR);
  if (f.betyg) ut.push(['betyg', f.betyg, (harImdb() ? 'IMDb ' : 'Betyg ') + betygText(f.betyg) + '+']);
  if (f.sprak) ut.push(['sprak', f.sprak, 'På svenska']);
  for (const x of UTAN) if ((f.utan || []).includes(x[0]) && gId(x, typ)) ut.push(['utan', x[0], 'Inte ' + x[1].toLowerCase()]);
  return ut;
}
/* Det bortvalda räknas inte: då visas startsidan som vanligt, fast utan det. Sorteringen har en egen knapp. */
const smalnar = (typ) => aktiva(typ).some((x) => x[0] !== 'utan'), filterPa = (typ) => smalnar(typ) || !!F.sort;
/* Sorteringen läggs på TMDB:s urval. Titlar med mycket få röster hoppas över, annars
   hamnar en okänd film med en enda tia överst. smal = listan är redan filtrerad. */
function sortPar(par, sort, typ, smal) {
  const p = Object.assign({}, par), dag = typ === 'movie' ? 'primary_release_date' : 'first_air_date';
  const minst = (n) => { p['vote_count.gte'] = Math.max(p['vote_count.gte'] || 0, n); };
  p.sort_by = sort === 'betyg' ? 'vote_average.desc' : sort === 'nyast' ? dag + '.desc' : sort === 'aldst' ? dag + '.asc' : 'popularity.desc';
  if (sort === 'betyg') minst(smal ? 50 : 300);
  if (sort === 'nyast') { minst(smal ? 10 : 25); if (!p[dag + '.lte'] || p[dag + '.lte'] > idag()) p[dag + '.lte'] = idag(); }
  if (sort === 'aldst') { minst(smal ? 10 : 25); if (!p[dag + '.gte']) p[dag + '.gte'] = '1900-01-01'; }
  return p;
}
/* Listor som redan är hämtade i sin helhet: sökträffar och Min lista. l = [{ t, typ }]. */
const datumAv = (t) => t.release_date || t.first_air_date || '';
async function sortera(l, sort) {
  if (!sort) return l;
  const v = sort === 'betyg' ? (await Promise.all(l.map((x) => betygFor(x.typ, x.t)))) : l.map((x) => datumAv(x.t));
  const ut = l.map((x, i) => ({ x, v:v[i] })), ner = sort !== 'aldst';
  ut.sort((a, b) => (!a.v || !b.v ? !a.v - !b.v : (a.v < b.v ? 1 : a.v > b.v ? -1 : 0) * (ner ? 1 : -1)));   // utan uppgift sist
  return ut.map((x) => x.x);
}
function sortVal(id, val, alla = SORT) {
  return '<label class="chip sort' + (val !== alla[0][0] && id === 'hem' ? ' vald' : '') + '">' + IK.sort + '<span>' + esc(alla.find((x) => x[0] === val)[1]) + '</span>'
    + '<select data-sort="' + id + '" aria-label="Sortera">' + alla.map((x) => '<option value="' + x[0] + '"' + (x[0] === val ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('') + '</select></label>';
}
/* Ett val i raden ovanför en lista. Det första i alla betyder "inget valt". */
const valChip = (id, v, alla, etikett) => '<label class="chip sort' + (v ? ' vald' : '') + '"><span>' + esc(alla.find((x) => x[0] === v)[1]) + '</span>' + IK.ned
  + '<select data-sort="' + id + '" aria-label="' + etikett + '">' + alla.map((x) => '<option value="' + x[0] + '"' + (x[0] === v ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('') + '</select></label>';
const rensaChip = (gor) => '<button class="chip" data-gor="' + gor + '">Rensa' + IK.kryss + '</button>';
const BETYGVAL = () => [['', harImdb() ? 'IMDb-betyg' : 'Betyg'], ...[9, 8.5, 8, 7.8, 7.5, 7.2, 7, 6.5, 6, 5].map((n) => [String(n), (harImdb() ? 'IMDb ' : 'Betyg ') + betygText(n) + '+'])];
const ARVAL = [['', 'Alla år'], ...AR.map((x) => [x[0], x[1]])];
const harGenre = (x, k) => (x.t.genre_ids || []).includes(gId(GENRER.find((y) => y[0] === k), x.typ));
const inomAr = (t, k) => { const [a, b] = AR.find((y) => y[0] === k)[2](), ar = Number(arAv(t)); return !!ar && ar >= a && ar <= b; };
/* TMDB kan inte filtrera på IMDb. Med IMDb-nyckel gör TMDB en grovsållning 0,8
   under gränsen, för att spara frågor, och overBetyg kollar det riktiga betyget. */
function betygPar(p, grans) {
  p['vote_average.gte'] = Math.max(p['vote_average.gte'] || 0, Math.round((grans - (harImdb() ? 0.8 : 0)) * 10) / 10);
  p['vote_count.gte'] = Math.max(p['vote_count.gte'] || 0, harImdb() ? 20 : 100);
}
async function overBetyg(typ, t, grans) {
  if (!harImdb()) return t.vote_count > 10 && t.vote_average >= grans;
  try { return (await imdb(typ, t)) >= grans; }
  catch (e) { if (/^imdb/.test(e.kod)) throw e; return false; }
}
function filterPar(typ) {
  const film = typ === 'movie', dag = film ? 'primary_release_date' : 'first_air_date', p = { sort_by:'popularity.desc' };
  const g = F.genrer.map((k) => gId(GENRER.find((x) => x[0] === k), typ)).filter(Boolean);
  if (F.barn && film) { g.push(10751); p.certification_country = 'SE'; p['certification.lte'] = BARN.find((b) => b[0] === F.barn)[2]; }
  if (g.length) p.with_genres = [...new Set(g)].join(',');
  /* TMDB tar antingen OCH eller ELLER, inte båda. Är även en genre vald sållas barnserierna i filterSalla. */
  if (F.barn && !film && !g.length) p.with_genres = '10762|10751';
  if (F.tema) p.with_keywords = TEMAN.find((t) => t[0] === F.tema)[2];
  if (F.langd && film) { p['with_runtime.lte'] = LANGD.find((l) => l[0] === F.langd)[2]; p['with_runtime.gte'] = 40; }
  if (F.ar) { const [a, b] = AR.find((x) => x[0] === F.ar)[2](); p[dag + '.gte'] = a + '-01-01'; p[dag + '.lte'] = b + '-12-31'; }
  if (F.sprak) p.with_original_language = 'sv';
  if (F.betyg) betygPar(p, Number(F.betyg));
  return sortPar(p, F.sort, typ, smalnar(typ));
}
const barnSallas = (typ) => typ === 'tv' && !!F.barn && F.genrer.some((k) => gId(GENRER.find((x) => x[0] === k), typ));
const imdbSallas = () => !!F.betyg && harImdb();
/* Det TMDB inte kan sålla själv. Null när inget behövs. */
function filterSalla(typ) {
  const barn = barnSallas(typ), grans = imdbSallas() ? Number(F.betyg) : 0;
  if (!barn && !grans) return null;
  return async (t) => {
    if (barn && !(t.genre_ids || []).some((g) => g === 10762 || g === 10751)) return false;
    return !grans || overBetyg(typ, t, grans);
  };
}

/* Hyr & Köp visar bara det som måste hyras eller köpas (v1.19.0), så det som ingår någonstans ska bort. De här hyr aldrig ut
   något (mätt på 1 300 titlar 2027-01-01), så TMDB kan ta bort deras. Viaplay, Rakuten och TriArt gör både och, och
   sållas titel för titel i uppfyller, liksom det som inte står här. */
const INGARALLTID = [8, 1796, 175, 9, 119, 337, 1899, 1825, 1773, 2801, 350, 2243, 493, 1944, 497, 496, 283, 1968, 11, 201, 435, 2358, 588, 287, 223, 296, 151, 197, 1736].join('|');
async function upptack(typ, kalla, par, sida = 1) {
  /* Utan region: med den svarar TMDB med svenskt premiärår (Nosferatu blir 1970), och då stämmer inte sorteringen på år. */
  const p = Object.assign({ language:'sv-SE', watch_region:'SE', include_adult:'false', page:sida }, par);
  if (kalla === 'hyr') { p.with_watch_monetization_types = 'rent|buy'; p.without_watch_providers = INGARALLTID; }
  else if (kalla === 'allt') p.with_watch_monetization_types = 'flatrate|free|ads|rent|buy';
  else {
    const u = await utbud();
    const ids = (Array.isArray(kalla) ? kalla : kalla === 'mina' ? mina() : [kalla]).flatMap((k) => (u[k] ? u[k].ids : []));
    if (!ids.length) return { results:[], total_pages:0 };
    p.with_watch_providers = ids.join('|'); p.with_watch_monetization_types = 'flatrate|free|ads';
  }
  return tmdb('discover/' + typ, p);
}
/* Viaplay hyr ut filmer under samma id hos TMDB som abonnemanget. Två av tre
   träffar ingår därför inte (mätt 2026-12-26; de andra tjänsterna är rena). För
   Viaplay hämtas tre sidor åt gången och sållas innan de visas. */
const BLANDAD = (typ, kalla) => typ === 'movie' && kalla === 'viaplay';
/* Då stämmer inte TMDB:s antal heller. Bland Mina tjänster är de få, och tas bort när märket hämtas. */
const OSAKER = (typ, kalla) => kalla === 'hyr' || BLANDAD(typ, kalla) || (typ === 'movie' && kalla === 'mina' && mina().includes('viaplay'));
async function urval(typ, kalla, par, sida = 1) {
  par = utanBort(typ, par);
  if (!BLANDAD(typ, kalla) || DEMO) return upptack(typ, kalla, par, sida);
  const n = (sida - 1) * 3, sidor = await Promise.all([1, 2, 3].map((i) => upptack(typ, kalla, par, n + i)));
  const alla = sidor.flatMap((j) => j.results || []);
  const ok = await Promise.all(alla.map((t) => tmdb(typ + '/' + t.id + '/watch/providers').then((w) => uppfyller(kalla, erbjudanden(w)), () => false)));
  return { results:alla.filter((t, i) => ok[i]), total_pages:Math.ceil((sidor[0].total_pages || 0) / 3) };
}
/* Det som inte ska vara med tas bort innan listan ritas, så att inget försvinner medan man tittar. */
const behoverSallas = (krav) => krav !== 'allt' || dolda().size > 0;
async function utanFel(l, typ, krav) {
  if (!behoverSallas(krav)) return l;
  const ok = await Promise.all(l.map((t) => tmdb(typAv(t, typ) + '/' + t.id + '/watch/providers').then((w) => uppfyller(krav, erbjudanden(w)), () => true)));
  return l.filter((t, i) => ok[i]);
}
/* En rad på startsidan. Är många dolda hämtas en sida till. */
async function radTitlar(typ, krav, par) {
  const ut = [], sedda = new Set();
  for (let n = 1; n <= 3; n++) {
    const j = await urval(typ, krav, par, n);
    ut.push(...await utanFel((j.results || []).filter((t) => !sedda.has(t.id) && sedda.add(t.id)), typ, krav));
    if (ut.length >= 12 || n >= (j.total_pages || 1)) break;
  }
  return ut;
}
const titelAv = (t) => t.title || t.name || 'Utan titel';
const arAv = (t) => String(t.release_date || t.first_air_date || '').slice(0, 4);
const typAv = (t, reserv) => (t.media_type === 'tv' || t.media_type === 'movie' ? t.media_type : reserv);
const adress = (typ, id) => '#' + (typ === 'tv' ? 'serie' : 'film') + '/' + id;
const ritad = (t) => '<span class="ritad" style="--h:' + ((t.id * 47) % 360) + '">' + esc(titelAv(t)) + '</span>';
function kort(t, typ, visaTmdb, vem) {
  if (TVLAGE) tvMinns(typ, t);
  const imdbB = harImdb() ? imdbSparat(typ, t) : 0;
  const b = imdbB ? 'IMDb ' + betygText(imdbB) : visaTmdb && !sortImdb() && t.vote_count > 10 ? 'TMDB ' + betygText(t.vote_average) : '';
  return '<a class="tit" href="' + adress(typ, t.id) + '" style="text-decoration:none" data-dom="' + typ + '/' + t.id + '"><span class="affisch">'
    + ritad(t) + (t.poster_path ? '<img src="' + esc(bild(t.poster_path, 'w342')) + '" alt="" loading="lazy" style="position:relative">' : '')
    + seddMarke(typ[0] + t.id, vem) + sparMarke(typ[0] + t.id) + '</span><b>' + esc(titelAv(t)) + '</b><small>' + (t.under ? esc(t.under) : [arAv(t), b].filter(Boolean).map(esc).join(' · ')) + '</small></a>';
}
/* Allas betyg på affischen och i karusellen, mitt först. vem = den personens först, i listan Sedda. */
function seddMarke(k, vem) {
  const mitt = mittAv(k), l = [...(mitt ? [mitt] : []), ...andrasAv(k)]; if (!l.length) return '';
  if (vem) l.sort((a, b) => (b.id === vem) - (a.id === vem));
  const fler = l.length > 4 ? l.length - 3 : 0;
  return '<span class="sedd" role="img" aria-label="Betyg: ' + l.map((x) => esc(namnPa(x.id)) + ' ' + x.b).join(', ') + '">'
    + (fler ? l.slice(0, 3) : l).map((x) => '<span><i style="background:' + fargAv(x.id) + '">' + bokstav(x.id) + '</i>' + x.b + '</span>').join('') + (fler ? '<span class="fl">+' + fler + '</span>' : '') + '</span>';
}
/* Ett bokmärke på det man själv har sparat. I listan Sparade är allt sparat, så där behövs det inte. */
const sparMarke = (k) => { const n = 's' + k + '.' + jagId(); return location.hash !== '#minlista' && seddData()[n] && arSparad(n) ? '<span class="sparm" role="img" aria-label="I din lista">' + IK.spara + '</span>' : ''; };
const vantar = (n) => Array(n).fill('<span class="tit vantar" aria-hidden="true"><span class="affisch"></span></span>').join('');

/* Märket på affischen hämtas först när den syns. Är en tjänst vald är urvalet
   redan gjort, men TMDB kan svara med titlar som bara går att HYRA där – de tas
   bort när domen visar det. */
const OGA = new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) { OGA.unobserve(x.target); markera(x.target); } }, { rootMargin:'120px' });
const bevaka = (rot) => rot.querySelectorAll('[data-dom]').forEach((e) => OGA.observe(e));
async function markera(el) {
  try {
    const wp = await tmdb(el.dataset.dom + '/watch/providers');
    const e = erbjudanden(wp), rad = el.closest('[data-krav]'), krav = rad ? rad.dataset.krav : 'allt';
    if (rad && !uppfyller(krav, e)) { el.remove(); return; }
    const d = domFor(krav, e);
    const s = document.createElement('span'); s.className = 'dom ' + d.typ;
    s.innerHTML = (d.t ? logga(d.t) : '<i></i>') + esc(d.kort);
    if (d.t) s.title = d.t.namn;
    const gammal = el.querySelector('.dom'); if (gammal) gammal.remove();
    el.querySelector('.affisch').append(s);
  } catch (e) { /* utan märke – titeln går att öppna ändå */ }
}
/* Urvalet på startsidan och i listorna. Det man själv sparat, betygsatt eller sökt fram visas alltid. */
function uppfyller(krav, e, m = mina()) {
  if ((krav === 'allt' || krav === 'hyr') && baraDold(e)) return false;
  if (krav === 'allt') return true;
  if (krav === 'hyr') return !e.mina.length && !e.andra.length && !e.gratis.length && (e.hyr.length > 0 || e.kop.length > 0);
  if (krav === 'mina') return e.mina.length > 0 || e.gratis.some((x) => m.includes(x.k));
  return [...e.mina, ...e.andra, ...e.gratis].some((x) => x.k === krav);
}
/* Är en viss tjänst vald ska beskedet gälla den, inte en annan man också har. */
function domFor(krav, e, m = mina()) {
  if (krav === 'mina' && !e.mina.length) krav = (e.gratis.find((x) => m.includes(x.k)) || {}).k;
  const g = e.gratis.find((x) => x.k === krav), a = [...e.mina, ...e.andra].find((x) => x.k === krav);
  return g ? { typ:'gratis', t:g, kort:'Gratis' } : (a ? { typ:e.mina.includes(a) ? 'ingar' : 'andra', t:a, kort:e.mina.includes(a) ? 'Ingår' : 'Ingår ej' } : dom(e));
}

/* ===================== Vyerna ===================== */
const FRAN = Q.get('fran') === 'dashboard';
const hem = document.createElement('div'), ovrig = document.createElement('div');
$('vy').append(hem, ovrig);
let HEMMARKE = '', hemScroll = 0, SOKT = '';
let tur = 0;   // höjs vid varje ny vy: ett sent svar får inte skriva över den som visas

const paSok = () => location.hash === '#sokning';
function topp(titel, bak) {
  if (TVLAGE) { $('topprad').innerHTML = '<h1>' + esc(titel) + '</h1>'; $('sokruta').hidden = true; tvMeny(); return; }
  $('topprad').innerHTML = (bak
    ? '<button class="rund" data-gor="bak" aria-label="Tillbaka">' + IK.bak + '</button>'
    : (FRAN ? '<button class="rund" data-gor="dashboard" aria-label="Till dashboarden">' + IK.bak + '</button>' : ''))
    + '<h1>' + esc(titel) + '</h1>'
    + (bak ? '' : (DEMO || val('nyckel') ? '<button class="rund" data-gor="sok" aria-label="Sök och filtrera">' + IK.sok + '</button>' : '') + '<button class="rund" data-gor="lista" aria-label="Min lista">' + IK.spara + '</button><button class="rund" data-gor="installningar" aria-label="Inställningar">' + IK.installningar + '</button>');
  $('sokruta').hidden = !paSok(); $('topp').classList.toggle('sokning', paSok());
}
function felruta(e, igen) {
  if (e && e.kod === 'nyckel') return '<div class="tom"><b>Nyckeln fungerar inte</b>TMDB godkände inte nyckeln som är sparad.<div class="knappar"><a class="knapp pri" href="#installningar" data-ins="nyckel">Byt nyckel</a></div></div>';
  return '<div class="tom"><b>Det gick inte att hämta</b>' + esc((e && e.message) || 'Okänt fel') + (igen ? '<div class="knappar"><button class="knapp" data-gor="igen">Försök igen</button></div>' : '') + '</div>';
}

function visaHem() {
  topp(APPNAMN);
  if (!DEMO && !val('nyckel')) { visaStart(); return; }
  const marke = [DEMO, TYP, KALLA, JSON.stringify(F), radMina().join(), !!jagId(), idag(), NYTT.t].join('|');
  if (HEMMARKE === marke) { rensaHero(); ritaTips(); return; }
  HEMMARKE = marke;
  ritaHem();
}
/* Ritar om startsidan utan att raden med tjänster hoppar tillbaka till början. */
function behallRad() {
  const rad = () => hem.querySelector('.hemrad .chips'), x = rad() ? rad().scrollLeft : 0;
  visaHem(); requestAnimationFrame(() => { if (rad()) rad().scrollLeft = x; });
}
async function ritaHem() {
  const jag = ++tur;
  if (KALLA === 'mina' ? !mina().length : KALLA !== 'hyr' && KALLA !== 'allt' && !mina().includes(KALLA)) KALLA = 'allt';
  try { await utbud(); } catch (e) { if (jag === tur) { HEMMARKE = ''; hem.innerHTML = felruta(e, true); } return; }
  /* Hann man gå vidare ritas startsidan när man kommer tillbaka. */
  if (jag !== tur) { if (!hem.querySelector('.hemrad')) HEMMARKE = ''; return; }
  const chip = (k, t, l) => '<button class="chip" data-kalla="' + esc(k) + '" aria-pressed="' + (KALLA === k) + '">' + (l || '') + esc(t) + '</button>';
  const m = mina();
  let h = (DEMO ? '<p class="demo">Demo med påhittade titlar. <a class="lank" style="min-height:0" href="#tjanster">Välj tjänster</a></p>' : '')
    + (TVLAGE ? '' : '<div class="seg" role="group" aria-label="Film eller serie"><button data-typ="movie" aria-pressed="' + (TYP === 'movie') + '">Filmer</button><button data-typ="tv" aria-pressed="' + (TYP === 'tv') + '">Serier</button></div>')
    + '<div class="hemrad">' + hemKnappar() + '<div class="chips">' + chip('allt', 'Allt') + (m.length ? chip('mina', 'Mina tjänster') : '')
    + m.filter((k) => UTBUD[k]).map((k) => chip(k, tjNamn(k), logga({ k, logo:UTBUD[k].logo }))).join('') + '</div></div>';
  /* Utan valda tjänster går det inte att säga vad som ingår. */
  if (!m.length && !DEMO) h += '<p class="demo">Välj ' + dina() + ' tjänster, så syns det vad som ingår. <a class="lank" style="min-height:0" href="#tjanster">Välj tjänster</a></p>';
  if (filterPa(TYP)) {
    hem.innerHTML = h + '<div class="sek-h" style="margin-top:12px"><h2 id="antal">&nbsp;</h2></div><div id="filtrerat"></div>';
    galleri($('filtrerat'), TYP, KALLA, filterPar(TYP), { salla:filterSalla(TYP), antal:$('antal'), betyg:F.sort === 'betyg' });
    return;
  }
  const platsen = '<div id="heroplats"><div class="hero vantar" aria-hidden="true"></div></div>';
  /* På tv:n ligger förslaget överst och raden med tjänster under. Slumpa står i menyn. */
  if (TVLAGE) h = platsen + h; else h += platsen
    + '<div id="tips"></div><div class="slpar"><button class="slrad" data-gor="slumpsida">' + IK.tarning + '<span><b>Slumpa</b><small>Tre förslag</small></span></button>'
    /* Svajpa sparar i ens egen lista och behöver därför veta vem man är. */
    + (jagId() && !TVLAGE ? '<button class="slrad" data-gor="svajpsida">' + IK.svajp + '<span><b>Svajpa</b><small>Ett i taget</small></span></button>' : '') + '</div>';
  const rader = raderNu(); for (const [k, namn] of rader) h += '<section class="sek" id="s-' + k + '"><div class="sek-h"><h2>' + namn + '</h2><button data-alla="' + k + '" aria-label="Visa alla: ' + namn + '">Visa alla</button></div><div class="rad" data-krav="' + esc(KALLA) + '" id="r-' + k + '">' + vantar(6) + '</div></section>';
  hem.innerHTML = h; hero(); ritaTips();
  /* Raderna får komma klart även om man under tiden öppnat en titel, men inte om startsidan ritats om. */
  const plats = $('heroplats'); let trasiga = 0;
  /* En rad hämtas först när den närmar sig skärmen. */
  const laddaRad = ([k, , par]) => {
    (par ? radTitlar(TYP, KALLA, par()).then((l) => l.map((t) => kort(t, TYP))) : EGNARADER[k][1](TYP, 20)).then((l) => {
      if (!plats.isConnected || !$('r-' + k)) return;
      if (!l.length) { $('s-' + k).remove(); if (!hem.querySelector('.sek') && !$('heroplats').querySelector('a')) $('heroplats').innerHTML = '<div class="tom"><b>Inget hittades</b>Filmdatabasen har inga titlar för det här valet just nu.</div>'; return; }
      $('r-' + k).innerHTML = l.join('') + (TVLAGE ? '<button class="tit tvalla" data-alla="' + k + '"><span class="affisch">' + IK.fram + 'Visa alla</span></button>' : ''); bevaka($('r-' + k));
    }).catch((e) => {
      if (!plats.isConnected) return;
      if ($('s-' + k)) $('s-' + k).remove();
      if (++trasiga === 1) { HEMMARKE = ''; $('heroplats').innerHTML = felruta(e, true); }
    });
  };
  const oga = new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) { oga.unobserve(x.target); laddaRad(rader.find((r) => 's-' + r[0] === x.target.id)); } }, { rootMargin:'500px' });
  for (const [k] of rader) oga.observe($('s-' + k));
}
/* Överst: en karusell med fem förslag. De byts varje dag, och det man själv har sett
   är inte med. Alla ska uppfylla valet av tjänst (se OGA ovan). */
const FORSLAG = {
  nya:['Ny', (tv) => ({ sort_by:'popularity.desc', [tv ? 'first_air_date.gte' : 'primary_release_date.gte']:forDagar(150), [tv ? 'first_air_date.lte' : 'primary_release_date.lte']:idag(), 'vote_count.gte':10 }), 10],
  popular:['Populär', () => ({ sort_by:'popularity.desc' }), 10],
  sevart:['Högt betyg', (tv) => ({ sort_by:'popularity.desc', 'vote_average.gte':7.5, 'vote_count.gte':tv ? 400 : 1500 }), 20],
};
const FORSLAGORDNING = ['nya', 'sevart', 'popular', 'nya', 'sevart'];
/* Samma ordning hela dagen, en ny i morgon. */
function dagensOrdning(l, extra) {
  let x = [...(idag() + extra)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const slump = () => { x = (Math.imul(x ^ (x >>> 15), 2246822519) + 1831565813) >>> 0; return (x ^ (x >>> 13)) >>> 0; };
  return l.map((t) => [slump(), t]).sort((a, b) => a[0] - b[0]).map((y) => y[1]);
}
/* Var en titel går att se, i ord. */
const varText = (t, d) => (!d ? arAv(t) : { ingar:'Ingår i ', gratis:'Gratis på ', andra:'Finns på ' }[d.typ] ? { ingar:'Ingår i ', gratis:'Gratis på ', andra:'Finns på ' }[d.typ] + d.t.namn : { hyr:'Går att hyra', kop:'Går att köpa' }[d.typ] || arAv(t));
let HEROVISAR = [];
/* Startsidan ligger kvar medan man är inne på en titel. Har man satt betyg på ett av
   förslagen, eller kom betyget från en annan enhet, ska det bort även då. */
function rensaHero() {
  const p = $('heroplats'); if (!p || !p.querySelector('a.hero') || !HEROVISAR.some(mittAv)) return;
  HEROVISAR = []; p.innerHTML = '<div class="hero vantar" aria-hidden="true"></div>'; hero();
}
async function hero() {
  const plats = $('heroplats'), vantan = plats.firstChild, kvar = () => vantan.isConnected, typ = TYP, krav = KALLA, tv = typ === 'tv', gor = {}, dag = Math.floor(Date.now() / DYGN);
  await Promise.all(Object.keys(FORSLAG).map(async (k) => {
    const [, par, n] = FORSLAG[k];
    try {
      let l = (await urval(typ, krav, par(tv), k === 'sevart' && !DEMO ? 1 + dag % 4 : 1)).results || [];
      if (!l.length && k === 'sevart') l = (await urval(typ, krav, par(tv))).results || [];
      /* Sållas efter blandningen, så att de andra förslagen ligger kvar när ett försvinner. Resten är reserver. */
      gor[k] = [...dagensOrdning(l.slice(0, n), k), ...l.slice(n)].filter((t) => (t.backdrop_path || DEMO) && !mittAv(typ[0] + t.id));
    } catch (e) { gor[k] = []; }
  }));
  const valda = [], tagna = new Set();
  const nasta = async (k) => {
    while (gor[k].length) {
      const t = gor[k].shift(); if (tagna.has(t.id)) continue; tagna.add(t.id);
      try { const e = erbjudanden(await tmdb(typ + '/' + t.id + '/watch/providers')); if (uppfyller(krav, e)) return { t, k, d:domFor(krav, e) }; } catch (e) { return { t, k, d:null }; }
    }
    return null;
  };
  for (const k of [...FORSLAGORDNING, 'popular', 'sevart', 'nya', 'popular', 'sevart']) { if (valda.length >= 5 || !kvar()) break; const x = await nasta(k); if (x) valda.push(x); }
  if (!kvar()) return;
  if (TVLAGE) { HEROVISAR = valda.map((x) => typ[0] + x.t.id); tvDagens(valda.map((x) => ({ ...x, typ, marke:FORSLAG[x.k][0] }))); return; }
  if (!valda.length) { plats.innerHTML = ''; return; }
  const bilden = (x, i, kopia) => '<a class="hero" data-hero="' + typ[0] + x.t.id + '" href="' + adress(typ, x.t.id) + '"' + (kopia ? ' aria-hidden="true" tabindex="-1"' : '') + '>' + ritad(x.t)
    + (x.t.backdrop_path ? '<img src="' + esc(bild(x.t.backdrop_path, 'w1280')) + '" alt=""' + (i ? ' loading="lazy"' : '') + '>' : '')
    + '<span class="hero-t"><i>' + FORSLAG[x.k][0] + '</i><b>' + esc(titelAv(x.t)) + '</b><span>' + esc(varText(x.t, x.d)) + '</span></span>' + seddMarke(typ[0] + x.t.id) + sparMarke(typ[0] + x.t.id) + '</a>';
  /* Kopior på båda sidor, minst femton bilder var, gör att man inte når änden ens med många snabba svep. */
  const n = valda.length, flera = n > 1, varv = flera ? Math.ceil(15 / n) : 0;
  HEROVISAR = valda.map((x) => typ[0] + x.t.id);
  plats.innerHTML = '<div class="karusell" role="group" aria-label="Dagens förslag"><div class="kbilder">' + Array.from({ length:2 * varv + 1 }, (_, v) => valda.map((x, i) => bilden(x, v === varv ? i : 1, v !== varv)).join('')).join('') + '</div></div>'
    + (flera ? '<div class="prickar">' + valda.map((x, i) => '<button data-bild="' + i + '" aria-label="Förslag ' + (i + 1) + ' av ' + n + ', ' + esc(titelAv(x.t)) + '"></button>').join('') + '</div>' : '');
  if (flera) karusell(plats, n, varv * n);
}
let karTid = 0, KARUSELL = null;   // KARUSELL = styrningen från tv:ns fjärrkontroll
/* bas = platsen för det första förslaget. Före och efter det egna varvet ligger bara kopior. */
function karusell(plats, n, bas) {
  const b = plats.querySelector('.kbilder'), prickar = [...plats.querySelectorAll('.prickar button')], lugn = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  let nu = 0, vila = 0, stannat = 0, bredd = 0, finger = false;
  /* Bredden är sällan ett helt antal pixlar. Avrundad växer felet för varje bild. */
  const matt = () => b.getBoundingClientRect().width, har = () => Math.round(b.scrollLeft / bredd);
  const visa = () => prickar.forEach((p, i) => { if (i === nu) p.setAttribute('aria-current', 'true'); else p.removeAttribute('aria-current'); });
  const till = (plats_, mjukt) => b.scrollTo({ left:plats_ * bredd, behavior:mjukt && !lugn() ? 'smooth' : 'instant' });
  /* Från en kopia till samma bild i det egna varvet. Det syns inte. */
  const hem_ = () => { const i = har(); if (bredd && (i < bas || i >= bas + n)) till(bas + (i % n + n) % n); };
  const framme = () => { if (!finger && bredd && Math.abs(b.scrollLeft - har() * bredd) < 2) hem_(); };
  /* Telefoner som säger till när rullningen är klar slipper gissa. En gissning mitt i ett svep äter upp det. */
  const saget = 'onscrollend' in b, landa = () => { if (saget) return; clearTimeout(stannat); stannat = setTimeout(framme, 120); };
  if (saget) b.addEventListener('scrollend', framme);
  /* Även när startsidan visas igen: en gömd ruta glömmer hur långt den var rullad. */
  new ResizeObserver(() => { const w = matt(); if (w !== bredd) { bredd = w; if (bredd) till(bas + nu); } }).observe(b);
  b.addEventListener('scroll', () => {
    if (!bredd || matt() !== bredd) return;
    const ny = har() % n; if (ny !== nu) { nu = ny; visa(); }
    landa();
  }, { passive:true });
  b.addEventListener('touchstart', () => { finger = true; if (har() < 1 || har() > 2 * bas + n - 2) hem_(); }, { passive:true });
  for (const h of ['touchend', 'touchcancel']) b.addEventListener(h, (e) => { finger = e.touches.length > 0; landa(); }, { passive:true });
  /* De andra bilderna hämtas när den första är klar, så att ingen är tom när man sveper fram den. */
  const forst = b.children[bas].querySelector('img'), resten = () => { for (const x of b.querySelectorAll('img[loading]')) x.loading = 'eager'; };
  if (!forst || forst.complete) resten(); else for (const h of ['load', 'error']) forst.addEventListener(h, resten, { once:true });
  /* Den som bläddrar själv får vara i fred en stund. */
  for (const h of ['pointerdown', 'touchmove', 'wheel', 'keydown']) plats.addEventListener(h, () => { vila = Date.now() + 15000; }, { passive:true });
  plats.onclick = (e) => { const p = e.target.closest('[data-bild]'); if (p) till(bas + +p.dataset.bild, true); };
  KARUSELL = { steg:(d) => { vila = Date.now() + 15000; till(har() + d, true); }, nu:() => b.children[har()] };
  visa(); clearInterval(karTid);
  karTid = setInterval(() => {
    if (!b.isConnected) { clearInterval(karTid); return; }
    const r = b.getBoundingClientRect();
    if (document.hidden || finger || !bredd || !b.clientWidth || r.bottom < 80 || r.top > innerHeight || Date.now() < vila || lugn() || plats.matches(':hover') && matchMedia('(hover: hover)').matches || (!TVLAGE && plats.querySelector(':focus-visible'))) return;
    till(har() + 1, true);
  }, 6500);
}

/* ===================== Tips =====================
   Man tipsar någon om en titel. Avsändarens rad har en post per mottagare:
     'rm603.<från>' : [[[till, tid, hälsning], …], ändrad]
   och mottagaren som stänger tipset på startsidan skriver en egen: 'bm603.<till>' : [tid, ändrad].
   Ett tips försvinner också därifrån när mottagaren sparat titeln eller satt betyg efter att det kom.
   Under Min lista ligger fliken Tips. Där är alla tips kvar, också de stängda, till dess att titeln är
   sparad eller sedd, eller tas bort ur listan: 'xm603.<till>' : [tid, ändrad].
   Flera titlar som skickas på en gång får samma tid. De är en samling (tipsGrupper).
   Är mottagaren tv:n (TVID) visas titeln på tv:ns startsida (tvDelat i tv/tv.js) till nästa
   morgon. Inget tas bort då, det som skickades tidigare visas bara inte längre. */
const TIPSMAX = 20, HALSNINGMAX = 140, TVRENSAS = 5;   // klockan fem, så att en sen kväll hänger ihop
function tvDygn() { const d = new Date(); if (d.getHours() < TVRENSAS) d.setDate(d.getDate() - 1); d.setHours(TVRENSAS, 0, 0, 0); return Math.floor(d / 1000); }
const harTv = () => !!(seddData()['p.' + TVID] || [])[0], tipsJag = () => (TVLAGE ? TVID : jagId());
const mottagare = (id) => (id === TVID ? 'tv:n' : namnPa(id));
/* var: 'start' = startsidan, 'lista' = fliken Tips, 'titel' = raden på titelsidan. */
function tipsTill(id, var_ = 'start') {
  const l = seddData(), ut = new Map(), fran = id === TVID ? tvDygn() : 0; if (!id) return [];
  const tid = (n) => (l[n] && Number(l[n][0]) > 0 ? Number(l[n][1]) || 0 : 0);
  for (const n of Object.keys(l)) {
    const m = /^r([mt]\d+)\.([a-z0-9]+)$/.exec(n); if (!m || m[2] === id || !l['p.' + m[2]] || !Array.isArray(l[n][0])) continue;
    const k = m[1] + '.' + id, x = l[n][0].find((y) => Array.isArray(y) && y[0] === id), b = l['b' + k], bort = l['x' + k];
    if (!x || x[1] < fran || (bort && bort[0] >= x[1])) continue;
    if (var_ === 'lista' ? tid(k) || (l['s' + k] && arSparad('s' + k)) : tid(k) >= x[1] || (var_ === 'start' && (tid('s' + k) >= x[1] || (b && b[0] >= x[1])))) continue;
    const y = ut.get(m[1]) || { k:m[1], t:0, fran:[] }; ut.set(m[1], y);
    y.t = Math.max(y.t, Number(x[1]) || 0); y.fran.push({ id:m[2], text:String(x[2] || ''), t:Number(x[1]) || 0 });
  }
  return [...ut.values()].map((x) => ({ ...x, fran:x.fran.sort((a, b) => b.t - a.t) })).sort((a, b) => b.t - a.t);
}
/* Det som en person skickat på en gång hör ihop: [[tips, …], …], det senaste först. */
function tipsGrupper(l) {
  const ut = new Map(); for (const x of l) { const n = x.fran[0].id + '.' + x.fran[0].t; if (!ut.has(n)) ut.set(n, []); ut.get(n).push(x); }
  return [...ut.values()];
}
const ochLista = (l) => l.join(', ').replace(/, ([^,]*)$/, ' och $1');
const tipsNamn = (x) => ochLista(x.fran.map((y) => namnPa(y.id))) + ' tipsar dig';
const tipsTitel = (x) => { const typ = x.k[0] === 't' ? 'tv' : 'movie'; return tmdb(typ + '/' + x.k.slice(1), { language:'sv-SE' }).then((t) => ({ typ, t })); };
const titlarText = (l) => { const en = l.length === 1; return l.length + (l.every((x) => x.k[0] === 'm') ? (en ? ' film' : ' filmer') : l.every((x) => x.k[0] === 't') ? (en ? ' serie' : ' serier') : ' titlar'); };
/* ks: en eller flera titlar. helt = också bort från fliken Tips. */
const stangTips = (ks, helt) => { const id = tipsJag(); if (id) andraSedda((l, nu) => { for (const k of ks) { l['b' + k + '.' + id] = [nu, nu]; if (helt) l['x' + k + '.' + id] = [nu, nu]; } }); };
const tipsAffisch = (t) => '<span class="affisch">' + ritad(t) + (t.poster_path ? '<img src="' + esc(bild(t.poster_path, 'w185')) + '" alt="">' : '') + '</span>';
/* Ett lågt kort om ett tips, på startsidan och i fliken Tips. */
function tipsKort(x, typ, t, helt) {
  const b = x.fran.map((y) => betygAv(x.k, y.id)).find(Boolean), text = (x.fran.find((y) => y.text) || {}).text;
  return '<div class="tips"><a href="' + adress(typ, t.id) + '">' + tipsAffisch(t) + '<span class="tips-t"><small><i style="background:' + fargAv(x.fran[0].id) + '">' + bokstav(x.fran[0].id) + '</i>' + esc(tipsNamn(x)) + '</small><b>' + esc(titelAv(t)) + '</b><span>'
    + esc(text ? '”' + text + '”' : b ? namnPa(b.id) + ' gav ' + b.b + ' av 10' : [arAv(t), typ === 'tv' ? 'Serie' : 'Film'].filter(Boolean).join(' · ')) + '</span></span></a><button class="rund" data-' + (helt ? 'tipsur' : 'tipsbort') + '="' + x.k + '" aria-label="' + (helt ? 'Ta bort ' + esc(titelAv(t)) + ' ur Tips' : 'Stäng tipset om ' + esc(titelAv(t))) + '">' + IK.kryss + '</button></div>';
}
/* Flera på en gång blir ett enda kort, som öppnar fliken Tips. */
function samlingsKort(g, titlar) {
  const fran = g[0].fran[0], namn = titlar.map((y) => titelAv(y.t)).join(', ');
  return '<div class="tips"><a href="#tipslistan"><span class="bunt">' + titlar.slice(0, 3).map((y) => tipsAffisch(y.t)).join('') + '</span><span class="tips-t"><small><i style="background:' + fargAv(fran.id) + '">' + bokstav(fran.id) + '</i>' + esc(namnPa(fran.id)) + ' tipsar dig</small><b>' + titlarText(g) + '</b><span>'
    + esc(fran.text ? '”' + fran.text + '”' : namn) + '</span></span></a><button class="rund" data-tipsbort="' + g.map((x) => x.k).join(' ') + '" aria-label="Stäng tipsen från ' + esc(namnPa(fran.id)) + '">' + IK.kryss + '</button></div>';
}
/* Korten på startsidan. De ritas om bara när något har ändrats. */
async function ritaTips() {
  if (TVLAGE) { tvDelat(); return; }
  const plats = $('tips'); if (!plats) return;
  const l = tipsGrupper(tipsTill(jagId())).slice(0, 10), marke = JSON.stringify(l); if (plats.dataset.marke === marke) return; plats.dataset.marke = marke;
  if (!l.length) { plats.innerHTML = plats.className = ''; return; }
  const kort = await Promise.all(l.map(async (g) => {
    const alla = await Promise.all(g.map((x) => tipsTitel(x).catch(() => null))), hittade = alla.filter(Boolean); if (hittade.length < g.length) plats.dataset.marke = '';
    return !hittade.length ? '' : g.length > 1 ? samlingsKort(g, hittade) : tipsKort(g[0], alla[0].typ, alla[0].t);
  }));
  if (plats.isConnected && (plats.dataset.marke === marke || !plats.dataset.marke)) { plats.innerHTML = kort.join(''); plats.className = plats.children.length > 1 ? 'flera' : ''; }
}
/* Fliken Tips under Min lista. */
async function visaTipslista() {
  const jag = ++tur, l = tipsTill(jagId(), 'lista'); topp('Min lista', true);
  if (!jagId()) { ovrig.innerHTML = listflikar() + '<section class="kort">' + vemVal() + '</section>'; return; }
  if (!l.length) { ovrig.innerHTML = listflikar() + '<div class="tom"><b>Inga tips just nu</b>När någon tipsar dig om en film eller serie hamnar den här. Sparar du den eller sätter ett betyg flyttas den härifrån.</div>'; return; }
  if (!$('tipsalla') || ovrig.querySelector('.vantar')) ovrig.innerHTML = listflikar() + '<p class="antal" id="tipsantal" role="status"></p><div class="tipslista" id="tipsalla">' + '<div class="tips vantar"><span class="affisch"></span></div>'.repeat(Math.min(6, l.length)) + '</div>';
  const x = await Promise.all(l.map((y) => tipsTitel(y).catch(() => null))); if (jag !== tur) return;
  const saknas = x.filter((y) => !y).length; if (saknas === l.length) { ovrig.innerHTML = listflikar() + felruta(new Fel('nat', 'Filmdatabasen svarar inte.'), true); return; }
  $('tipsantal').textContent = saknas ? saknas + ' av ' + l.length + ' tips gick inte att hämta just nu' : ''; flikTal();
  bytUt($('tipsalla'), x.map((y, i) => (y ? tipsKort(l[i], y.typ, y.t, true) : '')).join(''));
}
/* På titelsidan: vem som tipsade och vad de skrev. */
function tipsRad(k) {
  const x = tipsTill(tipsJag(), TVLAGE ? 'start' : 'titel').find((y) => y.k === k); if (!x) return '';
  return '<div class="tipsnot">' + x.fran.map((y) => '<p><i style="background:' + fargAv(y.id) + '">' + bokstav(y.id) + '</i><span><b>' + esc(namnPa(y.id)) + (TVLAGE ? ' delade den här</b>' : ' tipsar dig</b>') + (y.text ? '<br>”' + esc(y.text) + '”' : '') + '</span></p>').join('') + (TVLAGE ? '<button class="knapp" data-tipsbort="' + k + '">Ta bort från tv:n</button>' : '') + '</div>';
}
/* Öppnas titeln från en avisering kommer tipset ofta först med synken. */
function fyllTipsrad() { const e = $('tipsrad'); if (e && !e.firstChild && titelInfo) e.innerHTML = tipsRad(titelInfo.k); }
/* Rutan där man väljer vem som får tipset. flera = [{ typ, t }, …] som markerats i Sparade. */
let TIPSA = null;
const TIPSGANG = 20;
function oppnaTips(flera) {
  if (!flera && !titelInfo) return;
  if (!jagId()) { const v = $('mittbetyg'); if (v) v.scrollIntoView({ block:'center' }); toast(kanValja() ? 'Välj vem du är, så ser de vem tipset kommer från' : 'Enheten är inte kopplad till någon än'); return; }
  if (flera) TIPSA = { ks:flera.map((x) => x.typ[0] + x.t.id), flera, till:[] };
  else { TIPSA = { ...titelInfo, ks:[titelInfo.k], typ:titelInfo.k[0] === 't' ? 'tv' : 'movie', till:[], bild:null }; TIPSA.bild = tipsBild(TIPSA).catch(() => null); }
  let d = $('tipsark'); if (!d) { d = document.createElement('dialog'); d.id = 'tipsark'; d.className = 'ark'; d.setAttribute('aria-labelledby', 'tipsrubrik'); document.body.append(d); }
  const { k, t, ks } = TIPSA, jag = jagId(), antal = titlarText(ks.map((x) => ({ k:x }))), andra = [...(harTv() ? [{ id:TVID, namn:'Tv' }] : []), ...personer().filter((p) => p.id !== jag)], pagar = harTv() && tipsTill(TVID).some((x) => x.k === k);
  d.innerHTML = '<div><div class="ark-h">' + (flera ? '<span class="bunt">' + flera.slice(0, 3).map((x) => tipsAffisch(x.t)).join('') + '</span>' : '<span class="affisch">' + ritad(t) + (t.poster_path ? '<img src="' + esc(bild(t.poster_path, 'w342')) + '" alt="">' : '') + '</span>') + '<div><h2 id="tipsrubrik">' + (flera ? 'Dela ' + antal : 'Tipsa om ' + esc(titelAv(t))) + '</h2><p>' + (flera ? (andra.length ? 'Vem ska få dem?' : 'Det finns ingen annan att dela med än.') : andra.length ? 'Vem ska få tipset?' : 'Skicka det som en bild i ett meddelande.') + '</p></div><button class="rund" data-gor="tipsstang" aria-label="Stäng">' + IK.kryss + '</button></div>'
    + (andra.length ? '<div class="sltitt" role="group" aria-label="Vem ska få tipset?">' + andra.map((p) => { const tv = p.id === TVID, b = !tv && k && betygAv(k, p.id); return '<button data-tipstill="' + esc(p.id) + '" aria-pressed="false">' + (tv ? '<i class="tvm">' + IK.tv + '</i>' : '<i style="background:' + fargAv(p.id) + '">' + bokstav(p.id) + '</i>') + '<span>' + esc(p.namn) + '</span>' + (b ? '<small>gav ' + b.b + '</small>' : tv && pagar ? '<small>visas nu</small>' : '') + '</button>'; }).join('') + '</div>' : '')
    + (flera && !andra.length ? '' : '<input id="tipstext" type="text" maxlength="' + HALSNINGMAX + '" autocomplete="off" enterkeyhint="done" placeholder="Skriv en hälsning om du vill" aria-label="Hälsning">')
    + (andra.length ? '<button class="knapp pri" data-gor="tipsskicka" id="tipsskicka" disabled>' + valjText() + '</button>' : '')
    + (flera ? '' : '<button class="knapp' + (andra.length ? '' : ' pri') + '" data-gor="tipsdela">' + IK.dela + '<span>Skicka som bild i ett meddelande</span></button>') + '<p class="fel" id="tipsfel" role="status" hidden></p></div>';
  d.showModal(); d.querySelector('#tipsrubrik').tabIndex = -1; d.querySelector('#tipsrubrik').focus({ preventScroll:true });
}
const valjText = () => (TIPSA.flera ? 'Välj vem som ska få dem' : 'Välj vem som ska få tipset');
const stangTipsark = () => { const d = $('tipsark'); if (d && d.open) d.close(); };
function valjTipsTill(id, knapp) {
  TIPSA.till = TIPSA.till.includes(id) ? TIPSA.till.filter((x) => x !== id) : [...TIPSA.till, id];
  knapp.setAttribute('aria-pressed', TIPSA.till.includes(id));
  const b = $('tipsskicka'); b.disabled = !TIPSA.till.length; b.textContent = TIPSA.till.join() === TVID ? 'Visa på tv:n' : TIPSA.till.length ? (TIPSA.flera ? 'Skicka till ' : 'Skicka tips till ') + ochLista(TIPSA.till.map(mottagare)) : valjText();
}
const halsning = () => $('tipstext').value.trim().replace(/\s+/g, ' ').slice(0, HALSNINGMAX);
async function skickaTips() {
  const { ks, flera, till } = TIPSA, jag = jagId(), text = TIPSA.text = halsning(), denna = TIPSA; if (!till.length || !jag) return;
  /* Samma tid på alla, så att mottagaren ser att de hör ihop. */
  andraSedda((l, nu) => {
    const rader = ks.map((k) => 'r' + k + '.' + jag), t = Math.max(nu, ...rader.map((rad) => (l[rad] ? l[rad][1] + 1 : 0)));
    for (const rad of rader) { const fore = l[rad] && Array.isArray(l[rad][0]) ? l[rad][0] : []; l[rad] = [[...till.map((id) => [id, t, text]), ...fore.filter((x) => !till.includes(x[0]))].slice(0, TIPSMAX), t]; }
  });
  if (flera) markSlut();
  const namn = ochLista(till.map(mottagare)), tv = till.includes(TVID), baraTv = tv && till.length === 1, folk = ochLista(till.filter((x) => x !== TVID).map(namnPa)), kropp = $('tipsark').firstChild;
  for (const x of kropp.querySelectorAll('.sltitt,#tipstext,#tipsskicka,#tipsfel')) x.remove();
  $('tipsrubrik').textContent = baraTv ? (flera ? 'De visas på tv:n' : 'Visas på tv:n') : flera ? 'Delat med ' + namn : 'Tips till ' + namn; const info = kropp.querySelector('.ark-h p'); info.textContent = 'Skickar…'; info.setAttribute('role', 'status');
  const dela = kropp.querySelector('[data-gor=tipsdela]'); if (dela) { dela.classList.toggle('pri', !baraTv); dela.lastChild.textContent = 'Skicka också som meddelande'; }
  kropp.insertAdjacentHTML('beforeend', '<button class="knapp' + (baraTv || flera ? ' pri' : '') + '" data-gor="tipsstang">Klar</button><p class="fel" id="tipsfel" role="status" hidden></p>'); $('tipsrubrik').focus({ preventScroll:true });
  await synka(); if (TIPSA !== denna || !info.isConnected) return;
  info.textContent = DEMO || SPARLAGE === 'homey' ? (tv ? (flera ? 'De kommer upp som en samling på tv:ns startsida' : 'Kommer upp på tv:ns startsida') + ' inom en halv minut om appen är öppen där, och ligger kvar till i morgon.' : flera ? 'Tipsen är skickade.' : 'Tipset är skickat.') + (folk ? (tv ? ' ' + folk + (flera ? ' ser dem' : ' ser tipset') : flera ? ' De syns' : ' Det syns') + ' överst nästa gång ' + (tv ? 'appen öppnas.' : folk + ' öppnar appen.') : '')
    : SPARLAGE === 'ingen' ? 'Enheten är inte inloggad på Homey, så ' + (flera ? 'det du delar når inte fram.' : 'tipset når inte fram. Skicka det som ett meddelande i stället.') : (flera ? 'Det kom' : 'Tipset kom') + ' inte fram än. Appen försöker igen nästa gång den öppnas.';
}
/* Bilden till meddelandet: affischen på titelns egen bild, namnet och ens betyg.
   Den görs när rutan öppnas. Telefonen släpper bara fram delningen strax efter ett tryck. */
async function tipsBild({ typ, k, t, bak }) {
  const B = 1080, H = 1350, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = B; c.height = H;
  const hamtaBild = async (p, b) => { if (!p) return null; try { const r = await fetch(bild(p, b)); return r.ok ? await createImageBitmap(await r.blob()) : null; } catch (e) { return null; } };
  const [affisch, bakom] = await Promise.all([hamtaBild(t.poster_path, 'w780'), hamtaBild(bak || t.poster_path, 'w300')]);
  const font = (v, s) => v + ' ' + s + 'px ' + getComputedStyle(document.body).fontFamily, vit = '#fff';
  await Promise.all([font(800, 40), font(600, 40)].map((f) => document.fonts.load(f).catch(() => {})));
  g.fillStyle = '#1b0c0e'; g.fillRect(0, 0, B, H); g.imageSmoothingQuality = 'high';
  if (bakom) {
    /* Oskärpa genom att krympa och förstora. Canvasfiltret finns inte i alla iPhone. */
    let liten = document.createElement('canvas'); liten.width = 18; liten.height = 22; const s = Math.max(18 / bakom.width, 22 / bakom.height), lg = liten.getContext('2d'); lg.imageSmoothingQuality = 'high';
    lg.drawImage(bakom, (18 - bakom.width * s) / 2, (22 - bakom.height * s) / 2, bakom.width * s, bakom.height * s);
    for (const w of [72, 288]) { const x = document.createElement('canvas'); x.width = w; x.height = w * 22 / 18; const xg = x.getContext('2d'); xg.imageSmoothingQuality = 'high'; xg.drawImage(liten, 0, 0, x.width, x.height); liten = x; }
    g.drawImage(liten, -40, -60, B + 80, H + 120); g.fillStyle = 'rgba(22,8,10,.62)'; g.fillRect(0, 0, B, H);
  }
  const ruta = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  /* Titeln får två rader och krymper tills den ryms. */
  const ord = titelAv(t).split(' '); let rader, stl = 74;
  for (;; stl -= 4) {
    g.font = font(800, stl); rader = [''];
    for (const o of ord) { const i = rader.length - 1, ny = rader[i] ? rader[i] + ' ' + o : o; if (rader[i] && g.measureText(ny).width > B - 130) rader.push(o); else rader[i] = ny; }
    if ((rader.length <= 2 && rader.every((x) => g.measureText(x).width <= B - 130)) || stl <= 38) break;
  }
  rader = rader.slice(0, 3);
  const ph = 820 - (rader.length - 1) * stl, pb = ph * 2 / 3, px = (B - pb) / 2, py = 70;
  g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 60; g.shadowOffsetY = 24; ruta(px, py, pb, ph, 34); g.fillStyle = '#3a1c20'; g.fill(); g.restore();
  if (affisch) { g.save(); ruta(px, py, pb, ph, 34); g.clip(); const s = Math.max(pb / affisch.width, ph / affisch.height); g.drawImage(affisch, px + (pb - affisch.width * s) / 2, py + (ph - affisch.height * s) / 2, affisch.width * s, affisch.height * s); g.restore(); }
  g.fillStyle = vit; g.font = font(800, stl); rader.forEach((x, i) => g.fillText(x, B / 2, py + ph + 40 + stl * (i + 1)));
  const b = harImdb() ? imdbSparat(typ, t) : 0, m = mittAv(k);
  g.globalAlpha = .85; g.font = font(600, 40); g.fillText([arAv(t), typ === 'tv' ? 'Serie' : 'Film', b ? 'IMDb ' + betygText(b) : ''].filter(Boolean).join('  ·  '), B / 2, py + ph + 40 + stl * rader.length + 66); g.globalAlpha = 1;
  /* Bara text längst ner, ingen platta: en bild går inte att trycka på, så den får inte se ut som en knapp. */
  if (m) {
    const delar = [['★ ', 76, '#f5b93a', 1], [String(m.b), 92, vit, 1], [' av 10', 46, vit, .8]], bredd = delar.map(([x, s]) => { g.font = font(800, s); return g.measureText(x).width; });
    let x = (B - bredd.reduce((a, y) => a + y, 0)) / 2; g.textAlign = 'left';
    delar.forEach(([ord, s, farg, a], i) => { g.font = font(800, s); g.fillStyle = farg; g.globalAlpha = a; g.fillText(ord, x, H - 142); x += bredd[i]; });
    g.textAlign = 'center';
  }
  g.globalAlpha = m ? .85 : 1; g.fillStyle = vit; g.font = font(600, m ? 40 : 50); g.fillText((m ? 'Betyg från ' : 'Tips från ') + namnPa(jagId()), B / 2, m ? H - 76 : H - 110); g.globalAlpha = 1;
  const blob = await new Promise((ja) => c.toBlob(ja, 'image/jpeg', .9));
  return blob && new File([blob], (titelAv(t).normalize('NFD').replace(/[^\w ]/g, '').trim().replace(/ +/g, '-').toLowerCase() || 'tips') + '.jpg', { type:'image/jpeg' });
}
async function delaTips(knapp) {
  const { typ, t } = TIPSA, text = $('tipstext') ? halsning() : TIPSA.text || '', url = new URL(adress(typ, t.id), ADRESS.split(/[?#]/)[0]).href;
  const rader = [text, titelAv(t) + (arAv(t) ? ' (' + arAv(t) + ')' : ''), url].filter(Boolean).join('\n'), fel = (x) => { const f = $('tipsfel'); if (f) { f.textContent = x; f.hidden = false; } };
  knapp.setAttribute('aria-busy', 'true'); const fil = await TIPSA.bild; knapp.removeAttribute('aria-busy');
  if (!navigator.share) { try { await navigator.clipboard.writeText(rader); fel('Den här enheten kan inte dela. Texten och länken är kopierade i stället.'); } catch (e) { fel('Den här enheten kan inte dela.'); } return; }
  const med = fil && navigator.canShare && navigator.canShare({ files:[fil] });
  try { await navigator.share(med ? { files:[fil], text:rader } : { title:titelAv(t), text:rader }); stangTipsark(); }
  catch (e) { if (e.name !== 'AbortError') fel('Det gick inte att öppna delningen. Prova en gång till.'); }
}
/* Den som öppnar ett tips utan att ha appen. Utan nyckel går titeln inte att visa här. */
function visaUtanApp(typ, id) {
  ++tur; topp(APPNAMN);
  ovrig.innerHTML = '<div class="kort"><h3>Du har fått ett filmtips</h3><p>Den här appen är bara för inbjudna, men du kan läsa om ' + (typ === 'tv' ? 'serien' : 'filmen') + ' hos TMDB.</p><div class="knappar"><a class="knapp pri" rel="noopener" href="https://www.themoviedb.org/' + typ + '/' + id + '?language=sv-SE">Läs om ' + (typ === 'tv' ? 'serien' : 'filmen') + '</a><button class="knapp" data-gor="bjudhem">Jag har en inbjudan</button></div></div>';
}

/* ===================== Slumpa förslag =====================
   Man väljer vilka som tittar. Förslagen räknas fram ur vad just de har sett och vilka
   betyg de satte, och är aldrig något som någon av dem redan har sett:
     1. TMDB:s rekommendationer utifrån titlar de gillade (7 och uppåt), några lottas ut varje gång.
     2. Välsedda titlar i de genrer de brukar ge högst betyg, nya och gamla för sig.
     3. Varje kandidat får poäng per person. Den som gillar den minst väger extra, så att
        det blir något för alla, och en del slump så att det inte blir samma varje gång.
     4. Det de har sparat går före, och det som flera av dem har sparat allra först (v1.22.0). Högst två av
        tre, så att det alltid kommer något nytt också.
   Tre visas: om det går en ny, en äldre och en till.
   Filtret (SLF) begränsar vad som får vara med. Av flera genrer räcker det att en
   stämmer, likaså av flera teman, men den som stämmer på fler genrer får mer poäng. */
const SLUMP = { typ:'movie', kalla:'', laddar:false, fel:null, fram:null, demo:null };
const SLVISADE = new Set(); let slTur = 0;
const TITTARSPAR = 'film_tittar';
/* De som var valda sist på enheten, från början den som använder den. */
function tittar() {
  const finns = personer().map((p) => p.id), sist = DEMO ? SLUMP.demo : lsGet(TITTARSPAR, null);
  const l = (Array.isArray(sist) ? sist : [jagId()]).filter((id) => finns.includes(id));
  return l.length ? l : finns.includes(jagId()) ? [jagId()] : TVLAGE ? finns : finns.slice(0, 1);
}
function tittarRad() {
  const p = personer(), valda = tittar(), jag = jagId(); p.sort((a, b) => (b.id === jag) - (a.id === jag));
  return p.length ? '<div class="sltitt" role="group" aria-label="Vilka tittar?">' + p.map((x) => '<button data-tittar="' + esc(x.id) + '" aria-pressed="' + valda.includes(x.id) + '"><i style="background:' + fargAv(x.id) + '">' + bokstav(x.id) + '</i><span>' + esc(x.namn) + '</span></button>').join('') + '</div>' : '';
}
function sattTittar(l) { if (DEMO) SLUMP.demo = l; else lsSet(TITTARSPAR, l); }
/* Tittar man flera räknas allas tjänster ihop (v1.23.0). */
const slMina = () => { const l = tittar(); return l.length ? allasMina(l) : mina(); };
const slKallaText = (k) => { const l = tittar(); return k === 'mina' ? 'Ingår i ' + (l.length && (l.length > 1 || l[0] !== jagId()) ? 'era' : dina()) + ' tjänster' : 'Allt, även hyra'; };
const slKalla = () => (SLUMP.kalla === 'allt' || !slMina().length ? 'allt' : 'mina');
/* "Ingår i HBO Max hos Lisa" när det är någon annan av dem som har tjänsten. */
const slVar = (t, d) => varText(t, d) + (d && d.hos ? ' hos ' + d.hos.map(namnPa).join(', ').replace(/, ([^,]*)$/, ' och $1') : '');
/* Genrerna heter olika för film och serier hos TMDB. Med de egna namnen duger filmbetygen även till serier. */
const genreNamn = (typ, ids) => GENRER.filter((g) => gId(g, typ) && (ids || []).includes(gId(g, typ))).map((g) => g[0]);
/* Vad en person tycker om: egna betyg, och per genre hur mycket över eller under det vanliga de ligger. */
function smakAv(id, titlar) {
  const l = titlar.map((x) => ({ ...x, b:(betygAv(x.k, id) || {}).b })).filter((x) => x.b);
  const vanligt = (l.reduce((a, x) => a + x.b, 0) + 6 * 4) / (l.length + 4), genre = {};
  for (const x of l) for (const g of genreNamn(x.typ, x.t.genre_ids)) { const y = genre[g] || (genre[g] = [0, 0]); y[0] += x.b - vanligt; y[1]++; }
  const antal = {}; for (const g of Object.keys(genre)) { antal[g] = genre[g][1]; genre[g] = genre[g][0] / (genre[g][1] + 3); }
  return { id, l, genre, antal };
}
function lotta(l, n, vikt) {
  const kvar = l.slice(), ut = [];
  while (kvar.length && ut.length < n) {
    let x = Math.random() * kvar.reduce((a, y) => a + vikt(y), 0), i = 0;
    while (i < kvar.length - 1 && (x -= vikt(kvar[i])) > 0) i++;
    ut.push(kvar.splice(i, 1)[0]);
  }
  return ut;
}
const snitt = (l) => (l.length ? l.reduce((a, x) => a + x, 0) / l.length : 0);
const alderAv = (t) => new Date().getFullYear() - Number(arAv(t));
/* Filtret som TMDB:s urval. lokalt = det som går att se på titeln själv, och som därför
   också kan sålla rekommendationerna. Tema, åldersgräns och längd syns inte där. */
function slFilter(typ, f) {
  const film = typ === 'movie', par = {}, gen = f.genrer.map((k) => gId(GENRER.find((x) => x[0] === k), typ)).filter(Boolean);
  /* TMDB tar inte både OCH och ELLER bland genrerna. Med barnvalet sållas de andra genrerna här. */
  if (f.barn) { par.with_genres = film ? '10751' : '10762|10751'; if (film) { par.certification_country = 'SE'; par['certification.lte'] = BARN.find((b) => b[0] === f.barn)[2]; } }
  else if (gen.length) par.with_genres = gen.join('|');
  if (f.tema.length) par.with_keywords = f.tema.map((k) => TEMAN.find((t) => t[0] === k)[2]).join('|');
  if (f.langd && film) { par['with_runtime.lte'] = LANGD.find((l) => l[0] === f.langd)[2]; par['with_runtime.gte'] = 40; }
  if (f.sprak) par.with_original_language = 'sv';
  if (f.betyg) betygPar(par, Number(f.betyg));
  const bort = UTAN.filter((x) => f.utan.includes(x[0])).flatMap((x) => gId(x, typ) || []);
  if (bort.length) par.without_genres = bort.join(',');
  const traffar = (t) => gen.filter((g) => (t.genre_ids || []).includes(g)).length;
  /* Det sparade kommer inte ur TMDB:s urval. Där läses tema, åldersgräns och längd på titeln själv. */
  const hel = (j) => {
    const ord = (j.keywords && (j.keywords.keywords || j.keywords.results)) || [], se = ((j.release_dates && j.release_dates.results) || []).find((x) => x.iso_3166_1 === 'SE');
    const gr = (j.genres || []).map((x) => x.id), stegen = BARN.map((b) => b[2]), cert = se ? se.release_dates.map((x) => x.certification).find(Boolean) : '';
    return (!par.with_keywords || par.with_keywords.split('|').some((k) => ord.some((o) => o.id === Number(k))))
      && (!f.barn || (par.with_genres.split('|').some((x) => gr.includes(Number(x))) && (!film || (stegen.includes(cert) && stegen.indexOf(cert) <= BARN.findIndex((b) => b[0] === f.barn)))))
      && (!f.langd || !film || (j.runtime >= 40 && j.runtime <= par['with_runtime.lte']));
  };
  return { par, traffar, hel, pa:aktiva(typ, f).length > 0, baraUrvalet:!!(f.tema.length || f.barn || (f.langd && film)), smalt:!!(f.tema.length || f.barn || f.sprak || f.ar || f.betyg || (f.langd && film)),
    ar:f.ar ? AR.find((x) => x[0] === f.ar)[2]().map((x, i) => x + (i ? '-12-31' : '-01-01')) : null,
    lokalt:(t) => !(t.genre_ids || []).some((g) => bort.includes(g)) && (!gen.length || traffar(t) > 0) && (!f.ar || inomAr(t, f.ar)) && (!f.sprak || t.original_language === 'sv' || DEMO) };
}
/* bort = titlar som inte ska med. Slumpa visar tre åt gången och inte samma igen, Svajpa vill ha fler. */
async function slumpaFram(ids, typ, krav, filter, { antal = 3, bort = (k) => SLVISADE.has(k), sparat = false } = {}) {
  const fil = slFilter(typ, filter), minst = filter.sprak ? 10 : 40;
  const egna = mina(), allas = ids.length ? allasMina(ids) : egna;
  const titlar = (await seddaTitlar()).filter((x) => x.t), smak = ids.map((id) => smakAv(id, titlar)), tv = typ === 'tv';
  /* { m603:['rr49ro', …] }: vilka av dem som har sparat titeln. */
  const sparare = {}; if (sparat) for (const id of ids) for (const k of sparadeAv(id)) if (k[0] === typ[0]) (sparare[k] = sparare[k] || []).push(id);
  const kand = new Map(), sedd = (t) => ids.some((id) => betygAv(typ[0] + t.id, id));
  const med = (t, lank) => {
    if (!fil.lokalt(t || {}) || !t || !t.id || !arAv(t) || datumAv(t) > idag() || sedd(t) || bort(typ[0] + t.id) || sparare[typ[0] + t.id] || (!t.poster_path && !DEMO) || !(t.vote_count >= minst) || t.vote_average < 5.8) return;
    const x = kand.get(t.id) || { t, lankar:[] }; kand.set(t.id, x); if (lank) x.lankar.push(lank); else x.urval = true;
  };
  /* 1. Titlar någon gillade, men inte sådana som en annan av dem tyckte illa om. */
  const fron = new Map();
  for (const s of smak) for (const x of lotta(s.l.filter((y) => y.typ === typ && y.b >= 7 && !ids.some((id) => (betygAv(y.k, id) || { b:10 }).b <= 4)), Math.max(3, Math.ceil(8 / ids.length)), (y) => (y.b - 6) ** 2)) fron.set(x.k, x);
  const svar = [];
  const rek = [...fron.values()].map(async (x) => {
    const j = await tmdb(typ + '/' + x.t.id + '/recommendations', { language:'sv-SE' }); svar.push(1);
    for (const t of j.results || []) med(t, x);
  });
  /* 2. Genrerna som gruppen tycker mest om tillsammans. */
  const gemensam = (g) => snitt(smak.map((s) => s.genre[g] || 0)), basta = GENRER.filter((g) => gId(g, typ) && !filter.utan.includes(g[0]) && gemensam(g[0]) > 0).sort((a, b) => gemensam(b[0]) - gemensam(a[0])).slice(0, 4);
  const dag = tv ? 'first_air_date' : 'primary_release_date', g = basta.length && !filter.tema.length && !filter.sprak ? { with_genres:basta.map((x) => gId(x, typ)).join('|') } : {};
  const leta = async (par, sidor) => {
    const p = { sort_by:'popularity.desc', ...g, ...par };
    if (fil.pa) {
      if (fil.smalt) { p['vote_count.gte'] = minst; p['vote_average.gte'] = 5.8; }
      for (const [k, v] of Object.entries(fil.par)) p[k] = k === 'vote_count.gte' || k === 'vote_average.gte' ? Math.max(v, p[k] || 0) : v;
      if (fil.ar) { const [a, b] = fil.ar; if (!p[dag + '.gte'] || p[dag + '.gte'] < a) p[dag + '.gte'] = a; if (p[dag + '.lte'] > b) p[dag + '.lte'] = b; if (p[dag + '.gte'] > p[dag + '.lte']) { svar.push(1); return; } }
    }
    const hamtaSida = async (n) => { const j = await upptack(typ, krav === 'mina' ? allas : krav, p, n); svar.push(1); for (const t of j.results || []) med(t); return j; };
    /* Med filter kan träffarna vara få: börja från början och ta några sidor till på måfå. */
    if (fil.pa) {
      const j = await hamtaSida(1), fler = Array.from({ length:Math.min(j.total_pages || 1, 10) - 1 }, (x, i) => i + 2);
      await Promise.all(lotta(fler, 2, () => 1).map(hamtaSida)); return;
    }
    const n = 1 + Math.floor(Math.random() * sidor), j = await hamtaSida(n);
    if (!(j.results || []).length && n > 1) await hamtaSida(1);
  };
  const lagst = (a, b) => (tv ? b : a);
  const fragor = [...rek,
    leta({ [dag + '.gte']:forDagar(3 * 365), [dag + '.lte']:idag(), 'vote_average.gte':6.4, 'vote_count.gte':lagst(150, 50) }, 3),
    leta({ [dag + '.gte']:forDagar(10 * 365), [dag + '.lte']:forDagar(3 * 365), 'vote_average.gte':6.8, 'vote_count.gte':lagst(600, 150) }, 4),
    leta({ [dag + '.lte']:forDagar(10 * 365), 'vote_average.gte':7, 'vote_count.gte':lagst(1000, 200) }, 6)];
  const fel = (await Promise.allSettled(fragor)).find((x) => x.status === 'rejected');
  if (!svar.length && fel) throw fel.reason;
  /* 3. Poäng. */
  const poang = (x) => {
    const gn = genreNamn(typ, x.t.genre_ids), per = smak.map((s) => snitt(gn.map((y) => s.genre[y] || 0)) + Math.min(1.2, x.lankar.reduce((a, y) => { const b = betygAv(y.k, s.id); return a + (b ? (b.b - 6) / 4 : 0); }, 0)));
    const v = x.t.vote_count, kvalitet = (x.t.vote_average * v + 6.5 * 300) / (v + 300) - 6.5;
    return (per.length ? .6 * snitt(per) + .4 * Math.min(...per) : 0) + .45 * kvalitet + .7 * Math.random() + .3 * Math.max(0, fil.traffar(x.t) - 1);
  };
  const l = [...kand.values()].filter((x) => x.urval || !fil.baraUrvalet).map((x) => ({ ...x, p:poang(x) })).sort((a, b) => b.p - a.p);
  /* Går den att se? Kollas bara så långt ner i listan som behövs. */
  let imdbFel = null;
  const garAttSe = async (x, wp) => {
    const e = erbjudanden(wp, allas); e.mina.sort((a, b) => egna.includes(b.k) - egna.includes(a.k));   // helst på en tjänst man har själv
    if (!uppfyller(krav, e, allas) || !(e.mina.length || e.gratis.length || e.andra.length || e.hyr.length || e.kop.length) || (filter.betyg && !await overBetyg(typ, x.t, Number(filter.betyg)))) return false;
    x.d = domFor(krav, e, allas); if (x.d.typ === 'ingar' && !egna.includes(x.d.t.k)) x.d.hos = ids.filter((id) => minaFor(id).includes(x.d.t.k));
    return true;
  };
  /* Det sparade först. Flest som har sparat går före, sedan poängen. */
  const sparade = [], iTur = lotta(Object.keys(sparare).filter((k) => !bort(k) && !ids.some((id) => betygAv(k, id))), Infinity, () => 1).sort((a, b) => sparare[b].length - sparare[a].length);
  for (let i = 0; i < iTur.length && i < 120 && sparade.length < antal - 1; i += 12) await Promise.all(iTur.slice(i, i + 12).map(async (k) => {
    try {
      const j = await tmdb(typ + '/' + k.slice(1), { language:'sv-SE', append_to_response:'watch/providers,keywords' + (tv ? '' : ',release_dates') });
      const x = { t:{ ...j, genre_ids:j.genre_ids || (j.genres || []).map((y) => y.id) }, lankar:[], av:sparare[k] };
      if (!fil.lokalt(x.t) || !fil.hel(j) || !await garAttSe(x, j['watch/providers'])) return;
      x.p = poang(x); sparade.push(x);
    } catch (e) { if (/^imdb/.test(e.kod)) imdbFel = e; }
  }));
  sparade.sort((a, b) => b.av.length - a.av.length || b.p - a.p);
  const valda = sparade.slice(0, antal - 1), arter = [(t) => alderAv(t) <= 3, (t) => alderAv(t) >= 10, () => true].filter((f) => l.some((x) => f(x.t))), bra = [];
  const ga = (x) => { if (x && !valda.includes(x)) valda.push(x); };
  for (let i = 0; i < l.length && i < 90; i += 15) {
    await Promise.all(l.slice(i, i + 15).map(async (x) => {
      try { if (await garAttSe(x, await tmdb(typ + '/' + x.t.id + '/watch/providers'))) bra.push(x); } catch (e) { if (/^imdb/.test(e.kod)) imdbFel = e; }
    }));
    if (arter.every((f) => bra.some((x) => f(x.t))) && bra.length >= antal) break;
  }
  if (!bra.length && !sparade.length && imdbFel) throw imdbFel;
  bra.sort((a, b) => b.p - a.p);
  /* Helst inte två som bygger på samma titel. */
  const samma = (x) => x.lankar.length && valda.some((y) => y.lankar.length && y.lankar[0].k === x.lankar[0].k);
  for (const f of arter.filter((f) => !valda.some((x) => f(x.t))).concat(() => true)) if (valda.length < antal) ga(bra.find((x) => f(x.t) && !valda.includes(x) && !samma(x)) || bra.find((x) => f(x.t) && !valda.includes(x)));
  for (const x of [...bra, ...sparade]) if (valda.length < antal) ga(x);
  return valda.map((x) => ({ typ, t:x.t, d:x.d, varfor:x.av ? sparatAv(x.av) : varforText(x, smak, typ) }));
}
/* "Du och Lisa har sparat den", en själv först. Är de många räknas resten ihop. */
function sparatAv(ids) {
  const l = [...ids].sort((a, b) => (b === jagId()) - (a === jagId())).map((id) => (id === jagId() ? 'du' : namnPa(id)));
  const n = l.length > 3 ? [l[0], l[1], l.length - 2 + ' till'] : l, t = n.length > 1 ? n.slice(0, -1).join(', ') + ' och ' + n[n.length - 1] : n[0];
  return t[0].toUpperCase() + t.slice(1) + ' har sparat den';
}
/* Varför den föreslås. Bara sådant som faktiskt gav poäng. */
function varforText(x, smak, typ) {
  const vem = (id) => (id === jagId() ? 'du' : namnPa(id)), delar = [], tagna = new Set();
  for (const s of smak) {
    const y = x.lankar.map((z) => ({ z, b:betygAv(z.k, s.id) })).filter((z) => z.b && z.b.b >= 7).sort((a, b) => b.b.b - a.b.b)[0];
    if (!y) continue;
    const f = delar.find((q) => q.k === y.z.k); if (f) f.vem.push([vem(s.id), y.b.b]); else delar.push({ k:y.z.k, namn:titelAv(y.z.t), vem:[[vem(s.id), y.b.b]] });
  }
  if (delar.length) return 'Liknar ' + delar.slice(0, 2).map((q) => q.namn + ', som ' + q.vem.map((v) => v[0] + ' gav ' + v[1]).join(' och ')).join(', och ');
  const g = genreNamn(typ, x.t.genre_ids).filter((y) => snitt(smak.map((s) => s.genre[y] || 0)) > .15 && smak.some((s) => s.antal[y] >= 3)).slice(0, 2).map((y) => GENRER.find((z) => z[0] === y)[1].toLowerCase());
  return g.length ? g.join(' och ').replace(/^./, (c) => c.toUpperCase()) + ' brukar ' + (smak.length > 1 ? 'ni' : smak[0].id === jagId() ? 'du' : namnPa(smak[0].id)) + ' ge höga betyg' : 'Omtyckt av många';
}
/* Filtret ändrades: förslagen som visas passar kanske inte längre. */
function slGlom() { slTur++; Object.assign(SLUMP, { laddar:false, fel:null, fram:null }); }
/* Slumpa och Svajpa börjar på det man står på på startsidan, filmer eller serier (v1.18.0). Byter man i filtret gäller
   det tills man kommer från startsidan igen. */
let slFoljd = '';
function slFolj() {
  if (SENAST !== '' && slFoljd === TYP) return;
  slFoljd = TYP; if (SLUMP.typ !== TYP) { SLUMP.typ = TYP; slGlom(); }
}
function visaSlumpFilter() {
  ++tur; topp('Filter', true);
  const film = SLUMP.typ === 'movie', kalla = (v, namn) => '<button class="chip" data-slkalla="' + v + '" aria-pressed="' + (slKalla() === v) + '">' + namn + '</button>';
  ovrig.innerHTML = '<div class="seg" role="group" aria-label="Film eller serie"><button data-sltyp="movie" aria-pressed="' + film + '">Filmer</button><button data-sltyp="tv" aria-pressed="' + !film + '">Serier</button></div><div class="filtersida">'
    /* Från Svajpa väljs även tittarna här. I Slumpa står de på sidan före. */
    + (svFilter && personer().length ? '<fieldset class="fgrupp"><legend>Vilka tittar?</legend>' + tittarRad() + '</fieldset>' : '')
    + (slMina().length ? '<fieldset class="fgrupp"><legend>Finns på</legend><div class="fval">' + kalla('mina', slKallaText('mina')) + kalla('allt', slKallaText('allt')) + '</div></fieldset>' : '')
    + fgrupp('Genre', 'genrer', GENRER.filter((g) => gId(g, SLUMP.typ)), 'Välj gärna flera. Det räcker att en av dem stämmer.')
    + fgrupp('Tema', 'tema', TEMAN, 'Välj gärna flera. Det räcker att ett av dem stämmer.')
    + fgrupp('Ta inte med', 'utan', UTAN.filter((x) => gId(x, SLUMP.typ)), 'Det du väljer bort är kvar nästa gång.')
    + barnGrupp(film) + (film ? fgrupp('Längd', 'langd', LANGD) : '') + fgrupp('Årtal', 'ar', AR) + betygGrupp() + merGrupp() + '</div>'
    + '<div class="fot"><button class="knapp" data-gor="slfrensa">Rensa</button><button class="knapp pri" data-gor="slfklar">' + (svFilter ? 'Klar' : IK.tarning + 'Slumpa fram') + '</button></div>';
  betygVisa();
}
/* Film eller serie ändrar vilka genrer som finns, så då ritas filtret om. */
function slFilterVal(f, knapp) { f(); slGlom(); visaSlumpFilter(); const b = ovrig.querySelector(knapp); if (b) b.focus({ preventScroll:true }); }
function visaSlumpa() { ++tur; topp('Vad ska vi se?', true); ritaSlumpa(); if (TVLAGE && !SLUMP.fram && !SLUMP.laddar) slumpa(); }
function ritaSlumpa() {
  if (location.hash !== '#slumpa') return;
  const p = personer(), valda = tittar(), jag = jagId(), krav = slKalla(), filt = aktiva(SLUMP.typ, SLF), fa = valda.filter((id) => antalAv(id) < 5);
  const f = document.activeElement, fokus = f && ovrig.contains(f) && f.dataset ? ['tittar', 'gor'].filter((k) => f.dataset[k]).map((k) => '[data-' + k + '="' + f.dataset[k] + '"]')[0] : '';
  const kortet = ({ typ, t, d, varfor }) => {
    const b = harImdb() ? imdbSparat(typ, t) : 0;
    const k = typ[0] + t.id, mitt = mittAv(k), bilden = TVLAGE && t.backdrop_path;
    return '<div class="slk"><a href="' + adress(typ, t.id) + '"><span class="affisch">' + ritad(t) + (bilden || t.poster_path ? '<img src="' + esc(bilden ? bild(bilden, 'w780') : bild(t.poster_path, 'w342')) + '" alt="" style="position:relative">' : '') + sparMarke(typ[0] + t.id) + '</span><span class="slt"><b>' + esc(titelAv(t)) + '</b><small>'
      + esc([arAv(t), genreNamn(typ, t.genre_ids).sort((x, y) => SLF.genrer.includes(y) - SLF.genrer.includes(x)).slice(0, 2).map((g) => GENRER.find((y) => y[0] === g)[1]).join(', '), b ? 'IMDb\u00a0' + betygText(b) : 'TMDB\u00a0' + betygText(t.vote_average)].filter(Boolean).join(' · ')) + '</small>'
      + '<span class="slv ' + (d ? d.typ : '') + '">' + (d && d.t ? logga(d.t) : '') + esc(slVar(t, d)) + '</span><em>' + esc(varfor) + '</em></span></a>'
      /* Knappen gäller den som använder enheten, inte alla som tittar. */
      + (mitt ? '<span class="slsedd" role="img" aria-label="Sett, du gav ' + mitt.b + ' av 10">' + IK.bock + 'Sett' + IK.stjarna + mitt.b + '</span>' : jag && !TVLAGE ? '<button class="slsedd" data-settk="' + k + '" aria-label="Redan sett ' + esc(titelAv(t)) + '">' + IK.bock + 'Redan sett</button>' : '') + '</div>';
  };
  const namnlista = (l) => l.map((id) => (id === jag ? 'dig' : esc(namnPa(id)))).join(', ').replace(/, ([^,]*)$/, ' och $1');
  ovrig.innerHTML = '<div class="slump">'
    + '<div class="slvh">' + (p.length ? '<h2 id="slvem">Vilka tittar?</h2>' : '')
    + '<button class="chip slfil" data-gor="slfilter" aria-label="Filter' + (filt.length ? ', ' + filt.length + ' val gjorda' : '') + '">' + IK.filter + '<span>Filter</span>' + (filt.length ? '<em>' + filt.length + '</em>' : '') + '</button></div>' + tittarRad()
    /* Allt som är valt i filtret, på en rad. */
    + '<p class="slsum">' + [SLUMP.typ === 'tv' ? 'Serier' : 'Filmer', slKallaText(krav), ...filt.map((x) => x[2])].map(esc).join(' · ') + '</p>'
    + (fa.length && !SLUMP.fram && !SLUMP.laddar ? '<p class="slinfo">Fler betyg från ' + namnlista(fa) + ' ger bättre förslag.</p>' : '')
    + '<button class="knapp pri" data-gor="slumpa"' + (SLUMP.laddar ? ' aria-busy="true"' : '') + '>' + IK.tarning + (SLUMP.fram ? 'Slumpa igen' : 'Slumpa fram förslag') + '</button>'
    + '<div role="status" id="slsvar">' + (SLUMP.laddar ? Array(3).fill('<span class="slk vantar" aria-hidden="true"><span class="affisch"></span><span class="slt"></span></span>').join('') + '<span class="dold">Letar förslag</span>'
      : SLUMP.fel ? felruta(SLUMP.fel) : !SLUMP.fram ? '' : SLUMP.fram.length ? SLUMP.fram.map(kortet).join('')
      : '<div class="tom"><b>Inga fler förslag</b>' + (filt.length ? 'Ta bort något i filtret' + (krav === 'mina' ? ' eller välj Allt, även hyra' : '') + '. Slumpa igen för att börja om.' : krav === 'mina' ? 'Välj Allt, även hyra, i filtret eller slumpa igen för att börja om.' : 'Slumpa igen för att börja om.') + '</div>') + '</div></div>';
  const e = fokus && ovrig.querySelector(fokus); if (e) e.focus({ preventScroll:true });
}
async function slumpa() {
  const jag = ++slTur, typ = SLUMP.typ, krav = slKalla(), ids = tittar();
  Object.assign(SLUMP, { laddar:true, fel:null }); ritaSlumpa();
  let fram = null, fel = null;
  try { await utbud(); fram = await slumpaFram(ids, typ, krav, SLF, { sparat:true }); } catch (e) { fel = e; }
  if (jag !== slTur) return;
  /* Tog det slut börjar nästa tryck om från början. */
  if (fram) { if (fram.length) for (const x of fram) SLVISADE.add(typ[0] + x.t.id); else SLVISADE.clear(); }
  Object.assign(SLUMP, { laddar:false, fel, fram }); ritaSlumpa();
  if (fram && harImdb()) Promise.all(fram.map((x) => imdb(x.typ, x.t))).then(() => { if (jag === slTur) ritaSlumpa(); }, () => {});
}
/* Redan sett: samma skala som på titelsidan, i en ruta över förslagen. */
let SETT = null;   // titeln som får betyg i rutan, och vad som händer sedan: { k, t, efter }
function oppnaSett(k, t, efter) {
  if (!t || !jagId()) return;
  sparaInte(); SETT = { k, t:infoAv(t), efter }; valtBetyg = 0;
  let d = $('settark'); if (!d) { d = document.createElement('dialog'); d.id = 'settark'; d.className = 'ark'; d.setAttribute('aria-labelledby', 'settrubrik'); d.addEventListener('close', sparaNu); document.body.append(d); }
  d.innerHTML = '<div><div class="ark-h"><span class="affisch">' + ritad(t) + (t.poster_path ? '<img src="' + esc(bild(t.poster_path, 'w342')) + '" alt="">' : '') + '</span><div><h2 id="settrubrik" tabindex="-1">' + esc(titelAv(t)) + '</h2><p>Vilket betyg ger du?</p></div><button class="rund" data-gor="settstang" aria-label="Stäng">' + IK.kryss + '</button></div>'
    + '<div class="valj">' + skalan() + '</div></div>';
  d.showModal(); ritaSkala(); $('settrubrik').focus({ preventScroll:true });
}
const stangSett = () => { const d = $('settark'); if (d && d.open) d.close(); };
function sparaSett(n) {
  const { k, t, efter } = SETT, sparad = listan().includes(k);
  sattBetyg(k, n); sparaInfo({ [k]:t }); stangSett(); ritaVem(); efter();
  toast('Betyg ' + n + '. ' + (sparad ? 'Flyttad från Sparade till Sedda' : 'Sparad bland Sedda'));
}
/* Ett nytt val gäller nästa gång man slumpar. De gamla förslagen passar inte längre och tas bort. */
function slumpVal(f) { f(); slGlom(); ritaSlumpa(); }

/* ===================== Svajpa =====================
   Ett förslag i taget i helbild, valt på samma sätt som i Slumpa förslag (samma tittare och filter).
   Höger = vill se, sparas i ens egen lista. Vänster = inte nu: titeln kommer inte igen på en vecka
   på den här enheten. Redan sett öppnar betygsskalan. Allt går att ångra. */
let SV = null, svFilter = false;   // svFilter = filtret öppnades härifrån
const SVNEJ = 'film_svajpnej', SVNEJDAGAR = 7;
const svNej = () => { const l = DEMO ? {} : lsGet(SVNEJ, {}) || {}, nu = dagNr(); return Object.fromEntries(Object.entries(l).filter((x) => nu - x[1] < SVNEJDAGAR)); };
const svSattNej = (k, pa) => { if (DEMO) return; const l = svNej(); if (pa) l[k] = dagNr(); else delete l[k]; lsSet(SVNEJ, l); };
const svNyckel = () => JSON.stringify([DEMO, jagId(), SLUMP.typ, slKalla(), tittar(), SLF, slMina(), radMina()]);
function visaSvajpa() {
  ++tur;
  if (!jagId() || TVLAGE) { location.replace('#slumpa'); return; }
  $('topprad').innerHTML = ''; $('topp').hidden = true;
  const nyckel = svNyckel(), n = aktiva(SLUMP.typ, SLF).length;   // så många val är gjorda i filtret, som i Slumpa
  if (!SV || SV.nyckel !== nyckel) SV = { nyckel, ko:[], tagna:new Set(), forra:[], laddar:false, slut:false, fel:null };
  /* Det som sparats eller fått betyg på titelsidan är redan avgjort. */
  const har = new Set(listan()); SV.ko = SV.ko.filter((x) => !mittAv(x.k) && !har.has(x.k));
  const knapp = (vad, ikon, text) => '<button data-svajpa="' + vad + '" class="svb ' + vad + '"><i>' + ikon + '</i>' + text + '</button>';
  ovrig.innerHTML = '<section class="sv" aria-label="Svajpa"><div class="sv-in"><div class="svk" id="svk"></div>'
    + '<div class="sv-topp"><button class="rund" data-gor="bak" aria-label="Tillbaka">' + IK.bak + '</button><button class="rund" data-gor="svangra" id="svangra" aria-label="Ångra det senaste" hidden>' + IK.angra + '</button><button class="rund' + (n ? ' vald' : '') + '" data-gor="svfilter" aria-label="Filter' + (n ? ', ' + n + ' val gjorda' : '') + '">' + IK.filter + (n ? '<em>' + n + '</em>' : '') + '</button></div>'
    + '<div class="sv-ner">' + knapp('nej', IK.kryss, 'Inte nu') + knapp('sett', IK.bock, 'Redan sett') + knapp('ja', IK.spara, 'Vill se') + '</div><p class="dold" role="status" id="svnu"></p></div></section>';
  svRita();
}
async function svHamta() {
  const denna = SV; if (denna.laddar || denna.slut || denna.fel) return;
  denna.laddar = true;
  try {
    await utbud();
    let fram = [];
    /* Sidorna hos TMDB lottas, så ett tomt svar kan vara otur. */
    for (let i = 0; i < 2 && !fram.length; i++) {
      const har = new Set(listan()), nej = svNej();
      fram = await slumpaFram(tittar(), SLUMP.typ, slKalla(), SLF, { antal:10, bort:(k) => denna.tagna.has(k) || har.has(k) || !!mittAv(k) || k in nej });
    }
    for (const x of fram) { x.k = x.typ[0] + x.t.id; if (denna.tagna.has(x.k)) continue; denna.tagna.add(x.k); denna.ko.push(x); }
    denna.slut = !fram.length;
  } catch (e) { denna.fel = e; }
  denna.laddar = false; if (SV === denna) svRita();
}
/* Andra som har sett titeln, och vad de gav. */
const svVem = (k) => andrasAv(k).map((x) => '<span><i style="background:' + fargAv(x.id) + '">' + bokstav(x.id) + '</i>' + esc(namnPa(x.id)) + ' gav ' + x.b + '</span>').join('');
const svFakta = (x) => {
  const b = harImdb() ? imdbSparat(x.typ, x.t) : 0, tal = b || (x.t.vote_count > 10 || DEMO ? x.t.vote_average : 0);
  return (tal ? '<span class="tal">' + IK.stjarna + '<b>' + betygText(tal) + '</b> ' + (b ? 'IMDb' : 'TMDB') + '</span>' : '')
    + [arAv(x.t), x.tid, genreNamn(x.typ, x.t.genre_ids).slice(0, 2).map((g) => GENRER.find((y) => y[0] === g)[1]).join(', ')].filter(Boolean).map((y) => '<span>' + esc(y) + '</span>').join('');
};
function svKort(x) {
  const t = x.t, e = document.createElement('article'); e.className = 'svc'; e.dataset.k = x.k;
  e.innerHTML = ritad(t) + (t.poster_path ? '<img src="' + esc(bild(t.poster_path, 'w780')) + '" alt="" draggable="false">' : '')
    + '<span class="svst ja" aria-hidden="true">Vill se</span><span class="svst nej" aria-hidden="true">Inte nu</span>'
    + '<div class="svt"><h2>' + esc(titelAv(t)) + '</h2><p class="svf"></p>'
    + '<p class="slv ' + (x.d ? x.d.typ : '') + '">' + (x.d && x.d.t ? logga(x.d.t) : '') + esc(slVar(t, x.d)) + '</p><p class="svv"></p>'
    + '<p class="svs"></p><p class="svm">' + esc(x.varfor) + '</p><a class="svl" draggable="false" href="' + adress(x.typ, t.id) + '">Mer om ' + (x.typ === 'tv' ? 'serien' : 'filmen') + IK.fram + '</a></div>';
  svFyll(e, x); return e;
}
function svFyll(e, x) {
  e.querySelector('.svf').innerHTML = svFakta(x); e.querySelector('.svv').innerHTML = svVem(x.k);
  const s = e.querySelector('.svs'); s.textContent = x.text || x.t.overview || ''; if (x.eng) s.lang = 'en';
}
/* Längd, IMDb-betyg och en engelsk beskrivning när den svenska saknas. Bara för korten som är framme. */
function svDetaljer(x) {
  if (x.hamtad) return; x.hamtad = true;
  const klart = () => { const e = svElement(x.k); if (e) svFyll(e, x); };
  tmdb(x.typ + '/' + x.t.id, { language:'sv-SE' }).then((t) => { x.tid = x.typ === 'movie' ? (t.runtime ? tid(t.runtime) : '') : t.number_of_seasons ? t.number_of_seasons + (t.number_of_seasons === 1 ? ' säsong' : ' säsonger') : ''; if (!x.t.overview) x.text = t.overview || x.text; klart(); }).catch(() => {});
  if (!x.t.overview) tmdb(x.typ + '/' + x.t.id, { language:'en-US' }).then((t) => { if (!x.text && t.overview) { x.text = t.overview; x.eng = true; klart(); } }).catch(() => {});
  if (harImdb()) imdb(x.typ, x.t).then(klart, () => {});
}
const svElement = (k) => { const r = $('svk'); return r && [...r.children].find((e) => e.dataset.k === k && !e.classList.contains('ut')); };
/* Korten ligger kvar i sidan när de går från nästa till överst, så att bilden inte blinkar. */
function svRita() {
  const r = $('svk'); if (!r) return;
  const [a, b] = SV.ko, kvar = [a, b].filter(Boolean).map((x) => x.k);
  for (const e of [...r.children]) if (!e.classList.contains('ut') && !kvar.includes(e.dataset.k)) e.remove();
  let ea = null;
  if (a) { ea = svElement(a.k); if (!ea) { ea = svKort(a); const ut = r.querySelector('.ut'); if (ut) ut.before(ea); else r.append(ea); } }
  if (b) { let eb = svElement(b.k); if (!eb || eb.nextElementSibling !== ea) { if (eb) eb.remove(); eb = svKort(b); ea.before(eb); } eb.classList.add('nast'); eb.inert = true; }
  if (ea) { ea.classList.remove('nast'); ea.inert = false; }
  else {
    const e = document.createElement('div'); e.className = 'svtom' + (SV.fel || SV.slut ? '' : ' vantar');
    e.innerHTML = SV.fel ? felruta(SV.fel) + '<div class="knappar"><button class="knapp" data-gor="svigen">Försök igen</button></div>'
      : SV.slut ? '<div class="tom"><b>Inga fler förslag</b>Ändra filtret, eller börja om med dem du svajpade bort.</div><div class="knappar"><button class="knapp pri" data-gor="svfilter">Ändra filter</button><button class="knapp" data-gor="svborjaom">Börja om</button></div>' : '<span class="dold">Letar förslag</span>';
    r.prepend(e);
  }
  for (const x of [a, b]) if (x) svDetaljer(x);
  if (SV.ko[2] && SV.ko[2].t.poster_path) new Image().src = bild(SV.ko[2].t.poster_path, 'w780');
  for (const x of document.querySelectorAll('[data-svajpa]')) x.disabled = !a;
  $('svangra').hidden = !SV.forra.length; $('svnu').textContent = a ? titelAv(a.t) : SV.slut ? 'Inga fler förslag' : '';
  if (SV.ko.length < 5) svHamta();
}
function svajpa(vad) {
  const x = SV && SV.ko[0], e = x && svElement(x.k); if (!e) return;
  if (vad === 'ja') spara(x.k, true); else if (vad === 'nej') svSattNej(x.k, true);
  SV.forra.push({ x, vad }); SV.ko.shift();
  e.classList.remove('dras'); e.classList.add('ut'); e.inert = true;
  e.style.setProperty('--' + vad, 1); void e.offsetWidth;
  e.style.transform = vad === 'sett' ? 'translateY(-110%)' : 'translateX(' + (vad === 'ja' ? 130 : -130) + '%) rotate(' + (vad === 'ja' ? 14 : -14) + 'deg)';
  setTimeout(() => e.remove(), 320); svRita();
}
function svAngra() {
  const f = SV.forra.pop(); if (!f) return; const { x, vad } = f;
  if (vad === 'ja') spara(x.k, false); else if (vad === 'nej') svSattNej(x.k, false); else { sattBetyg(x.k, 0); ritaVem(); }
  SV.ko.unshift(x); svRita();
}
/* Fingret. Uppåt och nedåt rullar texten som vanligt. */
let svDrag = null, svDrogs = 0;
document.addEventListener('pointerdown', (e) => {
  const k = !e.button && e.isPrimary && e.target.closest && e.target.closest('.svc:not(.ut):not(.nast)'); if (!k) return;
  svDrag = { e:k, id:e.pointerId, x:e.clientX, y:e.clientY, pa:false, spar:[[e.timeStamp, e.clientX]] };
});
document.addEventListener('pointermove', (e) => {
  const d = svDrag; if (!d || e.pointerId !== d.id) return;
  const dx = e.clientX - d.x;
  if (!d.pa) { if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(e.clientY - d.y)) return; d.pa = true; d.e.classList.add('dras'); try { d.e.setPointerCapture(d.id); } catch (x) {} }
  d.spar = [...d.spar.filter((x) => e.timeStamp - x[0] < 110), [e.timeStamp, e.clientX]];
  d.e.style.transform = 'translateX(' + dx + 'px) rotate(' + dx / 26 + 'deg)';
  d.e.style.setProperty('--ja', Math.min(1, Math.max(0, dx / 100))); d.e.style.setProperty('--nej', Math.min(1, Math.max(0, -dx / 100)));
});
for (const h of ['pointerup', 'pointercancel']) document.addEventListener(h, (e) => {
  const d = svDrag; if (!d || e.pointerId !== d.id) return; svDrag = null; if (!d.pa) return;
  svDrogs = Date.now(); d.e.classList.remove('dras');
  const dx = e.clientX - d.x, [t0, x0] = d.spar[0], fart = (e.clientX - x0) / Math.max(16, e.timeStamp - t0);
  /* Långt nog, eller en snabb knyck åt samma håll. */
  if (h === 'pointerup' && d.e.isConnected && (Math.abs(dx) > Math.min(130, d.e.clientWidth * .3) || (Math.abs(dx) > 30 && Math.abs(fart) > .35 && fart * dx > 0))) { svajpa(dx > 0 ? 'ja' : 'nej'); return; }
  d.e.style.transform = ''; d.e.style.removeProperty('--ja'); d.e.style.removeProperty('--nej');
});
/* Ett drag är inget tryck. Ett tryck på kortet visar hela texten. */
document.addEventListener('click', (e) => {
  const k = e.target.closest && e.target.closest('.svc'); if (!k) return;
  if (Date.now() - svDrogs < 80) { e.preventDefault(); e.stopPropagation(); return; }
  if (!e.target.closest('a,button')) k.classList.toggle('oppen');
}, true);
document.addEventListener('keydown', (e) => {
  if (location.hash !== '#svajpa' || document.querySelector('dialog[open]') || e.repeat) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); svajpa(e.key === 'ArrowRight' ? 'ja' : 'nej'); }
});

/* ===================== Sök och filtrera =====================
   Bakom förstoringsglaset. Utan text visas filtren för utbudet. När man skriver
   visas träffarna i stället, med egna val ovanför: TMDB:s textsökning kan inte
   filtrera, så träffarna sållas här. */
function visaSok() {
  topp(TVLAGE ? 'Filter' : 'Sök och filtrera', true);
  if ($('sok').value !== SOKT) $('sok').value = SOKT;
  $('sokrensa').hidden = !SOKT;
  if (SOKT) sokNu(SOKT); else visaFilter();
}
const SOKTOMT = () => ({ typ:'', genre:'', betyg:'', ar:'' });
let SOKF = SOKTOMT(), sokTid = 0;
function sokRad() {
  return '<div class="chips filterrad">' + sortVal('sok', SOKSORT, SOKVAL) + valChip('sokf:typ', SOKF.typ, SEDDTYP, 'Film eller serie')
    + valChip('sokf:genre', SOKF.genre, [['', 'Alla genrer'], ...GENRER.map((g) => [g[0], g[1]])], 'Genre')
    + valChip('sokf:betyg', SOKF.betyg, BETYGVAL(), 'Lägsta betyg') + valChip('sokf:ar', SOKF.ar, ARVAL, 'Årtal')
    + (Object.values(SOKF).some(Boolean) ? rensaChip('sokfrensa') : '') + '</div>';
}
async function sokTraffar(q) {
  const hamtaSida = (n) => tmdb('search/multi', { query:q, language:'sv-SE', include_adult:'false', page:n });
  const j = await hamtaSida(1), pa = Object.values(SOKF).some(Boolean), alla = [j];
  /* Med ett filter räcker sällan de första tjugo. */
  if (pa) alla.push(...await Promise.all([2, 3].filter((n) => n <= (j.total_pages || 1)).map(hamtaSida)));
  const fore = new Set();
  let l = alla.flatMap((x) => x.results || []).filter((t) => t.media_type === 'movie' || t.media_type === 'tv').map((t) => ({ t, typ:t.media_type }))
    .filter((x) => !fore.has(x.typ + x.t.id) && fore.add(x.typ + x.t.id));
  l = l.filter((x) => (!SOKF.typ || x.typ === SOKF.typ) && (!SOKF.genre || harGenre(x, SOKF.genre)) && (!SOKF.ar || inomAr(x.t, SOKF.ar)));
  if (SOKF.betyg) { const ok = await Promise.all(l.map((x) => overBetyg(x.typ, x.t, Number(SOKF.betyg)))); l = l.filter((x, i) => ok[i]); }
  return sortera(l, SOKSORT);
}
const sokMarke = (q) => JSON.stringify([q, SOKF, SOKSORT]);
async function sokNu(q) {
  const jag = ++tur, x = $('sokval') ? $('sokval').firstChild.scrollLeft : 0;
  if (!$('traffar')) ovrig.innerHTML = '<div id="sokval"></div><div id="traffar"><div class="galler">' + vantar(9) + '</div></div>';
  $('sokval').innerHTML = sokRad(); $('sokval').firstChild.scrollLeft = x;
  let h;
  try {
    const l = await sokTraffar(q);
    h = l.length ? '<div class="galler">' + l.map((y) => kort(y.t, y.typ, SOKSORT === 'betyg')).join('') + '</div>'
      : '<div class="tom"><b>Inga träffar på ”' + esc(q) + '”</b>' + (Object.values(SOKF).some(Boolean) ? 'Prova att rensa valen ovanför.' : 'Prova originaltiteln eller färre ord.') + '</div>';
  } catch (e) { h = felruta(e, true); }
  if (jag !== tur || !$('traffar')) return;
  $('traffar').innerHTML = h; $('traffar').dataset.klar = sokMarke(q); bevaka($('traffar'));
}

/* Rutnät som fylls på medan man rullar. Används av Visa alla och av filtret. */
function galleri(rot, typ, krav, par, { salla, antal, betyg, valt } = {}) {
  /* Lever så länge den finns kvar, också medan man är inne på en titel (se LAMNADE). */
  const borta = () => !rot.isConnected && !lamnad(rot);
  rot.innerHTML = '<div class="galler" data-krav="' + esc(krav) + '">' + vantar(12) + '</div><div style="height:60px"></div>';
  const ruta = rot.firstChild, slut = rot.lastChild;
  let sida = 0, sidor = 1, haller = false, visade = 0, sallat = false; const sedda = new Set();
  /* Högst betyg med IMDb: TMDB kan bara ge sin egen ordning. Titlarna hålls därför
     kvar tills TMDB:s lista kommit ner till samma betyg, så att nästan alla hamnar
     rätt direkt. Den som ändå kommer sent läggs in på sin plats, men aldrig bland det som
     redan visats: då skulle allt hoppa medan man tittar. */
  const iOrdning = betyg && sortImdb();
  let ko = [], visad = [];
  const laggIn = (l) => {
    visad = visad.filter((y) => ruta.contains(y.el));
    let golv = visad.length; while (golv && visad[golv - 1].el.getBoundingClientRect().top > innerHeight + 40) golv--;
    for (const x of l) laggEn(x, golv);
  };
  const laggEn = (x, golv) => {
    let i = visad.length; while (i > golv && visad[i - 1].b < x.b) i--;
    const m = document.createElement('template'); m.innerHTML = kort(x.t, typ, true); x.el = m.content.firstChild;
    ruta.insertBefore(x.el, visad[i] ? visad[i].el : null); visad.splice(i, 0, x);
  };
  const inget = () => { rot.innerHTML = '<div class="tom"><b>Inget hittades</b>' + (antal || valt ? 'Ta bort ett filter eller välj Allt bland tjänsterna.' : 'Filmdatabasen har inga titlar för det här valet just nu.') + '</div>'; if (antal) antal.textContent = ''; };
  const mer = async () => {
    if (haller || sida >= sidor || borta()) return; haller = true;
    try {
      const j = await urval(typ, krav, par, sida + 1); if (borta()) return;
      let l = (j.results || []).filter((t) => !sedda.has(t.id) && sedda.add(t.id));
      if (salla) { const ok = await Promise.all(l.map(salla)); if (borta()) return; l = l.filter((t, i) => ok[i]); }
      /* Det som är dolt, eller inte finns på den valda tjänsten, tas bort innan det visas, inte när man rullat dit. */
      const fore = l.length; l = await utanFel(l, typ, krav); if (borta()) return; if (l.length < fore) sallat = true;
      sida++; sidor = Math.min(j.total_pages || 1, 25);
      let nya = l;
      if (iOrdning) {
        const b = await Promise.all(l.map((t) => betygFor(typ, t))); if (borta()) return;
        ko.push(...l.map((t, i) => ({ t, b:b[i] })));
        const rad = j.results || [], ner = sida >= sidor ? -1 : rad.length ? rad[rad.length - 1].vote_average + 0.1 : 99;
        nya = ko.filter((x) => x.b >= ner).sort((a, b) => b.b - a.b); ko = ko.filter((x) => x.b < ner);
        /* Den första skärmen visas i ett svep, för sedan flyttas inget på den. */
        if (!visade && nya.length < 18 && sida < sidor && sida < 5) { ko.push(...nya); nya = []; }
      }
      /* Platshållarna står kvar tills det finns något att visa – med ett strängt betyg kan de första sidorna vara tomma. */
      if (!visade && nya.length) { ruta.innerHTML = ''; if (antal) antal.textContent = antalText(j, typ, krav, sallat); }
      visade += nya.length;
      if (iOrdning) laggIn(nya); else ruta.insertAdjacentHTML('beforeend', nya.map((t) => kort(t, typ, betyg)).join(''));
      bevaka(ruta);
      if (!visade && sida >= sidor) inget();
    } catch (e) {
      if (borta()) return;
      sidor = sida; HEMMARKE = '';
      if (!visade) { if (antal) antal.textContent = ''; rot.innerHTML = felruta(e, true); } else slut.innerHTML = '<p class="tom" style="padding-top:10px">' + esc(e.message) + '</p>';
    }
    haller = false;
    /* Syns inte listan just nu fortsätter den när den visas igen. */
    if (!borta() && slut.offsetParent && sida < sidor && (!visade || slut.getBoundingClientRect().top < innerHeight + 500)) mer();
  };
  new IntersectionObserver((x) => { if (x[0].isIntersecting) mer(); }, { rootMargin:'500px' }).observe(slut);
  mer();
}
/* Antalet är säkert bara när TMDB har gjort hela urvalet. */
function antalText(j, typ, krav, sallat) {
  if (sallat || OSAKER(typ, krav) || barnSallas(typ) || imdbSallas()) return typ === 'tv' ? 'Serier' : 'Filmer';
  const n = j.total_results || 0, en = n === 1;
  return n ? n.toLocaleString('sv-SE') + (typ === 'tv' ? (en ? ' serie' : ' serier') : (en ? ' film' : ' filmer')) : '';
}
const ALLAVAL = {};   // egen ordning, genre och lägsta betyg per Visa alla-sida, så länge appen är öppen
/* Raderna som inte kommer från en sökning hos TMDB. */
async function visaEgen(k) {
  const jag = ++tur; topp(EGNARADER[k][0], true); ovrig.innerHTML = '<div class="galler">' + vantar(12) + '</div>';
  let l; try { await utbud(); l = await EGNARADER[k][1](TYP, 0); } catch (e) { if (jag === tur) ovrig.innerHTML = felruta(e, true); return; }
  if (jag !== tur) return;
  const text = k === 'serier' ? '' : '<p class="antal">' + (k === 'vecka' ? 'Det senaste först' : 'Det som försvinner först ligger först') + (KALLA === 'allt' || KALLA === 'mina' ? '' : ' · ' + esc(tjNamn(KALLA))) + '</p>';
  ovrig.innerHTML = l.length ? text + '<div class="galler">' + l.join('') + '</div>' : '<div class="tom"><b>Inget just nu</b>Listan hämtas på nytt varje morgon.</div>'; bevaka(ovrig);
}
function visaAlla(k) {
  if (EGNARADER[k]) { visaEgen(k); return; }
  ++tur; const rad = RADER[TYP].find((r) => r[0] === k); if (!rad) { location.hash = ''; return; }
  topp(rad[1], true);
  const par = rad[2](), egen = k === 'betyg' ? 'betyg' : k === 'nya' ? 'nyast' : '', v = ALLAVAL[TYP + k] || (ALLAVAL[TYP + k] = { sort:'', genre:'', betyg:'' }), sort = v.sort === 'popular' ? '' : v.sort || egen;
  /* "Högst betyg" i en annan ordning ska fortfarande bara ha filmer med högt betyg. */
  if (k === 'betyg' && sort !== egen) par['vote_average.gte'] = 7.5;
  const typ = TYP, fast = String(par.with_genres || ''), grans = Number(v.betyg) || 0, valt = !!(v.genre || v.betyg), x = ovrig.querySelector('.filterrad') ? ovrig.querySelector('.filterrad').scrollLeft : 0;
  if (v.genre) par.with_genres = [fast, gId(GENRER.find((g) => g[0] === v.genre), typ)].filter(Boolean).join(',');
  if (grans) betygPar(par, grans);
  ovrig.innerHTML = '<div class="chips filterrad">' + sortVal('alla:' + k, sort)
    + valChip('allag:' + k, v.genre, [['', 'Alla genrer'], ...GENRER.filter((g) => gId(g, typ) && String(gId(g, typ)) !== fast).map((g) => [g[0], g[1]])], 'Genre')
    + valChip('allab:' + k, v.betyg, BETYGVAL(), 'Lägsta betyg') + (valt ? rensaChip('allarensa') : '') + '</div><div></div>';
  ovrig.firstChild.scrollLeft = x;
  galleri(ovrig.lastChild, typ, KALLA, sort === egen ? par : sortPar(par, sort, typ, valt), { betyg:sort === 'betyg', valt, salla:grans && harImdb() ? (t) => overBetyg(typ, t, grans) : null });
}

/* Sortering och Filter står fast till höger om tjänsterna. Alla andra val, också Hyr & Köp,
   görs i filtervyn. Det som är valt där står på en rad ovanför listan. */
const valda = () => [...(KALLA === 'hyr' ? ['Hyr & Köp'] : []), ...aktiva(TYP).map((x) => x[2])];
function hemKnappar() {
  const n = valda().length;
  return '<div class="hemval"><button class="chip' + (n ? ' vald' : '') + '" data-gor="filter" aria-label="Filter' + (n ? ', ' + n + ' val gjorda' : '') + '">' + IK.filter + '<span>Filter</span>' + (n ? '<em>' + n + '</em>' : '') + '</button>' + sortVal('hem', F.sort) + '</div>';
}
/* Bara märkena ändras – sidan ritas inte om, så att man står kvar där man är. */
let markTid = 0;
function filterMarken() {
  for (const x of ovrig.querySelectorAll('[data-f]')) { const [f, v] = x.dataset.f.split(':'); x.setAttribute('aria-pressed', filterVald(f, v)); }
  betygVisa(); clearTimeout(markTid); markTid = setTimeout(raknaFilter, 250);
}
/* Slår av eller på ett val. Genrerna är flerval, i "Vad ska vi se?" även teman, resten ett i taget. */
function valjFilter(s) {
  const i = s.indexOf(':'), f = s.slice(0, i), v = s.slice(i + 1);
  const F = filterNu();
  if (Array.isArray(F[f])) F[f] = F[f].includes(v) ? F[f].filter((x) => x !== v) : [...F[f], v];
  else F[f] = F[f] === v ? '' : v;
  /* Samma sak kan inte både vara vald och bortvald: det senaste trycket gäller. */
  if (f === 'utan' && F.utan.includes(v)) { if (v === 'barn') F.barn = ''; else F.genrer = F.genrer.filter((x) => x !== v); }
  if ((f === 'genrer' && F.genrer.includes(v)) || (f === 'barn' && F.barn)) F.utan = F.utan.filter((x) => x !== (f === 'barn' ? 'barn' : v));
  if (paSlFilter()) { slSparaUtan(); slGlom(); } else sparaUtan();
}
const filterVald = (f, v) => { const F = filterNu(); return Array.isArray(F[f]) ? F[f].includes(v) : (f === 'barn' && typNu() === 'tv' ? !!F.barn : F[f] === v); };
/* En grupp med val. Används av filtret och av filtret i "Vad ska vi se?". */
const fgrupp = (namn, f, l, not) => '<fieldset class="fgrupp"><legend>' + namn + '</legend>' + (not ? '<p>' + not + '</p>' : '') + '<div class="fval">'
  + l.map((x) => '<button class="chip" data-f="' + f + ':' + x[0] + '" aria-pressed="' + filterVald(f, x[0]) + '">' + esc(x[1]) + '</button>').join('') + '</div></fieldset>';
const barnGrupp = (film) => fgrupp('Passar för', 'barn', film ? BARN : [[filterNu().barn || 'barn7', 'Barn och familj']], film ? 'Familjefilmer med svensk åldersgräns. Filmer som saknar åldersgräns visas inte.' : '');
const merGrupp = () => fgrupp('Mer', 'sprak', [['sv', 'På svenska']]);
function visaFilter() {
  ++tur; HEMMARKE = '';
  const film = TYP === 'movie', kalla = (k, t) => '<button class="chip" data-kalla="' + esc(k) + '" aria-pressed="' + (KALLA === k) + '">' + esc(t) + '</button>';
  ovrig.innerHTML = '<div class="seg" role="group" aria-label="Film eller serie"><button data-typ="movie" aria-pressed="' + film + '">Filmer</button><button data-typ="tv" aria-pressed="' + !film + '">Serier</button></div><div class="filtersida">'
    + (UTBUD ? '<fieldset class="fgrupp"><legend>Finns på</legend><div class="fval">' + kalla('allt', 'Allt') + (mina().length ? kalla('mina', 'Mina tjänster') : '') + kalla('hyr', 'Hyr & Köp') + mina().filter((k) => UTBUD[k]).map((k) => kalla(k, tjNamn(k))).join('') + '</div></fieldset>' : '')
    + fgrupp('Tema', 'tema', TEMAN)
    + barnGrupp(film)
    + fgrupp('Genre', 'genrer', GENRER.filter((g) => gId(g, TYP)), 'Välj flera för att smalna av.')
    + fgrupp('Ta inte med', 'utan', UTAN.filter((x) => gId(x, TYP)), 'Gäller också startsidans rader. Det du väljer bort är kvar nästa gång.')
    + (film ? fgrupp('Längd', 'langd', LANGD) : '') + fgrupp('Årtal', 'ar', AR)
    + betygGrupp()
    + merGrupp()
    + fgrupp('Sortera', 'sort', SORT) + '</div>'
    + '<div class="fot"><button class="knapp" data-gor="filterrensa">Rensa</button><button class="knapp pri" data-gor="filterklar" id="fklar">Visa</button></div>';
  raknaFilter();
}
/* Lägsta betyg: reglage i steg om 0,1, med knappar för den som vill träffa exakt. */
const BMIN = 5, BMAX = 9.5;
function betygGrupp() {
  return '<fieldset class="fgrupp"><legend>' + (harImdb() ? 'Lägsta betyg på IMDb' : 'Lägsta betyg') + '</legend>'
    + (harImdb() ? '' : '<p>Betygen kommer från TMDB. <a class="lank" style="min-height:0;font-size:inherit" href="#installningar" data-ins="imdbnyckel">Lägg in en nyckel för IMDb</a></p>')
    + '<output class="btal" id="btal" for="breg"></output><div class="breg"><button class="rund" data-steg="-1" aria-label="Sänk gränsen">' + IK.nej + '</button>'
    + '<input type="range" id="breg" min="' + BMIN + '" max="' + BMAX + '" step="0.1" value="' + (filterNu().betyg || BMIN) + '" aria-label="Lägsta betyg">'
    + '<button class="rund" data-steg="1" aria-label="Höj gränsen">' + IK.plus + '</button></div>'
    + '<div class="fval">' + ['6', '7', '7.5', '8', '8.5'].map((b) => '<button class="chip" data-f="betyg:' + b + '" aria-pressed="' + filterVald('betyg', b) + '">' + b.replace('.', ',') + '+</button>').join('') + '</div></fieldset>';
}
function betygVisa() {
  if (!$('breg')) return;
  $('btal').textContent = filterNu().betyg ? betygText(filterNu().betyg) + ' eller mer' : 'Alla betyg';
  $('breg').value = filterNu().betyg || BMIN;
  $('breg').setAttribute('aria-valuetext', $('btal').textContent);
  $('breg').style.setProperty('--del', (($('breg').value - BMIN) / (BMAX - BMIN)) * 100 + '%');
}
function betygSatt(n) { const v = Math.round(Math.min(BMAX, Math.max(BMIN, n)) * 10) / 10; filterNu().betyg = v <= BMIN ? '' : String(v); if (paSlFilter()) slGlom(); }
/* Knappen visar hur många träffar valen ger, innan man går tillbaka. */
let raknTur = 0;
async function raknaFilter() {
  betygVisa();
  const jag = ++raknTur, k = $('fklar'); if (!k) return;
  k.textContent = 'Visa ' + (TYP === 'tv' ? 'serier' : 'filmer');
  if (OSAKER(TYP, KALLA) || barnSallas(TYP) || imdbSallas()) return;
  try { const j = await upptack(TYP, KALLA, utanBort(TYP, filterPar(TYP))); if (jag === raknTur && $('fklar')) $('fklar').textContent = j.total_results ? 'Visa ' + antalText(j, TYP, KALLA).toLowerCase() : 'Inga träffar'; } catch (e) {}
}

/* Min lista sparar bara typ och id ("m603", "t1399") – resten hämtas. */
let LISTSORT = '', SOKSORT = '';
const LISTVAL = [['', 'Senast sparad'], ...SORT.slice(1)], SOKVAL = [['', 'Bäst träff'], ...SORT.slice(1)];
let LF = SOKTOMT(), listTitlar = [], listSaknas = 0, listTur = 0;
/* Bakom bokmärket: det man sparat för att se, och det man har sett. */
const FLIKAR = [['#minlista', 'Sparade'], ['#tipslistan', 'Tips'], ['#sedda', 'Sedda']];
const listflikar = () => TVLAGE ? '' : '<div class="seg listseg" role="group" aria-label="Vilken lista">' + FLIKAR.map((x) => { const n = x[0] === '#tipslistan' && tipsTill(jagId(), 'lista').length; return '<button data-lista="' + x[0] + '" aria-pressed="' + (location.hash === x[0]) + '">' + x[1] + (n === false ? '' : '<em>' + (n || '') + '</em>') + '</button>'; }).join('') + '</div>';
const flikTal = () => { const e = ovrig.querySelector('[data-lista="#tipslistan"] em'); if (e) e.textContent = tipsTill(jagId(), 'lista').length || ''; };
function gemensamt() {
  const n = gemensamma().length;
  return n && jagId() && kanValja() ? '<div class="utannamn lost"><p>' + (n === 1 ? 'En titel är sparad' : n + ' titlar är sparade') + ' från när listan var gemensam. Är ' + (n === 1 ? 'den din?' : 'de dina?') + '</p><button class="knapp" data-gor="taoverlista">' + (n === 1 ? 'Ja, den är min' : 'Ja, de är mina') + '</button></div>' : '';
}
async function visaLista() {
  const jag = ++tur, l = listan(); topp('Min lista', true);
  if (!jagId()) { ovrig.innerHTML = listflikar() + '<section class="kort">' + vemVal() + '</section>'; return; }
  if (!l.length) { markSlut(); ovrig.innerHTML = listflikar() + gemensamt() + '<div class="tom"><b>Din lista är tom</b>Tryck på bokmärket på en film eller serie för att spara den här.</div>'; return; }
  /* Visas listan redan byts den ut först när den nya är klar, så att man inte tappar platsen. */
  const gem = gemensamt(); if (!$('listval') || ovrig.querySelector('.vantar') || !ovrig.querySelector('.lost') !== !gem) ovrig.innerHTML = listflikar() + gem + '<div class="chips filterrad" id="listval"></div><p class="antal antalm"><span id="listantal" role="status"></span>' + (TVLAGE ? '' : '<button class="lank" data-gor="markera" id="markera">Markera</button>') + '</p><div id="alla"><div class="galler">' + vantar(Math.min(12, l.length)) + '</div></div>';
  const x = await Promise.all(l.map((s) => { const typ = s[0] === 't' ? 'tv' : 'movie';
    return tmdb(typ + '/' + s.slice(1), { language:'sv-SE' }).then((t) => ({ t:{ ...t, genre_ids:t.genre_ids || (t.genres || []).map((g) => g.id) }, typ }), () => null); }));
  if (jag !== tur) return;
  listTitlar = x.filter(Boolean);
  if (!listTitlar.length) { ovrig.innerHTML = felruta(new Fel('nat', 'Filmdatabasen svarar inte.'), true); return; }
  listSaknas = l.length - listTitlar.length; flikTal(); ritaLista();
}
/* Flera titlar i Sparade markeras och delas på en gång. MARK är de markerade, i den ordning man tryckte, eller null.
   Bakåt avslutar markeringen, så den får ett eget steg i historiken. */
let MARK = null;
function markStart(k) {
  if (TVLAGE || MARK || !$('alla') || !listTitlar.length) return;
  MARK = k ? [k] : []; history.pushState(null, '', location.href); markVisa();
}
function markSlut(bakat) { if (!MARK) return; MARK = null; markVisa(); if (!bakat) history.back(); }
addEventListener('popstate', () => { if (MARK) markSlut(true); });
function markVaxla(k) {
  if (!MARK.includes(k) && MARK.length >= TIPSGANG) { toast('Högst ' + TIPSGANG + ' titlar åt gången'); return; }
  MARK = MARK.includes(k) ? MARK.filter((x) => x !== k) : [...MARK, k]; markVisa();
}
const markNyckel = (e) => { const [typ, id] = e.dataset.dom.split('/'); return typ[0] + id; };
function markVisa() {
  if (MARK) { const finns = new Set(listan()); MARK = MARK.filter((k) => finns.has(k)); }
  ovrig.classList.toggle('markerar', !!MARK); const knapp = $('markera'); if (knapp) knapp.textContent = MARK ? 'Avbryt' : 'Markera';
  for (const e of ovrig.querySelectorAll('#alla .tit')) { if (MARK) { e.setAttribute('role', 'checkbox'); e.setAttribute('aria-checked', MARK.includes(markNyckel(e))); } else { e.removeAttribute('role'); e.removeAttribute('aria-checked'); } }
  let f = $('markfot'); if (!MARK) { if (f) f.remove(); return; }
  if (!f) { f = document.createElement('div'); f.id = 'markfot'; f.className = 'fot'; f.innerHTML = '<button class="knapp pri" data-gor="markdela"></button>'; ovrig.append(f); }
  f.firstChild.disabled = !MARK.length; f.firstChild.innerHTML = MARK.length ? IK.dela + '<span>Dela ' + titlarText(MARK.map((k) => ({ k }))) + '</span>' : 'Tryck på det du vill dela';
}
function markDela() {
  const l = MARK.map((k) => listTitlar.find((x) => x.typ[0] + x.t.id === k)).filter(Boolean); if (l.length) oppnaTips(l);
}
/* Ett långt tryck på en affisch i Sparade börjar också markera. */
document.addEventListener('contextmenu', (e) => {
  const a = location.hash === '#minlista' && e.pointerType === 'touch' && e.target.closest('#alla .tit'); if (!a) return;
  e.preventDefault(); if (MARK) markVaxla(markNyckel(a)); else markStart(markNyckel(a));
});
/* Ritar bara om när något är ändrat. */
const RITAT = new WeakMap();
function bytUt(e, h) { if (RITAT.get(e) === h) return; RITAT.set(e, h); e.innerHTML = h; bevaka(e); }
/* Samma val som i Sedda. Betyget är det från IMDb eller TMDB, för man har inte sett titlarna själv än. */
async function ritaLista() {
  const jag = tur, denna = ++listTur, rad = $('listval'); if (!rad) return;
  const genrer = [['', 'Alla genrer'], ...GENRER.filter((g) => listTitlar.some((x) => harGenre(x, g[0]))).map((g) => [g[0], g[1]])];
  if (!genrer.some((g) => g[0] === LF.genre)) LF.genre = '';
  const pa = Object.values(LF).some(Boolean), x = rad.scrollLeft;
  rad.hidden = listTitlar.length < 2 && !pa;
  rad.innerHTML = sortVal('lista', LISTSORT, LISTVAL) + valChip('listf:typ', LF.typ, SEDDTYP, 'Film eller serie') + valChip('listf:genre', LF.genre, genrer, 'Genre')
    + valChip('listf:betyg', LF.betyg, BETYGVAL(), 'Lägsta betyg') + valChip('listf:ar', LF.ar, ARVAL, 'Årtal') + (pa ? rensaChip('listrensa') : '');
  rad.scrollLeft = x;
  let l = listTitlar.filter((y) => (!LF.typ || y.typ === LF.typ) && (!LF.genre || harGenre(y, LF.genre)) && (!LF.ar || inomAr(y.t, LF.ar)));
  let fel = null;
  try {
    if (LF.betyg || LISTSORT === 'betyg') $('listantal').textContent = 'Hämtar betygen…';
    if (LF.betyg) { const ok = await Promise.all(l.map((y) => overBetyg(y.typ, y.t, Number(LF.betyg)))); l = l.filter((y, i) => ok[i]); }
    l = await sortera(l, LISTSORT);
  } catch (e) { fel = e; }
  if (jag !== tur || denna !== listTur) return;
  if (fel) { $('listantal').textContent = ''; bytUt($('alla'), felruta(fel, true)); return; }
  $('listantal').textContent = (pa ? l.length + ' av ' : '') + listTitlar.length + (listTitlar.length === 1 ? ' titel' : ' titlar') + (listSaknas > 0 ? ', ' + listSaknas + ' gick inte att hämta just nu' : '');
  bytUt($('alla'), l.length ? '<div class="galler">' + l.map((y) => kort(y.t, y.typ, LISTSORT === 'betyg')).join('') + '</div>'
    : '<div class="tom"><b>Inget passar valen</b><div class="knappar"><button class="knapp" data-gor="listrensa">Rensa valen</button></div></div>');
  if ($('markera')) $('markera').hidden = !l.length && !MARK; markVisa();
}

/* ===================== Sedda ===================== */
/* Filtreras på enheten, eftersom TMDB inte vet vad man har sett. Det som behövs
   om varje titel sparas därför här i 30 dygn, så att listan öppnas direkt. */
const SEDDINFO = 'film_seddinfo_v1', DEMOINFO = {};
const infoAv = (t) => ({ id:t.id, title:titelAv(t), release_date:datumAv(t), poster_path:t.poster_path || '', genre_ids:t.genre_ids || (t.genres || []).map((g) => g.id), vote_average:t.vote_average || 0, vote_count:t.vote_count || 0, original_language:t.original_language || '' });
function sparaInfo(nya) {
  if (DEMO) { Object.assign(DEMOINFO, nya); return; }
  const l = lsGet(SEDDINFO, {}) || {}, kvar = new Set(seddaNycklar());
  for (const k of Object.keys(nya)) l[k] = { d:dagNr(), t:nya[k] };
  for (const k of Object.keys(l)) if (!kvar.has(k)) delete l[k];
  lsSet(SEDDINFO, l);
}
async function seddaTitlar() {
  const har = DEMO ? {} : lsGet(SEDDINFO, {}) || {}, nya = {};
  const l = await Promise.all(seddaNycklar().map(async (k) => {
    const typ = k[0] === 't' ? 'tv' : 'movie', x = har[k];
    let t = x && dagNr() - x.d < 30 ? x.t : null;
    if (!t) try { t = nya[k] = infoAv(await tmdb(typ + '/' + k.slice(1), { language:'sv-SE' })); } catch (e) { t = x ? x.t : null; }
    return { k, typ, t };
  }));
  if (Object.keys(nya).length) sparaInfo(nya);
  return l;
}
const SEDDSORT = () => [['', 'Senast sedda'], ['mitt', 'Högst betyg'], ['mittlagt', 'Lägst betyg'], ['betyg', harImdb() ? 'Högst på IMDb' : 'Högst på TMDB'], ...SORT.slice(2), ['titel', 'A till Ö']];
const SEDDTYP = [['', 'Film och serier'], ['movie', 'Filmer'], ['tv', 'Serier']];
const SEDDBETYG = [['', 'Alla betyg'], ...[10, 9, 8, 7, 6, 5].map((n) => [String(n), n === 10 ? 'Betyg 10' : 'Betyg ' + n + ' och uppåt']), ['lagt', 'Betyg under 5']];
const SEDDVEM = () => { const jag = TVLAGE ? '' : jagId(), andra = personer().filter((p) => p.id !== jag).map((p) => [p.id, p.namn + ' har sett']);
  return jag ? [['', 'Jag har sett'], ...andra, ...(andra.length || antalAv(UTANNAMN) ? [['inte', 'Andra har sett, inte jag'], ['alla', 'Alla']] : [])] : [['', 'Alla'], ...andra]; };
/* Betyget som gäller i listan, efter vem man valt. Null = titeln hör inte dit. */
function seddS(k) {
  const v = SF.vem, mitt = mittAv(k);
  if (v === 'inte') return mitt ? null : andrasAv(k)[0] || null;
  if (v === 'alla' || (!v && (TVLAGE || !jagId()))) return mitt || andrasAv(k)[0] || null;
  return v ? betygAv(k, v) : mitt;
}
const SEDDTOMT = () => ({ vem:'', typ:'', genre:'', betyg:'', ar:'' });
let SF = SEDDTOMT(), SEDDORDN = '', seddLista = [], seddTur = 0;
function seddPassar(x) {
  if (SF.typ && x.typ !== SF.typ) return false;
  if (SF.genre && !harGenre(x, SF.genre)) return false;
  if (SF.betyg && !(SF.betyg === 'lagt' ? x.s.b < 5 : x.s.b >= Number(SF.betyg))) return false;
  return !SF.ar || inomAr(x.t, SF.ar);
}
async function seddSortera(l) {
  const s = SEDDORDN, nyast = (a, b) => b.s.t - a.s.t;
  l = l.slice().sort(nyast);
  if (s === 'mitt') return l.sort((a, b) => b.s.b - a.s.b);
  if (s === 'mittlagt') return l.sort((a, b) => a.s.b - b.s.b);
  if (s === 'titel') return l.sort((a, b) => titelAv(a.t).localeCompare(titelAv(b.t), 'sv'));
  return sortera(l, s);
}
const seddVal = (f, alla) => valChip('sedda:' + f, SF[f], alla, { vem:'Vem som har sett', typ:'Film eller serie', genre:'Genre', betyg:'Betyg', ar:'Årtal' }[f]);
async function visaSedda() {
  const jag = ++tur, n = seddaNycklar().length; topp(TVLAGE ? 'Allas betyg' : 'Min lista', true);
  if (!n) { ovrig.innerHTML = listflikar() + '<div class="tom"><b>Inget sett än</b>Öppna en film eller serie du har sett och sätt ett betyg, så hamnar den här.</div>'; return; }
  if (!$('seddval') || ovrig.querySelector('.vantar')) ovrig.innerHTML = listflikar() + '<div class="chips filterrad" id="seddval"></div><p class="antal"><span id="seddantal" role="status"></span>. ' + sparRad() + '</p><div id="seddagare">' + utanNamn() + '</div><div id="seddrot"><div class="galler">' + vantar(Math.min(12, n)) + '</div></div>';
  const l = await seddaTitlar(); if (jag !== tur) return;
  seddLista = l.filter((x) => x.t); if ($('seddagare')) $('seddagare').innerHTML = utanNamn();
  if (!seddLista.length) { ovrig.innerHTML = listflikar() + felruta(new Fel('nat', 'Filmdatabasen svarar inte.'), true); return; }
  flikTal(); ritaSedda();
}
async function ritaSedda() {
  const jag = tur, denna = ++seddTur, saknas = seddaNycklar().length - seddLista.length, vem = SEDDVEM();
  if (!vem.some((v) => v[0] === SF.vem)) SF.vem = '';
  const bas = seddLista.map((x) => ({ ...x, s:seddS(x.k) })).filter((x) => x.s);
  /* Bara genrer som finns i listan går att välja. */
  const genrer = [['', 'Alla genrer'], ...GENRER.filter((g) => bas.some((x) => harGenre(x, g[0]))).map((g) => [g[0], g[1]])];
  if (!genrer.some((g) => g[0] === SF.genre)) SF.genre = '';
  const pa = !!(SF.typ || SF.genre || SF.betyg || SF.ar), x = $('seddval').scrollLeft;
  $('seddval').innerHTML = sortVal('sedda', SEDDORDN, SEDDSORT()) + (vem.length > 1 ? seddVal('vem', vem) : '') + seddVal('typ', SEDDTYP) + seddVal('genre', genrer) + seddVal('betyg', SEDDBETYG) + seddVal('ar', ARVAL)
    + (pa || SF.vem ? rensaChip('seddrensa') : '');
  $('seddval').scrollLeft = x;
  const urv = bas.filter(seddPassar), l = await seddSortera(urv); if (jag !== tur || denna !== seddTur) return;
  $('seddantal').textContent = (pa ? urv.length + ' av ' : '') + bas.length + (bas.length === 1 ? ' titel' : ' titlar') + (saknas > 0 ? ', ' + saknas + ' gick inte att hämta just nu' : '');
  bytUt($('seddrot'), l.length ? '<div class="galler">' + l.map((y) => kort(y.t, y.typ, SEDDORDN === 'betyg', y.s.id)).join('') + '</div>'
    : !bas.length ? '<div class="tom"><b>Inget här än</b>' + (SF.vem ? 'Ingen titel passar det valet.' : 'Öppna en film eller serie du har sett och sätt ett betyg. Vad de andra har sett väljer du ovanför.') + '</div>'
    : '<div class="tom"><b>Inget passar valen</b><div class="knappar"><button class="knapp" data-gor="seddrensa">Rensa valen</button></div></div>');
}

/* ===================== Vem =====================
   Valet av person. Visas på titelsidan första gången man ska sätta betyg, när man
   trycker på Byt, och på sidan Inställningar. */
let byterJag = false;
function vemVal(avbryt) {
  const jag = jagId();
  if (!kanValja()) return Q.get('vagg') === '1' ? '<h3>Gemensam skärm</h3><p>Betyg och listor sköter var och en i sin egen telefon.</p>'
    : '<h3>Inte kopplad till någon än</h3><p>Be ' + esc(agarNamn()) + ' om din egen länk och öppna den här, så får du egna betyg och en egen lista.</p>' + lankForm();
  return '<h3>Vem är du?</h3><p>Då får du egna betyg och en egen lista. De andra ser vilka betyg du har satt. Valet gäller den här enheten.</p>'
    + (personer().length ? '<div class="fval">' + personer().map((p) => '<button class="chip" data-vem="' + esc(p.id) + '" aria-pressed="' + (p.id === jag) + '">' + esc(p.namn) + '</button>').join('') + '</div>' : '')
    + '<form class="nyperson" data-person="ny"><label for="f-person">' + (personer().length ? 'Någon annan' : 'Ditt namn') + '</label><div><input class="t" id="f-person" maxlength="20" autocomplete="off" enterkeyhint="done"><button class="knapp pri">Lägg till</button></div><p class="fel" role="alert" hidden></p></form>'
    + (avbryt ? '<button class="lank" data-gor="vemavbryt">Avbryt</button>' : '');
}
/* Betyg från tiden innan det fanns personer. */
function utanNamn() {
  const n = antalAv(UTANNAMN);
  return n && jagId() && kanValja() ? '<div class="utannamn"><p>' + (n === 1 ? 'Ett betyg saknar' : n + ' betyg saknar') + ' namn. Är ' + (n === 1 ? 'det ditt?' : 'de dina?') + '</p><button class="knapp" data-gor="taover">' + (n === 1 ? 'Ja, det är mitt' : 'Ja, de är mina') + '</button></div>' : '';
}
function vemKort() {
  const id = jagId();
  return (id && !kanValja() ? '<h3>Ditt namn</h3><p>De andra ser det vid dina betyg.</p>' : vemVal() + utanNamn()) + (id ? '<form class="nyperson" data-person="byt"><label for="f-namn">Ändra namnet ' + esc(namnPa(id)) + '</label><div><input class="t" id="f-namn" maxlength="20" autocomplete="off" value="' + esc(namnPa(id)) + '"><button class="knapp">Spara</button></div><p class="fel" role="alert" hidden></p></form>'
    + (!kanValja() || id === AGARE || antalAv(id) || listan().length ? '' : '<button class="lank" data-gor="bortperson">Ta bort ' + esc(namnPa(id)) + '</button>') : '');
}
/* Avsnittet om en själv på sidan Inställningar. Rubriken står på raden. */
function ritaVemkort() {
  const id = jagId(), h = vemKort();
  insSatt('vemkort', id ? namnPa(id) : kanValja() ? 'Ingen är vald' : '', h.replace(/^<h3>.*?<\/h3>/, ''), (/^<h3>(.*?)<\/h3>/.exec(h) || [])[1]);
}
function sparaPerson(form) {
  const inp = form.querySelector('input'), namn = inp.value.trim().replace(/\s+/g, ' '), fel = form.querySelector('.fel'), byt = form.dataset.person === 'byt', jag = jagId();
  const visa = (t) => { fel.textContent = t; fel.hidden = false; inp.focus(); };
  if (!namn) { visa('Skriv ett namn först.'); return; }
  const finns = personer().find((p) => p.namn.toLowerCase() === namn.toLowerCase());
  if (byt) {
    if (finns && finns.id !== jag) { visa('Det finns redan någon som heter ' + finns.namn + '.'); return; }
    andraSedda((l, nu) => { l['p.' + jag] = [namn, nu]; }); toast('Namnet är ändrat'); ritaVem(); return;
  }
  /* Finns namnet redan är det den personen, inte en till. */
  let id = finns && finns.id;
  if (!id) { id = Math.random().toString(36).slice(2, 8).padEnd(6, '0'); andraSedda((l, nu) => { l['p.' + id] = [namn, nu]; }); }
  bytTill(id);
}
/* Titeln man ville spara innan enheten visste vem man är. */
let skaSparas = '';
function bytTill(id) {
  const fore = radMina().join();
  valjJag(id); byterJag = andrarBetyg = false; SF.vem = '';
  const k = id && skaSparas; skaSparas = ''; if (k) spara(k, true);
  ritaVem(); ritaVagar(); if (radMina().join() !== fore) tjansterBytta(); ritaAvis();
  if (location.hash === '#minlista') visaLista(); else if (location.hash === '#tipslistan') visaTipslista();
  toast(!id ? 'Ingen är vald' : k ? 'Sparad i listan för ' + namnPa(id) : 'Du är ' + namnPa(id));
}
/* Startsidan ritas om när man går dit. Här ändras det som syns just nu. */
function tjansterBytta() {
  HEMMARKE = ''; if ($('tjknapp')) $('tjknapp').innerHTML = tjanstKnapp();
  for (const e of ovrig.querySelectorAll('[data-dom]')) { OGA.unobserve(e); OGA.observe(e); }
}
/* Allt som beror på vem man är och vad som är satt ritas om där det står. */
/* Betygen och bokmärkena på bilderna, även på startsidan som ligger kvar i bakgrunden. */
function ritaMarken() {
  const rita = (a, k) => { for (const m of a.querySelectorAll('.sedd,.sparm')) m.remove(); a.insertAdjacentHTML('beforeend', seddMarke(k) + sparMarke(k)); };
  for (const a of document.querySelectorAll('[data-dom] .affisch')) { const [typ, id] = a.parentElement.dataset.dom.split('/'); rita(a, typ[0] + id); }
  for (const a of document.querySelectorAll('[data-hero]')) rita(a, a.dataset.hero);
}
function ritaVem() {
  /* Under fingret ritas inget om. Det görs när man släpper. */
  if ($('mittbetyg') && titelInfo && drar === null) {
    const f = document.activeElement, pa = f && $('mittbetyg').contains(f) ? (f.classList.contains('skala') ? '.skala' : '') : '';
    $('mittbetyg').innerHTML = betygRad(titelInfo.k); ritaSkala();
    const e = pa && $('mittbetyg').querySelector(pa); if (e) e.focus({ preventScroll:true });
  }
  ritaVemkort();
  for (const e of document.querySelectorAll('.svc')) e.querySelector('.svv').innerHTML = svVem(e.dataset.k);
  if (!hem.hidden) rensaHero();
  if (UTBUD && document.querySelector('#tjval .lista')) ritaTjval();
  for (const e of document.querySelectorAll('[data-spara]')) e.setAttribute('aria-pressed', listan().includes(e.dataset.spara));
  ritaMarken();
}

/* Betygen på titelsidan: en rad per person som har sett titeln, jag överst.
   Skalan visas bara medan man sätter eller ändrar sitt betyg. */
let andrarBetyg = false, valtBetyg = 0;   // 0 = inget valt än
/* Vad siffrorna betyder, så att alla sätter betyg på samma sätt. */
const BETYGSORD = ['', 'Helt kass', 'Kolla inte', 'Ej sevärd', 'Knappt sevärd', 'Oklar', 'Ok', 'Bra', 'Väldigt bra', 'Fantastisk', 'Otrolig'];
const seddDag = (s) => { const d = new Date(s.t * 1000), o = { day:'numeric', month:'long' }; if (d.getFullYear() !== new Date().getFullYear()) o.year = 'numeric'; return s.t ? d.toLocaleDateString('sv-SE', o) : ''; };
const betygPerson = (id, text, hoger) => '<li><span class="av" style="background:' + fargAv(id) + '" aria-hidden="true">' + bokstav(id) + '</span><span class="n"><b>' + esc(namnPa(id)) + '</b><small>' + text + '</small></span>' + hoger + '</li>';
const betygTal = (b) => '<span class="talo" role="img" aria-label="Betyg ' + b + ' av 10, ' + BETYGSORD[b] + '"><span class="tal">' + IK.stjarna + '<strong>' + b + '</strong><i>/10</i></span><em>' + BETYGSORD[b] + '</em></span>';
const andraRader = (k) => andrasAv(k).map((x) => betygPerson(x.id, 'Sett ' + seddDag(x), betygTal(x.b))).join('');
/* Skalan med ord, på titelsidan och i rutan Redan sett. */
const skalan = () => '<p class="valt" aria-hidden="true"></p><div class="skala" role="slider" tabindex="0" aria-label="Ditt betyg" aria-valuemin="1" aria-valuemax="10">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => '<span data-steg="' + n + '">' + n + '</span>').join('') + '</div>'
  + '<p class="andar" aria-hidden="true"><span>' + BETYGSORD[1] + '</span><span>' + BETYGSORD[10] + '</span></p>';
/* Den skala som syns: rutans när den är öppen, annars titelsidans. */
const skalaNu = () => { const d = $('settark'), v = d && d.open ? d : $('mittbetyg'); return v && v.querySelector('.skala'); };
function betygRad(k) {
  const andra = andraRader(k), lista = (l) => (l ? '<ul class="betygen">' + l + '</ul>' : '');
  if (TVLAGE) return '<div class="betygh"><h3>Betyg</h3></div>' + (lista(andra) || '<p class="tvinget">Ingen har satt betyg än.</p>');
  if (!jagId() || byterJag) return vemVal(byterJag && jagId()) + (jagId() ? '' : lista(andra));
  const s = mittAv(k), jag = (text, hoger) => betygPerson(jagId(), text, hoger);
  const min = andrarBetyg ? jag(s ? 'Välj ett nytt betyg' : 'Välj ditt betyg', '<button class="lank" data-gor="betygavbryt">Avbryt</button>')
      + '<li class="valj">' + skalan()
      + (s ? '<button class="lank" data-betyg="0">Ta bort betyget</button>' : '') + '</li>'
    : s ? jag('Sett ' + seddDag(s), '<button class="rund" data-gor="betygandra" aria-label="Ändra ditt betyg">' + IK.penna + '</button>' + betygTal(s.b))
    : jag('Har du sett den?', '<button class="knapp pri" data-gor="betygandra">Sätt betyg</button>');
  return '<div class="betygh"><h3>Betyg</h3>' + (kanValja() ? '<button class="lank" data-gor="bytjag">Byt person</button>' : '') + '</div>' + lista(min + andra) + (s ? '<p class="sparfel">' + sparRad() + '</p>' : '');
}
/* Öppnar och stänger skalan. Fokus följer med, annars tappar tangentbord och uppläsning bort sig. */
function visaSkala(pa) {
  sparaInte();
  const s = pa && titelInfo && mittAv(titelInfo.k); valtBetyg = s ? s.b : 0;
  andrarBetyg = pa; ritaVem();
  const e = $('mittbetyg').querySelector(pa ? '.skala' : '[data-gor=betygandra]'); if (e) e.focus({ preventScroll:true });
}
/* Skalan byter siffra och ord medan man drar. Betyget sparas när man har släppt. */
function ritaSkala() {
  const e = skalaNu(); if (!e) return;
  const n = valtBetyg;
  for (const x of e.children) x.classList.toggle('p', Number(x.dataset.steg) <= n);
  e.setAttribute('aria-valuenow', n || 1); e.setAttribute('aria-valuetext', n ? n + ', ' + BETYGSORD[n] : 'Inget betyg valt');
  e.parentElement.querySelector('.valt').innerHTML = n ? '<strong>' + n + '</strong><span>' + BETYGSORD[n] + '</span>' : '<span class="tomt">Dra eller tryck på skalan</span>';
}
/* Det valda betyget sparas av sig självt en kort stund efter att man släppt skalan. Då hinner man se vad
   det blev och ändra sig. Gör man något annat under tiden sparas det direkt. Bara Avbryt ångrar. */
let sparVantar = null;   // väntar på att spara: { tid, f }
const sparaInte = () => { if (sparVantar) clearTimeout(sparVantar.tid); sparVantar = null; };
function sparaNu() { const v = sparVantar; sparaInte(); if (v) v.f(); }
function sparaSnart(ms) {
  const d = $('settark'), n = valtBetyg; sparaInte(); if (!n) return;
  sparVantar = { f:d && d.open ? () => sparaSett(n) : () => tryckBetyg(n), tid:setTimeout(sparaNu, ms) };
}
addEventListener('pagehide', sparaNu);
let drar = null, drarOm = false;   // betyget innan man började dra, null = drar inte. drarOm = det väntade på att sparas
function valjPaSkala(x) {
  const e = skalaNu(); if (!e) return;
  const r = e.getBoundingClientRect(), n = Math.min(10, Math.max(1, Math.ceil((x - r.left) / r.width * 10)));
  if (n !== valtBetyg) { valtBetyg = n; ritaSkala(); }
}
document.addEventListener('pointerdown', (e) => { if (!e.button && e.isPrimary && e.target.closest && e.target.closest('.skala')) { drar = valtBetyg; drarOm = !!sparVantar; sparaInte(); valjPaSkala(e.clientX); } });
document.addEventListener('pointermove', (e) => { if (drar !== null && e.isPrimary) valjPaSkala(e.clientX); });
/* Blev det i stället en rullning av sidan gäller det som var valt innan. */
for (const h of ['pointerup', 'pointercancel']) document.addEventListener(h, (e) => {
  if (drar === null || !e.isPrimary) return;
  const slappt = h === 'pointerup'; if (!slappt) valtBetyg = drar;
  drar = null; ritaVem(); ritaSkala(); if (slappt || drarOm) sparaSnart(700);
});
document.addEventListener('keydown', (e) => {
  if (!e.target.classList || !e.target.classList.contains('skala')) return;
  const n = { ArrowRight:valtBetyg + 1, ArrowUp:valtBetyg + 1, ArrowLeft:valtBetyg - 1, ArrowDown:valtBetyg - 1, Home:1, End:10 }[e.key];
  if (e.key === 'Enter' && valtBetyg) { e.preventDefault(); sparaSnart(0); sparaNu(); }
  else if (n !== undefined) { e.preventDefault(); valtBetyg = Math.min(10, Math.max(1, n)); ritaSkala(); sparaSnart(2000); }
});
/* Hämtar de andras betyg, och skickar det som inte gått fram: när listan öppnas, och
   när en titel öppnas eller appen tas fram igen om det var en stund sedan. */
let forstaSynk = false;
function hamtaBetyg(minst = 0) {
  if (!forstaSynk || Date.now() - SYNKAD < minst) return;
  synka().then((nytt) => { avisKolla().then(avisFraga); if (nytt) { if (TVLAGE || !hem.hidden) ritaTips(); fyllTipsrad(); if (location.hash === '#slumpa') ritaSlumpa(); if (location.hash === '#sedda') visaSedda(); else if (location.hash === '#tipslistan') visaTipslista(); else if (location.hash === '#minlista') { if (jagId()) visaLista(); } else if (!byterJag) ritaVem(); } });
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { sparaNu(); return; } if (forstaSynk) avisKolla().then(avisFraga); hamtaBetyg(3e4); if (!hem.hidden && HEMMARKE && HEMMARKE !== 'start') visaHem(); });   // ny dag, nya förslag
let ritaVagar = () => {};
let titelInfo = null;   // titeln som visas: { k, t }
function tryckBetyg(n) {
  const { k, t } = titelInfo, fore = mittAv(k), sparad = listan().includes(k);
  if (fore && fore.b === n) { visaSkala(false); return; }
  sattBetyg(k, n); if (n) sparaInfo({ [k]:t });
  visaSkala(false);   // ritar också om märkena på startsidan, som ligger kvar i bakgrunden
  toast(!n ? (listan().includes(k) ? 'Tillbaka i Sparade' : 'Borttagen från Sedda') : sparad ? 'Betyg ' + n + '. Flyttad från Sparade till Sedda' : fore ? 'Betyget är ändrat till ' + n : 'Betyg ' + n + '. Sparad bland Sedda');
}

/* ===================== Titelsidan ===================== */
const tid = (m) => (m >= 60 ? Math.floor(m / 60) + ' tim' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : m + ' min');
/* Var titeln finns: ett kort med det bästa sättet, och varje tjänst på en enda rad.
   Ingår den redan ligger hyra, köp och andra tjänster hopfällda under. */
function valrad(x, pris, titel, e, not, om) {
  const c = TJ[x.k], p = (n) => (pris && pris[n + ':' + x.k]) || null, hyr = x.hyr && p('rent'), kop = x.kop && p('buy'), flat = !x.hyr && !x.kop && p('flat');
  const hittad = [flat, hyr, kop].map((y) => y && y.lank).find(Boolean) || '', prime = PRIME.test(x.k) ? primeAdress(hittad, om) : '', direkt = hittad || prime || egenSida(x.k, om, x.hyr || x.kop), sok = c && c.sok ? c.sok + encodeURIComponent(titel) : '', lank = direkt || sok || e.lank;
  const belopp = [kr(hyr) && '<b>Hyr ' + esc(kr(hyr)) + '</b>', kr(kop) && (kr(hyr) ? '<small>Köp ' + esc(kr(kop)) + '</small>' : '<b>Köp ' + esc(kr(kop)) + '</b>')].filter(Boolean).join('');
  const under = [not, x.kanal && 'Tillägg i Prime Video', c && c.villkor, x.kop && !x.hyr && e.hyr.length && !kr(kop) && 'Bara köp', !TVLAGE && !direkt && !sok && e.lank && 'Länk via TMDB'].filter(Boolean).join(' · ');
  const inne = logga(x) + '<span><b>' + esc(x.namn.replace(' (butiken)', '')) + '</b>' + (under ? '<small>' + esc(under) + '</small>' : '') + '</span>' + (belopp ? '<span class="pris">' + belopp + '</span>' : '') + (lank ? IK.ut : '');
  return lank ? '<a class="val" data-tjanst="' + esc(x.k) + '" ' + utlank(lank, (direkt || sok) && c && c.app, prime || (PRIME.test(x.k) && (ANDROID || TVLAGE) ? 'https://app.primevideo.com/' : '')) + '>' + inne + '</a>' : '<div class="val">' + inne + '</div>';
}
function varFinns(e, titel, pris, om) {
  /* På tv:n står trailern som en knapp bredvid tjänsterna. */
  if (om && om.trailer) { const h = varFinns(e, titel, pris, { ...om, trailer:'' }), t = '<a class="val tvtrailer" ' + utlank('https://www.youtube.com/watch?v=' + om.trailer) + '><span class="logo">' + IK.spela + '</span><span><b>Se trailern</b></span></a>'; return h.replace('</div>' + (h.includes('<details') ? '<details' : ''), t + '$&'); }
  /* TMDB kan säga att en butik hyr ut fast den bara säljer. Prislistan har båda, så den avgör. */
  const baraKop = (x) => !!(pris && pris['buy:' + x.k] && !pris['rent:' + x.k]), felhyr = e.hyr.filter(baraKop);
  if (felhyr.length) e = { ...e, hyr:e.hyr.filter((x) => !baraKop(x)), kop:e.kop.concat(felhyr.filter((x) => !e.kop.some((y) => y.k === x.k))) };
  /* TMDB saknar en del av det som är gratis hos Rakuten TV (Brothers 2009). De har inget abonnemang, så utan pris är det gratis. */
  if (pris && pris['flat:rakuten'] && !e.gratis.some((x) => x.k === 'rakuten')) e = { ...e, gratis:[{ k:'rakuten', namn:TJ.rakuten.namn, logo:((UTBUD || {}).rakuten || {}).logo }, ...e.gratis] };
  const tal = (n, x) => (pris && pris[n + ':' + x.k] && pris[n + ':' + x.k].pris) || 0;
  /* En rad per butik, med hyra och köp på samma rad. Billigast att hyra först. */
  const butik = e.hyr.map((x) => ({ ...x, hyr:true, kop:e.kop.some((y) => y.k === x.k) })).concat(e.kop.filter((x) => !e.hyr.some((y) => y.k === x.k)).map((x) => ({ ...x, kop:true })));
  butik.sort((a, b) => !!b.hyr - !!a.hyr || (tal(a.hyr ? 'rent' : 'buy', a) || 1e9) - (tal(b.hyr ? 'rent' : 'buy', b) || 1e9));
  const rad = (l, not) => l.map((x) => valrad(x, pris, titel, e, not, om)).join('');
  const kort = (rubrik, farg, rader, text) => '<div class="lista"><h3 class="lage ' + farg + '">' + rubrik + '</h3>' + (text ? '<p class="lagetext">' + text + '</p>' : '') + rader + '</div>';
  const butiker = () => kort(e.hyr.length ? 'Går att hyra' : 'Går att köpa', 'hyr', rad(butik)), andra = () => kort('Ingår i tjänster ' + (jagId() && !TVLAGE ? 'du' : 'ni') + ' inte har', '', rad(e.andra));
  const prisnot = butik.length && !DEMO && !val('prisnyckel') ? '<p class="fler">Priset står hos tjänsten. <a class="lank" href="#installningar" data-ins="prisnyckel">Visa priser här</a></p>' : '';
  if (e.mina.length || e.gratis.length) {
    const fler = (butik.length ? butiker() : '') + (e.andra.length ? andra() : '');
    return kort(e.mina.length ? 'Ingår i ' + dina() + ' tjänster' : 'Gratis att se', 'ingar', rad(e.mina) + rad(e.gratis, e.mina.length ? 'Gratis' : ''))
      + (fler ? '<details class="fler-satt"><summary>' + (butik.length && e.andra.length ? 'Hyra, köpa och andra tjänster' : butik.length ? (e.hyr.length ? 'Hyra eller köpa' : 'Köpa') : 'Andra tjänster') + IK.bak + '</summary>' + fler + prisnot + '</details>' : '');
  }
  if (!butik.length && !e.andra.length) return kort('Finns inte att streama', '', '', 'Ingen tjänst i Sverige har den just nu.');
  return (butik.length ? butiker() : '') + (e.andra.length ? andra() : '') + prisnot;
}
async function visaTitel(typ, id) {
  const jag = ++tur; titelInfo = null;
  $('topprad').innerHTML = ''; $('topp').hidden = true;
  const knappar = () => { const s = listan().includes(typ[0] + id);
    return '<button class="rund tillbaka" data-gor="bak" aria-label="Tillbaka">' + IK.bak + '</button><button class="rund spara" data-spara="' + typ[0] + id + '" aria-pressed="' + s + '" aria-label="Spara i min lista">' + IK.spara + '</button>' + (titelInfo && titelInfo.k === typ[0] + id ? '<button class="rund dela" data-gor="tipsa" aria-label="Tipsa någon">' + IK.dela + '</button>' : ''); };
  ovrig.innerHTML = '<div class="bak">' + knappar() + '</div><div class="sida"></div>';
  let t;
  try {
    await utbud();
    t = await tmdb(typ + '/' + id, { language:'sv-SE', append_to_response:'watch/providers,credits,videos,recommendations,' + (typ === 'movie' ? 'release_dates,keywords' : 'content_ratings'), include_video_language:'sv,en' });
  } catch (e) { if (jag === tur) ovrig.querySelector('.sida').innerHTML = felruta(e, true); return; }
  if (jag !== tur) return;
  const titel = titelAv(t), orig = t.original_title || t.original_name || '';
  const e = erbjudanden(t['watch/providers']);
  const fakta = [arAv(t), typ === 'movie' ? (t.runtime ? tid(t.runtime) : '') : (t.number_of_seasons ? t.number_of_seasons + (t.number_of_seasons === 1 ? ' säsong' : ' säsonger') : ''),
    alder(t, typ)].filter(Boolean);
  const betyg = (n, kalla) => IK.stjarna + '<b>' + betygText(n) + '</b> ' + kalla, tmdbBetyg = () => (t.vote_count > 10 ? betyg(t.vote_average, 'TMDB') : '');
  const genrer = (t.genres || []).map((g) => g.name).slice(0, 3).join(', ');
  /* Regi och roller. Utan svensk stavning svarar TMDB med originalskriften (外崎春雄) – då hämtas den engelska. */
  const folk = (y) => { const c = y.credits || {};
    return { regi:(typ === 'movie' ? (c.crew || []).filter((x) => x.job === 'Director') : (y.created_by || [])).slice(0, 2), roller:(c.cast || []).slice(0, 14) }; };
  const { regi, roller } = folk(t), serier = filmserier(t, typ);
  const v = ((t.videos && t.videos.results) || []).filter((x) => x.site === 'YouTube' && /^[\w-]{6,20}$/.test(x.key || ''));
  const trailer = v.find((x) => x.type === 'Trailer') || v.find((x) => x.type === 'Teaser');
  const lika = ((t.recommendations && t.recommendations.results) || []).slice(0, 20), sallaLika = lika.length > 0 && behoverSallas('allt');
  const uppg = [[typ === 'movie' ? 'Regi' : 'Skapad av', regi.map(personLank).join(', ')], ['Originaltitel', orig !== titel ? esc(orig) : '']].filter((x) => x[1]);
  document.title = titel + ' – ' + APPNAMN;
  let pris = null;
  const om = { typ, id, namn:[titel, orig], ar:Number(arAv(t)) || 0, trailer:TVLAGE && trailer ? trailer.key : '' };
  /* Ritas om när priserna kommer, och när man byter person och därmed tjänster. */
  ritaVagar = () => {
    const v = $('vagar'); if (jag !== tur || !v) return;
    const oppen = !!v.querySelector('details[open]'); v.innerHTML = varFinns(erbjudanden(t['watch/providers']), titel, pris, om) + snartBorta(typ[0] + id);
    if (oppen && v.querySelector('details')) v.querySelector('details').open = true;
  };
  titelInfo = { k:typ[0] + id, t:infoAv(t), bak:t.backdrop_path || '' }; byterJag = andrarBetyg = false; skaSparas = '';
  ovrig.innerHTML = '<div class="bak">' + ritad(t) + (t.backdrop_path ? '<img src="' + esc(bild(t.backdrop_path, 'w1280')) + '" alt="" style="position:absolute;inset:0">' : '') + knappar() + '</div>'
    + '<div class="sida"><h2 class="namn">' + esc(titel) + '</h2>'
    + '<p class="fakta"><span class="betyg" id="betyg">' + (harImdb() ? '' : tmdbBetyg()) + '</span>' + fakta.map((x) => '<span>' + esc(x) + '</span>').join('') + '</p>'
    + (genrer ? '<p class="genrer">' + esc(genrer) + '</p>' : '')
    + '<div id="tipsrad">' + tipsRad(typ[0] + id) + '</div><div class="delar"><section id="vagar">' + varFinns(e, titel, null, om) + snartBorta(typ[0] + id) + '</section><div>'
    + '<section class="mittb" id="mittbetyg">' + betygRad(typ[0] + id) + '</section>'
    + '<section class="del" id="handlingen"' + (t.overview || (trailer && !TVLAGE) ? '' : ' hidden') + '><h3>Handling</h3><p class="text" id="handling">' + esc(t.overview || '') + '</p>'
    + (trailer && !TVLAGE ? '<div class="knappar"><a class="knapp" ' + utlank('https://www.youtube.com/watch?v=' + trailer.key, TJ.youtube.app) + '>' + IK.spela + 'Se trailern</a></div>' : '') + '</section>'
    + (uppg.length ? '<section class="del"><h3>' + (typ === 'movie' ? 'Om filmen' : 'Om serien') + '</h3><dl class="uppg">' + uppg.map((x) => '<dt>' + x[0] + '</dt><dd>' + x[1] + '</dd>').join('') + '</dl></section>' : '')
    + '</div></div>'
    + '</div>' + serier.map(serieRad).join('') + (roller.length ? '<section class="sek"><div class="sek-h"><h2>Medverkande</h2></div><div class="rad folk">' + roller.map(folkKort).join('') + '</div></section>' : '')
    + (lika.length ? '<section class="sek"><div class="sek-h"><h2>Liknande</h2></div><div class="rad" id="lika">' + (sallaLika ? vantar(6) : lika.slice(0, 12).map((x) => kort(x, typAv(x, typ))).join('')) + '</div></section>' : '');
  for (const x of serier) fyllSerie(x, id, () => jag === tur);
  if (sallaLika) utanFel(lika, typ, 'allt').then((l) => { const e = $('lika'); if (jag !== tur || !e) return; if (!l.length) { e.closest('.sek').remove(); return; } e.innerHTML = l.slice(0, 12).map((x) => kort(x, typAv(x, typ))).join(''); bevaka(e); });
  else if ($('lika')) bevaka($('lika'));
  /* Många titlar saknar svensk beskrivning. Då visas den engelska. */
  if (!t.overview) tmdb(typ + '/' + id, { language:'en-US' }).then((x) => { if (jag === tur && $('handling')) { $('handling').lang = 'en'; $('handling').textContent = x.overview || ''; if (x.overview) $('handlingen').hidden = false; } }).catch(() => {});
  if (![...regi, ...roller].every((x) => latin(x.name))) tmdb(typ + '/' + id, { language:'en-US', append_to_response:'credits' }).then((x) => {
    const f = folk(x); if (jag !== tur) return;
    for (const y of [...f.regi, ...f.roller]) for (const e of ovrig.querySelectorAll('[data-namn="' + Number(y.id) + '"]')) e.textContent = y.name;
  }).catch(() => {});
  if (harImdb()) {
    /* Går IMDb inte att nå visas TMDB:s betyg, med avsändaren utskriven. */
    const satt = (h) => { if (jag === tur && $('betyg')) $('betyg').innerHTML = h; };
    imdb(typ, t).then((b) => satt(b ? betyg(b, 'IMDb') : tmdbBetyg()), () => satt(tmdbBetyg()));
  }
  for (const k of LISTADE) if ([e.mina, e.gratis, e.andra, e.hyr, e.kop].flat().some((x) => x.k === k) && !(LANKLISTOR[k] && LANKLISTOR[k].l)) lanklista(k).then(() => ritaVagar());
  priser(typ, id).then((p) => { if (p) { pris = p; ritaVagar(); } })
    .catch((x) => { if (jag === tur && $('vagar')) $('vagar').insertAdjacentHTML('beforeend', '<p class="fler">' + (x && (x.kod === 401 || x.kod === 403) ? 'Prisnyckeln godkändes inte.' : (x && x.kod === 429 ? 'Månadens prisfrågor är slut.' : 'Priserna gick inte att hämta just nu.')) + '</p>'); });
}
function alder(t, typ) {
  let a = '';
  if (typ === 'movie') { const r = ((t.release_dates && t.release_dates.results) || []).find((x) => x.iso_3166_1 === 'SE'); a = r ? (r.release_dates.map((x) => x.certification).find(Boolean) || '') : ''; }
  else { const r = ((t.content_ratings && t.content_ratings.results) || []).find((x) => x.iso_3166_1 === 'SE'); a = r ? r.rating : ''; }
  if (!a) return '';
  return /^\d+$/.test(a) ? 'Från ' + a + ' år' : (/^btl$/i.test(a) ? 'Barntillåten' : a);
}

/* ===================== Start och inställningar ===================== */
const NYCKELSTEG = '<ol><li>Skapa ett gratis konto på <a class="lank" style="min-height:0" target="_blank" rel="noopener" href="https://www.themoviedb.org/signup">themoviedb.org</a>.</li>'
  + '<li>Öppna <a class="lank" style="min-height:0" target="_blank" rel="noopener" href="https://www.themoviedb.org/settings/api">sidan API i kontots inställningar</a> och begär en nyckel för privat bruk.</li><li>Kopiera nyckeln och klistra in den här.</li></ol>';
const nyckelForm = (id, etikett) => '<form data-nyckel="' + id + '"><label class="f" for="f-' + id + '">' + etikett + '</label><input class="t" id="f-' + id + '" type="password" autocomplete="off" spellcheck="false"><p class="fel" role="alert" hidden></p><div class="knappar"><button class="knapp pri">Spara nyckeln</button>';
const DELAS = '<p style="margin-top:12px">Nyckeln sparas på den här enheten' + (cred() ? ' och i Homey, så att husets andra skärmar får den' : '') + '.</p>';
function visaStart() {
  ++tur; HEMMARKE = 'start';
  if (TVLAGE) { tvStart(); return; }
  const g = startGast(); if (g) { hem.innerHTML = g; return; }
  hem.innerHTML = (cred() ? '' : '<div class="kort"><h3>Har du fått en inbjudan?</h3><p>Klistra in länken, så är allt klart.</p>' + lankForm() + '</div>')
    + '<div class="kort"><h3>Koppla till filmdatabasen</h3><p>Uppgifterna om filmer, serier och tjänster kommer från TMDB. Den är gratis för privat bruk men kräver en egen nyckel. Det görs en gång.</p>'
    + NYCKELSTEG + nyckelForm('nyckel', 'Nyckel från TMDB') + '<button type="button" class="knapp" data-gor="demo">Visa demo</button></div></form>' + DELAS + '</div>';
}
/* Knappen till sidan Tjänster, med det man har valt. */
function tjanstKnapp() {
  const m = mina(), namn = m.map((k) => tjNamn(k)).filter((x) => x !== 'Tjänst');
  return '<button class="insrad" data-gor="tjanster">' + IK.rutor + '<span><b>Tjänster</b><small>' + (!m.length ? 'Välj vilka ' + (jagId() ? 'du' : 'ni') + ' har' : !namn.length ? m.length + ' valda' : esc(namn.length > 3 ? namn.slice(0, 2).join(', ') + ' och ' + (m.length - 2) + ' till' : ochLista(namn))) + '</small></span>' + IK.fram + '</button>';
}
/* Sidan Inställningar är en lista med avsnitt som fälls ut. Varje rad visar vad som gäller nu.
   insSatt fyller ett avsnitt, och döljer det när det inte finns något att visa. */
let insMal = '';   // fältet en länk ska fram till, t.ex. 'imdbnyckel'
const insDel = (id, ik, titel, liten, inne) => '<details class="ins" id="s-' + id + '"><summary class="insrad">' + ik + '<span><b>' + titel + '</b><small>' + (liten || '') + '</small></span>' + IK.ned + '</summary><div class="insin" id="' + id + '">' + (inne || '') + '</div></details>';
function insSatt(id, liten, html, titel) {
  const e = $(id), d = e && e.closest('details'); if (!d) return;
  d.hidden = !html; e.innerHTML = html; d.querySelector('small').textContent = liten; if (titel) d.querySelector('b').textContent = titel;
}
function visaInstallningar() {
  ++tur; topp('Inställningar', true);
  const g = gast(), harNyckel = DEMO || val('nyckel'), mal = insMal || (harNyckel || g ? '' : 'nyckel'), oppna = [...ovrig.querySelectorAll('details.ins[open]')].map((d) => d.id); insMal = '';
  ovrig.innerHTML = '<div class="kort inst">' + (harNyckel ? '<div id="tjknapp">' + tjanstKnapp() + '</div>' : '') + insDel('vemkort', IK.person, 'Vem är du?') + insDel('bjudkort', IK.lank, 'Personer och länkar') + insDel('aviskort', IK.klocka, 'Aviseringar')
    + insDel('temakort', IK.tema, 'Utseende', temaNamn(), temaInne()) + insDel('installkort', IK.hamta, 'Installera som app') + (g ? '' : DEMO ? insDel('demokort', IK.spela, 'Demo', 'Titlarna är påhittade', '<p>Koppla till filmdatabasen för att se vad som finns på riktigt.</p><div class="knappar"><button class="knapp pri" data-gor="demoslut">Avsluta demon</button></div>')
      : insDel('nycklar', IK.nyckel, 'Avancerat', val('nyckel') ? 'Nycklar för titlar, priser och betyg' : 'Nyckel till filmdatabasen saknas', nyckelInne())) + '</div>';
  if (AGARE && !INBJLAST) hamtaBetyg();
  ritaVemkort(); ritaInstall(); ritaBjud(); ritaAvis(); if (forstaSynk) avisKolla();
  if (harNyckel && !UTBUD) utbud().then(() => { if ($('tjknapp')) $('tjknapp').innerHTML = tjanstKnapp(); }, () => {});
  for (const id of oppna.concat(mal ? ['s-nycklar', 's-in-' + mal] : [])) if ($(id)) $(id).open = true;
  if (mal && $('s-in-' + mal)) requestAnimationFrame(() => { if ($('s-in-' + mal)) $('s-in-' + mal).scrollIntoView({ block:'start' }); });
}
/* Under Avancerat: nycklarna till de tre källorna. */
function nyckelInne() {
  const extern = (u, t) => '<a class="lank" style="min-height:0" target="_blank" rel="noopener" href="' + u + '">' + t + '</a>', del = (id, titel, kopplad, inne) => insDel('in-' + id, '', titel, val(id) ? kopplad : id === 'nyckel' ? 'Inte kopplad' : 'Valfritt, ingen nyckel', inne + nyckelForm(id, val(id) ? 'Byt nyckel' : id === 'nyckel' ? 'Nyckel från TMDB' : id === 'imdbnyckel' ? 'Nyckel från OMDb' : 'Prisnyckel') + '</div></form>');
  return del('prisnyckel', 'Priser och direktlänkar', 'Kopplat', '<p>Med en gratis nyckel från ' + extern('https://developers.movieofthenight.com', 'Movie of the Night') + ' visas priset för att hyra och köpa, och knapparna öppnar rätt titel direkt. Det gäller bland annat Apple TV, Prime Video, Netflix, Disney+, HBO Max och SkyShowtime.</p>')
    + del('imdbnyckel', 'IMDb-betyg', 'Kopplat via OMDb', val('imdbnyckel') ? '' : '<p>Med en gratis nyckel från OMDb visas och filtreras filmerna efter IMDb:s betyg i stället för TMDB:s.</p><ol><li>Öppna ' + extern('https://www.omdbapi.com/apikey.aspx', 'OMDb:s sida för nycklar') + ', välj FREE och fyll i din e-post.</li><li>Öppna mejlet från OMDb och tryck på länken som aktiverar nyckeln.</li><li>Kopiera nyckeln ur mejlet och klistra in den här.</li></ol>')
    + del('nyckel', 'Filmdatabasen TMDB', 'Kopplad', val('nyckel') ? '' : NYCKELSTEG) + DELAS;
}
async function visaTjanster() {
  const jag = ++tur; topp('Tjänster', true);
  ovrig.innerHTML = '<div id="tjval"></div>';
  if (!DEMO && !val('nyckel')) { location.replace('#installningar'); return; }
  $('tjval').innerHTML = '<div class="kort"><p>Hämtar tjänsterna…</p></div>';
  try { await utbud(); } catch (e) { if (jag === tur) $('tjval').innerHTML = e.kod === 'nyckel' ? '<div class="kort"><p class="fel" style="margin:0">TMDB godkände inte nyckeln som är sparad.</p>' + (gast() || TVLAGE ? '' : '<div class="knappar"><a class="knapp pri" href="#installningar" data-ins="nyckel">Byt nyckel</a></div>') + '</div>' : felruta(e, true); return; }
  if (jag === tur) ritaTjval();
}
function ritaTjval() {
  const m = mina(), rad = (k) => '<button class="val" role="checkbox" aria-checked="' + m.includes(k) + '" data-tj="' + esc(k) + '">' + logga({ k, namn:tjNamn(k), logo:UTBUD[k] && UTBUD[k].logo }) + '<span><b>' + esc(tjNamn(k)) + '</b>' + (TJ[k] && TJ[k].gratis ? '<small>Gratis för alla</small>' : '') + '</span><span class="bock">' + IK.bock + '</span></button>';
  const stora = TJANSTER.filter((t) => !t.butik && UTBUD[t.k]).map((t) => t.k);
  const fler = Object.keys(UTBUD).filter((k) => !TJ[k]).sort((a, b) => (m.includes(b) - m.includes(a)) || UTBUD[a].ord - UTBUD[b].ord);
  $('tjval').innerHTML = '<div class="kort"><h3>' + (jagId() && !TVLAGE ? 'Vilka har du, ' + esc(namnPa(jagId())) + '?' : 'Vilka har ni?') + '</h3><p>' + (jagId() && !TVLAGE ? 'Det du väljer räknas som att det ingår. De andra har sina egna val.' : 'Det ni väljer räknas som att det ingår' + (TVLAGE ? ' på tv:n' : '') + '.') + ' Att hyra och köpa visas alltid.</p><div class="lista">' + stora.map(rad).join('') + '</div>'
    + (fler.length ? '<div id="flertj"' + (fler.some((k) => m.includes(k)) ? '' : ' hidden') + '><div class="lista" style="margin-top:0;border-top:1px solid var(--line)">' + fler.map(rad).join('') + '</div></div>'
      + (fler.some((k) => m.includes(k)) ? '' : '<button class="lank" data-gor="flertj" style="margin-top:8px">Visa ' + fler.length + ' till</button>') : '')
    + '</div><div class="kort" id="doldkort">' + doldInne() + '</div>' + (gast() && !TVLAGE ? '<div class="kort"><div class="knappar" style="margin-top:0"><button class="knapp pri" data-gor="bak">Klar</button></div></div>' : '');
}
/* Under tjänsterna: de man inte vill se något från. */
function doldInne(oppen) {
  const d = dolda(), m = mina(), kanal = (k) => !TJ[k] && KANAL.test(UTBUD[k].namn) && Object.keys(UTBUD).some((x) => x !== k && platt(UTBUD[x].namn) === platt(UTBUD[k].namn) && !KANAL.test(UTBUD[x].namn));
  const l = Object.keys(UTBUD).filter((k) => !m.includes(k) && !(TJ[k] && TJ[k].butik) && !kanal(k)).sort((a, b) => !!TJ[b] - !!TJ[a] || UTBUD[a].ord - UTBUD[b].ord), pa = l.filter((k) => d.has(k)), resten = l.filter((k) => !d.has(k));
  const rad = (k) => '<button class="val doldval" role="checkbox" aria-checked="' + d.has(k) + '" data-dold="' + esc(k) + '">' + logga({ k, namn:tjNamn(k), logo:UTBUD[k].logo }) + '<span><b>' + esc(tjNamn(k)) + '</b></span><span class="bock">' + IK.dold + '</span></button>';
  return '<h3>Dolda tjänster</h3><p>Det som bara finns på en dold tjänst är inte med bland förslag och listor' + (TVLAGE ? ' på tv:n.' : '. Söker du efter en titel hittar du den ändå.') + '</p>'
    + (pa.length ? '<div class="lista">' + pa.map(rad).join('') + '</div>' : '') + (resten.length ? '<div id="flerdolda"' + (oppen ? '' : ' hidden') + '><div class="lista">' + resten.map(rad).join('') + '</div></div>' + (oppen ? '' : '<button class="lank" data-gor="flerdolda" style="margin-top:8px">Dölj ' + (pa.length ? 'fler' : 'en tjänst') + '</button>') : '');
}
async function sparaNyckel(form) {
  const f = form.dataset.nyckel, inp = form.querySelector('input'), fel = form.querySelector('.fel'), kn = form.querySelector('button');
  const v = inp.value.trim().replace(/^Bearer\s+/i, ''); fel.hidden = true;
  const visa = (t) => { fel.textContent = t; fel.hidden = false; };
  if (!v) { visa('Klistra in nyckeln först.'); inp.focus(); return; }
  if (f === 'nyckel') {
    kn.disabled = true; kn.textContent = 'Provar nyckeln…';
    try { await tmdb('configuration', {}, v); }
    catch (e) { visa(e.kod === 'nyckel' ? 'TMDB godkände inte nyckeln. Kontrollera att hela kom med.' : e.message); return; }
    finally { kn.disabled = false; kn.textContent = 'Spara nyckeln'; }
    satt('nyckel', v); MINNE.clear(); UTBUD = null; HEMMARKE = '';
    toast('Kopplad till TMDB');
    if (!mina().length && location.hash !== '#tjanster') location.hash = '#tjanster'; else visa_();
  } else if (f === 'imdbnyckel') {
    kn.disabled = true; kn.textContent = 'Provar nyckeln…';
    try { await omdb('tt0133093', v); }
    catch (e) { if (e.kod !== 'imdbslut') { visa(e.message); return; } }
    finally { kn.disabled = false; kn.textContent = 'Spara nyckeln'; }
    satt('imdbnyckel', v); HEMMARKE = ''; toast('Kopplad till IMDb-betygen'); visaInstallningar();
  } else {
    satt('prisnyckel', v); try { localStorage.removeItem('film_priser_v2'); } catch (e) {}
    toast('Prisnyckeln är sparad'); visaInstallningar();
  }
}

/* ===================== Personer =====================
   Ett tryck på ett namn visar vad mer hen har gjort, och först det som finns på ens tjänster. */
const latin = (x) => !/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(x);
const personLank = (x) => '<a class="lank" href="#person/' + Number(x.id) + '" data-namn="' + Number(x.id) + '">' + esc(x.name) + '</a>';
const ansikte = (x, cls) => '<span class="ansikte' + (cls || '') + '" aria-hidden="true">' + esc(String(x.name || '').split(/\s+/).map((o) => o[0]).slice(0, 2).join('').toUpperCase())
  + (x.profile_path ? '<img src="' + esc(bild(x.profile_path, 'w185')) + '" alt="" loading="lazy">' : '') + '</span>';
const rollAv = (x) => String(x.character || '').replace(/\s*\((voice|röst|uncredited|archive footage)\)/gi, '').split(' / ')[0];
const folkKort = (x) => '<a class="folkk" href="#person/' + Number(x.id) + '">' + ansikte(x) + '<b data-namn="' + Number(x.id) + '">' + esc(x.name) + '</b><small>' + esc(rollAv(x)) + '</small></a>';
const YRKEN = { Acting:'Skådespelare', Directing:'Regissör', Writing:'Manusförfattare', Production:'Producent', Sound:'Musik och ljud', Camera:'Foto', Editing:'Klippning', Creator:'Serieskapare' };
/* Vad personen gjort, det mest sedda först. Pratprogram, nyheter och att vara sig själv i en gala räknas inte. */
function verkAv(p) {
  const c = p.combined_credits || {}, ut = new Map(), skriver = p.known_for_department === 'Writing';
  const lagg = (x, roll) => {
    if ((x.media_type !== 'movie' && x.media_type !== 'tv') || x.adult) return;
    const k = x.media_type[0] + x.id, har = ut.get(k); if (har) { if (roll && !har.roller.includes(roll)) har.roller.push(roll); return; }
    ut.set(k, { t:x, typ:x.media_type, roller:roll ? [roll] : [] });
  };
  for (const x of c.crew || []) if (/^(Director|Creator|Series Director)$/.test(x.job)) lagg(x, x.job === 'Creator' ? 'Skapare' : 'Regi'); else if (skriver && x.department === 'Writing') lagg(x, 'Manus');
  for (const x of c.cast || []) if (!(x.genre_ids || []).some((g) => g === 10767 || g === 10763) && !/^(self|himself|herself|narrator|sig själv)\b/i.test(x.character || '')) lagg(x, rollAv(x));
  return [...ut.values()].sort((a, b) => (b.t.vote_count || 0) - (a.t.vote_count || 0));
}
const PERSONMAX = 90;   // så många titlar slås upp hos tjänsterna
async function visaPerson(id) {
  const jag = ++tur; topp('', true); ovrig.innerHTML = '<div class="galler">' + vantar(12) + '</div>';
  let p;
  try {
    await utbud(); p = await tmdb('person/' + id, { language:'sv-SE', append_to_response:'combined_credits' });
    if (!latin(p.name || '')) p = { ...p, name:(await tmdb('person/' + id, { language:'en-US' }).catch(() => p)).name };
  } catch (e) { if (jag === tur) ovrig.innerHTML = felruta(e, true); return; }
  if (jag !== tur) return;
  const alla = verkAv(p), l = alla.slice(0, PERSONMAX), fodd = Number(String(p.birthday || '').slice(0, 4)), dod = Number(String(p.deathday || '').slice(0, 4)), yrke = YRKEN[p.known_for_department] || '';
  topp(TVLAGE ? p.name : yrke || 'Medverkande', true); document.title = p.name + ' – ' + APPNAMN;
  const huvud = '<div class="person">' + ansikte(p, ' stor') + '<div><h2 class="namn">' + esc(p.name) + '</h2><p class="fakta">' + [fodd ? (dod ? fodd + '–' + dod : 'Född ' + fodd) : ''].filter(Boolean).map((x) => '<span>' + esc(x) + '</span>').join('') + '</p></div></div>';
  ovrig.innerHTML = huvud + '<div class="galler">' + vantar(Math.min(12, l.length || 1)) + '</div>';
  const e = await Promise.all(l.map((x) => tmdb(x.typ + '/' + x.t.id + '/watch/providers').then(erbjudanden, () => null)));
  if (jag !== tur) return;
  const hos = [], annat = []; l.forEach((x, i) => { const y = e[i]; if (!y || dom(y).typ === 'inget') return; if (mina().length && uppfyller('mina', y)) hos.push(x); else if (!baraDold(y)) annat.push(x); });
  const del = (rubrik, lista, krav) => (lista.length ? '<div class="sek-h persondel"><h2>' + rubrik + ' <em>' + lista.length + '</em></h2></div><div class="galler" data-krav="' + krav + '">'
    + lista.map((x) => kort({ ...x.t, under:[x.typ === 'tv' ? 'Serie' : '', arAv(x.t), x.roller[0]].filter(Boolean).join(' · ') }, x.typ)).join('') + '</div>' : '');
  const utan = alla.length - hos.length - annat.length;
  ovrig.innerHTML = huvud + del('Finns på ' + dina() + ' tjänster', hos, 'mina') + del(hos.length ? 'Finns på annat håll' : 'Går att se', annat, 'allt')
    + (hos.length || annat.length ? (utan ? '<p class="fler personslut">' + utan + ' till finns inte att se i Sverige just nu.</p>' : '') : '<div class="tom"><b>Inget att se just nu</b>Det ' + esc(p.name) + ' har gjort finns inte på någon tjänst i Sverige.</div>');
  bevaka(ovrig);
}

/* ===================== Filmserier =====================
   TMDB samlar filmerna i en serie (collection). Här visas de i den ordning de hade premiär. Marvels filmer
   ligger i många små serier hos TMDB och hålls ihop av ett nyckelord i stället. */
const MARVEL = 180547;
/* De som visas på startsidan, med namn, för TMDB växlar mellan svenska och engelska. Alla andra nås från filmerna i dem. */
const SERIER = [[1241, 'Harry Potter'], ['marvel', 'Marvel'], [10, 'Star Wars'], [119, 'Sagan om ringen'], [645, 'James Bond'], [328, 'Jurassic Park'], [9485, 'Fast & Furious'], [87359, 'Mission: Impossible'], [295, 'Pirates of the Caribbean'],
  [84, 'Indiana Jones'], [10194, 'Toy Story'], [2150, 'Shrek'], [86066, 'Dumma mej'], [8354, 'Ice Age'], [89137, 'Draktränaren'], [131635, 'The Hunger Games'], [33514, 'Twilight'], [2344, 'Matrix'], [264, 'Tillbaka till framtiden'],
  [404609, 'John Wick'], [31562, 'Jason Bourne'], [8091, 'Alien'], [528, 'Terminator'], [1575, 'Rocky'], [1570, 'Die Hard'], [230, 'Gudfadern'], [726871, 'Dune'], [87096, 'Avatar'], [77816, 'Kung Fu Panda'], [87118, 'Bilar'], [14740, 'Madagaskar'],
  [435259, 'Fantastiska vidunder'], [121938, 'Hobbit'], [304, 'Ocean\'s'], [488924, 'Paddington'], [279715, 'Beck'], [169329, 'Göta kanal'], [112537, 'Sällskapsresan'], [63170, 'Jönssonligan'], [263, 'The Dark Knight'], [531241, 'Spider-Man'],
  [748, 'X-Men'], [173710, 'Apornas planet'], [313086, 'The Conjuring'], [8650, 'Transformers'], [86055, 'Men in Black'], [9888, 'Ensam hemma'], [185103, 'Hotell Transylvanien'], [843973, 'Sune'], [24726, 'Johan Falk'], [24761, 'Millennium'],
  [945, 'Dödligt vapen'], [8945, 'Mad Max']];
const SERIENAMN = new Map(SERIER.map((x) => [String(x[0]), x[1]]));
const serieNamn = (n) => String(n || '').replace(/[\s:–-]*\(?(samling|samlingen|collection)\)?$/i, '').trim();
async function hamtaSerie(id) {
  let c, delar;
  if (id === 'marvel') {
    const par = { language:'sv-SE', with_keywords:MARVEL, without_genres:99, include_adult:'false', sort_by:'primary_release_date.asc' }, kom = new Date(Date.now() + DYGN).toISOString().slice(0, 10);
    const sidor = async (x) => { const a = await tmdb('discover/movie', { ...par, ...x }), r = await Promise.all(Array.from({ length:Math.min(5, a.total_pages || 1) - 1 }, (_, i) => tmdb('discover/movie', { ...par, ...x, page:i + 2 }))); return [a, ...r].flatMap((j) => j.results || []); };
    c = { name:'Marvel' }; delar = (await Promise.all([sidor({ 'with_runtime.gte':60, 'vote_count.gte':200, 'primary_release_date.lte':idag() }), sidor({ 'primary_release_date.gte':kom })])).flat();
  } else { c = await tmdb('collection/' + id, { language:'sv-SE' }); delar = c.parts || []; }
  const sedda = new Set(); delar = delar.filter((t) => !t.adult && !/^untitled\b/i.test(t.title || '') && !sedda.has(t.id) && sedda.add(t.id)).sort((a, b) => (a.release_date || '9999').localeCompare(b.release_date || '9999'));
  return { id, namn:SERIENAMN.get(String(id)) || serieNamn(c.name), text:c.overview || '', poster:c.poster_path || (delar[0] || {}).poster_path || '', delar };
}
const ute = (s) => s.delar.filter((t) => t.release_date && t.release_date <= idag()).length;
const delKort = (t, i) => kort({ ...t, under:'Film ' + (i + 1) + ' · ' + (!t.release_date ? 'Kommer' : t.release_date > idag() ? 'Kommer ' + arAv(t) : arAv(t)) }, 'movie');
/* Serierna en film hör till. */
function filmserier(t, typ) {
  if (typ !== 'movie') return [];
  const s = t.belongs_to_collection, id = s && String(Number(s.id)), ut = [];
  if (id) { if (!SERIENAMN.has(id)) SERIENAMN.set(id, serieNamn(s.name)); ut.push({ id, namn:SERIENAMN.get(id) }); }
  if (((t.keywords || {}).keywords || []).some((x) => x.id === MARVEL)) ut.push({ id:'marvel', namn:'Marvel' });
  return ut;
}
const serieRad = (x) => '<section class="sek" id="serie-' + x.id + '"><div class="sek-h"><h2>' + esc(x.namn) + ' i ordning</h2><button data-samling="' + x.id + '" aria-label="Visa alla: ' + esc(x.namn) + '">Visa alla</button></div><div class="rad">' + vantar(6) + '</div></section>';
function fyllSerie(x, id, galler) {
  hamtaSerie(x.id).then((s) => {
    const e = $('serie-' + x.id); if (!galler() || !e) return; if (s.delar.length < 2) { e.remove(); return; }
    const rad = e.querySelector('.rad'); rad.innerHTML = s.delar.map(delKort).join(''); bevaka(rad);
    /* Raden börjar vid filmen man är på, med den före synlig. */
    const nu = rad.querySelector('[data-dom="movie/' + id + '"]'); if (nu) { nu.classList.add('nu'); nu.setAttribute('aria-current', 'true'); const r = nu.getBoundingClientRect(); rad.scrollLeft = r.left - rad.getBoundingClientRect().left - r.width * .6; }
  }).catch(() => { const e = $('serie-' + x.id); if (galler() && e) e.remove(); });
}
async function visaSerie(id) {
  const jag = ++tur; topp('Filmserie', true); ovrig.innerHTML = '<div class="galler">' + vantar(8) + '</div>';
  let s; try { await utbud(); s = await hamtaSerie(id); } catch (e) { if (jag === tur) ovrig.innerHTML = felruta(e, true); return; }
  if (jag !== tur) return;
  topp(s.namn, true); document.title = s.namn + ' – ' + APPNAMN;
  ovrig.innerHTML = '<p class="antal">' + ute(s) + ' filmer, i den ordning de hade premiär' + (s.delar.length > ute(s) ? ', och ' + (s.delar.length - ute(s)) + ' på väg' : '') + '</p><div class="galler serie">' + s.delar.map(delKort).join('') + '</div>'; bevaka(ovrig);
}
/* En serie som ett kort, på startsidan och i Visa alla. Det som är bortvalt i filtret är inte med. */
function serieKort(s) {
  if (TVLAGE && s.delar[0]) TVTITLAR.set('#samling/' + s.id, { typ:'movie', t:{ ...s.delar[0], title:s.namn, overview:s.text || s.delar[0].overview } });
  return '<a class="tit" href="#samling/' + s.id + '" style="text-decoration:none"><span class="affisch">' + ritad({ id:Number(s.id) || 7, title:s.namn }) + (s.poster ? '<img src="' + esc(bild(s.poster, 'w342')) + '" alt="" loading="lazy" style="position:relative">' : '') + '</span><b>' + esc(s.namn) + '</b><small>' + ute(s) + ' filmer</small></a>';
}
async function serieKorten(antal) {
  const bort = utanId('movie'), l = DEMO ? ['900'] : SERIER.map((x) => String(x[0])), n = antal ? (dagNr() * 5) % l.length : 0, ut = [];
  /* Startsidan visar några åt gången, nya varje dag. De två första är alltid med. */
  const val_ = antal ? [...l.slice(0, 2), ...Array.from({ length:antal }, (_, i) => l[(n + i) % l.length])].filter((x, i, a) => a.indexOf(x) === i).slice(0, antal) : l;
  for (const s of await Promise.all(val_.map((id) => hamtaSerie(id).catch(() => null)))) if (s && s.delar.length > 1 && !(s.delar[0].genre_ids || []).some((g) => bort.includes(g))) ut.push(s);
  return ut.map(serieKort);
}

/* ===================== Nytt i veckan, och det som snart försvinner =====================
   Minidatorn hämtar det en gång om dagen (server/nytt.js) och lägger det i Homey, det mest sedda först:
   { t, n:[['m603', när, 'netflix,svt', säsong]], b:[['m562', sista tiden, 'svt']] }. */
const NYTTSPAR = 'film_nytt_v1';
const nyttAv = (v) => { let o = v; if (typeof v === 'string') try { o = JSON.parse(v); } catch (e) { return null; } const l = (x) => (Array.isArray(x) ? x : []).filter((y) => Array.isArray(y) && /^[mt]\d+$/.test(y[0]) && y[1] > 0 && typeof y[2] === 'string'); return o && o.t > 0 ? { t:o.t, n:l(o.n), b:l(o.b) } : null; };
let NYTT = (!DEMO && nyttAv(lsGet(NYTTSPAR, null))) || { t:0, n:[], b:[] };
function sattNytt(v) { const o = v && nyttAv(v); if (!o || o.t === NYTT.t) return false; NYTT = o; lsSet(NYTTSPAR, o); return true; }
/* Tjänsterna som räknas: den valda, annars ens egna. Har man inte valt några räknas alla som inte är dolda.
   Samma tjänst kan vara köpt genom Amazon och har då en annan nyckel, så namnen jämförs. */
function nyaNu(vilka, typ) {
  if (KALLA === 'hyr') return [];
  const namn = (l) => new Set(l.map((k) => platt(tjNamn(k)))), m = mina(), d = namn([...dolda()]), ja = KALLA !== 'allt' && KALLA !== 'mina' ? namn([KALLA]) : m.length ? namn(m) : null, nu = Date.now() / 1000;
  return NYTT[vilka].filter((x) => x[0][0] === (typ === 'tv' ? 't' : 'm') && (vilka === 'n' ? x[1] > nu - 7.5 * 86400 : x[1] > nu && x[1] < nu + 14.5 * 86400))
    .map((x) => ({ k:x[0], nar:x[1], sasong:x[3] || 0, alla:x[2].split(',').map((k) => platt(tjNamn(k))), tj:x[2].split(',').filter((k) => TJ[k] && (ja ? ja.has(platt(tjNamn(k))) : !d.has(platt(tjNamn(k))))) })).filter((x) => x.tj.length);
}
/* "I dag", "I går", "Tisdag". Det som försvinner gör det vid midnatt eller tidigt på morgonen: dagen innan är den sista. */
const dygnFran = (s) => Math.round((new Date(s * 1000).setHours(12, 0, 0, 0) - new Date().setHours(12, 0, 0, 0)) / DYGN);
const storBok = (s) => s[0].toUpperCase() + s.slice(1), datumKort = (s, o) => new Date(s * 1000).toLocaleDateString('sv-SE', o).replace('.', '');
const narKom = (s) => { const d = dygnFran(s); return d >= 0 ? 'I dag' : d === -1 ? 'I går' : d > -7 ? 'I ' + datumKort(s, { weekday:'long' }) + 's' : datumKort(s, { day:'numeric', month:'short' }); };
const sistaDag = (s) => s - 6 * 3600;
const narBort = (s) => { const d = dygnFran(sistaDag(s)); return d <= 0 ? 'Sista dagen i dag' : d === 1 ? 'Till i morgon' : d < 7 ? 'Till ' + datumKort(sistaDag(s), { weekday:'long' }) : 'Till ' + datumKort(sistaDag(s), { day:'numeric', month:'short' }); };
/* antal = raden på startsidan: de mest kända. 0 = Visa alla, i tidsordning. Det TMDB ännu inte har på tjänsten är inte med,
   för då säger filmsidan att den inte finns. */
async function nyaKort(vilka, typ, antal) {
  const bort = utanId(typ), ut = [], har = (KALLA === 'allt' || KALLA === 'mina') && mina().length ? new Set(mina().map((k) => platt(tjNamn(k)))) : null; let l = nyaNu(vilka, typ);
  if (vilka === 'b') { const s = new Set(listan()); l = [...l.filter((x) => s.has(x.k)), ...l.filter((x) => !s.has(x.k))]; }
  for (let i = 0; i < l.length && (!antal || ut.length < antal); i += 24) {
    const del = l.slice(i, i + 24), t = await Promise.all(del.map((x) => Promise.all([tmdb(typ + '/' + x.k.slice(1), { language:'sv-SE' }), tmdb(typ + '/' + x.k.slice(1) + '/watch/providers')]).catch(() => null)));
    del.forEach((x, j) => {
      if (!t[j]) return; const [y, w] = t[j], e = erbjudanden(w), finns = new Set([...e.mina, ...e.andra, ...e.gratis].map((z) => platt(z.namn))), info = { ...infoAv(y), backdrop_path:y.backdrop_path, overview:y.overview };
      x.tj = x.tj.filter((k) => finns.has(platt(tjNamn(k)))); if (!x.tj.length || info.genre_ids.some((g) => bort.includes(g))) return;
      /* Går den redan att se på en annan av ens tjänster är den varken ny eller på väg bort för en själv. */
      if (har && !x.sasong && [...e.mina, ...e.gratis].some((z) => har.has(platt(z.namn)) && !x.alla.includes(platt(z.namn)))) return;
      ut.push({ x, t:{ ...info, under:vilka === 'n' ? narKom(x.nar) + (x.sasong ? ' · Säsong ' + x.sasong : '') : narBort(x.nar) } });
    });
  }
  const v = antal ? ut.slice(0, antal) : ut; if (!antal) v.sort((a, b) => (a.x.nar - b.x.nar) * (vilka === 'n' ? -1 : 1));
  return v.map((y) => kort(y.t, typ));
}
/* Står på titelsidan när den snart försvinner från en tjänst man har. */
function snartBorta(k) {
  const x = NYTT.b.find((y) => y[0] === k && y[1] > Date.now() / 1000), m = new Set(mina().map((y) => platt(tjNamn(y)))), tj = x ? x[2].split(',').filter((y) => TJ[y] && (TJ[y].gratis || m.has(platt(tjNamn(y))))) : [];
  return tj.length ? '<p class="snart">Försvinner från ' + esc(ochLista(tj.map(tjNamn))) + '. Sista dagen är ' + ({ 0:'i dag', 1:'i morgon' }[dygnFran(sistaDag(x[1]))] || datumKort(sistaDag(x[1]), { weekday:'long', day:'numeric', month:'long' })) + '.</p>' : '';
}
const EGNARADER = { vecka:['Nytt i veckan', (typ, n) => nyaKort('n', typ, n)], snart:['Försvinner snart', (typ, n) => nyaKort('b', typ, n)], serier:['Filmserier', (typ, n) => serieKorten(n && 12)] };

/* ===================== Navigering ===================== */
let SENAST = '';
/* Sidorna man öppnat en titel, en person eller en filmserie från ligger kvar här, den senaste sist, så att man
   kommer tillbaka till samma plats med allt som redan hämtats. De släpps när man går någon annanstans. */
let LAMNADE = [];
const DJUPA = /^#(film|serie|person|samling)\/\w+$/, LISTOR = /^#(alla\/\w+|minlista|tipslistan|sedda|sokning|slumpa|person\/\w+|samling\/\w+)$/;
const lamnad = (rot) => LAMNADE.some((x) => x.dom && x.dom.contains(rot));
function lamna(h, y) {
  const x = { h, y, dom:null }; if (h === '#slumpa' || !LISTOR.test(h)) return x;   // ritas ändå om direkt ur minnet
  if (ovrig.querySelector('.vantar') || (h === '#sokning' && !($('traffar') && $('traffar').dataset.klar === sokMarke(SOKT)))) return x;
  const f = ovrig.querySelector('.filterrad'); x.rad = f ? f.scrollLeft : 0; x.rubrik = ($('topprad').querySelector('h1') || {}).textContent || '';
  x.dom = document.createElement('div'); x.dom.append(...ovrig.childNodes); return x;
}
function aterstall(x) {
  ++tur; ovrig.replaceChildren(...x.dom.childNodes); x.dom = null; topp(x.rubrik, true);
  if (x.h === '#sokning') { $('sok').value = SOKT; $('sokrensa').hidden = !SOKT; }
  const f = ovrig.querySelector('.filterrad'); if (f) f.scrollLeft = x.rad;
  for (const e of ovrig.querySelectorAll('[data-dom]')) if (!e.querySelector('.dom')) OGA.observe(e);
  if (x.h === '#minlista') visaLista(); else if (x.h === '#sedda') visaSedda(); else if (x.h === '#tipslistan') visaTipslista(); else ritaMarken();
}
function visa_() {
  const h = location.hash, m = /^#(film|serie)\/(\d+)$/.exec(h), a = /^#alla\/(\w+)$/.exec(h), pers = /^#person\/(\d+)$/.exec(h), saml = /^#samling\/(\d+|marvel)$/.exec(h);
  const hemma = !m && !a && !pers && !saml && h !== '#minlista' && h !== '#sedda' && h !== '#tipslistan' && h !== '#tjanster' && h !== '#sokning' && h !== '#slumpa' && h !== '#slumpfilter' && h !== '#svajpa' && h !== '#installningar';
  const y = scrollY, samma = h === SENAST;
  if (SENAST === '' && !hem.hidden) hemScroll = y;
  let ater = null;
  if (!samma) {
    markSlut(true);
    const i = LAMNADE.findIndex((x) => x.h === h);
    if (i >= 0) { ater = LAMNADE[i]; LAMNADE.length = i; }
    else if (!DJUPA.test(h)) LAMNADE = [];
    else if (DJUPA.test(SENAST) || LISTOR.test(SENAST)) { LAMNADE.push(lamna(SENAST, y)); if (LAMNADE.length > 8) LAMNADE.shift(); }
  } else if (!DJUPA.test(h)) LAMNADE = [];
  stangTipsark(); stangSett(); stangAvis();
  if (h.startsWith('#bjud/')) { visaBjuden(h); return; }
  if (h.startsWith('#tv/')) { visaTvPar(h); return; }
  document.title = APPNAMN;
  $('topp').hidden = false; hem.hidden = !hemma; ovrig.hidden = hemma;
  if (hemma) ovrig.innerHTML = '';
  if (m && !DEMO && !val('nyckel') && !cred() && !GAST) { visaUtanApp(m[1] === 'serie' ? 'tv' : 'movie', +m[2]); kalla(); ritaInstall(); return; }
  if (!hemma && !DEMO && !val('nyckel') && h !== '#tjanster' && h !== '#installningar') { location.replace('#'); return; }
  if (h === '#slumpa' || h === '#svajpa') slFolj();
  if (m) { const klar = visaTitel(m[1] === 'serie' ? 'tv' : 'movie', +m[2]); if (ater && ater.y) klar.then(() => { if (location.hash === h && !scrollY) scrollTo(0, ater.y); }); hamtaBetyg(3e4); }
  else if (h === '#installningar') { if (TVLAGE) tvInstallningar(); else visaInstallningar(); }
  else if (ater && ater.dom) { aterstall(ater); hamtaBetyg(3e4); }
  else if (pers) visaPerson(+pers[1]); else if (saml) visaSerie(saml[1]); else if (a) visaAlla(a[1]); else if (h === '#minlista') { visaLista(); hamtaBetyg(3e4); } else if (h === '#sedda') { visaSedda(); hamtaBetyg(); } else if (h === '#tipslistan') { visaTipslista(); hamtaBetyg(3e4); } else if (h === '#tjanster') visaTjanster(); else if (h === '#sokning') visaSok(); else if (h === '#slumpfilter') visaSlumpFilter(); else if (h === '#svajpa') { visaSvajpa(); hamtaBetyg(3e4); } else if (h === '#slumpa') { visaSlumpa(); hamtaBetyg(3e4); }
  else visaHem();
  scrollTo(0, hemma ? hemScroll : ater ? ater.y : samma ? y : 0);
  SENAST = hemma ? '' : h; if (hemma) stegIn = 0;
  kalla(); ritaInstall(); if (hemma) avisFraga();
}
/* Hur många steg in i appen man är: pilen går bakåt så länge det finns något att
   gå tillbaka till, annars hem. */
let stegIn = 0;
addEventListener('hashchange', () => { sparaNu(); visa_(); });
function bakat() { if (MARK) markSlut(); else if (stegIn > 0) { stegIn--; history.back(); } else location.hash = ''; }
/* TMDB kräver att källan anges i appen. Den står bara på sidan Inställningar, med appens version under. */
function kalla() {
  $('kalla').hidden = location.hash !== '#installningar';
  $('kalla').innerHTML = $('kalla').hidden ? '' : (DEMO ? '' : '<img src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg" alt="TMDB" data-bort>'
    + 'Titlar och bilder kommer från TMDB, tjänsterna från JustWatch' + (val('prisnyckel') ? ', priserna från Movie of the Night' : '') + (val('imdbnyckel') ? ', IMDb-betygen från OMDb' : '') + '. This product uses the TMDB API but is not endorsed or certified by TMDB.<br>') + APPNAMN.replace('&', '&amp;') + ' ' + FILM_VERSION;
}

/* ===================== Utseende =====================
   Valet gäller bara den här enheten. temaSatt() ligger i index.html, så att
   sidan har rätt färger redan vid första målningen. */
const temaKn = (k, t, pa) => '<button data-utseende="' + k + '" aria-pressed="' + pa + '">' + t + '</button>', temaVal = () => lsGet('film_tema', '') || 'auto';
const temaNamn = () => ({ light:'Ljust', dark:'Mörkt' }[temaVal()] || 'Auto');
const temaInne = () => '<p>Auto följer telefonen, eller Dashboard när appen öppnas därifrån.</p><div class="seg" role="group" aria-label="Utseende">' + [['auto', 'Auto'], ['light', 'Ljust'], ['dark', 'Mörkt']].map((x) => temaKn(x[0], x[1], temaVal() === x[0])).join('') + '</div>';
/* Tv:n har ett eget kort (tv/tv.js). Där är mörkt det vanliga. */
const temaKort = () => '<div class="kort"><h3>Utseende</h3><div class="seg" role="group" aria-label="Utseende">' + temaKn('dark', 'Mörkt', temaVal() !== 'light') + temaKn('light', 'Ljust', temaVal() === 'light') + '</div></div>';
function valjTema(k) {
  lsSet('film_tema', k === 'auto' ? '' : k); temaSatt();
  for (const b of document.querySelectorAll('[data-utseende]')) b.setAttribute('aria-pressed', b.dataset.utseende === k);
  const l = document.querySelector('#s-temakort small'); if (l) l.textContent = temaNamn();
}
try { matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => temaSatt()); } catch (e) {}

/* ===================== Aviseringar =====================
   Minidatorn skickar en avisering när någon tipsar en, och när något man sparat kommer till en
   av ens tjänster (server/avis.js). Här slås de på för enheten: webbläsaren ger en adress att
   skicka till, och den sparas som en egen rad ('n<enhet>.<person>', se ovan). Meddelandet tas
   emot av sw.js. Saknas minidatorns nyckel syns ingenting av det här. */
const AVISSPAR = 'film_avis', PUSHSPAR = 'film_push_v1';
let AVIS = {};   // { id: enheten, pa: 1 (0 = avslaget här), fragad: 1 }
/* Appen kan vara öppen på två ställen, till exempel i Dashboard och i Chrome, med samma lagring.
   Läs därför alltid om först, annars visar och sparar den ena det som gällde när den öppnades. */
const lasAvis = () => (AVIS = lsGet(AVISSPAR, null) || {});
lasAvis();
let PUSHNYCKEL = lsGet(PUSHSPAR, ''), avisFel = '', avisJobb = false, avisKollar = false, avisFragat = false;
const sparaAvis = (o) => { AVIS = { ...lasAvis(), ...o }; lsSet(AVISSPAR, AVIS); };
addEventListener('storage', (e) => { if (e.key === AVISSPAR) { lasAvis(); if (AVIS.fragad) stangAvis(); ritaAvis(); } });
function sattPushnyckel(n) {
  if (typeof n !== 'string' || !/^[\w-]{87}$/.test(n) || n === PUSHNYCKEL) return;
  PUSHNYCKEL = n; lsSet(PUSHSPAR, n); setTimeout(ritaAvis, 0);
}
/* Väggplattan och tv:n är allas och ska inte ha några. */
const AVISRAM = Q.get('avis') === '1' && self !== top;   // se avisvakt.js
const avisPlats = () => !DEMO && !TVLAGE && Q.get('vagg') !== '1' && (self === top || AVISRAM) && !!PUSHNYCKEL && !!jagId();
const avisKan = () => 'serviceWorker' in navigator && 'PushManager' in window && typeof Notification !== 'undefined' && isSecureContext;
/* På Android gäller tillåtelsen hela domänen och tas från den app som öppnades senast. Installeras Film & Serier,
   eller öppnas en annan app härifrån som inte får avisera, nollställs den och prenumerationen dör, utan att någon
   sagt nej. Då ska appen säga det och fråga igen, inte visa På. */
const avisTappad = () => !!AVIS.pa && avisKan() && Notification.permission === 'default';
const avisRad = () => 'n' + AVIS.id + '.' + jagId();
const GAMMALAVIS = /\/dashboard\/film\/avis\/$/;
/* Har någon av appens mottagare en prenumeration, eller bara den på adressen bara? */
async function avisFinns(bara) {
  for (const x of await navigator.serviceWorker.getRegistrations()) if ((x.scope === ADRESS || (!bara && GAMMALAVIS.test(x.scope))) && await x.pushManager.getSubscription()) return true;
  return false;
}
async function avisReg() {
  /* På den gamla adressen gäller den gamla mottagaren, som ligger kvar där. */
  const r = await (GAMMAL ? navigator.serviceWorker.register(new URL('../dashboard/film/avis.js', ADRESS).href, { scope:new URL('../dashboard/film/avis/', ADRESS).href, updateViaCache:'none' }) : navigator.serviceWorker.register(ADRESS + 'sw.js', { updateViaCache:'none' }));
  if (!r.active) await new Promise((ja, nej) => {
    const w = r.installing || r.waiting; setTimeout(() => nej(new Error('tog för lång tid')), 10000);
    const kolla = () => { if (r.active || w.state === 'activated') ja(); else if (w.state === 'redundant') nej(new Error('gick inte att starta')); }; w.addEventListener('statechange', kolla); kolla();
  });
  return r;
}
/* Ser till att webbläsaren har en prenumeration för rätt nyckel, och att raden stämmer. ny = gör om den. */
async function avisTeckna(ny) {
  if (GAMMAL && !ny && await avisFinns(ADRESS)) return;   // telefonen har redan flyttat till den nya adressen
  const r = await avisReg(), nyckel = Uint8Array.from(atob(PUSHNYCKEL.replace(/-/g, '+').replace(/_/g, '/') + '='), (c) => c.charCodeAt(0));
  let p = await r.pushManager.getSubscription();
  const gammal = p && p.options && p.options.applicationServerKey;
  if (p && (ny || (gammal && String(new Uint8Array(gammal)) !== String(nyckel)))) { await p.unsubscribe(); p = null; }
  if (!p) p = await r.pushManager.subscribe({ userVisibleOnly:true, applicationServerKey:nyckel });
  const j = p.toJSON(), v = [j.endpoint, j.keys.p256dh.replace(/=+$/, ''), j.keys.auth.replace(/=+$/, '')];
  if (!AVIS.id) sparaAvis({ id:[...crypto.getRandomValues(new Uint8Array(8))].map((x) => (x % 36).toString(36)).join('') });
  const bytt = avisSkriv(v);
  /* Den som öppnat den nya adressen ska få allt därifrån, inte också från den gamla. Den gamla stängs först när den nya har
     kommit fram: stängdes appen dessförinnan skickade minidatorn till en död adress tills appen öppnades igen (v1.17.0). */
  const gamla = GAMMAL ? [] : (await navigator.serviceWorker.getRegistrations()).filter((x) => GAMMALAVIS.test(x.scope));
  if (bytt || gamla.length) await synka();
  if (gamla.length && SPARLAGE !== 'homey') return;
  for (const x of gamla) { const q = await x.pushManager.getSubscription(); if (q) await q.unsubscribe(); await x.unregister(); }
}
/* v = adressen eller 0. Har enheten bytt person ska den förra inte få något hit, och står samma
   adress på två rader kommer allt dubbelt. */
function avisSkriv(v) {
  const rad = avisRad(), l = seddData(), andra = Object.keys(l).filter((n) => /^n[a-z0-9]{8}\./.test(n) && n !== rad && l[n][0] && (n.startsWith('n' + AVIS.id + '.') || (v && l[n][0][0] === v[0])));
  if (!andra.length && JSON.stringify((l[rad] || [0])[0]) === JSON.stringify(v)) return false;
  andraSedda((alla, nu) => { const satt_ = (n, x) => { alla[n] = [x, Math.max(nu, alla[n] ? alla[n][1] + 1 : 0)]; }; andra.forEach((n) => satt_(n, 0)); if (jagId()) satt_(rad, v); });
  return true;
}
async function avisPa() {
  if (avisJobb) return; avisJobb = true; avisFel = ''; let gick = false;
  try {
    const lov = await Notification.requestPermission();   // först, medan trycket räknas
    if (lov === 'granted') { ritaAvis(); await avisTeckna(); sparaAvis({ pa:1 }); gick = true; avisFragat = false; await synka(); }
    else if (lov !== 'denied') avisFel = 'Webbläsaren fick inget svar. Försök igen.';
  } catch (e) { avisFel = 'Det gick inte att slå på aviseringar (' + ((e && e.message) || e) + ').'; }
  avisJobb = false; sparaAvis({ fragad:1 }); stangAvis(); ritaAvis();
  toast(gick ? 'Aviseringarna är på. Den första kommer om en liten stund.' : Notification.permission === 'denied' ? 'Aviseringar är blockerade i webbläsaren' : 'Det gick inte att slå på aviseringar');
}
async function avisAv() {
  sparaAvis({ pa:0 }); avisFel = ''; avisSkriv(0); ritaAvis(); toast('Aviseringarna är av');
  try { for (const x of await navigator.serviceWorker.getRegistrations()) if (x.scope === ADRESS || GAMMALAVIS.test(x.scope)) { const p = await x.pushManager.getSubscription(); if (p) await p.unsubscribe(); } } catch (e) {}
}
/* Varje gång appen eller Inställningar öppnas. Webbläsaren avgör om de är på: finns det en prenumeration
   är de det, om man inte har stängt av dem här. Den kan ha bytt adress, och minidatorn stänger av en
   som slutat svara. Ett nej i webbläsaren kan komma från en annan app på domänen (se avisTappad), så valet här
   står kvar och gäller igen när tillåtelsen kommer tillbaka. */
async function avisKolla() {
  lasAvis(); if (avisJobb || avisKollar || AVIS.pa === 0 || !avisPlats() || !avisKan()) return;
  avisKollar = true;
  try {
    if (Notification.permission === 'granted') {
      if (!AVIS.pa && await avisFinns()) sparaAvis({ pa:1, fragad:1 });
      if (AVIS.pa && SPARLAGE !== 'fel') { const r = seddData()[avisRad()]; await avisTeckna(!!r && r[0] === 0); }
    }
  } catch (e) {} finally { avisKollar = false; ritaAvis(); }
}
/* Android ändrar tillåtelsen en stund efter att appen har öppnats. */
try { navigator.permissions.query({ name:'notifications' }).then((s) => { s.onchange = () => { if (forstaSynk) avisKolla().then(avisFraga); else ritaAvis(); }; }, () => {}); } catch (e) {}
/* Frågan ställs en gång, på startsidan. Sedan finns valet under Inställningar. Har telefonen nollställt
   tillåtelsen ställs den igen, högst en gång varje gång appen öppnas, och då på vilken sida som helst: den som öppnar appen
   från en avisering hamnar på en titel och fick annars aldrig veta att det var den sista (v1.17.1). */
function avisFraga() {
  lasAvis(); if (!forstaSynk || (hem.hidden && (!avisTappad() || /^#(bjud|tv)\//.test(location.hash))) || document.hidden || ((AVIS.fragad || AVIS.pa) && (!avisTappad() || avisFragat)) || !avisPlats() || !avisKan() || Notification.permission === 'denied' || document.querySelector('dialog[open]')) return;
  let d = $('avisark'); if (!d) { d = document.createElement('dialog'); d.id = 'avisark'; d.className = 'ark'; d.setAttribute('aria-labelledby', 'avisrubrik'); document.body.append(d); d.addEventListener('cancel', avisNej); }
  const igen = avisTappad(); avisFragat = true;
  d.innerHTML = '<div><div class="ark-h"><span class="avisik">' + IK.klocka + '</span><div><h2 id="avisrubrik" tabindex="-1">' + (igen ? 'Slå på aviseringarna igen' : 'Vill du ha aviseringar?') + '</h2><p>' + (igen ? 'Telefonen har nollställt tillåtelsen, så just nu kommer inga. Det händer oftast när appen har installerats.' : 'Du får veta när någon tipsar dig, och när något du har sparat kommer till en av dina tjänster.') + '</p></div></div>'
    + '<button class="knapp pri" data-gor="avispa" style="margin-top:18px">Ja, slå på</button><button class="knapp" data-gor="avisnej">Inte nu</button><p class="avisnot">Du kan ändra dig under Inställningar.</p></div>';
  d.showModal(); $('avisrubrik').focus({ preventScroll:true });
}
/* Inte nu. Var de på förut räknas de som avstängda, så att frågan inte kommer varje gång. */
function avisNej() { if (avisTappad()) { avisSkriv(0); sparaAvis({ fragad:1, pa:0 }); } else sparaAvis({ fragad:1 }); ritaAvis(); }
const stangAvis = () => { const d = $('avisark'); if (d && d.open) d.close(); };
function ritaAvis() {
  const e = $('aviskort'); if (!e) return; if (!avisPlats()) { insSatt('aviskort', '', ''); return; }
  const nekad = avisKan() && Notification.permission === 'denied', tappad = avisTappad(), pa = !!AVIS.pa && !nekad && !tappad, kn = (k, t, pri) => '<div class="knappar"><button class="knapp' + (pri ? ' pri' : '') + '" data-gor="' + k + '"' + (avisJobb ? ' disabled' : '') + '>' + t + '</button></div>';
  insSatt('aviskort', !avisKan() ? 'Går inte att slå på här' : nekad ? 'Blockerade i webbläsaren' : tappad ? 'Behöver tillåtas igen' : pa ? 'På' : 'Av', '<p>' + (!avisKan() ? (TELEFON_IOS && !iFonster() ? 'På iPhone fungerar de när appen ligger på hemskärmen. Tryck på Dela, välj Lägg till på hemskärmen och öppna appen därifrån.' : 'Den här webbläsaren kan inte ta emot aviseringar.') + '</p>'
    : nekad ? 'De är blockerade i webbläsaren. Tryck på ikonen till vänster om adressen, eller håll ner appens ikon och välj appinfo, och tillåt aviseringar. Öppna sedan appen igen.</p>'
    : tappad ? 'Telefonen har nollställt tillåtelsen, så just nu kommer inga. Det händer oftast när appen har installerats.</p>' + kn('avispa', 'Slå på igen', 1)
    : pa ? 'På för den här enheten. Du får veta när någon tipsar dig, och när något du har sparat kommer till en av dina tjänster.</p>' + kn('avisav', 'Stäng av')
    : 'Få veta när någon tipsar dig, och när något du har sparat kommer till en av dina tjänster. Gäller bara den här enheten.</p>' + kn('avispa', 'Slå på', 1))
    + (avisFel ? '<p class="fel" role="alert">' + esc(avisFel) + '</p>' : ''));
}
/* Ett tryck på en avisering när appen redan är öppen. */
if ('serviceWorker' in navigator && !TVLAGE && isSecureContext) { if (!GAMMAL) avisReg().catch(() => {}); navigator.serviceWorker.addEventListener('message', (e) => {
  const h = e.data && e.data.filmGa; if (typeof h !== 'string' || !/^#[\w/]*$/.test(h)) return;
  if (h !== (location.hash || '#')) { stegIn++; location.hash = h; } hamtaBetyg();
}); }

/* ===================== Installation =====================
   En egen knapp, så att ingen behöver leta i Chromes meny. beforeinstallprompt kommer bara när en
   installation blir en riktig app. */
let installEvent = null;
const iFonster = () => { try { return !!(navigator.standalone || ['standalone', 'fullscreen', 'minimal-ui'].some((m) => matchMedia('(display-mode: ' + m + ')').matches)); } catch (e) { return false; } };
function ritaInstall() {
  const kan = !!installEvent && !iFonster(), flytta = GAMMAL && !TVLAGE && Q.get('vagg') !== '1';
  $('installrad').hidden = !(kan || flytta) || hem.hidden || !!lsGet(flytta ? 'film_flytt_dolj' : 'film_install_dolj2', 0);
  if (flytta) $('installrad').firstElementChild.lastChild.textContent = 'Film & Serier finns nu som egen app';
  const k = $('installkort'); if (!k) return;
  /* Väggplattan ska inte ha någon egen app. Körs Film & Serier redan för sig finns inget att visa. */
  if (Q.get('vagg') === '1' || (iFonster() && !FRAN)) { insSatt('installkort', '', ''); return; }
  if (flytta) { insSatt('installkort', 'Skild från Dashboard', '<p>Film &amp; Serier har fått en egen adress. Installera den därifrån, så skiljs den och dess aviseringar från Dashboard. Dina betyg och listor följer med. Den här fungerar också som förut.</p><div class="knappar"><button class="knapp pri" data-gor="installera">Öppna den nya</button><button class="knapp" data-gor="kopiera">Kopiera adressen</button></div>', 'Ny egen app'); return; }
  insSatt('installkort', 'Egen ikon på hemskärmen', kan
    ? '<p>Då får ' + esc(APPNAMN) + ' en egen ikon på hemskärmen.</p><div class="knappar"><button class="knapp pri" data-gor="installera">Installera</button></div>'
    : iFonster()
      ? '<p>Det går inte inifrån Dashboard. Kopiera adressen, öppna den i Chrome och tryck på Installera där.</p><div class="knappar"><button class="knapp pri" data-gor="kopiera">Kopiera adressen</button></div>'
      : '<p>Knappen kommer när webbläsaren är redo. Syns den inte: öppna menyn i Chrome och välj Lägg till på startskärmen. På iPhone: tryck på Dela och välj Lägg till på hemskärmen.</p>');
}
function installera() {
  if (GAMMAL) { location.href = ADRESS; return; }
  const e = installEvent; if (!e) return;
  /* Frågan går bara att ställa en gång. Chrome skickar en ny händelse om den går att ställa igen. */
  installEvent = null; e.prompt();
  Promise.resolve(e.userChoice).catch(() => {}).then(ritaInstall);
}
function kopieraAdress() {
  const visa = () => toast(ADRESS.replace(/^https?:\/\//, ''));
  try { navigator.clipboard.writeText(ADRESS).then(() => toast('Adressen är kopierad'), visa); } catch (e) { visa(); }
}
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; ritaInstall(); });
addEventListener('appinstalled', () => { installEvent = null; toast(APPNAMN + ' är installerad'); ritaInstall(); });

let toastTid = 0;
function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastTid); toastTid = setTimeout(() => $('toast').classList.remove('on'), 2400); }
const tillDashboard = () => { location.href = new URL('../dashboard/', ADRESS).href; };

let tryckt = null; document.addEventListener('pointerdown', (e) => { tryckt = e.target; }, true);
document.addEventListener('click', (ev) => {
  const lank = ev.target.closest('a[href^="#"]'); if (lank && MARK && lank.closest('#alla')) { ev.preventDefault(); markVaxla(markNyckel(lank)); return; }
  if (lank) { insMal = lank.dataset.ins || ''; if (lank.getAttribute('href') !== location.hash) stegIn++; return; }
  /* Utanför rutan. Ett drag på skalan som slutar där utanför räknas inte. */
  if (ev.target.id === 'tipsark' || ev.target.id === 'settark') { if (tryckt === ev.target) ev.target.close(); return; }
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.gor !== 'betygavbryt' && !b.dataset.betyg) sparaNu();
  const d = b.dataset, ga = (h) => { stegIn++; location.hash = h; };
  if (d.typ) { TYP = d.typ; lsSet('film_typ', TYP); if (paSok()) visaFilter(); else visaHem(); }
  else if (d.kalla && paSok()) { sattKalla(d.kalla); for (const x of ovrig.querySelectorAll('[data-kalla]')) x.setAttribute('aria-pressed', x.dataset.kalla === KALLA); raknaFilter(); }
  else if (d.kalla) { sattKalla(d.kalla); behallRad(); }
  else if (d.alla) ga('#alla/' + d.alla);
  else if (d.samling) ga('#samling/' + d.samling);
  else if (d.spara) {
    const har = listan().includes(d.spara), v = $('mittbetyg');
    if (!jagId()) {
      if (v) { skaSparas = d.spara; v.scrollIntoView({ block:'center' }); toast(kanValja() ? 'Välj vem du är, så sparas den i din lista' : 'Enheten är inte kopplad till någon än'); }
      return;
    }
    spara(d.spara, !har);
    b.setAttribute('aria-pressed', !har); toast(har ? 'Borttagen från min lista' : 'Sparad i min lista');
  } else if (d.betyg) tryckBetyg(Number(d.betyg));
  else if (d.settk) {
    const x = (SLUMP.fram || []).find((y) => y.typ[0] + y.t.id === d.settk);
    if (x) oppnaSett(d.settk, x.t, () => { ritaSlumpa(); const e = ovrig.querySelector('.slk a[href="' + adress(x.typ, x.t.id) + '"]'); if (e) e.focus({ preventScroll:true }); });
  } else if (d.svajpa === 'sett') { const x = SV.ko[0]; if (x) oppnaSett(x.k, x.t, () => { if (SV.ko[0] === x) svajpa('sett'); }); }
  else if (d.svajpa) svajpa(d.svajpa);
  else if (d.gor === 'svajpsida') ga('#svajpa');
  else if (d.gor === 'svangra') svAngra();
  else if (d.gor === 'svigen') { SV.fel = null; svRita(); }
  else if (d.gor === 'svborjaom') { if (!DEMO) lsSet(SVNEJ, {}); SV = null; visaSvajpa(); }
  else if (d.gor === 'svfilter') { svFilter = true; ga('#slumpfilter'); }
  else if (d.lista) { if (d.lista !== location.hash) location.replace(d.lista); }   // byter flik utan nytt steg bakåt
  else if (d.tj) {
    const m = radMina(), har = m.includes(d.tj);
    sattMina(har ? m.filter((x) => x !== d.tj) : [...m, d.tj]); b.setAttribute('aria-checked', !har);
    if ($('doldkort')) $('doldkort').innerHTML = doldInne($('flerdolda') && !$('flerdolda').hidden);
  } else if (d.dold) { const pa = !dolda().has(d.dold); sattDold(d.dold, pa); b.setAttribute('aria-checked', pa); toast(tjNamn(d.dold) + (pa ? ' är dold' : ' visas igen')); }
  else if (d.f) { valjFilter(d.f); filterMarken(); } else if (d.steg) { betygSatt(Number(filterNu().betyg || BMIN) + d.steg / 10); filterMarken(); }
  else if (d.utseende) valjTema(d.utseende);
  else if (d.gor === 'filter' || d.gor === 'sok') { SOKT = ''; SOKSORT = ''; SOKF = SOKTOMT(); ga('#sokning');
    /* Fokus i samma tryck, annars öppnar telefonen inte tangentbordet. */
    if (d.gor === 'sok') { $('sok').value = ''; topp('Sök och filtrera', true); $('sok').focus({ preventScroll:true }); }
  }
  else if (d.gor === 'sokfrensa') { SOKF = SOKTOMT(); sokNu(SOKT); }
  else if (d.gor === 'allarensa') { const k = location.hash.slice(6), v = ALLAVAL[TYP + k]; v.genre = v.betyg = ''; visaAlla(k); }
  else if (d.gor === 'filterklar') { hemScroll = 0; bakat(); }
  else if (d.gor === 'filterrensa') { F = TOMT(); sparaUtan(); if (KALLA === 'hyr') sattKalla('allt'); visaFilter(); }
  else if (d.gor === 'bak') bakat();
  else if (d.gor === 'markera') { if (MARK) markSlut(); else markStart(); }
  else if (d.gor === 'markdela') markDela();
  else if (d.gor === 'tipsa') oppnaTips();
  else if (d.gor === 'tipsstang') stangTipsark();
  else if (d.gor === 'settstang') stangSett();
  else if (d.gor === 'tipsskicka') skickaTips();
  else if (d.gor === 'tipsdela') delaTips(b);
  else if (d.tipstill) valjTipsTill(d.tipstill, b);
  else if (d.tipsur) { stangTips([d.tipsur], true); visaTipslista(); toast('Borttagen ur Tips'); }
  else if (d.tipsbort) { stangTips(d.tipsbort.split(' ')); if (TVLAGE) $('tipsrad').innerHTML = ''; ritaTips(); toast(TVLAGE ? 'Borttagen från startsidan' : (d.tipsbort.includes(' ') ? 'Tipsen' : 'Tipset') + ' ligger kvar i Min lista'); }
  else if (d.gor === 'slumpsida') ga('#slumpa');
  else if (d.gor === 'slumpa') slumpa();
  else if (d.gor === 'slfilter') { svFilter = false; ga('#slumpfilter'); }
  else if (d.gor === 'slfrensa') { SLF = SLTOMT(); slSparaUtan(); slGlom(); visaSlumpFilter(); }
  else if (d.gor === 'slfklar') { if (!svFilter) slumpa(); if (stegIn > 0) bakat(); else location.replace('#slumpa'); }
  else if (d.tittar) { const l = tittar(), ny = l.includes(d.tittar) ? l.filter((x) => x !== d.tittar) : [...l, d.tittar]; if (ny.length) { if (location.hash === '#slumpfilter') slFilterVal(() => sattTittar(ny), '[data-tittar="' + d.tittar + '"]'); else slumpVal(() => sattTittar(ny)); } else toast('Minst en behöver titta'); }
  else if (d.sltyp) slFilterVal(() => { SLUMP.typ = d.sltyp; }, '[data-sltyp="' + d.sltyp + '"]');
  else if (d.slkalla) slFilterVal(() => { SLUMP.kalla = d.slkalla; }, '[data-slkalla="' + d.slkalla + '"]');
  else if (d.gor === 'dashboard') tillDashboard();
  else if (d.gor === 'lista') ga('#minlista');
  else if (d.gor === 'installningar') ga('#installningar');
  else if (d.gor === 'tjanster') ga('#tjanster');
  else if (d.gor === 'igen') { HEMMARKE = ''; visa_(); }
  else if (d.vem) bytTill(d.vem);
  else if (d.gor === 'bytjag' || d.gor === 'vemavbryt') { byterJag = d.gor === 'bytjag'; andrarBetyg = false; ritaVem(); }
  else if (d.gor === 'betygandra' || d.gor === 'betygavbryt') visaSkala(d.gor === 'betygandra');
  else if (d.gor === 'taoverlista') { taOverLista(); toast('Listan är din nu'); visaLista(); }
  else if (d.gor === 'taover') { taOverBetyg(); toast('Betygen är dina nu'); ritaVem(); if (location.hash === '#sedda') visaSedda(); }
  else if (d.gor === 'bortperson') { const id = jagId(); andraSedda((l, nu) => { l['p.' + id] = ['', nu]; }); bytTill(''); }
  else if (d.gor === 'listrensa') { LF = SOKTOMT(); ritaLista(); }
  else if (d.gor === 'seddrensa') { SF = SEDDTOMT(); ritaSedda(); }
  else if (d.gor === 'avispa') avisPa();
  else if (d.gor === 'avisnej') { avisNej(); stangAvis(); }
  else if (d.gor === 'avisav') avisAv();
  else if (d.gor === 'installera') installera();
  else if (d.gor === 'installdolj') { lsSet(GAMMAL ? 'film_flytt_dolj' : 'film_install_dolj2', 1); ritaInstall(); }
  else if (d.gor === 'kopiera') kopieraAdress();
  else if (d.gor === 'flerdolda') { $('flerdolda').hidden = false; b.remove(); }
  else if (d.gor === 'flertj') { $('flertj').hidden = false; b.remove(); }
  else if (d.gor === 'tvkoppla') kopplaTv(b);
  else if (d.gor === 'tvkopplafran') tvGlom();
  else if (d.gor === 'tvut' || d.gor === 'tvin') tvKant(d.gor === 'tvin' ? 1 : -1);
  else if (d.bjudskicka) skickaLank(d.bjudskicka);
  else if (d.bjudfraga || d.gor === 'bjudavbryt') { bjudFraga = d.bjudfraga || ''; ritaBjud(); }
  else if (d.bjudny) bjudAndra(b, () => nyLank(d.bjudny), 'Den nya länken är klar att skicka');
  else if (d.bjudav) bjudAndra(b, async () => {
    const f = INBJ[d.bjudav], ok = await sparaInbj(d.bjudav, [f[0], Math.max(Math.floor(Date.now() / 1000), f[1] + 1), 0, f[3] || []]);
    /* Utan namn går tv:n inte att välja som mottagare. Den får det tillbaka när den kopplas igen. */
    if (ok && d.bjudav === TVID) andraSedda((l, nu) => { const r = l['p.' + TVID]; l['p.' + TVID] = ['', r ? Math.max(nu, r[1] + 1) : nu]; });
    return ok;
  }, d.bjudav === TVID ? 'Tv:n är frånkopplad' : 'Länken är avstängd');
  else if (d.gor === 'bjudkopiera') kopiera(location.href, 'Länken är kopierad');
  else if (d.gor === 'bjudhem') location.replace('#');
  else if (d.gor === 'bjudfortsatt') oppnaLank(lasLank(location.hash));
  else if (d.gor === 'synkaom') { synka().then(efterSynk); ritaBjud(); }
  else if (d.gor === 'gastigen') { gastForsok = 0; GASTLAGE = ''; visaStart(); synka().then(efterSynk); }
  else if (d.gor === 'demo') { DEMO = true; UTBUD = null; HEMMARKE = ''; visa_(); }
  else if (d.gor === 'demoslut') { DEMO = false; UTBUD = null; HEMMARKE = ''; stegIn = 0; location.hash = ''; }
});
document.addEventListener('input', (ev) => { if (ev.target.id === 'breg') { betygSatt(Number(ev.target.value)); filterMarken(); } });
document.addEventListener('change', (ev) => {
  const id = ev.target.dataset && ev.target.dataset.sort, v = ev.target.value; if (id === undefined) return;
  if (id === 'hem') { F.sort = v; behallRad(); }
  else if (id === 'sedda') { SEDDORDN = v; ritaSedda(); }
  else if (id.startsWith('sedda:')) { SF[id.slice(6)] = v; ritaSedda(); }
  else if (id === 'lista') { LISTSORT = v; ritaLista(); }
  else if (id.startsWith('listf:')) { LF[id.slice(6)] = v; ritaLista(); }
  else if (id === 'sok') { SOKSORT = v; sokNu(SOKT); }
  else if (id.startsWith('sokf:')) { SOKF[id.slice(5)] = v; sokNu(SOKT); }
  else { const [f, k] = id.split(':'); ALLAVAL[TYP + k][{ alla:'sort', allag:'genre', allab:'betyg' }[f]] = f === 'alla' ? v || 'popular' : v; visaAlla(k); }
  const ny = document.querySelector('[data-sort="' + id + '"]'); if (ny) ny.focus({ preventScroll:true });
});
document.addEventListener('submit', (ev) => {
  ev.preventDefault();
  if (ev.target.dataset.nyckel) sparaNyckel(ev.target); else if (ev.target.dataset.person) sparaPerson(ev.target); else if (ev.target.dataset.bjud) bjudIn(ev.target); else if (ev.target.dataset.lank) klistradLank(ev.target); else $('sok').blur();
});
$('sok').addEventListener('input', () => {
  const q = $('sok').value.trim(); $('sokrensa').hidden = !q; clearTimeout(sokTid);
  if (q.length < 2) { if (SOKT) { SOKT = ''; ++tur; visaFilter(); } return; }
  sokTid = setTimeout(() => { if (!paSok()) return; SOKT = q; scrollTo(0, 0); sokNu(q); }, 300);
});
$('sokrensa').addEventListener('click', () => { $('sok').value = ''; $('sok').dispatchEvent(new Event('input')); $('sok').focus(); });
/* Bilder som inte går att hämta: affischen har en ritad under sig, loggan får initialerna. */
document.addEventListener('error', (ev) => {
  const i = ev.target; if (!i || i.tagName !== 'IMG') return;
  if (i.dataset.reserv) i.replaceWith(i.dataset.reserv); else i.remove();
}, true);

/* Väggplattan ska inte bli stående här: efter tio minuter utan tryck visas
   dashboarden igen. Dashboarden skickar med ?vagg=1. */
if (Q.get('vagg') === '1') {
  let t = 0; const om = () => { clearTimeout(t); t = setTimeout(tillDashboard, 6e5); };
  for (const e of ['pointerdown', 'scroll', 'keydown']) addEventListener(e, om, { passive:true });
  om();
}

/* ===================== Demo ===================== */
/* Påhittade titlar, så att appen går att prova utan nyckel. Tjänsterna är de
   riktiga men vad de "har" är fritt hittat på – därför inga verkliga filmer. */
const DP = { 8:'Netflix', 119:'Amazon Prime Video', 337:'Disney Plus', 1899:'HBO Max', 350:'Apple TV+', 2:'Apple TV', 3:'Google Play Movies', 10:'Amazon Video', 493:'SVT Play', 9001:'TV4 Play', 76:'Viaplay', 1773:'SkyShowtime', 9002:'Draken Film', 9003:'MUBI' };
const DT = [
  /* typ, titel, år, längd eller säsonger, betyg, genrer, abonnemang, gratis, hyr, köp */
  ['movie', 'Fyren vid Nidingen', 2026, 112, 7.8, [18, 53], [8], [], [2, 3], [2, 3]],
  ['movie', 'Sju dagar i snö', 2025, 98, 7.1, [35, 10751], [337], [], [], [2]],
  ['movie', 'Tunnelbanans sista tåg', 2026, 121, 6.9, [53, 28], [], [], [2, 3, 10], [2, 3, 10]],
  ['movie', 'Räven och raketen', 2024, 84, 8.1, [10751, 16], [337, 8], [], [2], [2, 3]],
  ['movie', 'Kalla vågor', 2025, 105, 7.4, [18], [], [493], [], []],
  ['movie', 'Operation Midsommar', 2026, 117, 6.5, [28, 35], [1773], [], [3, 10], [3, 10]],
  ['movie', 'Ett hus på Hisingen', 2023, 101, 7.9, [18, 35], [76], [], [], [2]],
  ['movie', 'Månens baksida', 2025, 138, 8.3, [878, 28], [350], [], [], []],
  ['movie', 'Bagarens hemlighet', 2024, 92, 6.8, [35], [119], [], [3], [3]],
  ['movie', 'Under isen', 2026, 88, 7.6, [99], [], [493], [], []],
  ['movie', 'Natten i arkivet', 2022, 109, 7.2, [53], [1899], [], [2, 3], [2, 3]],
  ['movie', 'Drömmarnas hamn', 2021, 126, 8.0, [18], [], [], [], []],
  ['tv', 'Skärgårdspolisen', 2025, 3, 7.7, [80, 18], [76], [], [], []],
  ['tv', 'Familjen Lind', 2026, 1, 7.0, [35], [], [9001], [], []],
  ['tv', 'Stationen', 2024, 2, 8.4, [18, 10765], [8], [], [], []],
  ['tv', 'Trollskogens skola', 2025, 4, 7.5, [10762, 16], [337], [493], [], []],
  ['tv', 'Kuststad', 2023, 5, 7.9, [80], [1899], [], [], [2]],
  ['tv', 'Havets jättar', 2026, 1, 8.6, [99], [], [493], [], []],
  ['tv', 'Kocken på bryggan', 2025, 2, 6.9, [35], [119], [], [], []],
].map(([typ, namn, ar, l, betyg, g, abo, fri, hyr, kop], i) => {
  const prov = (x) => x.map((id) => ({ provider_id:id, provider_name:DP[id], logo_path:'' })), dag = ar + '-0' + (1 + i % 9) + '-12';
  return { id:i + 11, media_type:typ, genre_ids:g, vote_average:betyg, vote_count:2000, overview:'En påhittad titel som bara finns i demon. Här står handlingen, och under den vilka som är med och en länk till trailern.', genres:[], abo:[...abo, ...fri],
    ...(typ === 'movie' ? { title:namn, original_title:namn, release_date:dag, runtime:l } : { name:namn, original_name:namn, first_air_date:dag, number_of_seasons:l }),
    'watch/providers':{ results:{ SE:{ link:'', flatrate:prov(abo), free:prov(fri), rent:prov(hyr), buy:prov(kop) } } } };
});
const DEMOFOLK = ['Alva Strand', 'Nils Berg', 'Maja Holm', 'Otto Lund', 'Siri Ek', 'Hugo Dahl', 'Vera Sten'].map((name, i) => ({ id:i + 1, name, profile_path:'' }));
const demoRoller = (t) => [0, 1, 3].map((i) => ({ ...DEMOFOLK[(t.id + i) % DEMOFOLK.length], character:['Karin', 'Erik', 'Kommissarien'][i % 3] }));
const DEMOSERIE = () => ({ id:900, name:'Räven (samling)', overview:'', poster_path:'', parts:[DT[3], DT[1], DT[5]] });
if (DEMO) { const t = Date.now() / 1000; NYTT = { t:1, n:[['m11', t - 9e4, 'netflix', 0], ['m21', t - 3e5, 'hbo', 0], ['t23', t - 2e5, 'viaplay', 3], ['t25', t, 'netflix', 0]], b:[['m14', t + 3e5, 'disney'], ['t28', t + 9e5, 'svt']] }; }
async function demoSvar(vag, par) {
  await new Promise((k) => setTimeout(k, 60));
  let m;
  if (/^watch\/providers/.test(vag)) return { results:Object.entries(DP).map(([id, provider_name], i) => ({ provider_id:+id, provider_name, logo_path:'', display_priority:i })) };
  if (/^search/.test(vag)) return { results:DT.filter((t) => titelAv(t).toLowerCase().includes(par.query.toLowerCase())) };
  if ((m = /^discover\/(\w+)/.exec(vag))) {
    const ids = par.with_watch_providers ? par.with_watch_providers.split('|').map(Number) : null;
    const gs = String(par.with_genres || '').split(/[,|]/).filter(Boolean).map(Number), eller = /\|/.test(par.with_genres || '');
    const harG = (t) => !gs.length || (eller ? gs.some((g) => t.genre_ids.includes(g)) : gs.every((g) => t.genre_ids.includes(g)));
    const dt = m[1] === 'tv' ? 'first_air_date' : 'primary_release_date', fran = par[dt + '.gte'] || '', till = par[dt + '.lte'] || '9999';
    const inte = String(par.without_genres || '').split(',').map(Number);
    let l = DT.filter((t) => t.media_type === m[1] && !t.genre_ids.some((g) => inte.includes(g)) && (!ids || t.abo.some((x) => ids.includes(x))) && harG(t) && (t.release_date || t.first_air_date) >= fran && (t.release_date || t.first_air_date) <= till
      && (!par['with_runtime.lte'] || t.runtime <= par['with_runtime.lte']) && (!par.with_keywords || (par.with_keywords.split('|').includes('207317') && /snö|is/.test(titelAv(t)))) && (par.with_watch_monetization_types !== 'rent' || t['watch/providers'].results.SE.rent.length));
    if (/date/.test(par.sort_by)) l = l.slice().sort((a, b) => (arAv(b) - arAv(a)) * (/asc$/.test(par.sort_by) ? -1 : 1)); if (/average/.test(par.sort_by)) l = l.slice().sort((a, b) => b.vote_average - a.vote_average);
    return { results:l, total_pages:1, total_results:l.length };
  }
  if ((m = /^person\/(\d+)$/.exec(vag))) {
    const p = DEMOFOLK[m[1] - 1]; if (!p) throw new Fel(404, 'Personen finns inte.');
    return { ...p, known_for_department:'Acting', birthday:'1980-05-01', combined_credits:{ cast:DT.filter((t) => demoRoller(t).some((x) => x.id === p.id)).map((t) => ({ ...t, character:demoRoller(t).find((x) => x.id === p.id).character })), crew:[] } };
  }
  if ((m = /^collection\/900$/.exec(vag))) return DEMOSERIE();
  if ((m = /^(movie|tv)\/(\d+)(\/watch\/providers)?$/.exec(vag))) {
    const t = DT.find((x) => x.id === +m[2] && x.media_type === m[1]); if (!t) throw new Fel(404, 'Titeln finns inte.');
    return m[3] ? t['watch/providers'] : Object.assign({}, t, { credits:{ cast:demoRoller(t), crew:[] }, belongs_to_collection:DEMOSERIE().parts.includes(t) ? { id:900, name:DEMOSERIE().name } : null, recommendations:{ results:DT.filter((x) => x.media_type === m[1] && x !== t).slice(0, 6) } });
  }
  return {};
}
function demoPriser(typ, id) {
  const ut = {}, t = DT.find((x) => x.id === id); if (!t) return Promise.resolve(null);
  const se = t['watch/providers'].results.SE;
  se.rent.forEach((p, i) => { ut['rent:' + tjanstNyckel(p)] = { pris:39 + i * 10, val:'SEK', lank:'' }; });
  se.buy.forEach((p, i) => { ut['buy:' + tjanstNyckel(p)] = { pris:99 + i * 20, val:'SEK', lank:'' }; });
  return Promise.resolve(ut);
}

/* ===================== Start ===================== */
try { history.scrollRestoration = 'manual'; } catch (e) {}
/* Startsidan och listorna ritas om när något nytt kom, en öppen titel bara delvis. */
function efterSynk(nytt) { forstaSynk = true; if (nytt) { UTBUD = val('nyckel') ? UTBUD : null; HEMMARKE = ''; if (!hem.hidden || location.hash === '#tjanster' || location.hash === '#installningar' || location.hash === '#minlista' || location.hash === '#sedda' || location.hash === '#tipslistan' || location.hash === '#slumpa') visa_(); else { ritaVem(); fyllTipsrad(); } } avisKolla().then(avisFraga); }
/* En annan av våra appar laddar sidan osynligt för att teckna prenumerationen på nytt (avisvakt.js). Då ritas inget. */
if (AVISRAM) synka().then(avisKolla).then(synka).catch(() => {}).then(() => avisKan() ? avisFinns() : false).then((ja) => parent.postMessage({ filmAvis:!!ja }, location.origin));
else { visa_(); synka().then(efterSynk); }
