// ----- Livraison du consommable (demande de Clément, 01/01/2027) : AD Livraison ouverte dans Dictée, sans deuxième code -----
// La page ../livraison/ reste la même appli, seule ou ici ; elle appelle livJeton, livCible et livFermer.
let LIV_CIBLE = '', livAppel = null;
const livAttente = () => { try { return JSON.parse(ls.get('ad_file_attente') || '[]').length; } catch (e) { return 0; } };
const livBouton = c => '<button id="mL" type="button" class="' + (c || '') + (CONSO || livAttente() ? ' liv' : '') + '"><i>🚐</i><span>Livraison</span>' + (livAttente() ? '<small>' + livAttente() + ' en attente d\'envoi</small>' : '') + '</button>';
function livCible() { const c = LIV_CIBLE; LIV_CIBLE = ''; return c; }
/** Connexion à AD Livraison : donnée par le serveur de Dictée à la personne déjà connectée, gardée jusqu'à son échéance */
function livJeton(neuf) {
  let j = null; try { j = JSON.parse(ls.get('dict_liv_j') || 'null'); } catch (e) {}
  if (!neuf && j && j.moi === MOI && j.fin > Date.now() + 5 * 60000) return Promise.resolve(j);
  if (!livAppel) livAppel = (async () => {
    let r; try { r = await api('liv_ouvrir'); } catch (e) { if (e.message !== 'code') throw { reseau: true }; if (livVisible()) { livFermer(); ecranCode('Session expirée : entrez à nouveau votre code.'); } throw 'Session de Dictée à rouvrir : entrez votre code.'; }
    if (!r.ok) throw r.message || 'Connexion impossible.';
    j = { jeton: r.jeton, nom: r.nom, fin: Date.now() + r.duree * 1000, moi: MOI }; ls.set('dict_liv_j', JSON.stringify(j)); return j;
  })().finally(() => { livAppel = null; });
  return livAppel;
}
const livVisible = () => !!$('livZ') && !$('livZ').hidden;
function livPage() {
  const f = document.createElement('iframe'); f.id = 'livZ'; f.title = 'Livraison'; f.allow = 'camera'; f.hidden = true; f.src = '../livraison/'; document.body.appendChild(f); return f;
}
function livOuvrir(client) {
  arreter(); const f = $('livZ'); LIV_CIBLE = client || '';
  if (!f) livPage().hidden = false; else { f.hidden = false; if (f.contentWindow.arriver) f.contentWindow.arriver(livCible()); }
  document.body.style.overflow = 'hidden'; history.pushState({ liv: 1 }, '');
}
function livFermer() { if (livVisible()) history.back(); }
// Bouton « retour » du téléphone : un écran en arrière dans la livraison, puis Dictée
addEventListener('popstate', () => {
  if (!livVisible()) { retourAccueil(); return; } const w = $('livZ').contentWindow;
  if (w.reculer && w.reculer()) { history.pushState({ liv: 1 }, ''); return; }
  $('livZ').hidden = true; document.body.style.overflow = ''; if ($('mL')) { $('mL').outerHTML = livBouton($('mL').classList.contains('l') ? 'l' : ''); livBrancher(); }
});
function livBrancher() { if ($('mL')) $('mL').onclick = () => livOuvrir(''); }
// Livraison signée là où ça ne capte pas : envoyée dès l'ouverture de Dictée, sans rouvrir l'écran
if (LIV_OK && livAttente()) setTimeout(() => { if (!$('livZ')) livPage(); }, 1500);

// ----- Prêts de l'équipe consommable (selles…) : même écran que dans leur appli (../consommable/prets.js), avec le micro -----
const zonePretC = () => '<label>Ce que vous avez dicté</label><textarea id="ptx" style="min-height:64px" placeholder="Ex. : Dr Marty, une selle noire"></textarea><div id="pcoZone" class="sav"><p class="etat">Chargement des prêts…</p></div>';
const datalistCabs = () => '<datalist id="cabs">' + D.cabinets.map(c => '<option value="' + esc(c.nom) + '">' + esc(c.id + (c.ville ? ' · ' + c.ville : '')) + '</option>').join('') + '</datalist>';
async function initPretC() {
  PTC = null; pcoForm = null; $('ptx').oninput = dicterPretC;
  if (PRE_CAB) { pcoForm = Object.assign(pcoVide(), { cabinet: PRE_CAB }); PRE_CAB = ''; }
  try { await vuePretsC(); } catch (e) { if (e.message === 'code') ecranCode('Session expirée : entrez à nouveau votre code.'); else if ($('pcoZone')) $('pcoZone').innerHTML = '<div class="vide">Prêts indisponibles (pas de réseau).</div>'; }
}
/** « Dr Marty, une selle noire taille M » : cabinet, type et modèle posés dans le formulaire, à vérifier avant d'enregistrer */
function dicterPretC() {
  if (!PTC || !$('ptx') || pcoForm && pcoForm.n) return; const t = $('ptx').value.trim(); if (!t) return;
  const d = decouper(t), dit = norm(d.titre), type = PCO_TYPES.slice(0, -1).find(x => dit.includes(norm(x))) || 'Autre';
  const reste = d.titre.trim().replace(/^(on lui |je lui |on |j'ai |a |ai )*(prête|prete|prêté|pret|prêt)?\s*(de |d'|du )?(un |une |des |le |la )?/i, '');
  const nu = type === 'Autre' ? reste : reste.replace(new RegExp('^' + type.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[a-z]/gi, c => ({ e: '[eéèê]', a: '[aàâ]', o: '[oô]' })[c.toLowerCase()] || c) + 's?\\s*', 'i'), '');
  if (pcoForm) pcoLire(); else pcoForm = pcoVide();
  Object.assign(pcoForm.articles[0], { type, article: nu.trim() }); if (d.cabinet) pcoForm.cabinet = d.cabinet; vuePretsC();
}
function choisirDans(titre, choix, note) {
  return new Promise(fin => {
    const b = document.createElement('div'); b.className = 'sav'; b.style.cssText = 'position:fixed;inset:0;background:rgba(15,35,71,.45);z-index:70;display:flex;align-items:center;justify-content:center;padding:16px';
    b.innerHTML = '<div class="card" style="max-width:420px;width:100%;margin:0"><b style="color:var(--navy);font-size:17px">' + esc(titre) + '</b>' + choix.map(c => '<button class="btn-light" style="display:block;width:100%;margin:8px 0;text-align:left" data-c="' + esc(c[0]) + '">' + esc(c[1]) + '</button>').join('') +
      (note ? '<label>Remarque (facultatif)</label><input id="chN" placeholder="' + esc(note) + '">' : '') + '<button class="btn-light" data-c="" style="margin-top:10px">Annuler</button></div>';
    document.body.appendChild(b); b.onclick = e => { const x = e.target.closest('[data-c]'); if (!x) return; const n = $('chN'), v = x.dataset.c; b.remove(); fin(v ? { choix: v, note: n ? n.value.trim() : '' } : null); };
  });
}
