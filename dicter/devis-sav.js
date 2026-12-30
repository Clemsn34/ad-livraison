// ----- Devis d'intervention fait chez le client : cabinet, description, pièces, main-d'œuvre, déplacement -----
// Les prix affichés servent de repère ; ceux du devis sont relus dans Extrabat par le serveur (DevisTech.gs).
// Utilise les fonctions de index.html : $, esc, ls, api, norm, eur, trouverCab, ecranCode, CABS.
const DS_ZN = { FM1: 'Zone 1', 'Forfait-Z2': 'Zone 2', 'Forfait-Z3': 'Zone 3', 'Forfait-HZ': 'Hors zone' };
const dsEur = v => (Math.round((Number(v) || 0) * 100) / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const dsPrix = v => Number(String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.')) || 0;
const dsCmdVide = () => ({ on: false, panne: '', urgent: false, accord: false });
const dsNouveau = () => ({ cab: '', cabId: '', c: null, desc: '', pieces: [], heures: 1, zone: '', vip: false, email: '', demande: dsId(), cmd: dsCmdVide(), app: null });
const dsId = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 14));
// Appareil : marque, puis modèle rangé par type (catégories de « Parc installé »). Modèles tirés du catalogue Extrabat MATÉRIEL.
const DS_CAT = { F: 'Fauteuil / unit', E: 'Éclairage / scialytique', R: 'Radio intra-orale / capteur', P: 'Panoramique / cône beam', C: 'Scanner intra-oral / CFAO', S: 'Stérilisation (autoclave, thermodésinfecteur)', A: 'Compresseur / aspiration', I: 'Instruments rotatifs (turbine, contre-angle, moteur)', O: 'Autre' };
const DS_MOD = {
  'Airel Quetin': { F: 'K2|K2 ONE|K2 EVO|K2 EVO.2|K2 NEO|K2 NEO.2|PE9|PE9 ONE|PE9 EVO.2|PE9 NEO.2|PE9 ORTHO|PE8|PE8+|PE8 ONE|PE8 TWIN|PE7|PE5|Pacific|Pacific 3 NEO|Cart DRIVE|Cart EVO|Cart NEO 2' },
  'Belmont': { F: 'Clesta II|Clesta Eurus|Eurus S1|Eurus S4|Eurus S6|Eurus S8|S8 Swing|Cleo 2|Clair|Progres|Contour|Cart Eurus', E: 'Scialytique Eurus|AL902|AL920|ALD212W' },
  'Carestream': { P: 'CS 8100|CS 8100SC|CS 8100 3D|CS 8100SC 3D|CS 8200 3D|CS 8200 3D Access|CS 8200 3D Neo|CS 8200SC 3D|CS 9000 3D|K8000', R: 'CS 2100|CS 2200|CS 2200 Irix|RVG 5200|RVG 6200|CS 7200|CS 7600|CS 1200|CS 1300|CS 1500' },
  'Cattani': { A: 'AC100|AC200|AC200Q|AC310|Turbo Smart Cube|Turbo Smart 2 postes|Micro Smart Cube|Turbo Jet 1|Turbo Jet 2|Tecno Jet|Uni Jet 75|Aspi Jet 6|Aspi Jet 7|Aspi Jet 8|Aspi Jet 9' },
  'Dürr Dental': { A: 'Tornado T1|Compresseur T2|Compresseur Duo|Compresseur Duo Tandem|Compresseur Trio|Compresseur Quattro Tandem|Tyscor VS 2|VS 300 S|VS 600|VS 900 S|VS 1200 S|VSA 300 S|VSA 600 S|VSA 900 S|VSA 1200 S|V 300 S|V 600|V 900 S|V 1200 S|VC 65|Power Tower|Récupérateur CA 1|Récupérateur CA 2|Récupérateur CA 4|CAS 1', R: 'VistaIntra|VistaScan Mini Easy|VistaScan Mini Plus|VistaScan Mini View' },
  'Melag': { S: 'Vacuclave 118|Vacuclave 123|Vacuclave 323|Vacuklav 23 B+|Vacuklav 24 B+|Vacuklav 30 B+|Vacuklav 31 B+|Vacuklav 40 B+|Vacuklav 41 B+|Vacuklav 44 B+|Cliniclave 45|MELAtherm 10|MELAseal 100+|MELAseal 200|MELAseal 300|MELAseal Pro|MELAdem 40|MELAdem 47' },
  'NSK': { S: 'iClave 18|iClave 24|iClave+ 18|iClave+ 24|iCare|iCare+|Seal|Demin30', I: 'Surgic Pro|Surgic Pro 2|VarioSurg|Varios 170|Varios 970|Varios Combi Pro|Endo-Mate TC2|NLX Nano' },
  'Acteon': { P: 'X-Mind Prime 3D|X-Mind Trium|X-Mind Optima 3D', R: 'X-Mind Unity|X-Mind DC|Sopix 1|Sopix 2|PSPIX 2|C20', I: 'Newtron P5|Newtron Booster|Suprasson P5|Piezotome|Servotome|Mini LED' },
  'Faro': { S: 'Nisea 18|Nisea 23', E: 'Alya|Alya Plus|Maia|Eva|Siderea|Poly' },
  'Miglionico': { F: 'Nice One|Nice Glass|NG|NG Flex|NT|NT Flex|N1L|G60|P19T' },
  'XO Care': { F: 'XO Flex|XO Flow' },
  'Owandy': { P: 'I-Max|I-Max 3D', R: 'Kristal-X|Capteur Visteo|Capteur One|Capteur Opteo|RX Portable' },
  'Vatech': { P: 'PaX-i Plus|PaX-i SC|PaX-i3D Smart|PaX-i3D Smart 2|PaX-i3D Green 2|PaX-i3D Green X', R: 'EzRay Air W|EzRay Air P|EzRay Premium|EzSensor Classic|EzSensor HD|EzSensor Wave|VSP', C: 'EzScan' },
  'Dexis': { C: 'CS 3800|CS 3800W|Imprevo' },
  'Gamasonic': { S: 'Sonomatic SNC17E|Sonomatic SNC17ED|SNC17 Slide|Sonocleaner|Cyclonic 13 L|Cyclonic 17 L' },
  'Euronda': { S: 'E9|E10|Euroseal|Euroseal Infinity|Aquafilter' },
  'Meunier Carus': { F: 'Paso|Bali|Ibiza|DSA 2000L|DSA 2500|Table ergologique', E: 'Elio SC' },
  'EMS': { I: 'Airflow Prophylaxis Master|Airflow Handy|Piezon Master 700' },
  'Bien-Air': { I: 'MX2|MCX' },
  'Degré K': { E: 'LOLé 2|Albédo N8|Candela' }, 'Oudin': { E: "R'Media|R'Libre|Risorius|Olism|O'méDia" }, 'Zenium': { E: 'Chrom-NT|Prism|Ora' },
  'MGF': { A: 'Prime 1|Prime 2|Prime 3|Prime M 24/7|Prime S|Tandem Prime 100/30|Tandem Prime 100/50|CS 50/15|Sky 50/15|Genesi' },
  'Tecnodent': { F: 'Sting|Sting 115|Linda|Linda II|Linda 3|Linda Evo|Linda Next|ECO 19|T1000|Pluto|Venus' },
  'Intercontidental': { O: 'Meuble de cabinet|Meuble de stérilisation' }, 'Dental Art': { O: 'Meuble de cabinet|Meuble de stérilisation' }, 'Support Design': { O: '' },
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
  'Ekom': { A: 'DK50 Plus|DK50 2V' }, 'Enerfluid': { A: 'Pompe à vide' },
  'Eurodent': { F: 'Isoplus' },
  'Fedesa': { F: 'Coral|Coral Lux|Midway|Midway Lux|Astral|Marbella|Carisma|Ronda|S-Line' },
  'Forest': { F: '' }, 'Gamain': { E: '2165 HF|2865 HF|3965|6065' },
  'G.Comm': { E: 'Iris|Iris View|Polaris' }, 'Gendex': { P: 'Orthoralix 9200' }, 'Getinge': { S: 'HS 11|HS 22' },
  'Heka Dental': { F: 'UnicLine|UnicLine S|Heka G+|Heka S+' },
  'HMCE': { S: 'Alphaklave 23|Alphaklave Classic 2|Alphaklave Néo 2|Clean One' },
  'Isolite': { A: 'Isolite' }, 'Jun-Air': { A: 'Model 3|Model 6|Model 12' }, 'Kaelux': { O: 'Laser Wiser Icone 2|Laser Wiser Icone 3' },
  'KaVo': { F: 'Estetica E50|Estetica E70|Estetica E80|Estetica 1058|Estetica 1065|Estetica 1066', S: 'STERIclave B 2200', I: 'SONICflex|KEY Laser 3+' },
  'Kodak / Trophy': { P: 'K8000|K9000|K9500', R: 'K2100|K2200|Irix 70|Novelix|RVG 5000|RVG 5100|RVG 6000|RVG 6100|RVG 6500|RVG Ultimate' },
  'Loran': { O: 'Meuble de cabinet|Meuble de stérilisation' }, 'Luzzani': { I: 'Minilight|Minimate' },
  'Mectron': { I: 'Piezosurgery Touch|Piezosurgery White|Piezosurgery 3|Multipiezo|Micropiezo S|Combi Touch|Combi S|Starjet|Turbodent|Starlight' },
  'Medit': { C: 'i500|i700|i700W|i900' },
  'Metasys': { A: 'Excom Hybrid 2|MST 1|Compact Dynamic|Compact Eco Dynamic|Green & Clean M2' }, 'MHC': { F: 'Cart mobile', E: 'Éclairage de chirurgie' },
  'Micro-Mega': { I: '' }, 'Miele': { S: 'G 7735|G 7736|G 7830|G 7831|G 7835|G 7836|G 7881|G 7882|PG 8581|PG 8591' },
  'Mocom': { S: 'Millennium|Mille B+|Millseal Evo|Extrema|Proxima|Prima|Futura|Supreme' },
  'Morita': { I: 'Dentaport ZX|Root ZX|Root ZX Mini|Tri Auto ZX|Tri Auto Mini', P: 'Veraviewepocs' },
  'Neos': { I: 'Micromoteur Premium' }, 'Newstar': { S: '' }, 'OMS': { F: 'Duke|Universal|Virtuosus' },
  "Oxy'Pharm": { S: 'Nocospray 2|Alpha Clean 18|Alpha Clean 27' }, 'Pelton & Crane': { F: 'Spirit 1500|Spirit 1800|Spirit 3000', E: 'Helios|LF II|LF III' },
  'Planmeca': { F: 'Compact i|Compact i5|Compact i Touch|Compact S|Sovereign|Sovereign Classic', P: 'ProMax|ProMax 3D|ProOne', R: 'ProX|Intra|ProSensor', C: 'PlanScan|Emerald' },
  'Renfert': { O: 'Dustex|Silent Compact|Basic Eco' }, 'Reverberi': { S: 'Pratika|Pratika Eco|Pratika B Eco|Matika|Full Clave' }, 'Ritter': { F: '' },
  'Saratoga': { O: 'Smily|Smily Plus' }, 'Schick': { I: 'C1|C2|C3|Qube' }, 'SciCan': { S: 'Statim 2000|Statim 5000|Hydrim C51wd|Hydrim M2|Statmatic|Bravo' },
  'Sirona / Dentsply': { F: 'C2+|C3+|C4+|C5+|C6+|C8+|M1|M1+|Sinius|Teneo|Intego', P: 'XG 3D|XG 5|Galileos|Orthophos Plus|Orthophos SL|Orthophos 5', R: 'Heliodent DS|Heliodent Vario|Heliodent Plus|Xios', S: 'DAC Universal|DAC Professional', C: 'Cerec 2|Cerec 3|Cerec AC|Omnicam|Primescan|MC XL' },
  'Steelco': { S: 'DS 50|DS 50 DRS|DS 50 DRSD' }, 'Stern Weber': { F: 'S190|S200|S220 TR|S280 TRC|S300|S320 TR|S380 TRC|300 P' },
  'Tecno-Gaz': { S: 'Onyx B|Europa B|Hygene A5|Pura Plus', A: 'Kyri DSS', F: 'Kyri Evo' }, 'Ugin': { A: 'Pompe à vide', O: 'Four' },
  'Ushio': { O: 'TheraBeam SuperOsseo' }, 'Velopex': { I: 'Aquacare simple|Aquacare Twin' }, 'Visiodent': { R: 'RSV5' }, 'Vita': { O: 'Vacumat|Smart Fire' },
  'W&H': { S: 'Lisa|Lina|Assistina|Assistina Twin|Seal|Seal²', I: 'Implantmed|Piezomed|Proxeo' }, 'Zeiss': { O: 'Microscope' }, 'Zilfor': { F: 'Cart|Ortho Cart|Amico Box' },
};
const DS_AUTRES = Object.keys(DS_MOD).indexOf('3Shape');   // avant : marques distribuées, après : autres, par ordre alphabétique
// Un vrai numéro : au moins 3 caractères, un chiffre, pas une suite du même signe
const dsSerieOk = v => { const x = String(v || '').replace(/[^a-z0-9]/gi, ''); return x.length >= 3 && /\d/.test(x) && !/^(.)\1+$/.test(x); };
const dsModeles = mq => { const o = DS_MOD[Object.keys(DS_MOD).find(k => norm(k) === norm(mq))] || {}, l = []; Object.keys(o).forEach(k => o[k].split('|').filter(Boolean).forEach(x => l.push([k, x]))); return l; };
let DS = null, dsArt = null, dsVu = null;
try { DS = JSON.parse(ls.get('dict_ds') || 'null'); } catch (e) {}
if (!DS || !DS.demande) DS = dsNouveau();
if (!DS.cmd) DS.cmd = dsCmdVide();
if (DS.app === undefined || DS.app && DS.app.fini && !dsSerieOk(DS.app.serie) && !DS.app.photo) DS.app = null;
const dsSauver = () => ls.set('dict_ds', JSON.stringify(DS));
// Toute modification annule l'aperçu : on n'envoie que ce qui a été vu
const dsChange = () => { dsVu = null; const z = $('dsVu'); if (z) z.innerHTML = ''; dsSauver(); };

