// Contrat d'entretien à proposer UN AN avant la révision (prélèvement mensuel qui finance la révision) :
// appareils « RAPPEL » (sans contrat) dont la révision tombe dans les 12 mois → par cabinet, une fois par échéance :
// une PROPOSITION (onglet « Propositions contrat ») et une tâche pour Clément. La proposition part au praticien
// depuis l'Agence (PDF aux couleurs AD + CG + mandat SEPA) ; le devis Extrabat n'est créé qu'une fois le contrat validé
// (chaque révision avec sa nomenclature de pièces + UN déplacement selon la zone).
var AGENCE_ADRESSE = '10 rue de la Prade, 34880 Lavérune, France';
// Zones de déplacement (distance par la route depuis l'agence, aller simple) → article Extrabat (prix HT)
var ZONES_DEPLACEMENT = [
  { max: 25, code: 'FM1', lib: 'Forfait déplacement en zone 1 (Montpellier et périphérie)', ht: 48.3333 },
  { max: 70, code: 'Forfait-Z2', lib: 'Forfait déplacement en zone 2 (de Nîmes à Béziers)', ht: 72.5 },
  { max: 100, code: 'Forfait-Z3', lib: 'Forfait déplacement en zone 3 (de Narbonne à Alès)', ht: 104.1667 },
  { max: 99999, code: 'Forfait-HZ', lib: 'Forfait déplacement supérieur à 200 km aller-retour', ht: 133.3333 }];
// Adresse du cabinet (Extrabat) → distance par la route → zone. Gardé en mémoire par cabinet.
function zoneDeplacement_(exId) {
  var props = PropertiesService.getScriptProperties(), k = 'ZONE_' + exId, deja = props.getProperty(k);
  if (deja) { try { return JSON.parse(deja); } catch (e) {} }
  var c = exbCall_('get', '/v3/client/' + encodeURIComponent(exId), { include: 'telephone,adresse' }), adr = (exbResume_(c).adresse || '').replace(/\n/g, ', ');
  if (!adr) { return null; }
  var km = null;
  try { var d = Maps.newDirectionFinder().setOrigin(AGENCE_ADRESSE).setDestination(adr + ', France').setMode(Maps.DirectionFinder.Mode.DRIVING).getDirections(); km = Math.round(d.routes[0].legs[0].distance.value / 1000); } catch (e) { return null; }
  var z = ZONES_DEPLACEMENT.filter(function (x) { return km <= x.max; })[0], o = { km: km, code: z.code, lib: z.lib, ht: z.ht, adresse: adr };
  props.setProperty(k, JSON.stringify(o));
  return o;
}
// Description Extrabat des articles de révision (liste des opérations / pièces), colonne F de l'onglet Tarifs entretien
function revDescriptions_() {
  var sh = getSpreadsheet_().getSheetByName(SHEET_TARIFS), o = {};
  if (!sh || sh.getLastColumn() < 6) { return o; }
  sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(7, sh.getLastColumn())).getValues().forEach(function (r) { if (r[2] && r[5]) { o[String(r[2])] = String(r[5]); } });
  return o;
}
// Nomenclature des révisions (pièces changées + main-d'œuvre), colonne G de l'onglet Tarifs entretien :
// relevée sur les dernières factures et devis Extrabat (ligne parent « nomenclature » + composants au même nomenclatureId).
function revNomenclatures_() {
  var sh = getSpreadsheet_().getSheetByName(SHEET_TARIFS), o = {};
  if (!sh || sh.getLastColumn() < 7) { return o; }
  sh.getRange(2, 1, sh.getLastRow() - 1, 7).getValues().forEach(function (r) { if (r[2] && r[6]) { try { o[String(r[2])] = JSON.parse(r[6]); } catch (e) {} } });
  return o;
}
// Lignes Extrabat d'un devis de contrat : par appareil la révision (parent, prix du tarif) et sa nomenclature
// (composants au même nomenclatureId : comme sur nos factures, seul le parent compte dans le total), puis UN déplacement.
function ctrLignes_(items, zone, descs, nomencs) {
  var r2 = function (v) { return Math.round(v * 100) / 100; }, el = [];
  var ligne = function (code, desc, q, puht, extra) {
    var ht = r2(puht * q), o = { code: code || '', description: desc, quantite: q, puht: r2(puht), totalHt: ht, totalEscompte: 0, totalNet: ht, tauxTva: 20, totalTva: r2(ht * 0.2), totalTtc: r2(ht * 1.2),
      ordre: el.length + 1, tenueStock: false, prixMini: 0, nomenclature: false, poids: 0, prixAchat: 0, quantiteConditionnement: 1, tauxRemise: 0, numLigne: '' };
    Object.keys(extra || {}).forEach(function (k) { o[k] = extra[k]; }); el.push(o); return o;
  };
  var n = 0;
  items.forEach(function (x) {
    var ttc = r2(Number(x.prix) || 0), ht = ttc / 1.2, ops = descs[x.code] || '', comp = nomencs[x.code] || [], nid = comp.length ? n + 1 : null; // Extrabat veut un nombre
    var info = [x.repere, x.serie ? 'N° de série ' + x.serie : ''].filter(String);
    var p = ligne(x.code, '<mep style="font-weight: bold; color: navy;">' + (x.modele || x.appareil) + '</mep>' + (info.length ? '<br>' + info.join(' · ') : '') + (ops ? '<br>' + ops : ''), 1, ht,
      nid ? { numLigne: String(++n), nomenclature: true, nomenclatureId: nid } : { numLigne: String(++n) });
    p.totalTtc = ttc; p.totalTva = r2(ttc - p.totalHt);
    // composants (pièces changées + main-d'œuvre) listés sans prix : l'API recalcule le total avec toutes les lignes,
    // le prix de la révision reste porté par la ligne parent (tarif)
    comp.forEach(function (c) { ligne(c.code, c.d, Number(c.q) || 1, 0, { nomenclatureId: nid }); });
  });
  if (zone) {
    var l = ligne(zone.code, '<mep style="font-weight: bold; color: navy;">' + zone.lib + '</mep><br>Un seul déplacement pour toutes les révisions (' + zone.km + ' km de l\'agence)', 1, zone.ht, { numLigne: String(++n) });
  }
  return el;
}
var SHEET_PROPCTR = 'Propositions contrat';
var PROPCTR_HEADERS = ['N°', 'Créée le', 'Identifiant cabinet', 'Cabinet', 'Client Extrabat', 'E-mail praticien', 'Révision le', 'Total TTC / an', 'Mensualité TTC',
  'Statut', 'Envoyée le', 'Version', 'Validée le', 'Devis Extrabat', 'Tâche', 'Notes', 'Appareils (JSON)', 'Déplacement (JSON)', 'Forfait VIP'];
