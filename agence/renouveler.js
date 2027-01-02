// « Matériel à renouveler » (Clients, à côté de « PC à renouveler ») : l'équipement de plus de 8 ans, par cabinet,
// et un e-mail à relire avant envoi. Rien ne part tout seul. Serveur : Renouveler.gs. Gérant seulement.
let MR = null, mrF = 'faire', mrQ = '', mrOuv = null;
const mrNorm = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const mrEtat = r => r.statut === 'Envoyé' ? 'envoye' : r.statut ? 'ecarte' : 'faire';

async function vueMatRenouveler() {
  let box = document.getElementById('dbBox');
  if (!box) { box = document.createElement('div'); box.id = 'dbBox'; box.style.cssText = 'position:fixed;inset:0;background:rgba(15,35,71,.45);z-index:60;overflow:auto;padding:16px 10px'; document.body.appendChild(box); }
  const tete = n => '<div class="card" style="max-width:1000px;margin:0 auto"><div class="row"><h2 style="margin:0;flex:1">♻️ Matériel à renouveler' + n + '</h2><button class="btn-light" data-mr="fermer">Fermer</button></div>';
  box.innerHTML = tete('') + '<p class="sub">Chargement…</p></div>'; mrOuv = null;
  let r; try { r = await api('rc_mr_liste'); } catch (e) { r = { ok: false, message: 'Connexion impossible.' }; }
  if (!box.isConnected) return;
  if (!r.ok) { box.innerHTML = tete('') + '<div class="vide">' + esc(r.message) + '</div></div>'; return; }
  MR = r; r.liste.forEach(c => c.l.forEach(a => { a.coche = !a.rachat; }));
  box.innerHTML = tete(' (' + r.liste.length + ')') +
    '<p class="sub">Les équipements vendus il y a plus de ' + Number(r.ans) + ' ans, lus sur vos factures Extrabat. Rien ne part tout seul : vous relisez chaque e-mail avant de l\'envoyer.</p>' +
    '<details class="sub" style="margin-bottom:8px"><summary style="cursor:pointer">Un appareil d\'avant 2017 manque ?</summary>Les factures Extrabat commencent en 2017. Ajoutez-le dans Clients › Matériel installé, avec sa date d\'installation : il apparaîtra ici.</details>' +
    '<div class="toolbar" id="mrT"></div><input id="mrQ" placeholder="Chercher un cabinet, une ville, un appareil, une marque" value="' + esc(mrQ) + '" style="margin-bottom:8px"><div id="mrL"></div></div>';
  document.getElementById('mrQ').addEventListener('input', e => { mrQ = e.target.value; mrListe(); }); mrListe();
}
function mrListe() {
  const z = document.getElementById('mrL'); if (!z) return;
  document.getElementById('mrT').innerHTML = [['faire', 'À contacter'], ['envoye', 'E-mail envoyé'], ['ecarte', 'Écartés']].map(f => '<button class="' + (mrF === f[0] ? 'btn' : 'btn-light') + '" data-mr="filtre" data-v="' + f[0] + '">' + f[1] + ' (' + MR.liste.filter(r => mrEtat(r) === f[0]).length + ')</button>').join('');
  const q = mrNorm(mrQ).split(/\s+/).filter(Boolean);
  const l = MR.liste.filter(r => mrEtat(r) === mrF && q.every(m => mrNorm(r.client + ' ' + r.ville + ' ' + r.l.map(a => a.nom + ' ' + a.marque + ' ' + a.designation).join(' ')).includes(m)));
  z.innerHTML = l.map(mrCarte).join('') || '<div class="vide">Aucun cabinet ici.</div>';
}
function mrCarte(r) {
  const b = (a, t, c, x) => '<button class="' + (c || 'btn-light') + '" data-mr="' + a + '" data-k="' + esc(r.k) + '"' + (x || '') + '>' + t + '</button>', e = mrEtat(r);
  return '<div class="card" id="mr_' + esc(r.k) + '"><div class="row" style="align-items:flex-start;flex-wrap:wrap"><div style="flex:1;min-width:220px"><b style="color:var(--navy);font-size:15px">' + esc(r.client) + '</b>' + (r.ville ? ' <span class="meta">' + esc(r.ville) + '</span>' : '') +
    '<div class="meta">' + (r.email ? esc(r.email) : 'Pas d\'e-mail sur sa dernière facture : à saisir') + '</div>' + (r.statut ? '<span class="bdg ' + (e === 'envoye' ? 'v' : '') + '">' + (e === 'envoye' ? '✓ E-mail envoyé le ' + esc(r.le) + (r.a ? ' à ' + esc(r.a) : '') : 'Écarté le ' + esc(r.le)) + '</span>' : '') + '</div>' +
    '<div class="toolbar" style="margin:0">' + (e === 'ecarte' ? b('remettre', '↩ Remettre dans la liste') : b('mail', e === 'envoye' ? '✉ Réécrire' : '✉ Préparer l\'e-mail', e === 'envoye' ? '' : 'btn') + (e === 'faire' ? b('ecarter', 'Ne pas proposer') : b('remettre', '↩ À recontacter'))) + '</div></div>' +
    '<div style="margin-top:6px">' + r.l.map((a, i) => '<div style="display:flex;gap:8px;align-items:flex-start;padding:5px 0;border-top:1px solid var(--line)">' +
      (e === 'ecarte' ? '' : '<input type="checkbox" data-mrc="' + i + '" data-k="' + esc(r.k) + '" aria-label="Mettre dans l\'e-mail"' + (a.coche ? ' checked' : '') + ' style="width:20px;height:20px;flex:none;margin:2px 0 0">') +
      '<div style="flex:1;min-width:0"><b>' + esc([a.nom, a.marque].filter(Boolean).join(' ')) + '</b>' + (a.quantite > 1 ? ' × ' + Number(a.quantite) : '') + ' · ' + Number(a.annee) + (a.rachat ? ' <span class="bdg o">Même type racheté en ' + Number(a.rachat) + ' : déjà remplacé ?</span>' : '') +
      '<div class="meta">' + esc([a.designation, a.serie ? 'N° ' + a.serie : '', a.facture, a.main ? 'noté à la main' : ''].filter(Boolean).join(' · ')) + '</div></div>' + b('parti', 'Plus chez lui', '', ' data-i="' + i + '" style="padding:5px 10px;font-size:12.5px;flex:none"') + '</div>').join('') + '</div><div class="mrM"></div></div>';
}
// ---------- L'e-mail ----------
function mrAppareils(r) { return r.l.filter(a => a.coche).map(a => [a.nom, a.marque].filter(Boolean).join(' ') + (a.quantite > 1 ? ' × ' + a.quantite : '') + ' (' + a.annee + ')'); }
function mrTexte(l, tu, voeux) {
  const un = l.length === 1 && !/ × \d/.test(l[0]), v = (a, b) => tu ? a : b;
  return 'Bonjour,\n\n' + (voeux ? 'Toute l\'équipe d\'Alternative Dentaire se joint à moi pour ' + v('te', 'vous') + ' souhaiter une très belle année 2027 : une bonne santé, des patients souriants et un cabinet où tout tourne rond.\n\n' : '') +
    'En reprenant ' + v('ton', 'votre') + ' dossier, j\'ai vu que ' + (un ? 'cet équipement a' : 'ces équipements ont') + ' maintenant plus de 8 ans :\n' + l.map(x => '• ' + x).join('\n') + '\n\n' +
    (un ? 'Il a' : 'Ils ont') + ' bien travaillé ! Et si ' + v('tu l', 'vous l') + (un ? '\'' : 'es ') + v('avais', 'aviez') + ' financé' + (un ? '' : 's') + ', les mensualités sont terminées. C\'est le bon moment pour penser à ' + (un ? 'le' : 'les') + ' remplacer tranquillement, sans attendre la panne.\n\n' +
    'Je ' + v('t\'', 'vous ') + 'invite à passer nous voir au showroom, 10 rue de la Prade à Lavérune, à 5 minutes de Montpellier : ' + v('tu pourras', 'vous pourrez') + ' voir et essayer le matériel, comparer, et on regardera ensemble ce qui convient à ' + v('ton', 'votre') + ' cabinet, financement compris. On s\'occupe ensuite de tout, jusqu\'à la mise en service.\n\n' +
    v('Dis-moi quel jour t\'arrange', 'Dites-moi quel jour vous arrange') + ' : ' + v('réponds', 'répondez') + ' simplement à cet e-mail ou ' + v('appelle-moi', 'appelez-moi') + ' au 06 51 83 36 99. Et si ce n\'est pas le moment, ' + v('dis-le-moi', 'dites-le-moi') + ', il n\'y a aucun souci.\n\nÀ très bientôt,\n\nClément Nolka\nAlternative Dentaire\n04 69 96 03 60';
}
const mrObjet = tu => (tu ? 'Ton' : 'Votre') + ' matériel a plus de 8 ans : et si on en parlait au showroom ?';
function mrRemplir() {   // le texte suit les cases tant qu'il n'a pas été modifié à la main
  const o = mrOuv; if (!o) return; const l = mrAppareils(o.r), t = document.getElementById('mrTx'), ob = document.getElementById('mrOb'); if (!t) return;
  if (!o.main) { t.value = l.length ? mrTexte(l, o.tu, o.voeux) : ''; ob.value = mrObjet(o.tu); }
  document.getElementById('mrAv').textContent = !l.length ? 'Cochez au moins un appareil.' : o.main ? 'Texte modifié à la main : les cases ne le changent plus.' : '';
}
async function mrOuvrir(r) {
  document.querySelectorAll('.mrM').forEach(x => { x.innerHTML = ''; }); const o = mrOuv = { r, tu: false, voeux: false, main: false }, z = document.querySelector('#mr_' + CSS.escape(r.k) + ' .mrM');
  z.innerHTML = '<div style="border-top:2px solid var(--gold);margin-top:8px;padding-top:8px"><div class="g2"><div><label>E-mail du praticien</label><input id="mrA" type="email" value="' + esc(r.email) + '"></div><div><label>Objet</label><input id="mrOb" maxlength="150"></div></div>' +
    '<div class="toolbar" style="margin:8px 0"><label style="display:flex;gap:6px;align-items:center;margin:0"><input type="checkbox" id="mrTu" style="width:18px;height:18px"> Le tutoyer</label><label style="display:flex;gap:6px;align-items:center;margin:0"><input type="checkbox" id="mrV" style="width:18px;height:18px"> Avec les vœux 2027</label></div>' +
    '<textarea id="mrTx" rows="20" style="width:100%;line-height:1.5"></textarea><div class="meta" id="mrAv"></div><div class="toolbar" style="margin-top:8px"><button class="btn" data-mr="envoyer">✉ Envoyer au praticien</button><button class="btn-light" data-mr="essai">M\'envoyer un essai</button><button class="btn-light" data-mr="annuler">Annuler</button></div><div id="mrRes"></div></div>';
  ['mrTx', 'mrOb'].forEach(i => document.getElementById(i).addEventListener('input', () => { o.main = true; mrRemplir(); }));
  document.getElementById('mrTu').addEventListener('change', e => { o.tu = e.target.checked; mrRemplir(); });
  const v = document.getElementById('mrV'), a = document.getElementById('mrA'); let touche = false; v.addEventListener('change', e => { touche = true; o.voeux = e.target.checked; mrRemplir(); });
  const voeux = async () => { const x = a.value.trim(); if (!x || touche) return; let q; try { q = await api('rc_mr_voeux', { a: x }); } catch (e) { return; } if (mrOuv !== o || touche || o.main || a.value.trim() !== x) return; o.voeux = v.checked = !!(q && q.voeux); mrRemplir(); };
  a.addEventListener('change', voeux); mrRemplir(); z.scrollIntoView({ block: 'nearest' }); voeux();
}
async function mrEnvoyer(b, essai, force) {
  const o = mrOuv, res = document.getElementById('mrRes'), a = document.getElementById('mrA').value.trim(), objet = document.getElementById('mrOb').value.trim(), texte = document.getElementById('mrTx').value.trim();
  const dire = (t, ok) => { res.innerHTML = '<p class="' + (ok ? 'sub' : 'err') + '">' + esc(t) + '</p>'; };
  if (!texte) { dire('Le message est vide : cochez au moins un appareil.'); return; }
  if (!essai && !/^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$/.test(a)) { dire('Indiquez l\'e-mail du praticien.'); document.getElementById('mrA').focus(); return; }
  if (!essai && !force && !confirm('Envoyer cet e-mail à ' + a + ' ?')) return;
  const bs = [...b.parentNode.querySelectorAll('button')]; bs.forEach(x => { x.disabled = true; }); dire('Envoi…', true);
  let r; try { r = await api('rc_mr_envoyer', { k: o.r.k, a, objet, texte, essai: !!essai, force: !!force, client: o.r.client, materiel: mrAppareils(o.r).join(', ') }); } catch (e) { r = { ok: false, message: 'Connexion coupée : vérifiez vos e-mails envoyés avant de recommencer.' }; }
  bs.forEach(x => { x.disabled = false; });
  if (r.deja && confirm(r.message + '\n\nEnvoyer quand même ?')) return mrEnvoyer(b, false, true);
  if (!r.ok) { if (mrOuv === o) dire(r.message); return; }
  if (essai) { if (mrOuv === o) dire('Essai envoyé dans votre boîte. Le praticien n\'a rien reçu.', true); return; }
  o.r.statut = 'Envoyé'; o.r.le = r.le; o.r.a = a; if (mrOuv === o) mrOuv = null; mrListe();
}
document.addEventListener('change', e => { const c = e.target.closest && e.target.closest('[data-mrc]'); if (!c || !MR) return; const r = MR.liste.find(x => x.k === c.dataset.k); r.l[c.dataset.mrc].coche = c.checked; if (mrOuv && mrOuv.r === r) mrRemplir(); });
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('[data-mr]'); if (!b) return; const a = b.dataset.mr, r = MR && MR.liste.find(x => x.k === b.dataset.k);
  if (a === 'fermer') { document.getElementById('dbBox').remove(); mrOuv = null; return; }
  if (a === 'filtre') { mrF = b.dataset.v; mrOuv = null; mrListe(); return; }
  if (a === 'mail') { mrOuvrir(r); return; }
  if (a === 'annuler') { mrOuv = null; b.closest('.mrM').innerHTML = ''; return; }
  if (a === 'envoyer' || a === 'essai') { mrEnvoyer(b, a === 'essai'); return; }
  const x = a === 'parti' ? r.l[b.dataset.i] : null;
  if (x && !confirm('« ' + x.nom + ' ' + x.marque + ' » n\'est plus chez ' + r.client + ' ? Il sortira aussi de son matériel. La facture ne change pas.')) return;
  b.disabled = true; let q;
  try { q = x ? await api('rc_masquer', { cle: x.cle, libelle: x.designation + ' · ' + r.client }) : await api('rc_mr_statut', { k: r.k, client: r.client, statut: a === 'ecarter' ? 'Écarté' : 'À contacter' }); } catch (e2) { q = { ok: false, message: 'Connexion impossible.' }; }
  if (!q.ok) { b.disabled = false; alert(q.message); return; }
  if (x) { r.l = r.l.filter(y => y !== x); if (!r.l.length) MR.liste = MR.liste.filter(y => y !== r); } else { r.statut = a === 'ecarter' ? 'Écarté' : ''; r.le = new Date().toLocaleDateString('fr-FR'); r.a = ''; }
  mrOuv = null; mrListe();
});
