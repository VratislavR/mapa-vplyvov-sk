// Katalóg vonkajších vplyvov.
// Trieda: [číslo, stručný opis, lehota pravidelnej revízie v rokoch, poznámka k lehote]
// Lehoty: Tabuľka 1 (lehoty podľa STN 33 2000-5-51). Opisy sú skrátené, záväzné je znenie normy.
// `normalna` = trieda normálnych vonkajších vplyvov (v tabuľke 1 s tmavým pozadím).
const V = (kod, nazov, otazka, normalna, triedy) => ({
  kod, nazov, otazka, normalna: normalna && kod + normalna,
  triedy: triedy.map(([t, opis, roky, pozn]) => ({ kod: kod + t, opis, roky, pozn })),
});
const BLESK = 'Lehota platí pre inštaláciu; revízie bleskozvodu určuje STN EN 62305-3.';
const DAZD = 'Ak sa voda vyskytuje len ako dážď, lehota je 4 roky.';

export const VPLYVY = [
  V('AA', 'Teplota okolia', 'V akom rozsahu sa pohybuje teplota?', 4, [
    [1, '−60 až +5 °C', 3], [2, '−40 až +5 °C', 3], [3, '−25 až +5 °C', 3], [4, '−5 až +40 °C', 5],
    [5, '+5 až +40 °C', 5], [6, '+5 až +60 °C', 3], [7, '−25 až +55 °C', 3], [8, '−50 až +40 °C', 3]]),
  V('AB', 'Teplota a vlhkosť', 'Aká je teplota spolu s vlhkosťou vzduchu?', 4, [
    [1, '−60 až +5 °C, relatívna vlhkosť 3 až 100 %', 3], [2, '−40 až +5 °C, 10 až 100 %', 3], [3, '−25 až +5 °C, 10 až 100 %', 3],
    [4, '−5 až +40 °C, 5 až 95 %, bez vykurovania', 5], [5, '+5 až +40 °C, 5 až 85 %, vykurovaný priestor', 5],
    [6, '+5 až +60 °C, 10 až 100 %', 3], [7, '−25 až +55 °C, 10 až 100 %', 3], [8, '−50 až +40 °C, 15 až 100 %', 3]]),
  V('AC', 'Nadmorská výška', 'V akej nadmorskej výške je priestor?', 1, [[1, 'do 2000 m', 5], [2, 'nad 2000 m', 3]]),
  V('AD', 'Voda', 'Ako môže na zariadenie pôsobiť voda?', 1, [
    [1, 'zanedbateľný výskyt, IP X0', 5], [2, 'voľne padajúce kvapky, IP X1 alebo IP X2', 3], [3, 'rozprášená voda, IP X3', 1, DAZD],
    [4, 'striekajúca voda, IP X4', 1, DAZD], [5, 'prúd vody, IP X5', 1], [6, 'vlny, IP X6', 1], [7, 'zaplavenie, IP X7', 1], [8, 'trvalé ponorenie, IP X8', 1]]),
  V('AE', 'Cudzie pevné telesá', 'Aké pevné telesá alebo prach sa vyskytujú?', 1, [
    [1, 'zanedbateľný výskyt, IP 0X', 5], [2, 'malé predmety od 2,5 mm, IP 3X', 5], [3, 'veľmi malé predmety od 1 mm, IP 4X', 5],
    [4, 'ľahká prašnosť', 5], [5, 'stredná prašnosť', 3], [6, 'silná prašnosť', 3]]),
  V('AF', 'Korózia', 'Vyskytujú sa korozívne alebo znečisťujúce látky?', 1, [
    [1, 'zanedbateľný výskyt', 5], [2, 'atmosférický pôvod', 4], [3, 'občasný alebo príležitostný', 3], [4, 'trvalý', 1]]),
  V('AG', 'Nárazy, otrasy', 'Aké nárazy hrozia?', 1, [[1, 'mierne', 5], [2, 'stredné', 5], [3, 'silné', 2]]),
  V('AH', 'Vibrácie', 'Aké vibrácie pôsobia?', 1, [[1, 'mierne', 5], [2, 'stredné', 5], [3, 'silné', 2]]),
  V('AK', 'Rastlinstvo alebo plesne', 'Hrozí poškodenie rastlinami alebo plesňami?', 1, [[1, 'bez nebezpečenstva', 5], [2, 'nebezpečný výskyt', 3]]),
  V('AL', 'Živočíchy', 'Hrozí poškodenie hmyzom, vtákmi alebo hlodavcami?', 1, [[1, 'bez nebezpečenstva', 5], [2, 'nebezpečný výskyt', 3]]),
  V('AM', 'Elektromagnetické, elektrostatické a ionizujúce účinky', 'Posúdili ste elektromagnetické účinky? Podtriedy, napríklad AM1-1 alebo AM8-1, zapíšte do poznámky.', null, [
    ['', 'posúdené', 5]]),
  V('AN', 'Slnečné žiarenie', 'Aké silné slnečné žiarenie dopadá na zariadenie?', 1, [
    [1, 'nízke, do 500 W/m²', 5], [2, 'stredné, nad 500 do 700 W/m²', 5], [3, 'vysoké, nad 700 do 1120 W/m²', 4]]),
  V('AP', 'Seizmicita', 'Aké sú seizmické účinky? Triedy AP3 a AP4 sa v SR nevyskytujú.', 1, [[1, 'zanedbateľné', 5], [2, 'nízke', 5]]),
  V('AQ', 'Blesk', 'Aké je ohrozenie bleskom?', 1, [
    [1, 'zanedbateľné, do 25 búrkových dní za rok', 5, BLESK], [2, 'nepriame, nad 25 búrkových dní za rok, prepätie zo siete', 5, BLESK], [3, 'priame ohrozenie zariadenia', 5, BLESK]]),
  V('AR', 'Pohyb vzduchu', 'Ako rýchlo prúdi vzduch?', 1, [[1, 'pomalý, do 1 m/s', 5], [2, 'stredný, nad 1 do 5 m/s', 5], [3, 'silný, nad 5 do 10 m/s', 5]]),
  V('AS', 'Vietor', 'Aký silný vietor pôsobí?', 1, [[1, 'malý, do 20 m/s', 5], [2, 'stredný, nad 20 do 30 m/s', 5], [3, 'silný, nad 30 do 50 m/s', 4]]),
  V('AT', 'Snehová pokrývka', 'Aká vysoká býva snehová pokrývka?', 1, [[1, 'zanedbateľná', 5], [2, 'mierna, približne do 40 cm', 4], [3, 'významná, nad 40 cm', 4]]),
  V('AU', 'Námraza', 'Aká námraza sa môže vyskytnúť? Medze tried AU3 až AU9 nájdete v norme.', 1, [
    [1, 'zanedbateľná', 5], [2, 'do 1 kg/m', 4], ...[3, 4, 5, 6, 7, 8].map((n) => [n, `stupeň ${n} podľa normy`, 4]), [9, 'kritická', 4]]),
  V('BA', 'Spôsobilosť osôb', 'Kto má do priestoru prístup?', 1, [
    [1, 'laici', 5], [2, 'deti', 4], [3, 'osoby so zdravotným postihnutím', 5], [4, 'poučené osoby', 5], [5, 'znalé osoby', 5]]),
  V('BB', 'Odpor tela', 'V akom stave býva pokožka osôb?', 2, [[1, 'suchá pokožka, vysoký odpor', 5], [2, 'normálny odpor', 5], [3, 'mokrá pokožka, nízky odpor', 3]]),
  V('BC', 'Dotyk so zemou', 'Ako často sa osoby dotýkajú potenciálu zeme?', 2, [[1, 'žiadny', 5], [2, 'výnimočný', 5], [3, 'častý', 4], [4, 'trvalý', 1]]),
  V('BD', 'Únik', 'Koľko je tam ľudí a ako ľahko sa dostanú von?', 1, [
    [1, 'málo osôb, ľahký únik', 5], [2, 'málo osôb, sťažený únik', 4], [3, 'veľa osôb, ľahký únik', 2], [4, 'veľa osôb, sťažený únik', 2]]),
  V('BE', 'Spracúvané a skladované látky', 'Aké látky sa v priestore spracúvajú alebo skladujú?', 1, [
    [1, 'bez významného nebezpečenstva', 5], ['2-N1', 'nebezpečenstvo požiaru, horľavé hmoty', 2], ['2-N2', 'nebezpečenstvo požiaru, horľavé prachy', 2],
    ['2-N3', 'nebezpečenstvo požiaru, horľavé kvapaliny', 2], ['3-N1', 'nebezpečenstvo výbuchu, horľavé prachy', 2],
    ['3-N2', 'nebezpečenstvo výbuchu, horľavé plyny a pary', 2], ['3-N3', 'nebezpečenstvo výbuchu, výbušniny', 2], [4, 'nebezpečenstvo kontaminácie', 5]]),
  V('CA', 'Stavebné materiály', 'Z čoho je stavba?', 1, [[1, 'nehorľavé', 5], [2, 'horľavé', 2]]),
  V('CB', 'Konštrukcia stavby', 'Aké riziko predstavuje konštrukcia stavby?', 1, [
    [1, 'zanedbateľné', 5], [2, 'šírenie požiaru', 2], [3, 'pohyb konštrukcie', 2], [4, 'poddajná alebo nestabilná', 2]]),
];
export const KATEGORIE = { A: 'Prostredie', B: 'Využitie', C: 'Konštrukcia budovy' };

