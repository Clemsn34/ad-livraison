// Questionnaire « première installation » envoyé en deux gestes, sans devis (serveur : QuestConso.gs).
// Écran commun à Dictée, Consommable et Agence : ils fournissent api() et esc(). Recherche client : le serveur lit la boutique Extrabat de la personne connectée.
let QE = null;
const qeVide = () => ({ nom: '', prenom: '', tel: '', ville: '', email: '', tu: false });
function vueQuestionnaire(z) {
  if (!z || z.querySelector('#qeF')) return;   // mise à jour en arrière-plan : la saisie n'est pas effacée
  if (!QE) QE = qeVide();
  if (!document.getElementById('qeCss')) { const s = document.createElement('style'); s.id = 'qeCss'; s.textContent =
    '#qeF{max-width:620px;display:flex;flex-direction:column;gap:10px}#qeF h2,#qeF p{margin:0}#qeF label{display:block;margin:0 0 4px;font-size:13px;font-weight:700}#qeF input{width:100%;box-sizing:border-box;font:inherit;font-size:17px;padding:11px 12px;border:1.5px solid #DCE3EE;border-radius:10px}' +
    '#qeF .d{display:grid;grid-template-columns:1fr 1fr;gap:8px}#qeF .r{display:flex;gap:8px}#qeF .r input{flex:1;min-width:0}#qeF .p{font:inherit;font-weight:700;background:#fff;border:1.5px solid #C9D2E0;border-radius:10px;padding:10px 14px;cursor:pointer;color:inherit}#qeF .p.on{border-color:var(--gold);box-shadow:inset 0 0 0 1px var(--gold)}' +
    '#qeF .c{display:block;width:100%;text-align:left;margin-top:6px;font-weight:400}#qeF .g{color:#5A6880;font-size:14px}#qeF .btn{width:100%;padding:15px;font-size:18px}#qeF .ko{color:#C0392B;font-weight:600}#qeF .bon{background:#E7F5EC;color:#1E8449;border-radius:10px;padding:12px;font-weight:700}#qeF .l{border-top:1px solid #DCE3EE;padding:9px 0}'; document.head.appendChild(s); }
  z.innerHTML = '<div id="qeF"><h2>Questionnaire première installation</h2><p class="g">Le praticien reçoit un e-mail avec son lien. Il coche ses habitudes et ses marques, et ses réponses arrivent chez Jessika avec l\'offre en Excel.</p>' +
    '<div id="qeT"></div><div><label for="qeQ">Déjà dans Extrabat ? (facultatif)</label><div class="r"><input id="qeQ" type="search" autocomplete="off" placeholder="Nom du praticien"><button class="p" id="qeB">Chercher</button></div><div id="qeR" class="g"></div></div>' +
    '<div class="d"><div><label for="qe_nom">Nom</label><input id="qe_nom" autocomplete="off"></div><div><label for="qe_prenom">Prénom</label><input id="qe_prenom" autocomplete="off"></div></div>' +
    '<div><label for="qe_email">E-mail</label><input id="qe_email" type="email" inputmode="email" autocapitalize="none" autocomplete="off"></div>' +
    '<div class="d"><div><label for="qe_tel">Téléphone (facultatif)</label><input id="qe_tel" type="tel" autocomplete="off"></div><div><label for="qe_ville">Ville (facultatif)</label><input id="qe_ville" autocomplete="off"></div></div>' +
    '<div class="r" id="qeV"><button class="p" data-tu="">Vouvoyer</button><button class="p" data-tu="1">Tutoyer</button></div>' +
    '<p class="ko" id="qeE" role="alert"></p><button class="btn" id="qeGo">✉ Envoyer le questionnaire</button><div id="qeO"></div><div id="qeL"></div></div>';
  const $q = id => z.querySelector('#' + id), champs = ['nom', 'prenom', 'email', 'tel', 'ville'];
  const remplir = () => { champs.forEach(k => { $q('qe_' + k).value = QE[k]; }); z.querySelectorAll('[data-tu]').forEach(b => b.classList.toggle('on', !!b.dataset.tu === QE.tu)); };
  const erreur = e => e && e.message === 'code' ? 'Session expirée : rouvrez l\'appli.' : 'Pas de réseau.';
  champs.forEach(k => { $q('qe_' + k).oninput = e => { QE[k] = e.target.value; }; });
  $q('qeV').onclick = e => { const b = e.target.closest('button'); if (b) { QE.tu = !!b.dataset.tu; remplir(); } };
  const chercher = async () => {
    const q = $q('qeQ').value.trim(), R = $q('qeR'); if (q.length < 3) { R.textContent = 'Tapez au moins 3 lettres.'; return; }
    $q('qeB').disabled = true; R.textContent = 'Recherche…'; let r; try { r = await api('qc_client', { q }); } catch (e) { r = { message: erreur(e) }; } $q('qeB').disabled = false;
    if (!r.ok) { R.textContent = r.message || 'Recherche impossible.'; return; }
    R.innerHTML = r.clients.length ? r.clients.map((c, i) => '<button class="p c" data-i="' + i + '"><b>' + esc([c.nom, c.prenom].filter(Boolean).join(' ')) + '</b><br><span class="g">' + esc([c.ville, c.email || 'sans e-mail'].filter(Boolean).join(' · ')) + '</span></button>').join('') : 'Aucune fiche à ce nom : remplissez ci-dessous.';
    R.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const c = r.clients[+b.dataset.i]; champs.forEach(k => { QE[k] = c[k] || ''; }); remplir(); R.textContent = '✓ Coordonnées reprises' + (c.email ? '' : ', e-mail à ajouter'); });
  };
  $q('qeB').onclick = chercher; $q('qeQ').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); chercher(); } };
  const liste = async () => {
    let r; try { r = await api('qc_liste', { t: Date.now() }); } catch (e) { return; } if (!r || !r.ok || !$q('qeL')) return;
    $q('qeT').innerHTML = r.ouvert ? '' : '<p class="g" style="background:#FFF4DC;border-radius:10px;padding:10px"><b>En essai :</b> le questionnaire ne part que vers l\'adresse de Clément.</p>';
    $q('qeL').innerHTML = r.liste.length ? '<h3 style="margin:14px 0 4px;font-size:15px">Derniers envois</h3>' + r.liste.map(x => '<div class="l"><b>' + esc(x.qui) + '</b> ' + (x.rempli ? '<span style="color:#1E8449;font-weight:700">✓ rempli le ' + esc(x.rempli) + '</span>' : '<span class="g">pas encore rempli</span>') + '<br><span class="g">Envoyé le ' + esc(x.le) + ' par ' + esc(x.par) + '</span></div>').join('') : '';
  };
  $q('qeGo').onclick = async () => {
    const E = $q('qeE'), b = $q('qeGo'), p = {}; champs.forEach(k => { p[k] = QE[k].trim(); }); E.textContent = ''; $q('qeO').innerHTML = '';
    if (p.nom.length < 2) { E.textContent = 'Indiquez le nom du praticien.'; return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email)) { E.textContent = 'Indiquez un e-mail valide.'; return; }
    if (!confirm('Envoyer le questionnaire à ' + [p.prenom, p.nom].filter(Boolean).join(' ') + ' (' + p.email + ') ?')) return;
    b.disabled = true; b.textContent = 'Envoi…'; let r; try { r = await api('qc_envoyer', { praticien: p, tu: QE.tu }); } catch (e) { r = { message: erreur(e) + ' Regardez « Derniers envois » avant de renvoyer.' }; }
    b.disabled = false; b.textContent = '✉ Envoyer le questionnaire'; if (!r.ok) { E.textContent = r.message || 'Questionnaire non envoyé.'; return; }
    QE = qeVide(); remplir(); $q('qeQ').value = ''; $q('qeR').textContent = ''; $q('qeO').innerHTML = '<div class="bon">✓ Questionnaire envoyé à ' + esc(p.email) + '</div>'; liste();
  };
  remplir(); liste();
}