var PROPCTR_STATUTS = ['À envoyer', 'Envoyée', 'Validée', 'Refusée'];
var PCT = { n: 0, cree: 1, cabId: 2, cab: 3, exId: 4, email: 5, rev: 6, total: 7, mens: 8, statut: 9, envoi: 10, version: 11, valide: 12, devis: 13, tache: 14, notes: 15, items: 16, zone: 17, vip: 18 };
function propCtrFeuille_() {
  var ss = getSpreadsheet_(), sh = ss.getSheetByName(SHEET_PROPCTR);
  if (!sh) {
    sh = ss.insertSheet(SHEET_PROPCTR);
    styleSheet_(sh, PROPCTR_HEADERS, [170, 95, 120, 200, 100, 200, 95, 100, 100, 100, 95, 60, 95, 190, 90, 240, 300, 200, 90]);
    setChoices_(sh, PCT.statut + 1, PROPCTR_STATUTS);
  }
  return sh;
}
function propCtrObj_(r, ligne) {
  var d = function (x) { var v = dateOrNull_(x); return v ? fmt_(v, 'dd/MM/yyyy') : ''; }, js = function (x) { try { return JSON.parse(x || 'null'); } catch (e) { return null; } };
  return { ligne: ligne, n: String(r[PCT.n]), cree: d(r[PCT.cree]), cabId: String(r[PCT.cabId] || ''), cabinet: String(r[PCT.cab] || ''), exId: String(r[PCT.exId] || ''),
    email: String(r[PCT.email] || ''), revision: d(r[PCT.rev]), total: Number(r[PCT.total]) || 0, mens: Number(r[PCT.mens]) || 0, statut: String(r[PCT.statut] || 'À envoyer'),
    envoyee: d(r[PCT.envoi]), version: Number(r[PCT.version]) || 0, validee: d(r[PCT.valide]), devis: String(r[PCT.devis] || ''), tache: String(r[PCT.tache] || ''),
    notes: String(r[PCT.notes] || ''), items: js(r[PCT.items]) || [], zone: js(r[PCT.zone]), vip: String(r[PCT.vip] || '') === 'OUI' };
}
function propCtrTrouver_(n) {
  var sh = propCtrFeuille_(), v = sh.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) { if (String(v[i][PCT.n]) === String(n)) { return { sh: sh, ligne: i + 1, p: propCtrObj_(v[i], i + 1) }; } }
  return null;
}
// E-mail du praticien : fiche Extrabat (gardé en mémoire)
function emailCabinet_(exId) {
  if (!exId) { return ''; }
  var props = PropertiesService.getScriptProperties(), k = 'EXBMAIL_' + exId, deja = props.getProperty(k);
  if (deja !== null) { return deja; }
  var e = ''; try { e = String(exbResume_(exbCall_('get', '/v3/client/' + encodeURIComponent(exId), { include: 'telephone,adresse' })).email || '').trim(); } catch (x) { return ''; }
  props.setProperty(k, e); return e;
}
function contratsAProposer_(seul) {
  var sh = getSpreadsheet_().getSheetByName(SHEET_MATERIEL); if (!sh) { return 0; }
  var rows = sh.getDataRange().getValues(), today = today_(), par = {}, props = PropertiesService.getScriptProperties();
  for (var i = 1; i < rows.length; i++) {
    if (!String(rows[i][CM.id]).trim() || (seul && String(rows[i][CM.id]) !== seul)) { continue; }
    var it = materielItem_(rows[i], i + 1, today);
    if (!it.rappel || !it._prochaine) { continue; }
    var j = Math.round((it._prochaine.getTime() - today.getTime()) / 86400000);
    if (j > 366 || j < 0) { continue; }
    var id = String(rows[i][CM.id]), p = par[id] || (par[id] = { cab: String(rows[i][CM.cab] || id), items: [], prochaine: it._prochaine });
    p.items.push(it); if (it._prochaine.getTime() < p.prochaine.getTime()) { p.prochaine = it._prochaine; }
  }
  var gerant = membre_(COMPTE_SERVEUR, 'Clément'), n = 0, t0 = Date.now(), psh = null;
  var r2 = function (v) { return Math.round(v * 100) / 100; }, eur = function (v) { return euros_(v); };
  Object.keys(par).forEach(function (id) {
    if (Date.now() - t0 > 300000) { return; } // le reste passera la nuit suivante
    var p = par[id], k = 'PCPROP_' + id + '_' + fmt_(p.prochaine, 'yyyyMM');
    if (props.getProperty(k)) { return; }
    var exId = exbLien_(id) || (/^EXB-\d+$/.test(id) ? id.slice(4) : '');
    var zone = null; if (exId) { try { zone = zoneDeplacement_(exId); } catch (e) {} }
    var email = emailCabinet_(exId);
    var totalRev = p.items.reduce(function (s, x) { return s + (Number(x.prix) || 0); }, 0), dep = zone ? r2(zone.ht * 1.2) : 0;
    var total = r2(totalRev + dep), mens = Math.ceil(total / 12 * 100) / 100, num = 'CONTRAT-' + id + '-' + fmt_(p.prochaine, 'yyyyMM');
    var items = p.items.map(function (x) { return { code: x.code, appareil: x.appareil, modele: x.modele, repere: x.repere, serie: x.serie, prix: x.prix }; });
    var detail = 'Proposition ' + num + ' : Agence › SAV › Révisions › « Contrats à proposer ». Bouton « Envoyer au praticien » (PDF + CG + mandat SEPA), puis « Validé » quand il accepte : le devis Extrabat se crée à ce moment-là.' +
      (email ? '' : '\nE-mail du praticien absent de sa fiche Extrabat : le saisir avant l\'envoi.') + (zone ? '' : '\nAdresse du cabinet introuvable : déplacement non compté.') +
      '\nRévision prévue le ' + fmt_(p.prochaine, 'dd/MM/yyyy') + ' :\n' +
      p.items.map(function (x) { return '- ' + String(x.modele || x.appareil).replace(/R[ée]vision annuelle\s*/i, '') + (x.repere ? ' (' + x.repere + ')' : '') + (x.prix ? ' : ' + eur(x.prix) : ''); }).join('\n') +
      (zone ? '\n- Déplacement ' + zone.code + ' (' + zone.km + ' km) : ' + eur(dep) : '') + '\nTotal : ' + eur(total) + ' TTC par an, soit ' + eur(mens) + ' TTC par mois.';
    var t = null; try { t = tacheAjouter_(gerant, { titre: 'Envoyer la proposition de contrat d\'entretien (' + eur(mens) + ' TTC / mois)', cabinet: p.cab, detail: detail, pour: [gerant.prenom] }); } catch (e) {}
    psh = psh || propCtrFeuille_();
    psh.appendRow([num, new Date(), id, p.cab, exId, email, p.prochaine, total, mens, 'À envoyer', '', 0, '', '', (t && t.n) || '', '', JSON.stringify(items), zone ? JSON.stringify(zone) : '']);
    props.setProperty(k, num); n++;
  });
  return n;
}