const rozpis = (s) => Object.fromEntries(s.split(' ').map((k) => [k.slice(0, 2), [k]]));
// Východiskové sady. Príklady 1 a 2: M. Herman, Určovanie vonkajších vplyvov prostredí.
export const SADY = [
  { id: 'normalne', nazov: 'Normálne vnútorné, vykurované', neposudzuje: ['AS', 'AT', 'AU'],
    vyber: rozpis('AA5 AB5 AC1 AD1 AE1 AF1 AG1 AH1 AK1 AL1 AM AN1 AP1 AQ1 AR1 BA1 BB2 BC2 BD1 BE1 CA1 CB1') },
  { id: 'vonku', nazov: 'Vonkajší priestor (vzor: vzdušná prípojka NN)', neposudzuje: [],
    vyber: rozpis('AA7 AB7 AC1 AD2 AE3 AF2 AG2 AH2 AK2 AL2 AM AN2 AP1 AQ3 AR2 AS2 BA5 BC3 BD2 BE1 CA1 CB1') },
  { id: 'sprchy', nazov: 'Mokrý vnútorný priestor (vzor: spoločné sprchy)', neposudzuje: ['AM', 'AT', 'AU'],
    vyber: { ...rozpis('AA6 AB6 AC1 AD4 AE1 AF3 AG1 AH1 AK2 AL2 AN1 AP1 AQ1 AR1 AS1 BC3 BD1 BE1 CA1 CB1'), BA: ['BA1', 'BA3'] } },
];
