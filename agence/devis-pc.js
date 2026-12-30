// Devis d'intervention dans l'Agence, pensé pour l'ordinateur : trois colonnes, clavier, photo de la pièce en grand.
// Les règles et l'écran viennent de ../dicter/devis-sav.js ; ce fichier fournit ce que Dictée a déjà dans sa page.
window.DS_PC = true;
const $ = id => document.getElementById(id);
const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }, del: k => { try { localStorage.removeItem(k); } catch (e) {} } };
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
Object.defineProperty(window, 'CABS', { get: () => (D && D.cabinets || []).map(c => c.nom) });
const SV_PHOTO = 'https://www.myextrabat.com/dyn/images_param/articles/article_gd_';
function trouverCab(txt) {
  const t = norm(txt), L = D && D.cabinets || []; if (!t) return null;
  const c = L.find(x => norm(x.nom) === t); if (c) return { id: c.id, nom: c.nom };
  const mots = t.split(' ').filter(w => w.length >= 3 && ['docteur', 'cabinet', 'dentaire', 'centre'].indexOf(w) < 0);
  const l = mots.length ? L.filter(x => { const n = ' ' + norm(x.nom) + ' '; return mots.every(w => n.indexOf(' ' + w) >= 0); }) : [];
  return l.length === 1 ? { id: l[0].id, nom: l[0].nom } : l.length ? { choix: l.slice(0, 12) } : { nom: txt };
}
// Page entière d'un document : la référence cherchée est encadrée (position en millièmes de la page)
async function svEncadrer(src, q) {
  const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'), L = c.width = im.naturalWidth, H = c.height = im.naturalHeight, g = c.getContext('2d');
  g.drawImage(im, 0, 0); g.strokeStyle = '#e00000'; g.lineWidth = Math.max(3, L / 250); const m = L / 120; g.strokeRect(q[0] * L / 1000 - m, q[1] * H / 1000 - m, q[2] * L / 1000 + 2 * m, q[3] * H / 1000 + 2 * m);
  return URL.createObjectURL(await new Promise(r => c.toBlob(r, 'image/jpeg', .85)));
}
window.vueDevisPc = () => {
  if ($('dsZ')) return;   // mise à jour en arrière-plan : la saisie en cours reste à l'écran
  $('main').innerHTML = '<div class="dsx">' + zoneDevisSav() + '</div>'; initDevisSav();
  if (!DS.cab) $('dsCab').focus();
};