// ---------------- Agence : propositions de contrat ----------------
function propCtrListe_() {
  var sh = propCtrFeuille_(), v = sh.getDataRange().getValues(), l = [];
  for (var i = 1; i < v.length; i++) { if (String(v[i][PCT.n]).trim()) { l.push(propCtrObj_(v[i], i + 1)); } }
  var rang = { 'À envoyer': 0, 'Envoyée': 1, 'Validée': 2, 'Refusée': 3 };
  l.sort(function (a, b) { return (rang[a.statut] - rang[b.statut]) || (a.revision.split('/').reverse().join('') < b.revision.split('/').reverse().join('') ? -1 : 1); });
  var nomencs = revNomenclatures_(), descs = revDescriptions_();
  l.forEach(function (p) { p.items.forEach(function (x) { x.pieces = (nomencs[x.code] || []).map(function (c) { return { q: c.q, d: String(c.d || '').split(/<br\s*\/?>/i)[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() }; }); x.ops = String(descs[x.code] || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').trim(); }); });
  var docs = ctrDocsJoints_();
  return { ok: true, propositions: l, docs: docs.map(function (f) { return f.getName(); }), vipPrix: vipPrixMois_() };
}
// Conditions générales du contrat d'entretien et mandat SEPA (PDF du Drive dont le nom contient ces mots)
function ctrDocsJoints_() {
  var l = [];
  [["title contains 'Conditions générales' and title contains 'entretien'"], ["title contains 'Mandat' and title contains 'SEPA'"]].forEach(function (q) {
    try { var it = DriveApp.searchFiles(q[0] + " and mimeType = 'application/pdf' and trashed = false"); if (it.hasNext()) { l.push(it.next()); } } catch (e) {}
  });
  return l;
}
// Résumé lisible de la nomenclature pour le praticien (PDF) : familles de pièces au lieu de la liste détaillée
var RESUME_PIECES = [
  [/main\s*d.?\s*(œ|oe)uvre|heure.*main|^mo[\s-]/i, 'main-d\'œuvre'],
  [/joint/i, 'joints'],
  [/membrane/i, 'membranes'],
  [/filtre|filter|cartouche|cr[ée]pine/i, 'filtres'],
  [/tuyau|flexible|durite/i, 'tuyaux'],
  [/kit|ensemble de maintenance/i, 'kit de révision']];
function resumePieces_(comp) {
  var vus = [], ordre = ['kit de révision', 'joints', 'membranes', 'filtres', 'tuyaux', 'autres pièces d\'usure', 'main-d\'œuvre'];
  comp.forEach(function (c) {
    var t = String(c.code || '') + ' ' + String(c.d || '').split(/<br\s*\/?>/i)[0].replace(/<[^>]+>/g, ' ');
    var f = null; for (var i = 0; i < RESUME_PIECES.length; i++) { if (RESUME_PIECES[i][0].test(t)) { f = RESUME_PIECES[i][1]; break; } }
    f = f || 'autres pièces d\'usure'; if (vus.indexOf(f) < 0) { vus.push(f); }
  });
  vus.sort(function (a, b) { return ordre.indexOf(a) - ordre.indexOf(b); });
  var t = vus.join(', '); return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
}
function propCtrPdf_(m, p, vtxt) {
  // Présentation en MENSUALITÉS uniquement (décision de Clément) : chaque révision et le déplacement en € TTC / mois,
  // arrondis au centime, le dernier poste absorbe l'écart pour retomber exactement sur la mensualité.
  var nomencs = revNomenclatures_(), r2 = function (v) { return Math.round(v * 100) / 100; }, vip = vipPrixMois_();
  var cell = 'padding:3px 8px;border-bottom:1px solid #E3E8F0;font-size:11.5px;vertical-align:top', lignesH = '';
  var postes = p.items.map(function (x) { return r2((Number(x.prix) || 0) / 12); }); if (p.zone) { postes.push(r2(p.zone.ht * 1.2 / 12)); }
  var somme = postes.reduce(function (a, b) { return a + b; }, 0); if (postes.length) { postes[postes.length - 1] = r2(postes[postes.length - 1] + p.mens - somme); }
  var mois = function (v) { return v ? euros_(v) + ' / mois' : '—'; };
  p.items.forEach(function (x, i) {
    var comp = nomencs[x.code] || [], info = [x.repere, x.serie ? 'N° de série ' + x.serie : ''].filter(String).join(' · ');
    lignesH += '<tr><td style="' + cell + '"><b style="color:#0F2347">' + esc_(x.modele || x.appareil) + '</b>' + (info ? '<div style="color:#5A6880;font-size:10.5px">' + esc_(info) + '</div>' : '') +
      (comp.length ? '<div style="color:#374151;font-size:10.5px;margin-top:3px">Comprend : ' + esc_(resumePieces_(comp)) + '</div>' : '') +
      '</td><td style="' + cell + ';text-align:right;white-space:nowrap">' + mois(postes[i]) + '</td></tr>';
  });
  if (p.zone) { lignesH += '<tr><td style="' + cell + '"><b style="color:#0F2347">Déplacement</b><div style="color:#5A6880;font-size:10.5px">Un seul déplacement pour toutes les révisions</div></td><td style="' + cell + ';text-align:right;white-space:nowrap">' + mois(postes[postes.length - 1]) + '</td></tr>'; }
  var logo = 'data:image/png;base64,' + LOGO_PNG_B64;
  var html = '<html><head><meta charset="utf-8"><style>body{font-family:Arial,Helvetica,sans-serif;color:#1F2937;margin:10px 18px}</style></head><body>' +
    '<table style="width:100%;border-collapse:collapse"><tr><td style="width:80px"><img src="' + logo + '" width="70" height="70"></td>' +
    '<td><div style="font-size:20px;font-weight:800;color:#0F2347">ALTERNATIVE DENTAIRE</div><div style="font-size:11px;color:#5A6880">10 rue de la Prade, 34880 Lavérune · ' + AD_PHONE + ' · contact@alternativedentaire.fr</div></td>' +
    '<td style="text-align:right"><div style="font-size:16px;font-weight:800;color:#0F2347">CONTRAT D\'ENTRETIEN</div><div style="font-size:12px">Proposition ' + esc_(p.n) + ' – ' + vtxt + '</div><div style="font-size:12px">Le ' + fmt_(new Date(), 'dd/MM/yyyy') + '</div></td></tr></table>' +
    '<div style="height:3px;background:#E3A72F;margin:8px 0 8px"></div>' +
    '<table style="width:100%"><tr><td style="font-size:12px;color:#5A6880">Établie par ' + esc_(m.prenom + (m.nom ? ' ' + m.nom : '')) + '</td><td style="text-align:right;font-size:13px"><b>' + esc_(p.cabinet) + '</b>' + (p.email ? '<br>' + esc_(p.email) : '') + '</td></tr></table>' +
    '<p style="font-size:12.5px;margin:8px 0 4px">Révision annuelle complète de votre matériel, prévue le <b>' + esc_(p.revision) + '</b> :</p>' +
    '<table style="width:100%;border-collapse:collapse"><tr style="background:#0F2347;color:#fff"><th style="text-align:left;padding:7px 8px;font-size:11.5px">Révision annuelle</th><th style="text-align:right;padding:7px 8px;font-size:11.5px">TTC / mois</th></tr>' + lignesH + '</table>' +
    '<table style="width:100%;margin-top:14px"><tr><td></td><td style="width:280px;background:#F4F6FA;border:2px solid #0F2347;border-radius:6px;padding:10px 12px;text-align:right">' +
    '<div style="font-size:11px;color:#5A6880">Votre contrat d\'entretien sur mesure</div><div style="font-size:20px;font-weight:800;color:#0F2347">' + euros_(p.mens) + ' TTC / mois</div><div style="font-size:11px;color:#5A6880">par prélèvement mensuel</div></td></tr></table>' +
    '<p style="font-size:11px;color:#374151;margin:6px 0 0;text-align:right">Mensualité calculée <b>uniquement pour le matériel installé dans votre cabinet</b>, listé ci-dessus : ce n\'est pas un forfait unique, chaque cabinet a la sienne selon son équipement.</p>' +
    '<div style="margin-top:10px;border:2px solid #E3A72F;border-radius:6px;padding:9px 12px;font-size:11.5px"><b style="color:#0F2347;font-size:13px">Option Forfait VIP : + ' + euros_(vip) + ' TTC / mois</b>, soit <b>' + euros_(r2(p.mens + vip)) + ' TTC / mois</b> en tout<br>' +
    'Une intervention de dépannage par mois sur le matériel de votre cabinet listé ci-dessus, <b>sans frais de déplacement ni de main-d\'œuvre</b> : seules les pièces changées sont facturées. Toujours avec notre dépannage en moins de 3 h pour toute panne bloquante.</div>' +
    '<div style="font-size:11px;margin-top:14px;background:#F4F6FA;border-left:3px solid #E3A72F;padding:8px 10px"><b style="color:#0F2347">Pourquoi une révision chaque année ?</b><br>' +
    '• <b>Réglementation et contrôle ARS</b> : le Code de la santé publique (art. R. 5212-25) impose au praticien, exploitant de ses dispositifs médicaux, d\'assurer leur maintenance et d\'en garder la trace ; c\'est l\'un des points vérifiés par l\'ARS en cas de contrôle.<br>' +
    '• <b>Recommandations des fabricants</b> : une révision annuelle de chaque appareil pour son bon fonctionnement et sa sécurité.<br>' +
    '• <b>Classeur de maintenance fourni à la souscription</b> : la liste de votre matériel, ce qui est révisé sur chaque appareil et les rapports d\'intervention. C\'est la traçabilité exigée lors d\'un contrôle de l\'ARS.</div>' +
    '<p style="font-size:11.5px;margin-top:10px">Une petite mensualité au lieu d\'une facture au moment de la révision : votre matériel est entretenu chaque année sans dépense imprévue. Pièces d\'usure indiquées pour chaque appareil et main-d\'œuvre comprises, déplacement compris. <b>Pièces supplémentaires :</b> si, lors de l\'entretien, d\'autres pièces que celles indiquées doivent être changées, elles ne sont pas comprises : seuls le prix de ces pièces détachées et la main-d\'œuvre nécessaire pour les remplacer sont facturés, sans frais de déplacement en plus. Engagement de 12 mois. Pour valider : nous retourner cette proposition signée, le RIB du cabinet, le mandat de prélèvement SEPA signé et les conditions générales du contrat d\'entretien signées.</p>' +
    '<div style="margin-top:10px;border-top:1px solid #DCE3EE;padding-top:6px;font-size:10.5px;color:#0F2347"><b>Dépannage en moins de 3 h</b> pour toute panne bloquante · <b>Cabinet clé en main</b>, un seul interlocuteur du plan à la mise en service · <b>Plus de 24 ans d\'expérience</b> dans le secteur dentaire</div>' +
    '<table style="width:100%;margin-top:8px;font-size:11.5px;page-break-inside:avoid"><tr><td style="vertical-align:top;width:55%">Formule choisie :<br>☐ Contrat d\'entretien : <b>' + euros_(p.mens) + ' TTC / mois</b><br>☐ Contrat d\'entretien + Forfait VIP : <b>' + euros_(r2(p.mens + vip)) + ' TTC / mois</b></td>' +
    '<td style="vertical-align:top;border:1px solid #DCE3EE;border-radius:6px;padding:6px 8px;height:60px">Bon pour accord (date, signature et cachet) :</td></tr></table></body></html>';
  return Utilities.newBlob(html, 'text/html', 'contrat.html').getAs('application/pdf').setName('Contrat d\'entretien ' + p.n + ' ' + vtxt + ' - ' + p.cabinet.replace(/[\\\/:*?"<>|]/g, ' ').trim() + '.pdf');
}
function propCtrEnvoyer_(m, req) {
  var f = propCtrTrouver_(req.n); if (!f) { return { ok: false, message: 'Proposition introuvable.' }; }
  var p = f.p, email = String(req.email || p.email || '').trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { return { ok: false, message: 'E-mail du praticien invalide.' }; }
  var msg = cut_(String(req.message || '').trim(), 5000); if (msg.length < 20) { return { ok: false, message: 'Message trop court.' }; }
  var emailAvant = p.email; p.email = email; var version = p.version + 1, vtxt = 'v' + version, pdf = propCtrPdf_(m, p, vtxt), pj = [pdf];
  ctrDocsJoints_().forEach(function (d) { pj.push(d.getBlob()); });
  var corpsHtml = '<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px;color:#1F2937;line-height:1.6;max-width:640px">' +
    esc_(msg).split(/\n{2,}/).map(function (x) { return '<p>' + x.replace(/\n/g, '<br>') + '</p>'; }).join('') +
    '<p style="margin-top:18px">' + esc_(m.prenom + (m.nom ? ' ' + m.nom : '')) + '<br><b style="color:#0F2347">Alternative Dentaire</b><br>' + AD_PHONE + ' · contact@alternativedentaire.fr</p>' +
    '<p style="margin-top:14px;color:#6B7280;font-size:12px">Dépannage en moins de 3 h pour toute panne bloquante · Cabinet clé en main, un seul interlocuteur · Plus de 24 ans d\'expérience</p></div>';
  var sujet = cut_(String(req.sujet || '').trim(), 150) || 'Contrat d\'entretien de votre matériel – Alternative Dentaire';
  var opts = { htmlBody: corpsHtml, name: 'Alternative Dentaire', replyTo: 'contact@alternativedentaire.fr', attachments: pj };
  try { if (GmailApp.getAliases().indexOf('contact@alternativedentaire.fr') >= 0) { opts.from = 'contact@alternativedentaire.fr'; } } catch (e) {}
  var envoyer = function (to, s, o) { if (o.from) { GmailApp.sendEmail(to, s, msg, o); } else { MailApp.sendEmail(to, s, msg, o); } };
  envoyer(email, sujet, opts);
  var copie = String(m.email || '').trim() || COMPTE_SERVEUR, o2 = { htmlBody: '<div style="font-family:Segoe UI,Arial,sans-serif;font-size:13px;background:#FFF8E8;border:1px solid #E3A72F;border-radius:8px;padding:8px 12px;margin-bottom:12px">Copie du mail envoyé à <b>' + esc_(p.cabinet) + '</b> (' + esc_(email) + ') · proposition <b>' + esc_(p.n) + ' ' + vtxt + '</b> · ' + euros_(p.mens) + ' TTC / mois</div>' + corpsHtml, name: 'Alternative Dentaire', attachments: pj };
  if (opts.from) { o2.from = opts.from; }
  try { envoyer(copie, '[Copie] Contrat d\'entretien ' + p.n + ' ' + vtxt + ' – ' + p.cabinet, o2); } catch (e) {}
  var sh = f.sh, L = f.ligne;
  sh.getRange(L, PCT.email + 1).setValue(email); sh.getRange(L, PCT.statut + 1).setValue('Envoyée'); sh.getRange(L, PCT.envoi + 1).setValue(new Date()); sh.getRange(L, PCT.version + 1).setValue(version);
  if (p.exId && email !== emailAvant) { PropertiesService.getScriptProperties().setProperty('EXBMAIL_' + p.exId, email); }
  try { log_('Agence', p.cabinet, p.cabId, '', m.prenom, '', 'CONTRAT ENVOYÉ', p.n + ' ' + vtxt + ' · ' + euros_(p.mens) + ' / mois'); } catch (e) {}
  // La tâche « Envoyer » devient « Relancer » : cochée, et une relance à 10 jours
  if (p.tache) { try { tacheFaitServeur_(p.tache, m.prenom); } catch (e) {} }
  var t = null; try { t = tacheAjouter_(membre_(COMPTE_SERVEUR, 'Clément'), { titre: 'Relancer la proposition de contrat d\'entretien (envoyée le ' + fmt_(new Date(), 'dd/MM') + ')', cabinet: p.cabinet,
    detail: 'Proposition ' + p.n + ' ' + vtxt + ' envoyée à ' + email + '. Si le praticien accepte : Agence › SAV › Révisions › « Validé » (crée le devis Extrabat). Sinon « Refusé ».', pour: ['Clément'] }); } catch (e) {}
  if (t && t.n) { sh.getRange(L, PCT.tache + 1).setValue(t.n); }
  return { ok: true, version: vtxt, pj: pj.map(function (b) { return b.getName(); }) };
}
function propCtrValider_(m, req) {
  var f = propCtrTrouver_(req.n); if (!f) { return { ok: false, message: 'Proposition introuvable.' }; }
  var p = f.p, today = today_(); if (!p.exId) { return { ok: false, message: 'Cabinet pas relié à Extrabat : le relier (Clients › fiche › Voir dans Extrabat) avant de valider.' }; }
  var avecVip = !!req.vip, vip = vipPrixMois_(), mensTot = Math.round((p.mens + (avecVip ? vip : 0)) * 100) / 100;
  var el = ctrLignes_(p.items, p.zone, revDescriptions_(), revNomenclatures_());
  if (avecVip) { var vht = Math.round(vip * 12 / 1.2 * 100) / 100; el.push({ code: '', description: '<mep style="font-weight: bold; color: navy;">Forfait VIP dépannage matériel – 12 mois</mep><br>Une intervention de dépannage par mois sans déplacement ni main-d\'œuvre (pièces facturées), ' + euros_(vip) + ' TTC / mois',
    quantite: 1, puht: vht, totalHt: vht, totalEscompte: 0, totalNet: vht, tauxTva: 20, totalTva: Math.round(vht * 20) / 100, totalTtc: vip * 12, ordre: el.length + 1, tenueStock: false, prixMini: 0, nomenclature: false, poids: 0, prixAchat: 0, quantiteConditionnement: 1, tauxRemise: 0, numLigne: '' }); }
  var dv = { extrabatFrsId: exbShop_(), type: 1, code: p.n, date: fmt_(today, 'yyyy-MM-dd'),
    titre: 'Contrat d\'entretien annuel' + (avecVip ? ' + Forfait VIP' : '') + ' – révision du ' + p.revision + ' – ' + euros_(mensTot) + ' TTC / mois',
    totalHT: 0, totalTTC: 0, totalTVA: 0, escompte: 0, portHT: 0, portTTC: 0, portTVA: 0, blFrsNum: '', blFrsDate: null, adresseFacturation: '', adresseLivraison: '', client: Number(p.exId),
    commentaire: 'Contrat d\'entretien annuel validé par le praticien : révision complète du matériel ci-dessus prévue le ' + p.revision + ', déplacement compris.' + (avecVip ? ' Forfait VIP : une intervention de dépannage par mois sans déplacement ni main-d\'œuvre (pièces facturées).' : '') + ' Prélèvement mensuel de ' + euros_(mensTot) + ' TTC pendant 12 mois.',
    lignes: el };
  var exist = null; try { exist = exbListe_(exbCall_('get', '/v1/pieces', { clients: p.exId, types: 'devis', date_debut: fmt_(new Date(today.getTime() - 400 * 864e5), 'yyyy-MM-dd'), date_fin: fmt_(new Date(today.getTime() + 30 * 864e5), 'yyyy-MM-dd'), nbitem: 50, page: 1 })).filter(function (c) { return String(c.code) === p.n; })[0]; } catch (e) {}
  try { if (!exist) { exbCall_('post', '/v1/client/' + encodeURIComponent(p.exId) + '/devis', {}, dv); } } catch (e) { return { ok: false, message: 'Extrabat a refusé le devis : ' + e.message }; }
  var sh = f.sh, L = f.ligne;
  sh.getRange(L, PCT.statut + 1).setValue('Validée'); sh.getRange(L, PCT.valide + 1).setValue(new Date()); sh.getRange(L, PCT.vip + 1).setValue(avecVip ? 'OUI' : 'NON');
  // Forfait VIP : date de fin dans l'onglet Clients (colonne P) si le cabinet y est ; sinon à noter à la main
  var vipNote = '';
  if (avecVip) {
    vipNote = 'Forfait VIP : cabinet absent de l\'onglet Clients, noter la date de fin du forfait à la main (colonne P).';
    try { var cs = getSpreadsheet_().getSheetByName(SHEET_CLIENTS), cv = cs.getDataRange().getValues(), fin = new Date(today.getTime()); fin.setFullYear(fin.getFullYear() + 1);
      for (var ci = 1; ci < cv.length; ci++) { if (String(cv[ci][0]) === p.cabId) { cs.getRange(ci + 1, CM_VIP + 1).setValue(fin); vipNote = 'Forfait VIP noté jusqu\'au ' + fmt_(fin, 'dd/MM/yyyy') + ' (onglet Clients).'; break; } } } catch (e) {}
  } sh.getRange(L, PCT.devis + 1).setValue(p.n + (exist ? ' (déjà dans Extrabat)' : ' (créé)'));
  try { log_('Extrabat', p.cabinet, p.cabId, '', m.prenom, '', 'CONTRAT VALIDÉ', p.n + (avecVip ? ' + VIP' : '') + ' · ' + euros_(mensTot) + ' TTC / mois'); } catch (e) {}
  if (p.tache) { try { tacheFaitServeur_(p.tache, m.prenom); } catch (e) {} }
  var t = null; try { t = tacheAjouter_(membre_(COMPTE_SERVEUR, 'Clément'), { titre: 'Contrat d\'entretien' + (avecVip ? ' + VIP' : '') + ' validé : RIB, mandat SEPA et prélèvements (' + euros_(mensTot) + ' / mois)', cabinet: p.cabinet,
    detail: 'Devis Extrabat ' + p.n + ' ' + (exist ? 'déjà existant' + (avecVip ? ' : y ajouter la ligne Forfait VIP (12 × ' + euros_(vip) + ')' : '') : 'créé') + '.' + (vipNote ? '\n' + vipNote : '') + '\nRécupérer : proposition signée, RIB du cabinet, mandat SEPA signé, CG signées. Puis saisir RIB et mandat à la banque, lancer les 12 prélèvements et passer les appareils de RAPPEL à OUI (onglet Contrats matériel).', pour: ['Clément'] }); } catch (e) {}
  if (t && t.n) { sh.getRange(L, PCT.tache + 1).setValue(t.n); }
  return { ok: true, devis: p.n, existait: !!exist, vip: avecVip, vipNote: vipNote, mens: mensTot };
}
function propCtrRefuser_(m, req) {
  var f = propCtrTrouver_(req.n); if (!f) { return { ok: false, message: 'Proposition introuvable.' }; }
  f.sh.getRange(f.ligne, PCT.statut + 1).setValue('Refusée'); f.sh.getRange(f.ligne, PCT.notes + 1).setValue(cut_(String(req.note || ''), 300));
  if (f.p.tache) { try { tacheFaitServeur_(f.p.tache, m.prenom); } catch (e) {} }
  return { ok: true };
}
// Ops Agence : ctr_liste, ctr_envoyer, ctr_valider, ctr_refuser (équipe AD ; envoi et validation réservés au gérant)
function contratAgence_(m, req) {
  if (!m || m.societe !== SOCIETE_AD) { return { ok: false, message: 'Réservé à l\'équipe Alternative Dentaire.' }; }
  var op = String(req.op);
  if (op === 'ctr_liste') { return propCtrListe_(); }
  if (!voitTout_(m)) { return { ok: false, message: 'Réservé au gérant.' }; }
  if (op === 'ctr_envoyer') { return propCtrEnvoyer_(m, req); }
  if (op === 'ctr_valider') { return propCtrValider_(m, req); }
  if (op === 'ctr_refuser') { return propCtrRefuser_(m, req); }
  return { ok: false, message: 'Opération inconnue.' };
}
