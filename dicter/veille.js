// ----- Ma journée : rendez-vous du prochain jour travaillé, pièces à prendre, heure de départ, notifications sur ce téléphone -----
// Le serveur (VeilleTech.gs) lit Extrabat et envoie les notifications ; rien n'est écrit dans Extrabat.
let vjR = null, vjPour = '', vjJour = '';
const vjTok = () => { try { return JSON.parse(ls.get('dict_pris') || '{}'); } catch (e) { return {}; } };
const zoneJour = () => '<p class="err" id="err"></p><div id="ok"></div><div id="vjZ"></div>';
function initJour(jour) { vjR = null; vjPour = ''; vjJour = jour || ''; vjCharger(); }
async function vjCharger() {
  const cle = vjPour + '|' + vjJour; $('err').textContent = ''; $('vjZ').innerHTML = '<div class="etat">Lecture du planning et des pièces…</div>';
  let r; try { r = await api('vt_jour', { pour: vjPour, jour: vjJour }); } catch (e) { if (e.message === 'code') { ecranCode('Session expirée : entrez à nouveau votre code.'); return; } r = { ok: false, message: 'Connexion impossible.' }; }
  if (MODE !== 'jour' || cle !== vjPour + '|' + vjJour || !$('vjZ')) return;
  if (!r.ok) { $('vjZ').innerHTML = '<button class="ret" id="vjRe" style="border-color:var(--navy);color:var(--navy)">↻ Réessayer</button>'; $('err').textContent = r.message; $('vjRe').onclick = vjCharger; return; }
  vjR = r; vjPour = r.pour; vjJour = r.jour; vjMontrer();
}
const vjH = h => h.replace(/^0/, '').replace(':', ' h ').replace(/ h 00$/, ' h');
function vjMontrer() {
  const r = vjR, d = new Date(r.jour + 'T12:00:00'), pris = vjTok(), moi = r.adresse !== undefined, bs = 'style="border-color:var(--navy);color:var(--navy)"', u = r.rdv[0];
  const carte = (x, i) => '<div class="pj-salle" style="margin-top:10px"><b style="color:var(--navy)">' + esc(vjH(x.heure) + ' · ' + x.client) + '</b><br><small class="dern">' + esc([{ sav: 'SAV', rev: 'Révision', inst: 'Installation' }[x.genre], x.titre].filter(Boolean).join(' · ')) + '</small>' +
    (x.adresse ? '<br><a href="https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(x.adresse) + '" target="_blank" rel="noopener">📍 ' + esc(x.adresse) + '</a>' + '<br><a href="https://waze.com/ul?q=' + encodeURIComponent(x.adresse) + '&navigate=yes" target="_blank" rel="noopener" style="display:inline-block;padding:8px 0">🚗 Y aller avec Waze</a>' : '<div class="dern">Pas d\'adresse dans Extrabat</div>') + (i && x.trajet !== null ? '<div class="dern">' + x.trajet + ' min de route depuis le rendez-vous précédent' + (x.bouchons ? ', bouchons habituels compris' : '') + '</div>' : '') +
    (x.consigne ? '<div style="font-size:14.5px;margin-top:6px;white-space:pre-line">' + esc(x.consigne) + '</div>' : '') +
    (x.memeCabinet ? '<div class="dern">Même cabinet : pièces listées plus haut</div>' : x.pieces.length ? '<div style="margin-top:8px"><b>Pièces à prendre</b></div>' + x.pieces.map(p => {
      const k = r.jour + '|' + p.cle, non = /^(À commander|Commandée)$/.test(p.etat);
      return '<label style="display:flex;gap:10px;align-items:flex-start;padding:8px 0;font-weight:500;margin:0"><input type="checkbox" data-k="' + esc(k) + '"' + (pris[k] ? ' checked' : '') + ' style="width:24px;height:24px;flex:none"><span>' + esc((p.q > 1 ? p.q + ' × ' : '') + p.lib) + (p.ref ? ' <small class="dern">' + esc(p.ref) + '</small>' : '') + '<br><small style="color:' + (non ? 'var(--ko)' : 'var(--muted)') + '">' + esc((non ? '⚠ pas encore reçue (' + p.etat.toLowerCase() + ')' : p.casier ? 'casier ' + p.casier : p.etat ? p.etat.toLowerCase() : 'à vérifier') + ' · ' + p.source) + '</small></span></label>';
    }).join('') : x.piecesKo.length ? '' : '<div class="dern" style="margin-top:6px">Aucune pièce notée pour ce cabinet</div>') +
    ((x.autres || []).length ? '<div class="dern" style="margin-top:6px">Matériel en commande pour ce client, non listé ici : ' + esc(x.autres.join(', ')) + '</div>' : '') +
    (x.piecesKo.length ? '<div style="color:var(--ko);font-size:14px;margin-top:6px">⚠ Liste incomplète, non lu : ' + esc(x.piecesKo.join(' et ')) + '. Vérifiez dans Extrabat.</div>' : '') + '</div>';
  $('vjZ').innerHTML = (r.techs.length ? '<div class="chips" id="vjT">' + r.techs.map(t => '<button data-t="' + esc(t) + '" class="' + (t === r.pour ? 'on' : '') + '">' + esc(t) + '</button>').join('') + '</div>' : '') +
    '<div style="display:flex;gap:8px;align-items:center;margin:8px 0"><button class="ret" data-j="-1" aria-label="Jour précédent" ' + bs + '>‹</button><b style="flex:1;text-align:center;color:var(--navy)">' + esc(maj(d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }))) + '</b><button class="ret" data-j="1" aria-label="Jour suivant" ' + bs + '>›</button></div>' +
    (r.alerte ? '<p class="err">' + esc(r.alerte) + '</p>' : '') +
    (u ? '<div class="pj-salle" style="background:var(--navy);color:#fff">' + (u.depart ? '🚗 Départ ' + (r.chezSoi ? 'du domicile' : 'du bureau') + ' à <b style="font-size:22px;color:#E3A72F">' + vjH(u.depart) + '</b><br><small>pour être à ' + esc(vjH(u.heure)) + ' chez ' + esc(u.client) + ' · ' + u.trajet + ' min de route' + (u.bouchons ? ' avec les bouchons habituels à cette heure, plus une petite marge' : ' sans bouchons, plus une marge pour les bouchons') + '</small>' : 'Heure de départ non calculée' + (u.adresse ? '' : ' : pas d\'adresse dans Extrabat')) + '</div>' + r.rdv.map(carte).join('') : '<div class="etat">Aucun SAV, révision ou installation ce jour-là.</div>') +
    (moi && r.trafic === false ? '<div class="pj-salle" style="margin-top:14px;border-color:#E3A72F"><label style="display:block;margin:0 0 8px">Clé TomTom (bouchons du matin)</label><input id="vjK" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" style="margin-top:0" placeholder="Collez la clé ici"><label style="display:flex;gap:8px;align-items:center;margin:8px 0;font-weight:500"><input type="checkbox" id="vjKv" style="width:22px;height:22px;flex:none">👁 Afficher le code</label><button class="btn" id="vjKe">Essayer et enregistrer</button><div class="dern" id="vjKm"></div></div>' : '') +
    (moi ? '<label style="display:block;margin:18px 0 8px">Mon adresse de départ</label><input id="vjA" style="margin-top:0" autocomplete="street-address" value="' + esc(r.adresse) + '" placeholder="Vide = départ du bureau"><div class="dern">Sert seulement à calculer l\'heure de départ. Elle n\'est affichée qu\'à vous.</div><div style="margin:8px 0 18px"><button class="ret" id="vjAe" ' + bs + '>Enregistrer l\'adresse</button></div>' +
      '<label>Notifications sur mon téléphone</label><div class="dern">Vers 16 h la veille : pièces à prendre et heure de départ. Et dès qu\'un rendez-vous est ajouté ou déplacé dans votre agenda Extrabat.</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn" id="vjN">🔔 ' + (r.actif ? 'Activer aussi sur ce téléphone' : 'Activer') + '</button>' + (r.actif ? '<button class="ret" id="vjE" ' + bs + '>Recevoir un essai</button><button class="ret" id="vjC" style="border-color:var(--ko);color:var(--ko)">Couper</button>' : '') + '</div><div class="dern" id="vjM"></div>' : '');
  const z = $('vjZ');
  z.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { vjPour = b.dataset.t; vjCharger(); });
  z.querySelectorAll('[data-j]').forEach(b => b.onclick = () => { d.setDate(d.getDate() + Number(b.dataset.j)); vjJour = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); vjCharger(); });
  z.querySelectorAll('[data-k]').forEach(c => c.onchange = () => { const o = vjTok(), n = {}; Object.keys(o).forEach(k => { if (k.slice(0, 10) >= new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10)) n[k] = 1; }); if (c.checked) n[c.dataset.k] = 1; else delete n[c.dataset.k]; ls.set('dict_pris', JSON.stringify(n)); });
  if (!moi) return;
  const agir = (b, op, data, fait) => async () => { b.disabled = true; $('vjM').textContent = ''; $('err').textContent = ''; let q; try { q = await api(op, data()); } catch (e) { q = { ok: false, message: 'Connexion impossible.' }; } b.disabled = false; if (!q.ok) { $('err').textContent = q.message; $('err').scrollIntoView({ block: 'center' }); return; } fait(); };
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
