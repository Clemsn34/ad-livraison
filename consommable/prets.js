// Prêts de l'équipe consommable : quoi, à qui, depuis quand (serveur : PretsConso.gs). Chargé par les applis Consommable et Agence.
let PTC = null, pcoForm = null, pcoFiltre = '', pcoVoirFinis = false;
const PCO_TYPES = ['Selle', 'Tabouret', 'Lampe à polymériser', 'Moteur d\'endodontie', 'Localisateur d\'apex', 'Aéropolisseur', 'Loupes', 'Turbine', 'Contre-angle', 'Pièce à main', 'Micromoteur', 'Détartreur', 'Coffret d\'essai', 'Autre'];
const pcoSimple = x => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const pcoIso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const pcoFr = s => s ? s.split('-').reverse().join('/') : '';
const pcoJours = s => { const a = s.split('-').map(Number), n = new Date(); return Math.max(0, Math.round((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - Date.UTC(a[0], a[1] - 1, a[2])) / 86400000)); };
function pcoDepuis(s) {
  if (!s) return 'date inconnue';
  const j = pcoJours(s); if (!j) return 'aujourd\'hui'; if (j === 1) return 'depuis hier'; if (j < 60) return 'depuis ' + j + ' jours';
  const m = Math.floor(j / 30.44); return m < 24 ? 'depuis ' + m + ' mois' : 'depuis ' + Math.floor(m / 12) + ' ans';
}
const pcoNom = x => [x.type, x.article].filter(Boolean).join(' ');

// ---- Lien avec les réparations d'instruments : prêt fait pendant la réparation
async function pcoCharger() { if (PTC) return; try { const d = await api('prets_conso'); if (d.ok) PTC = d; } catch (e) {} }
function pcoReparation(o) {
  if (!PTC) return '';
  const l = PTC.cours.filter(x => x.rep === o.n), rendu = o.statut === 'Retourné au client';
  return l.map(x => '<div style="margin-top:6px"><span class="bdg ' + (rendu ? 'r' : 'o') + '">🔁 ' + (rendu ? 'Prêt à récupérer : ' : 'En prêt chez le client : ') + esc(pcoNom(x)) + ' · ' + pcoDepuis(x.le) + '</span></div>').join('') +
    (rendu || l.length ? '' : '<div style="margin-top:6px"><button class="btn-light" style="padding:5px 11px;font-size:13px" onclick="pcoPreterPour(\'' + esc(o.n) + '\')">🔁 Prêter un instrument pendant la réparation</button></div>');
}
function pcoPreterPour(n) {
  const o = IN.enCours.find(x => x.n === n); if (!o) return;
  pcoForm = Object.assign(pcoVide(), { articles: [{ type: o.type || 'Autre', article: '', serie: '' }], cabinet: o.cabinet, cabId: o.cabId, cabAvant: o.cabinet, rep: o.n }); pcoFiltre = '';
  aller('pretsc');
}

