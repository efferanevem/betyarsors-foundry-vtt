/**
 * Karakteralkotás adatai a szabálykönyv szerint (Karakterek, Származások, Hivatások – 19–49. o.).
 *
 * A felszerelés és a fortélyok a compendiumokból, NÉV szerint kerülnek a karakterre:
 *   - felszerelés: betyarsors.felszerelesek (lovak: betyarsors.allatok)
 *   - fortélyok:   betyarsors.fortelyok
 *
 * Felszerelés-bejegyzés formái:
 *   "Név"                                  – egy darab
 *   { name: "Név", qty: 10 }               – darabszámmal
 *   { name: "Név", as: "Könyvbeli név" }   – a compendium tétele, de a könyv kezdőfelszerelésének nevével kerül fel
 *   { choose: "kulcs", label, options: [ { label, items: [...] } ] }  – a játékos választ egyet
 */

/** Az Alaptulajdonságokra pontosan egyszer kiosztandó Sorskockák (Átlagalatti d6 … Kiemelkedő d12). */
export const ATTRIBUTE_DICE = [6, 8, 10, 12];

/** Kezdéskor szétosztható Harci Jártasság pontok. */
export const COMBAT_POINTS = 3;

const one = (name) => ({ label: name, items: [name] });
/** Compendium-tétel a könyv kezdőfelszerelésében szereplő néven. */
const as = (name, bookName) => ({ name, as: bookName });
const oneAs = (name, bookName) => ({ label: bookName, items: [as(name, bookName)] });

const MUNKARUHA = as("Egyszerű munkaruha", "Egyszerű munkaruha, a hozzá illő lábbelivel");
const TUZSZERSZAM = as("Tűzszerszám: acél, kova, tapló", "Tűzszerszám (acél, kova, tapló)");
const VARROKESZLET = as("Varrókészlet", "Varrókészlet (tű, ár, fonal, foltnak való)");
const IROSZER = as("Írószerkészlet", "Írószerkészlet (toll, tinta és néhány ív papír)");
const LAMPAS = as("Zárt olajlámpás", "Zárt olajlámpás, egy töltet olajjal");

/** Úticsomag: Tarisznya vagy erős vászon utazózsák, egy vízzel töltött kulacs és háromnapi útravaló. */
const UTICSOMAG = {
  choose: "uticsomag",
  label: "Úticsomag",
  options: [
    { label: "Tarisznyával", items: ["Tarisznya", as("Kulacs, csutora", "Vízzel töltött kulacs"), { name: "Egynapi útravaló", qty: 3 }] },
    { label: "Erős vászon utazózsákkal", items: ["Erős vászon utazózsák", as("Kulacs, csutora", "Vízzel töltött kulacs"), { name: "Egynapi útravaló", qty: 3 }] }
  ]
};

const PISZTOLY = {
  label: "Kovás pisztoly (10 lövésre elegendő lőporral és golyóval)",
  items: ["Kovás pisztoly", { name: "Lőpor és lövedék", as: "Lőpor és golyó", qty: 10 }]
};

