// Matériel lu sur toutes les factures Extrabat : à qui est ce n° de série, sous garantie ou pas (serveur : Recensement.gs).
// Chargé par les applis Agence (nos factures) et Consommable (les leurs) : chacune voit son magasin.
const RC_MAG = APP === 'conso' ? 'C' : 'M';
let RCL = {}, rcFiche = null, rcQ = '', rcTour = 0;
const rcMin = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, '0').replace(/I/g, '1');

function rcBadge(g) {
  if (!g) return '';
  if (g.averif) return '<span class="bdg o" title="La facture ne permet pas de trancher">Garantie à vérifier sur la facture : ' + esc(g.averif) + '</span>';
  if (g.etat === 'inconnue') return '<span class="bdg o" title="Ni la facture ni la feuille « Garanties » ne donnent la durée">Garantie : durée inconnue</span>';
  return '<span class="bdg ' + (g.etat === 'oui' ? 'v">✓ Sous garantie jusqu\'au ' : 'r">Hors garantie depuis le ') + esc(g.fin) + '</span>' + (g.depuis === 'facture' ? '<span class="meta">compté depuis la facture</span>' : '');
}
function rcLigne(o, avecClient) {
  const k = 'r' + (Object.keys(RCL).length + 1); RCL[k] = o;
  const b = (a, t) => '<button class="btn-light" data-rc="' + a + '" data-k="' + k + '">' + t + '</button>';
  const serie = o.trouve && rcMin(o.trouve) !== rcMin(o.serie) ? o.trouve : o.serie, aussi = [o.serie].concat((o.autres || []).map(x => x.s)).filter(s => s && s !== serie);
  let h = '<div class="card rcL" style="padding:9px 12px"><div class="row" style="flex-wrap:wrap;align-items:flex-start"><div style="flex:1;min-width:230px">';
  if (avecClient) h += '<b style="color:var(--navy);font-size:15px">👤 ' + esc(o.cabinet || o.client || 'Client inconnu') + '</b>' + (o.ville ? ' <span class="meta">' + esc(o.ville) + '</span>' : '') + '<br>';
  h += '<b>' + esc(o.designation) + '</b>' + (o.quantite > 1 ? ' × ' + Number(o.quantite) : '') + '<div class="meta">' + (serie ? 'N° ' + esc(serie) : 'N° de série non écrit sur la facture') + (aussi.length ? ' (aussi ' + esc(aussi.join(', ')) + ')' : '') +
    (o.facture ? ' · ' + esc(o.facture) + (o.le ? ' du ' + esc(o.le) : '') : '') + (o.installe ? ' · installé le ' + esc(o.installe) : '') + '</div><div style="margin-top:4px">' +
    (o.pret ? '<span class="bdg o">Parc de prêt, à nous</span>' : o.reparation ? '<span class="bdg">Réparation facturée</span>' : rcBadge(o.garantie)) +
    (o.main ? '<span class="bdg">Noté à la main</span>' : '') + (o.douteux ? '<span class="bdg o" title="Ce n° n\'a pas la longueur habituelle de la marque">N° à vérifier</span>' : '') + (!serie && !o.main ? '<span class="bdg o">N° à compléter</span>' : '') +
    (o.transfere ? '<span class="bdg t">Vendu par le consommable, SAV chez nous</span>' : '') + (o.passe && !o.transfere ? '<span class="bdg t">SAV passé au matériel</span>' : '') +
    (o.autreMagasin ? '<span class="bdg t">' + (o.conso ? 'Vendu par le consommable, SAV chez elles' : 'Vendu par le matériel') + '</span>' : '') +
    (o.incertain ? '<span class="bdg o">Fiche matériel à confirmer</span>' : '') + '</div></div>';
  const ici = !o.autreMagasin && !o.main && !o.pret;
  h += (avecClient && !o.pret && !o.autreMagasin && !(o.transfere && !o.cabId) ? b('ouvrir', '🧰 Tout son matériel') : '') + (ici && !o.reparation ? b('corriger', serie ? '✏️ Corriger le n°' : '✏️ Ajouter le n°') : '') + (ici && !avecClient ? b('masquer', 'Plus chez lui') : '');
  return h + '</div></div>';
}
function rcListe(l, avecClient) {
  const app = l.filter(o => !o.piece && !o.reparation), rep = l.filter(o => o.reparation), pc = l.filter(o => o.piece && !o.reparation), plie = (t, x) => x.length ? '<details style="margin:6px 0"><summary style="cursor:pointer;color:var(--navy);font-weight:700">' + t + ' (' + x.length + ')</summary>' + x.map(o => rcLigne(o, avecClient)).join('') + '</details>' : '';
  return app.map(o => rcLigne(o, avecClient)).join('') + plie('Réparations facturées', rep) + plie('Pièces et accessoires avec un n°', pc);
}
const rcSuite = e => e && !e.fini ? '<div class="meta">Lecture des factures en cours : elle remonte dans le temps, année par année (' + esc(e.reste) + '). Un appareil plus ancien peut encore manquer.</div>' : '';

