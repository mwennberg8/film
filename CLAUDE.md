# Film & Serier

Ren HTML, CSS och JS utan byggsteg, publicerad med GitHub Pages från `main` (mwennberg8.github.io/film). En push
till `main` är live inom en minut. Kommentarer, namn och commits skrivs på svenska.

`index.html` + `film.js`: egen liten app som visar vad som finns på
streamingtjänsterna i Sverige. Öppnas från raden med appar i TV-popupen
(`filmOppna` i `js/styrning.js` i repot `dashboard`). Titlar och tjänster kommer från TMDB, priser
från Movie of the Night och IMDb-betyg från OMDb. Nycklarna matas in i appen och delas via Homeys
Logic-variabel `film_app_v1` – de får aldrig läggas i repot. Egna betyg (betyg =
sedd), listan Sparade och valda tjänster sparas per person i `film_sedda_v2` och slås ihop rad för rad. Demoläge:
`index.html?demo=1`. Bara ägarens enheter får välja
person, andra låses med en personlig länk från Inställningar (v1062). Länken fungerar också
för någon utanför hemmet (sedan v1058): deras telefon går via minidatorn, se `server/README.md`, prov:
`node server/prov.js`. Appen har egna färger (Biosalong, sedan v1051) och
följer inte dashboardens. Tips mellan personer (v1.2.0) ligger som egna rader
i samma variabel, se "Tips" i `film.js`. Nya radtyper måste också in i
`server/rader.js`, och den ligger på minidatorn: den ska uppdateras först. Svajpa (v1.4.0) är ett eget
avsnitt i `film.js` och tar sina förslag från `slumpaFram`. Slumpa låter det som de valda har sparat gå före (v1.22.0)
och räknar ihop deras tjänster (`slMina`, v1.23.0). Inbjudna telefoner får därför allas Sparade och tjänster (`synlig` i `server/rader.js`),
men appen visar bara ens egna listor.

**Dela flera och fliken Tips** (sedan v1.24.0): i Sparade markeras flera titlar (`MARK`, `markStart`) och skickas på en gång. De får samma
tid i tipsraderna och är då en samling (`tipsGrupper`): ett kort på startsidan, en avisering, en egen rad på tv:n. Fliken Tips (`#tipslistan`) visar
alla tips tills titeln är sparad, sedd eller borttagen ur listan (`xm603.<person>`). Krysset på startsidan (`bm603.<person>`) stänger bara kortet där.

**Dolda tjänster** (sedan v1.16.0): det som bara finns på en dold tjänst är inte med på startsidan, i Visa alla, Slumpa, Svajpa och Liknande
(`baraDold`, `uppfyller`). Sök, Sparade och Sedda visar allt. Crunchyroll är dold från början (`DOLDSTD`). Personens ändringar ligger i
samma rad som tjänsterna (`d:<k>` dold, `v:<k>` visas), så läs tjänsterna med `mina()` och skriv med `radMina()`.

**Personer, filmserier och nytt i veckan** (sedan v1.21.0): `#person/<id>` och `#samling/<id>` (eller `marvel`, som är ett nyckelord hos TMDB).
Raderna Nytt i veckan, Försvinner snart och Filmserier är `EGNARADER`. De två första kommer från Movie of the Night: minidatorn
hämtar dem en gång om dagen (`server/nytt.js`) till Homey-variabeln `film_nytt_v1`, för TMDB vet inte när något kom till en tjänst.
Nya sidor som öppnas från varandra ska in i `DJUPA` och `LISTOR`, så att bakåt hittar tillbaka till samma plats.

**Aviseringar** (sedan v1.9.0): minidatorn skickar dem (`server/avis.js`), `sw.js` tar emot. Appen frågar en gång, sedan finns valet
under Inställningar. En ny tjänst i `TJANSTER` ska också in i `server/tjanster.js`.
På Android gäller tillåtelsen hela domänen och tas från den av våra appar som öppnades senast. Den kan därför nollställas, och då
frågar appen igen (`avisTappad`).
`avisvakt.js` (v1.17.0) laddas av de andra apparna på domänen och frågar där också, på en telefon som har aviseringarna på. Prenumerationen
tecknas sedan om i en osynlig ram (`?avis=1`). En ny app på domänen ska ladda den. Ett tips som inte går fram väntar i två dygn (`m.vantar`).

**Inställningar** (sedan v1.12.0) är en lista med avsnitt som fälls ut. `insDel` gör raden, `insSatt` fyller den och visar vad som
gäller nu, och ett tomt avsnitt döljs. API-nycklarna ligger under Avancerat. En länk dit anger fältet med `data-ins`.

**På tv** (sedan v1.5.0): samma sida med `?tv=1`, som också laddar `tv/tv.js` (fjärrkontroll, koppling)
och `tv/tv.css`. Tv:n är den fasta personen `tv` (`TVID`): inga egna betyg, räknas inte i `personer()`.
Tips till `tv` (v1.14.0) visas överst på tv:ns startsida till klockan fem nästa morgon (`tvDygn`, `tvDelat`).
Den kopplas med en QR-kod som ägarens telefon öppnar (`visaTvPar`) och synkar sedan som en inbjuden. Android-appen
ligger i `tv/app` (`bygg.sh`) och blir `tv.apk`. Nyckeln den signeras med ligger **inte** i repot.
Höj `versionCode` när appen byggs om. Prova allt nytt också med `?tv=1` i 960 × 540.

**Länkar till tjänsterna** (sedan v1.6.0): på Android pekar de på tjänstens egen app (`app` i `TJANSTER`, `utlank`), med webbsidan
som reserv. TV4, SVT och Viaplay slås upp i `lankar/*.json`, som `.github/workflows/lankar.yml` hämtar på nytt varje måndag.
Prime-appen öppnar bara `app.primevideo.com/detail?gti=…` (`primeAdress`), koderna ligger i `lankar/prime.json`.

## Adresserna

Till och med v1.10.0 låg appen i repot `dashboard` under `/dashboard/film/`, inuti Dashboard-appens område. Den adressen ska
**fungera som förut** för dem som redan använder den, och för tv-appen (`?tv=1`) och väggplattan (`?vagg=1`). Där ligger en
liten sida som laddar `index.html` härifrån (`GAMMAL` i `film.js`). Använd därför `ADRESS` för filer som hämtas från koden,
aldrig en relativ adress. Aviseringarna tas emot av `dashboard/film/avis.js` där och av `sw.js` här. Har telefonen öppnat den
nya adressen gäller bara den. Lagringen delas med Dashboard, för de ligger på samma domän: inloggningen till Homey ligger i
`homeycred_v1`.

## Version och innan du pushar

- Höj `FILM_VERSION` i `film.js` vid varje ändring. Ändras listan `SKAL` i `sw.js`, höj `CACHE`.
- `for f in *.js server/*.js tv/*.js; do node --check "$f"; done`, och `node server/prov.js` om servern är ändrad.
- Prova demoläget och `?tv=1` utan JS-fel.

Commits är en rad som börjar med versionen: `v1.11.0: …`. Arbeta på en egen gren om inget annat sägs. Pusha till `main` när
ägaren ber om att ändringen ska bli live.