export const ORIGINS = {
  pusztai: {
    name: "Pusztai",
    text: ["A nyílt Alföld, legelők, gémeskutak és csárdák világában nőtt fel. Hozzászokott a szabad ég alatti élethez, tudja, hogyan kell megfelelő táborhelyet választani, felismeri az állatok, utazók és szekerek nyomait, és biztosan mozog lóháton is. A puszta számára nem üres tér: ismeri a vízlelőhelyeket, az időjárás jeleit, a legelőket, a csárdákat és azokat a veszélyeket is, amelyeket az idegen gyakran csak akkor vesz észre, amikor már késő."],
    skills: { taborveres: 1, nyomolvasas: 1, lovaglas: 1, pusztaismeret: 2 },
    gear: [MUNKARUHA, "Széles karimájú nemezkalap", TUZSZERSZAM, "Kis vasbogrács", "Kenderkötél, 10 méter", UTICSOMAG],
    money: 2,
    fortely: "Olvas a pusztából"
  },
  folyomenti: {
    name: "Folyó menti",
    text: ["A Tisza, a Kőrös vagy más nagyobb folyó közelében nőtt fel, ezért jól ismeri a vízparti élet rendjét. Otthonosan mozog az átkelőknél, kompoknál, holtágaknál és halászóhelyeken, és tudja, hogyan formálja át a tájat az árvíz vagy az apadó víz. A folyó menti emberek kemény, szókimondó világából hozta magával határozott fellépését, a sáros partokon és nádasok szélén hagyott nyomok olvasását, a víz melletti nehéz munkákhoz szükséges állóképességet, valamint a biztonságos és veszélyes partszakaszok ismeretét."],
    skills: { megfelemlites: 1, nyomolvasas: 1, kitartas: 1, tajekozodas: 2 },
    gear: [MUNKARUHA, "Egyszerű kendő", as("Horgos készség: horgok, zsineg, úszó és nehezék", "Horgos készség (horgok, zsineg, úszó és nehezék)"), "Kenderkötél, 10 méter", "Hálóvarró tű és erős fonal", UTICSOMAG],
    money: 2,
    fortely: "A víz megmutatja"
  },
  erdoszeli: {
    name: "Erdőszéli",
    text: ["Erdők, mocsarak, bozótosok vagy az Alföld peremvidékének világában nőtt fel, ezért jól ismeri a kevésbé járt, vadabb tájakat. Tud megfelelő táborhelyet találni, tüzet rakni és menedéket készíteni akkor is, ha az idő rosszra fordul vagy a vidék nehezen járható. Otthonosan mozog a sűrű növényzetben, ért az állatokhoz, és kiismeri magát az erdők, mocsarak és bozótosok veszélyei, növényei és hasznos erőforrásai között."],
    skills: { taborveres: 2, lopakodas: 1, allatkezeles: 1, pusztaismeret: 1 },
    gear: [MUNKARUHA, "Széles karimájú nemezkalap", "Hurokkészlet", TUZSZERSZAM, "Só, kis vászonzacskóban", UTICSOMAG],
    money: 2,
    fortely: "Ág se reccsen"
  },
  tanyasi: {
    name: "Tanyasi",
    text: ["Elszigetelt gazdaságban vagy a tanyavilágban nőtt fel, ezért korán hozzászokott az önállósághoz. Ahol nincs mindig kéznél segítség, ott az ember maga javít, keres elő, látja el az állatot, és szükség esetén a sebeket is saját maga kezeli. Jól eligazodik a gazdaság mindennapi gondjai között, ért a ház körüli munkákhoz, az állatokhoz, és tudja, hogyan lehet kevésből is megoldani azt, amire éppen szükség van."],
    skills: { mesterseg: 1, rejtesKereses: 1, allatkezeles: 2, gyogyitas: 1 },
    gear: [MUNKARUHA, "Egyszerű kendő", VARROKESZLET, "Tölthető vászonderékalj", "Kis vasbogrács", UTICSOMAG],
    money: 3,
    fortely: "Ami kéznél akad"
  },
  falusi: {
    name: "Falusi",
    text: ["Kisebb, zárt közösségben nőtt fel, ahol szinte mindenki ismer mindenkit, és kevés dolog marad sokáig titokban. Jól átlátja a helyi szokásokat, rokonsági viszonyokat, régi sérelmeket és kimondatlan erővonalakat, ezért hamar megérzi, ki kinek az embere, és hogyan érdemes megszólítani valakit. Ismeri a falusi munka rendjét, ért a mellébeszéléshez és a pletykák kezeléséhez, és a helyi babonák, hiedelmek és baljós történetek sem idegenek számára."],
    skills: { kenyerkereset: 1, hazugsag: 1, emberismeret: 2, babonaAtok: 1 },
    gear: [MUNKARUHA, as("Falusi ünneplő", "Falusi ünneplő, a hozzá illő lábbelivel"), VARROKESZLET, "Gyapjúpokróc",
      { choose: "kegytargy", label: "Imakönyv vagy a vallásához illő kegytárgy", options: [oneAs("Biblia, imakönyv", "Imakönyv"), oneAs("Kereszt, rózsafüzér", "A vallásához illő kegytárgy")] },
      UTICSOMAG],
    money: 3,
    fortely: "Tudja, kihez szóljon"
  },
  szegenynegyedi: {
    name: "Szegénynegyedi",
    text: ["Mezőváros vagy nagyobb település szegényebb részén nőtt fel, napszámosok, alkalmi munkások, koldusok és kisebb bűnözők között. Korán megtanulta, hogyan lehet kevésből megélni, mikor kell meghúzni magát, és hogyan érdemes eltűnni a szemek elől, ha baj közeleg. Ismeri az utcai lökdösődések világát, a sikátorok és udvarok rejtett útvonalait, és nem idegen tőle sem a vigaszt kereső imádság, sem a nyomorban könnyen terjedő babonák világa."],
    skills: { dulakodas: 1, lopakodas: 2, imadsag: 1, babonaAtok: 1 },
    gear: [as("Egyszerű munkaruha", "Foltozott egyszerű munkaruha, a hozzá illő lábbelivel"), "Ruhába varrt titkos zseb", VARROKESZLET, "Faggyúgyertya, 3 darab", UTICSOMAG],
    money: 1,
    fortely: "Egérút"
  },
  polgari: {
    name: "Polgári",
    text: ["Kereskedői, iparos-, hivatalnoki vagy más városi családban nőtt fel, ezért otthonosan mozog a műhelyek, üzletek és hivatalok világában. Megtanulta a pontos, megbízható munkát, eligazodik az iratok, számlák és szerződések között, és ismeri a városi polgárság vallási és közösségi szokásait. A háztartási gyógymódok, patikaszerek és az alapvető betegellátás sem idegenek számára."],
    skills: { mesterseg: 2, irasOlvasas: 1, imadsag: 1, gyogyitas: 1 },
    gear: [as("Polgári öltözet", "Polgári öltözet, a hozzá illő lábbelivel"), IROSZER, "Friss újság", "Ajánlólevél", UTICSOMAG],
    money: 6,
    fortely: "Hitelre is adják"
  },
  vasaros: {
    name: "Vásáros",
    text: ["Utazó kereskedők, árusok, mutatványosok és más, vásárról vásárra járó emberek között nőtt fel, ezért sokféle embert, települést és szokást ismer. Megtanulta, hogyan kell portékát kínálni, alkalmi munkából megélni, gyorsan felmérni, kit mi érdekel, és melyik szóra figyel fel a közönség. Jól boldogul idegenek között is: ért az alkudozáshoz, a rábeszéléshez, a blöffhöz és ahhoz, hogyan keltsen bizalmat vagy kíváncsiságot akár egyetlen rövid beszélgetéssel."],
    skills: { kenyerkereset: 1, hazugsag: 1, emberismeret: 1, szepbeszed: 2 },
    gear: [MUNKARUHA, "Gyapjú nagykendő", "Rejtett pénzöv", "Fedeles fa- vagy bádogdoboz", VARROKESZLET, UTICSOMAG],
    money: 4,
    fortely: "Minden vásárban akad ismerős"
  },
  katonacsalad: {
    name: "Katonacsalád sarja",
    text: ["Olyan családban nőtt fel, ahol a katonai szolgálat nem rendkívüli esemény, hanem megszokott életút volt. Már gyermekkorától ismerhette a fegyverek, rangok, hadjáratok és katonai fegyelem világát, ezért megtanulta elviselni a fáradalmakat, rendet tartani a felszerelés között, és biztosabban mozogni menetben vagy ismeretlen terepen. A katonás közegből hozott fegyelem a közelharcban és a nehéz helyzetekben is megmutatkozik."],
    skills: { dulakodas: 1, rejtesKereses: 1, kitartas: 2, tajekozodas: 1 },
    gear: ["Egyszerű munkaruha", "Közönséges csizma", "Fenőkő", "Gyapjúpokróc", VARROKESZLET, UTICSOMAG],
    money: 3,
    fortely: "Tartsd magad!"
  },
  kisnemesi: {
    name: "Kisnemesi",
    text: ["Nemesi családból származik, de ez nem feltétlenül jelent valódi vagyont. Lehet, hogy a családnév régi és tiszteletet parancsoló, miközben a birtok megkopott, az istálló kiürült, és az adósság mindennapos teher. A kisnemesi mégis magával hozza a neveltetését: tud olvasni és iratokat értelmezni, ismeri a hivatalos ügyek nyelvét, rangjához méltón tud megszólalni, és a családi névre támaszkodva akkor is tekintélyt sugározhat, ha a vagyona már kevés. A lovaglás is természetes része ennek a világnak, még ha csak egyetlen öreg ló emlékeztet is a régi állapotra."],
    skills: { megfelemlites: 1, irasOlvasas: 2, lovaglas: 1, szepbeszed: 1 },
    gear: [as("Finom úri öltözet", "Örökölt, kissé divatjamúlt finom úri öltözet, a hozzá illő lábbelivel"), as("Pecsétgyűrű", "Családi pecsétgyűrű"),
      "Ajánlólevél", as("Biblia, imakönyv", "Imakönyv"), UTICSOMAG],
    money: 4,
    fortely: "Apai juss"
  }
};