// Recherche générale : le propriétaire du n° de série en premier
async function rcRecherche() {
  const q = RQ.trim(), main = document.getElementById('main'), t = ++rcTour; if (rcMin(q).length < 3) return;
  const z = document.createElement('div'); z.id = 'rcRes'; z.innerHTML = '<p class="sub">Recherche dans les factures…</p>'; const h2 = main.querySelector('h2'); if (!h2) return; h2.after(z);
  const r = await api('rc_chercher', { q, magasin: RC_MAG }); if (t !== rcTour || onglet !== 'recherche' || !z.isConnected) return;
  if (!r.ok) { z.innerHTML = ''; return; }
  RCL = {}; z.innerHTML = rcResultat(r); const v = main.querySelector('.vide'); if (v && r.l.length) v.remove();
}
function rcResultat(r) {
  const exact = r.l.length && r.l.every(o => o.exact);
  return (r.l.length ? '<div class="sec">' + (exact ? '🔎 Ce n° de série appartient à' : '🧰 Matériel chez les clients (' + r.total + ')') + '</div>' + (exact ? r.l.map(o => rcLigne(o, true)).join('') : rcListe(r.l, true)) + (r.total > r.l.length ? '<div class="meta">Les ' + r.l.length + ' plus récents sont affichés. Précisez la recherche.</div>' : '') : '') + rcSuite(r.etat);
}

// Écran « Matériel installé » de l'Agence : garantie sur chaque appareil, puis ce que disent les factures
async function rcParc(force) {
  const z = document.getElementById('rcParc'); if (!z || !PE) return; const p = PE;
  if (!p.rc || force) { z.innerHTML = '<p class="sub">Lecture de ses factures…</p>'; const r = await api('rc_cabinet', { cabId: p.cabId || '', cabinet: p.cabinet, magasin: RC_MAG, fiche: p.rcFiche || '' }); if (PE !== p) return; p.rc = r; }
  const r = p.rc, y = document.getElementById('rcParc'); if (!y) return;
  if (!r.ok) { y.innerHTML = '<div class="meta">' + esc(r.message) + '</div>'; return; }
  document.querySelectorAll('.rcg').forEach(s => { const g = r.parc[s.dataset.n]; if (g) s.innerHTML = rcBadge(g); });
  const deja = {}; p.parc.forEach(a => { deja[rcMin(a.serie)] = 1; }); delete deja[''];
  RCL = {}; y.innerHTML = rcCorps(r, r.l.filter(o => !o.serie || !deja[rcMin(o.serie)]), 'Aussi trouvé sur ses factures');
}
function rcCorps(r, l, titre) {
  let h = '<div class="sec">' + titre + ' (' + l.filter(o => !o.piece && !o.reparation).length + ')</div>';
  if (!r.relie) h += '<div class="card" style="background:#FFF9EA"><b>Quelle est sa fiche dans Extrabat ?</b><div class="toolbar" style="flex-wrap:wrap;margin-top:6px">' + (r.proches.map(f => '<button class="btn-light" data-rc="fiche" data-id="' + esc(f.id) + '">' + esc(f.nom) + (f.ville ? ' · ' + esc(f.ville) : '') + '</button>').join('') || '<span class="meta">Aucune facture de matériel trouvée à ce nom.</span>') + '</div></div>';
  h += (r.aConfirmer || []).map(a => '<div class="card" style="background:#FFF9EA"><b>Est-ce le même praticien : ' + esc(a.nom) + (a.ville ? ', ' + esc(a.ville) : '') + ' ?</b><div class="meta">Le consommable lui a vendu ' + a.n + ' instrument' + (a.n > 1 ? 's' : '') + ' dont la garantie est finie (' + esc(a.ex) + ').</div><div class="toolbar" style="margin-top:6px"><button class="btn" data-rc="pont" data-oui="1" data-id="' + esc(a.fiche) + '">Oui, c\'est lui</button><button class="btn-light" data-rc="pont" data-id="' + esc(a.fiche) + '">Non</button></div></div>').join('');
  return h + (l.length ? rcListe(l, false) : r.relie ? '<div class="vide">Rien d\'autre sur ses factures.</div>' : '') + rcSuite(r.etat);
}
// Tout le matériel d'un client, lu sur ses factures
async function rcVoir(o, recharger) {
  rcFiche = o; let box = document.getElementById('rcBox');
  if (!box) { box = document.createElement('div'); box.id = 'rcBox'; box.style.cssText = 'position:fixed;inset:0;background:rgba(15,35,71,.45);z-index:60;overflow:auto;padding:16px 10px'; document.body.appendChild(box); }
  const tete = '<div class="card" style="max-width:1000px;margin:0 auto"><div class="row"><h2 style="margin:0;flex:1">🧰 ' + esc(o.cabinet) + '</h2><button class="btn-light" data-rc="fermer">Fermer</button></div>';
  if (!recharger) box.innerHTML = tete + '<p class="sub">Lecture de ses factures…</p></div>';
  const r = await api('rc_cabinet', { cabId: o.cabId || '', cabinet: o.cabinet, magasin: RC_MAG, fiche: o.fiche || '' }); if (rcFiche !== o) return;
  if (!r.ok) { box.innerHTML = tete + '<p class="err">' + esc(r.message) + '</p></div>'; return; }
  RCL = {}; const n = e => r.l.filter(x => !x.piece && x.garantie && x.garantie.etat === e).length;
  box.innerHTML = tete + '<div style="margin:6px 0"><span class="bdg v">' + n('oui') + ' sous garantie</span><span class="bdg r">' + n('non') + ' hors garantie</span><span class="bdg o">' + n('inconnue') + ' durée inconnue</span></div>' + rcCorps(r, r.l, 'Matériel lu sur ses factures') + '</div>';
}
// Onglet « Matériel clients » du Consommable
function vueMatClients() {
  document.getElementById('main').innerHTML = '<h2>Matériel chez les clients</h2><p class="sub">Tout ce que vous avez vendu, lu sur vos factures : tapez un n° de série, un client, une ville ou un appareil. Sous garantie, le SAV est chez vous. Quand la garantie est finie, l\'instrument passe tout seul chez Alternative Dentaire.</p>' +
    '<div class="toolbar"><input id="rcQ" placeholder="N° de série, client, appareil…" style="flex:1;min-width:200px" value="' + esc(rcQ) + '"></div><div id="rcMC"></div>';
  document.getElementById('rcQ').addEventListener('input', e => { rcQ = e.target.value; clearTimeout(window.__rcq); window.__rcq = setTimeout(rcMatChercher, 400); }); rcMatChercher();
}
async function rcMatChercher() {
  const z = document.getElementById('rcMC'), t = ++rcTour; if (!z) return; if (rcMin(rcQ).length < 3) { z.innerHTML = '<div class="vide">Tapez au moins 3 caractères.</div>'; return; }
  z.innerHTML = '<p class="sub">Recherche…</p>'; const r = await api('rc_chercher', { q: rcQ.trim(), magasin: RC_MAG }); if (t !== rcTour || !z.isConnected) return;
  RCL = {}; z.innerHTML = r.ok ? (r.l.length ? '' : '<div class="vide">Rien trouvé sur vos factures.</div>') + rcResultat(r) : '<div class="vide">' + esc(r.message) + '</div>';
}
const rcRafraichir = () => document.getElementById('rcBox') ? rcVoir(rcFiche, true) : PE ? rcParc(true) : onglet === 'recherche' ? (document.getElementById('rcRes') || { remove() {} }).remove() || rcRecherche() : rcMatChercher();

