// ----- Devis d'intervention fait chez le client : cabinet, description, pièces, main-d'œuvre, déplacement -----
// Les prix affichés servent de repère ; ceux du devis sont relus dans Extrabat par le serveur (DevisTech.gs).
// Écran partagé par Dictée (téléphone) et l'Agence (ordinateur, agence/devis-pc.js pose DS_PC = true).
// Utilise les fonctions de la page : $, esc, ls, api, norm, trouverCab, ecranCode, CABS, et celles de la base SAV (SV, svLire…).
const DS_GRAND = !!window.DS_PC;
const DS_ZN = { FM1: 'Zone 1', 'Forfait-Z2': 'Zone 2', 'Forfait-Z3': 'Zone 3', 'Forfait-HZ': 'Hors zone' };
const dsEur = v => (Math.round((Number(v) || 0) * 100) / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const dsPrix = v => Number(String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.')) || 0;
const dsNouveau = () => ({ cab: '', cabId: '', c: null, desc: '', pieces: [], heures: 1, zone: '', vip: false, email: '', demande: dsId(), apps: [], ed: null, pa: '' });
const dsId = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 14));
// Appareil : marque, puis modèle rangé par type (catégories de « Parc installé »). Modèles tirés du catalogue Extrabat MATÉRIEL.
const DS_CAT = { F: 'Fauteuil / unit', E: 'Éclairage / scialytique', R: 'Radio intra-orale / capteur', P: 'Panoramique / cône beam', C: 'Scanner intra-oral / CFAO', S: 'Stérilisation (autoclave, thermodésinfecteur)', A: 'Compresseur / aspiration', K: 'Compresseur / aspiration', I: 'Instruments rotatifs (turbine, contre-angle, moteur)', M: 'Mobilier', T: 'Mobilier', N: 'Informatique', O: 'Autre' };
// Types montrés au technicien, de A à Z, « Autre » à la fin
const DS_TYPES = { A: 'Aspiration', S: 'Autoclave / stérilisation', K: 'Compresseur', E: 'Éclairage', F: 'Fauteuil / unit', I: 'Instruments / moteurs / détartreurs', M: 'Mobilier', P: 'Panoramique / cône beam', R: 'Radio intra-orale / capteur', C: 'Scanner intra-oral / CFAO', T: 'Selle / Tabouret', N: 'Informatique', O: 'Autre' }, DS_ORDRE = ['A', 'S', 'K', 'E', 'F', 'N', 'I', 'M', 'P', 'R', 'C', 'T', 'O'];
const DS_MOD = {
  'Airel Quetin': { F: 'K2|K2 ONE|K2 EVO|K2 EVO.2|K2 NEO|K2 NEO.2|PE9|PE9 ONE|PE9 EVO.2|PE9 NEO.2|PE9 ORTHO|PE8|PE8+|PE8 ONE|PE8 TWIN|PE7|PE5|Pacific|Pacific 3 NEO|Cart DRIVE|Cart EVO|Cart NEO 2', T: 'Selle Harley|Siège Syncro|Siège Assist' },
  'Belmont': { F: 'Clesta II|Clesta Eurus|Eurus S1|Eurus S4|Eurus S6|Eurus S8|S8 Swing|Cleo 2|Clair|Progres|Contour|Cart Eurus', E: 'Scialytique Eurus|AL902|AL920|ALD212W', T: 'Tabouret Belstool' },
  'Carestream': { P: 'CS 8100|CS 8100SC|CS 8100 3D|CS 8100SC 3D|CS 8200 3D|CS 8200 3D Access|CS 8200 3D Neo|CS 8200SC 3D|CS 9000 3D|K8000', R: 'CS 2100|CS 2200|CS 2200 Irix|RVG 5200|RVG 6200|CS 7200|CS 7600|CS 1200|CS 1300|CS 1500' },
  'Cattani': { K: 'AC100|AC200|AC200Q|AC310', A: 'Turbo Smart Cube|Turbo Smart 2 postes|Micro Smart Cube|Turbo Jet 1|Turbo Jet 2|Tecno Jet|Uni Jet 75|Aspi Jet 6|Aspi Jet 7|Aspi Jet 8|Aspi Jet 9' },
  'Dürr Dental': { K: 'Tornado T1|Compresseur T2|Compresseur Duo|Compresseur Duo Tandem|Compresseur Trio|Compresseur Quattro Tandem|Power Tower', A: 'Tyscor VS 2|VS 300 S|VS 600|VS 900 S|VS 1200 S|VSA 300 S|VSA 600 S|VSA 900 S|VSA 1200 S|V 300 S|V 600|V 900 S|V 1200 S|VC 65|Power Tower|Récupérateur CA 1|Récupérateur CA 2|Récupérateur CA 4|CAS 1', R: 'VistaIntra|VistaScan Mini Easy|VistaScan Mini Plus|VistaScan Mini View' },
  'Melag': { S: 'Vacuclave 118|Vacuclave 123|Vacuclave 323|Vacuklav 23 B+|Vacuklav 24 B+|Vacuklav 30 B+|Vacuklav 31 B+|Vacuklav 40 B+|Vacuklav 41 B+|Vacuklav 44 B+|Cliniclave 45|MELAtherm 10|MELAseal 100+|MELAseal 200|MELAseal 300|MELAseal Pro|MELAdem 40|MELAdem 47' },
  'NSK': { S: 'iClave 18|iClave 24|iClave+ 18|iClave+ 24|iCare|iCare+|Seal|Demin30', I: 'Surgic Pro|Surgic Pro 2|VarioSurg|Varios 170|Varios 970|Varios Combi Pro|Endo-Mate TC2|NLX Nano' },
  'Acteon': { P: 'X-Mind Prime 3D|X-Mind Trium|X-Mind Optima 3D', R: 'X-Mind Unity|X-Mind DC|Sopix 1|Sopix 2|PSPIX 2', I: 'Newtron P5|Newtron Booster|Suprasson P5|Piezotome|Servotome|Mini LED' },
  'Faro': { S: 'Nisea 18|Nisea 23', E: 'Alya|Alya Plus|Maia|Eva|Siderea|Poly' },
  'Miglionico': { F: 'Nice One|Nice Glass|NG|NG Flex|NT|NT Flex|N1L|G60|P19T', T: 'Selle Wild|Tabouret Planet' },
  'XO Care': { F: 'XO Flex|XO Flow' },
  'Owandy': { P: 'I-Max|I-Max 3D', R: 'Kristal-X|Capteur Visteo|Capteur One|Capteur Opteo|RX Portable' },
  'Vatech': { P: 'PaX-i Plus|PaX-i SC|PaX-i3D Smart|PaX-i3D Smart 2|PaX-i3D Green 2|PaX-i3D Green X', R: 'EzRay Air W|EzRay Air P|EzRay Premium|EzSensor Classic|EzSensor HD|EzSensor Wave|VSP', C: 'EzScan' },
  'Dexis': { C: 'CS 3800|CS 3800W|Imprevo' },
  'Gamasonic': { S: 'Sonomatic SNC17E|Sonomatic SNC17ED|SNC17 Slide|Sonocleaner|Cyclonic 13 L|Cyclonic 17 L' },
  'Euronda': { S: 'E9|E10|Euroseal|Euroseal Infinity|Aquafilter' },
  'Meunier Carus': { F: 'Paso|Bali|Ibiza|DSA 2000L|DSA 2500|Table ergologique', E: 'Elio SC', T: 'Selle Poney|Selle MINI Poney|Siège Amazone|Siège Camargue|Siège ergonomique MC' },
  'EMS': { I: 'Airflow Prophylaxis Master|Airflow Handy|Piezon Master 700' },
  'Bien-Air': { I: 'MX2|MCX' },
  'Degré K': { E: 'LOLé 2|Albédo N8|Candela' }, 'Oudin': { E: "R'Media|R'Libre|Risorius|Olism|O'méDia" }, 'Zenium': { E: 'Chrom-NT|Prism|Ora' },
  'MGF': { K: 'Prime 1|Prime 2|Prime 3|Prime M 24/7|Prime S|Tandem Prime 100/30|Tandem Prime 100/50|CS 50/15|Sky 50/15|Genesi' },
  'Tecnodent': { F: 'Sting|Sting 115|Linda|Linda II|Linda 3|Linda Evo|Linda Next|ECO 19|T1000|Pluto|Venus' },
  'Intercontidental': { M: 'Meuble de cabinet|Meuble de stérilisation' }, 'Dental Art': { M: 'Meuble de cabinet|Meuble de stérilisation' }, 'Support Design': { T: 'Selle Perfect Classic|Selle Perfect Advanced|Selle Perfect Lite|Selle Perfect Lite Advanced|Selle Perfect Lite Hybrid|Selle Classic Mini|Siège Support|Tabouret Prisma' }, 'Ferlain': { M: '', O: '' },
  // ----- informatique -----
  'PC assemblé': { N: 'Ordinateur|Serveur' }, 'Asus': { N: 'Ordinateur|Ordinateur portable|Écran' }, 'Acer': { N: 'Ordinateur|Ordinateur portable|Écran' }, 'Dell': { N: 'Ordinateur|Ordinateur portable|Serveur|Écran' }, 'Fujitsu': { N: 'Ordinateur|Serveur' }, 'HP': { N: 'Ordinateur|Ordinateur portable|Serveur|Écran|Imprimante' },
  'Iiyama': { N: 'Écran' }, 'Lenovo': { N: 'Ordinateur|Ordinateur portable|Serveur' }, 'MSI': { N: 'Ordinateur|Ordinateur portable|Écran' }, 'Synology': { N: 'Serveur NAS' },
  // ----- autres marques rencontrées en dépannage -----
  '3Shape': { C: 'Trios|Trios 3|Trios 4|Trios 5' },
  'A-dec': { F: '200|300|400|500|Performer' },
  'Ancar': { F: 'SD-150|SD-175|SD-300|Syncro T5' },
  'Anthogyr': { I: 'Implanteo' },
  'Anthos': { F: 'A3|A5|A6|A7|A9' },
  'Castellini': { F: 'Puma|Skema|Duo' },
  'Chirana': { F: 'Smile|Cheese' },
  'Cominox': { S: 'Sterilclave 18|Sterilclave 24' },
  'DBI': { F: 'Unit|Cart' }, 'DCI': { F: 'Series IV|Mini unit III|Alternative' },
  'Dental X': { S: 'Domina Plus B|Galit|MX 230' },
  'DKL': { F: 'L1-ECO|L1-ECO-AIR|L1-SOLO|L1-S300|L1-S600|D1-SOLO|D1-EP|Ergo 3|Astrum|Aveo|Allecto' },
  'Dr. Mach': { E: 'Mach 115|Mach 120|Mach 130|Mach M2|Mach M3|Triaflex' },
  'Ekom': { K: 'DK50 Plus|DK50 2V' }, 'Enerfluid': { A: 'Pompe à vide' },
  'Eurodent': { F: 'Isoplus' },
  'Fedesa': { F: 'Coral|Coral Lux|Midway|Midway Lux|Astral|Marbella|Carisma|Ronda|S-Line' },
  'Forest': { F: '' }, 'Gamain': { E: '2165 HF|2865 HF|3965|6065' },
  'G.Comm': { E: 'Iris|Iris View|Polaris' }, 'Gendex': { P: 'Orthoralix 9200' }, 'Getinge': { S: 'HS 11|HS 22' },
  'Heka Dental': { F: 'UnicLine|UnicLine S|Heka G+|Heka S+' },
  'HMCE': { S: 'Alphaklave 23|Alphaklave Classic 2|Alphaklave Néo 2|Clean One' },
  'Isolite': { A: 'Isolite' }, 'Jun-Air': { K: 'Model 3|Model 6|Model 12' }, 'Kaelux': { O: 'Laser Wiser Icone 2|Laser Wiser Icone 3' },
  'KaVo': { F: 'Estetica E50|Estetica E70|Estetica E80|Estetica 1058|Estetica 1065|Estetica 1066', S: 'STERIclave B 2200', I: 'SONICflex|KEY Laser 3+' },
  'Kodak / Trophy': { P: 'K8000|K9000|K9500', R: 'K2100|K2200|Irix 70|Novelix|RVG 5000|RVG 5100|RVG 6000|RVG 6100|RVG 6500|RVG Ultimate' },
  'Loran': { M: 'Meuble de cabinet|Meuble de stérilisation' }, 'Luzzani': { I: 'Minilight|Minimate' },
  'Mectron': { I: 'Piezosurgery Touch|Piezosurgery White|Piezosurgery 3|Multipiezo|Micropiezo S|Combi Touch|Combi S|Starjet|Turbodent|Starlight' },
  'Medit': { C: 'i500|i700|i700W|i900' },
  'Metasys': { A: 'Excom Hybrid 2|MST 1|Compact Dynamic|Compact Eco Dynamic|Green & Clean M2' }, 'MHC': { F: 'Cart mobile', E: 'Éclairage de chirurgie' },
  'Micro-Mega': { I: '' }, 'Miele': { S: 'G 7735|G 7736|G 7830|G 7831|G 7835|G 7836|G 7881|G 7882|PG 8581|PG 8591' },
  'Mocom': { S: 'Millennium|Mille B+|Millseal Evo|Extrema|Proxima|Prima|Futura|Supreme' },
  'Morita': { I: 'Dentaport ZX|Root ZX|Root ZX Mini|Tri Auto ZX|Tri Auto Mini', P: 'Veraviewepocs' },
  'Neos': { I: 'Micromoteur Premium' }, 'Newstar': { S: '' }, 'OMS': { F: 'Duke|Universal|Virtuosus' },
  "Oxy'Pharm": { S: 'Nocospray 2|Alpha Clean 18|Alpha Clean 27' }, 'Pelton & Crane': { F: 'Spirit 1500|Spirit 1800|Spirit 3000', E: 'Helios|LF II|LF III' },
  'Planmeca': { F: 'Compact i|Compact i5|Compact i Touch|Compact S|Sovereign|Sovereign Classic', P: 'ProMax|ProMax 3D|ProOne', R: 'ProX|Intra|ProSensor', C: 'PlanScan|Emerald' },
  'Renfert': { A: 'Silent Compact', O: 'Dustex|Basic Eco' }, 'Reverberi': { S: 'Pratika|Pratika Eco|Pratika B Eco|Matika|Full Clave' }, 'Ritter': { F: '' },
  'Saratoga': { O: 'Smily|Smily Plus' }, 'Schick': { I: 'C1|C2|C3|Qube' }, 'SciCan': { S: 'Statim 2000|Statim 5000|Hydrim C51wd|Hydrim M2|Statmatic|Bravo' },
  'Sirona / Dentsply': { F: 'C2+|C3+|C4+|C5+|C6+|C8+|M1|M1+|Sinius|Teneo|Intego', P: 'XG 3D|XG 5|Galileos|Orthophos Plus|Orthophos SL|Orthophos 5', R: 'Heliodent DS|Heliodent Vario|Heliodent Plus|Xios', S: 'DAC Universal|DAC Professional', C: 'Cerec 2|Cerec 3|Cerec AC|Omnicam|Primescan|MC XL' },
  'Steelco': { S: 'DS 50|DS 50 DRS|DS 50 DRSD' }, 'Stern Weber': { F: 'S190|S200|S220 TR|S280 TRC|S300|S320 TR|S380 TRC|300 P' },
  'Tecno-Gaz': { S: 'Onyx B|Europa B|Hygene A5|Pura Plus', A: 'Kyri DSS', F: 'Kyri Evo' }, 'Ugin': { A: 'Pompe à vide', O: 'Four' },
  'Ushio': { O: 'TheraBeam SuperOsseo' }, 'Velopex': { I: 'Aquacare simple|Aquacare Twin' }, 'Visiodent': { R: 'RSV5' }, 'Vita': { O: 'Vacumat|Smart Fire' },
  'W&H': { S: 'Lisa|Lina|Assistina|Assistina Twin|Seal|Seal²', I: 'Implantmed|Piezomed|Proxeo' }, 'Zeiss': { O: 'Microscope' }, 'Zilfor': { F: 'Cart|Ortho Cart', O: 'Amico Box' },
};
// Un vrai numéro : au moins 3 caractères, un chiffre, pas une suite du même signe
const dsSerieOk = v => { const x = String(v || '').replace(/[^a-z0-9]/gi, ''); return x.length >= 3 && /\d/.test(x) && !/^(.)\1+$/.test(x); };
// Marques et modèles écrits à la main par l'équipe : gardés sur le serveur (feuille « Modèles ajoutés »), proposés ensuite à tous. [[type, marque, modèle]]
let DS_AJ = []; try { DS_AJ = JSON.parse(ls.get('dict_ds_mod') || '[]'); } catch (e) {}
const dsAjouts = l => { if (Array.isArray(l)) { DS_AJ = l; ls.set('dict_ds_mod', JSON.stringify(l)); } };
const dsCol = x => norm(String(x).replace(/\+/g, ' plus ')).replace(/ /g, '');   // « S8 swing » = « S8 Swing » = « s8-swing »
// Types : la liste, puis ceux écrits à la main (leur nom sert de code) ; « tabouret » retrouve « Selle / Tabouret »
const dsTypeNom = t => DS_TYPES[t] || t, dsTypes = () => { const p = [...new Set(DS_AJ.map(x => x[0]))].filter(t => !DS_TYPES[t]); return DS_ORDRE.filter(t => t !== 'O').concat(p).sort((x, y) => dsTypeNom(x).localeCompare(dsTypeNom(y), 'fr', { sensitivity: 'base' })).concat('O'); };
const dsTypeConnu = v => { const u = x => dsCol(x).replace(/[sx]$/, ''), k = u(v); return dsTypes().find(t => u(dsTypeNom(t)) === k || dsTypeNom(t).split('/').some(y => u(y) === k)); };
const dsTypeDe = (cat, lib, mq) => cat === 'Mobilier' ? (/selle\b|tabouret|si[eè]ge/i.test(lib) ? 'T' : 'M') : DS_ORDRE.find(t => DS_CAT[t] === cat && (!mq || dsMarques(t).includes(mq))) || DS_ORDRE.find(t => DS_CAT[t] === cat) || 'O';
const dsMarqueConnue = v => Object.keys(DS_MOD).concat(DS_AJ.map(x => x[1])).find(k => dsCol(k) === dsCol(v));
function dsCatalogue() {
  const M = {}; Object.keys(DS_MOD).forEach(k => { M[k] = {}; Object.keys(DS_MOD[k]).forEach(t => { M[k][t] = DS_MOD[k][t].split('|').filter(Boolean); }); });
  DS_AJ.forEach(([t, mq, mo]) => { const k = dsMarqueConnue(mq) || mq, o = M[k] = M[k] || {}, l = o[t] = o[t] || []; if (mo && !l.some(x => dsCol(x) === dsCol(mo))) l.push(mo); });
  return M;
}
const dsModeles = (mq, t) => (dsCatalogue()[dsMarqueConnue(mq)] || {})[t] || [];
async function dsRetenir(t, marque, modele) { try { const r = await dsApi('tdv_modele', { type: t, marque, modele }); dsAjouts(r.ajouts); } catch (e) {} }   // sans réseau : retenu à la création du devis
const dsMarques = t => { const M = dsCatalogue(); return Object.keys(M).filter(k => M[k][t] !== undefined); };
const dsMarquesTri = t => dsMarques(t).sort((x, y) => x.localeCompare(y, 'fr', { sensitivity: 'base' }));
// Ligne de facture (« BELMONT fauteuil EURUS S8 Swing VAC PACK… ») : la marque écrite en premier, puis le modèle connu le plus long, sinon le début du libellé
const DS_ALIAS = { 'satelec': 'Acteon', 'sopro': 'Acteon', 'quetin': 'Airel Quetin', 'airel': 'Airel Quetin', 'trophy': 'Kodak / Trophy', 'kodak': 'Kodak / Trophy', 'sirona': 'Sirona / Dentsply', 'dentsply': 'Sirona / Dentsply', 'durr': 'Dürr Dental', 'dentalart': 'Dental Art', 'meunier': 'Meunier Carus', 'oudin dentaire': 'Oudin', 'xo': 'XO Care', 'interconditendal': 'Intercontidental' };
function dsVenduLire(v) {
  // Ordinateur « pour panoramique Carestream » : Carestream n'est pas sa marque ; on ne retient qu'une marque d'informatique
  if (v.categorie === 'Informatique') {
    if (v.modele) return { marque: v.marque || '', modele: v.modele };
    const mo = v.lib.replace(/^RCU\s*:\s*/i, '').replace(/\s*(\(|,|\s-\s|\bPC\b|\bCPU\b|\bProcesseur\b|\bWindows\b|\bINTEL\b|\bn ?°|\bsans n|\bLED\b|\bau cabinet\b|\bcompren).*$/i, '').trim();
    // « Ordinateur Tour … écran IIYAMA » : la marque citée plus loin est celle d'un composant, pas celle de l'ordinateur
    const h = ' ' + norm(mo) + ' ', mq = dsMarques('N').find(k => h.includes(' ' + norm(k) + ' ')) || '', nu = mq ? mo.replace(new RegExp('\\b' + mq + '\\b\\s*', 'i'), '').trim() : mo;
    return { marque: mq, modele: (nu || mo || v.lib).slice(0, 60) };
  }
  const h = ' ' + norm(v.lib) + ' ', M = dsCatalogue(); let mq = '', mot = '', pos = 1e9;
  Object.keys(M).map(k => [norm(k), k]).concat(Object.entries(DS_ALIAS)).forEach(([w, k]) => { const i = h.indexOf(' ' + w + ' '); if (i >= 0 && (i < pos || i === pos && w.length > mot.length)) { pos = i; mq = k; mot = w; } });
  // Le modèle doit commencer (et, s'il est court, finir) sur un mot ; « pour iClave » désigne un accessoire, pas l'appareil
  const mots = norm(v.lib.replace(/\spour (?!\d).*$/i, '').replace(/\+/g, ' plus ')).split(' '), deb = []; let c = ''; mots.forEach(m => { deb.push(c.length); c += m; }); deb.push(c.length);
  const ou = x => { const m = dsCol(x); return m.length < 2 ? -1 : deb.filter(i => c.startsWith(m, i) && (m.length > 5 || deb.includes(i + m.length))).pop() ?? -1; };
  const l = Object.values(M[mq] || {}).flat().filter(x => ou(x) >= 0).sort((x, y) => dsCol(y).length - dsCol(x).length || ou(y) - ou(x));
  const court = v.lib.replace(/\s*(\(|,|\bsans\b|\bavec\b|\bambidextre|\bcouleur|\bteinte|\bsellerie|\bs?n ?° ?|\bnuméro|\bRadio rétro|\bpour \d|\bOffre\b).*$/i, '').replace(/[\s-]+$/, ''), suite = pos < 3 ? court.split(/\s+/).slice(mot.split(' ').length).join(' ') : court;
  return { marque: mq, modele: l[0] || ((suite || court || v.lib).replace(/^(satelec|nouveau|fauteuil|\s)+(?=\S)/i, '').slice(0, 60).trim() || court.slice(0, 60)) };
}
const dsNomApp = a => a.marque + ' ' + a.modele + (a.salle ? ' (' + a.salle + ')' : '');
let DS = null, dsArt = null, dsVu = null;
try { DS = JSON.parse(ls.get('dict_ds') || 'null'); } catch (e) {}
if (!DS || !DS.demande) DS = dsNouveau();
if (!Array.isArray(DS.apps)) { DS.apps = DS.app && DS.app.fini && (dsSerieOk(DS.app.serie) || DS.app.photo) ? [Object.assign({ k: dsId() }, DS.app)] : []; DS.ed = null; DS.pa = DS.apps[0] ? DS.apps[0].k : ''; delete DS.app; }
const dsSauver = () => ls.set(DS.bon ? 'dict_bon' : 'dict_ds', JSON.stringify(DS));   // DS.bon : même formulaire, pour un bon d'intervention (bon-sav.js)
// Toute modification annule l'aperçu : on n'envoie que ce qui a été vu
const dsChange = () => { dsVu = null; const z = $('dsVu'); if (z) z.innerHTML = ''; dsSauver(); };

function zoneDevisSav() {
  return '<div class="chips" id="dsOng"><button data-v="n" class="on">+ Nouveau devis</button><button data-v="l">📋 Mes devis</button></div><p class="err" id="err"></p><div id="ok"></div><div id="dsZ" style="display:flex;flex-direction:column;gap:12px"></div>' +
    '<datalist id="cabs">' + CABS.slice(0, 4000).map(c => '<option value="' + esc(c) + '">').join('') + '</datalist>';
}
function initDevisSav() {
  if (DS.bon) { try { DS = JSON.parse(ls.get('dict_ds') || 'null'); } catch (e) { DS = null; } if (!DS || !DS.demande || !Array.isArray(DS.apps)) DS = dsNouveau(); dsVu = null; }
  $('dsOng').onclick = e => { const b = e.target.closest('button'); if (!b) return; document.querySelectorAll('#dsOng button').forEach(x => x.classList.toggle('on', x === b)); $('err').textContent = ''; $('ok').innerHTML = ''; b.dataset.v === 'l' ? dsListe() : dsForm(); };
  dsForm(); dsArticles();
}
function dsErreur(e) { if (e && e.message === 'expire') return; if (e && e.message === 'code') { ecranCode('Session expirée : entrez à nouveau votre code.'); return; } if ($('err')) { $('err').textContent = e && e.metier ? e.message : 'Pas de réseau : ' + (DS.bon ? 'le bon' : 'le devis') + ' reste enregistré sur cet appareil, réessayez.'; $('err').scrollIntoView({ block: 'center' }); } }
async function dsApi(op, d) { const r = await api(op, d); if (!r.ok) { const e = new Error(r.message || 'Erreur'); e.metier = true; e.r = r; throw e; } return r; }

function dsForm() {
  const B = {
    cab: '<label>1. Cabinet</label><input id="dsCab" list="cabs" value="' + esc(DS.cab) + '" placeholder="Tapez le nom : Dr Marty…" autocomplete="off"><div id="dsCli"></div>',
    app: '<label>2. Appareils concernés (un ou plusieurs)</label><div id="dsApp"></div>',
    desc: '<label>' + (DS_GRAND ? '4. Intervention' : '3. Intervention (dictez avec le micro)') + '</label><textarea id="dsDesc" placeholder="Ex. : remplacement de l\'électrovanne d\'eau du fauteuil salle 2">' + esc(DS.desc) + '</textarea>',
    pie: '<label>' + (DS_GRAND ? 3 : 4) + '. Pièces (une ou plusieurs)</label>', liste: '<div id="dsP"></div>', cher: '<div id="dsPa"></div><input id="dsQ" autocomplete="off"><div id="dsR"></div>',
    mo: '<label>5. Main-d\'œuvre</label><div class="pj-qte" style="font-size:16px"><button id="dsHm" aria-label="Moins">−</button><b id="dsH" style="min-width:64px;text-align:center;color:var(--navy)"></b><button id="dsHp" aria-label="Plus">+</button><span id="dsHx"></span></div>',
    dep: '<label>6. Déplacement</label><div class="chips" id="dsZo"></div><div class="dern" id="dsKm"></div>',
    fin: '<div id="dsRem" hidden></div><div class="cf-tot" id="dsT"></div><button class="btn" id="dsVoir">Voir le devis</button><div id="dsVu" style="display:flex;flex-direction:column;gap:12px"></div>',
    raz: '<button class="ret" id="dsRaz" style="align-self:center;border-color:var(--line);color:var(--muted)">Effacer et recommencer</button>' };
  if (DS.bon) bsTextes(B);
  $('dsZ').innerHTML = DS_GRAND ? '<div class="dspc"><section>' + B.cab + B.app + '</section><section>' + B.pie + B.cher + B.liste + '</section><section>' + B.desc + B.mo + B.dep + B.fin + B.raz + '</section></div>'
    : B.cab + B.app + B.desc + B.pie + B.liste + B.cher + B.mo + B.dep + B.fin + B.raz;
  $('dsCab').onchange = () => dsChoisir($('dsCab').value);
  $('dsDesc').oninput = () => { DS.desc = $('dsDesc').value; dsChange(); };
  $('dsQ').oninput = dsCherche; if (DS_GRAND) dsClavier();
  $('dsHm').onclick = () => { DS.heures = Math.max(0, DS.heures - .5); dsChange(); dsMaj(); };
  $('dsHp').onclick = () => { DS.heures = Math.min(40, DS.heures + .5); dsChange(); dsMaj(); };
  $('dsZo').onclick = e => { const b = e.target.closest('button'); if (!b) return; DS.zone = b.dataset.z; dsChange(); dsMaj(); };
  $('dsVoir').onclick = DS.bon ? bsApercu : dsApercu;
  $('dsRaz').onclick = () => { if (confirm(DS.bon ? 'Effacer ce bon ?' : 'Effacer ce devis ?')) { DS = DS.bon ? bsNouveau() : dsNouveau(); dsChange(); dsForm(); } };
  dsClient(); dsAppareil(); dsPieces(); dsMaj(); if (DS.bon) bsForm();
  if (DS.cabId && !DS.c) dsCharger(); else if (DS.c && !DS.vendus) dsMateriel();
}
// Cabinet : retrouvé par son nom, puis fiche Extrabat, e-mail et zone
function dsChoisir(txt, id) {
  $('err').textContent = ''; const t = id ? { id, nom: txt } : trouverCab(txt);
  DS.c = null; DS.vendus = null; DS.vAlerte = ''; DS.zone = ''; DS.vip = false; DS.email = ''; DS.cabId = ''; DS.cab = String(txt).trim(); DS.apps = DS.apps.filter(a => !a.n); if (DS.ed && DS.ed.n) DS.ed = null; dsChange(); dsAppareil(); dsPieces();
  if (t && t.choix) { $('dsCli').innerHTML = '<div class="chips">' + t.choix.map(x => '<button data-id="' + esc(x.id) + '" data-n="' + esc(x.nom) + '">' + esc(x.nom) + '</button>').join('') + '</div>'; $('dsCli').querySelectorAll('button').forEach(b => b.onclick = () => dsChoisir(b.dataset.n, b.dataset.id)); return; }
  if (!t || !t.id) { $('dsCli').innerHTML = txt ? '<p class="err">Cabinet inconnu : créez-le d\'abord dans l\'Agence, onglet Clients.</p>' : ''; dsMaj(); return; }
  DS.cabId = t.id; DS.cab = t.nom; $('dsCab').value = t.nom; dsSauver(); dsCharger();
}
async function dsCharger() {
  const id = DS.cabId; $('dsCli').innerHTML = '<div class="etat">Lecture de la fiche Extrabat…</div>';
  try { const r = await dsApi('tdv_client', { cabId: id }); if (DS.cabId !== id) return; DS.c = r; dsAjouts(r.ajouts); DS.email = r.essai || DS.email || r.email || ''; DS.zone = DS.zone || r.zone || ''; DS.vip = !!r.vip; dsSauver(); if ($('dsCli')) { dsClient(); dsAppareil(); dsMaj(); if (DS_GRAND && !DS.apps.length && $('dsAq')) $('dsAq').focus(); } if (DS.bon) bsDevis(); dsMateriel(); }
  catch (e) { if ($('dsCli')) $('dsCli').innerHTML = '<button class="ret" id="dsRe">↻ Relire la fiche</button>'; if ($('dsRe')) $('dsRe').onclick = dsCharger; dsErreur(e); }
}
// Matériel déjà vendu au cabinet (factures, bons de livraison) : proposé « à confirmer », lu après la fiche pour ne pas la ralentir
async function dsMateriel() {
  const id = DS.cabId; DS.vendus = null; dsAppareil();
  let r; try { r = await dsApi('tdv_materiel', { cabId: id }); } catch (e) { r = { vendus: [], alerte: 'Matériel vendu non lu : ' + (e.metier ? e.message : 'pas de réseau') + '.' }; }
  if (DS.cabId !== id) return; DS.vendus = r.vendus.map((v, i) => Object.assign({ i }, dsVenduLire(v), v)); DS.vAlerte = r.alerte || ''; dsSauver(); if (!DS.ed || !DS.ed.type && !DS.ed.marque) dsAppareil();
}
function dsClient() {
  const c = DS.c, z = $('dsCli'); if (!z || !c) return;
  if (c.lie) {
    z.innerHTML = '<div class="dern">✓ Extrabat : <b>' + esc(c.exNom) + '</b>' + (c.adresse ? ' · ' + esc(c.adresse) : ' · sans adresse') + '</div>' + (c.vip ? '<label class="pj-sw" style="margin-top:8px"><input type="checkbox" id="dsVip"' + (DS.vip ? ' checked' : '') + '> Forfait VIP (jusqu\'au ' + esc(c.vip) + ') : main-d\'œuvre et déplacement offerts</label><div class="dern">Une intervention par mois. Décochez si elle est déjà utilisée ce mois-ci.</div>' : '');
    if ($('dsVip')) $('dsVip').onchange = e => { DS.vip = e.target.checked; dsChange(); dsMaj(); };
    return;
  }
  z.innerHTML = '<div class="dern" style="color:#8A5A00">Ce cabinet n\'est pas encore relié à sa fiche Extrabat (une seule fois). ' + (c.candidats.length ? 'Laquelle est la bonne ?' : 'Aucune fiche à ce nom : reliez-le ou créez-le dans l\'Agence, onglet Clients.') + '</div>' +
    c.candidats.map(x => '<button class="ret" style="display:block;width:100%;text-align:left;margin-top:6px;border-color:var(--navy);color:var(--navy)" data-ex="' + esc(x.id) + '">' + esc(x.nom) + '<br><small style="font-weight:500;color:var(--muted)">' + esc([x.adresse, x.email].filter(Boolean).join(' · ') || 'sans adresse') + '</small></button>').join('');
  z.querySelectorAll('[data-ex]').forEach(b => b.onclick = async () => {
    const x = c.candidats.find(y => String(y.id) === b.dataset.ex); if (!confirm('Relier « ' + DS.cab + ' » à « ' + x.nom + ' » dans Extrabat ?')) return;
    b.disabled = true; try { await dsApi('exb_lier', { cabId: DS.cabId, exId: String(x.id), nom: DS.cab }); DS.c = null; dsCharger(); } catch (e) { b.disabled = false; dsErreur(e); }
  });
}
// Appareils : déjà connus du cabinet, sinon type → marque → modèle → n° de série. DS.apps = validés, DS.ed = en cours de saisie.
function dsAppareil() {
  const z = $('dsApp'); if (!z) return; const q0 = $('dsAq'), rap = q0 ? { v: q0.value, f: document.activeElement === q0 } : null; const a = DS.ed || (DS.apps.length ? null : {}), btn = 'style="border-color:var(--navy);color:var(--navy)"', connus = (DS.c && DS.c.appareils || []).filter(x => !DS.apps.some(y => y.n && y.n === x.n || y.serie && y.serie === String(x.serie).toUpperCase() && norm(y.marque) === norm(x.marque)));
  const vendus = (DS.vendus || []).filter(v => !DS.apps.some(y => y.v === v.i || v.serie && y.serie === v.serie));
  const pose = x => { DS.ed = x; $('err').textContent = ''; dsChange(); dsAppareil(); if (DS_GRAND && x) { const c = $('dsAs') || $('dsAl'); if (c) c.focus(); } }, liste = DS.apps.map((x, i) => '<div class="pj-salle" style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><span style="flex:1"><b style="color:var(--navy)">' + esc(x.marque + ' ' + x.modele) + '</b><br><small class="dern">' + (x.serie ? 'N° de série <b>' + esc(x.serie) + '</b>' : '📷 Plaque illisible, photo jointe') + (x.salle ? ' · ' + esc(x.salle) : '') + '</small>' + (x.garantie ? '<br><small style="color:var(--ok);font-weight:700">🛡 Sous garantie jusqu\'au ' + esc(x.garantie) + '</small>' : '') + '</span><button class="ret" data-mo="' + i + '" ' + btn + '>Modifier</button><button data-ot="' + i + '" aria-label="Retirer" style="border:0;background:none;color:var(--ko);font-size:18px">✕</button></div>').join('');
  const brancher = () => {
    z.querySelectorAll('[data-mo]').forEach(b => b.onclick = () => { if (DS.ed && DS.ed.marque && !confirm('Abandonner l\'appareil en cours de saisie ?')) return; pose(Object.assign({}, DS.apps[+b.dataset.mo], { garantie: '' })); });
    z.querySelectorAll('[data-ot]').forEach(b => b.onclick = () => { const x = DS.apps[+b.dataset.ot]; if (!confirm('Retirer ' + dsNomApp(x) + ' de ' + (DS.bon ? 'ce bon' : 'ce devis') + ' ?')) return; DS.apps = DS.apps.filter(y => y !== x); if (DS.ed && DS.ed.k === x.k) DS.ed = null; dsChange(); dsAppareil(); dsPieces(); });
    if ($('dsAn')) $('dsAn').onclick = () => pose(null);
  };
  const garder = x => { if (x.serie && DS.apps.some(y => y.k !== x.k && y.serie === x.serie && norm(y.marque) === norm(x.marque))) { $('err').textContent = 'Ce numéro de série est déjà dans ' + (DS.bon ? 'le bon.' : 'le devis.'); return; } if (!x.k) { x.k = dsId(); DS.apps.push(x); } else DS.apps = DS.apps.map(y => y.k === x.k ? x : y); DS.pa = x.k; $('err').textContent = ''; DS.ed = null; dsChange(); dsAppareil(); dsPieces(); if (DS_GRAND) $('dsQ').focus(); };
  if (!a) {
    z.innerHTML = liste + (DS.apps.length < 10 ? '<button class="ret" id="dsAj" style="border-style:dashed;border-color:var(--navy);color:var(--navy)">+ Ajouter un autre appareil</button>' : ''); brancher();
    if ($('dsAj')) $('dsAj').onclick = () => pose({}); return;
  }
  const autres = liste, annuler = DS.apps.length ? '<button class="ret" id="dsAn" style="margin-top:8px;border-color:var(--line);color:var(--muted)">Annuler</button>' : '';
  const puces = (l, at) => '<div class="chips">' + l.map(x => '<button data-' + at + '="' + esc(x[0]) + '">' + esc(x[1]) + '</button>').join('') + '</div>', titre = t => '<div class="dern" style="margin:8px 0 4px"><b>' + t + '</b></div>';
  const chemin = (nom, retour) => '<div style="display:flex;gap:8px;align-items:center"><b style="flex:1;color:var(--navy)">' + esc(nom) + '</b><button class="ret" id="dsAb" ' + btn + '>‹ ' + retour + '</button></div>';
  const cadre = h => { z.innerHTML = autres + '<div class="pj-salle">' + h + annuler + '</div>'; brancher(); };
  const lib = (id, ph) => titre('Pas dans la liste ?') + '<div style="display:flex;gap:8px"><input id="' + id + '" placeholder="' + ph + '" autocomplete="off" style="flex:1;min-width:0"><button class="ret" id="dsAo" ' + btn + '>OK</button></div>';
  if (!a.type && !a.marque) {
    cadre((DS_GRAND ? '<input id="dsAq" autocomplete="off" placeholder="🔎 Marque, modèle ou n° de série : k2 evo"><div id="dsAqr"></div>' : '') + (connus.length ? titre('Déjà connus dans ce cabinet') + connus.map((x, i) => '<button class="ret" data-k="' + i + '" style="display:block;width:100%;text-align:left;margin-bottom:6px;border-color:var(--line);color:var(--text);font-weight:500"><b style="color:var(--navy)">' + esc((x.marque + ' ' + x.modele).trim()) + '</b><br><small>' + esc([x.salle, x.serie ? 'N° ' + x.serie : 'n° de série à relever', x.garantie ? 'sous garantie' : ''].filter(Boolean).join(' · ')) + '</small></button>').join('') : '') +
      (DS.c && (DS.c.ouvrages || []).length ? '<div class="dern">Noté dans Extrabat : ' + esc(DS.c.ouvrages.join(', ')) + '</div>' : '') + dsVendusHtml(vendus, titre) + titre(connus.length || vendus.length ? 'Ou un autre : type de matériel' : 'Type de matériel') + puces(dsTypes().map(t => [t, dsTypeNom(t)]), 't') + lib('dsAl', 'Autre type de matériel'));
    $('dsAo').onclick = () => { const v = $('dsAl').value.trim(); if (v.length < 3) { $('dsAl').focus(); return; } const t = dsTypeConnu(v) || v.charAt(0).toUpperCase() + v.slice(1); pose(Object.assign({}, a, { type: t, categorie: DS_CAT[t] || 'Autre' })); };
    const connu = x => { const y = Object.assign({}, x, { serie: String(x.serie || '').toUpperCase(), type: dsTypeDe(x.categorie, x.modele, x.marque) }); x.marque && x.modele && dsSerieOk(x.serie) ? garder(y) : pose(y); };
    z.querySelectorAll('[data-k]').forEach(b => b.onclick = () => connu(connus[+b.dataset.k]));
    const vendu = v => pose({ v: v.i, marque: v.marque, modele: v.modele, serie: v.serie, aConfirmer: v.serie ? v.source : '', garantie: v.garantie, salle: v.salle || '', installeLe: v.le, facture: /^FA/.test(v.source) ? v.source : '', categorie: v.categorie, type: dsTypeDe(v.categorie, v.lib, v.marque) });
    z.querySelectorAll('[data-vd]').forEach(b => b.onclick = () => vendu(vendus.find(x => x.i === +b.dataset.vd)));
    if ($('dsAq')) dsRapide(connus, vendus, connu, vendu, pose, rap);
    z.querySelectorAll('[data-t]').forEach(b => b.onclick = () => pose(Object.assign({}, a, { type: b.dataset.t, categorie: DS_CAT[b.dataset.t] || 'Autre' }))); return;
  }
  if (!a.marque) {
    const M = dsMarquesTri(a.type);
    cadre(chemin(dsTypeNom(a.type), 'Type') + (M.length ? titre('Marque') + puces(M.map(x => [x, x]), 'v') : '') + lib('dsAl', 'Autre marque'));
    $('dsAb').onclick = () => pose(Object.assign({}, a, { type: '', categorie: '' }));
    const prendre = v => pose(Object.assign({}, a, { marque: v }));
    z.querySelectorAll('[data-v]').forEach(b => b.onclick = () => prendre(b.dataset.v));
    $('dsAo').onclick = () => { const v = $('dsAl').value.trim(); if (v.length < 2) { $('dsAl').focus(); return; } prendre(dsMarqueConnue(v) || v); }; return;
  }
  if (!a.modele) {
    const l = dsModeles(a.marque, a.type);
    cadre(chemin((a.type ? dsTypeNom(a.type) + ' · ' : '') + a.marque, 'Marque') + (l.length ? titre('Modèle') + puces(l.map(x => [x, x]), 'm') : '') + lib('dsAl', 'Modèle lu sur l\'appareil'));
    $('dsAb').onclick = () => pose(Object.assign({}, a, { marque: '', n: '' }));
    z.querySelectorAll('[data-m]').forEach(b => b.onclick = () => pose(Object.assign({}, a, { modele: b.dataset.m, libre: false })));
    $('dsAo').onclick = () => { const v = $('dsAl').value.trim(); if (!v) { $('dsAl').focus(); return; } const k = dsModeles(a.marque, a.type).find(x => dsCol(x) === dsCol(v)); pose(Object.assign({}, a, { modele: k || v, libre: !k })); }; return;
  }
  cadre(chemin(a.marque + ' ' + a.modele, 'Modèle') + '' + (a.garantie ? '<div style="color:var(--ok);font-weight:700;font-size:14px;margin:6px 0">🛡 Sous garantie jusqu\'au ' + esc(a.garantie) + '</div>' : '') + (a.aConfirmer ? '<div style="color:#8A5A00;font-size:14px;margin:6px 0"><b>À confirmer :</b> numéro ' + esc(/^vu par/.test(a.aConfirmer) ? 'relevé par Mon Cabinet AD' : 'lu sur ' + (/^FA/.test(a.aConfirmer) ? 'la facture ' + a.aConfirmer : 'le ' + a.aConfirmer)) + '. Comparez-le avec l\'étiquette.</div>' : '') + '<label>N° de série : obligatoire (étiquette de l\'appareil)</label><input id="dsAs" value="' + esc(a.serie || '') + '" autocapitalize="characters" autocomplete="off" placeholder="SN, S/N, N° série…"><label>Salle ou repère (facultatif)</label><input id="dsAr" value="' + esc(a.salle || '') + '" placeholder="Ex. : salle 2"><button class="btn" id="dsAo" style="margin-top:10px;font-size:16px;padding:10px">Valider l\'appareil</button><button class="ret" id="dsAp" style="margin-top:8px;border-color:var(--navy);color:var(--navy)">📷 Plaque illisible ou absente : photo</button><input type="file" id="dsAf" accept="image/*" capture="environment" hidden>');
  const fin = (serie, photo) => { if (a.libre && a.type) dsRetenir(a.type, a.marque, a.modele); garder(Object.assign({}, a, { serie, aConfirmer: '', photo: photo || '', salle: $('dsAr').value.trim() })); };
  $('dsAb').onclick = () => pose(Object.assign({}, a, { modele: '', n: '' }));
  $('dsAp').onclick = () => $('dsAf').click();
  $('dsAf').onchange = async () => {
    const f = $('dsAf').files[0]; if (!f) return; $('err').textContent = '';
    try {
      const u = URL.createObjectURL(f), im = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = u; }), k = Math.min(1, 1400 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); fin('', c.toDataURL('image/jpeg', .75));
    } catch (e) { $('err').textContent = 'Photo illisible par le téléphone : reprenez-la.'; }
  };
  $('dsAo').onclick = () => { const v = $('dsAs').value.trim().toUpperCase(); if (!dsSerieOk(v)) { $('dsAs').focus(); $('err').textContent = 'Numéro de série obligatoire. Plaque illisible ? Prenez une photo.'; return; } fin(v); };
}
function dsVendusHtml(l, titre) {
  if (!DS.c) return ''; if (!DS.vendus) return '<div class="etat">Recherche du matériel déjà vendu à ce cabinet…</div>';
  const g = {}; l.forEach(v => (g[v.categorie] = g[v.categorie] || []).push(v)); const al = DS.vAlerte ? '<div class="dern" style="color:#8A5A00">' + esc(DS.vAlerte) + '</div>' : '';
  return al + (l.length ? titre('Vendu ou installé par nous : à confirmer sur place') + Object.keys(g).map((k, n) => '<details' + (n ? '' : ' open') + ' style="margin-bottom:6px"><summary style="padding:9px 4px;font-weight:700;color:var(--navy);cursor:pointer">' + esc(k) + ' (' + g[k].length + ')</summary>' + g[k].map(v =>
    '<button class="ret" data-vd="' + v.i + '" style="display:block;width:100%;text-align:left;margin-bottom:6px;border-color:var(--line);color:var(--text);font-weight:500"><b style="color:var(--navy)">' + esc((v.marque + ' ' + v.modele).trim()) + '</b><br><small>' + esc([v.salle, v.serie ? 'N° ' + v.serie : 'n° de série à relever', v.le ? 'le ' + v.le : '', v.source].filter(Boolean).join(' · ')) + (v.garantie ? ' · <b style="color:var(--ok)">🛡 garantie</b>' : '') + '</small></button>').join('') + '</details>').join('') : '');
}
const dsAppsEnvoi = photo => DS.apps.map(a => ({ n: a.n || '', marque: a.marque, modele: a.modele, serie: a.serie, photo: a.photo ? photo ? a.photo : '1' : '', salle: a.salle || '', categorie: a.categorie || '', installeLe: a.v == null ? '' : a.installeLe || '', facture: a.facture || '', type: a.type || '', libre: !!a.libre }));
const dsIdx = p => DS.apps.length === 1 ? 0 : DS.apps.findIndex(a => a.k === p.a);
// Pièces : liste des articles Extrabat gardée sur l'appareil (même base que la recherche SAV)
async function dsArticles() {
  if (dsArt) return;
  const bdd = await new Promise(res => { try { const q = indexedDB.open('agence_sav', 1); q.onupgradeneeded = () => { q.result.createObjectStore('p'); q.result.createObjectStore('f'); }; q.onsuccess = () => res(q.result); q.onerror = () => res(null); } catch (e) { res(null); } });
  const lire = () => bdd ? new Promise(res => { try { const r = bdd.transaction('p').objectStore('p').get('pieces'); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); } catch (e) { res(null); } }) : null;
  const ouvrir = async gz => { const j = await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).json(); dsArt = j.pieces.filter(x => x[4]).map(x => ({ id: x[4], ref: String(x[0] || ''), lib: x[1], ttc: Number(x[2]) || 0, h: ' ' + norm(x[0] + ' ' + x[1]) + ' ', r: norm(x[0]).replace(/ /g, '') })); if ($('dsQ') && $('dsQ').value) dsCherche(); };
  const e = await lire(); if (e) { try { await ouvrir(e.gz); } catch (x) {} }
  try {
    const v = await dsApi('sav_versions'); if (e && e.v === v.v.pieces && dsArt && dsArt.length) return;
    const p = await dsApi('sav_partie', { partie: 'pieces' }), gz = Uint8Array.from(atob(p.gz), c => c.charCodeAt(0)); await ouvrir(gz);
    if (bdd) try { bdd.transaction('p', 'readwrite').objectStore('p').put({ v: p.v, gz }, 'pieces'); } catch (x) {}
  } catch (x) { if (!dsArt && $('dsR')) { dsArt = null; $('dsR').innerHTML = '<div class="dern">Liste des pièces pas encore chargée (réseau). Une ligne libre reste possible.</div>'; } }
}
function dsTrouver(q) {
  const mots = norm(q).split(' ').filter(Boolean), r = norm(q).replace(/ /g, ''); if (!dsArt || r.length < 2) return [];
  return dsArt.map(a => ({ a, s: a.r && a.r === r ? 3 : a.r && r.length >= 3 && a.r.includes(r) ? 2 : mots.every(m => a.h.includes(' ' + m)) ? 1 : 0 })).filter(x => x.s).sort((x, y) => y.s - x.s || x.a.lib.length - y.a.lib.length).slice(0, DS_GRAND ? 40 : 12).map(x => x.a);
}
let dsL = [], dsN = 0;   // pièces trouvées, et celle montrée en grand sur ordinateur
function dsCherche() {
  const q = $('dsQ').value.trim(), z = $('dsR'); dsL = []; dsN = 0; if (q.length < 2) { z.innerHTML = ''; return; }
  const l = dsL = dsTrouver(q);
  const lignes = (dsArt ? '' : '<div class="etat">Chargement de la liste des pièces…</div>') + l.map(a => '<button class="ret" style="display:flex;gap:8px;width:100%;text-align:left;margin-bottom:6px;border-color:var(--line);color:var(--text);font-weight:500" data-a="' + a.id + '">' + dsPh(a.id, 56) + '<span style="flex:1;min-width:0;overflow-wrap:anywhere"><b style="color:var(--navy)">' + esc(a.lib) + '</b>' + (a.ref ? '<br><small>' + esc(a.ref) + '</small>' : '') + '</span><b style="white-space:nowrap">' + (a.ttc ? dsEur(a.ttc) : 'sans prix') + '</b></button>').join('') +
    '<button class="ret" id="dsLib" style="border-style:dashed;border-color:var(--navy);color:var(--navy)">+ Ligne libre « ' + esc(q) + ' »</button>';
  z.innerHTML = DS_GRAND && l.length ? '<div class="dspz"><div class="dspl">' + lignes + '</div><div id="dsGr"></div></div>' : lignes;
  dsPhotos(z); z.querySelectorAll('[data-a]').forEach((b, i) => { b.onclick = () => dsPrendre(l[i]); if (DS_GRAND) b.onmouseenter = () => dsMontrerPiece(i); });
  if (DS_GRAND && l.length) dsMontrerPiece(0);
  $('dsLib').onclick = () => { DS.pieces.push({ id: '', ref: '', lib: q, prix: 0, ttc: '', q: 1, a: DS.pa }); dsPieceFin(); };
}
function dsPrendre(a) { const d = DS.pieces.find(x => x.id === a.id && (DS.apps.length < 2 || x.a === DS.pa)); if (d) d.q++; else DS.pieces.push({ id: a.id, ref: a.ref, lib: a.lib, prix: a.ttc, ttc: '', q: 1, a: DS.pa }); dsPieceFin(); }
function dsPieceFin() { $('dsQ').value = ''; $('dsR').innerHTML = ''; dsL = []; dsChange(); dsPieces(); dsMaj(); if (DS_GRAND) $('dsQ').focus(); }
// Ordinateur : la pièce survolée (ou choisie avec les flèches) est montrée en grand à droite de la liste
function dsMontrerPiece(i, defiler) {
  const a = dsL[i], z = $('dsGr'); if (!a || !z) return; dsN = i;
  document.querySelectorAll('#dsR [data-a]').forEach((b, j) => { b.classList.toggle('vu', j === i); if (defiler && j === i) b.scrollIntoView({ block: 'nearest' }); });
  if (z.dataset.id === String(a.id)) return; z.dataset.id = a.id;
  z.innerHTML = '<div class="dsgi"></div><b style="color:var(--navy)">' + esc(a.lib) + '</b><div class="dern">' + esc(a.ref) + '</div><div style="font-size:17px;font-weight:700;margin:4px 0 8px">' + (a.ttc ? dsEur(a.ttc) + ' TTC' : 'Sans prix dans Extrabat') + '</div><button class="btn" id="dsPr">Ajouter la pièce (Entrée)</button>';
  $('dsPr').onclick = () => dsPrendre(a); z.firstChild.onclick = () => dsZoom(a, true); clearTimeout(dsMontrerPiece.t); dsMontrerPiece.t = setTimeout(() => dsImage(z.firstChild, a.id), 120);
}
// Photo en grand : Extrabat, sinon l'image du document, sinon la page où la référence exacte est encadrée. Dit quand il n'y en a pas.
function dsImage(el, id) {
  const im = new Image(), leg = t => { if (el.isConnected) el.insertAdjacentHTML('beforeend', '<div class="dern">' + t + '</div>'); }; el.innerHTML = '<div class="etat">Photo…</div>';
  const poser = t => { if (!el.isConnected) return; el.innerHTML = ''; el.appendChild(im); if (t) leg(t); };
  im.alt = 'Photo de la pièce'; im.onload = () => poser('');
  im.onerror = async () => { im.onerror = null; const x = await dsPhDoc(id, true).catch(() => ''); if (!x) { if (el.isConnected) el.innerHTML = '<div class="etat">Pas de photo pour cette pièce.<br>Vérifiez bien la référence.</div>'; return; } im.onload = () => poser(x.page ? 'Pas de photo de la pièce seule : page du document, référence encadrée en rouge.' : 'Image du document à cette référence.'); im.src = x.u; };
  im.src = SV_PHOTO + id + '.jpg';
}
function dsZoom(a, choisir) {
  const f = document.createElement('div'); f.id = 'dsZm'; f.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(10,20,40,.75);display:flex;align-items:center;justify-content:center;padding:14px';
  f.innerHTML = '<div role="dialog" aria-label="Photo de la pièce" style="background:#fff;border-radius:14px;padding:14px;width:min(720px,100%);max-height:94vh;overflow:auto;display:flex;flex-direction:column;gap:10px"><div class="dsgi g"></div><div><b style="color:var(--navy);font-size:17px">' + esc(a.lib) + '</b><div class="dern">' + esc(a.ref) + '</div></div>' + (choisir ? '<button class="btn oui">Choisir cette pièce' + (a.ttc ? ' · ' + dsEur(a.ttc) : '') + '</button>' : '') + '<button class="ret non" style="border-color:var(--line);color:var(--muted)">Fermer</button></div>';
  const echap = e => { if (e.key === 'Escape') { e.preventDefault(); fermer(); } }, fermer = () => { f.remove(); document.removeEventListener('keydown', echap, true); };
  document.addEventListener('keydown', echap, true); f.onclick = e => { if (e.target === f) fermer(); }; f.querySelector('.non').onclick = fermer; if (choisir) f.querySelector('.oui').onclick = () => { fermer(); dsPrendre(a); };
  document.body.appendChild(f); dsImage(f.querySelector('.dsgi'), a.id); f.querySelector('button').focus();
}
// Ordinateur : flèches et Entrée pour les pièces, Ctrl + Entrée pour voir le devis
function dsClavier() {
  $('dsQ').onkeydown = e => {
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && dsL.length) { e.preventDefault(); dsMontrerPiece(Math.max(0, Math.min(dsL.length - 1, dsN + (e.key === 'ArrowDown' ? 1 : -1))), true); }
    else if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); if (dsL[dsN]) dsPrendre(dsL[dsN]); }
    else if (e.key === 'Escape') { $('dsQ').value = ''; dsCherche(); }
  };
  $('dsZ').onkeydown = e => { if (e.key !== 'Enter') return; if (e.ctrlKey || e.metaKey) { e.preventDefault(); if ($('dsVoir') && !$('dsVoir').disabled) dsApercu(); } else if (e.target.matches('#dsAs,#dsAr,#dsAl')) { e.preventDefault(); $('dsAo').click(); } };
}
// Ordinateur : l'appareil se trouve en tapant, parmi ceux du cabinet puis tout le catalogue
function dsRapide(connus, vendus, connu, vendu, pose, rap) {
  const q = $('dsAq'), z = $('dsAqr'); let L = [];
  q.oninput = () => {
    const mots = norm(q.value.replace(/\+/g, ' plus ')).split(' ').filter(Boolean); if (norm(q.value).length < 2) { L = []; z.innerHTML = ''; return; }
    const ok = t => { const h = ' ' + norm(t.replace(/\+/g, ' plus ')) + ' '; return mots.every(m => h.includes(' ' + m) || m.length > 2 && h.replace(/ /g, '').includes(m)); }, M = dsCatalogue();
    L = connus.filter(x => ok(x.marque + ' ' + x.modele + ' ' + x.serie)).map(x => ({ t: x.marque + ' ' + x.modele, d: 'Ce cabinet · ' + (x.serie ? 'N° ' + x.serie : 'n° à relever'), f: () => connu(x) }))
      .concat(vendus.filter(x => ok(x.marque + ' ' + x.modele + ' ' + x.serie + ' ' + x.lib + ' ' + (x.salle || ''))).map(x => ({ t: x.marque + ' ' + x.modele + (x.salle ? ' · ' + x.salle : ''), d: (/^vu par/.test(x.source) ? 'Vu par Mon Cabinet AD · ' : 'Vendu à ce cabinet · ') + (x.serie ? 'N° ' + x.serie : 'n° à relever'), f: () => vendu(x) })))
      .concat(Object.keys(M).flatMap(k => Object.keys(M[k]).flatMap(t => M[k][t].filter(m => ok(k + ' ' + m)).map(m => ({ t: k + ' ' + m, d: dsTypeNom(t), l: m.length, f: () => pose({ type: t, categorie: DS_CAT[t] || 'Autre', marque: k, modele: m }) })))).sort((x, y) => x.l - y.l)).slice(0, 8);
    z.innerHTML = L.map((x, i) => '<button class="ret dsq' + (i ? '' : ' vu') + '" data-q="' + i + '"><b>' + esc(x.t.trim()) + '</b><small>' + esc(x.d) + '</small></button>').join('') || '<div class="dern">Rien à ce nom : choisissez le type ci-dessous.</div>';
    z.querySelectorAll('[data-q]').forEach(b => b.onclick = () => L[+b.dataset.q].f());
  };
  q.onkeydown = e => { if (e.key === 'Enter' && !e.ctrlKey && L[0]) { e.preventDefault(); L[0].f(); } };
  if (rap) { q.value = rap.v; if (rap.v) q.oninput(); if (rap.f) q.focus(); }
}
// Photo de la pièce : celle d'Extrabat, même ajoutée aujourd'hui, sinon l'image du document à la référence exacte, sinon « pas de photo ». Toucher la photo l'agrandit, sans choisir la pièce.
const dsPh = (id, t) => id ? '<span class="dsph" data-ph="' + esc(id) + '" style="flex:0 0 auto;width:' + t + 'px;height:' + t + 'px;display:none"></span>' : '';
let dsPhBase = null;
function dsPhotos(z) {
  z.querySelectorAll('[data-ph]').forEach(el => {
    const id = el.dataset.ph, im = new Image(); im.alt = 'Photo de la pièce'; im.style.cssText = 'width:100%;height:100%;object-fit:contain;border-radius:8px;border:1px solid var(--line);background:#fff';
    im.onload = () => { el.innerHTML = ''; el.appendChild(im); el.style.display = 'block'; }; im.onerror = async () => { im.onerror = null; const u = await dsPhDoc(id).catch(() => ''); if (!el.isConnected) return; if (u) im.src = u; else { el.innerHTML = '<span class="dern" style="font-size:11px;line-height:1.2;text-align:center">pas de photo</span>'; el.style.display = 'flex'; el.style.alignItems = el.style.justifyContent = 'center'; } };
    im.src = SV_PHOTO + id + '.jpg'; const b = el.closest('[data-a]'), a = b ? dsL.find(x => String(x.id) === id) : DS.pieces.find(x => String(x.id) === id) || (dsArt || []).find(x => String(x.id) === id);
    el.style.cursor = 'zoom-in'; el.title = 'Agrandir'; el.onclick = e => { e.stopPropagation(); if (a) dsZoom(a, !!b); };
  });
}
async function dsPhDoc(id, page) {
  if (!SV.photos) { dsPhBase = dsPhBase || svLire('p', 'photos').then(e => e ? svDegz(e.gz) : api('sav_partie', { partie: 'photos' }).then(x => { if (!x.ok) throw 0; const gz = svOctets(x.gz); svPoser('p', 'photos', { v: x.v, gz }); return svDegz(gz); })); try { SV.photos = SV.photos || await dsPhBase; } catch (e) { dsPhBase = null; return ''; } }
  const F = SV.photos, d = F && F.p[id]; if (!d || d[5] && !page) return ''; const k = 'ph|' + F.bins[d[2]] + '|' + d[3], rendre = async u => !page ? u : !d[5] ? { u } : { page: true, u: SV.img[k + '|' + d[5]] = SV.img[k + '|' + d[5]] || await svEncadrer(u, d[5]) }; if (SV.img[k]) return rendre(SV.img[k]);
  let u8 = await svLire('f', k); if (!u8) { const r = await api('sav_page', { bin: F.bins[d[2]], a: d[3], n: d[4] }); if (!r.ok) return ''; u8 = svOctets(r.b64); svPoser('f', k, u8); }
  return rendre(SV.img[k] = URL.createObjectURL(new Blob([u8], { type: 'image/webp' })));
}
// Remises en % ou en euros (Devis matériel et Devis SAV), réservées au gérant : le serveur les refuse aux autres
const remNombre = x => { const v = Number(String((x || {}).v || '').replace(/\s/g, '').replace(',', '.')); return v > 0 ? v : 0; }, cts = v => Math.round(v * 100) / 100;
const remChamp = (attr, lib, x, suite) => '<div class="pj-rem"><span>' + lib + '</span><input ' + attr + ' inputmode="decimal" placeholder="0" aria-label="' + lib + '" value="' + esc((x || {}).v || '') + '"><button data-t="%" class="' + ((x || {}).t !== '€' ? 'on' : '') + '">%</button><button data-t="€" class="' + ((x || {}).t === '€' ? 'on' : '') + '">€</button></div>' + suite;
const dsGerant = () => { try { return !DS.bon && !!D.voitTout; } catch (e) { return false; } };
const dsRemis = (t, x) => { const v = remNombre(x); return !v ? t : (x || {}).t !== '€' ? cts(t - Math.round(t * Math.min(v, 100)) / 100) : cts(t - Math.min(v, t)); };
const dsRemEnvoi = x => dsGerant() && remNombre(x) ? { v: remNombre(x), t: x.t || '%' } : null;
function dsRemBrancher(z, objet) {
  z.querySelectorAll('.pj-rem').forEach(b => { const i = b.querySelector('input'), o = objet(i), pose = t => { o.remise = { v: i.value, t }; dsChange(); dsMaj(); };
    i.oninput = () => pose((o.remise || {}).t || '%'); b.querySelectorAll('button').forEach(x => x.onclick = () => { b.querySelectorAll('button').forEach(y => y.classList.toggle('on', y === x)); pose(x.dataset.t); }); });
}
function dsPieces() {
  const plus = DS.apps.length > 1; if (DS.apps.length && !DS.apps.some(a => a.k === DS.pa)) DS.pa = DS.apps[DS.apps.length - 1].k;
  if (DS.apps.length === 1) DS.pieces.forEach(p => { p.a = DS.apps[0].k; });
  const choix = (sel, at) => '<div class="chips" style="margin-top:6px">' + DS.apps.map((a, j) => '<button data-' + at + '="' + j + '" class="' + (a.k === sel ? 'on' : '') + '">' + esc(dsNomApp(a)) + (DS.apps.some(b => b !== a && dsNomApp(b) === dsNomApp(a)) && a.serie ? ' <small>' + esc(a.serie) + '</small>' : '') + '</button>').join('') + '</div>';
  $('dsPa').innerHTML = plus ? '<div class="dern">La prochaine pièce est pour :</div>' + choix(DS.pa, 'pa') : ''; $('dsPa').querySelectorAll('[data-pa]').forEach(b => b.onclick = () => { DS.pa = DS.apps[+b.dataset.pa].k; dsSauver(); dsPieces(); });
  $('dsQ').placeholder = DS.pieces.length ? '➕ Ajouter une autre pièce' : '🔎 Référence ou nom de la pièce';
  $('dsP').innerHTML = DS.pieces.map((p, i) => '<div class="pj-salle" style="margin-bottom:8px"><div style="display:flex;gap:8px;flex-wrap:nowrap">' + dsPh(p.id, 72) + '<span style="flex:1;min-width:0"><b style="color:var(--navy)">' + esc(p.lib) + '</b>' + (p.ref ? '<br><small class="dern">' + esc(p.ref) + '</small>' : '') + '</span><button data-x="' + i + '" aria-label="Retirer" style="border:0;background:none;color:var(--ko);font-size:18px">✕</button></div>' +
    '<div class="pj-qte" style="margin-top:6px"><button data-m="' + i + '" aria-label="Moins">−</button><b>' + p.q + '</b><button data-p="' + i + '" aria-label="Plus">+</button>' + (p.prix ? '<b style="margin-left:auto;color:var(--text)">' + dsEur(p.prix * p.q) + '</b>' : '<input data-t="' + i + '" inputmode="decimal" placeholder="Prix TTC à l\'unité" value="' + esc(p.ttc) + '" style="margin-left:auto;width:170px">') + '</div>' + (dsGerant() ? remChamp('data-remp="' + i + '"', 'Remise', p.remise, '<div class="pj-remr" data-remt="' + i + '"></div>') : '') + (plus ? '<div data-i="' + i + '"><div class="dern" style="margin-top:8px' + (dsIdx(p) < 0 ? ';color:var(--ko)' : '') + '">' + (dsIdx(p) < 0 ? 'Pour quel appareil ?' : 'Pour :') + '</div>' + choix(p.a, 'ap') + '</div>' : '') + (DS.bon ? bsSerie(p, i) : '') + '</div>').join('');
  if (DS.bon) { bsAucune(); bsSeries(); }
  dsRemBrancher($('dsP'), i => DS.pieces[+i.dataset.remp]);
  dsPhotos($('dsP')); const maj = f => e => { f(e); dsChange(); dsPieces(); dsMaj(); };
  $('dsP').querySelectorAll('[data-ap]').forEach(b => b.onclick = maj(() => { DS.pieces[+b.closest('[data-i]').dataset.i].a = DS.apps[+b.dataset.ap].k; }));
  $('dsP').querySelectorAll('[data-x]').forEach(b => b.onclick = maj(() => DS.pieces.splice(+b.dataset.x, 1)));
  $('dsP').querySelectorAll('[data-m]').forEach(b => b.onclick = maj(() => { const p = DS.pieces[+b.dataset.m]; p.q = Math.max(1, p.q - 1); }));
  $('dsP').querySelectorAll('[data-p]').forEach(b => b.onclick = maj(() => { const p = DS.pieces[+b.dataset.p]; p.q = Math.min(99, p.q + 1); }));
  $('dsP').querySelectorAll('[data-t]').forEach(b => b.oninput = () => { DS.pieces[+b.dataset.t].ttc = b.value; dsChange(); dsMaj(); });
}
function dsMaj() {
  const c = DS.c, zs = c && c.zones || [], z = zs.find(x => x.code === DS.zone), off = DS.vip && c && c.vip;
  $('dsH').textContent = String(DS.heures).replace('.', ',') + ' h'; $('dsHx').textContent = c ? (off ? 'OFFERT' : dsEur(DS.heures * 2 * c.mo) + ' TTC') : '';
  $('dsZo').innerHTML = zs.length ? zs.map(x => '<button data-z="' + esc(x.code) + '" class="' + (x.code === DS.zone ? 'on' : '') + '">' + esc(DS_ZN[x.code] || x.code) + ' · ' + dsEur(x.ttc) + '</button>').join('') + '<button data-z="" class="' + (DS.zone ? '' : 'on') + '">Aucun</button>' : '<span class="dern">Choisissez d\'abord le cabinet.</span>';
  $('dsKm').textContent = !c || !c.lie ? '' : c.km != null ? 'Cabinet à ' + c.km + ' km de l\'agence par la route : ' + (DS_ZN[c.zone] || c.zone) + (DS.zone !== c.zone ? ' (vous avez choisi autre chose)' : '') : 'Distance non calculée (adresse absente d\'Extrabat) : choisissez la zone.';
  const ger = dsGerant(), net = p => { const b = cts((p.prix || dsPrix(p.ttc)) * p.q); return ger ? dsRemis(b, p.remise) : b; };
  $('dsP').querySelectorAll('[data-remt]').forEach(x => { const p = DS.pieces[+x.dataset.remt]; x.innerHTML = p && remNombre(p.remise) ? '<s>' + dsEur(cts((p.prix || dsPrix(p.ttc)) * p.q)) + '</s> <b>' + dsEur(net(p)) + ' TTC</b>' : ''; });
  if ($('dsRem') && $('dsRem').hidden === ger) { $('dsRem').hidden = !ger; if (ger) { $('dsRem').innerHTML = '<div class="sec">Remise en fin de devis</div>' + remChamp('id="dsRemv"', 'Remise', DS.remise, ''); dsRemBrancher($('dsRem'), () => DS); } }
  const t0 = DS.pieces.reduce((s, p) => s + net(p), 0) + (off || !c ? 0 : DS.heures * 2 * c.mo + (z ? z.ttc : 0));
  const t = ger ? dsRemis(t0, DS.remise) : t0;
  $('dsT').innerHTML = (t < t0 ? '<small>Avant remise : ' + dsEur(t0) + '</small><br>' : '') + 'Total estimé <b>' + dsEur(t) + ' TTC</b>';
}
const dsDonnees = () => ({ cabId: DS.cabId, description: DS.desc.trim(), appareils: dsAppsEnvoi(), heures: DS.heures, zone: DS.zone, vip: !!(DS.vip && DS.c && DS.c.vip), pieces: DS.pieces.map(p => ({ app: dsIdx(p), id: p.id, lib: p.lib, q: p.q, ttc: p.prix ? '' : p.ttc, remise: dsRemEnvoi(p.remise) })), remise: dsRemEnvoi(DS.remise) });
async function dsApercu() {
  const b = $('dsVoir'); $('err').textContent = ''; $('ok').innerHTML = '';
  if (!DS.c || !DS.c.lie) { dsErreur({ metier: true, message: DS.cabId ? 'Reliez d\'abord le cabinet à sa fiche Extrabat.' : 'Choisissez le cabinet.' }); return; }
  if (!DS.apps.length || DS.ed && (DS.ed.type || DS.ed.marque)) { dsErreur({ metier: true, message: DS.apps.length ? 'Un appareil est en cours de saisie : validez-le ou annulez-le.' : 'Appareil : choisissez le type, la marque, le modèle et entrez le numéro de série.' }); return; }
  const seule = DS.pieces.find(p => dsIdx(p) < 0); if (seule) { dsErreur({ metier: true, message: 'Indiquez pour quel appareil est la pièce « ' + seule.lib + ' ».' }); return; }
  b.disabled = true; b.textContent = 'Lecture des prix dans Extrabat…'; const avant = JSON.stringify(dsDonnees());
  try { const r = await dsApi('tdv_apercu', dsDonnees()); if (JSON.stringify(dsDonnees()) === avant && $('dsVu')) { dsVu = r; dsMontrer(); } } catch (e) { dsErreur(e); }
  if ($('dsVoir')) { b.disabled = false; b.textContent = 'Voir le devis'; }
}
function dsMontrer() {
  const r = dsVu;
  $('dsVu').innerHTML = '<div class="pj-salle"><h3>' + esc(r.cabinet) + '</h3>' + r.lignes.map(l => '<div class="pj-eq" style="display:flex;gap:8px;font-size:14.5px"><span style="flex:1">' + (l.q > 1 ? l.q + ' × ' : '') + esc(l.lib) + (l.note ? ' · ' + esc(l.note) : '') + '</span><b style="white-space:nowrap' + (l.offert || l.ttc < 0 ? ';color:var(--ok)' : '') + '">' + (l.offert ? 'OFFERT' : dsEur(l.ttc)) + '</b></div>').join('') +
    '<div class="cf-tot" style="margin-top:8px"><small>HT ' + dsEur(r.ht) + ' · TVA ' + dsEur(r.tva) + '</small><br><b style="font-size:19px">' + dsEur(r.ttc) + ' TTC</b></div><button class="ret" id="dsPdf" style="margin-top:8px;border-color:var(--navy);color:var(--navy)">📄 Ouvrir le PDF</button></div>' +
    '<label>E-mail du praticien</label><input id="dsMail" type="email" inputmode="email" autocapitalize="none" value="' + esc(DS.email) + '" placeholder="E-mail absent d\'Extrabat : demandez-le">' +
    '<div class="dern" style="margin:8px 0">Le praticien valide le devis depuis l\'e-mail.' + (DS.pieces.length ? ' Bruno reçoit alors la tâche de commander ' + (DS.pieces.length > 1 ? 'les pièces' : 'la pièce') + ', pas avant.' : '') + '</div>' +
    '<button class="btn" id="dsGo">Créer le devis et l\'envoyer</button><button class="ret" id="dsSans" style="align-self:center;border-color:var(--navy);color:var(--navy)">Créer dans Extrabat sans envoyer</button>';
  $('dsPdf').onclick = () => { const u = URL.createObjectURL(new Blob([Uint8Array.from(atob(r.pdf), c => c.charCodeAt(0))], { type: 'application/pdf' })), a = document.createElement('a'); a.href = u; a.target = '_blank'; a.download = 'Aperçu devis.pdf'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
  if (DS.c.essai) { DS.email = $('dsMail').value = DS.c.essai; $('dsMail').readOnly = true; $('dsMail').insertAdjacentHTML('afterend', '<div class="dern" style="color:#8A5A00;margin-top:6px"><b>Essai :</b> l\'e-mail part seulement chez toi, jamais chez le praticien. Le devis, lui, est bien créé sur la fiche Extrabat de ce cabinet.</div>'); }
  $('dsMail').oninput = () => { DS.email = $('dsMail').value.trim(); dsSauver(); };
  $('dsGo').onclick = () => dsCreer(true); $('dsSans').onclick = () => dsCreer(false);
  $('dsVu').scrollIntoView({ behavior: 'smooth' });
}
async function dsCreer(envoyer) {
  if (!dsVu) return; $('err').textContent = '';
  if (envoyer && !/^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$/.test(DS.email)) { dsErreur({ metier: true, message: 'Indiquez l\'e-mail du praticien.' }); return; }
  const bs = [$('dsGo'), $('dsSans')]; bs.forEach(b => b.disabled = true); $(envoyer ? 'dsGo' : 'dsSans').textContent = 'Création dans Extrabat…';
  try {
    const r = await dsApi('tdv_creer', Object.assign(dsDonnees(), { appareils: dsAppsEnvoi(true), demande: DS.demande, email: DS.email, envoyer, totalVu: dsVu.ttc }));
    DS = dsNouveau(); dsVu = null; dsSauver(); dsForm(); if (navigator.vibrate) navigator.vibrate(60);
    $('ok').innerHTML = '<div class="ok">✓ Devis ' + esc(r.n) + ' de ' + esc(r.cabinet) + ' (' + dsEur(r.ttc) + ' TTC) créé dans Extrabat' + (r.envoye ? ' et envoyé à ' + esc(r.email) : '') + '</div>' + (r.alerte ? '<p class="err">' + esc(r.alerte) + ' Renvoyez-le depuis « Mes devis ».</p>' : '');
    $('ok').scrollIntoView({ block: 'center' });
  } catch (e) { dsErreur(e); if (e.r && e.r.prixChange) { dsVu = null; $('dsVu').innerHTML = ''; } else if ($('dsGo')) dsMontrer(); }
}
async function dsListe() {
  $('dsZ').innerHTML = '<div class="etat">Chargement…</div>';
  let r; try { r = await dsApi('tdv_liste'); } catch (e) { $('dsZ').innerHTML = ''; dsErreur(e); return; }
  if (!document.querySelector('#dsOng [data-v="l"].on')) return;
  $('dsZ').innerHTML = r.devis.length ? r.devis.map(d => '<div class="pj-salle"><div style="display:flex;gap:8px"><b style="flex:1;color:var(--navy)">' + esc(d.cabinet) + '</b><b style="white-space:nowrap">' + dsEur(d.ttc) + '</b></div><div class="dern">' + esc(d.n + ' · ' + d.le + ' · ' + d.par) + '<br>' + (d.appareil ? esc(d.appareil) + '<br>' : '') + esc(d.description) + '</div>' +
    (d.cree ? '<div style="font-size:14px;margin-top:4px;color:' + (d.envoye ? 'var(--ok)' : '#8A5A00') + '">' + (d.envoye ? '✓ Envoyé le ' + esc(d.envoye) + ' à ' + esc(d.email) : 'Pas encore envoyé') + '</div><button class="ret" data-env="' + esc(d.n) + '" data-mail="' + esc(d.email) + '" style="margin-top:6px;border-color:var(--navy);color:var(--navy)">✉ ' + (d.envoye ? 'Renvoyer' : 'Envoyer') + '</button>' + (d.valide ? '<div style="font-size:14px;margin-top:6px;color:var(--ok)"><b>✓ Validé le ' + esc(d.valide) + '</b> · ' + esc(d.validePar) + '</div>' : ' <button class="ret" data-val="' + esc(d.n) + '" style="margin-top:6px;border-color:var(--ok);color:var(--ok)">✅ Le client a validé</button>') + (d.valide ? d.pieces.map(p => '<div style="font-size:14px;margin-top:4px">📦 ' + (p.q > 1 ? p.q + ' × ' : '') + esc(p.lib) + ' : <b>' + esc(p.etat || 'suivi à créer') + '</b></div>').join('') : '') + (d.relancer ? '<button class="ret" data-val="' + esc(d.n) + '" data-re="1" style="margin-top:6px;border-color:var(--ko);color:var(--ko)">Relancer le suivi</button>' : '') : '<div style="font-size:14px;color:var(--ko)">⚠ ' + esc(d.etat) + '</div>') + '</div>').join('') : '<div class="etat">Aucun devis pour l\'instant.</div>';
  $('dsZ').querySelectorAll('[data-val]').forEach(b => b.onclick = async () => {
    const n = b.dataset.val; if (!b.dataset.re && !confirm('Le client a donné son accord pour le devis ' + n + ' ?')) return; b.disabled = true; $('err').textContent = '';
    try { const r = await dsApi('tdv_valider', { n }); $('ok').innerHTML = '<div class="ok">✓ Devis ' + esc(n) + ' validé' + (r.pieces ? ', tâche de commande créée' : '') + '</div>'; dsListe(); } catch (e) { b.disabled = false; dsErreur(e); dsListe(); }
  });
  $('dsZ').querySelectorAll('[data-env]').forEach(b => b.onclick = async () => {
    const m = prompt('Envoyer le devis ' + b.dataset.env + ' à :', b.dataset.mail); if (!m || !m.trim()) return; b.disabled = true; $('err').textContent = '';
    try { await dsApi('tdv_envoyer', { n: b.dataset.env, email: m.trim() }); $('ok').innerHTML = '<div class="ok">✓ Devis ' + esc(b.dataset.env) + ' envoyé à ' + esc(m.trim()) + '</div>'; dsListe(); } catch (e) { b.disabled = false; dsErreur(e); }
  });
}