export const PROFESSIONS = {
  pasztor: {
    name: "Pásztor",
    text: [
      "A Pásztor a pusztán tartott jószág őrzéséből, tereléséből és gondozásából él. Ide tartozhat a csikós, gulyás, juhász, kondás, számadó és más olyan ember, akinek mindennapjai szorosan összefonódnak az állatokkal és a nyílt Alfölddel. Hosszú napokat, gyakran heteket tölt a lakott területektől távol, ezért nemcsak a jószághoz kell értenie, hanem ahhoz is, hogyan boldoguljon ember és állat a pusztán.",
      "A szabad ég alatt töltött élet megtanította tábort verni, tüzet rakni, menedéket kialakítani és olyan pihenőhelyet választani, ahol a jószág is biztonságban töltheti az éjszakát. A legelőkön hagyott nyomokból felismeri, merre indult egy elkóborolt állat, hol vonult át egy nyáj vagy gulya, és azt is, ha ragadozó vagy idegen ember járt a közelben. Állatkezelésben különösen jártas: ismeri a lovak, marhák, juhok és más jószágok természetét, képes terelni, megnyugtatni és féken tartani őket.",
      "A jó pásztornak magát a vidéket is ismernie kell. Tudja, melyik legelő mikor használható, hol marad víz szárazabb időben, milyen jelekből közeleg vihar, és hogyan változik a puszta az évszakokkal."
    ],
    skills: { taborveres: 2, nyomolvasas: 2, allatkezeles: 3, pusztaismeret: 2 },
    gear: [
      { choose: "ruha", label: "Kiegészítő ruházat", options: [one("Egyszerű szűr"), one("Suba, juhászbunda")] },
      "Hurokkészlet", as("Lóápoló készlet: vakaró, szőrkefe, patatisztító", "Lóápoló készlet (vakaró, szőrkefe, patatisztító)"), "Kenderkötél, 10 méter", "Kis vasbogrács", "Só, kis vászonzacskóban",
      { choose: "fegyver", label: "Fegyver", options: [one("Karikás ostor"), one("Pásztorbot")] }
    ],
    fortelyok: ["Ismeri a gazda hangját", "Szűr alatt is otthon", "Szabad kézzel a nyeregben"]
  },
  katonaviselt: {
    name: "Katonaviselt",
    text: [
      "A Katonaviselt hosszabb-rövidebb időt töltött valamely hadsereg, fegyveres alakulat vagy határőrség szolgálatában. Ide tartozhat a huszár, honvéd, obsitos, határőr, zsoldos vagy más volt és jelenlegi katona. Hozzászokott a parancsokhoz, a meneteléshez, az őrszolgálathoz és ahhoz, hogy veszélyben is fegyelmezetten cselekedjen.",
      "Szolgálata során nemcsak a fegyverek használatát tanulta meg. Dulakodásban is jártas: lefogással, földre vitellel és puszta kézzel is képes megvédeni magát. A veszélyes terepen való mozgás, az őrszemek elkerülése és a fedezékek kihasználása Lopakodásra is megtanította.",
      "A hivatás legfontosabb erőssége azonban a Kitartás. Hosszú menetelések, kialvatlanság, éhezés, hideg és őrszolgálat edzette arra, hogy akkor is továbbmenjen, amikor más már pihenőt keresne. A hadjáratok során azt is megtanulta, hogyan kell a sebesült bajtársat életben tartani: Gyógyítása nem orvosi képzettséget jelent, hanem vérzéscsillapítást, kötözést és a harctéren megszerzett, gyakorlati elsősegélyt."
    ],
    skills: { dulakodas: 2, lopakodas: 2, kitartas: 3, gyogyitas: 2 },
    gear: [
      "Posztóköpeny", "Gyapjúpokróc", TUZSZERSZAM, "Fenőkő", "Kötszercsomag, három ellátásra", VARROKESZLET,
      { choose: "fegyver", label: "Fegyver", options: [one("Katonai szablya"), PISZTOLY] }
    ],
    fortelyok: ["Nem az első seb", "Mellettem nem esel el", "Tartsátok a helyeteket!"]
  },
  pandur: {
    name: "Pandúr",
    text: [
      "A Pandúr a törvény, az uradalom vagy valamely helyi hatalmasság szolgálatában kutat fel szökevényeket, betyárokat és más keresett embereket. Ide tartozhatnak a pandúrok, hajdúk, csendbiztos emberei, uradalmi fegyveresek és más olyan üldözők, akiknek feladata egy-egy konkrét ember megtalálása és kézre kerítése. A jó Pandúr nem feltétlenül a legerősebb fegyveres: abban igazán veszélyes, hogy ha egyszer valakinek a nyomára akad, nehéz lerázni.",
      "Legfontosabb tudása a Nyomolvasás. Ehhez Tájékozódás is társul: ismeri az utakat, átkelőket és kerülőket, és üldözés közben nem mindig a menekülő nyomában halad – ha ismeri a vidéket, inkább megpróbál elé kerülni.",
      "A nyom azonban gyakran emberekhez vezet. A Pandúr Emberismerete segít észrevenni a tanúk és gyanúsítottak félelmét, mellébeszélését vagy ellentmondásait. Ha pedig az üldözés végül elfogássá válik, Dulakodásban szerzett gyakorlata segíti a menekülő lefogását, földre vitelét és megkötözését."
    ],
    skills: { dulakodas: 2, nyomolvasas: 3, emberismeret: 2, tajekozodas: 2 },
    gear: [
      "Posztóköpeny", "Szolgálati jelzés", "Kenderkötél, 10 méter", LAMPAS, "Vidéktérkép, kézzel másolt útvázlat", IROSZER,
      "Kötszercsomag, három ellátásra",
      { choose: "fegyver", label: "Fegyver", options: [one("Ólmosbot"), one("Furkósbot")] }
    ],
    fortelyok: ["Beszél a nyom", "Valamit elhallgatsz", "Élve kellesz"]
  },
  betyar: {
    name: "Betyár",
    text: [
      "A Betyár a törvényen kívül él, ezért ritkán engedheti meg magának, hogy tisztességes, nyílt összecsapásban mérje össze az erejét az ellenfelével. Ide tartozhat a betyár, útonálló, haramia, lótolvaj, csempész és más olyan ember, akinek a törvény emberei elől ugyanúgy rejtőznie kell. A jó Betyár maga választja meg a helyet és az időt: leshelyet keres, meglepetéssel támad, elveszi, amiért jött, majd lehetőleg még azelőtt eltűnik, hogy a pandúrok megérkeznének.",
      "Megfélemlítéssel próbálja megtörni az utazók ellenállását és vérontás nélkül megszerezni, amit akar. Ha kérdezni kezdik, Hazugsággal próbál időt nyerni vagy elterelni a gyanút.",
      "Ehhez nélkülözhetetlen a Lovaglás: a gyors rajtaütések, hosszú menekülések és egyik rejtekhelyről a másikra történő mozgás gyakran lóháton zajlik. A Pusztaismeret teszi teljessé ezt az életmódot: ismeri a félreeső csárdákat, elhagyott tanyákat, nádasokat és más helyeket, ahol néhány napra eltűnhet."
    ],
    skills: { megfelemlites: 3, hazugsag: 2, lovaglas: 2, pusztaismeret: 2 },
    gear: [
      "Egyszerű szűr", "Arcot takaró kendő", "Rejtett pénzöv", "Kötél dobókampóval", "Kis vasreszelő", "Hurokkészlet",
      { choose: "fegyver", label: "Fegyver", options: [one("Fokos"), PISZTOLY] }
    ],
    fortelyok: ["Pénzt vagy életet!", "Jó helyről csapsz le", "Elnyel a puszta"]
  },
  mesterember: {
    name: "Mesterember",
    text: [
      "A Mesterember valamely kézműves szakma gyakorlott művelője, aki érti az anyagok, szerszámok és egyszerűbb szerkezetek működését. Ide tartozhat a kovács, bognár, lakatos, molnár, asztalos, puskaműves és számos más kézműves. A pontos mesterséget a játékos határozza meg.",
      "Legfontosabb tudása természetesen a Mesterség. A jó kézműves szeme hozzászokott az apró részletekhez: Rejtés/Kereséssel könnyebben észreveszi a hajszálrepedéseket, meglazult alkatrészeket vagy rejtett szerkezeteket. A mesterség emellett gyakran hosszadalmas és megerőltető munka, ezért Kitartásra is szüksége van.",
      "A szakmai tudás önmagában azonban nem fizeti ki a vacsorát. Szépbeszéde segíti a megrendelőkkel való egyezkedésben, az ár kialkudásában és annak megindoklásában, hogy miért ér annyit a munkája, amennyit kér érte."
    ],
    skills: { mesterseg: 3, rejtesKereses: 2, kitartas: 2, szepbeszed: 2 },
    gear: [
      "Bőrkötény",
      { choose: "szerszam", label: "A mesterséghez illő szerszámkészlet",
        options: [one("Kovács kéziszerszámai"), one("Ácsszerszám-készlet"), one("Lakatosszerszám-készlet"), one("Bőrműves szerszámkészlet")] },
      "Fenőkő", LAMPAS, "Fedeles fa- vagy bádogdoboz", VARROKESZLET,
      { choose: "fegyver", label: "Fegyver", options: [one("Kisbaltácska"), one("Bicska")] }
    ],
    fortelyok: ["Abból, ami akad", "Itt enged el", "Gondos kéz munkája"]
  },
  utonjaro: {
    name: "Útonjáró",
    text: [
      "Az Útonjáró életének jelentős részét települések között, országutakon, folyókon vagy átkelőhelyeken tölti. Ide tartozhat a fuvaros, postakocsis, révész, hajós, utazó kereskedő és más olyan ember, akinek a megélhetése rendszeres utazáshoz kötődik.",
      "A sok úton töltött idő megtanította tábort verni akkor is, amikor nincs kényelmes fogadó a közelben. A veszélyes útszakaszokon Lopakodással képes csendben felderíteni egy átkelőt vagy táborhelyet. A Lovaglás a hosszú utakon megszerzett gyakorlatot jelenti.",
      "Legfontosabb tudása azonban a Tájékozódás: ismeri az országutakat, mellékutakat, hidakat, kompokat, fogadókat és településeket, és képes eldönteni, hogy az adott helyzetben a gyorsabb, a biztonságosabb vagy éppen a kevésbé feltűnő útvonal szolgálja jobban a társaság célját."
    ],
    skills: { taborveres: 2, lopakodas: 2, lovaglas: 2, tajekozodas: 3 },
    gear: [
      "Jó járócsizma", "Egyszerű szűr", "Vidéktérkép, kézzel másolt útvázlat", "Erős vászonponyva", "Kenderkötél, 10 méter",
      TUZSZERSZAM, "Bőrműves szerszámkészlet",
      { choose: "fegyver", label: "Fegyver", options: [one("Furkósbot"), one("Karikás ostor")] }
    ],
    fortelyok: ["Ismeri a járást", "Előbb körülnézek", "Jól kötött málha"]
  },
  kupec: {
    name: "Kupec",
    text: [
      "A Kupec adásvételből, alkudozásból és kapcsolatokból él. Ide tartozhat a kereskedő, lókupec, vásáros, kocsmáros, fogadós és más olyan ember, akinek a megélhetése azon múlik, mennyire jól méri fel az árut és az embereket.",
      "A Kenyérkereset segíti az áruk értékének felbecsülésében és a jó üzleti lehetőségek felismerésében. Rejtés/Kereséssel könnyebben észreveszi a portéka eltitkolt hibáit, és biztonságos helyet találhat pénzének vagy értékeinek.",
      "Legfontosabb eszköze azonban az Emberismeret: figyeli, mire vágyik a másik fél, mennyire sürgős számára az üzlet, és meddig hajlandó engedni. Ehhez társul a Szépbeszéd: tud alkudni, vonzóbb színben feltüntetni egy ajánlatot, és úgy lezárni az üzletet, hogy a másik fél még akkor is elégedetten távozzon, ha végül a Kupec járt jobban."
    ],
    skills: { kenyerkereset: 2, rejtesKereses: 2, emberismeret: 3, szepbeszed: 2 },
    gear: [
      "Posztóköpeny", "Rejtett pénzöv", IROSZER, "Díszes pipa", as("Finomabb pipadohány", "Finomabb pipadohány, kis papírcsomag"), as("Ajánlólevél", "Ajánlólevél egy üzleti kapcsolattól"),
      { choose: "fegyver", label: "Fegyver", options: [one("Bicska"), one("Pásztorbot")] }
    ],
    fortelyok: ["Tudom, mi kell neked", "Engem nem versz át", "Az üzlet mellé"]
  },
  tanult: {
    name: "Tanult ember",
    text: [
      "A Tanult ember iskolázottság, egyházi képzés vagy valamely hosszabb tanulást igénylő szakma révén tett szert tudására. Ide tartozhat a pap, prédikátor, jegyző, tanító, orvos, felcser, borbély, írnok és más olyan ember, akinek megélhetésében a műveltség vagy valamely tanult szakértelem játszik fontos szerepet.",
      "A Kenyérkereset a választott tanult szakma gyakorlati oldalát képviseli. Kiemelt Írás/Olvasása jóval többet jelent puszta betűismeretnél: képes összetettebb levelek, nyilvántartások, rendeletek és hivatalos iratok értelmezésére és elkészítésére.",
      "Tanulmányai révén az Imádságban is jártas, így vigaszt nyújthat betegség, gyász vagy veszedelem idején. Gyógyítása az emberi testtel, betegségekkel és sérülésekkel kapcsolatos tanult ismereteket jelenti."
    ],
    skills: { kenyerkereset: 2, irasOlvasas: 3, imadsag: 2, gyogyitas: 2 },
    gear: [
      "Posztóköpeny",
      { choose: "csomag", label: "A szakmádhoz illő csomag", options: [
        { label: "Orvos, felcser vagy borbély", items: ["Felcsertáska, orvosi táska", "Kötszercsomag, három ellátásra", "Patikai fájdalomcsillapító, három kezelésre", "Sínkészlet, rögzítőpólyákkal", IROSZER] },
        { label: "Pap vagy prédikátor", items: [as("Biblia, imakönyv", "Biblia vagy imakönyv"), as("Kereszt, rózsafüzér", "A vallásához illő kegytárgy"), IROSZER, "Faggyúgyertya, 3 darab", as("Ajánlólevél", "Ajánlólevél egy egyházi kapcsolattól")] },
        { label: "Jegyző, írnok vagy tanító", items: [IROSZER, "Fedeles fa- vagy bádogdoboz", "Friss újság", "Vidéktérkép, kézzel másolt útvázlat", as("Ajánlólevél", "Ajánlólevél egy korábbi tanártól vagy munkaadótól")] }
      ] },
      "Bicska"
    ],
    fortelyok: ["Tanult szem", "Hadd magyarázzam el", "Van még remény"]
  }
};

/** Kezdőló: csak ha a csapat lovas kalandokra készül; nem ad külön bónuszt. */
export const STARTING_HORSE = "Átlagos hátasló";