async function rcCorriger(o) {
  const n = prompt('N° de série lu sur la plaque de l\'appareil :\n' + o.designation, o.serie || ''); if (n === null || !n.trim() || n.trim() === o.serie) return;
  const d = { cle: o.cle, cabId: o.cabId || '', cabinet: o.cabinet || o.client, appareil: o.designation, ancien: o.serie || '', nouveau: n.trim(), facture: o.facture };
  let r = await api('serie_corriger', d); if (r.doublon) { if (!confirm(r.message)) return; r = await api('serie_corriger', Object.assign({ force: true }, d)); }
  if (!r.ok) { alert(r.message); return; } rcRafraichir();
}
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('[data-rc]'); if (!b) return; const a = b.dataset.rc, o = RCL[b.dataset.k];
  if (a === 'fermer') { document.getElementById('rcBox').remove(); rcFiche = null; return; }
  if (a === 'ouvrir') { if (RC_MAG === 'M' && o.cabId) ouvrirParc({ cabId: o.cabId, cabinet: o.cabinet || o.client }); else rcVoir({ cabId: '', cabinet: o.client, fiche: o.fiche }); return; }
  if (a === 'corriger') { rcCorriger(o); return; }
  const enBoite = !!document.getElementById('rcBox');
  if (a === 'fiche') { if (enBoite) rcVoir(Object.assign({}, rcFiche, { fiche: b.dataset.id })); else { PE.rcFiche = b.dataset.id; rcParc(true); } return; }
  if (a === 'masquer' && !confirm('Retirer « ' + o.designation + ' » de la liste de ce client ? La facture ne change pas.')) return;
  b.disabled = true;
  const r = a === 'pont' ? await api('rc_pont', { conso: b.dataset.id, mat: enBoite ? rcFiche.fiche : PE.rc.moi, oui: !!b.dataset.oui }) : await api('rc_masquer', { cle: o.cle, libelle: o.designation + ' · ' + o.client });
  if (!r.ok) { b.disabled = false; alert(r.message); return; } rcRafraichir();
});
