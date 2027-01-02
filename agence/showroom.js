// « Showroom » (Commercial) : le matériel exposé, depuis quand, n° de série, puis à qui et combien il est vendu.
// Inventaire sur le téléphone et bilan de fin d'année pour la compta. Serveur : Showroom.gs.
// Prix, ventes et bilan : gérant et assistante de direction (SR.prix vient du serveur).
let SR = null, srF = 'la', srQ = '', srForm = null, srVente = null, srAn = 0, srPh = null, srVu = {}, srVuA = 0;
const SR_CATS = ['Fauteuil / unit', 'Mobilier', 'Panoramique / cône beam', 'Radio intra-orale / capteur', 'Scanner intra-oral / CFAO', 'Stérilisation (autoclave, thermodésinfecteur)', 'Compresseur / aspiration', 'Éclairage / scialytique', 'Instruments rotatifs (turbine, contre-angle, moteur)', 'Selle / tabouret', 'Informatique', 'Autre'];
const SR_MARQUES = ['Belmont', 'XO Care', 'Airel Quetin', 'Miglionico', 'Carestream', 'Vatech', 'Dürr Dental', 'Melag', 'Meunier Carus', 'Ferlain', 'Gamasonic', 'Oudin', 'Faro', 'Zenium', 'Intercontidental', 'Bien-Air', 'NSK', 'Acteon', 'Dexis', 'Cattani', 'EMS', 'Euronda', 'Owandy', 'DentalArt', 'Degré K', 'Support Design'];
const SR_MOTIFS = ['Rendu au fournisseur', 'Mis au rebut', 'Gardé pour nous ou passé en prêt', 'Saisi par erreur'];
const srIso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const srFr = s => s ? s.split('-').reverse().join('/') : '';
const srEur = v => v == null ? '' : Number(v).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const srSimple = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const srNom = o => [o.marque, o.modele].filter(Boolean).join(' ') || o.cat;
const srLa = o => o.statut === 'Au showroom';
const srVieux = o => !o.vu || (Date.now() - Date.parse(o.vu)) > 60 * 86400000;   // pas vu depuis 2 mois : à pointer à l'inventaire
const srManque = o => [o.serie ? '' : 'n° de série', o.depuis ? '' : 'date d\'arrivée', SR.prix && o.achat == null ? 'prix d\'achat' : ''].filter(Boolean);
const srVal = i => { const e = document.getElementById(i); return e ? e.value.trim() : ''; };
const srBtn = (a, t, n, c) => '<button class="' + (c || 'btn-light') + '" data-sr="' + a + '"' + (n ? ' data-n="' + esc(n) + '"' : '') + '>' + t + '</button>';
const srVide = g => Object.assign({ n: '', cat: '', marque: '', modele: '', serie: '', notes: '', depuis: '', fourn: '', facAchat: '', achat: null }, g || {});
async function srApi(op, d) { try { return await api(op, d); } catch (e) { return { ok: false, message: 'Connexion impossible. Rien n\'est perdu : réessayez.' }; } }
function srMettre(o) { const i = SR.l.findIndex(x => x.n === o.n); if (i < 0) SR.l.push(o); else SR.l[i] = o; }

