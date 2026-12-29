// ----- Devis d'intervention fait chez le client : cabinet, description, pièces, main-d'œuvre, déplacement -----
// Les prix affichés servent de repère ; ceux du devis sont relus dans Extrabat par le serveur (DevisTech.gs).
// Utilise les fonctions de index.html : $, esc, ls, api, norm, eur, trouverCab, ecranCode, CABS.
const DS_ZN = { FM1: 'Zone 1', 'Forfait-Z2': 'Zone 2', 'Forfait-Z3': 'Zone 3', 'Forfait-HZ': 'Hors zone' };
const dsEur = v => (Math.round((Number(v) || 0) * 100) / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const dsPrix = v => Number(String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.')) || 0;
const dsCmdVide = () => ({ on: false, appareil: '', serie: '', panne: '', urgent: false, accord: false });
const dsNouveau = () => ({ cab: '', cabId: '', c: null, desc: '', pieces: [], heures: 1, zone: '', vip: false, email: '', demande: dsId(), cmd: dsCmdVide() });
const dsId = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 14));
let DS = null, dsArt = null, dsVu = null;
try { DS = JSON.parse(ls.get('dict_ds') || 'null'); } catch (e) {}
if (!DS || !DS.demande) DS = dsNouveau();
if (!DS.cmd) DS.cmd = dsCmdVide();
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
    '<label>2. Intervention (dictez avec le micro)</label><textarea id="dsDesc" placeholder="Ex. : remplacement de l\'électrovanne d\'eau du fauteuil salle 2">' + esc(DS.desc) + '</textarea>' +
    '<label>3. Pièces</label><input id="dsQ" placeholder="🔎 Référence ou nom de la pièce" autocomplete="off"><div id="dsR"></div><div id="dsP"></div>' +
    '<label>4. Main-d\'œuvre</label><div class="pj-qte" style="font-size:16px"><button id="dsHm" aria-label="Moins">−</button><b id="dsH" style="min-width:64px;text-align:center;color:var(--navy)"></b><button id="dsHp" aria-label="Plus">+</button><span id="dsHx"></span></div>' +
    '<label>5. Déplacement</label><div class="chips" id="dsZo"></div><div class="dern" id="dsKm"></div>' +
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
  dsClient(); dsPieces(); dsMaj();
  if (DS.cabId && !DS.c) dsCharger();
}
// Cabinet : retrouvé par son nom, puis fiche Extrabat, e-mail et zone
function dsChoisir(txt, id) {
  $('err').textContent = ''; const t = id ? { id, nom: txt } : trouverCab(txt);
  DS.c = null; DS.zone = ''; DS.vip = false; DS.email = ''; DS.cabId = ''; DS.cab = String(txt).trim(); dsChange();
  if (t && t.choix) { $('dsCli').innerHTML = '<div class="chips">' + t.choix.map(x => '<button data-id="' + esc(x.id) + '" data-n="' + esc(x.nom) + '">' + esc(x.nom) + '</button>').join('') + '</div>'; $('dsCli').querySelectorAll('button').forEach(b => b.onclick = () => dsChoisir(b.dataset.n, b.dataset.id)); return; }
  if (!t || !t.id) { $('dsCli').innerHTML = txt ? '<p class="err">Cabinet inconnu : créez-le d\'abord dans l\'Agence, onglet Clients.</p>' : ''; dsMaj(); return; }
  DS.cabId = t.id; DS.cab = t.nom; $('dsCab').value = t.nom; dsSauver(); dsCharger();
}
async function dsCharger() {
  const id = DS.cabId; $('dsCli').innerHTML = '<div class="etat">Lecture de la fiche Extrabat…</div>';
  try { const r = await dsApi('tdv_client', { cabId: id }); if (DS.cabId !== id) return; DS.c = r; DS.email = DS.email || r.email || ''; DS.zone = DS.zone || r.zone || ''; DS.vip = !!r.vip; dsSauver(); if ($('dsCli')) { dsClient(); dsMaj(); } }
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
  $('dsP').innerHTML = DS.pieces.map((p, i) => '<div class="pj-salle" style="margin-top:6px"><div style="display:flex;gap:8px"><span style="flex:1"><b style="color:var(--navy)">' + esc(p.lib) + '</b>' + (p.ref ? '<br><small class="dern">' + esc(p.ref) + '</small>' : '') + '</span><button data-x="' + i + '" aria-label="Retirer" style="border:0;background:none;color:var(--ko);font-size:18px">✕</button></div>' +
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
const dsDonnees = () => ({ cabId: DS.cabId, description: DS.desc.trim(), heures: DS.heures, zone: DS.zone, vip: !!(DS.vip && DS.c && DS.c.vip), pieces: DS.pieces.map(p => ({ id: p.id, lib: p.lib, q: p.q, ttc: p.prix ? '' : p.ttc })) });
// Commande des pièces du devis : la demande part au bureau, jamais directement au fournisseur
const dsCmdForm = c => '<label>Appareil (marque et modèle)</label><input data-c="appareil" value="' + esc(c.appareil) + '" placeholder="Ex. : fauteuil Airel PE9"><label>N° de série (facultatif)</label><input data-c="serie" value="' + esc(c.serie) + '" autocapitalize="characters">' +
  '<label>Panne constatée</label><textarea data-c="panne" style="min-height:64px" placeholder="Ex. : plus d\'eau à la turbine, électrovanne bloquée">' + esc(c.panne) + '</textarea>' +
  '<label class="pj-sw" style="margin-top:8px"><input type="checkbox" data-c="urgent"' + (c.urgent ? ' checked' : '') + '> 🚨 Cabinet à l\'arrêt</label><label class="pj-sw" style="margin-top:8px"><input type="checkbox" data-c="accord"' + (c.accord ? ' checked' : '') + '> Le praticien est d\'accord pour commander</label>';
const dsCmdLier = (z, c, f) => z.querySelectorAll('[data-c]').forEach(i => i.oninput = () => { c[i.dataset.c] = i.type === 'checkbox' ? i.checked : i.value; if (f) f(); });
const dsCmdManque = c => c.appareil.trim().length < 2 ? 'Commande : indiquez l\'appareil (marque et modèle).' : c.panne.trim().length < 3 ? 'Commande : décrivez la panne.' : !c.accord ? 'Commande : cochez l\'accord du praticien.' : '';
async function dsApercu() {
  const b = $('dsVoir'); $('err').textContent = ''; $('ok').innerHTML = '';
  if (!DS.c || !DS.c.lie) { dsErreur({ metier: true, message: DS.cabId ? 'Reliez d\'abord le cabinet à sa fiche Extrabat.' : 'Choisissez le cabinet.' }); return; }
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
    const voir = () => { $('dsCmd').innerHTML = DS.cmd.on ? dsCmdForm(DS.cmd) + '<div class="dern" style="margin-top:6px">Séverine reçoit la demande tout de suite et passe la commande au fournisseur.</div>' : ''; dsCmdLier($('dsCmd'), DS.cmd, dsSauver); };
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
    const r = await dsApi('tdv_creer', Object.assign(dsDonnees(), { demande: DS.demande, email: DS.email, envoyer, totalVu: dsVu.ttc, commande: cmd || undefined }));
    DS = dsNouveau(); dsVu = null; dsSauver(); dsForm(); if (navigator.vibrate) navigator.vibrate(60);
    $('ok').innerHTML = '<div class="ok">✓ Devis ' + esc(r.n) + ' de ' + esc(r.cabinet) + ' (' + dsEur(r.ttc) + ' TTC) créé dans Extrabat' + (r.envoye ? ' et envoyé à ' + esc(r.email) : '') + (r.commandes && r.commandes.length ? '<br>📦 Commande demandée au bureau : ' + esc(r.commandes.join(', ')) : '') + '</div>' + (r.alerteCommande ? '<p class="err">' + esc(r.alerteCommande) + ' Refaites la demande depuis « Mes devis ».</p>' : '') + (r.alerte ? '<p class="err">' + esc(r.alerte) + ' Renvoyez-le depuis « Mes devis ».</p>' : '');
    $('ok').scrollIntoView({ block: 'center' });
  } catch (e) { dsErreur(e); if (e.r && e.r.prixChange) { dsVu = null; $('dsVu').innerHTML = ''; } else if ($('dsGo')) dsMontrer(); }
}
async function dsListe() {
  $('dsZ').innerHTML = '<div class="etat">Chargement…</div>';
  let r; try { r = await dsApi('tdv_liste'); } catch (e) { $('dsZ').innerHTML = ''; dsErreur(e); return; }
  if (!document.querySelector('#dsOng [data-v="l"].on')) return;
  $('dsZ').innerHTML = r.devis.length ? r.devis.map(d => '<div class="pj-salle"><div style="display:flex;gap:8px"><b style="flex:1;color:var(--navy)">' + esc(d.cabinet) + '</b><b style="white-space:nowrap">' + dsEur(d.ttc) + '</b></div><div class="dern">' + esc(d.n + ' · ' + d.le + ' · ' + d.par) + '<br>' + esc(d.description) + '</div>' +
    (d.cree ? '<div style="font-size:14px;margin-top:4px;color:' + (d.envoye ? 'var(--ok)' : '#8A5A00') + '">' + (d.envoye ? '✓ Envoyé le ' + esc(d.envoye) + ' à ' + esc(d.email) : 'Pas encore envoyé') + '</div><button class="ret" data-env="' + esc(d.n) + '" data-mail="' + esc(d.email) + '" style="margin-top:6px;border-color:var(--navy);color:var(--navy)">✉ ' + (d.envoye ? 'Renvoyer' : 'Envoyer') + '</button>' + (d.fiches.length ? '<div style="font-size:14px;margin-top:4px;color:var(--ok)">📦 Commande demandée : ' + esc(d.fiches.join(', ')) + '</div>' : '') + (d.aCommander ? ' <button class="ret" data-cmd="' + esc(d.n) + '" style="margin-top:6px;border-color:var(--navy);color:var(--navy)">📦 Commander</button><div data-cz="' + esc(d.n) + '"></div>' : '') : '<div style="font-size:14px;color:var(--ko)">⚠ ' + esc(d.etat) + '</div>') + '</div>').join('') : '<div class="etat">Aucun devis pour l\'instant.</div>';
  $('dsZ').querySelectorAll('[data-cmd]').forEach(b => b.onclick = () => {
    const n = b.dataset.cmd, z = $('dsZ').querySelector('[data-cz="' + n + '"]'), c = dsCmdVide(); if (z.innerHTML) { z.innerHTML = ''; return; }
    z.innerHTML = dsCmdForm(c) + '<button class="btn" style="margin-top:10px">Demander la commande</button>'; dsCmdLier(z, c);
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