function zoneDevisSav() {
  return '<div class="chips" id="dsOng"><button data-v="n" class="on">+ Nouveau devis</button><button data-v="l">📋 Mes devis</button></div><p class="err" id="err"></p><div id="ok"></div><div id="dsZ" style="display:flex;flex-direction:column;gap:12px"></div>' +
    '<datalist id="cabs">' + CABS.slice(0, 4000).map(c => '<option value="' + esc(c) + '">').join('') + '</datalist>';
}
function initDevisSav() {
  $('dsOng').onclick = e => { const b = e.target.closest('button'); if (!b) return; document.querySelectorAll('#dsOng button').forEach(x => x.classList.toggle('on', x === b)); $('err').textContent = ''; $('ok').innerHTML = ''; b.dataset.v === 'l' ? dsListe() : dsForm(); };
  dsForm(); dsArticles();
}
function dsErreur(e) { if (e && e.message === 'code') { ecranCode('Session expirée : entrez à nouveau votre code.'); return; } if ($('err')) { $('err').textContent = e && e.metier ? e.message : 'Pas de réseau : le devis reste enregistré sur le téléphone, réessayez.'; $('err').scrollIntoView({ block: 'center' }); } }
async function dsApi(op, d) { const r = await api(op, d); if (!r.ok) { const e = new Error(r.message || 'Erreur'); e.metier = true; e.r = r; throw e; } return r; }

