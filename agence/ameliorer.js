// « Demande d'amélioration » : bouton du bandeau, dans Agence, Consommable et Dictée (serveur : Ameliorations.gs).
// L'équipe envoie ; Clément voit en plus, au même endroit, la liste des demandes reçues.
(() => {
  const STATUTS = ['À faire', 'Chez Claude', 'Fait', 'Pas retenu'], CLE = 'am_brouillon', MAX = 3;
  const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const dicter = /\/dicter\//.test(location.pathname), conso = /\/consommable\//.test(location.pathname), PAR = new URLSearchParams(location.search);
  // Ouvert depuis le comparateur installé sur les PC du consommable : ?ameliorer=comparateur&ecran=…
  const COMP = PAR.get('ameliorer') === 'comparateur', APPLI = COMP ? 'Comparateur' : dicter ? 'Dictée' : conso ? 'Consommable' : 'Agence';
  const id = x => document.getElementById(x);
  // Agence et Consommable : envoyer() directement, car api() ferait relire tous les onglets après chaque appel
  const appel = async (op, d) => { try { return await (dicter ? api(op, d || {}) : envoyer(op, d || {})); } catch (x) { return { ok: false, message: 'Pas de réseau ou serveur occupé. Votre texte est gardé, réessayez.' }; } };
  const connecte = () => dicter ? !!(TOKEN || ls.get('ag_code')) : !!(D && D.moi);
  const chef = () => { if (L) return true; const d = typeof D === 'undefined' ? null : D; return !!d && !!d.moi && /^cl[ée]ment$/i.test(d.moi.prenom) && d.voitTout !== false; };
  let L = null, photos = [], jeton = '', filtre = 'À faire', reco = null, envoi = false;
  const lire = () => { try { return localStorage.getItem(CLE) || ''; } catch (x) { return ''; } };
  const garder = v => { try { if (v) localStorage.setItem(CLE, v); else localStorage.removeItem(CLE); } catch (x) {} };
  const css = document.createElement('style');
  css.textContent = `
  #amB { font: inherit; font-size: 12.5px; font-weight: 700; line-height: 1.2; color: #fff; background: rgba(255,255,255,.12); border: 1px solid rgba(255,255,255,.4); border-radius: 20px; padding: 6px 11px; cursor: pointer; white-space: nowrap; }
  #amB[hidden] { display: none; } #amB:hover { background: rgba(255,255,255,.22); } #amB:focus-visible { outline: 2px solid var(--gold); outline-offset: 2px; }
  #amB i { font-style: normal; background: var(--gold); color: #1A1A1A; border-radius: 10px; padding: 1px 6px; margin-left: 5px; font-size: 11.5px; }
  #amB { margin-left: auto; } header .hg #amB { margin-left: 0; } #amB + a { margin-left: 0; }
  @media (max-width: 700px) { header .hg:has(#amB:not([hidden])) { display: block; justify-self: center; } }
  #amF { position: fixed; inset: 0; z-index: 9000; background: rgba(15,35,71,.55); overflow: auto; padding: 16px 10px 40px; }
  #amF .amC { background: #fff; color: #1F2937; max-width: 560px; margin: 0 auto; border-radius: 14px; padding: 16px; }
  #amF h2 { margin: 0; font-size: 19px; } #amF h3 { margin: 22px 0 8px; font-size: 16px; } #amF p { margin: 6px 0 10px; line-height: 1.45; }
  #amF .amT { display: flex; align-items: center; justify-content: space-between; gap: 10px; } #amF .amL2 { display: flex; flex-wrap: wrap; gap: 8px; margin: 10px 0; }
  #amF textarea { width: 100%; box-sizing: border-box; min-height: 110px; font: inherit; font-size: 16px; padding: 10px; border: 1.5px solid var(--line); border-radius: 10px; }
  #amF .amG { font: inherit; font-size: 14px; font-weight: 700; margin: 0; display: inline-block; width: auto; color: #1F2937; background: #fff; border: 1.5px solid var(--line); border-radius: 10px; padding: 9px 12px; cursor: pointer; }
  #amF .amG.on { border-color: var(--gold); background: #FFF8E8; } #amF .amE { font: inherit; font-size: 16px; font-weight: 700; width: 100%; color: #fff; background: var(--navy); border: 0; border-radius: 10px; padding: 13px; cursor: pointer; } #amF .amE:disabled { opacity: .6; }
  #amF .amR { color: #B42318; min-height: 1em; } #amF .amM { font-size: 13px; color: #5B6675; } #amF .amD { border: 1px solid var(--line); border-radius: 10px; padding: 11px; margin: 8px 0; }
  #amF .amD div { white-space: pre-wrap; overflow-wrap: anywhere; margin: 4px 0 8px; } #amF select { font: inherit; font-size: 14px; width: auto; padding: 7px; border: 1.5px solid var(--line); border-radius: 8px; background: #fff; } #amA { display: flex; flex-wrap: wrap; gap: 10px; } #amA img { max-height: 130px; margin: 4px 0 6px; } #amF .amI { display: inline-block; max-width: 100%; } #amF .amQ { background: #EEF4FB; border-radius: 8px; padding: 8px 10px; font-size: 13.5px; } #amF img { max-width: 100%; border-radius: 8px; margin-top: 8px; display: block; }`;
  document.head.appendChild(css);

  const b = document.createElement('button'); b.id = 'amB'; b.type = 'button'; b.title = 'Demande d\'amélioration'; b.setAttribute('aria-label', 'Demande d\'amélioration'); b.hidden = true; b.onclick = ouvrir;
  const tete = document.querySelector('body > header');
  if (dicter) tete.insertBefore(b, tete.querySelector('a')); else tete.querySelector('.hg').appendChild(b);
  function bouton() {
    const n = L ? L.filter(x => x.statut === 'À faire').length : 0, h = '💡 ' + (dicter ? 'Améliorer' : 'Demande d\'amélioration') + (n ? '<i>' + n + '</i>' : '');
    if (b.innerHTML !== h) b.innerHTML = h; b.hidden = !connecte();
  }
  // Le bouton n'apparaît qu'une fois la personne connectée. Dictée ne connaît pas toujours la personne : c'est le serveur qui dit si la liste est pour elle.
  bouton(); const attente = setInterval(() => { bouton(); if (!connecte()) return; clearInterval(attente); if (PAR.has('ameliorer')) ouvrir(); if (window.top === window && (chef() || dicter && !D)) relire(); }, 1000);
  async function relire() { const r = await appel('am_liste'); if (r.ok) { L = r.liste; bouton(); if (id('amZ')) dessinerListe(); } else if (id('amZ') && !L) id('amZ').innerHTML = '<p class="amR">' + e(r.message) + '</p>'; }

  // Écran où se trouve la personne : lu sur les boutons allumés
  function ecran() { if (COMP) return String(PAR.get('ecran') || '').slice(0, 60); const t = s => { const x = document.querySelector(s); return x && x.firstChild ? x.firstChild.textContent.replace(/[^\p{L}\p{N}' ’-]/gu, ' ').replace(/\s+/g, ' ').trim() : ''; }; return dicter ? t('.barre b') || 'Accueil' : t('#sousnav .on') || t('#nav .on'); }

  function ouvrir() {
    if (id('amF')) return; if (!jeton) jeton = String(Date.now());
    const ou = ecran(), SR = window.SpeechRecognition || window.webkitSpeechRecognition, z = document.createElement('div');
    z.id = 'amF'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-modal', 'true'); z.setAttribute('aria-labelledby', 'amH');
    z.innerHTML = '<div class="amC"><div class="amT"><h2 id="amH">Demande d\'amélioration</h2><button type="button" class="amG" id="amX">Fermer</button></div>' +
      '<div id="amS"><p>Quelque chose à corriger, à ajouter ou à simplifier ? Votre demande arrive directement à Clément.</p>' +
      '<textarea id="amI" maxlength="2000" aria-label="Votre demande" placeholder="Ex. : pouvoir ajouter deux photos à la fois"></textarea>' +
      '<div class="amL2">' + (SR ? '<button type="button" class="amG" id="amV">🎤 Dicter</button>' : '') + '<label class="amG">📷 Photo ou capture d\'écran<input type="file" accept="image/*" multiple id="amP" style="display:none"></label></div><div id="amA"></div>' +
      (matchMedia('(pointer: fine)').matches ? '<p class="amM">Copie d\'écran : touches Windows + Maj + S, puis Ctrl + V ici.</p>' : '') + '<p class="amM">Envoyé avec votre prénom et l\'écran ouvert : ' + e(APPLI + (ou ? ', ' + ou : '')) + '.</p><p class="amR" id="amO" role="alert"></p><button type="button" class="amE" id="amG">Envoyer</button></div>' +
      (chef() ? '<h3>Demandes reçues</h3><div id="amZ"><p class="amM">Chargement…</p></div>' : '') + '</div>';
    document.body.appendChild(z); const i = id('amI'); i.value = lire(); i.oninput = () => garder(i.value); dessinerPhoto();
    id('amX').onclick = fermer; z.onclick = v => { if (v.target === z) fermer(); };
    id('amP').onchange = v => { const f = [...v.target.files]; ajouter(f); v.target.value = ''; };
    z.addEventListener('paste', v => { const f = [...(v.clipboardData || {}).items || []].filter(x => x.kind === 'file' && /^image\//.test(x.type)).map(x => x.getAsFile()).filter(Boolean); if (f.length) { v.preventDefault(); ajouter(f); } });
    if (SR) id('amV').onclick = () => dicterTexte(SR);
    id('amG').onclick = () => envoyerDemande(ou);
    if (chef()) { if (L) dessinerListe(); relire(); } else i.focus();
  }
  function fermer() { if (reco) { try { reco.stop(); } catch (x) {} } const z = id('amF'); if (z) z.remove(); b.focus(); }
  addEventListener('keydown', v => { if (v.key === 'Escape' && id('amF')) fermer(); });
  function dicterTexte(SR) {
    if (reco) { reco.stop(); return; }
    const v = id('amV'), r = reco = new SR(); r.lang = 'fr-FR'; r.interimResults = false; r.continuous = false; v.classList.add('on'); v.textContent = '🎤 J\'écoute… toucher pour arrêter';
    r.onresult = x => { const i = id('amI'); if (!i) return; const t = [...x.results].map(y => y[0].transcript).join(' ').trim(); if (t) { i.value = (i.value.trim() ? i.value.trim() + ' ' : '') + t; garder(i.value); } };
    r.onerror = x => { if (id('amO') && x.error === 'not-allowed') id('amO').textContent = 'Le micro est bloqué pour cette page.'; };
    r.onend = () => { reco = null; const w = id('amV'); if (w) { w.classList.remove('on'); w.textContent = '🎤 Dicter'; } };
    try { r.start(); } catch (x) { r.onend(); }
  }
  function reduire(f) {
    return new Promise((ok, ko) => { const u = URL.createObjectURL(f), im = new Image(); im.onerror = () => { URL.revokeObjectURL(u); ko(); };
      im.onload = () => { const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .8)); }; im.src = u; });
  }
  let file = Promise.resolve();   // une image à la fois : le maximum reste juste même si on colle vite
  function ajouter(l) { file = file.then(() => ajouterUn(l)); }
  async function ajouterUn(l) {
    const o = id('amO'); if (!o || envoi) return; o.textContent = '';
    for (const f of l) { if (photos.length >= MAX) { o.textContent = MAX + ' images au maximum par demande.'; break; } try { photos.push(await reduire(f)); } catch (x) { o.textContent = 'Cette image est illisible.'; } }
    dessinerPhoto();
  }
  function dessinerPhoto() {
    const a = id('amA'); if (!a) return;
    a.innerHTML = photos.map((p, k) => '<span class="amI"><img alt="Image jointe ' + (k + 1) + '" src="' + p + '"><button type="button" class="amG" aria-label="Enlever l\'image ' + (k + 1) + '">Enlever</button></span>').join('');
    a.querySelectorAll('button').forEach((y, k) => { y.onclick = () => { if (envoi) return; photos.splice(k, 1); dessinerPhoto(); }; });
  }
  async function envoyerDemande(ou) {
    const t = id('amI').value.trim(), g = id('amG'), o = id('amO'); o.textContent = ''; if (envoi) return;
    if (t.length < 5) { o.textContent = 'Écrivez votre demande en quelques mots.'; id('amI').focus(); return; }
    envoi = true; await file; g.disabled = true; g.textContent = 'Envoi…';
    const r = await appel('am_envoyer', { texte: t, appli: APPLI, ecran: ou, photos: photos.map(x => x.split(',')[1]), jeton }); envoi = false;
    if (!r.ok) { if (id('amG')) { g.disabled = false; g.textContent = 'Envoyer'; o.textContent = r.message || 'Envoi impossible, réessayez.'; } return; }
    garder(''); photos = []; jeton = '';
    if (id('amS')) id('amS').innerHTML = '<p style="font-size:17px;font-weight:700">✓ Demande envoyée à Clément. Merci !</p>' + (r.sansPhoto ? '<p class="amR">Une image n\'a pas pu être jointe, le texte est bien parti.</p>' : '');
    if (chef()) relire();
  }

  // ----- Liste des demandes reçues (Clément) -----
  function dessinerListe() {
    const z = id('amZ'), l = L.filter(x => x.statut === filtre);
    z.innerHTML = '<div class="amL2">' + STATUTS.map(s => '<button type="button" class="amG' + (s === filtre ? ' on' : '') + '" data-f="' + s + '">' + s + ' (' + L.filter(x => x.statut === s).length + ')</button>').join('') + '</div>' +
      (l.map(x => '<div class="amD" data-n="' + e(x.n) + '"><b>' + e(x.par) + '</b> <span class="amM">' + e(x.le) + ' · ' + e(x.appli + (x.ecran ? ', ' + x.ecran : '')) + '</span><div>' + e(x.texte) + '</div>' +
        (x.suivi ? '<div class="amQ"><b>Claude :</b> ' + e(x.suivi) + '</div>' : '') +
        '<select aria-label="Où en est cette demande">' + STATUTS.map(s => '<option' + (s === x.statut ? ' selected' : '') + '>' + s + '</option>').join('') + '</select> <button type="button" class="amG" data-tr>➜ Transférer à Claude</button>' + (x.images ? ' <button type="button" class="amG" data-ph>📷 ' + (x.images > 1 ? 'Voir les ' + x.images + ' images' : 'Voir l\'image') + '</button>' : '') + '<p class="amM" data-in hidden></p></div>').join('') || '<p class="amM">' + (filtre === 'À faire' ? 'Aucune demande en attente.' : 'Rien ici.') + '</p>');
    z.querySelectorAll('[data-f]').forEach(y => { y.onclick = () => { filtre = y.dataset.f; dessinerListe(); }; });
    z.querySelectorAll('.amD').forEach(c => {
      const x = L.find(y => y.n === c.dataset.n), s = c.querySelector('select'), p = c.querySelector('[data-ph]'), i = c.querySelector('[data-in]');
      s.onchange = async () => { s.disabled = true; const r = await appel('am_statut', { n: x.n, statut: s.value }); if (!r.ok) { s.disabled = false; s.value = x.statut; alert(r.message); return; } x.statut = s.value; bouton(); if (id('amZ')) dessinerListe(); };
      c.querySelector('[data-tr]').onclick = async v => {
        const t = 'Demande d\'amélioration ' + x.n + ', de ' + x.par + ', le ' + x.le + ' (' + x.appli + (x.ecran ? ', ' + x.ecran : '') + ') : « ' + x.texte + ' »' + (x.images ? ' Images jointes : ' + x.images + ', dans le Drive, dossier « Demandes d\'amélioration (images) ».' : '') + ' Prépare la modification et montre-la-moi avant de la mettre en ligne.';
        let copie = false; try { await navigator.clipboard.writeText(t); copie = true; } catch (y) {}
        i.hidden = false; i.textContent = copie ? '✓ Copié. Collez-le dans la discussion du projet Claude pour qu\'il s\'en occupe tout de suite.' : 'Copiez ce texte dans la discussion du projet Claude : ' + t;
        v.target.disabled = true; const r = await appel('am_statut', { n: x.n, statut: 'Chez Claude' }); v.target.disabled = false;
        if (r.ok) { x.statut = 'Chez Claude'; s.value = x.statut; bouton(); } else i.textContent += ' (Le statut n\'a pas pu être changé.)';
      };
      if (p) p.onclick = async () => { p.disabled = true; p.textContent = 'Ouverture…'; for (let k = 0; k < x.images; k++) { const r = await appel('am_photo', { n: x.n, i: k }); if (!r.ok) { alert(r.message); continue; } const im = new Image(); im.alt = 'Image jointe à la demande'; im.src = 'data:image/jpeg;base64,' + r.base64; c.appendChild(im); } p.remove(); };
    });
  }
  // Notification touchée : Dictée s'ouvre avec ?jour=amel, on montre la liste
  if (dicter && PAR.get('jour') === 'amel') relire().then(() => { if (connecte()) ouvrir(); });
})();
