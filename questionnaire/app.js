// Questionnaire consommable de première installation, ouvert par le praticien depuis son e-mail (/mon-devis/?q=…&k=…).
// La liste des produits vient du serveur (onglet « Liste questionnaire consommable »), jamais du dépôt.
(() => {
  const EXEC = window.QC_EXEC || 'https://script.google.com/macros/s/AKfycbylyfquDSMq2V5u_fq6L0a8N-MNIRzZhmXa1vGSX_h-k6lBg0w4P-QcrAjZzz_y7pw2hQ/exec';
  const P = new URLSearchParams(location.search), n = (P.get('q') || '').replace(/[^A-Z0-9-]/gi, ''), k = (P.get('k') || '').replace(/[^a-f0-9]/gi, '');
  const $ = i => document.getElementById(i), M = $('m');
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = v => String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const TEL = '<a href="tel:+33647989067">06 47 98 90 67</a>', CLE = 'qc_' + n;
  document.title = 'Votre liste de consommable · Alternative Dentaire';
  const h1 = document.querySelector('header h1'); if (h1) h1.textContent = 'Votre liste de consommable';
  const f = document.querySelector('footer'); if (f) f.innerHTML = '10 rue de la Prade, 34880 Lavérune<br>Jessika Nolka, consommable et petit matériel<br>' + TEL + ' · <a href="mailto:consommable@alternativedentaire.fr">consommable@alternativedentaire.fr</a>';
  const st = document.createElement('style');
  st.textContent = 'body{padding-bottom:92px}.qr{position:sticky;top:0;z-index:5;background:var(--bg);padding:8px 0}.qr input{margin:0!important;background:#fff}details{background:#fff;border:1.5px solid var(--line);border-radius:14px;overflow:hidden}summary{list-style:none;cursor:pointer;padding:14px 16px;font-weight:700;color:var(--navy);display:flex;gap:10px;align-items:center}summary::-webkit-details-marker{display:none}summary::before{content:"▸";color:var(--gold)}details[open] summary::before{content:"▾"}summary span{flex:1}summary small{color:var(--muted);font-weight:600}summary small.a{background:var(--gold);color:var(--navy);border-radius:999px;padding:2px 9px}' +
    '.p{display:flex;align-items:center;gap:10px;padding:8px 14px;border-top:1px solid var(--line)}.p.on{background:#FFF8E8}.p>span{flex:1;min-width:0;font-size:14.5px;line-height:1.3;overflow-wrap:anywhere}.p small{color:var(--muted);display:block}.q{display:flex;align-items:center;flex-shrink:0}main .q button{width:44px;height:44px;padding:0;margin:0;font-size:22px;border-radius:10px;border:1.5px solid var(--line);background:#fff;color:var(--navy)}main .q input{width:46px;height:44px;text-align:center;border:0;background:transparent;font:inherit;font-weight:800;font-size:17px;color:var(--navy);-moz-appearance:textfield}.q input::-webkit-inner-spin-button{display:none}' +
    'main textarea{width:100%;font:inherit;font-size:16px;padding:12px;border:1.5px solid var(--line);border-radius:10px;margin-top:6px}#qb{position:fixed;left:0;right:0;bottom:0;z-index:6;background:var(--navy);border-top:3px solid var(--gold);padding:10px 16px calc(10px + env(safe-area-inset-bottom))}#qb div{max-width:560px;margin:0 auto;display:flex;gap:12px;align-items:center;color:#fff}#qb span{flex:1;font-size:14px}#qb button{width:auto;margin:0;background:var(--gold);color:var(--navy);border-color:#fff;padding:12px 18px}';
  document.head.appendChild(st);
  async function api(d) {
    let r; try { r = await (await fetch(EXEC, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action: 'conso_quest', n, k }, d)) })).json(); }
    catch (e) { throw new Error('Connexion impossible. Vos choix restent enregistrés sur cet appareil, réessayez dans un instant.'); }
    if (!r.ok) throw new Error(r.message || 'Erreur, réessayez.'); return r;
  }
  let L = [], Q = {}, autres = '', remarque = '';
  const lire = () => { try { return JSON.parse(localStorage.getItem(CLE) || 'null'); } catch (e) { return null; } };
  const garder = () => { try { localStorage.setItem(CLE, JSON.stringify({ Q, autres, remarque })); } catch (e) {} };
  const nb = () => L.filter(p => Q[p.id] > 0).length;
  function compte() {
    const t = nb(); $('qn').innerHTML = t ? '<b>' + t + '</b> produit' + (t > 1 ? 's' : '') + ' choisi' + (t > 1 ? 's' : '') : 'Aucun produit choisi';
    document.querySelectorAll('[data-c]').forEach(e => { const l = L.filter(p => p.r === e.dataset.c), c = l.filter(p => Q[p.id] > 0).length; e.className = c ? 'a' : ''; e.textContent = c ? c + ' choisi' + (c > 1 ? 's' : '') : l.length + ' produit' + (l.length > 1 ? 's' : ''); });
  }
  function mettre(id, v) {
    v = Math.max(0, Math.min(999, Math.round(Number(v) || 0))); if (v) Q[id] = v; else delete Q[id];
    const e = document.querySelector('.p[data-id="' + id + '"]'); e.classList.toggle('on', !!v); e.querySelector('input').value = v; garder(); compte();
  }
  function montrer(d) {
    L = d.produits; const s = lire(), b = s || { Q: d.reponses || {}, autres: d.autres || '', remarque: d.remarque || '' };
    Q = {}; L.forEach(p => { if (b.Q && b.Q[p.id] > 0) Q[p.id] = b.Q[p.id]; }); autres = b.autres || ''; remarque = b.remarque || '';
    const R = [...new Set(L.map(p => p.r))];
    M.innerHTML = '<div class="card"><p><b>' + esc(d.praticien) + '</b></p><p>Indiquez les quantités souhaitées pour l\'ouverture de votre cabinet. Laissez à 0 ce dont vous n\'avez pas besoin. Jessika vous prépare ensuite votre proposition.</p><p class="gris" style="font-size:14px">Vos choix sont gardés sur cet appareil : vous pouvez vous arrêter et reprendre plus tard.</p>' + (d.recu ? '<p class="ok" style="font-size:15px">✓ Liste déjà reçue le ' + esc(d.recu) + '. Vous pouvez la modifier et la renvoyer.</p>' : '') + '</div>' +
      '<div class="qr"><input type="text" id="qs" placeholder="🔍 Chercher un produit, une marque, une référence" aria-label="Chercher un produit"></div>' +
      R.map(r => '<details><summary><span>' + esc(r) + '</span><small data-c="' + esc(r) + '"></small></summary>' + L.filter(p => p.r === r).map(p => '<div class="p' + (Q[p.id] ? ' on' : '') + '" data-id="' + p.id + '"><span>' + esc(p.nom) + '<small>' + esc([p.marque, p.ref && 'réf. ' + p.ref].filter(Boolean).join(' · ')) + '</small></span><div class="q"><button type="button" data-d="-1" aria-label="Moins">−</button><input type="number" inputmode="numeric" min="0" max="999" value="' + (Q[p.id] || 0) + '" aria-label="Quantité"><button type="button" data-d="1" aria-label="Plus">+</button></div></div>').join('') + '</details>').join('') +
      '<p class="card" id="qv" hidden>Aucun produit trouvé. Notez-le dans « Autres produits » ci-dessous.</p>' +
      '<div class="card"><label for="qa">Autres produits souhaités</label><textarea id="qa" rows="4" maxlength="3000" placeholder="Un produit par ligne, avec la quantité">' + esc(autres) + '</textarea></div>' +
      '<div class="card"><label for="qm">Une remarque pour Jessika ?</label><textarea id="qm" rows="3" maxlength="2000">' + esc(remarque) + '</textarea></div><p class="ko" id="qe" role="alert"></p>';
    document.body.insertAdjacentHTML('beforeend', '<div id="qb"><div><span id="qn"></span><button id="qg">Envoyer ma liste</button></div></div>');
    M.onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; const id = b.closest('.p').dataset.id; mettre(id, (Q[id] || 0) + +b.dataset.d); };
    M.onchange = e => { const p = e.target.closest('.p'); if (p) mettre(p.dataset.id, e.target.value); };
    M.addEventListener('focusin', e => { if (e.target.matches('.p input')) e.target.select(); });
    $('qa').oninput = e => { autres = e.target.value; garder(); }; $('qm').oninput = e => { remarque = e.target.value; garder(); };
    $('qs').oninput = e => {
      const mots = norm(e.target.value).split(/\s+/).filter(Boolean); let vu = 0;
      document.querySelectorAll('details').forEach(D => { let c = 0; D.querySelectorAll('.p').forEach(x => { const p = L.find(y => String(y.id) === x.dataset.id), t = norm([p.nom, p.marque, p.ref, p.r].join(' ')), ok = mots.every(w => t.includes(w)); x.hidden = !ok; x.style.display = ok ? '' : 'none'; if (ok) c++; }); D.style.display = c ? '' : 'none'; D.open = mots.length > 0 && c > 0; vu += c; });
      $('qv').hidden = vu > 0;
    };
    $('qg').onclick = envoyer; compte();
  }
  async function envoyer() {
    const b = $('qg'), e = $('qe'); e.textContent = '';
    if (!nb() && !autres.trim()) { e.textContent = 'Choisissez au moins un produit, ou écrivez-le dans « Autres produits ».'; e.scrollIntoView({ block: 'center' }); return; }
    b.disabled = true; b.textContent = 'Envoi…';
    try {
      const t = nb(); await api({ op: 'envoyer', reponses: Q, autres, remarque });
      try { localStorage.removeItem(CLE); } catch (x) {}
      $('qb').remove(); M.innerHTML = '<div class="card"><p class="ok">✓ Merci, votre liste est envoyée.</p><p>' + (t ? t + ' produit' + (t > 1 ? 's' : '') + ' choisi' + (t > 1 ? 's' : '') + '. ' : '') + 'Jessika la prépare et revient vers vous rapidement.</p><p>Un oubli ? Rouvrez le lien de l\'e-mail pour la modifier, ou appelez Jessika au ' + TEL + '.</p></div>'; scrollTo(0, 0);
    } catch (x) { e.textContent = x.message; e.scrollIntoView({ block: 'center' }); b.disabled = false; b.textContent = 'Envoyer ma liste'; }
  }
  (async () => {
    M.innerHTML = '<div class="card"><p>Chargement de votre liste…</p></div>';
    try { if (!n || !k) throw new Error('Ce lien est incomplet : ouvrez-le avec le bouton de l\'e-mail.'); montrer(await api({ op: 'voir' })); }
    catch (e) { M.innerHTML = '<div class="card"><p>' + esc(e.message) + '</p><p>Une question ? Appelez Jessika au ' + TEL + '.</p></div>'; }
  })();
})();