function dsForm() {
  $('dsZ').innerHTML =
    '<label>1. Cabinet</label><input id="dsCab" list="cabs" value="' + esc(DS.cab) + '" placeholder="Tapez le nom : Dr Marty…" autocomplete="off"><div id="dsCli"></div>' +
    '<label>2. Appareil concerné</label><div id="dsApp"></div>' +
    '<label>3. Intervention (dictez avec le micro)</label><textarea id="dsDesc" placeholder="Ex. : remplacement de l\'électrovanne d\'eau du fauteuil salle 2">' + esc(DS.desc) + '</textarea>' +
    '<label>4. Pièces (une ou plusieurs)</label><div id="dsP"></div><input id="dsQ" autocomplete="off"><div id="dsR"></div>' +
    '<label>5. Main-d\'œuvre</label><div class="pj-qte" style="font-size:16px"><button id="dsHm" aria-label="Moins">−</button><b id="dsH" style="min-width:64px;text-align:center;color:var(--navy)"></b><button id="dsHp" aria-label="Plus">+</button><span id="dsHx"></span></div>' +
    '<label>6. Déplacement</label><div class="chips" id="dsZo"></div><div class="dern" id="dsKm"></div>' +
    '<div class="cf-tot" id="dsT"></div>' +
    '<button class="btn" id="dsVoir">Voir le devis</button><div id="dsVu" style="display:flex;flex-direction:column;gap:12px"></div><button class="ret" id="dsRaz" style="align-self:center;border-color:var(--line);color:var(--muted)">Effacer et recommencer</button>';
  $('dsCab').onchange = () => dsChoisir($('dsCab').value);
  $('dsDesc').oninput = () => { DS.desc = $('dsDesc').value; dsChange(); };
  $('dsQ').oninput = dsCherche;
  $('dsHm').onclick = () => { DS.heures = Math.max(0, DS.heures - .5); dsChange(); dsMaj(); };
  $('dsHp').onclick = () => { DS.heures = Math.min(40, DS.heures + .5); dsChange(); dsMaj(); };
  $('dsZo').onclick = e => { const b = e.target.closest('button'); if (!b) return; DS.zone = b.dataset.z; dsChange(); dsMaj(); };
  $('dsVoir').onclick = dsApercu;
  $('dsRaz').onclick = () => { if (confirm('Effacer ce devis ?')) { DS = dsNouveau(); dsChange(); dsForm(); } };
  dsClient(); dsAppareil(); dsPieces(); dsMaj();
  if (DS.cabId && !DS.c) dsCharger();
}
// Cabinet : retrouvé par son nom, puis fiche Extrabat, e-mail et zone
function dsChoisir(txt, id) {
  $('err').textContent = ''; const t = id ? { id, nom: txt } : trouverCab(txt);
  DS.c = null; DS.zone = ''; DS.vip = false; DS.email = ''; DS.cabId = ''; DS.cab = String(txt).trim(); if (DS.app && DS.app.n) DS.app = null; dsChange(); dsAppareil();
  if (t && t.choix) { $('dsCli').innerHTML = '<div class="chips">' + t.choix.map(x => '<button data-id="' + esc(x.id) + '" data-n="' + esc(x.nom) + '">' + esc(x.nom) + '</button>').join('') + '</div>'; $('dsCli').querySelectorAll('button').forEach(b => b.onclick = () => dsChoisir(b.dataset.n, b.dataset.id)); return; }
  if (!t || !t.id) { $('dsCli').innerHTML = txt ? '<p class="err">Cabinet inconnu : créez-le d\'abord dans l\'Agence, onglet Clients.</p>' : ''; dsMaj(); return; }
  DS.cabId = t.id; DS.cab = t.nom; $('dsCab').value = t.nom; dsSauver(); dsCharger();
}
async function dsCharger() {
  const id = DS.cabId; $('dsCli').innerHTML = '<div class="etat">Lecture de la fiche Extrabat…</div>';
  try { const r = await dsApi('tdv_client', { cabId: id }); if (DS.cabId !== id) return; DS.c = r; DS.email = DS.email || r.email || ''; DS.zone = DS.zone || r.zone || ''; DS.vip = !!r.vip; dsSauver(); if ($('dsCli')) { dsClient(); dsAppareil(); dsMaj(); } }
  catch (e) { if ($('dsCli')) $('dsCli').innerHTML = '<button class="ret" id="dsRe">↻ Relire la fiche</button>'; if ($('dsRe')) $('dsRe').onclick = dsCharger; dsErreur(e); }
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
// Appareil : déjà connu du cabinet, sinon marque → modèle → n° de série
function dsAppareil() {
  const z = $('dsApp'); if (!z) return; const a = DS.app, connus = DS.c && DS.c.appareils || [], btn = 'style="border-color:var(--navy);color:var(--navy)"';
  const pose = x => { DS.app = x; dsChange(); dsAppareil(); };
  if (a && a.fini) {
    z.innerHTML = '<div class="pj-salle" style="display:flex;gap:8px;align-items:center"><span style="flex:1"><b style="color:var(--navy)">' + esc(a.marque + ' ' + a.modele) + '</b><br><small class="dern">' + (a.serie ? 'N° de série <b>' + esc(a.serie) + '</b>' : '📷 Plaque illisible, photo jointe') + (a.salle ? ' · ' + esc(a.salle) : '') + '</small>' + (a.garantie ? '<br><small style="color:var(--ok);font-weight:700">🛡 Sous garantie jusqu\'au ' + esc(a.garantie) + '</small>' : '') + '</span><button class="ret" id="dsAm" ' + btn + '>Modifier</button></div>';
    $('dsAm').onclick = () => pose(Object.assign({}, a, { fini: false, garantie: '' })); return;
  }
  let h = '';
  if (!a || !a.marque) {
    if (connus.length) h += '<div class="dern" style="margin-bottom:4px">Déjà connus dans ce cabinet :</div>' + connus.map((x, i) => '<button class="ret" data-k="' + i + '" style="display:block;width:100%;text-align:left;margin-bottom:6px;border-color:var(--line);color:var(--text);font-weight:500"><b style="color:var(--navy)">' + esc((x.marque + ' ' + x.modele).trim()) + '</b><br><small>' + esc([x.salle, x.serie ? 'N° ' + x.serie : 'n° de série à relever', x.garantie ? 'sous garantie' : ''].filter(Boolean).join(' · ')) + '</small></button>').join('') + '<div class="dern" style="margin:6px 0 4px">Ou un autre appareil :</div>';
    if (DS.c && (DS.c.ouvrages || []).length) h += '<div class="dern" style="margin-bottom:6px">Noté dans Extrabat : ' + esc(DS.c.ouvrages.join(', ')) + '</div>';
    h += '<input id="dsAl" placeholder="🔎 Chercher la marque" autocomplete="off"><div id="dsAq" style="margin-top:8px"></div>';
    z.innerHTML = h;
    z.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const x = connus[+b.dataset.k], ok = x.marque && x.modele; pose(Object.assign({}, x, { fini: !!(ok && dsSerieOk(x.serie)) })); });
    const M = Object.keys(DS_MOD), lister = () => {
      const q = $('dsAl').value.trim(), k = norm(q), ok = x => !k || (' ' + norm(x)).includes(' ' + k) || norm(x).replace(/ /g, '').includes(k.replace(/ /g, '')), g = (t, l) => l.length ? '<div class="dern" style="margin:6px 0 4px">' + t + '</div><div class="chips">' + l.map(x => '<button data-v="' + esc(x) + '"><span style="color:var(--muted)">☐</span> ' + esc(x) + '</button>').join('') + '</div>' : '';
      $('dsAq').innerHTML = g('Nos marques', M.slice(0, DS_AUTRES).filter(ok)) + g('Autres marques', M.slice(DS_AUTRES).filter(ok).sort((x, y) => x.localeCompare(y, 'fr'))) + (q.length > 1 && !M.some(x => norm(x) === k) ? '<button class="ret" data-v="' + esc(q) + '" style="margin-top:8px;border-style:dashed;border-color:var(--navy);color:var(--navy)">+ Autre marque « ' + esc(q) + ' »</button>' : '<div class="dern" style="margin-top:6px">Pas dans la liste ? Écrivez la marque dans la recherche.</div>');
    };
    $('dsAl').oninput = lister; lister();
    $('dsAq').onclick = e => { const b = e.target.closest('button'); if (b) pose({ marque: b.dataset.v, modele: '', serie: '', salle: '', categorie: '' }); };
    return;
  }
  h = '<div class="pj-salle"><div style="display:flex;gap:8px;align-items:center"><b style="flex:1;color:var(--navy)">' + esc(a.marque + (a.modele ? ' ' + a.modele : '')) + '</b><button class="ret" id="dsAb" ' + btn + '>‹ ' + (a.modele ? 'Modèle' : 'Marque') + '</button></div>';
  if (!a.modele) {
    const l = dsModeles(a.marque), types = [...new Set(l.map(x => x[0]))];
    h += types.map(k => '<div class="dern" style="margin:8px 0 4px">' + esc(DS_CAT[k]) + '</div><div class="chips">' + l.filter(x => x[0] === k).map(x => '<button data-m="' + esc(x[1]) + '" data-c="' + k + '">' + esc(x[1]) + '</button>').join('') + '</div>').join('') +
      '<div class="dern" style="margin:8px 0 4px">' + (l.length ? 'Pas dans la liste ? Écrivez-le :' : 'Écrivez le modèle :') + '</div><input id="dsAl" placeholder="Modèle lu sur l\'appareil"><select id="dsAt" class="isel" style="margin-top:6px"><option value="">Type d\'appareil…</option>' + Object.keys(DS_CAT).map(k => '<option value="' + k + '">' + esc(DS_CAT[k]) + '</option>').join('') + '</select><button class="btn" id="dsAo" style="margin-top:8px;font-size:16px;padding:10px">Continuer</button></div>';
    z.innerHTML = h; $('dsAb').onclick = () => pose(null);
    z.querySelectorAll('[data-m]').forEach(b => b.onclick = () => pose(Object.assign({}, a, { modele: b.dataset.m, categorie: DS_CAT[b.dataset.c] })));
    $('dsAo').onclick = () => { const v = $('dsAl').value.trim(), t = $('dsAt').value; if (!v || !t) { $('dsAl').focus(); $('err').textContent = 'Appareil : indiquez le modèle et le type.'; return; } $('err').textContent = ''; pose(Object.assign({}, a, { modele: v, categorie: DS_CAT[t] })); };
    return;
  }
  z.innerHTML = h + '<label>N° de série : obligatoire (étiquette de l\'appareil)</label><input id="dsAs" value="' + esc(a.serie) + '" autocapitalize="characters" autocomplete="off" placeholder="SN, S/N, N° série…"><label>Salle ou repère (facultatif)</label><input id="dsAr" value="' + esc(a.salle) + '" placeholder="Ex. : salle 2"><button class="btn" id="dsAo" style="margin-top:10px;font-size:16px;padding:10px">Valider l\'appareil</button><button class="ret" id="dsAp" style="margin-top:8px;border-color:var(--navy);color:var(--navy)">📷 Plaque illisible ou absente : photo</button><input type="file" id="dsAf" accept="image/*" capture="environment" hidden></div>';
  const fin = (serie, photo) => pose(Object.assign({}, a, { serie, photo: photo || '', salle: $('dsAr').value.trim(), fini: true }));
  $('dsAb').onclick = () => pose(Object.assign({}, a, { modele: '', n: '' }));
  $('dsAp').onclick = () => $('dsAf').click();
  $('dsAf').onchange = async () => {
    const f = $('dsAf').files[0]; if (!f) return; $('err').textContent = '';
    try {
      const u = URL.createObjectURL(f), im = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = u; }), k = Math.min(1, 1400 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); fin('', c.toDataURL('image/jpeg', .75));
    } catch (e) { $('err').textContent = 'Photo illisible par le téléphone : reprenez-la.'; }
  };
  $('dsAo').onclick = () => { const v = $('dsAs').value.trim().toUpperCase(); if (!dsSerieOk(v)) { $('dsAs').focus(); $('err').textContent = 'Numéro de série obligatoire. Plaque illisible ? Prenez une photo.'; return; } $('err').textContent = ''; fin(v); };
}
const dsAppEnvoi = () => DS.app && DS.app.fini ? { n: DS.app.n || '', marque: DS.app.marque, modele: DS.app.modele, serie: DS.app.serie, photo: DS.app.photo ? '1' : '', salle: DS.app.salle, categorie: DS.app.categorie } : null;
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
  return dsArt.map(a => ({ a, s: a.r && a.r === r ? 3 : a.r && r.length >= 3 && a.r.includes(r) ? 2 : mots.every(m => a.h.includes(' ' + m)) ? 1 : 0 })).filter(x => x.s).sort((x, y) => y.s - x.s || x.a.lib.length - y.a.lib.length).slice(0, 12).map(x => x.a);
}
function dsCherche() {
  const q = $('dsQ').value.trim(), z = $('dsR'); if (q.length < 2) { z.innerHTML = ''; return; }
  const l = dsTrouver(q);
  z.innerHTML = (dsArt ? '' : '<div class="etat">Chargement de la liste des pièces…</div>') + l.map(a => '<button class="ret" style="display:flex;gap:8px;width:100%;text-align:left;margin-bottom:6px;border-color:var(--line);color:var(--text);font-weight:500" data-a="' + a.id + '"><span style="flex:1"><b style="color:var(--navy)">' + esc(a.lib) + '</b>' + (a.ref ? '<br><small>' + esc(a.ref) + '</small>' : '') + '</span><b style="white-space:nowrap">' + (a.ttc ? dsEur(a.ttc) : 'sans prix') + '</b></button>').join('') +
    '<button class="ret" id="dsLib" style="border-style:dashed;border-color:var(--navy);color:var(--navy)">+ Ligne libre « ' + esc(q) + ' »</button>';
  z.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const a = l.find(x => String(x.id) === b.dataset.a), d = DS.pieces.find(x => x.id === a.id); if (d) d.q++; else DS.pieces.push({ id: a.id, ref: a.ref, lib: a.lib, prix: a.ttc, ttc: '', q: 1 }); fini(); });
  $('dsLib').onclick = () => { DS.pieces.push({ id: '', ref: '', lib: q, prix: 0, ttc: '', q: 1 }); fini(); };
  const fini = () => { $('dsQ').value = ''; z.innerHTML = ''; dsChange(); dsPieces(); dsMaj(); };
}
function dsPieces() {
  $('dsQ').placeholder = DS.pieces.length ? '➕ Ajouter une autre pièce' : '🔎 Référence ou nom de la pièce';
  $('dsP').innerHTML = DS.pieces.map((p, i) => '<div class="pj-salle" style="margin-bottom:8px"><div style="display:flex;gap:8px"><span style="flex:1"><b style="color:var(--navy)">' + esc(p.lib) + '</b>' + (p.ref ? '<br><small class="dern">' + esc(p.ref) + '</small>' : '') + '</span><button data-x="' + i + '" aria-label="Retirer" style="border:0;background:none;color:var(--ko);font-size:18px">✕</button></div>' +
    '<div class="pj-qte" style="margin-top:6px"><button data-m="' + i + '" aria-label="Moins">−</button><b>' + p.q + '</b><button data-p="' + i + '" aria-label="Plus">+</button>' + (p.prix ? '<b style="margin-left:auto;color:var(--text)">' + dsEur(p.prix * p.q) + '</b>' : '<input data-t="' + i + '" inputmode="decimal" placeholder="Prix TTC à l\'unité" value="' + esc(p.ttc) + '" style="margin-left:auto;width:170px">') + '</div></div>').join('');
  const maj = f => e => { f(e); dsChange(); dsPieces(); dsMaj(); };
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
  const t = DS.pieces.reduce((s, p) => s + (p.prix || dsPrix(p.ttc)) * p.q, 0) + (off || !c ? 0 : DS.heures * 2 * c.mo + (z ? z.ttc : 0));
  $('dsT').innerHTML = 'Total estimé <b>' + dsEur(t) + ' TTC</b>';
}
const dsDonnees = () => ({ cabId: DS.cabId, description: DS.desc.trim(), appareil: dsAppEnvoi(), heures: DS.heures, zone: DS.zone, vip: !!(DS.vip && DS.c && DS.c.vip), pieces: DS.pieces.map(p => ({ id: p.id, lib: p.lib, q: p.q, ttc: p.prix ? '' : p.ttc })) });
// Commande des pièces du devis : la demande part au bureau, jamais directement au fournisseur
const dsCmdForm = (c, connu) => '<div class="dern">Appareil : <b>' + esc(connu) + '</b></div>' +
  '<label>Panne constatée</label><textarea data-c="panne" style="min-height:64px" placeholder="Ex. : plus d\'eau à la turbine, électrovanne bloquée">' + esc(c.panne) + '</textarea>' +
  '<label class="pj-sw" style="margin-top:8px"><input type="checkbox" data-c="urgent"' + (c.urgent ? ' checked' : '') + '> 🚨 Cabinet à l\'arrêt</label><label class="pj-sw" style="margin-top:8px"><input type="checkbox" data-c="accord"' + (c.accord ? ' checked' : '') + '> Le praticien est d\'accord pour commander</label>';
