// ----- Ma journée : rendez-vous du prochain jour travaillé, pièces à prendre, heure de départ, notifications sur ce téléphone -----
// Le serveur (VeilleTech.gs) lit Extrabat et envoie les notifications ; rien n'est écrit dans Extrabat.
let vjR = null, vjPour = '', vjJour = '';
// Cases cochées : communes à toutes les personnes du rendez-vous, avec le nom de qui a pris ; gardées ici tant qu'elles ne sont pas parties (pas de réseau)
const vjAtt = () => { try { return JSON.parse(ls.get('dict_pris_att') || '{}'); } catch (e) { return {}; } };
let vjEnv = false;
async function vjEnvoyer() {
  const a = vjAtt(), l = Object.keys(a).slice(0, 60).map(k => [k, a[k]]); if (!l.length || vjEnv) return; vjEnv = true; let bon = false;
  try { bon = (await api('vt_cocher', { l })).ok; if (bon) { const b = vjAtt(); l.forEach(x => { if (b[x[0]] === x[1]) delete b[x[0]]; }); ls.set('dict_pris_att', JSON.stringify(b)); } } catch (e) {} vjEnv = false;
  if (bon && Object.keys(vjAtt()).length) vjEnvoyer();
}
window.addEventListener('online', vjEnvoyer);
const zoneJour = () => '<p class="err" id="err"></p><div id="ok"></div><div id="vjZ"></div>';
function initJour(jour) { vjR = null; vjPour = ''; vjJour = jour || ''; vjCharger(); }
async function vjCharger() {
  const cle = vjPour + '|' + vjJour; $('err').textContent = ''; $('vjZ').innerHTML = '<div class="etat">Lecture du planning et des pièces…</div>';
  let r; try { r = await api('vt_jour', { pour: vjPour, jour: vjJour }); } catch (e) { if (e.message === 'code') { ecranCode('Session expirée : entrez à nouveau votre code.'); return; } r = { ok: false, message: 'Connexion impossible.' }; }
  if (MODE !== 'jour' || cle !== vjPour + '|' + vjJour || !$('vjZ')) return;
  if (!r.ok) { $('vjZ').innerHTML = '<button class="ret" id="vjRe" style="border-color:var(--navy);color:var(--navy)">↻ Réessayer</button>'; $('err').textContent = r.message; $('vjRe').onclick = vjCharger; return; }
  const att = vjAtt(); r.rdv.forEach(x => x.pieces.forEach(p => { const v = att[r.jour + '|' + p.cle]; if (v === 0) p.pris = ''; else if (v && !p.pris) p.pris = r.moi; })); vjEnvoyer();
  $('ok').innerHTML = ''; vjR = r; vjPour = r.pour; vjJour = r.jour; vjMontrer();
}
const vjH = h => h.replace(/^0/, '').replace(':', ' h ').replace(/ h 00$/, ' h');
function vjMontrer() {
  const r = vjR, d = new Date(r.jour + 'T12:00:00'), moi = r.adresse !== undefined, chef = r.moi === 'Clément', qui = p => p.pris ? (p.pris === r.moi ? '✓ pris par vous' : '✓ pris par ' + p.pris) : '', bs = 'style="border-color:var(--navy);color:var(--navy)"', u = r.rdv[0];
  // Les pièces se prennent la veille : ce qui reste à cocher, tant que le jour n'est pas arrivé
  const iso = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }), demain = r.jour > iso, auj = r.jour === iso;
  const reste = () => { const l = r.rdv.flatMap(x => x.pieces), n = l.filter(p => !p.pris && !/^(À commander|Commandée)$/.test(p.etat)).length; return demain && moi && l.length ? '<div id="vjReste" style="margin-top:10px;font-weight:700;color:var(' + (n ? '--navy' : '--ok') + ')">' + (n ? '🎒 À prendre la veille : ' + (n > 1 ? 'il reste ' + n + ' choses' : 'il reste 1 chose') : l.some(p => !p.pris) ? '🎒 Tout ce qui est arrivé est pris' : '✓ Tout est pris, départ direct') + '</div>' : ''; };
  const carte = (x, i) => '<div class="pj-salle" style="margin-top:10px"><b style="color:var(--navy)">' + esc(vjH(x.heure) + ' · ' + x.client) + '</b><br><small class="dern">' + esc([{ sav: 'SAV', rev: 'Révision', inst: 'Installation' }[x.genre], x.titre].filter(Boolean).join(' · ')) + '</small>' +
    (x.adresse ? '<br><a href="https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(x.adresse) + '" target="_blank" rel="noopener">📍 ' + esc(x.adresse) + '</a>' + '<br><a href="https://waze.com/ul?q=' + encodeURIComponent(x.adresse) + '&navigate=yes" target="_blank" rel="noopener" style="display:inline-block;padding:8px 0">🚗 Y aller avec Waze</a>' : '<div class="dern">Pas d\'adresse dans Extrabat</div>') + (i && x.trajet !== null ? '<div class="dern">' + x.trajet + ' min de route depuis le rendez-vous précédent' + (x.bouchons ? ', bouchons habituels compris' : '') + '</div>' : '') +
    (x.retard ? '<div style="margin-top:6px;color:var(--ko);font-weight:700">⏰ En retard de ' + x.retard.min + ' min, arrivée vers ' + esc(vjH(x.retard.arrivee)) + ' <small style="font-weight:500">(signalé à ' + esc(vjH(x.retard.a)) + ')</small></div>' : '') +
    (moi && auj ? '<div style="margin-top:8px"><button class="ret" data-rt="' + esc(x.id) + '" ' + bs + '>⏰ ' + (x.retard ? 'Changer le retard' : 'Je suis en retard') + '</button><div class="chips" data-rtz="' + esc(x.id) + '" hidden style="margin-top:8px">' + [10, 15, 20, 30, 45, 60].map(n => '<button data-rtm="' + n + '">' + n + ' min</button>').join('') + (x.retard ? '<button data-rtm="0">Finalement à l\'heure</button>' : '') + '</div></div>' : '') +
    ((x.avec || []).length ? '<div style="margin-top:4px;color:var(--navy)">👥 Avec <b>' + esc(x.avec.length > 1 ? x.avec.slice(0, -1).join(', ') + ' et ' + x.avec[x.avec.length - 1] : x.avec[0]) + '</b></div>' : '') +
    (x.consigne ? '<div style="font-size:14.5px;margin-top:6px;white-space:pre-line">' + esc(x.consigne) + '</div>' : '') +
    (x.memeCabinet ? '<div class="dern">Même cabinet : pièces listées plus haut</div>' : '') + (x.pieces.length ? '<div style="margin-top:8px"><b>À prendre</b></div>' + x.pieces.map(p => {
      const k = r.jour + '|' + p.cle, non = /^(À commander|Commandée)$/.test(p.etat);
      return '<div style="display:flex;align-items:flex-start"><label style="flex:1;display:flex;gap:10px;align-items:flex-start;padding:8px 0;font-weight:500;margin:0"><input type="checkbox" data-k="' + esc(k) + '"' + (p.pris ? ' checked' : '') + (moi ? '' : ' disabled') + ' style="width:24px;height:24px;flex:none"><span>' + esc((p.q > 1 ? p.q + ' × ' : '') + p.lib) + (p.ref ? ' <small class="dern">' + esc(p.ref) + '</small>' : '') + '<br><small style="color:' + (non ? 'var(--ko)' : 'var(--muted)') + '">' + esc((non ? '⚠ pas encore reçue (' + p.etat.toLowerCase() + ')' : p.casier ? 'casier ' + p.casier : p.etat ? p.etat.toLowerCase() : p.ajout ? '' : 'à vérifier') + (p.ajout ? '' : ' · ') + p.source) + '</small><small data-q="' + esc(k) + '" style="display:block;color:var(--ok);font-weight:700">' + esc(qui(p)) + '</small></span></label>' + (p.ajout && (moi || chef) ? '<button class="ret" data-ret="' + esc(p.cle) + '" aria-label="Retirer ' + esc(p.lib) + '" style="border:0;color:var(--ko);min-width:44px;min-height:44px">✕</button>' : '') + '</div>';
    }).join('') : x.piecesKo.length || x.memeCabinet ? '' : '<div class="dern" style="margin-top:6px">Aucune pièce notée pour ce cabinet</div>') +
    ((x.autres || []).length ? '<div class="dern" style="margin-top:6px">Matériel en commande pour ce client, non listé ici : ' + esc(x.autres.join(', ')) + '</div>' : '') +
    (x.piecesKo.length ? '<div style="color:var(--ko);font-size:14px;margin-top:6px">⚠ Liste incomplète, non lu : ' + esc(x.piecesKo.join(' et ')) + '. Vérifiez dans Extrabat.</div>' : '') +
    (moi || chef ? '<div style="margin-top:8px">' + (x.genre === 'inst' && !x.pieces.some(p => /caisse d.installation/i.test(p.lib)) ? '<button class="ret" data-vite="' + esc(x.id) + '" ' + bs + '>+ Caisse d\'installation</button>' : '') + '<div style="display:flex;gap:8px;margin-top:6px"><input data-aj="' + esc(x.id) + '" maxlength="80" style="margin:0;flex:1;min-width:0" placeholder="Autre chose à prendre" aria-label="Chose à prendre à ajouter"><button class="ret" data-ajb="' + esc(x.id) + '" ' + bs + '>Ajouter</button></div></div>' : '') + '</div>';
  $('vjZ').innerHTML = (r.techs.length ? '<div class="chips" id="vjT">' + r.techs.map(t => '<button data-t="' + esc(t) + '" class="' + (t === r.pour ? 'on' : '') + '">' + esc(t) + '</button>').join('') + '</div>' : '') +
    '<div style="display:flex;gap:8px;align-items:center;margin:8px 0"><button class="ret" data-j="-1" aria-label="Jour précédent" ' + bs + '>‹</button><b style="flex:1;text-align:center;color:var(--navy)">' + esc(maj(d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }))) + '</b><button class="ret" data-j="1" aria-label="Jour suivant" ' + bs + '>›</button></div>' +
    (r.alerte ? '<p class="err">' + esc(r.alerte) + '</p>' : '') +
    (moi && r.confirmer ? '<div class="pj-salle" style="border:2px solid #E3A72F;margin-bottom:10px"><b style="color:var(--navy)">' + (r.adresse ? 'Est-ce bien votre adresse ?' : 'D\'où partez-vous le matin ?') + '</b><div class="dern">' + (r.adresse && !/^\d/.test(r.adresse) ? 'Il manque le numéro : ajoutez-le. ' : '') + 'Elle sert à calculer votre heure de départ. Elle n\'est affichée qu\'à vous.</div><input id="vjCa" autocomplete="street-address" value="' + esc(r.adresse) + '" placeholder="Numéro, rue, code postal, ville"><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn" id="vjCo">C\'est mon adresse</button><button class="ret" id="vjCb" ' + bs + '>Je pars du bureau</button></div></div>' : '') +
    (u ? '<div class="pj-salle" style="background:var(--navy);color:#fff">' + (u.depart ? '🚗 Départ ' + (r.chezSoi ? 'du domicile' : 'du bureau') + ' à <b style="font-size:22px;color:#E3A72F">' + vjH(u.depart) + '</b><br><small>pour être à ' + esc(vjH(u.heure)) + ' chez ' + esc(u.client) + ' · ' + u.trajet + ' min de route' + (u.bouchons ? ' avec les bouchons habituels à cette heure, plus une petite marge' : ' sans bouchons, plus une marge pour les bouchons') + '</small>' : 'Heure de départ non calculée' + (u.adresse ? '' : ' : pas d\'adresse dans Extrabat')) + '</div>' + reste() + (r.conseils || []).map(c => '<div style="margin-top:8px;font-size:15px">💡 ' + esc(c) + '</div>').join('') + r.rdv.map(carte).join('') : '<div class="etat">Aucun SAV, révision ou installation ce jour-là.</div>') +
    (moi && r.trafic === false ? '<div class="pj-salle" style="margin-top:14px;border-color:#E3A72F"><label style="display:block;margin:0 0 8px">Clé TomTom (bouchons du matin)</label><input id="vjK" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" style="margin-top:0" placeholder="Collez la clé ici"><label style="display:flex;gap:8px;align-items:center;margin:8px 0;font-weight:500"><input type="checkbox" id="vjKv" style="width:22px;height:22px;flex:none">👁 Afficher le code</label><button class="btn" id="vjKe">Essayer et enregistrer</button><div class="dern" id="vjKm"></div></div>' : '') +
    (moi ? '<div' + (r.confirmer ? ' hidden' : '') + '><label style="display:block;margin:18px 0 8px">Mon adresse de départ</label><input id="vjA" style="margin-top:0" autocomplete="street-address" value="' + esc(r.adresse) + '" placeholder="Vide = départ du bureau"><div class="dern">Sert seulement à calculer l\'heure de départ. Elle n\'est affichée qu\'à vous.</div><div style="margin:8px 0 18px"><button class="ret" id="vjAe" ' + bs + '>Enregistrer l\'adresse</button></div></div>' +
      '<label>Notifications sur mon téléphone</label><div class="dern">Vers 16 h la veille : pièces à prendre et heure de départ. Et dès qu\'un rendez-vous est ajouté ou déplacé dans votre agenda Extrabat.</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn" id="vjN">🔔 ' + (r.actif ? 'Activer aussi sur ce téléphone' : 'Activer') + '</button>' + (r.actif ? '<button class="ret" id="vjE" ' + bs + '>Recevoir un essai</button><button class="ret" id="vjC" style="border-color:var(--ko);color:var(--ko)">Couper</button>' : '') + '</div><div class="dern" id="vjM"></div>' : '');
  const z = $('vjZ');
  z.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { vjPour = b.dataset.t; vjCharger(); });
  z.querySelectorAll('[data-j]').forEach(b => b.onclick = () => { d.setDate(d.getDate() + Number(b.dataset.j)); vjJour = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); vjCharger(); });
  z.querySelectorAll('[data-k]').forEach(c => c.onchange = () => {
    const k = c.dataset.k, a = vjAtt(); a[k] = c.checked ? 1 : 0; ls.set('dict_pris_att', JSON.stringify(a));
    r.rdv.forEach(x => x.pieces.forEach(p => { if (r.jour + '|' + p.cle === k) { p.pris = c.checked ? r.moi : ''; z.querySelectorAll('[data-q]').forEach(q => { if (q.dataset.q === k) q.textContent = qui(p); }); } })); if ($('vjReste')) $('vjReste').outerHTML = reste(); vjEnvoyer();
  });
  const noter = async (b, op, data) => { b.disabled = true; $('err').textContent = ''; let q; try { q = await api(op, { jour: r.jour, pour: r.pour, ...data }); } catch (e) { q = { ok: false, message: 'Connexion impossible : rien n\'a été changé.' }; } b.disabled = false; if (!q.ok) { $('err').textContent = q.message; $('err').scrollIntoView({ block: 'center' }); return; } vjCharger(); };
  z.querySelectorAll('[data-ajb]').forEach(b => { const i = z.querySelector('[data-aj="' + b.dataset.ajb + '"]'); b.onclick = () => { if (i.value.trim()) noter(b, 'vt_ajouter', { rdv: b.dataset.ajb, lib: i.value }); else i.focus(); }; i.onkeydown = e => { if (e.key === 'Enter') b.click(); }; });
  z.querySelectorAll('[data-vite]').forEach(b => b.onclick = () => noter(b, 'vt_ajouter', { rdv: b.dataset.vite, lib: 'Caisse d\'installation' }));
  z.querySelectorAll('[data-rt]').forEach(b => { const c = z.querySelector('[data-rtz="' + b.dataset.rt + '"]'); b.onclick = () => { c.hidden = !c.hidden; }; c.querySelectorAll('[data-rtm]').forEach(k => k.onclick = async () => {
    c.querySelectorAll('button').forEach(y => { y.disabled = true; }); $('err').textContent = ''; let q; try { q = await api('vt_retard', { rdv: b.dataset.rt, min: Number(k.dataset.rtm) }); } catch (e) { q = { ok: false, message: 'Pas de connexion : l\'agence n\'est PAS prévenue. Appelez le 04 69 96 03 60.' }; }
    if (!q.ok) { c.querySelectorAll('button').forEach(y => { y.disabled = false; }); $('err').textContent = q.message; $('err').scrollIntoView({ block: 'center' }); return; }
    await vjCharger(); const n = q.prevenus || [], lien = (h, t, f) => '<a href="' + esc(h) + '" style="display:block;text-align:center;text-decoration:none;font-weight:700;border-radius:12px;padding:14px;margin-top:8px;border:2px solid ' + (f ? '#E3A72F;background:var(--navy);color:#fff' : 'var(--navy);color:var(--navy)') + '">' + t + '</a>';
    $('ok').innerHTML = '<p style="font-weight:700;color:var(' + (n.length ? '--ok' : '--ko') + ')">' + (n.length ? '✓ Prévenu : ' + esc(n.join(', ')) : 'Retard noté, mais aucun téléphone de l\'agence n\'a reçu la notification : appelez le 04 69 96 03 60.') + '</p>' +
      (q.mobile ? '<p style="margin:0">Le cabinet n\'est pas encore prévenu : le message est écrit, il reste à l\'envoyer.</p>' + lien('sms:' + q.mobile + '?body=' + encodeURIComponent(q.sms), '💬 Envoyer le SMS au cabinet', 1) : q.sms ? '<p style="margin:0">Le cabinet n\'est pas prévenu : pas de portable dans Extrabat.' + (q.fixe ? '' : ' Aucun numéro non plus.') + '</p>' : '') + (q.fixe ? lien('tel:' + q.fixe, '📞 Appeler le cabinet', !q.mobile) : ''); $('ok').scrollIntoView({ block: 'center' });
  }); });
  z.querySelectorAll('[data-ret]').forEach(b => b.onclick = () => noter(b, 'vt_retirer', { id: b.dataset.ret }));
  if (!moi) return;
  const agir = (b, op, data, fait) => async () => { b.disabled = true; $('vjM').textContent = ''; $('err').textContent = ''; let q; try { q = await api(op, data()); } catch (e) { q = { ok: false, message: 'Connexion impossible.' }; } b.disabled = false; if (!q.ok) { $('err').textContent = q.message; $('err').scrollIntoView({ block: 'center' }); return; } fait(); };
  if ($('vjCo')) {
    $('vjCo').onclick = () => { if (!$('vjCa').value.trim()) { $('err').textContent = 'Écrivez votre adresse, ou touchez « Je pars du bureau ».'; $('err').scrollIntoView({ block: 'center' }); return; } agir($('vjCo'), 'vt_adresse', () => ({ adresse: $('vjCa').value }), vjCharger)(); };
    $('vjCb').onclick = agir($('vjCb'), 'vt_adresse', () => ({ adresse: '' }), vjCharger);
  }
  $('vjAe').onclick = agir($('vjAe'), 'vt_adresse', () => ({ adresse: $('vjA').value }), vjCharger);
  if ($('vjK')) {
    $('vjKv').onchange = () => { $('vjK').type = $('vjKv').checked ? 'text' : 'password'; };
    $('vjKe').onclick = async () => { const b = $('vjKe'); b.disabled = true; $('vjKm').textContent = 'Essai en cours…'; let q; try { q = await api('vt_cle', { cle: $('vjK').value }); } catch (e) { q = { ok: false, message: 'Connexion impossible.' }; } b.disabled = false; $('vjKm').textContent = (q.ok ? '✓ Clé enregistrée. ' : '') + q.message; if (q.ok) { $('vjK').value = ''; b.hidden = true; } };
  }
  $('vjN').onclick = vjActiver;
  if ($('vjE')) $('vjE').onclick = agir($('vjE'), 'vt_essai', () => ({}), () => { $('vjM').textContent = '✓ Envoyée : elle doit arriver dans quelques secondes.'; });
  if ($('vjC')) $('vjC').onclick = agir($('vjC'), 'vt_couper', () => ({}), vjCharger);
}
async function vjActiver() {
  const m = $('vjM'), b = $('vjN');
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) { m.textContent = /iPhone|iPad/.test(navigator.userAgent) ? 'Sur iPhone : dans Safari, touchez Partager puis « Sur l\'écran d\'accueil », ouvrez Dictée depuis cette icône et recommencez.' : 'Ce navigateur ne reçoit pas de notifications : ouvrez Dictée dans Chrome.'; return; }
  b.disabled = true;
  try {
    if (await Notification.requestPermission() !== 'granted') { m.textContent = 'Les notifications sont bloquées pour Dictée : autorisez-les dans les réglages du téléphone, puis recommencez.'; return; }
    const w = await navigator.serviceWorker.ready, c = Uint8Array.from(atob(vjR.cle.replace(/-/g, '+').replace(/_/g, '/')), x => x.charCodeAt(0));
    let s = await w.pushManager.getSubscription(); if (s) { const k = s.options && s.options.applicationServerKey; if (!k || String(new Uint8Array(k)) !== String(c)) { await s.unsubscribe(); s = null; } }
    if (!s) s = await w.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: c });
    const r = await api('vt_abonner', { abo: s.toJSON() }); if (!r.ok) { m.textContent = r.message; return; }
    await vjCharger(); if ($('vjM')) $('vjM').textContent = '✓ Activées sur ce téléphone. Touchez « Recevoir un essai » pour vérifier.';
  } catch (e) { m.textContent = 'Activation impossible : ' + e.message; } finally { b.disabled = false; }
}