// Dans Dictée, l'écran est dans une zone à lui, sous les boutons
async function vuePretsC() {
  const main = document.getElementById('pcoZone') || document.getElementById('main');
  if (!PTC) { main.innerHTML = '<h2>Prêts</h2><p class="sub">Chargement…</p>'; const d = await api('prets_conso'); if (!d.ok) { main.innerHTML = '<div class="vide">' + esc(d.message) + '</div>'; return; } PTC = d; }
  const f = pcoSimple(pcoFiltre), ok = x => !f || pcoSimple([x.type, x.article, x.serie, x.cabinet, x.praticien, x.par, x.notes].join(' ')).includes(f);
  const cours = PTC.cours.filter(ok).sort((a, b) => (b.retard - a.retard) || (a.le < b.le ? -1 : a.le > b.le ? 1 : 0)), finis = PTC.finis.filter(ok), retard = PTC.cours.filter(x => x.retard).length;
  let h = '<h2>Prêts</h2><p class="sub">Ce qui est prêté par l\'équipe consommable, à qui et depuis quand. Les plus anciens en premier.</p>' +
    '<div class="toolbar"><button class="btn" id="pcoPlus">' + (pcoForm && !pcoForm.n ? 'Fermer' : '+ Nouveau prêt') + '</button><input id="pcoQ" placeholder="Rechercher (cabinet, selle, couleur…)" style="flex:1;min-width:200px" value="' + esc(pcoFiltre) + '">' +
    '<span class="bdg o">' + PTC.cours.length + ' en cours</span>' + (retard ? '<span class="bdg r">' + retard + ' en retard</span>' : '') + '</div>';
  if (pcoForm && !pcoForm.n) h += pcoFormulaire();
  h += '<div class="sec">Prêtés en ce moment (' + cours.length + ')</div>' + (cours.map(pcoCarte).join('') || '<div class="vide">' + (f ? 'Aucun prêt trouvé.' : 'Rien n\'est prêté en ce moment.') + '</div>');
  if (PTC.finis.length) h += '<div class="toolbar" style="margin-top:18px"><button class="btn-light" id="pcoFinis">' + (pcoVoirFinis || f ? '▲' : '▼') + ' Prêts terminés (' + finis.length + ')</button></div>' + (pcoVoirFinis || f ? finis.map(x =>
    '<div class="card row"><div style="flex:1"><b style="color:var(--navy)">' + esc(pcoNom(x)) + '</b> · ' + esc(x.cabinet) + '<div class="meta">Du ' + pcoFr(x.le) + ' au ' + pcoFr(x.fin) + (x.finPar ? ' · noté par ' + esc(x.finPar) : '') + (x.notes ? ' · ' + esc(x.notes) : '') + '</div></div>' +
    '<span class="bdg ' + (x.issue === 'Rendu abîmé' ? 'r' : 'v') + '">' + esc(x.issue) + '</span><button class="btn-light" title="Terminé par erreur : remettre dans les prêts en cours" data-pco="reprendre" data-n="' + esc(x.n) + '">↩</button></div>').join('') : '');
  main.innerHTML = h + datalistCabs() + '<datalist id="pcoArts">' + [...new Set(PTC.cours.concat(PTC.finis).filter(x => !x.agence).map(x => x.article).filter(Boolean))].map(a => '<option value="' + esc(a) + '">').join('') + '</datalist>';
  document.getElementById('pcoPlus').onclick = () => { pcoForm = pcoForm && !pcoForm.n ? null : pcoVide(); vuePretsC(); };
  const q = document.getElementById('pcoQ'); q.oninput = () => { if (pcoForm) pcoLire(); pcoFiltre = q.value; clearTimeout(window.__pco); window.__pco = setTimeout(() => { if (document.getElementById('pcoQ') !== q) return; if (pcoForm) pcoLire(); vuePretsC().then(() => { const z = document.getElementById('pcoQ'); if (z) { z.focus(); z.setSelectionRange(z.value.length, z.value.length); } }); }, 300); };
  const bf = document.getElementById('pcoFinis'); if (bf) bf.onclick = () => { if (pcoForm) pcoLire(); pcoVoirFinis = !pcoVoirFinis; vuePretsC(); };
  main.querySelectorAll('[data-pco]').forEach(b => { b.onclick = () => pcoAction(b); });
  const c = document.getElementById('pcoC'); if (c) { c.oninput = pcoCabInfo; pcoCabInfo(); }
}
function pcoCarte(x) {
  if (pcoForm && pcoForm.n === x.n) return pcoFormulaire();
  const vieux = x.le && pcoJours(x.le) >= 30;
  return '<div class="card" data-pret="' + esc(x.n) + '"' + (x.retard ? ' style="border-color:#C0392B"' : '') + '><div class="row" style="align-items:flex-start;flex-wrap:wrap"><div style="flex:1;min-width:210px"><b style="color:var(--navy);font-size:15px">' + esc(pcoNom(x)) + '</b>' + (x.serie ? '<span class="meta"> · n° ' + esc(x.serie) + '</span>' : '') +
    '<div style="margin-top:4px">Chez <b>' + esc(x.cabinet) + '</b>' + (x.praticien ? ' · ' + esc(x.praticien) : '') + '</div>' +
    '<div style="margin-top:6px"><span class="bdg ' + (x.retard ? 'r' : vieux ? 'o' : 'v') + '">' + pcoDepuis(x.le) + '</span>' + (x.retard ? '<span class="bdg r">retour en retard</span>' : '') + (x.agence ? '<span class="bdg">noté dans l\'Agence</span>' : '') + '</div>' +
    '<div class="meta" style="margin-top:4px">Prêté le ' + pcoFr(x.le) + (x.par ? ' · noté par ' + esc(x.par) : '') + (x.retour ? ' · retour prévu le ' + pcoFr(x.retour) : '') + (x.rep ? ' · pendant la réparation ' + esc(x.rep) : '') + (x.notes ? ' · ' + esc(x.notes) : '') + '</div></div>' +
    '<div class="toolbar" style="margin:0"><button class="btn" data-pco="finir" data-n="' + esc(x.n) + '">Récupéré ✓</button>' + (x.agence ? '' : '<button class="btn-light" data-pco="modifier" data-n="' + esc(x.n) + '">✎ Modifier</button>') + '</div></div></div>';
}
// ---- Formulaire : nouveau prêt (plusieurs articles possibles pour le même cabinet) ou correction
const pcoVide = () => ({ n: '', jeton: Date.now(), articles: [{ type: 'Selle', article: '', serie: '' }], cabinet: '', praticien: '', le: pcoIso(new Date()), retour: '', notes: '' });
function pcoFormulaire() {
  const F = pcoForm;
  return '<div class="card" id="pcoF" style="border-color:var(--gold)"><b style="color:var(--navy)">' + (F.n ? 'Modifier le prêt' : 'Nouveau prêt') + '</b>' + (F.rep ? '<div class="meta">Pendant la réparation ' + esc(F.rep) + '</div>' : '') +
    F.articles.map((a, i) => '<div class="g3" data-art="' + i + '"><div><label>Ce qui est prêté' + (F.articles.length > 1 ? ' (article ' + (i + 1) + ')' : '') + '</label><select data-k="type">' + PCO_TYPES.concat(a.type && PCO_TYPES.indexOf(a.type) < 0 ? [a.type] : []).map(t => '<option' + (t === a.type ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select></div>' +
      '<div><label>Modèle, couleur</label><input data-k="article" list="pcoArts" placeholder="Ex. : Poney noire, taille M" value="' + esc(a.article) + '"></div>' +
      '<div><label>N° de série (facultatif)</label><input data-k="serie" value="' + esc(a.serie) + '"></div></div>').join('') +
    (F.n ? '' : '<div class="toolbar" style="margin:8px 0 0"><button class="btn-light" data-pco="article">+ Un autre article pour le même cabinet</button>' + (F.articles.length > 1 ? '<button class="btn-light" data-pco="moins">Enlever le dernier</button>' : '') + '</div>') +
    '<div class="g2"><div><label>À qui ? (cabinet ou praticien)</label><input id="pcoC" list="cabs" autocomplete="off" placeholder="Tapez le nom" value="' + esc(F.cabinet) + '"><div class="meta" id="pcoCI"></div></div><div><label>Personne à qui c\'est remis (facultatif)</label><input id="pcoP" value="' + esc(F.praticien) + '"></div></div>' +
    '<div class="g2"><div><label>Prêté le</label><input id="pcoL" type="date" max="' + pcoIso(new Date()) + '" value="' + esc(F.le) + '"></div><div><label>Retour prévu (facultatif)</label><input id="pcoR" type="date" value="' + esc(F.retour) + '"></div></div>' +
    '<label>Note (facultatif)</label><input id="pcoN" placeholder="Ex. : essai avant achat" value="' + esc(F.notes) + '"><p class="err" id="pcoE"></p>' +
    '<div class="toolbar"><button class="btn" data-pco="enregistrer">' + (F.n ? 'Enregistrer' : 'Enregistrer le prêt') + '</button><button class="btn-light" data-pco="annuler">Annuler</button>' + (F.n ? '<button class="btn-light" style="margin-left:auto" data-pco="erreur" data-n="' + esc(F.n) + '">🗑 Saisi par erreur</button>' : '') + '</div></div>';
}
function pcoLire() {
  const z = document.getElementById('pcoF'); if (!z || !pcoForm) return;
  const v = id => document.getElementById(id).value.trim();
  pcoForm.articles = [...z.querySelectorAll('[data-art]')].map(l => { const o = {}; l.querySelectorAll('[data-k]').forEach(i => { o[i.dataset.k] = i.value.trim(); }); return o; });
  Object.assign(pcoForm, { cabinet: v('pcoC'), praticien: v('pcoP'), le: v('pcoL'), retour: v('pcoR'), notes: v('pcoN') });
}
const pcoCab = nom => D.cabinets.find(c => pcoSimple(c.nom).trim() === pcoSimple(nom).trim());
function pcoCabInfo() {
  const n = document.getElementById('pcoC').value.trim(), c = n && pcoCab(n);
  document.getElementById('pcoCI').textContent = !n ? '' : c ? '✓ ' + c.id + (c.ville ? ' · ' + c.ville : '') + ' : le prêt apparaîtra aussi sur sa fiche client' : 'Pas trouvé dans la liste : le nom sera gardé tel que vous l\'écrivez.';
}
const pcoRelire = () => { PTC = null; return vuePretsC(); };
async function pcoAction(b) {
  const k = b.dataset.pco, n = b.dataset.n;
  if (k === 'annuler') { pcoForm = null; return vuePretsC(); }
  if (k === 'article' || k === 'moins') { pcoLire(); if (k === 'moins') pcoForm.articles.pop(); else pcoForm.articles.push({ type: pcoForm.articles[pcoForm.articles.length - 1].type, article: '', serie: '' }); return vuePretsC(); }
  if (k === 'modifier') { const x = PTC.cours.find(y => y.n === n); pcoForm = { n, articles: [{ type: x.type, article: x.article, serie: x.serie }], cabinet: x.cabinet, cabId: x.cabId, cabAvant: x.cabinet, praticien: x.praticien, le: x.le, retour: x.retour, notes: x.notes, rep: x.rep }; return vuePretsC(); }
  if (k === 'enregistrer') {
    pcoLire(); const F = pcoForm, err = document.getElementById('pcoE'); err.textContent = '';
    if (F.cabinet.length < 3) { err.textContent = 'Indiquez à qui le matériel est prêté.'; return; }
    if (!F.le) { err.textContent = 'Indiquez la date du prêt.'; return; }
    if (F.articles.some(a => a.type === 'Autre' && !a.article)) { err.textContent = 'Précisez ce qui est prêté.'; return; }
    const c = pcoCab(F.cabinet), t = b.textContent; b.disabled = true; b.textContent = 'Enregistrement…';
    let r; try { r = await api(F.n ? 'pretc_modifier' : 'pretc_nouveau', { n: F.n, jeton: F.jeton, articles: F.articles, cabinet: c ? c.nom : F.cabinet, cabId: c ? c.id : F.cabAvant === F.cabinet ? F.cabId || '' : '', praticien: F.praticien, le: F.le, retour: F.retour, notes: F.notes, rep: F.rep || '' }); }
    catch (e) { r = { ok: false, message: 'Connexion impossible, réessayez.' }; }
    if (!r.ok) { b.disabled = false; b.textContent = t; err.textContent = r.message; return; }
    pcoForm = null; return pcoRelire();
  }
  let op = 'pretc_finir', data;
  if (k === 'finir') {
    const x = PTC.cours.find(y => y.n === n);
    const c = await choisirDans(pcoNom(x) + ' : que devient ce prêt ?', x.agence ? [['OK', '✓ Récupéré en bon état'], ['Réparation à faire', '🔧 Récupéré, réparation à faire'], ['Hors service', '✕ Hors service']]
      : [['Rendu', '✓ Récupéré en bon état'], ['Rendu abîmé', '⚠ Récupéré abîmé'], ['Vendu', '🛒 Gardé par le client (vendu)']], 'Ex. : tache sur l\'assise');
    if (!c) return;
    if (x.agence) { op = 'pret_retour'; data = { n, etat: c.choix, notes: c.note }; } else data = { n, issue: c.choix, note: c.note };
  } else if (k === 'reprendre') data = { n, issue: '' };
  else if (k === 'erreur') { if (!confirm('Retirer ce prêt de la liste ? À utiliser seulement s\'il a été noté par erreur.')) return; data = { n, issue: 'Saisi par erreur' }; }
  else return;
  b.disabled = true;
  let r; try { r = await api(op, data); } catch (e) { r = { ok: false, message: 'Connexion impossible, réessayez.' }; }
  if (!r.ok) { b.disabled = false; alert(r.message); return; }
  if (k === 'erreur') pcoForm = null; else if (pcoForm) pcoLire();
  return pcoRelire();
}
