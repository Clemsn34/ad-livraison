// Onglet « Classeurs » de l'Agence : fabrique le carnet d'entretien remis à chaque client installé (à partir de 3 appareils).
// Les fiches sont dans un dossier privé du Drive et arrivent par le serveur : rien n'est gardé dans ce dépôt public.
(() => {
  const $ = id => document.getElementById(id), MINI = 3, SIMPLE = 'simple', AUCUNE = 'aucune';
  const TYPES = [['maintenance', 'Fiche de maintenance annuelle'], ['journalier', 'Entretien journalier'], ['notice', 'Notice, déclaration CE'], ['couverture', 'Couverture'], ['coordonnees', 'Dernière page (logo et adresse)'], ['intercalaires', 'Sommaire des intercalaires'], ['liaison', 'Cahier de liaison'], ['tranche', 'Tranches à découper'], ['ignorer', 'Ne pas utiliser']];
  const PRINCIPAL = /fauteuil|radio|panoramique|scanner|st[ée]rilisation|compresseur/i, LISTE_SEULE = /[ée]clairage/i;
  const net = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim();
  let L = null, C = null, tout = false, voirFiches = false;
  const cacheFiches = {};

  // ---------- Reconnaître les fiches ----------
  // Lot exporté le 31/12/2026 : beaucoup de fichiers portent le nom d'une autre fiche, le bon nom est celui du titre écrit dessus (relu un par un)
  const LOT = { 14: 'Belmont TB Compass', 15: 'Belmont Clesta', 13: 'Belmont Eurus S8 Swing', 16: 'Airel Quetin K2', 17: 'Airel Quetin Ortho', 18: 'Airel Quetin PE9', 19: 'Miglionico NG / NT', 20: 'Miglionico N1L', 26: 'Melag 40B+ / 44B+', 27: 'Melag 323', 28: 'Melag Melatherm MT10 / Melatherm 10', 29: 'Gamasonic SNC17 / SNC17ED', 30: 'Cattani Turbo-Smart', 31: 'Cattani Micro-Smart', 32: 'Cattani compresseur 3 postes', 33: 'Cattani compresseur 2 postes', 34: '', 35: 'Carestream CS8100 2D / CS8100SC 2D', 36: 'Carestream CS8100 3D / CS8100SC 3D', 37: 'Carestream CS8200 3D / CS8200SC 3D', 38: 'Vatech Green X', 39: 'Vatech Smart 2', 40: 'MGF compresseur', 41: 'NSK iCare+' };
  // Vide : la seconde « Cattani 2 postes », en double
  // Fiches parties avec les filtres d'un compresseur Dürr : la colonne de gauche est refaite à l'ajout. Panoramiques : liste reprise telle quelle de la fiche
  // sœur du même lot (n° indiqué). Cattani : aucune bonne source, donc des lignes à remplir par le technicien, sans référence inventée.
  const RETOUCHE = { 31: 0, 32: 0, 33: 0, 35: 37, 39: 38 };
  // Nom de fichier → type et nom lisible (les noms du dossier du NAS sont connus)
  function deviner(fichier) {
    const b = String(fichier).normalize('NFC').replace(/\.\w+$/, ''), n = net(b);
    const lot = /_20261231_033019_(\d{4})$/.exec(b); if (lot && LOT[+lot[1]] !== undefined) return LOT[+lot[1]] ? { type: 'maintenance', nom: LOT[+lot[1]], retouche: RETOUCHE[+lot[1]] } : { type: 'double', nom: b.replace(/_\d{8}_.*$/, '') };
    if (/^(ancienne|doublon) /.test(n)) return { type: 'ignorer', nom: b };   // fiches gardées sur le NAS mais remplacées
    if (/^skm /.test(n) || /^sans titre a4$/.test(n)) return { type: 'ignorer', nom: b };
    if (/^sans titre a4/.test(n)) return { type: 'intercalaires', nom: 'Sommaire des intercalaires' };
    if (/^alternative dentaire a4/.test(n)) return { type: 'coordonnees', nom: 'Dernière page (logo et adresse)' };
    if (/^alternative( \d+)?$/.test(n)) return { type: 'couverture', nom: 'Couverture' };
    if (/^carnet d entretien/.test(n)) return { type: 'tranche', nom: 'Tranches à découper' };
    if (/^simple clean minimalist planner/.test(n) || /liaison/.test(n)) return { type: 'liaison', nom: 'Cahier de liaison' };
    if (/^[12]$/.test(n)) return { type: 'journalier', nom: 'Entretien journalier fauteuil, page ' + n };
    const nom = b.replace(/_\d{8}_\d{6}_\d{4}$/, '').replace(/\s*_\s*/g, ' / ').replace(/\s+/g, ' ').trim();
    if (/journalier|quotidien|hebdo/.test(n)) return { type: 'journalier', nom };
    if (/^dc |\bce$|notice|manuel|mode d emploi|guide|declaration/.test(n)) return { type: 'notice', nom };
    return { type: 'maintenance', nom };
  }
  const MARQUES = ['belmont', 'xo', 'airel', 'miglionico', 'carestream', 'vatech', 'durr', 'melag', 'oudin', 'faro', 'zenium', 'nsk', 'acteon', 'satelec', 'dexis', 'cattani', 'ems', 'euronda', 'owandy', 'gamasonic', 'ekom', 'cefla', 'mgf', 'mocom', 'kavo', 'sirona', 'planmeca', 'bien air', 'w h', 'meunier', 'ferlain', '3shape', 'medit', 'kerr'];
  const BANAL = new Set('dental care quetin carus dc ce de du la le les d l et fiche fiches entretien maintenance annuelle annuel journalier notice manuel guide mode emploi utilisation declaration conformite autoclave compresseur aspiration fauteuil unit moteur appareil dentaire litres systeme page'.split(' '));
  const GENRES = new Set(['autoclave', 'compresseur', 'aspiration', 'fauteuil', 'unit', 'moteur']);
  const marquesDe = s => { const t = ' ' + net(s) + ' '; return MARQUES.filter(m => t.indexOf(' ' + m + ' ') >= 0); };
  // Note de correspondance entre une fiche et un appareil : tout le modèle écrit sur la fiche doit se retrouver dans la désignation
  function note(fiche, a) {
    const des = net(a.marque + " " + a.designation).replace(/(\d) ?l\b/g, "$1"), mf = marquesDe(fiche.nom), ma = marquesDe(des);
    if (mf.length && !mf.some(m => ma.includes(m))) return 0;
    let best = 0;
    fiche.nom.split(/\s*(?:\/|,| ou )\s*/i).forEach(alt => {
      let mots = net(alt).split(' ').filter(w => w && !BANAL.has(w) && !MARQUES.includes(w)); if (!mots.length) { const g = net(alt).split(' ').filter(w => GENRES.has(w)); if (mf.length && g.length && g.every(w => (' ' + des + ' ').indexOf(' ' + w + ' ') >= 0)) best = Math.max(best, 5); return; }
      let bouts = mots.join(' ').match(/[a-z]+|\d+/g); const court = bouts.length > 2 && bouts[bouts.length - 1] === 's';
      if (court) bouts = bouts.slice(0, -1);
      const lg = bouts.join('').length; if (lg < (mf.length ? 2 : 3)) return;
      if (new RegExp('(^| )' + bouts.join(' ?') + (court ? '( ?s)?' : '') + '( |$)').test(des)) best = Math.max(best, lg * 10);
      else if (mots.length > 1 && mots.every(w => (' ' + des + ' ').indexOf(' ' + w + ' ') >= 0)) best = Math.max(best, lg * 10 - 5);
    });
    return best;
  }
  function choisir(type, a) { let m = null, s = 0; L.fiches.filter(f => f.type === type).forEach(f => { const x = note(f, a); if (x > s) { s = x; m = f; } }); return m; }
  const ficheAuto = a => { const f = choisir('maintenance', a); return f ? f.id : LISTE_SEULE.test(a.categorie) || !(PRINCIPAL.test(a.categorie) || /^autre$/i.test(a.categorie)) ? AUCUNE : SIMPLE; };

  // ---------- Écran d'accueil ----------
  async function charger() { const r = await api('cl_liste'); if (!r.ok) throw new Error(r.message); L = r; }
  window.vueClasseurs = async () => {
    const main = $('main');
    if (!L) {
      main.innerHTML = '<h2>📒 Classeurs de suivi du matériel</h2><p class="sub">Chargement…</p>';
      try { await charger(); } catch (e) { if (e.message !== 'expire') main.innerHTML = '<h2>📒 Classeurs de suivi du matériel</h2><div class="vide">' + esc(e.message || 'Connexion impossible.') + '</div>'; return; }
      if (onglet !== 'classeurs' || $('main') !== main) return;
    }
    C ? ecran() : accueil();
  };
  function accueil() {
    const main = $('main'), fait = {}; L.faits.forEach(f => { if (f.install) fait[f.install] = 1; });
    const J = 86400000, l = D.installations.filter(i => i.statut !== 'Annulée' && !fait[i.n]).map(i => ({ i, d: jour(i.date) })).filter(x => tout || (x.d && x.d - auj < 45 * J && auj - x.d < 120 * J)).sort((a, b) => (b.d || 0) - (a.d || 0));
    main.innerHTML = '<h2>📒 Classeurs de suivi du matériel</h2><p class="sub">Choisissez le client : le matériel et les numéros de série viennent de sa facture, les fiches s\'ajoutent toutes seules et le classeur se range dans son dossier.</p>' +
      (L.fiches.length ? '' : '<div class="card" style="border-color:var(--gold);background:#FFF8E8"><b style="color:var(--navy)">Première utilisation : ajoutez les fiches</b><p class="meta">Ouvrez « Les fiches » en bas de page, cliquez sur « Ajouter des fiches », puis sélectionnez tous les fichiers du dossier Z:\\CLASSEUR CARNET D ENTRETIEN. C\'est à faire une seule fois.</p></div>') +
      '<div class="card"><b style="color:var(--navy);font-size:15px">Client déjà installé</b><div class="meta" style="margin-bottom:8px">Retrouve tout le matériel qu\'il nous a acheté, dans toutes ses factures.</div><div class="toolbar" style="margin:0"><input id="clQ" list="cabs" placeholder="Nom du cabinet ou du praticien" style="flex:1;min-width:200px"><button class="btn" id="clGo">Retrouver son matériel</button></div><p class="err" id="clE"></p><div id="clCh"></div></div>' + datalistCabs() +
      '<div class="sec grp">Installations sans classeur <em>' + l.length + '</em></div>' +
      (l.map(x => '<div class="card"><div class="row" style="flex-wrap:wrap"><div style="flex:1;min-width:220px"><b style="color:var(--navy);font-size:15px">' + esc(x.i.cabinet) + '</b>' + (x.i.praticien && x.i.praticien !== x.i.cabinet ? ' · ' + esc(x.i.praticien) : '') + '<div class="meta">' + esc(x.i.date) + ' · ' + esc(x.i.statut) + (x.i.materiel ? ' · ' + esc(String(x.i.materiel).slice(0, 160)) : '') + '</div></div><button class="btn" data-n="' + esc(x.i.n) + '">Préparer</button></div></div>').join('') || '<div class="vide">Rien en attente.</div>') +
      '<button class="btn-light" id="clTout">' + (tout ? 'Seulement les installations récentes' : 'Voir toutes les installations') + '</button>' +
      '<div class="sec grp">Classeurs faits <em>' + L.faits.length + '</em></div>' + (L.faits.slice(0, 40).map(f => '<div class="card"><div class="row" style="flex-wrap:wrap"><div style="flex:1;min-width:220px"><b style="color:var(--navy)">' + esc(f.cabinet) + '</b><div class="meta">' + esc(f.date) + ' · ' + f.appareils + ' appareils · par ' + esc(f.par) + ' · dossier « ' + esc(f.dossier) + ' »</div></div><button class="btn" data-imp="' + esc(f.id) + '">🖨 Imprimer</button><button class="btn-light" data-ouvrir="' + esc(f.id) + '">⬇ Télécharger</button><button class="btn-light" data-n="' + esc(f.install) + '" data-cid="' + esc(f.cabId) + '" data-cab="' + esc(f.cabinet) + '">Refaire</button></div></div>').join('') || '<div class="vide">Aucun classeur pour l\'instant.</div>') +
      '<div class="sec grp">Les fiches <em>' + L.fiches.length + '</em></div><button class="btn-light" id="clVF">' + (voirFiches ? 'Fermer' : 'Voir et ajouter des fiches') + '</button><div id="clF"></div>';
    main.querySelectorAll('[data-n]').forEach(b => { b.onclick = () => preparer(b, b.dataset.n ? { n: b.dataset.n } : { cabId: b.dataset.cid, cabinet: b.dataset.cab, complet: true }); });
    main.querySelectorAll('[data-ouvrir]').forEach(b => { b.onclick = () => pratOuvrir(b, b.dataset.ouvrir); });
    main.querySelectorAll('[data-imp]').forEach(b => { b.onclick = () => imprimerFait(b); });
    $('clTout').onclick = () => { tout = !tout; accueil(); };
    $('clVF').onclick = () => { voirFiches = !voirFiches; accueil(); if (voirFiches) $('clF').scrollIntoView({ block: 'start' }); };
    $('clGo').onclick = async e => {
      const b = e.currentTarget, v = $('clQ').value.trim(), c = D.cabinets.find(x => net(x.nom) === net(v)); if (v.length < 3) { $('clE').textContent = 'Tapez au moins 3 lettres du nom.'; return; }
      if (c) { preparer(b, { cabId: c.id, cabinet: c.nom, complet: true }); return; }
      b.disabled = true; b.textContent = 'Recherche…'; await chercherExb(v, $('clCh'), x => { const k = D.cabinets.find(y => net(y.nom) === net(x.nom)); return { cabId: k ? k.id : '', cabinet: x.nom, exId: x.id, complet: true }; }); b.disabled = false; b.textContent = 'Retrouver son matériel';
    };
    $('clQ').onkeydown = e => { if (e.key === 'Enter') $('clGo').click(); };
    if (voirFiches) listeFiches();
  }

  // Fiches Extrabat qui ressemblent au nom tapé
  async function chercherExb(q, z, quoi) {
    z.innerHTML = '<div class="meta">Recherche dans Extrabat…</div>';
    let r; try { r = await api('install_exb_chercher', { q }); } catch (e) { r = { ok: false, message: 'Connexion impossible.' }; }
    if (!z.isConnected) return;
    const l = r.ok ? r.propositions || [] : [];
    z.innerHTML = l.length ? '<div class="meta">Choisissez sa fiche Extrabat :</div>' + l.map((x, i) => '<div class="row" style="padding:7px 0;border-bottom:1px solid var(--line)"><div style="flex:1"><b style="color:var(--navy)">' + esc(x.nom) + '</b><div class="meta">' + esc([x.adresse, x.tel].filter(Boolean).join(' · ')) + '</div></div><button class="btn-light" data-x="' + i + '">C\'est lui</button></div>').join('') : '<div class="meta">' + esc(r.ok ? 'Aucune fiche trouvée pour « ' + q + ' ».' : r.message) + '</div>';
    z.querySelectorAll('[data-x]').forEach(b => { b.onclick = () => preparer(b, quoi(l[b.dataset.x])); });
  }

  // ---------- Les fiches ----------
  function listeFiches() {
    const z = $('clF'); if (!z) return;
    z.innerHTML = '<div class="card" style="margin-top:8px"><p class="meta" style="margin-top:0">Une fiche se place toute seule quand son nom reprend la marque et le modèle de la facture, par exemple « NSK iClave 24 ». Séparez plusieurs modèles par « / ».</p>' +
      '<label class="btn" style="display:inline-block;margin:0">➕ Ajouter des fiches<input type="file" id="clUp" multiple accept="image/png,image/jpeg,application/pdf" style="display:none"></label><p class="err" id="clUE"></p>' +
      '<div class="tw"><table><tr><th>Nom</th><th>Utilisation</th><th></th></tr>' + L.fiches.map(f => '<tr><td><input data-f="' + esc(f.id) + '" data-k="nom" value="' + esc(f.nom) + '" style="min-width:230px"></td><td><select data-f="' + esc(f.id) + '" data-k="type">' + TYPES.map(t => '<option value="' + t[0] + '"' + (t[0] === f.type ? ' selected' : '') + '>' + t[1] + '</option>').join('') + '</select></td><td style="white-space:nowrap"><button class="btn-light" data-voir="' + esc(f.id) + '">👁</button> <button class="btn-light" data-ret="' + esc(f.id) + '" title="Retirer">🗑</button></td></tr>').join('') + '</table></div></div>';
    $('clUp').onchange = e => ajouterFiches([...e.target.files]);
    z.querySelectorAll('[data-k]').forEach(x => { x.onchange = async () => { x.disabled = true; const r = await api('cl_fiche_maj', { id: x.dataset.f, [x.dataset.k]: x.value }); x.disabled = false; if (!r.ok) { alert(r.message); return; } Object.assign(L.fiches.find(f => f.id === x.dataset.f), r.fiche); }; });
    z.querySelectorAll('[data-voir]').forEach(b => { b.onclick = async () => { const w = window.open('', '_blank'); b.disabled = true; try { const f = await lireFiche(b.dataset.voir), u = URL.createObjectURL(new Blob([f.octets], { type: f.mime })); if (w) w.location = u; else location.href = u; } catch (e) { if (w) w.close(); alert(e.message); } b.disabled = false; }; });
    z.querySelectorAll('[data-ret]').forEach(b => { b.onclick = async () => { const f = L.fiches.find(x => x.id === b.dataset.ret); if (!confirm('Retirer la fiche « ' + f.nom + ' » ?')) return; b.disabled = true; const r = await api('cl_fiche_maj', { id: f.id, retirer: true }); if (!r.ok) { alert(r.message); b.disabled = false; return; } L.fiches = L.fiches.filter(x => x !== f); accueil(); }; });
  }
  const b64 = async blob => { const u = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
  const octets = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function image(blob) { const im = new Image(), u = URL.createObjectURL(blob); im.src = u; await im.decode(); URL.revokeObjectURL(u); return im; }
  // Les grandes images sont allégées sans perte visible : le classeur reste rapide à ouvrir et à imprimer
  async function alleger(f) {
    if (f.type === 'application/pdf') return { mime: f.type, blob: f };
    const im = await image(f), k = Math.min(1, 2400 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    const j = await new Promise(r => c.toBlob(r, 'image/jpeg', .92));
    return j.size < f.size || f.type !== 'image/png' ? { mime: 'image/jpeg', blob: j } : { mime: 'image/png', blob: f };
  }
  async function retoucher(f, no, fs) {
    const im = await image(f), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = im.naturalWidth; c.height = im.naturalHeight; g.drawImage(im, 0, 0);
    const k = c.width / 2000, x = 60 * k, y = 400 * k, l = 520 * k, h = 930 * k;
    g.fillStyle = '#fff'; g.fillRect(x, y, l, h);
    if (no) {
      const s = fs.find(q => q.name.includes('_20261231_033019_' + String(no).padStart(4, '0'))); if (!s) throw new Error('à envoyer en même temps que toutes les autres fiches du dossier');
      const i2 = await image(s), k2 = i2.naturalWidth / 2000; g.drawImage(i2, 60 * k2, 400 * k2, 520 * k2, 930 * k2, x, y, l, h);
    } else {
      g.fillStyle = '#0a3fa8'; g.font = Math.round(36 * k) + 'px "Segoe UI", Arial, sans-serif'; g.fillText('Pièces remplacées :', 97 * k, 500 * k);
      g.strokeStyle = '#9aa3b2'; g.lineWidth = Math.max(1, 2 * k); for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(97 * k, (590 + i * 90) * k); g.lineTo(560 * k, (590 + i * 90) * k); g.stroke(); }
    }
    return new Promise(r => c.toBlob(r, 'image/png'));
  }
  async function ajouterFiches(fs) {
    const e = $('clUE'), ko = []; let ok = 0, passe = 0, corr = 0, dbl = 0; if (!fs.length) return; $('clUp').disabled = true;
    for (let i = 0; i < fs.length; i++) {
      const f = fs[i], d = deviner(f.name); e.style.color = 'var(--muted)'; e.textContent = 'Envoi ' + (i + 1) + ' sur ' + fs.length + ' : ' + f.name + '…';
      if (d.type === 'ignorer') { passe++; continue; } if (d.type === 'double') { dbl++; continue; }
      try { const a = await alleger(d.retouche === undefined ? f : await retoucher(f, d.retouche, fs)), r = await api('cl_fiche_ajouter', { nom: d.nom, type: d.type, mime: a.mime, base64: await b64(a.blob) }); if (!r.ok) throw new Error(r.message); L.fiches = L.fiches.filter(x => !(r.remplace || []).includes(x.id)).concat(r.fiche); ok++; if (d.retouche !== undefined) corr++; }
      catch (x) { ko.push(f.name + ' (' + x.message + ')'); }
    }
    L.fiches.sort((a, b) => a.nom.localeCompare(b.nom)); accueil();
    const z = $('clUE'); if (z) { z.style.color = ko.length ? '' : 'var(--ok)'; z.textContent = ok + ' fiche(s) ajoutée(s).' + (passe ? ' ' + passe + ' modèle(s) d\'impression laissé(s) de côté.' : '') + (corr ? ' ' + corr + ' fiche(s) corrigée(s) : les filtres d\'un compresseur Dürr y étaient restés.' : '') + (dbl ? ' ' + dbl + ' fiche en double laissée de côté.' : '') + (ko.length ? ' Non ajoutées : ' + ko.join(', ') : ''); }
  }
  async function lireFiche(id) {
    if (!cacheFiches[id]) { const r = await api('cl_fiche', { id }); if (!r.ok) throw new Error(r.message); cacheFiches[id] = { mime: r.mime, octets: octets(r.base64) }; }
    return cacheFiches[id];
  }

  // ---------- Préparer un classeur ----------
  const cleSerie = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const isoDe = s => { const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(s || ''); return m ? m[3] + '-' + m[2] + '-' + m[1] : /^\d{4}-/.test(s || '') ? s.slice(0, 10) : ''; };
  const frDe = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; };
  // « Belmont EXPO fauteuil … ambidextre sans » : mots coupés en fin de ligne de facture et mention d'exposition retirés
  const propre = s => String(s || '').replace(/\sEXPO(?=\s)/, '').replace(/(\s+(sans|avec|et|de|du|des|pour|sur|en|à|N))+\s*$/i, '').trim();
  // Écritures vues dans les vraies factures : « n°série AC25… », « n° T534… », « BELMONT Option DURR DENTAL CAS1 … n° … »
  const propreFacture = t => String(t || '').replace(/(sans\s+)?n\s*[°º]\s*(?:de\s+)?s[ée]rie\s*:?[ \t]*(?=[A-Z0-9\-\/]*\d)/gi, (x, sans) => sans ? x : 'N° ').replace(/\bn[°º]/g, 'N°').replace(/(^|\n)[A-ZÉ ]{2,20} Option (?=D[UÜ]RR DENTAL)/g, '$1');
  const lireLignes = t => lireFactureMateriel(propreFacture(t));
  // Client déjà installé : les pièces détachées sans numéro de série restent visibles, décochées
  const PIECE = /^(?:\S+ )?(pompe|r[ée]servoir|moteur de|vanne|membrane|roulette|bocal|raccord|filtre|platine|extension|v[ée]rin|frein|cordon|cartouche|sonde|joint|tuyau|carte|kit|cache|touche|bloc|ampoule|interrupteur|[ée]lectrovanne|embout|poign[ée]e|robinet|ressort)\b/i;
  const docteur = t => { const l = String(t || '').match(/\b[Dd][Rr]\.?\s+(?:[A-ZÀ-Ý][a-zà-ÿ-]+\s+)?[A-ZÀ-Ý][A-Za-zÀ-ÿ-]+/g) || []; return l.length === 1 ? l[0].replace(/^dr\.?/i, 'Dr') : ''; };
  // Même appareil, même docteur : le plus récent remplace l'ancien, qui reste visible et décoché
  function remplaces() { const v = C.lignes.filter(a => a.on && a.dr); v.forEach(a => { if (v.some(b => b !== a && b.on && net(b.dr) === net(a.dr) && b.date > a.date && net(b.base) === net(a.base))) { a.on = false; a.note = 'sans doute remplacé depuis'; } }); }
  // N° corrigé sur place par un technicien : il remplace celui de la facture
  const vraie = (facture, serie) => (serie && C && C.corriges || {})[facture + '|' + String(serie).toUpperCase().replace(/[^A-Z0-9]/g, '')] || serie || '';
  function ligne(x, date) { const a = { on: PRINCIPAL.test(x.categorie || '') || LISTE_SEULE.test(x.categorie || '') || (!!x.serie && /^autre$/i.test(x.categorie || '')), marque: x.marque || '', designation: propre(x.designation), serie: vraie(x.facture, x.serie), categorie: x.categorie || 'Autre', date: isoDe(x.installeLe) || date || '', facture: x.facture || '', manuel: false }; a.fiche = ficheAuto(a); return a; }
  // Une facture relue ou du matériel déjà enregistré ne crée pas de doublon ; un numéro manquant est complété
  function ajouterLignes(l) {
    l.forEach(a => {
      const s = cleSerie(a.serie), d = net(a.designation), meme = C.lignes.find(b => s ? cleSerie(b.serie) === s : !b.serie && net(b.designation) === d && b.facture === a.facture);
      if (meme) return;
      const vide = s && !C.complet && C.lignes.find(b => !b.serie && net(b.designation) === d); if (vide) { vide.serie = a.serie; vide.facture = a.facture; return; }
      C.lignes.push(a);
    });
  }
  async function preparer(b, quoi) {
    const t = b.textContent; b.disabled = true; b.textContent = 'Lecture…';
    let r; try { r = await api('cl_prep', quoi); } catch (e) { r = { ok: false, message: 'Connexion impossible.' }; }
    if (!r.ok) { b.disabled = false; b.textContent = t; alert(r.message); return; }
    C = Object.assign({ lignes: [], lues: {}, liaison: 2, joindre: false, tranche: true, journalier: null, ko: '' }, r);
    if (C.dossier) C.dossierId = C.dossier.id;
    if (r.saisie && r.saisie.lignes) { C.lignes = r.saisie.lignes; C.lignes.forEach(a => { a.serie = vraie(a.facture, a.serie); }); C.date = r.saisie.date || C.date; C.liaison = r.saisie.liaison || 2; C.journalier = r.saisie.journalier || null; C.tranche = r.saisie.tranche !== false; (r.saisie.lues || []).forEach(c => { C.lues[c] = { ok: true }; }); C.lignes.forEach(a => { if (![SIMPLE, AUCUNE].includes(a.fiche) && !L.fiches.some(f => f.id === a.fiche)) a.fiche = ficheAuto(a); }); C.repris = true; }
    else {
      ajouterLignes(r.parc.filter(a => !r.install || !a.install || a.install === r.install).map(a => ligne(a, C.date)));
      if (!C.lignes.some(a => a.on)) {
        // Factures de matériel proches de l'installation (sinon la plus récente)
        const m = C.factures.filter(f => f.materiel), p = m.filter(f => !C.date || Math.abs(new Date(f.date) - new Date(C.date)) < 100 * 86400000), pres = C.complet ? m : C.date ? p : m.slice(0, 1);
        window.scrollTo(0, 0); ecran();
        let k = 0; for (const f of C.complet ? pres : pres.slice(0, 5)) { if (!C) return; const z = $('clE'); if (z) z.textContent = 'Lecture des factures : ' + (++k) + ' sur ' + pres.length + '…'; await lireFacture(f.code, true); } if (C) { C.ko = ''; if (C.complet) remplaces(); }
      }
    }
    window.scrollTo(0, 0); if (C) ecran();
  }
  async function lireFacture(code, muet) {
    code = String(code).toUpperCase().replace(/\s/g, ''); const f = C.factures.find(x => x.code === code), c = C; if (c.lues[code] && c.lues[code].ok) return;
    c.ko = ''; let txt = '', b = null, err = '';
    // Client déjà installé : les lignes d'Extrabat suffisent (rapide), le PDF seulement si rien n'y est reconnu
    let l = c.complet && f && f.texte ? lireLignes('\n' + f.texte) : [];
    if (!l.length) try { const r = await api('facture_pdf', { code }); if (r.ok) { b = r.base64; code = r.code || code; txt = await textePdf(b); } else err = r.message; } catch (e) { err = e.message; }
    if (!l.length) l = txt ? lireLignes(txt) : [];
    if (!l.length && f && f.texte) l = lireLignes('\n' + f.texte);   // PDF absent : lignes lues dans Extrabat
    if (C !== c) return;
    if (!l.length) { c.ko = err && !f ? err : 'Aucun appareil reconnu dans ' + code + ' : ajoutez-le à la main.'; if (!muet) ecran(); return; }
    c.ko = ''; c.lues[code] = { ok: true, base64: b }; const date = (c.complet ? f && f.date : c.date || (f && f.date)) || c.date || ''; if (!c.date && !c.complet) c.date = date;
    ajouterLignes(l.map(x => {
      const a = ligne(Object.assign({ facture: code }, x), date); if (!c.complet) return a;
      a.designation = a.designation.replace(/\s+(1\/2 heure|Forfait|Remise en fonction)\b.*$/i, '').replace(/^(CATTANI .{6,}?)\s+(Moteur )?Aspiration Cattani.*$/i, '$1'); a.designation = a.designation.replace(/\s+(Standard ambidextre|avec capot d.insonorisation|avec crachoir|int[ée]gr[ée] dans le fauteuil).*$/i, ''); a.base = a.designation;
      if (!a.serie && PIECE.test(a.designation.slice(a.marque.length).trim())) { a.on = false; a.fiche = AUCUNE; }
      a.dr = f ? docteur(f.titre) : ''; if (a.dr) a.designation += ' (' + a.dr + ')'; return a;
    })); if (!muet) ecran();
  }
  const pris = () => C.lignes.filter(a => a.on), comptes = () => pris().filter(a => !LISTE_SEULE.test(a.categorie));
  // La fiche d'entretien journalier du fauteuil va dans tous les classeurs (choix de Clément, 31/12/2026)
  function journaliers() { return L.fiches.filter(f => f.type === 'journalier' && (C.journalier ? C.journalier.includes(f.id) : /fauteuil/i.test(f.nom) || pris().some(a => note(f, a)))); }
  function etat() {
    const n = comptes().length, sans = pris().filter(a => !a.serie.trim()).length, simples = pris().filter(a => a.fiche === SIMPLE).length, h = [];
    h.push(n >= MINI ? '<span class="bdg v">' + n + ' appareils : classeur à fournir</span>' : '<span class="bdg o">' + n + ' appareil' + (n > 1 ? 's' : '') + ' : le classeur se donne à partir de ' + MINI + '</span>');
    if (sans) h.push('<span class="bdg r">' + sans + ' numéro' + (sans > 1 ? 's' : '') + ' de série à compléter</span>');
    if (simples) h.push('<span class="bdg o">' + simples + ' fiche' + (simples > 1 ? 's' : '') + ' simple' + (simples > 1 ? 's' : '') + ', sans modèle dans la bibliothèque</span>');
    const z = $('clEt'); if (z) z.innerHTML = h.join(' ');
    const j = $('clJ'); if (j) { const on = journaliers().map(f => f.id), l = L.fiches.filter(f => f.type === 'journalier'); j.innerHTML = l.map(f => '<label><input type="checkbox" value="' + esc(f.id) + '"' + (on.includes(f.id) ? ' checked' : '') + '>' + esc(f.nom) + '</label>').join('') || '<span class="meta">Aucune fiche d\'entretien journalier.</span>'; j.querySelectorAll('input').forEach(i => { i.onchange = () => { C.journalier = [...j.querySelectorAll('input:checked')].map(x => x.value); }; }); }
  }
  function ecran() {
    const main = $('main'); if (!main || onglet !== 'classeurs') return;
    const fm = L.fiches.filter(f => f.type === 'maintenance'), optF = a => '<option value="' + SIMPLE + '">Fiche simple (sans modèle)</option><option value="' + AUCUNE + '"' + (a.fiche === AUCUNE ? ' selected' : '') + '>Pas de fiche</option>' + fm.map(f => '<option value="' + esc(f.id) + '"' + (f.id === a.fiche ? ' selected' : '') + '>' + esc(f.nom) + '</option>').join('');
    const connus = C.factures.map(f => f.code), mat = C.factures.filter(f => C.toutes || f.materiel || C.lues[f.code]).concat(Object.keys(C.lues).filter(c => !connus.includes(c)).map(c => ({ code: c })));
    const nb = f => C.lues[f.code] ? C.lignes.filter(a => a.facture === f.code).length : 0;
    main.innerHTML = '<div class="toolbar"><button class="btn-light" id="clR">← Retour</button></div><h2>📒 ' + esc(C.cabinet) + '</h2><p class="sub">' + (C.repris ? 'Repris du dernier classeur fait pour ce cabinet. ' : '') + (C.complet ? 'Tout le matériel retrouvé dans ses factures. Décochez ce qu\'il n\'a plus. La date proposée est celle de la facture. ' : '') + 'Vérifiez les appareils et les numéros de série, puis fabriquez ou imprimez le classeur.</p>' +
      '<div class="card"><div class="g2"><div><label style="margin-top:0">Date d\'installation' + (C.complet ? ' (la même pour tous, facultatif)' : '') + '</label><input type="date" id="clD" value="' + esc(C.date) + '"></div><div><label style="margin-top:0">Ajouter une facture par son numéro</label><div class="row" style="gap:6px"><input id="clFa" placeholder="FA0005719, FA0005720"><button class="btn-light" id="clL">Lire</button></div></div></div>' +
      (C.factures.length || mat.length ? '<label>' + (C.complet ? 'Ses factures de matériel' : 'Factures de cette installation') + ' : cochez-en autant qu\'il faut</label><div class="chips">' + mat.map(f => '<label><input type="checkbox" data-fa="' + esc(f.code) + '"' + (C.lues[f.code] ? ' checked' : '') + '>' + esc(f.code) + (f.date ? ' · ' + frDe(f.date) : '') + (f.titre ? ' · ' + esc(f.titre.slice(0, 45)) : '') + (nb(f) ? ' · <b>' + nb(f) + ' ligne' + (nb(f) > 1 ? 's' : '') + '</b>' : '') + '</label>').join('') + (C.factures.some(f => !f.materiel) ? '<button class="btn-light" id="clTf" style="padding:5px 12px;font-size:13px">' + (C.toutes ? 'Seulement le matériel' : 'Voir toutes ses factures (' + C.factures.length + ')') + '</button>' : '') + '</div>' : '') +
      '<p class="err" id="clE" style="margin-bottom:0">' + esc(C.ko || C.alerte || '') + '</p>' + (C.nonRelie ? '<div class="row" style="gap:6px;margin-top:8px"><input id="clXq" value="' + esc(C.cabinet) + '"><button class="btn-light" id="clX">Chercher dans Extrabat</button></div><div id="clXz"></div>' : '') + '</div>' +
      '<div id="clEt" style="margin:10px 0"></div><div class="tw"><table><tr><th></th><th>Appareil</th><th>N° de série</th><th>Installé le</th><th>Fiche de maintenance</th></tr>' + C.lignes.map((a, i) => '<tr' + (a.on ? '' : ' style="opacity:.55"') + '><td><input type="checkbox" data-i="' + i + '" data-k="on" style="width:20px;height:20px"' + (a.on ? ' checked' : '') + '></td><td><input data-i="' + i + '" data-k="designation" value="' + esc(a.designation) + '" style="min-width:250px"><div class="meta">' + esc([a.categorie, a.facture, a.note].filter(Boolean).join(' · ')) + '</div></td><td><input data-i="' + i + '" data-k="serie" value="' + esc(a.serie) + '" placeholder="à compléter" style="min-width:130px' + (a.on && !a.serie.trim() ? ';border-color:var(--ko);background:#FDECEA' : '') + '"></td><td><input type="date" data-i="' + i + '" data-k="date" value="' + esc(a.date) + '" style="min-width:135px"></td><td><select data-i="' + i + '" data-k="fiche" style="min-width:190px">' + optF(a) + '</select></td></tr>').join('') + '</table></div>' +
      (C.lignes.length ? '' : '<div class="vide" style="margin-bottom:10px">' + (Object.keys(C.lues).length ? 'Aucun appareil.' : 'Lecture de la facture… Si rien n\'apparaît, tapez son numéro au-dessus.') + '</div>') + '<button class="btn-light" id="clP">+ Ajouter un appareil</button>' +
      '<div class="card" style="margin-top:12px"><label style="margin-top:0">Entretien journalier</label><div class="chips" id="clJ"></div><div class="g2"><div><label>Pages du cahier de liaison</label><input type="number" id="clN" min="1" max="10" value="' + C.liaison + '"></div><div><label>Dossier du praticien</label><select id="clDo"><option value="">' + (C.dossierId ? '' : '⚠ ') + 'Choisir le dossier…</option><option value="+"' + (C.dossierId === '+' ? ' selected' : '') + '>➕ Créer un dossier « ' + esc(C.praticien || C.cabinet) + ' »</option>' + L.dossiers.slice().sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).map(d => '<option value="' + esc(d.id) + '"' + (d.id === C.dossierId ? ' selected' : '') + '>' + esc(d.nom) + '</option>').join('') + '</select></div></div>' +
      '<div class="chips" style="margin-top:10px"><label><input type="checkbox" id="clT"' + (C.tranche ? ' checked' : '') + '>Tranches à découper, juste avant la dernière page</label><label><input type="checkbox" id="clFj"' + (C.joindre ? ' checked' : '') + '>Joindre les factures lues</label></div></div>' +
      '<p class="err" id="clE2"></p><div class="toolbar"><button class="btn" id="clFab">📒 Fabriquer et ranger dans son dossier</button><button class="btn-light" id="clIm">🖨 Imprimer tout le classeur</button><button class="btn-light" id="clAp">👁 Aperçu</button></div><div id="clOk"></div>';
    if ($('clX')) $('clX').onclick = () => chercherExb($('clXq').value.trim(), $('clXz'), x => Object.assign({ exId: x.id }, C.install ? { n: C.install } : { cabId: C.cabId, cabinet: C.cabinet, complet: true }));
    $('clR').onclick = () => { C = null; accueil(); window.scrollTo(0, 0); };
    $('clD').onchange = e => { const av = C.date; C.date = e.target.value; C.lignes.forEach(a => { if (C.complet ? C.date : !a.date || a.date === av) a.date = C.date; }); ecran(); };
    $('clL').onclick = async e => { const b = e.currentTarget, l = $('clFa').value.toUpperCase().match(/FA\s?\d{5,8}/g) || []; if (!l.length) { $('clE').textContent = 'N° de facture attendu au format FA0005719.'; return; } b.disabled = true; const ko = []; for (const c of l) { b.textContent = 'Lecture…'; await lireFacture(c, true); if (C && C.ko) ko.push(C.ko); } if (C) { C.ko = ko.join(' '); ecran(); } };
    // Cocher lit la facture et ajoute ses appareils, décocher les retire de l'écran
    main.querySelectorAll('[data-fa]').forEach(b => { b.onchange = async () => { const code = b.dataset.fa, y = scrollY; main.querySelectorAll('[data-fa]').forEach(x => { x.disabled = true; }); if (b.checked) { $('clE').textContent = 'Lecture de ' + code + '…'; await lireFacture(code, true); } else { C.lues = Object.fromEntries(Object.entries(C.lues).filter(q => q[0] !== code)); C.lignes = C.lignes.filter(a => a.facture !== code); C.ko = ''; } if (C) { ecran(); scrollTo(0, y); } }; });
    if ($('clTf')) $('clTf').onclick = () => { C.toutes = !C.toutes; ecran(); };
    main.querySelectorAll('[data-i]').forEach(x => { x.onchange = () => { const a = C.lignes[x.dataset.i], k = x.dataset.k; a[k] = k === 'on' ? x.checked : x.value; if (k === 'fiche') a.manuel = true; if (k === 'designation' && !a.manuel) a.fiche = ficheAuto(a); if (k === 'on' || k === 'serie' || k === 'designation') { const y = scrollY; ecran(); scrollTo(0, y); } else etat(); }; });
    $('clP').onclick = () => { C.lignes.push(Object.assign(ligne({ categorie: 'Stérilisation' }, C.date), { categorie: 'Ajouté à la main', on: true, fiche: SIMPLE })); ecran(); const z = main.querySelectorAll('[data-k=designation]'); z[z.length - 1].focus(); };
    $('clN').onchange = e => { C.liaison = Math.max(1, Math.min(10, +e.target.value || 2)); }; $('clDo').onchange = e => { C.dossierId = e.target.value; }; $('clT').onchange = e => { C.tranche = e.target.checked; }; $('clFj').onchange = e => { C.joindre = e.target.checked; };
    $('clAp').onclick = e => lancer(e.currentTarget, 'apercu'); $('clIm').onclick = e => lancer(e.currentTarget, 'imprimer'); $('clFab').onclick = e => lancer(e.currentTarget, 'ranger'); etat();
  }
  async function lancer(b, but) {
    const apercu = but === 'apercu';
    const e = $('clE2'), t = b.textContent, c = C, p = pris(); e.textContent = '';
    if (!p.length) { e.textContent = 'Cochez au moins un appareil.'; return; }
    if (p.some(a => !a.designation.trim())) { e.textContent = 'Indiquez le nom de chaque appareil coché.'; return; }
    if (!apercu) {
      if (but === 'ranger' && !c.dossierId) { e.textContent = 'Choisissez le dossier du praticien.'; $('clDo').focus(); return; }
      const q = [], n = comptes().length, s = p.filter(a => !a.serie.trim()).length; if (n < MINI) q.push('Seulement ' + n + ' appareil(s), le classeur se donne à partir de ' + MINI + '.'); if (s) q.push(s + ' numéro(s) de série manquent : la case restera vide.');
      if (q.length && !confirm(q.join('\n') + '\n\n' + (but === 'imprimer' ? 'Imprimer' : 'Fabriquer') + ' quand même ?')) return;
    }
    const w = apercu ? window.open('', '_blank') : null; b.disabled = true;
    try {
      const pdf = await fabriquer(c, x => { b.textContent = x; }), blob = new Blob([pdf], { type: 'application/pdf' });
      if (but === 'imprimer') imprimer(blob, 'Classeur ' + c.cabinet + '.pdf');
      else if (apercu) { const u = URL.createObjectURL(blob); if (w) w.location = u; else { const a = document.createElement('a'); a.href = u; a.download = 'Aperçu classeur.pdf'; a.click(); } }
      else {
        b.textContent = 'Rangement dans le dossier…';
        const r = await api('cl_enregistrer', { install: c.install, cabId: c.cabId, cabinet: c.cabinet, praticien: c.praticien, dossier: c.dossierId === '+' ? '' : c.dossierId, creer: c.dossierId === '+', appareils: comptes().length, base64: await b64(blob), saisie: { date: c.date, liaison: c.liaison, journalier: c.journalier, tranche: c.tranche, lues: Object.keys(c.lues), lignes: c.lignes } });
        if (!r.ok) throw new Error(r.message);
        if (r.dossierId) { c.dossierId = r.dossierId; if (!L.dossiers.some(d => d.id === r.dossierId)) L.dossiers.push({ id: r.dossierId, nom: r.dossier }); }
        if (!r.doublon) L.faits.unshift({ date: new Date().toLocaleDateString('fr-FR'), install: c.install, cabId: c.cabId, cabinet: c.cabinet, appareils: comptes().length, par: D.moi.prenom, id: r.id, nom: r.nom, dossier: r.dossier });
        fini(r, blob);
      }
    } catch (x) { if (w) w.close(); e.textContent = x.message === 'expire' ? 'Session expirée : reconnectez-vous.' : x.message || 'Connexion impossible.'; }
    b.disabled = false; b.textContent = t;
  }
  function fini(r, blob) {
    const z = $('clOk'); if (!z) return; const u = URL.createObjectURL(blob), t = (D.taches || []).filter(x => x.statut !== 'Fait' && /classeur/i.test(x.tache || x.titre || '') && ((C.install && x.install === C.install) || (!C.install && x.cabinet === C.cabinet)));
    z.innerHTML = '<div class="card" style="border-color:var(--ok);background:#E7F5EC"><b style="color:var(--ok)">✓ Classeur rangé dans « ' + esc(r.dossier) + ' »</b><div class="meta">' + esc(r.nom) + '</div><div class="toolbar" style="margin:10px 0 0"><button class="btn" id="clIm2">🖨 Imprimer tout le classeur</button><a class="btn-light" style="text-decoration:none" target="_blank" href="' + u + '">Ouvrir le PDF</a>' + (t.length ? '<button class="btn-light" id="clTa">✓ Cocher la tâche « ' + esc(t[0].tache || t[0].titre) + ' »</button>' : '') + '</div></div>';
    $('clIm2').onclick = () => imprimer(blob, r.nom);
    if (t.length) $('clTa').onclick = async e => { const b = e.currentTarget; b.disabled = true; const x = await api('tache_fait', { n: t[0].n, fait: true }); if (!x.ok) { b.disabled = false; alert(x.message); return; } t[0].statut = 'Fait'; t[0].faitPar = D.moi.prenom; b.textContent = '✓ Tâche cochée'; };
    z.scrollIntoView({ block: 'nearest' });
  }

  // ---------- Impression : tout le classeur d'un coup, dans l'ordre ----------
  function imprimer(blob, nom) {
    const u = URL.createObjectURL(blob);
    // Téléphone et tablette : pas d'impression directe d'un PDF dans la page, on l'ouvre
    if (/Android|iPhone|iPad/i.test(navigator.userAgent) || navigator.pdfViewerEnabled === false) { const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.download = nom || 'Classeur.pdf'; document.body.appendChild(a); a.click(); a.remove(); return; }
    const av = $('clImp'); if (av) av.remove();
    const f = document.createElement('iframe'); f.id = 'clImp'; f.title = 'Impression du classeur'; f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0';
    f.onload = () => setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { window.open(u, '_blank'); } }, 600);
    f.src = u; document.body.appendChild(f);
  }
  async function imprimerFait(b) {
    const t = b.innerHTML; b.disabled = true; b.textContent = 'Préparation…';
    try { const r = await api('chantier_prat_ouvrir', { id: b.dataset.imp }); if (!r.ok) throw new Error(r.message); imprimer(new Blob([octets(r.base64)], { type: 'application/pdf' }), r.nom); } catch (e) { alert(e.message || 'Connexion impossible.'); }
    b.disabled = false; b.innerHTML = t;
  }

  // ---------- Le PDF ----------
  let PL = null;
  async function pdfLib() { if (!PL) { await new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js'; s.onload = ok; s.onerror = () => ko(new Error('Fabrication du PDF indisponible (connexion).')); document.head.appendChild(s); }); PL = window.PDFLib; } return PL; }
  // Les polices standard du PDF ne connaissent que les caractères courants
  const lisible = s => String(s == null ? '' : s).normalize('NFC').replace(/[\u2010-\u2012\u2212]/g, '-').replace(/[\u00a0\u202f\u2009]/g, ' ').replace(/[^\u0020-\u007e\u00a1-\u00ff\u0152\u0153\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u20ac\u2122]/g, '');
  async function fabriquer(c, dire) {
    dire('Fabrication…'); const { PDFDocument, StandardFonts, rgb } = await pdfLib(), doc = await PDFDocument.create(), P = [595.28, 841.89], G = [841.89, 595.28];
    const reg = await doc.embedFont(StandardFonts.Helvetica), gras = await doc.embedFont(StandardFonts.HelveticaBold);
    const bleu = rgb(.04, .29, .67), gris = rgb(.6, .6, .62), nuit = rgb(.06, .137, .278), noir = rgb(.13, .13, .15), fond = rgb(.902, .906, .91), petrole = rgb(0, .52, .69), blanc = rgb(1, 1, 1);
    const ecrire = (pg, t, x, y, s, f, col, max) => { t = lisible(t); f = f || reg; while (max && f.widthOfTextAtSize(t, s) > max && s > 6) s -= .5; while (max && t.length > 4 && f.widthOfTextAtSize(t, s) > max) t = t.slice(0, -2) + '…'; pg.drawText(t, { x, y, size: s, font: f, color: col || noir }); return f.widthOfTextAtSize(t, s); };
    const parType = t => L.fiches.filter(f => f.type === t);
    const embarque = {};
    const img = async id => { if (!embarque[id]) { const f = await lireFiche(id); embarque[id] = f.mime === 'image/png' ? await doc.embedPng(f.octets) : await doc.embedJpg(f.octets); } return embarque[id]; };
    const lieu = (pg, i, x, y, w, h) => { const k = Math.min(w / i.width, h / i.height), W = i.width * k, H = i.height * k, r = { x: x + (w - W) / 2, y: y + (h - H) / 2, W, H, k }; pg.drawImage(i, { x: r.x, y: r.y, width: W, height: H }); return r; };
    // Page prête : image en pleine page, ou PDF repris tel quel
    async function page(id) { const f = await lireFiche(id); if (f.mime === 'application/pdf') { const s = await PDFDocument.load(f.octets, { ignoreEncryption: true }); (await doc.copyPages(s, s.getPageIndices())).forEach(p => doc.addPage(p)); return; } const i = await img(id), t = i.width > i.height ? G : P, pg = doc.addPage(t); lieu(pg, i, 0, 0, t[0], t[1]); }
    // Logo repris de la page de coordonnées (en grand), sinon celui de l'appli
    let logo = null; const co = parType('coordonnees')[0];
    try { let s; if (co && !/pdf/.test(co.mime)) { const f = await lireFiche(co.id), im = await image(new Blob([f.octets], { type: f.mime })), cv = document.createElement('canvas'), w = im.naturalWidth, h = im.naturalHeight, sx = .04 * w, sy = .078 * h, sw = .735 * w, sh = .57 * h; cv.width = 420; cv.height = Math.round(420 * sh / sw); const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 420, cv.height); g.drawImage(im, sx, sy, sw, sh, 0, 0, 420, cv.height); s = octets(cv.toDataURL('image/jpeg', .92).split(',')[1]); logo = await doc.embedJpg(s); } else logo = await doc.embedPng(await (await fetch('../logo-bleu.png')).arrayBuffer()); } catch (e) {}
    const lignes = c.lignes.filter(a => a.on), date = a => frDe(a.date) || frDe(c.date);
    for (const f of parType('couverture')) await page(f.id);
    // Votre matériel : la liste, avec les numéros de série
    { let pg = null, y = 0, n = 0; const tete = () => { pg = doc.addPage(P); if (logo) lieu(pg, logo, 460, 735, 90, 76); ecrire(pg, 'Votre matériel', 45, 775, 26, reg, bleu); ecrire(pg, c.cabinet, 45, 750, 14, reg, gris, 390); y = 705; pg.drawRectangle({ x: 45, y: y - 8, width: 505, height: 24, color: petrole }); [['Appareil', 53], ['N° de série', 330], ['Installé le', 470]].forEach(q => ecrire(pg, q[0], q[1], y, 11, gras, blanc)); y -= 32; }; tete();
      lignes.forEach(a => { if (y < 90) tete(); if (n++ % 2 === 0) pg.drawRectangle({ x: 45, y: y - 9, width: 505, height: 26, color: fond }); const mots = lisible(a.designation).split(' '), haut = []; while (mots.length && reg.widthOfTextAtSize(haut.concat(mots[0]).join(' '), 9.5) <= 268) haut.push(mots.shift());
        if (mots.length && haut.length) { ecrire(pg, haut.join(' '), 53, y + 5, 9.5, reg, noir, 268); ecrire(pg, mots.join(' '), 53, y - 5.5, 9.5, reg, noir, 268); } else ecrire(pg, a.designation, 53, y, 10.5, reg, noir, 268); if (a.serie.trim()) ecrire(pg, a.serie, 330, y, 10.5, gras, nuit, 132); ecrire(pg, date(a), 470, y, 10.5); y -= 26; });
      ecrire(pg, 'Une panne, une question ? Alternative Dentaire : 04 69 96 03 60 · technique@alternativedentaire.fr', 45, 48, 10, reg, bleu, 505); }
    for (const f of parType('intercalaires')) await page(f.id);
    dire('Cahier de liaison…'); for (let i = 0; i < c.liaison; i++) for (const f of parType('liaison').slice(0, 1)) await page(f.id);
    dire('Entretien journalier…'); for (const f of journaliers()) await page(f.id);
    dire('Notices…'); for (const f of parType('notice').filter(f => lignes.some(a => note(f, a)))) await page(f.id);
    // Fiches de maintenance, une par appareil : n° de série et date dans les cases grises
    const cases = async id => { const f = await lireFiche(id); if (f.cases !== undefined) return f.cases; f.cases = false; if (!/pdf/.test(f.mime)) { const im = await image(new Blob([f.octets], { type: f.mime })), cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true }); cv.width = 2000; cv.height = Math.round(2000 * im.naturalHeight / im.naturalWidth); g.drawImage(im, 0, 0, 2000, cv.height); const px = (x, y) => { const d = g.getImageData(x, y, 1, 1).data; return (d[0] + d[1] + d[2]) / 3; }, gr = v => v > 222 && v < 240; if (Math.abs(cv.height - 1423) < 12) {
        const boite = x => { let y = 230; while (y < 420 && !gr(px(x, y))) y++; const h = y; while (y < 460 && gr(px(x, y))) y++; if (y - h < 60 || y - h > 95) return null; const m = h + 8; let g0 = x; while (g0 > 20 && gr(px(g0, m))) g0--; let d0 = x; while (d0 < 1300 && gr(px(d0, m))) d0++; return { x: g0 + 1, d: d0, y: (h + y) / 2 }; };
        const sn = boite(400), da = boite(1150); if (sn && da && sn.d < da.x && da.d - da.x > 550) f.cases = { sn, da }; } } return f.cases; };
    const bandeau = (pg, a, W, y) => { ecrire(pg, a.designation, 30, y, 11, gras, nuit, W * .42); ecrire(pg, 'N° de série : ' + (a.serie.trim() || '………………………'), W * .47, y, 11, reg, noir, W * .27); ecrire(pg, 'Installé le : ' + (date(a) || '……………'), W * .76, y, 11, reg, noir, W * .21); };
    let k = 0;
    for (const a of lignes) {
      dire('Fiche ' + (++k) + ' sur ' + lignes.length + '…'); if (a.fiche === AUCUNE) continue;
      if (a.fiche !== SIMPLE) {
        const f = await lireFiche(a.fiche);
        if (/pdf/.test(f.mime)) { const s = await doc.embedPdf(f.octets, (await PDFDocument.load(f.octets)).getPageIndices()); s.forEach(e => { const t = e.width > e.height ? G : P, pg = doc.addPage(t); const q = Math.min(t[0] / e.width, (t[1] - 34) / e.height); pg.drawPage(e, { x: (t[0] - e.width * q) / 2, y: 0, xScale: q, yScale: q }); bandeau(pg, a, t[0], t[1] - 22); }); continue; }
        const i = await img(a.fiche), t = i.width > i.height ? G : P, pg = doc.addPage(t);
        const z = await cases(a.fiche); if (z) { const r = lieu(pg, i, 0, 0, t[0], t[1]), u = r.W / 2000, X = x => r.x + x * u, Y = y => r.y + r.H - y * u; if (a.serie.trim()) ecrire(pg, a.serie, X(z.sn.x + 97), Y(z.sn.y + 11), 13, gras, nuit, (z.sn.d - z.sn.x - 105) * u); if (date(a)) ecrire(pg, date(a), X(z.da.x + 286), Y(z.da.y + 11), 13, gras, nuit, (z.da.d - z.da.x - 294) * u); }
        else { lieu(pg, i, 0, 0, t[0], t[1] - 34); bandeau(pg, a, t[0], t[1] - 22); }
        continue;
      }
      // Fiche simple, dans le style des fiches de l'agence, quand il n'y a pas de modèle : aucune consigne inventée
      const pg = doc.addPage(G); ecrire(pg, 'Maintenance Annuelle', 41, 533, 29, reg, bleu); ecrire(pg, a.designation, 41, 503, 22, reg, noir, 560); if (logo) lieu(pg, logo, 655, 478, 130, 105);
      pg.drawRectangle({ x: 41, y: 437, width: 215, height: 32, color: fond }); ecrire(pg, 'SN° :', 48, 448, 13); if (a.serie.trim()) ecrire(pg, a.serie, 84, 448, 13, gras, nuit, 166); pg.drawRectangle({ x: 270, y: 437, width: 262, height: 32, color: fond }); ecrire(pg, 'Date d\'installation :', 277, 448, 13); ecrire(pg, date(a), 396, 448, 13, gras, nuit);
      const col = [[41, 110, 'Date'], [155, 400, 'Travaux et pièces remplacées'], [559, 110, 'Prochaine visite'], [673, 128, 'Technicien']]; col.forEach(q => { pg.drawRectangle({ x: q[0], y: 392, width: q[1], height: 28, color: petrole }); ecrire(pg, q[2], q[0] + 8, 401, 12, reg, blanc); for (let j = 0; j < 9; j++) pg.drawRectangle({ x: q[0], y: 355 - j * 36, width: q[1], height: 32, color: fond }); });
      ecrire(pg, 'Alternative Dentaire', 268, 32, 14, reg, bleu); ecrire(pg, 'Montpellier  04 69 96 03 60', 398, 32, 14, reg, noir);
    }
    if (c.joindre) for (const code of Object.keys(c.lues)) { let b = c.lues[code].base64; if (!b) { const r = await api('facture_pdf', { code }); if (!r.ok) throw new Error(r.message); b = c.lues[code].base64 = r.base64; } const s = await PDFDocument.load(octets(b), { ignoreEncryption: true }); (await doc.copyPages(s, s.getPageIndices())).forEach(p => doc.addPage(p)); }
    if (c.tranche) for (const f of parType('tranche').slice(0, 1)) await page(f.id);
    // Dos du classeur : la page logo et adresse, toujours en tout dernier (demande de Clément)
    for (const f of parType('coordonnees')) await page(f.id);
    doc.setTitle('Carnet d\'entretien - ' + c.cabinet); doc.setAuthor('Alternative Dentaire'); dire('Enregistrement…'); return doc.save();
  }
  window.CLASSEURS = { deviner, note, fabriquer, choisir };
})();