async function vueShowroom() {
  const main = document.getElementById('main');
  if (!SR) { main.innerHTML = '<h2>Showroom</h2><p class="sub">Chargement…</p>'; const d = await srApi('rc_sr_liste'); if (!main.isConnected || onglet !== 'showroom') return; if (!d.ok) { main.innerHTML = '<div class="vide">' + esc(d.message) + '</div>'; return; } SR = d; }
  const la = SR.l.filter(srLa), av = la.filter(srVieux), F = [['la', 'Au showroom', la.length], ['vu', 'À pointer', av.length], ['vendu', 'Vendus', SR.l.filter(o => o.statut === 'Vendu').length], ['retire', 'Retirés', SR.l.filter(o => o.statut === 'Retiré').length]];
  main.innerHTML = '<h2>Showroom</h2><p class="sub">Tout le matériel exposé : depuis quand il est là, son n° de série, puis à qui il est vendu.</p>' +
    '<div class="toolbar">' + srBtn('plus', srForm && !srForm.n ? 'Fermer' : '+ Ajouter un matériel', '', 'btn') + (SR.prix ? srBtn('bilan', srF === 'bilan' ? '← Retour à la liste' : '📊 Bilan de l\'année') : '') + '</div><div id="srFo"></div><div id="srP"></div>' +
    (srF === 'bilan' ? '<div id="srL"></div>' : '<div class="toolbar">' + F.map(f => '<button class="' + (srF === f[0] ? 'btn' : 'btn-light') + '" data-sr="filtre" data-v="' + f[0] + '">' + f[1] + ' (' + f[2] + ')</button>').join('') + '</div>' +
      '<input id="srQ" placeholder="Rechercher (marque, modèle, n° de série, praticien…)" value="' + esc(srQ) + '" style="margin-bottom:8px"><div id="srL"></div>') +
    datalistCabs() + '<datalist id="srMa">' + [...new Set(SR_MARQUES.concat(SR.l.map(o => o.marque)))].filter(Boolean).map(x => '<option value="' + esc(x) + '">').join('') + '</datalist>';
  const q = document.getElementById('srQ'); if (q) q.oninput = () => { srQ = q.value; srListe(); };
  if (srForm && !srForm.n) srFormulaire(document.getElementById('srFo')); srListe(); srChercherVentes();
}
// Appareils encore notés ici mais déjà sur une facture : on propose, on n'enregistre jamais tout seul
async function srChercherVentes() {
  if (!SR.prix || Date.now() - srVuA < 600000 || !SR.l.some(o => srLa(o) && o.serie)) { srProposer(); return; }
  srVuA = Date.now(); const r = await srApi('rc_sr_ventes'); if (r.ok) srVu = r.v; srProposer();
}
function srProposer() {
  const z = document.getElementById('srP'); if (!z) return; const l = SR.l.filter(o => srLa(o) && srVu[o.n]);
  z.innerHTML = l.length ? '<div class="card" style="background:#FFF9EA;border-color:var(--gold)"><b style="color:var(--navy)">Vendu d\'après vos factures ?</b>' + l.map(o => { const f = srVu[o.n]; return '<div class="row" style="flex-wrap:wrap;border-top:1px solid var(--line);padding:7px 0;margin-top:6px"><div style="flex:1;min-width:200px"><b>' + esc(srNom(o)) + '</b> <span class="meta">n° ' + esc(o.serie) + '</span><div class="meta">' + esc(f.facture) + ' du ' + srFr(f.le) + ' · ' + esc(f.client) + ' · ' + srEur(f.prix) + ' HT</div></div>' + srBtn('proposer', 'Vérifier et noter vendu', o.n, 'btn') + '</div>'; }).join('') + '</div>' : '';
}
function srListe() {
  const z = document.getElementById('srL'); if (!z) return; if (srF === 'bilan') { srBilan(z); return; }
  const m = srSimple(srQ).split(/\s+/).filter(Boolean), st = { vendu: 'Vendu', retire: 'Retiré' }[srF] || 'Au showroom';
  const l = SR.l.filter(o => o.statut === st && (srF !== 'vu' || srVieux(o)) && m.every(w => srSimple([o.n, o.cat, o.marque, o.modele, o.serie, o.notes, o.client, o.fourn, o.facVente].join(' ')).includes(w)));
  if (st !== 'Au showroom') { z.innerHTML = l.sort((a, b) => a.sortie < b.sortie ? 1 : -1).map(srCarte).join('') || '<div class="vide">Rien ici pour le moment.</div>'; srOuvrirs(); return; }
  const inc = l.filter(o => srManque(o).length).length;
  z.innerHTML = (srF === 'vu' ? '<p class="sub">À l\'inventaire : touchez « Toujours là » pour chaque appareil présent. Ce qui reste dans la liste a bougé.</p>' : inc ? '<div class="meta" style="margin-bottom:6px">' + inc + ' fiche' + (inc > 1 ? 's' : '') + ' à compléter.</div>' : '') +
    (SR_CATS.concat([...new Set(l.map(o => o.cat))].filter(c => SR_CATS.indexOf(c) < 0)).map(c => { const x = l.filter(o => o.cat === c); return x.length ? '<div class="sec">' + esc(c) + ' (' + x.length + ')</div>' + x.map(srCarte).join('') : ''; }).join('') ||
      '<div class="vide">' + (m.length ? 'Rien trouvé.' : srF === 'vu' ? 'Tout est pointé.' : 'Le showroom est vide dans l\'appli. Ajoutez le premier matériel avec le bouton du haut.') + '</div>'); srOuvrirs();
}
function srOuvrirs() {
  if (srForm && srForm.n) { const c = document.getElementById('sr_' + srForm.n); if (c) srFormulaire(c); }
  if (srVente) { const c = document.querySelector('#sr_' + srVente.n + ' .srS'); if (c) srSortieForm(c); }
}
function srCarte(o) {
  const mq = srManque(o), la = srLa(o);
  const vi = o.mini ? '<img src="' + esc(o.mini) + '" alt="" data-sr="voir" data-n="' + esc(o.n) + '" style="width:72px;height:72px;object-fit:cover;border-radius:10px;border:1px solid var(--line);cursor:zoom-in;flex:none">' :
    '<label style="width:72px;height:72px;border:1.5px dashed var(--line);border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:22px;cursor:pointer;flex:none;margin:0;color:var(--muted)">📷<span style="font-size:10px">Photo</span><input type="file" accept="image/*" data-srph="' + esc(o.n) + '" style="display:none"></label>';
  return '<div class="card" id="sr_' + esc(o.n) + '"><div class="row" style="align-items:flex-start;flex-wrap:wrap">' + vi + '<div style="flex:1;min-width:190px"><b style="color:var(--navy);font-size:15px">' + esc(srNom(o)) + '</b>' +
    '<div class="meta">' + (o.serie ? 'N° ' + esc(o.serie) + ' · ' : '') + (o.depuis ? 'au showroom depuis le ' + srFr(o.depuis) : 'date d\'arrivée non notée') + (o.notes ? ' · ' + esc(o.notes) : '') + '</div>' +
    (SR.prix && (o.achat != null || o.fourn || o.facAchat) ? '<div class="meta">' + [o.achat != null ? 'Acheté ' + srEur(o.achat) + ' HT' : '', esc(o.fourn), esc(o.facAchat)].filter(Boolean).join(' · ') + '</div>' : '') +
    (o.statut === 'Vendu' ? '<div style="margin-top:5px"><span class="bdg v">✓ Vendu le ' + srFr(o.sortie) + '</span> <b>' + esc(o.client) + '</b>' + (SR.prix ? '<div class="meta">' + (o.vente != null ? srEur(o.vente) + ' HT' : 'prix de vente à compléter') + (o.facVente ? ' · ' + esc(o.facVente) : '') + '</div>' : '') + '</div>' : '') +
    (o.statut === 'Retiré' ? '<div style="margin-top:5px"><span class="bdg">' + esc(o.motif) + ' le ' + srFr(o.sortie) + '</span></div>' : '') +
    (la && mq.length ? '<div style="margin-top:5px"><span class="bdg o">À compléter : ' + mq.join(', ') + '</span></div>' : '') + (la && !srVieux(o) ? '<div class="meta">Vu le ' + srFr(o.vu) + (o.vuPar ? ' par ' + esc(o.vuPar) : '') + '</div>' : '') + '</div>' +
    '<div class="toolbar" style="margin:0">' + (la ? (srVieux(o) ? srBtn('vu', '✓ Toujours là', o.n, srF === 'vu' ? 'btn' : '') : '') + (SR.prix ? srBtn('vendre', '💶 Vendu', o.n, srF === 'vu' ? '' : 'btn') : '') : SR.prix ? (o.statut === 'Vendu' ? srBtn('vendre', '✎ La vente', o.n) : '') + srBtn('remettre', '↩ Remettre au showroom', o.n) : '') + srBtn('modifier', '✎ Modifier', o.n) + (la && SR.prix ? srBtn('retirer', 'Retirer', o.n) : '') + '</div></div><div class="srS"></div></div>';
}
// ---------- Ajouter, modifier ----------
function srFormulaire(z) {
  const F = srForm, i = (id, l, v, x) => '<div><label>' + l + '</label><input id="' + id + '" value="' + esc(v == null ? '' : v) + '" ' + (x || '') + '></div>';
  z.innerHTML = (F.n ? '' : '<div class="card" style="border-color:var(--gold)">') + '<b style="color:var(--navy)">' + (F.n ? 'Modifier ' + esc(F.n) : 'Nouveau matériel au showroom') + '</b>' +
    '<div class="g3"><div><label>Catégorie</label><select id="srC"><option value="">Choisir…</option>' + SR_CATS.concat(F.cat && SR_CATS.indexOf(F.cat) < 0 ? [F.cat] : []).map(c => '<option' + (c === F.cat ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select></div>' + i('srM', 'Marque', F.marque, 'list="srMa" autocomplete="off"') + i('srMo', 'Modèle', F.modele, 'autocomplete="off"') + '</div>' +
    '<div class="g3">' + i('srS', 'N° de série (sur la plaque)', F.serie, 'autocomplete="off" autocapitalize="characters" spellcheck="false"') + i('srD', 'Au showroom depuis le', F.depuis, 'type="date" max="' + srIso(new Date()) + '"') + (F.n ? '<div></div>' : i('srN', 'Combien d\'identiques ?', 1, 'type="number" min="1" max="20" inputmode="numeric"')) + '</div>' +
    (SR.prix ? '<div class="g3">' + i('srFr', 'Fournisseur', F.fourn) + i('srA', 'Prix d\'achat HT', F.achat == null ? '' : String(F.achat).replace('.', ','), 'inputmode="decimal" placeholder="€"') + i('srFa', 'Facture d\'achat', F.facAchat) + '</div>' : '') +
    i('srNo', 'Couleur, options, remarque', F.notes) +
    '<div class="toolbar" style="margin-top:10px"><label class="btn-light" style="margin:0;cursor:pointer">📷 ' + (F.mini ? 'Changer la photo' : 'Photo') + '<input type="file" accept="image/*" id="srPhI" style="display:none"></label><span id="srPhA"></span></div><div class="meta">Ce que vous ne savez pas encore peut rester vide : la fiche sera marquée « à compléter ».</div>' +
    '<p class="err" id="srE"></p><div class="toolbar">' + srBtn('enregistrer', F.n ? 'Enregistrer' : 'Ajouter au showroom', '', 'btn') + srBtn('fermer', F.n ? 'Annuler' : 'J\'ai fini') + '<span class="meta" id="srOk"></span></div>' + (F.n ? '' : '</div>');
  srPh = null; document.getElementById('srPhI').onchange = async e => {
    const f = e.target.files[0], a = document.getElementById('srPhA'); if (!f) return; a.textContent = 'Lecture…';
    try { srPh = await reduirePhoto(f); a.innerHTML = '<img src="' + srPh.mini + '" alt="" style="height:60px;border-radius:8px;vertical-align:middle">'; } catch (x) { srPh = null; a.textContent = 'Photo illisible.'; }
  };
}
async function srEnregistrer(b) {
  const F = srForm, er = document.getElementById('srE'), d = { cat: srVal('srC'), marque: srVal('srM'), modele: srVal('srMo'), serie: srVal('srS'), depuis: srVal('srD'), notes: srVal('srNo'), fourn: SR.prix ? srVal('srFr') : F.fourn, achat: srVal('srA'), facAchat: srVal('srFa') }, ph = srPh;
  if (!d.cat) { er.textContent = 'Choisissez la catégorie.'; return; } if (!d.marque && !d.modele) { er.textContent = 'Indiquez la marque ou le modèle.'; return; }
  b.disabled = true; er.textContent = ''; const t = b.textContent; b.textContent = 'Enregistrement…';
  const r = await srApi(F.n ? 'rc_sr_modifier' : 'rc_sr_ajouter', Object.assign(d, F.n ? { n: F.n } : { quantite: srVal('srN') || 1, jeton: Date.now() }));
  b.disabled = false; b.textContent = t; if (!r.ok) { er.textContent = r.message; return; }
  const l = F.n ? [r.o] : r.l; l.forEach(srMettre); srVuA = 0;
  // Inventaire : le formulaire reste ouvert, avec la même catégorie, la même marque, la même date et le même fournisseur
  srForm = F.n ? null : srVide({ cat: d.cat, marque: d.marque, depuis: d.depuis, fourn: d.fourn }); if (!F.n && srF !== 'la') srF = 'la'; await vueShowroom();
  const ok = document.getElementById('srOk'); if (ok) { ok.textContent = '✓ ' + srNom(l[0]) + (l.length > 1 ? ' × ' + l.length : '') + ' ajouté'; const s = document.getElementById('srMo'); if (s) s.focus(); }
  if (ph) for (const o of l) await srPhotoEnvoyer(o.n, ph);
}
async function srPhotoEnvoyer(n, ph) {
  const r = await srApi('rc_sr_photo', { n, base64: ph.base64, mini: ph.mini }); if (!r.ok) { alert('La fiche est enregistrée, mais pas la photo : ' + r.message); return; }
  srMettre(r.o); const c = document.getElementById('sr_' + n); if (c && !(srForm && srForm.n === n) && !(srVente && srVente.n === n)) c.outerHTML = srCarte(r.o);
}
// ---------- Vendu, retiré ----------
function srSortieForm(z) {
  const v = srVente, o = SR.l.find(x => x.n === v.n), c = 'border-top:2px solid var(--gold);margin-top:8px;padding-top:8px';
  if (v.retirer) { z.innerHTML = '<div style="' + c + '"><b style="color:var(--navy)">Retirer sans le vendre</b><div class="g2"><div><label>Pourquoi ?</label><select id="srMf"><option value="">Choisir…</option>' + SR_MOTIFS.map(m => '<option>' + esc(m) + '</option>').join('') + '</select></div><div><label>Le</label><input id="srLe" type="date" max="' + srIso(new Date()) + '" value="' + srIso(new Date()) + '"></div></div><p class="err" id="srVE"></p><div class="toolbar">' + srBtn('sortir', 'Retirer', o.n, 'btn') + srBtn('annuler', 'Annuler') + '</div></div>'; return; }
  z.innerHTML = '<div style="' + c + '"><b style="color:var(--navy)">Vendu à qui ?</b><div class="g2"><div><label>Praticien ou cabinet</label><input id="srCl" list="cabs" autocomplete="off" value="' + esc(v.client) + '"></div><div style="align-self:end">' + srBtn('chercher', '🔎 Chercher dans les factures', o.n) + '</div></div><div id="srFx"></div>' +
    '<div class="g3"><div><label>Date de vente</label><input id="srLe" type="date" max="' + srIso(new Date()) + '" value="' + esc(v.le) + '"></div><div><label>Prix de vente HT</label><input id="srPv" inputmode="decimal" placeholder="€" value="' + esc(v.prix == null ? '' : String(v.prix).replace('.', ',')) + '"></div><div><label>N° de facture</label><input id="srFv" value="' + esc(v.facture) + '"></div></div>' +
    '<div class="meta" id="srAv"></div><p class="err" id="srVE"></p><div class="toolbar">' + srBtn('sortir', '✓ Enregistrer la vente', o.n, 'btn') + srBtn('annuler', 'Annuler') + '</div></div>'; srAvertir(v.averif);
}
function srAvertir(a) { const z = document.getElementById('srAv'); if (z) z.innerHTML = a ? '<span class="bdg o">À vérifier</span> Les lignes de cette facture ne font pas son total (remise globale ou autre TVA) : contrôlez le prix.' : ''; }
function srPrendre(f) { document.getElementById('srCl').value = f.client; document.getElementById('srLe').value = f.le; document.getElementById('srPv').value = String(f.prix).replace('.', ','); document.getElementById('srFv').value = f.facture; srAvertir(f.averif); document.getElementById('srFx').innerHTML = ''; }
async function srChercher(b) {
  const z = document.getElementById('srFx'), o = SR.l.find(x => x.n === b.dataset.n), cl = srVal('srCl'); if (!o.serie && cl.length < 3) { z.innerHTML = '<div class="meta">Sans n° de série, écrivez d\'abord le nom du praticien.</div>'; return; }
  b.disabled = true; z.innerHTML = '<div class="meta">Recherche dans les factures…</div>'; const r = await srApi('rc_sr_facture', { n: o.n, client: cl }); b.disabled = false; if (!z.isConnected) return;
  if (!r.ok) { z.innerHTML = '<div class="meta">' + esc(r.message) + '</div>'; return; }
  if (!r.l.length) { z.innerHTML = '<div class="meta">Rien trouvé. Une facture faite aujourd\'hui n\'est lue que la nuit prochaine : vous pouvez remplir à la main.</div>'; return; }
  srVente.trouve = r.l; if (r.l.length === 1 && r.l[0].parSerie) { srPrendre(r.l[0]); z.innerHTML = '<div class="meta">✓ Trouvé par son n° de série.</div>'; return; }
  z.innerHTML = '<div class="meta">Touchez la bonne ligne :</div>' + r.l.map((f, i) => '<button class="btn-light" data-sr="prendre" data-i="' + i + '" style="display:block;width:100%;text-align:left;margin:4px 0"><b>' + esc(f.designation) + '</b>' + (f.quantite > 1 ? ' × ' + Number(f.quantite) : '') + '<div class="meta">' + esc(f.facture) + ' du ' + srFr(f.le) + ' · ' + esc(f.client) + ' · ' + srEur(f.prix) + ' HT' + (f.quantite > 1 ? ' pièce' : '') + '</div></button>').join('');
}
async function srSortir(b) {
  const o = SR.l.find(x => x.n === b.dataset.n), v = srVente, er = document.getElementById('srVE'), cl = srVal('srCl'), cab = (D.cabinets || []).filter(c => c.nom === cl);
  const d = v.retirer ? { n: o.n, motif: srVal('srMf'), le: srVal('srLe') } : { n: o.n, vendu: true, client: cl, cabId: cab.length === 1 ? cab[0].id : '', le: srVal('srLe'), vente: srVal('srPv'), facVente: srVal('srFv'), corriger: !srLa(o) };
  if (v.retirer && !d.motif) { er.textContent = 'Choisissez le motif.'; return; } if (!v.retirer && cl.length < 3) { er.textContent = 'Indiquez à qui il est vendu.'; return; } if (!d.le) { er.textContent = 'Indiquez la date.'; return; }
  b.disabled = true; er.textContent = ''; const r = await srApi('rc_sr_sortir', d); b.disabled = false; if (!r.ok) { er.textContent = r.message; return; }
  if (r.o.motif === 'Saisi par erreur') SR.l = SR.l.filter(x => x.n !== r.o.n); else srMettre(r.o); srVente = null; vueShowroom();
}
// ---------- Bilan de l'année ----------
function srCalcul(an) {
  const d = an + '-01-01', f = an + '-12-31', dans = s => s >= d && s <= f;
  return { stock: SR.l.filter(o => (!o.depuis || o.depuis <= f) && (srLa(o) || o.sortie > f)), entres: SR.l.filter(o => o.depuis && dans(o.depuis)), vendus: SR.l.filter(o => o.statut === 'Vendu' && dans(o.sortie)), retires: SR.l.filter(o => o.statut === 'Retiré' && dans(o.sortie)) };
}
const srTot = (l, k) => l.reduce((s, o) => s + (o[k] || 0), 0);
function srBilan(z) {
  const now = new Date(), cette = now.getFullYear(); if (!srAn) srAn = now.getMonth() < 6 ? cette - 1 : cette;   // en début d'année, c'est le bilan de l'année finie qu'on prépare
  const min = Math.min(cette - 1, ...SR.l.map(o => Number((o.depuis || '').slice(0, 4)) || cette), ...SR.l.map(o => Number((o.sortie || '').slice(0, 4)) || cette)), ans = []; for (let a = cette; a >= min; a--) ans.push(a);
  const B = srCalcul(srAn), sp = B.stock.filter(o => o.achat == null).length, sd = B.stock.filter(o => !o.depuis).length, vp = B.vendus.filter(o => o.vente == null).length, ma = B.vendus.filter(o => o.vente != null && o.achat != null);
  const tu = (t, v, s) => '<div class="card" style="margin:0"><div class="meta">' + t + '</div><b style="font-size:20px;color:var(--navy)">' + v + '</b><div class="meta">' + s + '</div></div>';
  const ta = (t, l, c) => '<div class="sec">' + t + ' (' + l.length + ')</div>' + (l.length ? '<div class="tw"><table><tr>' + c.map(x => '<th>' + x[0] + '</th>').join('') + '</tr>' + l.map(o => '<tr>' + c.map(x => '<td' + (x[2] ? ' style="text-align:right;white-space:nowrap"' : '') + '>' + (esc(x[1](o)) || '<span class="meta">à compléter</span>') + '</td>').join('') + '</tr>').join('') + '</table></div>' : '<div class="vide">Aucun.</div>');
  const ap = ['Matériel', srNom], se = ['N° de série', o => o.serie], de = ['Au showroom depuis', o => srFr(o.depuis)], ac = ['Achat HT', o => srEur(o.achat), 1];
  z.innerHTML = '<div class="toolbar"><select id="srAn">' + ans.map(a => '<option value="' + a + '"' + (a === srAn ? ' selected' : '') + '>Année ' + a + '</option>').join('') + '</select>' + srBtn('excel', '⬇ Fichier Excel pour la compta', '', 'btn') + srBtn('imprimer', '🖨 Imprimer') + '</div><div id="srBi"><h2>Showroom : ' + (srAn === cette ? 'situation ' + srAn + ' à ce jour' : 'bilan au 31/12/' + srAn) + '</h2>' +
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;margin:8px 0">' + tu('En stock ' + (srAn === cette ? 'aujourd\'hui' : 'au 31/12/' + srAn), B.stock.length + ' · ' + srEur(srTot(B.stock, 'achat')), 'prix d\'achat HT' + (sp ? ' · ' + sp + ' sans prix' : '')) + tu('Entrés dans l\'année', B.entres.length + ' · ' + srEur(srTot(B.entres, 'achat')), 'prix d\'achat HT') + tu('Vendus dans l\'année', B.vendus.length + ' · ' + srEur(srTot(B.vendus, 'vente')), 'prix de vente HT' + (vp ? ' · ' + vp + ' sans prix' : '')) + tu('Marge', srEur(srTot(ma, 'vente') - srTot(ma, 'achat')), 'sur ' + ma.length + ' vente' + (ma.length > 1 ? 's' : '') + ' aux deux prix connus') + '</div>' +
    (sd ? '<div class="card" style="background:#FFF9EA">' + sd + ' appareil' + (sd > 1 ? 's' : '') + ' sans date d\'arrivée : compté' + (sd > 1 ? 's' : '') + ' en stock, à vérifier.</div>' : '') +
    ta('En stock', B.stock, [ap, se, de, ['Fournisseur', o => o.fourn], ac]) + ta('Vendus', B.vendus, [ap, se, ['Vendu le', o => srFr(o.sortie)], ['À', o => o.client], ['Facture', o => o.facVente], ac, ['Vente HT', o => srEur(o.vente), 1]]) + ta('Entrés', B.entres, [ap, se, de, ac]) + (B.retires.length ? ta('Retirés sans vente', B.retires, [ap, se, ['Le', o => srFr(o.sortie)], ['Motif', o => o.motif], ac]) : '') + '</div>';
  document.getElementById('srAn').onchange = e => { srAn = Number(e.target.value); srBilan(z); };
}
function srCsv(an) {
  const B = srCalcul(an), c = v => { let s = String(v == null ? '' : v); if (/^[=+\-@]/.test(s)) s = '\'' + s; return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }, n = v => v == null ? '' : String(v).replace('.', ',');
  const L = [['Partie', 'N°', 'Catégorie', 'Marque', 'Modèle', 'N° de série', 'Au showroom depuis le', 'Fournisseur', 'Facture d\'achat', 'Prix d\'achat HT', 'Sorti le', 'Vendu à', 'Facture de vente', 'Prix de vente HT', 'Motif']];
  [['En stock au ' + (an === new Date().getFullYear() ? srFr(srIso(new Date())) : '31/12/' + an), B.stock, 1], ['Vendu en ' + an, B.vendus], ['Retiré en ' + an, B.retires], ['Entré en ' + an, B.entres, 1]].forEach(p => p[1].forEach(o => L.push([p[0], o.n, o.cat, o.marque, o.modele, o.serie, srFr(o.depuis), o.fourn, o.facAchat, n(o.achat)].concat(p[2] ? ['', '', '', '', ''] : [srFr(o.sortie), o.client, o.facVente, n(o.vente), o.motif]))));
  return '\ufeff' + L.map(l => l.map(c).join(';')).join('\r\n');
}
function srImprimer() {
  const w = window.open('', '_blank'); if (!w) { alert('Le navigateur a bloqué la fenêtre d\'impression.'); return; }
  w.document.write('<!DOCTYPE html><meta charset="utf-8"><title>Showroom ' + srAn + '</title><style>body{font:12px Segoe UI,Arial,sans-serif;color:#1F2937;margin:20px}h2{color:#0F2347}.sec{font-weight:700;margin:16px 0 4px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ccd;padding:4px 6px;text-align:left}.card{border:1px solid #ccd;padding:6px 8px}.meta{color:#667}</style><b>Alternative Dentaire</b>' + document.getElementById('srBi').innerHTML);
  w.document.close(); w.focus(); setTimeout(() => w.print(), 300);
}
document.addEventListener('change', async e => {
  const i = e.target.closest && e.target.closest('[data-srph]'); if (!i || !i.files[0]) return; const n = i.dataset.srph, s = i.parentNode.querySelector('span'); s.textContent = 'Envoi…';
  let p; try { p = await reduirePhoto(i.files[0]); } catch (x) { s.textContent = 'Illisible'; return; } await srPhotoEnvoyer(n, p); if (s.isConnected) s.textContent = 'Photo';
});
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('[data-sr]'); if (!b || !SR) return; const a = b.dataset.sr, o = SR.l.find(x => x.n === b.dataset.n);
  if (a === 'plus') { srForm = srForm && !srForm.n ? null : srVide(); srVente = null; vueShowroom(); }
  if (a === 'bilan') { srF = srF === 'bilan' ? 'la' : 'bilan'; srForm = srVente = null; vueShowroom(); }
  if (a === 'filtre') { srF = b.dataset.v; srVente = null; if (srForm && srForm.n) srForm = null; if (srForm) { document.querySelectorAll('#main [data-sr=filtre]').forEach(x => { x.className = x === b ? 'btn' : 'btn-light'; }); srListe(); } else vueShowroom(); }
  if (a === 'fermer') { srForm = null; vueShowroom(); }
  if (a === 'enregistrer') srEnregistrer(b);
  if (a === 'modifier') { srForm = srVide(o); srVente = null; vueShowroom(); }
  if (a === 'vu') { b.disabled = true; const r = await srApi('rc_sr_vu', { n: o.n }); if (!r.ok) { b.disabled = false; alert(r.message); return; } srMettre(r.o); if (!srForm && !srVente) vueShowroom(); else { const c = document.getElementById('sr_' + o.n); if (c) c.outerHTML = srCarte(r.o); } }
  if (a === 'vendre' || a === 'retirer' || a === 'proposer') {
    const f = a === 'proposer' ? srVu[o.n] : null; if (f) { srF = 'la'; srQ = ''; }
    srForm = null; srVente = { n: o.n, retirer: a === 'retirer', client: f ? f.client : o.client || '', le: f ? f.le : o.sortie || srIso(new Date()), prix: f ? f.prix : o.vente, facture: f ? f.facture : o.facVente || '', averif: f && f.averif }; await vueShowroom();
    const c = document.getElementById('sr_' + o.n); if (c) c.scrollIntoView({ block: 'center' });
  }
  if (a === 'annuler') { srVente = null; srListe(); }
  if (a === 'chercher') srChercher(b);
  if (a === 'prendre') srPrendre(srVente.trouve[Number(b.dataset.i)]);
  if (a === 'sortir') srSortir(b);
  if (a === 'remettre' && confirm('Remettre « ' + srNom(o) + ' » au showroom ?' + (o.statut === 'Vendu' ? ' La vente notée sera effacée.' : ''))) { b.disabled = true; const r = await srApi('rc_sr_remettre', { n: o.n }); if (!r.ok) { b.disabled = false; alert(r.message); return; } srMettre(r.o); vueShowroom(); }
  if (a === 'voir') { const x = document.createElement('div'); x.style.cssText = 'position:fixed;inset:0;background:rgba(15,35,71,.85);z-index:80;display:flex;align-items:center;justify-content:center;padding:12px;color:#fff;font-weight:700'; x.textContent = 'Chargement de la photo…'; x.onclick = () => x.remove(); document.body.appendChild(x); const r = await srApi('rc_sr_photo_voir', { n: o.n }); if (r.ok) x.innerHTML = '<img src="data:' + esc(r.mime) + ';base64,' + esc(r.base64) + '" alt="" style="max-width:100%;max-height:100%;border-radius:10px">'; else x.textContent = r.message; }
  if (a === 'imprimer') srImprimer();
  if (a === 'excel') { const u = URL.createObjectURL(new Blob([srCsv(srAn)], { type: 'text/csv;charset=utf-8' })), l = document.createElement('a'); l.href = u; l.download = 'Showroom ' + srAn + '.csv'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
});
