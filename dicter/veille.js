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
// Notifications déjà actives ici ? Vu sur le téléphone lui-même (autorisation et abonnement), et reconnu par le serveur ; retenu pour ne pas clignoter à l'ouverture
let vjAbo = '', vjAOuv = false;
const vjIci = r => !!r.actif && ls.get('dict_vj_ici') === '1' && (!r.abos || !vjAbo || r.abos.includes(vjAbo));
async function vjVoirAbo() {
  let e = ''; try { const g = await Promise.race([navigator.serviceWorker.ready, new Promise((o, n) => setTimeout(n, 8000))]), a = Notification.permission === 'granted' && await g.pushManager.getSubscription(); if (a) { e = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(a.endpoint)))].slice(0, 6).map(b => b.toString(16).padStart(2, '0')).join(''); } } catch (x) { if (!x) return; }
  vjAbo = e; ls.set('dict_vj_ici', e ? '1' : '0'); if (vjR && MODE === 'jour' && $('vjNz') && $('vjNz').dataset.ici !== String(vjIci(vjR)) && !vjSaisie()) vjMontrer();
}
function initJour(jour) { vjR = null; vjPour = ''; vjJour = jour || ''; vjAOuv = false; vjCharger(); vjVoirAbo(); }
// Planning gardé sur le téléphone : affiché tout de suite, puis relu. 90 journées au plus (12 jours, toute l'équipe), jamais un jour passé.
const VJ_L = 'dict_vj_jours', vjAuj = () => new Date().toLocaleDateString('sv-SE');
const vjLire = () => { try { return JSON.parse(ls.get(VJ_L) || '{}'); } catch (e) { return {}; } };
function vjRanger(l, depuis) { const t = vjLire(), a = vjAuj(); [].concat(l).forEach(r => { const k = r.pour + '|' + r.jour; if (!depuis || !t[k] || (t[k].vu || 0) < depuis) t[k] = { ...r, vu: Date.now() }; }); Object.keys(t).filter(k => k.slice(-10) < a).forEach(k => delete t[k]); Object.keys(t).sort((x, y) => x.slice(-10) < y.slice(-10) ? -1 : 1).slice(90).forEach(k => delete t[k]); ls.set(VJ_L, JSON.stringify(t)); }
const vjSaisie = () => { if ($('vjZ') && $('vjZ').querySelector('[data-ou].on, [data-rtz]:not([hidden])')) return true; const a = document.activeElement; return !!a && $('vjZ') && $('vjZ').contains(a) && a.tagName === 'INPUT' && a.type !== 'checkbox' && a.value !== a.defaultValue; };
const vjSig = r => JSON.stringify({ ...r, lu: 0, vu: 0 });
function vjPoser(r) {
  const att = vjAtt(); r.rdv.forEach(x => x.pieces.forEach(p => { const v = att[r.jour + '|' + p.cle]; if (v === 0) p.pris = ''; else if (v && !p.pris) p.pris = r.moi; }));
  vjR = r; vjPour = r.pour; vjJour = r.jour; vjMontrer();
}
const vjEtat = (t, c) => { if ($('vjLu')) { $('vjLu').textContent = t; $('vjLu').style.color = c || ''; } };
const vjLu = r => r.lu ? 'Planning lu ' + (new Date(r.lu).toDateString() === new Date().toDateString() ? 'à ' : 'hier à ') + new Date(r.lu).toLocaleTimeString('fr-FR', { hour: 'numeric', minute: '2-digit' }).replace(':', ' h ') : '';
let vjNum = 0;
async function vjCharger() {
  const n = ++vjNum, pour = vjPour, jour = vjJour, perdu = () => n !== vjNum || MODE !== 'jour' || !$('vjZ'); let montre = '';
  if (!vjR || pour !== vjR.pour || jour !== vjR.jour) $('ok').innerHTML = '';
  $('err').textContent = ''; const ouvre = !pour && !jour; let k0 = (pour || MOI) + '|' + jour; if (ouvre) { try { const o = JSON.parse(ls.get('dict_vj_ouvre') || '{}'); if (o.m && o.m !== MOI) ls.del(VJ_L); else if (o.le === vjAuj()) k0 = o.k; } catch (e) {} }   // à l'ouverture : la journée montrée la dernière fois aujourd'hui, le temps que le serveur réponde
  const local = vjLire()[k0];
  if (local) { vjPoser(local); montre = vjSig(local); vjEtat(vjLu(local) + ', mise à jour…'); } else $('vjZ').innerHTML = '<div class="etat">Lecture du planning et des pièces…</div>';
  // Vrai si l'affichage est à jour ; le serveur répond de mémoire, « frais » lui fait relire Extrabat
  const lire = async frais => {
    let r; try { r = await api('vt_jour', { pour, jour, ...(frais ? { frais: 1 } : {}) }); } catch (e) { if (e.message === 'code') { ls.del(VJ_L); if (!perdu()) ecranCode('Session expirée : entrez à nouveau votre code.'); return true; } r = { ok: false, message: 'Connexion impossible.' }; }
    if (perdu()) return true;
    if (!r.ok) {
      if (montre) { vjEtat('⚠ ' + (r.message || 'Mise à jour impossible.') + ' ' + vjLu(vjR), 'var(--ko)'); return true; }
      $('vjZ').innerHTML = '<button class="ret" id="vjRe" style="border-color:var(--navy);color:var(--navy)">↻ Réessayer</button>'; $('err').textContent = r.message; $('vjRe').onclick = vjCharger; return true;
    }
    vjRanger(r); if (ouvre) ls.set('dict_vj_ouvre', JSON.stringify({ le: vjAuj(), m: MOI, k: r.pour + '|' + r.jour })); vjEnvoyer(); if (vjSig(r) !== montre && !(montre && vjSaisie())) { vjPoser(r); montre = vjSig(r); }
    const vieux = Date.now() - (r.lu || 0) > 35 * 60000; vjEtat(vjLu(r) + (vieux && !frais ? ', mise à jour…' : '')); return !vieux;
  };
  const bon = await lire(false); if (perdu()) return;
  (async () => { if (!bon) await lire(true); if (!perdu()) vjSuite(); })();
}
// Tous les jours gardés par le serveur arrivent en une fois (Clément, 31/12/2026) : d'abord la personne montrée, puis ses collègues ; flèches et prénoms répondent ensuite tout de suite
let vjAv = false; const vjTout = {};
async function vjSuite() {
  if (vjAv || !vjR) return; vjAv = true; const l = [vjR.pour, ...(vjR.techs || [])].filter((p, i, t) => t.indexOf(p) === i);
  try { for (const p of l) { const t = Date.now(); if (t - (vjTout[p] || 0) < 10 * 60000) continue; const r = await api('vt_jours', { pour: p }); if (!r.ok) break; vjTout[p] = t; if (r.jours.length) vjRanger(r.jours, t); } } catch (e) {} vjAv = false;
}
// Même liste dans widget/version.json (lue par le widget)
const VJ_OUTILS = ['Caisse d\'installation', 'Diable', 'Échelle', 'Perfo', 'Scie circulaire', 'Scellement chimique', 'Laser'];
const vjH = h => h.replace(/^0/, '').replace(':', ' h ').replace(/ h 00$/, ' h');
function vjMontrer() {
  const r = vjR, d = new Date(r.jour + 'T12:00:00'), moi = r.adresse !== undefined, sien = moi || r.conso === 1, chef = r.moi === 'Clément', qui = p => p.pris ? (p.pris === r.moi ? '✓ pris par vous' : '✓ pris par ' + p.pris) : '', bs = 'style="border-color:var(--navy);color:var(--navy)"', u = r.rdv[0];
  // Les pièces se prennent la veille : ce qui reste à cocher, tant que le jour n'est pas arrivé
  const iso = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }), demain = r.jour > iso, auj = r.jour === iso;
  const reste = () => { const l = r.rdv.flatMap(x => x.pieces), n = l.filter(p => !p.pris && !/^(À commander|Commandée)$/.test(p.etat)).length; return demain && moi && l.length ? '<div id="vjReste" style="margin-top:10px;font-weight:700;color:var(' + (n ? '--navy' : '--ok') + ')">' + (n ? '🎒 À prendre la veille : ' + (n > 1 ? 'il reste ' + n + ' choses' : 'il reste 1 chose') : l.some(p => !p.pris) ? '🎒 Tout ce qui est arrivé est pris' : '✓ Tout est pris, départ direct') + '</div>' : ''; };
  const carte = (x, i) => '<div class="pj-salle" style="margin-top:10px"><b style="color:var(--navy)">' + esc((x.heure ? vjH(x.heure) : 'Dans la journée') + ' · ' + x.client) + '</b><br><small class="dern">' + esc([{ sav: 'SAV', rev: 'Révision', inst: 'Installation', livr: 'Livraison consommable' }[x.genre], x.titre].filter(Boolean).join(' · ')) + '</small>' +
    (x.adresse ? '<br><a href="https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(x.adresse) + '" target="_blank" rel="noopener">📍 ' + esc(x.adresse) + '</a>' + '<br><a href="https://waze.com/ul?q=' + encodeURIComponent(x.adresse) + '&navigate=yes" target="_blank" rel="noopener" style="display:inline-block;padding:8px 0">🚗 Y aller avec Waze</a>' : '<div class="dern">Pas d\'adresse dans Extrabat</div>') + (i && x.trajet !== null ? '<div class="dern">' + x.trajet + ' min de route depuis le rendez-vous précédent' + (x.bouchons ? ', bouchons habituels compris' : '') + '</div>' : '') +
    (x.retard ? '<div style="margin-top:6px;color:var(--ko);font-weight:700">⏰ En retard de ' + x.retard.min + ' min, arrivée vers ' + esc(vjH(x.retard.arrivee)) + ' <small style="font-weight:500">(signalé à ' + esc(vjH(x.retard.a)) + ')</small></div>' : '') +
    (x.rappel ? '<div style="margin-top:4px;color:var(' + (/^(ok|mail)$/.test(x.rappel.etat) ? '--ok' : '--ko') + ')">' + (x.rappel.etat === 'ok' ? '💬 SMS de rappel au cabinet à ' + esc(vjH(x.rappel.a)) : x.rappel.etat === 'mail' ? '✉ E-mail de rappel au cabinet à ' + esc(vjH(x.rappel.a)) : '⚠ Rappel non envoyé' + (x.rappel.etat === 'sans' ? ' : pas d\'e-mail dans Extrabat' : '')) + '</div>' : '') +
    (moi && auj ? '<div style="margin-top:8px"><button class="ret" data-rt="' + esc(x.id) + '" ' + bs + '>⏰ ' + (x.retard ? 'Changer le retard' : 'Je suis en retard') + '</button><div class="chips" data-rtz="' + esc(x.id) + '" hidden style="margin-top:8px">' + [5, 10, 15, 20, 30, 45, 60, 90, 120].map(n => '<button data-rtm="' + n + '">' + n + ' min</button>').join('') + (x.retard ? '<button data-rtm="0">Finalement à l\'heure</button>' : '') + '</div></div>' : '') +
    (x.croix || []).map(c => '<div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:#FFF6E3;border:1px solid #E3A72F;color:var(--navy);font-size:15px">' + esc(c) + '</div>').join('') +
    ((x.avec || []).length ? '<div style="margin-top:4px;color:var(--navy)">👥 ' + (x.genre === 'livr' ? 'Par' : 'Avec') + ' <b>' + esc(x.avec.length > 1 ? x.avec.slice(0, -1).join(', ') + ' et ' + x.avec[x.avec.length - 1] : x.avec[0]) + '</b></div>' : '') +
    (x.consigne ? '<div style="font-size:14.5px;margin-top:6px;white-space:pre-line">' + esc(x.consigne) + '</div>' : '') +
    (x.genre === 'livr' ? livAller(x.client) : (x.memeCabinet ? '<div class="dern">Même cabinet : pièces listées plus haut</div>' : '') + (x.pieces.length ? '<div style="margin-top:8px"><b>À prendre</b></div>' + x.pieces.map(p => {
      const k = r.jour + '|' + p.cle, non = /^(À commander|Commandée)$/.test(p.etat);
      return '<div style="display:flex;align-items:flex-start"><label style="flex:1;display:flex;gap:10px;align-items:flex-start;padding:8px 0;font-weight:500;margin:0"><input type="checkbox" data-k="' + esc(k) + '"' + (p.pris ? ' checked' : '') + (moi ? '' : ' disabled') + ' style="width:24px;height:24px;flex:none"><span>' + esc((p.q > 1 ? p.q + ' × ' : '') + p.lib) + (p.ref ? ' <small class="dern">' + esc(p.ref) + '</small>' : '') + '<br><small style="color:' + (non ? 'var(--ko)' : 'var(--muted)') + '">' + esc((non ? '⚠ pas encore reçue (' + p.etat.toLowerCase() + ')' : p.casier ? 'casier ' + p.casier : p.etat ? p.etat.toLowerCase() : p.ajout ? '' : 'à vérifier') + (p.ajout ? '' : ' · ') + p.source) + '</small><small data-q="' + esc(k) + '" style="display:block;color:var(--ok);font-weight:700">' + esc(qui(p)) + '</small></span></label>' + (p.ajout && (moi || chef) ? '<button class="ret" data-ret="' + esc(p.cle) + '" aria-label="Retirer ' + esc(p.lib) + '" style="border:0;color:var(--ko);min-width:44px;min-height:44px">✕</button>' : '') + '</div>';
    }).join('') : x.piecesKo.length || x.memeCabinet ? '' : '<div class="dern" style="margin-top:6px">Aucune pièce notée pour cette intervention</div>') +
    (x.prevoir && !x.pieces.length ? '<div style="color:var(--ko);font-size:14.5px;margin-top:6px">⚠ À prévoir : « ' + esc(x.prevoir) + ' ». Rien n\'est noté dans les pièces ni les commandes, voir avec Bruno.</div>' : '') +
    ((x.aCote || []).length || (x.autres || []).length ? '<details class="dern" style="margin-top:8px"><summary style="padding:8px 0;cursor:pointer">Autres commandes en cours chez ce client</summary><div>Rien ne les relie à ce rendez-vous : elles ne sont pas à prendre.</div>' + (x.aCote || []).map(p => '<div style="margin-top:6px">' + esc((p.q > 1 ? p.q + ' × ' : '') + p.lib) + '<br><small>' + esc([p.ref, p.casier ? 'casier ' + p.casier : (p.etat || '').toLowerCase(), p.source].filter(Boolean).join(' · ')) + '</small></div>').join('') + (x.autres || []).filter(c => !(x.aCote || []).some(p => p.source.split(',')[0] === 'commande ' + c)).map(c => '<div style="margin-top:6px">Matériel, commande ' + esc(c) + '</div>').join('') + '</details>' : '') +
    (x.piecesKo.length ? '<div style="color:var(--ko);font-size:14px;margin-top:6px">⚠ Liste incomplète, non lu : ' + esc(x.piecesKo.join(' et ')) + '. Vérifiez dans Extrabat.</div>' : '') +
    (moi || chef ? '<div style="margin-top:8px"><button class="ret" data-ajo="' + esc(x.id) + '" ' + bs + (x.genre === 'inst' ? ' hidden' : '') + '>+ Outils et matériel à prendre</button><div data-ajz="' + esc(x.id) + '"' + (x.genre === 'inst' ? '' : ' hidden') + '><div class="dern">Touchez tout ce qu\'il faut, puis Ajouter.</div><div class="chips" style="margin:6px 0">' + VJ_OUTILS.filter(o => !x.pieces.some(p => p.lib.toLowerCase() === o.toLowerCase())).map(o => '<button data-ou="' + esc(o) + '" aria-pressed="false">' + esc(o) + '</button>').join('') + '</div><input data-aj="' + esc(x.id) + '" maxlength="80" style="margin:0" placeholder="Autre chose à prendre" aria-label="Chose à prendre à ajouter"><button class="btn" data-ajb="' + esc(x.id) + '" style="margin-top:8px">Ajouter</button></div></div>' : '')) + '</div>';
  // Consommable : pièces des 7 derniers jours à livrer, et quand un collègue du matériel passe chez ce client
  const livAller = c => LIV_OK ? '<button class="btn liv" data-liv="' + esc(c) + '" style="margin-top:10px">📦 Ouvrir la livraison</button>' : '';
  const carteL = x => '<div class="pj-salle" style="margin-top:10px"><b style="color:var(--navy)">' + esc(x.client) + '</b>' + (x.ville ? ' <small class="dern">' + esc(x.ville) + '</small>' : '') + x.docs.map(d => '<div class="dern">' + esc(maj(d)) + '</div>').join('') + (x.prevue ? '<div class="dern">Votre livraison : ' + esc(x.prevue) + '</div>' : '') +
    x.passages.map(p => '<div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:#FFF6E3;border:1px solid #E3A72F;color:var(--navy);font-size:15px">🔧 ' + esc(p) + '</div>').join('') + livAller(x.client) + '<button class="ret" data-li="' + esc(x.cx) + '" data-n="' + esc(x.n.join()) + '" style="margin:10px 0 0;border-color:var(--navy);color:var(--navy)">Rien à livrer (envoi direct, déjà livré…)</button></div>';
  const aLivrer = () => { if (!r.aLivrer) return ''; const oui = r.aLivrer.filter(x => x.passages.length), non = r.aLivrer.filter(x => !x.passages.length), fin = r.finPassages ? ' d\'ici au ' + esc(r.finPassages) : '';
    return '<div style="margin-top:20px"><b style="color:var(--navy);font-size:17px">À livrer, et on passe chez eux</b><div class="dern">Vos commandes, bons de livraison et factures des 7 derniers jours.</div></div>' + (oui.length ? oui.map(carteL).join('') : '<div class="dern" style="margin-top:8px">Aucun passage du matériel chez ces clients' + fin + '.</div>') +
      (non.length ? '<details style="margin-top:12px"><summary class="dern" style="padding:10px 0;cursor:pointer">Autres clients à livrer, sans passage' + fin + ' (' + non.length + ')</summary>' + non.map(carteL).join('') + '</details>' : '') +
      (r.retires && r.retires.length ? '<details style="margin-top:4px"><summary class="dern" style="padding:10px 0;cursor:pointer">Retirés de la liste (' + r.retires.length + ')</summary>' + r.retires.map(x => '<div class="dern" style="padding:6px 0">' + esc(x.client) + ' <button class="ret" data-li="' + esc(x.cx) + '" data-n="' + esc(x.n.join()) + '" data-re="1" style="margin:4px 0 0;border-color:var(--navy);color:var(--navy)">Remettre dans la liste</button></div>').join('') + '</details>' : ''); };
  $('vjZ').innerHTML = (r.techs.length ? '<div class="chips" id="vjT">' + r.techs.map(t => '<button data-t="' + esc(t) + '" class="' + (t === r.pour ? 'on' : '') + '">' + esc(t) + '</button>').join('') + '</div>' : '') +
    '<div style="display:flex;gap:8px;align-items:center;margin:8px 0"><button class="ret" data-j="-1" aria-label="Jour précédent" ' + bs + '>‹</button><b style="flex:1;text-align:center;color:var(--navy)">' + esc(maj(d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }))) + (r.meteo ? '<span id="vjMt" style="display:block;font-size:26px;line-height:1.3">' + esc(r.meteo.grand) + '</span>' + (r.meteo.detail ? '<span style="display:block;font-size:16px;font-weight:500">' + esc(maj(r.meteo.detail)) + '</span>' : '') : '') + '</b><button class="ret" data-j="1" aria-label="Jour suivant" ' + bs + '>›</button></div>' +
    '<div class="dern" id="vjLu" style="text-align:center;margin-bottom:8px">' + esc(vjLu(r)) + '</div>' + (r.alerte ? '<p class="err">' + esc(r.alerte) + '</p>' : '') +
    // Toujours visible sur sa propre journée (Clément, 01/01/2027 : « je ne vois pas le bouton »), quel que soit le jour affiché
    (moi ? '<button class="ret" id="vjRt" style="width:100%;min-height:50px;margin:0 0 10px;border-color:var(--navy);color:var(--navy);font-weight:700">⏰ Je suis en retard</button><div class="dern" id="vjRm" hidden style="text-align:center;margin:0 0 10px"></div>' : '') +
    (moi && r.confirmer ? '<div class="pj-salle" style="border:2px solid #E3A72F;margin-bottom:10px"><b style="color:var(--navy)">' + (r.adresse ? 'Est-ce bien votre adresse ?' : 'D\'où partez-vous le matin ?') + '</b><div class="dern">' + (r.adresse && !/^\d/.test(r.adresse) ? 'Il manque le numéro : ajoutez-le. ' : '') + 'Elle sert à calculer votre heure de départ. Elle n\'est affichée qu\'à vous.</div><input id="vjCa" autocomplete="street-address" value="' + esc(r.adresse) + '" placeholder="Numéro, rue, code postal, ville"><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn" id="vjCo">C\'est mon adresse</button><button class="ret" id="vjCb" ' + bs + '>Je pars du bureau</button></div></div>' : '') +
    (r.livr ? (u ? r.rdv.map(carte).join('') : '<div class="etat">Aucune livraison de consommable ce jour-là.</div>') + aLivrer() : u ? '<div class="pj-salle" style="background:var(--navy);color:#fff">' + (u.depart ? '🚗 Départ ' + (r.chezSoi ? 'du domicile' : 'du bureau') + ' à <b style="font-size:22px;color:#E3A72F">' + vjH(u.depart) + '</b><br><small>pour être à ' + esc(vjH(u.heure)) + ' chez ' + esc(u.client) + ' · ' + u.trajet + ' min de route' + (u.bouchons ? ' avec les bouchons habituels à cette heure, plus une petite marge' : ' sans bouchons, plus une marge pour les bouchons') + '</small>' : 'Heure de départ non calculée' + (u.adresse ? '' : ' : pas d\'adresse dans Extrabat')) + '</div>' + reste() + (r.conseils || []).map(c => '<div style="margin-top:8px;font-size:15px">💡 ' + esc(c) + '</div>').join('') + r.rdv.map(carte).join('') : '<div class="etat">Aucun SAV, révision ou installation ce jour-là.</div>') +
    (r.meteo ? '<div class="dern" style="margin-top:10px">Météo : <a href="https://www.met.no/en" target="_blank" rel="noopener">MET Norway</a>, <a href="https://creativecommons.org/licenses/by/4.0/deed.fr" target="_blank" rel="noopener">CC BY 4.0</a></div>' : '') +
    (moi && r.trafic === false ? '<div class="pj-salle" style="margin-top:14px;border-color:#E3A72F"><label style="display:block;margin:0 0 8px">Clé TomTom (bouchons du matin)</label><input id="vjK" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" style="margin-top:0" placeholder="Collez la clé ici"><label style="display:flex;gap:8px;align-items:center;margin:8px 0;font-weight:500"><input type="checkbox" id="vjKv" style="width:22px;height:22px;flex:none">👁 Afficher le code</label><button class="btn" id="vjKe">Essayer et enregistrer</button><div class="dern" id="vjKm"></div></div>' : '') +
    (moi && r.sms ? '<div class="pj-salle" style="margin-top:14px"><label style="display:block;margin:0 0 4px">E-mail de rappel aux cabinets, la veille</label><div class="dern">' + (r.sms.actif ? '<b style="color:var(--ok)">✓ Activés</b>, envoyés à 14 h, jamais après 16 h, un seul par cabinet.' : '<b>Arrêtés.</b> Aucun e-mail ne part.') + '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="ret" id="vsP" ' + bs + '>Voir les prochains e-mails</button><button class="ret" id="vsE" ' + bs + '>M\'envoyer un essai</button><button class="' + (r.sms.actif ? 'ret' : 'btn') + '" id="vsA"' + (r.sms.actif ? ' style="border-color:var(--ko);color:var(--ko)"' : '') + '>' + (r.sms.actif ? 'Arrêter' : 'Activer') + '</button></div>' + '<div class="dern" id="vsM" style="white-space:pre-line;margin-top:8px"></div></div>' : '') +
    (moi ? (r.confirmer ? '' : '<div class="dern" id="vjAz"' + (vjAOuv ? ' hidden' : '') + ' style="display:' + (vjAOuv ? 'none' : 'flex') + ';gap:10px;align-items:center;margin:18px 0 0"><span style="flex:1"><b style="color:var(--ok)">✓</b> ' + (r.adresse ? 'Adresse de départ enregistrée' : 'Départ du bureau') + '</span><button class="ret" id="vjAm" ' + bs + '>Modifier</button></div>') +
      '<div id="vjAf"' + (r.confirmer || !vjAOuv ? ' hidden' : '') + '><label style="display:block;margin:18px 0 8px">Mon adresse de départ</label><input id="vjA" style="margin-top:0" autocomplete="street-address" value="' + esc(r.adresse) + '" placeholder="Vide = départ du bureau"><div class="dern">Sert seulement à calculer l\'heure de départ. Elle n\'est affichée qu\'à vous.</div><div style="margin:8px 0 0"><button class="ret" id="vjAe" ' + bs + '>Enregistrer l\'adresse</button></div></div>' : '') +
    (sien ? '<div id="vjNz" data-ici="' + vjIci(r) + '" style="margin-top:18px">' + (vjIci(r) ? '<div class="dern"><b style="color:var(--ok)">✓</b> Notifications activées sur ce téléphone' + (moi ? ' : la veille vers 16 h, et à chaque rendez-vous ajouté ou déplacé.' : ' : quand le matériel passe chez un praticien que vous avez à livrer.') + '</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="ret" id="vjE" ' + bs + '>Recevoir un essai</button><button class="ret" id="vjC" style="border-color:var(--ko);color:var(--ko)">Couper</button></div>' :
        '<label>Notifications sur mon téléphone</label><div class="dern">' + (moi ? 'Vers 16 h la veille : pièces à prendre et heure de départ. Et dès qu\'un rendez-vous est ajouté ou déplacé dans votre agenda Extrabat.' : 'Quand le matériel passe chez un praticien que vous avez à livrer.') + (r.actif ? ' Déjà actives sur un autre téléphone.' : '') + '</div><button class="btn" id="vjN" style="margin-top:8px">🔔 Activer sur ce téléphone</button>') + '<div class="dern" id="vjM"></div></div>' : '');
  const z = $('vjZ');
  z.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { vjPour = b.dataset.t; vjCharger(); });
  z.querySelectorAll('[data-j]').forEach(b => b.onclick = () => { d.setDate(d.getDate() + Number(b.dataset.j)); vjJour = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); vjCharger(); });
  z.querySelectorAll('[data-k]').forEach(c => c.onchange = () => {
    const k = c.dataset.k, a = vjAtt(); a[k] = c.checked ? 1 : 0; ls.set('dict_pris_att', JSON.stringify(a));
    r.rdv.forEach(x => x.pieces.forEach(p => { if (r.jour + '|' + p.cle === k) { p.pris = c.checked ? r.moi : ''; z.querySelectorAll('[data-q]').forEach(q => { if (q.dataset.q === k) q.textContent = qui(p); }); } })); if ($('vjReste')) $('vjReste').outerHTML = reste(); vjRanger(r); vjEnvoyer();
  });
  const noter = async (b, op, data) => { b.disabled = true; $('err').textContent = ''; let q; try { q = await api(op, { jour: r.jour, pour: r.pour, ...data }); } catch (e) { q = { ok: false, message: 'Connexion impossible : rien n\'a été changé.' }; } b.disabled = false; if (!q.ok) { $('err').textContent = q.message; $('err').scrollIntoView({ block: 'center' }); return; } vjCharger(); };
  z.querySelectorAll('[data-ajo]').forEach(b => b.onclick = () => { b.hidden = true; z.querySelector('[data-ajz="' + b.dataset.ajo + '"]').hidden = false; });
  z.querySelectorAll('[data-ajb]').forEach(b => {
    const f = z.querySelector('[data-ajz="' + b.dataset.ajb + '"]'), i = f.querySelector('input'), pris = () => [...f.querySelectorAll('[data-ou].on')].map(o => o.dataset.ou).concat(i.value.trim() || []), dire = () => { const n = pris().length; b.textContent = n > 1 ? 'Ajouter les ' + n + ' choses' : 'Ajouter'; };
    f.querySelectorAll('[data-ou]').forEach(o => o.onclick = () => { o.setAttribute('aria-pressed', o.classList.toggle('on')); dire(); }); i.oninput = dire;
    b.onclick = () => { const l = pris(); if (l.length) noter(b, 'vt_ajouter', { rdv: b.dataset.ajb, libs: l }); else i.focus(); }; i.onkeydown = e => { if (e.key === 'Enter') b.click(); };
  });
  // Bouton du haut : ouvre le choix des minutes du rendez-vous en cours ou suivant ; un autre jour affiché, il revient d'abord à aujourd'hui
  const ouvrirRetard = () => {
    const h = new Date(Date.now() - 45 * 60000).toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }), l = r.rdv.filter(x => x.heure), x = l.find(y => y.heure >= h) || l[l.length - 1] || r.rdv[0];
    if (!x) { $('vjRm').hidden = false; $('vjRm').textContent = 'Vous n\'avez aucun rendez-vous aujourd\'hui : personne à prévenir.'; return; }
    const c = [...z.querySelectorAll('[data-rtz]')].find(y => y.dataset.rtz === x.id); c.hidden = false; c.parentNode.parentNode.scrollIntoView({ block: 'center' });
  };
  if ($('vjRt')) $('vjRt').onclick = async () => { if (auj) return ouvrirRetard(); vjJour = iso; await vjCharger(); if ($('vjRt') && vjR.jour === iso) $('vjRt').click(); };
  z.querySelectorAll('[data-rt]').forEach(b => { const c = z.querySelector('[data-rtz="' + b.dataset.rt + '"]'); b.onclick = () => { c.hidden = !c.hidden; }; c.querySelectorAll('[data-rtm]').forEach(k => k.onclick = async () => {
    c.querySelectorAll('button').forEach(y => { y.disabled = true; }); $('err').textContent = ''; let q; try { q = await api('vt_retard', { rdv: b.dataset.rt, min: Number(k.dataset.rtm) }); } catch (e) { q = { ok: false, message: 'Pas de connexion : l\'agence n\'est PAS prévenue. Appelez le 04 69 96 03 60.' }; }
    if (!q.ok) { c.querySelectorAll('button').forEach(y => { y.disabled = false; }); $('err').textContent = q.message; $('err').scrollIntoView({ block: 'center' }); return; }
    await vjCharger(); const n = q.prevenus || [], lien = (h, t, f) => '<a href="' + esc(h) + '" style="display:block;text-align:center;text-decoration:none;font-weight:700;border-radius:12px;padding:14px;margin-top:8px;border:2px solid ' + (f ? '#E3A72F;background:var(--navy);color:#fff' : 'var(--navy);color:var(--navy)') + '">' + t + '</a>';
    $('ok').innerHTML = '<p style="font-weight:700;color:var(' + (n.length ? '--ok' : '--ko') + ')">' + (n.length ? '✓ Prévenu : ' + esc(n.join(', ')) : 'Retard noté, mais aucun téléphone de l\'agence n\'a reçu la notification : appelez le 04 69 96 03 60.') + '</p>' +
      (q.mobile ? '<p style="margin:0">Le cabinet n\'est pas encore prévenu : le message est écrit, il reste à l\'envoyer.</p>' + lien('sms:' + q.mobile + '?body=' + encodeURIComponent(q.sms), '💬 Envoyer le SMS au cabinet', 1) : q.sms ? '<p style="margin:0">Le cabinet n\'est pas prévenu : pas de portable dans Extrabat.' + (q.fixe ? '' : ' Aucun numéro non plus.') + '</p>' : '') + (q.fixe ? lien('tel:' + q.fixe, '📞 Appeler le cabinet', !q.mobile) : ''); $('ok').scrollIntoView({ block: 'center' });
  }); });
  z.querySelectorAll('[data-liv]').forEach(b => b.onclick = () => livOuvrir(b.dataset.liv));
  z.querySelectorAll('[data-li]').forEach(b => b.onclick = () => noter(b, 'vt_livre', { cx: b.dataset.li, docs: b.dataset.n.split(','), remettre: !!b.dataset.re }));
  z.querySelectorAll('[data-ret]').forEach(b => b.onclick = () => noter(b, 'vt_retirer', { id: b.dataset.ret }));
  if (!sien) return;
  const agir = (b, op, data, fait) => async () => { b.disabled = true; $('vjM').textContent = ''; $('err').textContent = ''; let q; try { q = await api(op, data()); } catch (e) { q = { ok: false, message: 'Connexion impossible.' }; } b.disabled = false; if (!q.ok) { $('err').textContent = q.message; $('err').scrollIntoView({ block: 'center' }); return; } fait(); };
  if ($('vjCo')) {
    $('vjCo').onclick = () => { if (!$('vjCa').value.trim()) { $('err').textContent = 'Écrivez votre adresse, ou touchez « Je pars du bureau ».'; $('err').scrollIntoView({ block: 'center' }); return; } agir($('vjCo'), 'vt_adresse', () => ({ adresse: $('vjCa').value }), vjCharger)(); };
    $('vjCb').onclick = agir($('vjCb'), 'vt_adresse', () => ({ adresse: '' }), vjCharger);
  }
  if ($('vjAm')) $('vjAm').onclick = () => { vjAOuv = true; $('vjAz').style.display = 'none'; $('vjAf').hidden = false; $('vjA').focus(); };
  if ($('vjAe')) $('vjAe').onclick = agir($('vjAe'), 'vt_adresse', () => ({ adresse: $('vjA').value }), () => { vjAOuv = false; document.activeElement.blur(); return vjCharger(); });
  if ($('vjK')) {
    $('vjKv').onchange = () => { $('vjK').type = $('vjKv').checked ? 'text' : 'password'; };
    $('vjKe').onclick = async () => { const b = $('vjKe'); b.disabled = true; $('vjKm').textContent = 'Essai en cours…'; let q; try { q = await api('vt_cle', { cle: $('vjK').value }); } catch (e) { q = { ok: false, message: 'Connexion impossible.' }; } b.disabled = false; $('vjKm').textContent = (q.ok ? '✓ Clé enregistrée. ' : '') + q.message; if (q.ok) { $('vjK').value = ''; b.hidden = true; } };
  }
  if ($('vsM')) {
    const sms = async (b, corps, ok) => { b.disabled = true; $('vsM').textContent = 'Un instant…'; let q; try { q = await api('vt_sms', corps); } catch (e) { q = { ok: false, message: 'Connexion impossible.' }; } if (!$('vsM')) return; b.disabled = false; $('vsM').textContent = (q.ok ? '✓ ' : '') + (q.message || ''); if (q.ok) ok(q); };
    const apres = async q => { await vjCharger(); if ($('vsM')) { $('vsM').textContent = '✓ ' + q.message; $('vsM').scrollIntoView({ block: 'center' }); } };
      $('vsP').onclick = () => sms($('vsP'), { faire: 'apercu' }, q => { $('vsM').textContent = q.l.length ? q.l.map(x => '✉ ' + x.client + (x.email ? ' : ' + x.email : ' : ⚠ pas d\'e-mail dans Extrabat, rien ne partira') + '\n\n' + x.texte).join('\n\n――――――\n\n') : 'Aucun rendez-vous à rappeler le prochain jour travaillé.'; });
      $('vsE').onclick = () => sms($('vsE'), { faire: 'essai' }, () => {});
      $('vsA').onclick = () => sms($('vsA'), { faire: r.sms.actif ? 'arret' : 'actif' }, apres);
  }
  if ($('vjN')) $('vjN').onclick = vjActiver;
  if ($('vjE')) $('vjE').onclick = agir($('vjE'), 'vt_essai', () => ({}), () => { $('vjM').textContent = '✓ Envoyée : elle doit arriver dans quelques secondes.'; });
  if ($('vjC')) $('vjC').onclick = agir($('vjC'), 'vt_couper', () => ({}), async () => { try { const a = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (a) await a.unsubscribe(); } catch (e) {} ls.set('dict_vj_ici', '0'); vjAbo = ''; vjCharger(); });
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
    await vjVoirAbo(); await vjCharger(); if ($('vjM')) $('vjM').textContent = 'Touchez « Recevoir un essai » pour vérifier.';
  } catch (e) { m.textContent = 'Activation impossible : ' + e.message; } finally { b.disabled = false; }
}
