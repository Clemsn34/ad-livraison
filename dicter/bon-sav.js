// ----- Bon d'intervention fait chez le client, à partir du rendez-vous SAV d'Extrabat -----
// Même formulaire que le devis SAV (devis-sav.js, DS.bon = ce qui est propre au bon), gardé à part sur le téléphone.
// Le serveur (BonInter.gs) écrit le rapport dans le rendez-vous, crée le bon de livraison et range le PDF signé.
const bsNouveau = () => Object.assign(dsNouveau(), { bon: { rdv: null, aucune: false, vues: '', devis: '', cmd: null, cmdNon: false, nom: '', envoyer: false, mot: '', defaut: '', photos: [], sig: '', sigR: 0, sigDe: '' } });
const bsJour = d => d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
let bsJ = '', bsRdvs = null, bsProposes = null, bsCmds = null, bsEssai = '';
const zoneBonSav = () => zoneDevisSav().replace('+ Nouveau devis', '+ Nouveau bon').replace('📋 Mes devis', '📋 Bons faits');
function initBonSav() {
  if (!DS.bon) { try { DS = JSON.parse(ls.get('dict_bon') || 'null'); } catch (e) { DS = null; } if (!DS || !DS.demande || !DS.bon || !Array.isArray(DS.apps)) DS = bsNouveau(); dsVu = null; }
  $('dsOng').onclick = e => { const b = e.target.closest('button'); if (!b) return; document.querySelectorAll('#dsOng button').forEach(x => x.classList.toggle('on', x === b)); $('err').textContent = ''; $('ok').innerHTML = ''; b.dataset.v === 'l' ? bsListe() : dsForm(); };
  bsJ = bsJour(new Date()); bsRdvs = null; dsForm(); dsArticles();
}
// Libellés du formulaire quand il sert au bon
function bsTextes(B) {
  B.cab = '<label>1. Rendez-vous SAV</label><div id="bsR"></div>' + B.cab.replace('1. Cabinet', 'Cabinet') + '<div id="bsD"></div>';
  B.app += '<div id="bsP"></div>'; B.desc = '<label>3. Panne ou défaut, en quelques mots</label><input id="bsF" maxlength="60" autocomplete="off" value="' + esc(DS.bon.defaut || '') + '" placeholder="Ex. : un cordon qui fuit"><div class="dern">Sert au titre, toujours écrit pareil : « SAV sur fauteuil Belmont TB Compass n° 12345 (Dr Marty, fauteuil bleu) pour un cordon qui fuit ».</div>' + B.desc.replace(/<label>.*?<\/label>/, '<label>4. Rapport d\'intervention (dictez avec le micro)</label>').replace(/placeholder="[^"]*"/, 'placeholder="Ex. : électrovanne d\'eau remplacée, essais faits, fauteuil remis en service"');
  B.pie = '<label>5. Quelles pièces avez-vous posées ?</label>'; B.cher += '<div id="bsA"></div>';
  B.mo = B.mo.replace('5. Main-d\'œuvre', '6. Temps passé'); B.dep = B.dep.replace('6. ', '7. '); B.fin = '<label>8. Photo de l\'intervention terminée (obligatoire)</label><div id="bsPh"></div>' + '<label>9. Un mot pour Bruno avant la facturation ? (facultatif)</label><textarea id="bsB" style="min-height:64px" maxlength="500" placeholder="Ex. : pièce sous garantie, ne pas facturer le déplacement">' + esc(DS.bon.mot || '') + '</textarea><div class="dern">Bruno reçoit une tâche avec ce mot. Le client ne le voit pas, ni à la signature, ni sur le bon signé.</div>' + B.fin.replace('Voir le devis', 'Vérifier et faire signer');
}
function bsForm() { bsVoile(false); $('dsH').style.minWidth = '64px'; bsRdv(); bsAucune(); bsPhotos(); if (!bsRdvs) bsChargerRdv(); if (DS.cabId && DS.c) bsDevis(); $('bsF').oninput = () => { DS.bon.defaut = $('bsF').value; dsChange(); }; $('bsB').oninput = () => { DS.bon.mot = $('bsB').value; dsChange(); }; }
async function bsChargerRdv() {
  const j = bsJ; bsRdvs = null; bsRdv();
  try { const r = await dsApi('bi_rdv', { jour: j }); if (bsJ !== j) return; bsRdvs = r.rdv; bsEssai = r.essai || ''; } catch (e) { if (bsJ !== j) return; bsRdvs = false; dsErreur(e); }
  bsRdv();
}
function bsRdv() {
  const z = $('bsR'); if (!z) return; const r = DS.bon.rdv;
  if (r) {
    z.innerHTML = '<div class="pj-salle"><div style="display:flex;gap:8px;align-items:flex-start"><span style="flex:1"><b style="color:var(--navy)">' + esc(r.heure + ' · ' + r.client) + '</b><br><small class="dern">' + esc([r.le, r.titre, r.adresse].filter(Boolean).join(' · ')) + '</small></span><button class="ret" id="bsC" style="border-color:var(--navy);color:var(--navy)">Changer</button></div>' + (r.instruction ? '<div style="font-size:14.5px;margin-top:6px;white-space:pre-line"><b>Consigne :</b> ' + esc(r.instruction) + '</div>' : '') + '</div>';
    $('bsC').onclick = () => { if (!confirm('Changer de rendez-vous ? Ce qui est saisi pour ce bon sera effacé.')) return; DS = bsNouveau(); dsChange(); dsForm(); }; return;
  }
  const d = new Date(bsJ + 'T12:00:00'), nom = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  z.innerHTML = '<div style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><button class="ret" data-j="-1" aria-label="Jour précédent" style="border-color:var(--navy);color:var(--navy)">‹</button><b style="flex:1;text-align:center;color:var(--navy)">' + (bsJ === bsJour(new Date()) ? 'Aujourd\'hui, ' : '') + esc(nom) + '</b><button class="ret" data-j="1" aria-label="Jour suivant" style="border-color:var(--navy);color:var(--navy)">›</button></div>' +
    (bsRdvs === null ? '<div class="etat">Lecture des rendez-vous SAV…</div>' : !bsRdvs ? '<button class="ret" id="bsRe">↻ Relire les rendez-vous</button>' : !bsRdvs.length ? '<div class="dern">Aucun rendez-vous SAV ce jour-là dans Extrabat. Sans rendez-vous, choisissez directement le cabinet.</div>' :
      bsRdvs.map((x, i) => '<button class="ret" data-r="' + i + '"' + (x.bon ? ' disabled' : '') + ' style="display:block;width:100%;text-align:left;margin-bottom:6px;border-color:var(--line);color:var(--text);font-weight:500' + (x.bon ? ';opacity:.6' : '') + '"><b style="color:var(--navy)">' + esc(x.heure + ' · ' + x.client) + '</b><br><small>' + esc([x.titre, x.adresse].filter(Boolean).join(' · ')) + '</small>' + (x.bon ? '<br><small style="color:var(--ok);font-weight:700">✓ Bon ' + esc(x.bon) + '</small>' : '') + '</button>').join('')) +
    (bsEssai ? '<div class="dern" style="color:#8A5A00"><b>Essai :</b> les rendez-vous de tous les clients se consultent, mais un bon ne se crée que sur ta fiche.</div>' : '');
  z.querySelectorAll('[data-j]').forEach(b => b.onclick = () => { d.setDate(d.getDate() + Number(b.dataset.j)); bsJ = bsJour(d); $('err').textContent = ''; bsChargerRdv(); });
  z.querySelectorAll('[data-r]').forEach(b => b.onclick = () => bsPrendre(bsRdvs[+b.dataset.r], nom));
  if ($('bsRe')) $('bsRe').onclick = () => { $('err').textContent = ''; bsChargerRdv(); };
}
// Le rendez-vous choisi remplit le cabinet, et reprend le rapport déjà écrit dans Extrabat s'il y en a un
function bsPrendre(x, le) {
  if ((DS.desc || DS.pieces.length || DS.apps.length) && !confirm('Commencer le bon de ce rendez-vous ? Ce qui est déjà saisi sera effacé.')) return;
  DS = bsNouveau(); DS.bon.rdv = { id: x.id, heure: x.heure, client: x.client, titre: x.titre, adresse: x.adresse, instruction: x.instruction, le }; DS.bon.vues = DS.desc = x.rapport || ''; dsChange(); dsForm();
  const c = x.cabId && D && D.cabinets ? D.cabinets.find(y => y.id === x.cabId) : null; $('dsCab').value = c ? c.nom : x.client;
  if (x.cabId) dsChoisir(c ? c.nom : x.client, x.cabId); else dsChoisir(x.client);
}
// Commande de l'agence en cours, sinon devis validé : pièces, temps et déplacement se reprennent d'un geste
async function bsDevis() {
  const id = DS.cabId, z = $('bsD'); bsProposes = bsCmds = null; if (!z || !id || DS.bon.devis || DS.bon.cmd) { bsMontrerDevis(); return; }
  try { const r = await dsApi('bi_devis', { cabId: id }); if (DS.bon && DS.cabId === id) { bsProposes = r.devis; bsCmds = r.commandes || []; bsMontrerDevis(); } } catch (e) {}
}
const bsQuoi = l => l.map(p => (p.q > 1 ? p.q + ' × ' : '') + p.lib).join(', ');
function bsMontrerDevis() {
  const z = $('bsD'), n = DS.bon; if (!z || !n) return; const large = 'style="display:block;width:100%;text-align:left;margin-top:6px"', petit = t => '<br><small style="font-weight:500;color:var(--muted)">' + esc(t) + '</small>';
  if (n.cmd) {
    z.innerHTML = '<div class="ok" style="display:flex;gap:8px;align-items:flex-start"><span style="flex:1">Pièces reprises de la commande ' + esc(n.cmd.code) + '. Retirez ce qui n\'est pas posé, ajoutez le reste : Bruno saura quoi corriger.</span><button class="ret" id="bsCx" style="border-color:var(--navy);color:var(--navy)">Changer</button></div>';
    $('bsCx').onclick = () => { if (!confirm('Ne plus utiliser cette commande ? Ses pièces seront retirées du bon.')) return; n.cmd = null; DS.pieces = []; DS.heures = 0; dsChange(); dsForm(); }; return;
  }
  if (n.devis) { z.innerHTML = '<div class="ok">Pièces reprises du devis ' + esc(n.devis) + '. Corrigez ce qui a changé sur place.</div>'; return; }
  const cs = bsCmds || [];
  z.innerHTML = (cs.length ? '<div style="font-weight:700;color:var(--navy);margin-top:10px">Commande en cours pour ce cabinet : est-ce cette intervention ?</div>' + cs.map((c, i) => '<button class="ret" data-c="' + i + '" ' + large + '><b>' + esc(c.titre || 'Commande ' + c.code) + '</b>' + petit(c.code + ' du ' + c.le + (c.bon ? ' · déjà utilisée pour le bon ' + c.bon : '')) + (c.pieces.length ? petit(bsQuoi(c.pieces)) : '') + '</button>').join('') + '<div class="chips" style="margin-top:6px"><button id="bsCn" class="' + (n.cmdNon ? 'on' : '') + '">' + (n.cmdNon ? '✓ ' : '') + 'Aucune de ces commandes</button></div>' : '') +
    (bsProposes || []).map((d, i) => '<button class="ret" data-d="' + i + '" ' + large + '><b>Reprendre le devis ' + esc(d.n) + '</b>' + petit('Validé le ' + d.le + ' · ' + (bsQuoi(d.pieces) || d.description)) + '</button>').join('');
  if ($('bsCn')) $('bsCn').onclick = () => { n.cmdNon = !n.cmdNon; $('err').textContent = ''; dsChange(); bsMontrerDevis(); };
  z.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
    const c = cs[+b.dataset.c]; if (DS.pieces.length && !confirm('Remplacer les pièces déjà saisies par celles de la commande ?')) return;
    n.cmd = { id: c.id, code: c.code }; n.cmdNon = n.aucune = false; DS.pieces = c.pieces.map(p => ({ id: p.id, ref: p.ref, lib: p.lib, prix: p.prix, ttc: String(p.ttc), q: p.q, a: DS.pa || '' })); DS.heures = c.heures; if (c.zone) DS.zone = c.zone; $('err').textContent = ''; dsChange(); dsForm();
  });
  z.querySelectorAll('[data-d]').forEach(b => b.onclick = () => {
    const d = bsProposes[+b.dataset.d]; if ((DS.pieces.length || DS.apps.length) && !confirm('Remplacer les appareils et les pièces déjà saisis par ceux du devis ?')) return;
    DS.apps = d.appareils.filter(a => dsSerieOk(a.serie)).map(a => Object.assign({ k: dsId() }, a)); DS.ed = null; DS.pa = DS.apps[0] ? DS.apps[0].k : '';
    const lu = d.appareils.map(a => { const x = DS.apps.find(y => y.serie === a.serie && y.marque === a.marque); return x ? x.k : ''; });
    DS.pieces = d.pieces.map(p => ({ id: p.id, ref: p.ref, lib: p.lib, prix: p.prix, ttc: String(p.ttc), q: p.q, a: lu[p.app] || DS.pa })); DS.heures = d.heures; if (d.zone) DS.zone = d.zone; n.aucune = false; n.devis = d.n; dsChange(); dsForm();
  });
}
// Docteur, salle ou couleur : repris dans le titre, et gardé avec l'appareil s'il n'avait pas encore de repère
function bsReperes() {
  const z = $('bsP'); if (!z) return;
  z.innerHTML = DS.apps.map((a, i) => '<label>Docteur, salle ou couleur' + (DS.apps.length > 1 ? ' : ' + esc(a.marque + ' ' + a.modele) : '') + ' (facultatif)</label><input data-rp="' + i + '" maxlength="60" autocomplete="off" value="' + esc(a.salle || '') + '" placeholder="Ex. : Dr Marty, fauteuil bleu" style="margin:8px 0">').join('');
  z.querySelectorAll('[data-rp]').forEach(x => x.oninput = () => { DS.apps[+x.dataset.rp].salle = x.value.trim(); dsChange(); });
}
// Photo du travail fini, prise avant de partir : 1 à 4, jointes au bon signé. Réduites sur le téléphone. d = image, r = hauteur / largeur
function bsPhotos() {
  const z = $('bsPh'); if (!z) return; const l = DS.bon.photos = DS.bon.photos || [], bt = 'style="border-color:var(--navy);color:var(--navy)"';
  z.innerHTML = (l.length ? '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px">' + l.map((p, i) => '<span style="position:relative"><img src="' + p.d + '" alt="Photo ' + (i + 1) + '" style="height:110px;border-radius:10px;border:1px solid var(--line);display:block"><button data-px="' + i + '" aria-label="Retirer la photo" style="position:absolute;top:4px;right:4px;width:30px;height:30px;border:0;border-radius:15px;background:#fff;color:var(--ko);font-size:16px">✕</button></span>').join('') + '</div>' : '') +
    (l.length < 4 ? '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="ret" id="bsPp" ' + bt + '>📷 ' + (l.length ? 'Autre photo' : 'Prendre la photo') + '</button><button class="ret" id="bsPg" ' + bt + '>Choisir dans la galerie</button></div>' : '') + '<div class="dern" style="margin-top:6px">Elle est jointe au bon signé. Aucun patient ni écran de patient sur la photo.</div><input type="file" id="bsP1" accept="image/*" capture="environment" hidden><input type="file" id="bsP2" accept="image/*" multiple hidden>';
  z.querySelectorAll('[data-px]').forEach(b => b.onclick = () => { l.splice(+b.dataset.px, 1); dsChange(); bsPhotos(); });
  if ($('bsPp')) { $('bsPp').onclick = () => $('bsP1').click(); $('bsPg').onclick = () => $('bsP2').click(); }
  $('bsP1').onchange = $('bsP2').onchange = async e => {
    $('err').textContent = ''; const B = DS.bon;
    for (const f of [...e.target.files].slice(0, 4 - l.length)) {
      try {
        const u = URL.createObjectURL(f), im = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = u; }), k = Math.min(1, 1100 / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        if (DS.bon === B) l.push({ d: c.toDataURL('image/jpeg', .68), r: Math.round(c.height / c.width * 1000) / 1000 });
      } catch (x) { $('err').textContent = 'Photo illisible par le téléphone : reprenez-la.'; }
    }
    if (DS.bon === B) { dsChange(); bsPhotos(); }
  };
}
// Réponse obligatoire : des pièces, ou « aucune »
function bsAucune() {
  bsReperes(); const z = $('bsA'); if (!z) return; if (DS.pieces.length) DS.bon.aucune = false;
  z.innerHTML = DS.pieces.length ? '' : '<div class="chips"><button id="bsAu" class="' + (DS.bon.aucune ? 'on' : '') + '">' + (DS.bon.aucune ? '✓ ' : '') + 'Aucune pièce posée</button></div>';
  if ($('bsAu')) $('bsAu').onclick = () => { DS.bon.aucune = !DS.bon.aucune; $('err').textContent = ''; dsChange(); bsAucune(); };
}
const bsDonnees = () => Object.assign(dsDonnees(), { rdv: DS.bon.rdv ? DS.bon.rdv.id : '', aucunePiece: DS.bon.aucune, devis: DS.bon.devis, commande: DS.bon.cmd ? DS.bon.cmd.id : '', sansCommande: !!DS.bon.cmdNon, motBruno: (DS.bon.mot || '').trim(), defaut: (DS.bon.defaut || '').trim() });
async function bsApercu() {
  const b = $('dsVoir'), dire = m => dsErreur({ metier: true, message: m }); $('err').textContent = ''; $('ok').innerHTML = '';
  if (!DS.c || !DS.c.lie) { dire(DS.cabId ? 'Reliez d\'abord le cabinet à sa fiche Extrabat.' : 'Choisissez le rendez-vous ou le cabinet.'); return; }
  if (!DS.apps.length || DS.ed && (DS.ed.type || DS.ed.marque)) { dire(DS.apps.length ? 'Un appareil est en cours de saisie : validez-le ou annulez-le.' : 'Appareil : choisissez celui sur lequel vous êtes intervenu.'); return; }
  if ((DS.bon.defaut || '').trim().length < 4) { dire('Indiquez la panne ou le défaut en quelques mots : il sert au titre du bon.'); return; }
  if (DS.desc.trim().length < 5) { dire('Dictez votre rapport d\'intervention.'); return; }
  if ($('dsQ').value.trim()) { dire('Une pièce est en cours de recherche : choisissez-la dans la liste ou effacez la recherche.'); return; }
  if (!DS.pieces.length && !DS.bon.aucune) { dire('Ajoutez les pièces posées, ou touchez « Aucune pièce posée ».'); return; }
  const seule = DS.pieces.find(p => dsIdx(p) < 0); if (seule) { dire('Indiquez pour quel appareil est la pièce « ' + seule.lib + ' ».'); return; }
  if (!(DS.bon.photos || []).length) { dire('Prenez une photo de l\'intervention terminée : elle est jointe au bon.'); const z = $('bsPh'); if (!$('bsPm')) z.insertAdjacentHTML('afterbegin', '<p class="err" id="bsPm" style="margin:0 0 8px">Il manque la photo du travail terminé.</p>'); z.scrollIntoView({ block: 'center' }); return; }
  b.disabled = true; b.textContent = 'Lecture dans Extrabat…'; const avant = JSON.stringify(bsDonnees());
  try { const r = await dsApi('bi_apercu', bsDonnees()); if (DS.bon && JSON.stringify(bsDonnees()) === avant && $('dsVu')) { dsVu = r; bsMontrer(); } } catch (e) { dsErreur(e); if (e.r && e.r.commandes) { if (!bsCmds || !bsCmds.length) await bsDevis(); if ($('bsD')) $('bsD').scrollIntoView({ block: 'center' }); } }
  if ($('dsVoir')) { b.disabled = false; b.textContent = 'Vérifier et faire signer'; }
}
// Écran tendu au client : le formulaire (prix, mot pour Bruno) est masqué dessous
const bsVoile = on => { [...$('dsZ').children].forEach(x => { if (x.id !== 'dsVu') x.style.display = on ? 'none' : ''; }); $('dsOng').style.display = on ? 'none' : ''; };
// Écran montré au client : sans prix (repliés dessous pour le technicien)
let bsSig = { vide: true };
function bsMontrer() {
  const r = dsVu, n = DS.bon, pcs = DS.pieces.map(p => '<div class="pj-eq" style="font-size:15px"><b>' + p.q + ' ×</b> ' + esc(p.lib) + (p.ref ? ' <small class="dern">' + esc(p.ref) + '</small>' : '') + '</div>').join('');
  bsVoile(true); $('dsVu').innerHTML = '<button class="ret" id="bsX" style="align-self:flex-start;border-color:var(--navy);color:var(--navy)">‹ Modifier</button><div class="pj-salle"><h3>' + esc(r.cabinet) + '</h3><div style="font-weight:700;margin-bottom:6px">' + esc(r.titre) + '</div><div style="font-size:15px;white-space:pre-line">' + esc(DS.desc.trim()) + '</div><div class="dern" style="margin-top:8px"><b>Pièces posées</b></div>' + (pcs || '<div class="pj-eq" style="font-size:15px">Aucune</div>') +
    '<div class="pj-eq" style="font-size:15px">Temps passé : <b>' + (DS.heures ? String(DS.heures).replace('.', ',') + ' h' : 'non compté') + '</b> · Déplacement : <b>' + (DS.zone ? esc(DS_ZN[DS.zone] || DS.zone) : 'non compté') + '</b></div><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">' + n.photos.map(p => '<img src="' + p.d + '" alt="Photo de l\'intervention" style="height:120px;border-radius:10px">').join('') + '</div></div>' +
    '<details class="pj-salle"><summary style="font-weight:700;color:var(--navy);cursor:pointer">' + (r.commande ? 'Commande, pour vous seulement' : 'Prix, pour vous seulement') + '</summary>' + (r.commande ? '<div style="font-size:14.5px">Les prix restent ceux de la commande ' + esc(r.commande) + '. ' + (r.ecarts.length ? 'Bruno la corrigera ainsi :<br>' + r.ecarts.map(x => '• ' + esc(x)).join('<br>') : 'Tout est posé comme prévu.') + '</div>' : r.lignes.map(l => '<div class="pj-eq" style="display:flex;gap:8px;font-size:14.5px"><span style="flex:1">' + (l.q > 1 ? l.q + ' × ' : '') + esc(l.lib) + '</span><b style="white-space:nowrap">' + (l.offert ? 'OFFERT' : dsEur(l.ttc)) + '</b></div>').join('') + '<div class="cf-tot" style="margin-top:8px"><b>' + dsEur(r.ttc) + ' TTC</b></div>') + '</details>' +
    '<label>Nom de la personne qui signe</label><input id="bsN" value="' + esc(n.nom) + '" autocomplete="off" autocapitalize="words" placeholder="Ex. : Dr Marty"><label>Signature</label><canvas id="bsS" style="width:100%;height:190px;background:#fff;border:1.5px solid var(--line);border-radius:12px;touch-action:none"></canvas><div class="dern" id="bsSm"></div><button class="ret" id="bsE" style="align-self:flex-end;border-color:var(--line);color:var(--muted)">Effacer la signature</button>' +
    '<label class="pj-sw"><input type="checkbox" id="bsM"' + (n.envoyer ? ' checked' : '') + '> Envoyer le bon signé par e-mail</label><input id="bsMa" type="email" inputmode="email" autocapitalize="none" value="' + esc(DS.email) + '" placeholder="E-mail du praticien"' + (n.envoyer ? '' : ' hidden') + '>' +
    '<button class="btn" id="bsGo">Enregistrer dans Extrabat</button>';
  $('bsX').onclick = () => { bsVoile(false); dsChange(); $('dsVoir').scrollIntoView({ block: 'center' }); };
  bsSigner(); $('bsE').onclick = () => { const c = $('bsS'); c.getContext('2d').clearRect(0, 0, c.width, c.height); bsSig.vide = true; bsSig.long = 0; n.sig = ''; dsSauver(); bsSigMot(); };
  $('bsN').oninput = () => { n.nom = $('bsN').value; dsSauver(); }; $('bsMa').oninput = () => { DS.email = $('bsMa').value.trim(); dsSauver(); };
  $('bsM').onchange = () => { n.envoyer = $('bsM').checked; $('bsMa').hidden = !n.envoyer; dsSauver(); };
  $('bsGo').onclick = bsCreer; $('dsVu').scrollIntoView();
}
function bsSigner() {
  const c = $('bsS'), k = 2; c.width = c.clientWidth * k; c.height = c.clientHeight * k; const x = c.getContext('2d'); x.scale(k, k); x.lineWidth = 2.6; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#1A1A1A'; bsSig = { vide: true, trace: false, long: 0 };
  // Signature déjà donnée : gardée avec la saisie, redessinée au retour sur cet écran
  if (DS.bon.sig) { bsSig.vide = false; const im = new Image(), g = DS.bon.sig; im.onload = () => { if (DS.bon && DS.bon.sig === g) { x.globalCompositeOperation = 'destination-over'; x.drawImage(im, 0, 0, c.clientWidth, c.clientWidth * DS.bon.sigR); x.globalCompositeOperation = 'source-over'; } }; im.src = g; }
  bsSigMot();
  const pos = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  c.onpointerdown = e => { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (z) {} bsSig.trace = pos(e); x.beginPath(); x.moveTo(...bsSig.trace); };
  c.onpointermove = e => { if (!bsSig.trace) return; const p = pos(e); bsSig.long += Math.hypot(p[0] - bsSig.trace[0], p[1] - bsSig.trace[1]); bsSig.trace = p; x.lineTo(...p); x.stroke(); if (bsSig.long > 25) bsSig.vide = false; };
  c.onpointerup = c.onpointercancel = () => { bsSig.trace = false; if (bsSig.vide) return; const s = bsImage(); DS.bon.sig = s.signature; DS.bon.sigR = s.sigRatio; DS.bon.sigDe = JSON.stringify(bsDonnees()); dsSauver(); bsSigMot(); };
}
// Le bon a changé depuis la signature : on la garde, mais on le dit
function bsSigMot() { const z = $('bsSm'), n = DS.bon; if (!z) return; const ch = n.sig && n.sigDe !== JSON.stringify(bsDonnees()); z.style.color = ch ? '#8A5A00' : ''; z.textContent = !n.sig ? '' : ch ? 'Signature gardée. Le bon a changé depuis : montrez-le au praticien avant d\'enregistrer.' : '✓ Signature gardée, même si vous revenez en arrière.'; }
function bsImage() { const c = $('bsS'), v = document.createElement('canvas'); v.width = 600; v.height = Math.round(600 * c.height / c.width); const x = v.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, v.width, v.height); x.drawImage(c, 0, 0, v.width, v.height); return { signature: v.toDataURL('image/png'), sigRatio: v.height / v.width }; }
async function bsCreer() {
  if (!dsVu) return; const dire = m => dsErreur({ metier: true, message: m }), n = DS.bon, b = $('bsGo'); $('err').textContent = '';
  if (n.nom.trim().length < 2) { dire('Indiquez le nom de la personne qui signe.'); return; }
  if (bsSig.vide) { dire('Faites signer le client.'); return; }
  if (n.envoyer && !/^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$/.test(DS.email)) { dire('Indiquez l\'e-mail du praticien.'); return; }
  b.disabled = true; b.textContent = 'Enregistrement dans Extrabat…';
  try {
    const r = await dsApi('bi_creer', Object.assign(bsDonnees(), { appareils: dsAppsEnvoi(true), demande: DS.demande, photos: n.photos, rapportVu: n.vues, signataire: n.nom.trim(), envoyer: n.envoyer, email: DS.email, totalVu: dsVu.ttc }, bsImage()));
    DS = bsNouveau(); dsVu = null; bsRdvs = null; dsSauver(); dsForm(); if (navigator.vibrate) navigator.vibrate(60); bsFait(r);
  } catch (e) { dsErreur(e); if (e.r && e.r.prixChange) { dsVu = null; $('dsVu').innerHTML = ''; bsVoile(false); } else if ($('bsGo')) { b.disabled = false; b.textContent = 'Enregistrer dans Extrabat'; } }   // la signature reste à l'écran
}
function bsFait(r) {
  $('ok').innerHTML = '<div class="ok">✓ Bon ' + esc(r.n) + ' de ' + esc(r.cabinet) + ' enregistré et signé' + (r.rdv ? '<br>✓ Rapport et lien du bon signé dans le rendez-vous SAV' : '') + (r.commande ? '<br>✓ Commande ' + esc(r.commande) + ' à transformer en bon par Bruno' : r.bl ? '<br>' + (r.manque.some(x => /bon de livraison/.test(x)) ? '' : '✓ Bon de livraison dans Extrabat (' + dsEur(r.ttc) + ' TTC)') : '<br>Rien à facturer, pas de bon de livraison') + (r.tache ? '<br>✓ Tâche créée pour ' + esc(r.tache) + (bsEssai && r.tache !== 'Bruno' ? ' (essai : pas chez Bruno)' : '') : '') + (r.email ? '<br>✓ Envoyé à ' + esc(r.email) : '') + '</div>' +
    (r.manque.length ? '<p class="err">À noter : ' + esc(r.manque.join(', ')) + '.' + (r.reprise ? ' Le bon est gardé, touchez « Terminer » dans « Bons faits ».' : '') + '</p>' : '');
  $('ok').scrollIntoView({ block: 'center' });
}
async function bsListe() {
  $('dsZ').innerHTML = '<div class="etat">Chargement…</div>'; let r; try { r = await dsApi('bi_liste'); } catch (e) { $('dsZ').innerHTML = ''; dsErreur(e); return; }
  if (!document.querySelector('#dsOng [data-v="l"].on') || MODE !== 'bon') return;
  $('dsZ').innerHTML = r.bons.map(d => '<div class="pj-salle"><div style="display:flex;gap:8px"><b style="flex:1;color:var(--navy)">' + esc(d.cabinet) + '</b><b style="white-space:nowrap">' + (/^commande /.test(d.bl) ? esc(d.bl) : d.bl === 'aucun' ? 'sans facturation' : dsEur(d.ttc)) + '</b></div><div class="dern">' + esc(d.n + ' · ' + d.le + ' · ' + d.par) + '<br><b>' + esc(d.titre) + '</b><br>' + esc(d.rapport) + '</div><div style="font-size:14px;margin-top:4px;color:' + (d.manque.length ? 'var(--ko)' : 'var(--ok)') + '">' + (d.manque.length ? '⚠ ' + esc(d.manque.join(', ')) : '✓ Tout est dans Extrabat') + '</div>' + (d.reprise ? '<button class="ret" data-f="' + esc(d.demande) + '" style="margin-top:6px">Terminer</button>' : '') + '</div>').join('') || '<div class="etat">Aucun bon pour l\'instant.</div>';
  $('dsZ').querySelectorAll('[data-f]').forEach(b => b.onclick = async () => { b.disabled = true; b.textContent = 'En cours…'; $('err').textContent = ''; try { const x = await dsApi('bi_creer', { demande: b.dataset.f, reprise: true }); bsFait(x); bsListe(); } catch (e) { b.disabled = false; b.textContent = 'Terminer'; dsErreur(e); } });
}
