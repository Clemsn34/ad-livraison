// Devis de réparation d'un instrument, avec nos forfaits (serveur : DevisInstr.gs). Fait par l'équipe matériel seule
// (Agence, Dictée) ; dans l'appli Consommable, la fiche montre seulement où en est le devis.
let RIV = null;   // devis ouvert : { n, d (réponse ri_prepare), lignes, vu (aperçu), pdf, demande }
const riEur = v => (Number(v) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const riB = (fond, plus) => 'font:inherit;font-weight:700;border-radius:10px;padding:10px 14px;cursor:pointer;border:2px solid var(--navy);' + (fond ? 'background:var(--navy);color:#fff;' : 'background:#fff;color:var(--navy);') + (plus || '');
/** Ligne ajoutée sur la carte d'une fiche : l'état du devis et le bouton. */
function riCarte(o) {
  const i = o.devisInfo, fini = /^(Devis accepté|Retour demandé|Retourné au client)$/.test(o.statut);
  const etat = !o.devis || !i ? '' : '<div class="meta dern" style="margin-top:6px">📄 Devis <b>' + esc(o.devis) + '</b> · ' + riEur(i.ttc) + ' TTC · ' + (i.valide ? '<b style="color:#1E8449">✓ validé le ' + esc(i.valide) + '</b>' + (i.par ? ' par ' + esc(i.par.replace(' (en ligne)', ', en ligne')) : '') : i.envoye ? 'envoyé le ' + esc(i.envoye) + ' à ' + esc(i.email) + ', en attente de validation' : '<b style="color:#C0392B">pas encore envoyé</b>') + '</div>';
  if ((typeof APP !== 'undefined' && APP === 'conso') || o.garantie === 'Sous garantie' || fini || (i && i.valide)) return etat;
  return etat + '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button style="' + riB(!o.devis, 'padding:8px 14px') + '" data-ri="' + esc(o.n) + '">📄 ' + (o.devis ? 'Refaire le devis' : 'Faire le devis') + '</button>' + (o.devis && i ? '<button style="' + riB(false, 'padding:8px 14px') + '" data-ri-env="' + esc(o.n) + '" data-mel="' + esc(i.email) + '">✉ ' + (i.envoye ? 'Renvoyer' : 'Envoyer') + '</button>' : '') + '</div>';
}
document.head.insertAdjacentHTML('beforeend', '<style>.riL{align-items:flex-start!important}.riT{flex:1}.riBt{display:flex;flex-direction:column;gap:6px;align-items:flex-end}@media(max-width:640px){.riL{flex-wrap:wrap}.riT{flex:1 1 100%}.riBt{flex-direction:row;flex-wrap:wrap}}</style>');
async function riApi(op, d) { const r = await api(op, d); if (!r.ok) throw new Error(r.message || 'Erreur.'); return r; }
function riRafraichir() { if (typeof chargerInstr === 'function') chargerInstr(); else { if (typeof perime === 'function') perime(); IN = null; vueInstr(); } }
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('[data-ri],[data-ri-env]'); if (!b) return;
  if (b.dataset.ri) { riOuvrir(b.dataset.ri); return; }
  const mel = prompt('Envoyer le devis à cette adresse :', b.dataset.mel || ''); if (!mel || !mel.trim()) return;
  b.disabled = true; try { const r = await riApi('ri_envoyer', { n: b.dataset.riEnv, email: mel.trim() }); alert(r.dejaEnvoye ? 'Déjà envoyé à cette adresse il y a un instant.' : 'Devis envoyé à ' + mel.trim() + '.'); riRafraichir(); } catch (x) { b.disabled = false; alert(x.message === 'code' ? 'Session expirée.' : x.message); }
});
const riQ = s => document.querySelector('#riF ' + s);
function riFermer() { const z = document.getElementById('riF'); if (z) z.remove(); if (RIV && RIV.pdf) URL.revokeObjectURL(RIV.pdf); RIV = null; document.body.style.overflow = ''; }
async function riOuvrir(n) {
  riFermer(); RIV = { n, lignes: [], demande: 'ri-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12) };
  const z = document.createElement('div'); z.id = 'riF'; z.setAttribute('role', 'dialog'); z.style.cssText = 'position:fixed;inset:0;z-index:9000;background:rgba(15,35,71,.55);overflow:auto;padding:14px';
  z.innerHTML = '<style>#riF label{display:block;font-weight:700;color:var(--navy);margin:12px 0 4px;font-size:14px}#riF input,#riF select,#riF textarea{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:10px;border:1.5px solid var(--line);border-radius:10px;background:#fff;color:#1F2937}#riF button:disabled{opacity:.55}</style>' +
    '<div style="max-width:620px;margin:0 auto;background:#fff;border-radius:16px;border-top:5px solid var(--gold);padding:16px"><div style="display:flex;align-items:center;gap:10px"><b style="flex:1;color:var(--navy);font-size:18px">Devis de réparation</b><button data-r="x" aria-label="Fermer" style="' + riB(false, 'padding:6px 12px') + '">✕</button></div><div id="riC"><p style="color:#5A6880">Recherche du forfait…</p></div></div>';
  document.body.appendChild(z); document.body.style.overflow = 'hidden'; z.onclick = riClic; z.onchange = riChange;
  riLireServeur();
}
async function riLireServeur() {
  const n = RIV.n;
  try { const d = await riApi('ri_prepare', { n }); if (!RIV || RIV.n !== n) return; RIV.d = d; if (RIV.serie === undefined) { RIV.serie = d.fiche.serie; RIV.panne = d.fiche.panne; } RIV.email = RIV.email || d.email; const f = d.forfaits.find(x => x.id === d.choix); if (f && !RIV.lignes.length) RIV.lignes = [f]; riForm(); }
  catch (e) { const c = document.getElementById('riC'); if (c && RIV && RIV.n === n) c.innerHTML = '<p style="color:#C0392B;font-weight:700">' + esc(e.message === 'code' ? 'Session expirée : rouvrez l\'application.' : e.message) + '</p>'; }
}
function riGarder() { const v = k => (riQ('[data-k=' + k + ']') || { value: RIV[k] || '' }).value; ['serie', 'panne', 'email'].forEach(k => { RIV[k] = v(k); }); if (riQ('[data-k=lib]')) { RIV.lib = v('lib'); RIV.prix = v('prix'); } }
function riForm(err) {
  const c = document.getElementById('riC'), d = RIV.d, o = d.fiche, pris = RIV.lignes.map(l => l.id), l = d.forfaits.filter(x => !pris.includes(x.id)), opt = x => '<option value="' + esc(x.id) + '">' + esc(x.lib) + ' · ' + riEur(x.ttc) + '</option>', pro = l.filter(x => x.sc >= 2), aut = l.filter(x => x.sc < 2);
  const lien = d.alerte ? '<p style="color:#C0392B;font-weight:700">' + esc(d.alerte) + '</p>' : d.lie ? '' : '<div style="background:#FFF4DC;border-radius:10px;padding:10px;margin-top:10px"><b>Ce cabinet n\'est pas encore relié à sa fiche Extrabat.</b> ' + (d.candidats.length ? 'Laquelle est la bonne ?' : 'Aucune fiche à ce nom : créez-la dans l\'onglet Clients.') + d.candidats.map((x, i) => '<button data-r="lier" data-i="' + i + '" style="' + riB(false, 'display:block;width:100%;text-align:left;margin-top:6px') + '">' + esc(x.nom) + '<br><small style="font-weight:500">' + esc([x.adresse, x.email].filter(Boolean).join(' · ') || 'sans adresse') + '</small></button>').join('') + '</div>';
  c.innerHTML = '<div style="margin-top:6px"><b>' + esc([o.type, o.marque, o.modele].filter(Boolean).join(' · ')) + '</b><br><span style="color:#5A6880">' + esc(o.cabinet) + ' · ' + esc(o.n) + '</span></div>' + lien +
    (o.garantie === 'À vérifier' ? '<p style="background:#FFF4DC;border-radius:10px;padding:10px;margin:10px 0 0">⚠ Garantie pas encore vérifiée : sous garantie, il n\'y a pas de devis à faire.</p>' : '') +
    '<label for="riS">N° de série</label><input id="riS" data-k="serie" value="' + esc(RIV.serie) + '" autocapitalize="characters" autocomplete="off" placeholder="Gravé sur l\'instrument" style="text-transform:uppercase">' +
    '<label for="riP">Panne</label><textarea id="riP" data-k="panne" rows="2" placeholder="Ex. : bruit au démarrage, plus de spray">' + esc(RIV.panne) + '</textarea>' +
    '<label>Réparation</label>' + RIV.lignes.map((x, i) => '<div style="display:flex;gap:10px;align-items:center;background:#F4F6FA;border:1.5px solid var(--navy);border-radius:10px;padding:10px;margin-bottom:6px"><span style="flex:1"><b>' + esc(x.lib) + '</b>' + (x.ref ? '<br><small style="color:#5A6880">Réf. ' + esc(x.ref) + '</small>' : '') + '</span><b style="white-space:nowrap">' + riEur(x.ttc) + '</b><button data-r="oter" data-i="' + i + '" aria-label="Retirer" style="' + riB(false, 'padding:4px 10px') + '">✕</button></div>').join('') +
    (RIV.libre ? '<div style="background:#F4F6FA;border-radius:10px;padding:10px"><input data-k="lib" aria-label="Désignation" placeholder="Désignation de la réparation" value="' + esc(RIV.lib || '') + '"><input data-k="prix" aria-label="Prix TTC" inputmode="decimal" placeholder="Prix TTC" value="' + esc(RIV.prix || '') + '" style="margin-top:6px"><div style="display:flex;gap:8px;margin-top:8px"><button data-r="libreOk" style="' + riB(true) + '">Ajouter</button><button data-r="libreNon" style="' + riB(false) + '">Annuler</button></div></div>' :
      '<select data-r="forfait" aria-label="Forfait de réparation"><option value="">' + (RIV.lignes.length ? '+ Ajouter une autre ligne' : 'Choisir le forfait…') + '</option>' + (pro.length ? '<optgroup label="Les plus proches">' + pro.map(opt).join('') + '</optgroup>' : '') + '<optgroup label="Tous nos forfaits">' + aut.map(opt).join('') + '</optgroup><option value="libre">✎ Autre réparation : écrire la ligne et le prix</option></select>' + (RIV.lignes.length ? '' : '<div style="color:#8A5A00;font-size:14px;margin-top:4px">Aucun forfait ne correspond exactement à ce modèle : choisissez-le.</div>')) +
    '<label for="riM">E-mail du praticien</label><input id="riM" data-k="email" type="email" value="' + esc(RIV.email) + '" autocomplete="off">' + (d.essai ? '<div style="color:#8A5A00;font-size:14px">Essai : les devis ne partent que chez ' + esc(d.essai) + '.</div>' : '') +
    '<p id="riE" role="alert" style="color:#C0392B;font-weight:700;margin:10px 0 0">' + esc(err || '') + '</p><button data-r="voir" style="' + riB(true, 'width:100%;font-size:17px;padding:13px;margin-top:10px') + '"' + (d.lie ? '' : ' disabled') + '>Voir le devis avant l\'envoi</button>';
}
const riDonnees = () => ({ n: RIV.n, serie: RIV.serie.trim().toUpperCase(), panne: RIV.panne.trim(), email: RIV.email.trim(), lignes: RIV.lignes.map(l => l.id ? { id: l.id } : { lib: l.lib, ttc: l.ttc }) });
function riChange(e) {
  const s = e.target.closest('[data-r=forfait]'); if (!s || !s.value) return; riGarder();
  if (s.value === 'libre') RIV.libre = true; else RIV.lignes.push(RIV.d.forfaits.find(x => String(x.id) === s.value)); riForm();
}
async function riClic(e) {
  const b = e.target.closest('[data-r]'); if (!b || b.tagName !== 'BUTTON') return; const a = b.dataset.r;
  if (a === 'x') { riFermer(); return; }
  if (a === 'retour') { riForm(); return; }
  riGarder();
  if (a === 'oter') { RIV.lignes.splice(+b.dataset.i, 1); riForm(); return; }
  if (a === 'libreNon') { RIV.libre = false; riForm(); return; }
  if (a === 'libreOk') { const p = Number(String(RIV.prix || '').replace(',', '.').replace(/[^\d.]/g, '')); if ((RIV.lib || '').trim().length < 3 || !(p > 0)) { riForm('Indiquez la désignation et le prix TTC.'); return; } RIV.lignes.push({ lib: RIV.lib.trim(), ttc: p }); RIV.libre = false; RIV.lib = RIV.prix = ''; riForm(); return; }
  if (a === 'lier') { const x = RIV.d.candidats[+b.dataset.i]; if (!confirm('Relier « ' + RIV.d.fiche.cabinet + ' » à « ' + x.nom + ' » dans Extrabat ?')) return; b.disabled = true; try { await riApi('exb_lier', { cabId: RIV.d.fiche.cabId, exId: String(x.id), nom: RIV.d.fiche.cabinet }); RIV.email = RIV.email || x.email || ''; riLireServeur(); } catch (k) { riForm(k.message); } return; }
  if (a === 'voir') {
    const s = RIV.serie.replace(/[^A-Za-z0-9]/g, ''), er = s.length < 3 || !/\d/.test(s) ? 'Le numéro de série est obligatoire.' : RIV.panne.trim().length < 3 ? 'Décrivez la panne.' : RIV.libre ? 'Terminez la ligne en cours, ou annulez-la.' : !RIV.lignes.length ? 'Choisissez le forfait de réparation.' : ''; if (er) { riForm(er); return; }
    b.disabled = true; b.textContent = 'Préparation du devis…'; const v = RIV;
    try { const r = await riApi('ri_apercu', riDonnees()); if (RIV !== v) return; RIV.vu = r; riVoir(); } catch (k) { if (RIV === v) riForm(k.message); } return;
  }
  if (a === 'envoyer' || a === 'creer') {
    const env = a === 'envoyer', v = RIV, m = document.getElementById('riE'); document.querySelectorAll('#riC button').forEach(x => { x.disabled = true; }); b.textContent = env ? 'Envoi…' : 'Création…'; m.textContent = '';
    try {
      const r = await riApi('ri_creer', Object.assign(riDonnees(), { envoyer: env, demande: v.demande, totalVu: v.vu.ttc })); riRafraichir(); if (RIV !== v) return;
      document.getElementById('riC').innerHTML = '<p style="font-size:18px;font-weight:700;color:' + (r.alerte ? '#8A5A00' : '#1E8449') + '">' + (r.alerte ? esc(r.alerte) : '✓ Devis ' + esc(r.n) + (r.envoye ? ' envoyé à ' + esc(r.email) : ' créé dans Extrabat, pas envoyé')) + '</p><p>' + (r.envoye ? 'Le praticien le valide en ligne. La fiche passera seule à « Devis accepté » et l\'équipe matériel recevra la tâche.' : 'Vous pouvez l\'envoyer plus tard depuis la fiche.') + '</p><button data-r="x" style="' + riB(true, 'width:100%') + '">Fermer</button>';
    } catch (k) { if (RIV === v) { riVoir(); document.getElementById('riE').textContent = k.message === 'code' ? 'Session expirée.' : k.message; } }
  }
}
function riVoir() {
  const v = RIV.vu, mel = RIV.email.trim(), ok = /^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$/.test(mel);
  if (!RIV.pdf || RIV.pdfDe !== v) { if (RIV.pdf) URL.revokeObjectURL(RIV.pdf); RIV.pdf = URL.createObjectURL(new Blob([Uint8Array.from(atob(v.pdf), c => c.charCodeAt(0))], { type: 'application/pdf' })); RIV.pdfDe = v; }
  document.getElementById('riC').innerHTML = '<div style="margin:10px 0"><b>' + esc(v.cabinet) + '</b>' + v.lignes.map(l => '<div style="display:flex;gap:10px;padding:8px 0;border-top:1px solid var(--line);margin-top:6px"><span style="flex:1">' + esc(l.lib) + (l.detail ? '<small style="display:block;white-space:pre-line;color:#5A6880;margin-top:6px">' + esc(l.detail) + '</small>' : l.detail === '' ? '<small style="display:block;color:#8A5A00;margin-top:6px">⚠ Pas de détail dans la fiche Extrabat de cet article : le devis n\'affichera que ce titre.</small>' : '') + '</span><b style="white-space:nowrap">' + riEur(l.ttc) + '</b></div>').join('') +
    '<div style="text-align:right;font-size:20px;font-weight:800;color:var(--navy);border-top:2px solid var(--navy);padding-top:8px">' + riEur(v.ttc) + ' TTC</div><div style="text-align:right;color:#5A6880;font-size:13px">HT ' + riEur(v.ht) + ' · TVA ' + riEur(v.tva) + '</div></div>' +
    '<a href="' + RIV.pdf + '" target="_blank" rel="noopener" style="' + riB(false, 'display:block;text-align:center;text-decoration:none') + '">Voir le PDF</a>' +
    '<p id="riE" role="alert" style="color:#C0392B;font-weight:700;margin:10px 0 0">' + (ok ? '' : 'E-mail du praticien manquant ou incorrect : revenez en arrière pour l\'écrire.') + '</p>' +
    '<button data-r="envoyer" style="' + riB(true, 'width:100%;font-size:17px;padding:13px;margin-top:10px') + '"' + (ok ? '' : ' disabled') + '>✉ Envoyer' + (ok ? ' à ' + esc(mel) : ' au praticien') + '</button><div style="display:flex;gap:8px;margin-top:8px"><button data-r="retour" style="' + riB(false, 'flex:1') + '">‹ Modifier</button><button data-r="creer" style="' + riB(false, 'flex:1') + '">Créer sans envoyer</button></div>';
}