const dsCmdLier = (z, c, f) => z.querySelectorAll('[data-c]').forEach(i => i.oninput = () => { c[i.dataset.c] = i.type === 'checkbox' ? i.checked : i.value; if (f) f(); });
const dsCmdManque = c => c.panne.trim().length < 3 ? 'Commande : décrivez la panne.' : !c.accord ? 'Commande : cochez l\'accord du praticien.' : '';
const dsAppNom = () => DS.app && DS.app.fini ? DS.app.marque + ' ' + DS.app.modele + (DS.app.serie ? ' · n° ' + DS.app.serie : ' · plaque illisible, photo') : '';
async function dsApercu() {
  const b = $('dsVoir'); $('err').textContent = ''; $('ok').innerHTML = '';
  if (!DS.c || !DS.c.lie) { dsErreur({ metier: true, message: DS.cabId ? 'Reliez d\'abord le cabinet à sa fiche Extrabat.' : 'Choisissez le cabinet.' }); return; }
  if (!DS.app || !DS.app.fini) { dsErreur({ metier: true, message: 'Appareil : choisissez la marque, le modèle et entrez le numéro de série.' }); return; }
  b.disabled = true; b.textContent = 'Lecture des prix dans Extrabat…'; const avant = JSON.stringify(dsDonnees());
  try { const r = await dsApi('tdv_apercu', dsDonnees()); if (JSON.stringify(dsDonnees()) === avant && $('dsVu')) { dsVu = r; dsMontrer(); } } catch (e) { dsErreur(e); }
  if ($('dsVoir')) { b.disabled = false; b.textContent = 'Voir le devis'; }
}
function dsMontrer() {
  const r = dsVu;
  $('dsVu').innerHTML = '<div class="pj-salle"><h3>' + esc(r.cabinet) + '</h3>' + r.lignes.map(l => '<div class="pj-eq" style="display:flex;gap:8px;font-size:14.5px"><span style="flex:1">' + (l.q > 1 ? l.q + ' × ' : '') + esc(l.lib) + (l.note ? ' · ' + esc(l.note) : '') + '</span><b style="white-space:nowrap' + (l.offert ? ';color:var(--ok)' : '') + '">' + (l.offert ? 'OFFERT' : dsEur(l.ttc)) + '</b></div>').join('') +
    '<div class="cf-tot" style="margin-top:8px"><small>HT ' + dsEur(r.ht) + ' · TVA ' + dsEur(r.tva) + '</small><br><b style="font-size:19px">' + dsEur(r.ttc) + ' TTC</b></div><button class="ret" id="dsPdf" style="margin-top:8px;border-color:var(--navy);color:var(--navy)">📄 Ouvrir le PDF</button></div>' +
    '<label>E-mail du praticien</label><input id="dsMail" type="email" inputmode="email" autocapitalize="none" value="' + esc(DS.email) + '" placeholder="E-mail absent d\'Extrabat : demandez-le">' +
    (DS.pieces.length ? '<div class="pj-salle"><label class="pj-sw"><input type="checkbox" id="dsCmdOn"' + (DS.cmd.on ? ' checked' : '') + '> 📦 Demander aussi la commande ' + (DS.pieces.length > 1 ? 'des ' + DS.pieces.length + ' pièces' : 'de la pièce') + '</label><div id="dsCmd"></div></div>' : '') +
    '<button class="btn" id="dsGo">Créer le devis et l\'envoyer</button><button class="ret" id="dsSans" style="align-self:center;border-color:var(--navy);color:var(--navy)">Créer dans Extrabat sans envoyer</button>';
  $('dsPdf').onclick = () => { const u = URL.createObjectURL(new Blob([Uint8Array.from(atob(r.pdf), c => c.charCodeAt(0))], { type: 'application/pdf' })), a = document.createElement('a'); a.href = u; a.target = '_blank'; a.download = 'Aperçu devis.pdf'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
  $('dsMail').oninput = () => { DS.email = $('dsMail').value.trim(); dsSauver(); };
  if ($('dsCmdOn')) {
    const voir = () => { $('dsCmd').innerHTML = DS.cmd.on ? dsCmdForm(DS.cmd, dsAppNom()) + '<div class="dern" style="margin-top:6px">Bruno reçoit la demande tout de suite et passe la commande au fournisseur.</div>' : ''; dsCmdLier($('dsCmd'), DS.cmd, dsSauver); };
    $('dsCmdOn').onchange = e => { DS.cmd.on = e.target.checked; dsSauver(); voir(); }; voir();
  }
  $('dsGo').onclick = () => dsCreer(true); $('dsSans').onclick = () => dsCreer(false);
  $('dsVu').scrollIntoView({ behavior: 'smooth' });
}
async function dsCreer(envoyer) {
  if (!dsVu) return; $('err').textContent = '';
  if (envoyer && !/^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$/.test(DS.email)) { dsErreur({ metier: true, message: 'Indiquez l\'e-mail du praticien.' }); return; }
  const cmd = DS.cmd.on && DS.pieces.length ? DS.cmd : null; if (cmd && dsCmdManque(cmd)) { dsErreur({ metier: true, message: dsCmdManque(cmd) }); return; }
  const bs = [$('dsGo'), $('dsSans')]; bs.forEach(b => b.disabled = true); $(envoyer ? 'dsGo' : 'dsSans').textContent = 'Création dans Extrabat…';
  try {
    const r = await dsApi('tdv_creer', Object.assign(dsDonnees(), { appareil: Object.assign(dsAppEnvoi(), { photo: DS.app.photo || '' }), demande: DS.demande, email: DS.email, envoyer, totalVu: dsVu.ttc, commande: cmd || undefined }));
    DS = dsNouveau(); dsVu = null; dsSauver(); dsForm(); if (navigator.vibrate) navigator.vibrate(60);
    $('ok').innerHTML = '<div class="ok">✓ Devis ' + esc(r.n) + ' de ' + esc(r.cabinet) + ' (' + dsEur(r.ttc) + ' TTC) créé dans Extrabat' + (r.envoye ? ' et envoyé à ' + esc(r.email) : '') + (r.commandes && r.commandes.length ? '<br>📦 Commande demandée au bureau : ' + esc(r.commandes.join(', ')) : '') + '</div>' + (r.alerteCommande ? '<p class="err">' + esc(r.alerteCommande) + ' Refaites la demande depuis « Mes devis ».</p>' : '') + (r.alerte ? '<p class="err">' + esc(r.alerte) + ' Renvoyez-le depuis « Mes devis ».</p>' : '');
    $('ok').scrollIntoView({ block: 'center' });
  } catch (e) { dsErreur(e); if (e.r && e.r.prixChange) { dsVu = null; $('dsVu').innerHTML = ''; } else if ($('dsGo')) dsMontrer(); }
}
async function dsListe() {
  $('dsZ').innerHTML = '<div class="etat">Chargement…</div>';
  let r; try { r = await dsApi('tdv_liste'); } catch (e) { $('dsZ').innerHTML = ''; dsErreur(e); return; }
  if (!document.querySelector('#dsOng [data-v="l"].on')) return;
  $('dsZ').innerHTML = r.devis.length ? r.devis.map(d => '<div class="pj-salle"><div style="display:flex;gap:8px"><b style="flex:1;color:var(--navy)">' + esc(d.cabinet) + '</b><b style="white-space:nowrap">' + dsEur(d.ttc) + '</b></div><div class="dern">' + esc(d.n + ' · ' + d.le + ' · ' + d.par) + '<br>' + (d.appareil ? esc(d.appareil) + '<br>' : '') + esc(d.description) + '</div>' +
    (d.cree ? '<div style="font-size:14px;margin-top:4px;color:' + (d.envoye ? 'var(--ok)' : '#8A5A00') + '">' + (d.envoye ? '✓ Envoyé le ' + esc(d.envoye) + ' à ' + esc(d.email) : 'Pas encore envoyé') + '</div><button class="ret" data-env="' + esc(d.n) + '" data-mail="' + esc(d.email) + '" style="margin-top:6px;border-color:var(--navy);color:var(--navy)">✉ ' + (d.envoye ? 'Renvoyer' : 'Envoyer') + '</button>' + (d.fiches.length ? '<div style="font-size:14px;margin-top:4px;color:var(--ok)">📦 Commande demandée : ' + esc(d.fiches.join(', ')) + '</div>' : '') + (d.aCommander ? ' <button class="ret" data-cmd="' + esc(d.n) + '" data-ap="' + esc(d.appareil) + '" style="margin-top:6px;border-color:var(--navy);color:var(--navy)">📦 Commander</button><div data-cz="' + esc(d.n) + '"></div>' : '') : '<div style="font-size:14px;color:var(--ko)">⚠ ' + esc(d.etat) + '</div>') + '</div>').join('') : '<div class="etat">Aucun devis pour l\'instant.</div>';
  $('dsZ').querySelectorAll('[data-cmd]').forEach(b => b.onclick = () => {
    const n = b.dataset.cmd, z = $('dsZ').querySelector('[data-cz="' + n + '"]'), c = dsCmdVide(); if (z.innerHTML) { z.innerHTML = ''; return; }
    z.innerHTML = dsCmdForm(c, b.dataset.ap) + '<button class="btn" style="margin-top:10px">Demander la commande</button>'; dsCmdLier(z, c);
    const go = z.querySelector('button'); go.onclick = async () => {
      $('err').textContent = ''; if (dsCmdManque(c)) { dsErreur({ metier: true, message: dsCmdManque(c) }); return; } go.disabled = true;
      try { const r = await dsApi('tdv_commander', { n, commande: c }); $('ok').innerHTML = '<div class="ok">📦 Commande demandée au bureau : ' + esc(r.fiches.join(', ')) + '</div>'; dsListe(); } catch (e) { go.disabled = false; dsErreur(e); }
    };
  });
  $('dsZ').querySelectorAll('[data-env]').forEach(b => b.onclick = async () => {
    const m = prompt('Envoyer le devis ' + b.dataset.env + ' à :', b.dataset.mail); if (!m || !m.trim()) return; b.disabled = true; $('err').textContent = '';
    try { await dsApi('tdv_envoyer', { n: b.dataset.env, email: m.trim() }); $('ok').innerHTML = '<div class="ok">✓ Devis ' + esc(b.dataset.env) + ' envoyé à ' + esc(m.trim()) + '</div>'; dsListe(); } catch (e) { b.disabled = false; dsErreur(e); }
  });
}
