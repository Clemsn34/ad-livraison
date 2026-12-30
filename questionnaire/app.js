// Questionnaire « Première installation » ouvert par le praticien depuis son e-mail (/mon-devis/?q=…&k=…).
// Le catalogue vient du serveur, sans les prix ; l'offre chiffrée est calculée là-bas et part à Jessika.
(async () => {
const EXEC='https://script.google.com/macros/s/AKfycbylyfquDSMq2V5u_fq6L0a8N-MNIRzZhmXa1vGSX_h-k6lBg0w4P-QcrAjZzz_y7pw2hQ/exec';
const P=new URLSearchParams(location.search),NUM=(P.get('q')||'').replace(/[^A-Z0-9-]/gi,''),CLE=(P.get('k')||'').replace(/[^a-f0-9]/gi,'');
const TEL='<a href="tel:+33647989067" style="white-space:nowrap">06 47 98 90 67</a>',STORE_KEY='ad-premiere-install-'+NUM;
document.title='Votre première installation · Alternative Dentaire';
document.querySelectorAll('style').forEach(s=>s.remove());
document.head.insertAdjacentHTML('beforeend',`<style>[hidden]{display:none!important}body{margin:0}a{color:inherit}.adv-liens{display:none!important}

/* Layout : colonne de questionnaire + panneau récapitulatif collant (desktop), empilé sur mobile */
:root{
  --bg:#F4F6FA; --surface:#ffffff; --ink:#1F2937; --muted:#5A6880; --line:#DCE3EE;
  --accent:#0F2347; --accent-soft:#FFF1CF; --accent-ink:#ffffff; --warm:#c26a2b; --warm-soft:#fbeee3;
  --ok:#2f7d4f;
  --f-display:"Segoe UI", system-ui, sans-serif;
  --f-body:"Segoe UI", system-ui, sans-serif;
  --f-mono:ui-monospace, Consolas, monospace;
}
*{box-sizing:border-box}
body{background:var(--bg);color:var(--ink);font-family:var(--f-body);font-size:15px;line-height:1.5;
  padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));padding-block:0 48px}
h1,h2,h3{font-family:var(--f-display);text-wrap:balance;margin:0;letter-spacing:-.01em}
.wrap{max-width:1180px;margin:0 auto}
header.top{padding-block:28px 20px;display:flex;flex-wrap:wrap;gap:12px 24px;align-items:flex-end;justify-content:space-between;border-bottom:1px solid var(--line)}
.brand{font-family:var(--f-mono);font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--accent)}
header h1{font-size:clamp(26px,4vw,38px);line-height:1.1;margin-top:6px}
header p{margin:8px 0 0;color:var(--muted);max-width:62ch}
.modes{display:flex;gap:6px;flex-wrap:wrap}
.btn{font:600 14px var(--f-body);border:1px solid var(--line);background:var(--surface);color:var(--ink);padding:9px 14px;border-radius:8px;cursor:pointer}
.btn:hover{border-color:var(--accent)}
.btn:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible,.chip input:focus-visible+span{outline:2px solid var(--accent);outline-offset:2px}
.btn.primary{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
.btn.ghost{background:transparent}
.btn[aria-pressed="true"]{background:var(--accent-soft);border-color:var(--accent);color:var(--ink)}
.layout{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:28px;margin-top:24px;align-items:start}
@media (max-width:920px){.layout{grid-template-columns:minmax(0,1fr)}}
section.sec{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:20px 22px;margin-bottom:16px}
section.sec>h2{font-size:20px;display:flex;align-items:baseline;gap:10px}
section.sec>h2 .n{font-family:var(--f-mono);font-size:12px;color:var(--muted);font-weight:500}
section.sec>.intro{color:var(--muted);margin:4px 0 0;font-size:14px}
.q{padding-block:16px;border-top:1px dashed var(--line);display:grid;gap:8px}
.q:first-of-type{border-top:0}
.q>label.ql,.q>.ql{font-weight:600}
.q .help{color:var(--muted);font-size:13px;margin-top:-4px}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{position:relative}
.chip input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}
.chip span{display:inline-flex;align-items:center;gap:8px;padding:8px 12px;border:1px solid var(--line);border-radius:999px;font-size:14px;background:var(--bg);cursor:pointer;user-select:none}
.chip span::before{content:"";width:14px;height:14px;border:1.5px solid var(--muted);border-radius:4px;flex:none}
.chip input[type=radio]+span::before{border-radius:50%}
.chip input:checked+span{background:var(--accent-soft);border-color:var(--accent);font-weight:600}
.chip input:checked+span::before{background:var(--accent);border-color:var(--accent);box-shadow:inset 0 0 0 2px var(--surface)}
.grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}
.field{display:grid;gap:4px}
.field label{font-size:13px;color:var(--muted);font-weight:600}
input[type=text],input[type=email],input[type=tel],input[type=date],textarea{font:15px var(--f-body);color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:9px 11px;width:100%}
textarea{min-height:80px;resize:vertical}
.stepper{display:inline-flex;align-items:center;border:1px solid var(--line);border-radius:8px;overflow:hidden;background:var(--bg)}
.stepper button{border:0;background:transparent;color:var(--ink);width:38px;height:38px;font-size:18px;cursor:pointer}
.stepper output{min-width:34px;text-align:center;font:600 16px var(--f-mono)}
.counts{display:flex;flex-wrap:wrap;gap:18px 28px}
.counts .field{grid-template-columns:auto;}
aside.recap{position:sticky;top:calc(env(safe-area-inset-top,0px) + 16px);background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:18px}
@media (max-width:920px){aside.recap{position:static}}
.recap h3{font-size:17px}
.big{font:700 34px var(--f-display);line-height:1;margin-top:10px}
.big small{font:500 13px var(--f-body);color:var(--muted);margin-left:6px}
.catlist{list-style:none;padding:0;margin:14px 0 0;display:grid;gap:6px;font-size:14px}
.catlist li{display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid var(--line);padding-bottom:5px}
.catlist li b{font-family:var(--f-mono);font-weight:500;font-variant-numeric:tabular-nums}
.recap .actions{display:grid;gap:8px;margin-top:16px}
.note{font-size:13px;color:var(--muted)}
.send{display:grid;gap:12px}
.toast{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(20px + env(safe-area-inset-bottom,0px));background:var(--ink);color:var(--bg);padding:10px 16px;border-radius:8px;font-weight:600;font-size:14px;z-index:20}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}

.brand{color:#8A5A00;font-weight:700}.logo{display:flex;gap:14px;align-items:center}.logo img{width:56px;height:56px}
.btn.primary{font-size:16px;padding:13px 20px;box-shadow:inset 0 0 0 2px #E3A72F}.btn:disabled{opacity:.6}.err{color:#C0392B;font-weight:600;margin:0}.err:empty{display:none}.fin{color:#1E8449;font:700 22px var(--f-display);margin:0}
input,textarea{font-size:16px!important}.chip span{min-height:42px}.stepper button{width:44px;height:44px}</style>`);
async function api(d){
  let r;try{r=await(await fetch(EXEC,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({action:'conso_quest',n:NUM,k:CLE},d))})).json()}
  catch(e){throw new Error('Connexion impossible. Vos réponses sont gardées sur cet appareil, réessayez dans un instant.')}
  if(!r.ok)throw new Error(r.message||'Erreur, réessayez.');return r;
}
const logo=(()=>{const i=document.querySelector('header img');return i?i.src:''})();
const page=(t,h)=>{document.body.innerHTML=`<div class="wrap"><header class="top"><div class="logo">${logo?`<img src="${logo}" alt="">`:''}<div><div class="brand">Alternative Dentaire · Consommable</div><h1>${t}</h1></div></div></header>${h}
<footer style="padding-block:16px;color:var(--muted);font-size:13px">Alternative Dentaire · 10 rue de la Prade, 34880 Lavérune · 04 69 96 03 60</footer></div>`};
const simple=h=>page('Votre première installation',`<section class="sec" style="margin-top:20px">${h}</section>`);
simple('<p>Chargement de votre questionnaire…</p>');
let DOS;
try{if(!NUM||!CLE)throw new Error('Ce lien est incomplet : ouvrez-le avec le bouton de l\'e-mail.');DOS=await api({op:'voir'})}
catch(e){simple('<p id="x"></p><p>Une question ? Appelez Jessika au '+TEL+'.</p>');document.getElementById('x').textContent=e.message;return}
const {SECTIONS,Q,BASE,ACTS,PROFILS}=DOS.base;
let S;
function defaults(){
  const s={cab:{nom:'',prat:'',email:'',tel:'',adresse:'',date:''},n:{P:1,F:1,A:1},profil:'omni',act:['soins','endo','proth','chir','paro','pedo'],note:'',ans:{}};
  Q.forEach(q=>s.ans[q.id]=Array.isArray(q.def)?[...q.def]:q.def);
  return s;
}
/* ================= RENDU DU FORMULAIRE ================= */
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function chip(name,type,value,label,checked){
  const id=name+'__'+String(value).replace(/[^\w]/g,'_');
  return `<label class="chip" for="${id}"><input id="${id}" type="${type}" name="${name}" value="${esc(value)}" ${checked?'checked':''}><span>${esc(label)}</span></label>`;
}
function stepper(key,label,min){
  return `<div class="field"><label>${label}</label><div class="stepper"><button type="button" data-step="${key}" data-d="-1" aria-label="Moins">−</button><output id="out_${key}">${S.n[key]}</output><button type="button" data-step="${key}" data-d="1" aria-label="Plus">+</button></div></div>`;
}
function renderForm(){
  const host=$('#sections');let h='';let num=0;
  SECTIONS.forEach(sec=>{
    const vis=!sec.act||S.act.includes(sec.act);
    if(vis) num++;
    h+=`<section class="sec" id="sec_${sec.id}" ${vis?'':'hidden'}><h2><span class="n">${String(num).padStart(2,'0')}</span>${esc(sec.t)}</h2>`;
    if(sec.id==='cab'){
      h+=`<div class="q"><div class="grid2">
        ${fld('nom','Nom du cabinet / société','text')}${fld('prat','Praticien(s)','text')}
        ${fld('email','E-mail','email')}${fld('tel','Téléphone','tel')}
        ${fld('adresse','Adresse du cabinet','text')}${fld('date','Date d\'ouverture prévue','date')}</div></div>`;
    } else if(sec.id==='equipe'){
      h+=`<div class="q"><div class="ql">Effectif au démarrage</div><div class="help">Les quantités sont calculées à partir de ces chiffres.</div><div class="counts">${stepper('P','Praticiens')}${stepper('F','Fauteuils')}${stepper('A','Assistantes')}</div></div>`;
      h+=`<div class="q"><div class="ql">Type d'exercice</div><div class="chips">${Object.entries(PROFILS).map(([k,v])=>chip('profil','radio',k,v.l,S.profil===k)).join('')}</div></div>`;
      h+=`<div class="q"><div class="ql">Actes pratiqués au cabinet</div><div class="help">Chaque acte coché ouvre sa rubrique.</div><div class="chips">${ACTS.map(([k,l])=>chip('act','checkbox',k,l,S.act.includes(k))).join('')}</div></div>`;
    } else if(sec.id==='fin'){
      Q.filter(q=>q.sec==='fin').forEach(q=>h+=renderQ(q));
      h+=`<div class="q"><label class="ql" for="note">Produits que vous utilisez et qui ne sont pas proposés ici</label><div class="help">Marque, nom, teinte… Nous les ajouterons à votre offre.</div><textarea id="note" name="note" placeholder="Ex. : anesthésique Septanest 1/100 000, fraises Komet 6801 et 8862, gel Ultradent…">${esc(S.note)}</textarea></div>`;
    }
    Q.filter(q=>q.sec===sec.id&&sec.id!=='fin').forEach(q=>h+=renderQ(q));
    h+='</section>';
  });
  host.innerHTML=h;
}
function fld(k,l,t){return `<div class="field"><label for="cab_${k}">${l}</label><input id="cab_${k}" data-cab="${k}" type="${t}" value="${esc(S.cab[k]||'')}"></div>`}
function renderQ(q){
  const v=S.ans[q.id];
  let opts=q.o;
  if(q.id==='tailles'){const g=Q.find(x=>x.id==='gants').o.find(o=>o.v===S.ans.gants);opts=q.o.filter(o=>g&&g.sizes[o.v]);}
  if(q.id==='teintes'){opts=q.o.filter(o=>{const c=Q.find(x=>x.id==='composite').o.find(x=>x.v===S.ans.composite);const f=Q.find(x=>x.id==='flow').o.find(x=>x.v===S.ans.flow);return (c&&c.sh[o.v])||(f&&f.sh[o.v]);});}
  if(q.id==='paroInserts'&&!['satelec','wood'].includes(S.ans.ultrason)) return '';
  if(!orthoVisible(q.id)) return '';
  return `<div class="q" data-q="${q.id}"><div class="ql">${esc(q.l)}</div>${q.h?`<div class="help">${esc(q.h)}</div>`:''}<div class="chips">${opts.map(o=>chip('q_'+q.id,q.type==='radio'?'radio':'checkbox',o.v,o.l,q.type==='radio'?v===o.v:(v||[]).includes(o.v))).join('')}</div></div>`;
}

/* ================= CALCUL DE L'OFFRE ================= */
function orthoVisible(id){const t=S.ans.orthoTech||[];const need={orthoPinces:['multi','lingual'],orthoLig:['multi','lingual'],orthoColl:['multi','lingual','amovible'],orthoFonct:['amovible'],orthoExtra:['extra']}[id];return !need||need.some(x=>t.includes(x))}
const DURABLE=/PINCE|DAVIER|CISEAUX|PORTE[ -]?AIGUILLE|PORT-AIG|MANCHE|KIT DIAGNOSTIQUE|KIT EXAMEN|KIT D'EXAMEN|SPATULE|BRUNISSOIR|EXCAVATEUR|SYNDESMOTOME|ELEVATEUR|ÉLEVATEUR|LUXATEUR|CURETTE|DECOLLEUR|PERFORATEUR|CADRE|CRAMPON|SONDE|PLATEAU (ACIER|MELAMINE|ALUMINIUM)|DISTRIBUTEUR|TEINTIER|TABLIER|COL DE PLOMB|LUNETTES|PISTOLET|BAC |ECARTEUR|ÉCARTEUR|ECARTE-JOUES ENFANT|RETRACTEUR|MIROIR|VIBREUR|VIBRATEUR|SCIE|FOULOIR|REGLE|STERIMETER|PRECELLE|ARRACHE|DEPOSE|SUPPORT|PORTE-MATRICE|ADAPTATEUR|ENFONCE|JAUGE|PLACER|BRULEUR|CHALUMEAU|COUTEAU|BOL ALGINATE|SPATULE POUR ALGINATE|DOSEUR|CLE |CLÉ|RAPE|INTRO|STARTER|INITIATION|PORTE[ -]FRAISES|PLUG IN|BUR BLOCK|BOITE DE DECONTAMINATION|BOÎTE DE DECONTAMINATION|PORTE FILMS|ANGULATEUR|XCP|WAMKEY|CHRISTENSEN|GUTTA CUTTER|MASQUE DELAIRE|MASQUE FACIAL|NOLA|MOULE|INSERTS? (DE DETARTRAGE|DÉTARTRAGE|DETARTRAGE|N°|ULTRASON)|DTE INSERT|PORTE CLAMPS|PENTAMIX|COFFRET PERFORMANCE|COFFRET PRECISION|FIBER POST|PIED|COMPAS|PIERRE|AFFUTAGE|INSTRUMENT|POSITIONNEUR|CASSETTE|THERMOFORMEUR|IPR|SERINGUE PLIANTE|SERINGUE ASPIRATION|SERINGUE AUTO|TORCH|LAMPE|GODET SILICONE|PLAQUE DE VERRE|PALODENT V3 ANNEAU|MIRATRAY 3|MIRATRAY IMPLANT|MARQUAGE|ANNEAU CODIFICATION|BROSSE A ONGLES/;
function stockF(){return {juste:1,avance:2,gros:3}[S.ans.stock]||1}
function fac(it){return (it.r.startsWith('AD-')||DURABLE.test(it.d.toUpperCase()))?1:stockF()}
function mult(u){const n=S.n;return u==='P'?n.P:u==='F'?n.F:u==='A'?(n.P+n.A):u==='F+1'?n.F+1:1}
function secOn(id){const s=SECTIONS.find(x=>x.id===id);return !s.act||S.act.includes(s.act)}
function buildOffer(){
  const lines=[];const add=(sec,it,why)=>{const f=fac(it);lines.push({sec,r:it.r,d:it.d,p:it.p,q:Math.ceil(it.q*mult(it.u)*f),why:why+(f>1?' × '+f+' (stock)':'')})};
  const g=S.ans.gamme||'std';
  const ORTHO_KEEP=['950963','501.00XL','PFIHS16','950979','59723','54547','DP17','950982','59790','99906'];
  BASE.forEach(b=>{if(!secOn(b.sec))return; if(b.g&&b.g!==g)return; b.items.forEach(it=>{if(S.profil==='ortho'&&b.sec==='instr'&&!ORTHO_KEEP.includes(it.r))return;add(b.sec,it,uLabel(it))})});
  Q.forEach(q=>{
    if(!secOn(q.sec)||q.sec==='fin')return;
    const v=S.ans[q.id];
    if(q.id==='gants'){const o=q.o.find(x=>x.v===v);if(!o)return;const sz=(S.ans.tailles||[]).filter(t=>o.sizes[t]);if(!sz.length)return;
      const tot=10*(S.n.P+S.n.A)*stockF();const per=Math.ceil(tot/sz.length);
      sz.forEach(t=>{const it=o.sizes[t]||I('AD-GANTS-L',o.l.toUpperCase()+' TAILLE L – référence à créer',0);lines.push({sec:'protect',r:it.r,d:it.d,p:it.p,q:per,why:`10 boîtes × ${S.n.P+S.n.A} pers.${stockF()>1?' × '+stockF():''} ÷ ${sz.length} tailles`})});return;}
    if(q.id==='composite'||q.id==='flow'){const o=q.o.find(x=>x.v===v);if(!o)return;(S.ans.teintes||[]).forEach(t=>{const it=o.sh[t];if(it)lines.push({sec:'soins',r:it.r,d:it.d,p:it.p,q:2*S.n.P*stockF(),why:'2 / praticien / teinte'+(stockF()>1?' × '+stockF():'')})});return;}
    if(q.id==='paroInserts'&&!['satelec','wood'].includes(S.ans.ultrason))return;
    if(!orthoVisible(q.id))return;
    const vals=q.type==='radio'?[v]:(v||[]);
    vals.forEach(val=>{const o=q.o.find(x=>x.v===val);if(o&&o.items)o.items.forEach(it=>add(q.sec,it,uLabel(it)))});
  });
  // fusion des doublons (même ref)
  const m=new Map();lines.forEach(l=>{const k=l.r;if(m.has(k)&&!k.startsWith('AD-')){m.get(k).q+=l.q}else if(!m.has(k)){m.set(k,{...l})}else{m.set(k+Math.random(),{...l})}});
  return [...m.values()];
}
function uLabel(it){return {P:`${it.q} / praticien`,F:`${it.q} / fauteuil`,A:`${it.q} / personne`,'F+1':`${it.q} / point d'eau`,C:`${it.q} / cabinet`}[it.u]}


/* ================= ÉTAT ET ENVOI ================= */
function save(){try{localStorage.setItem(STORE_KEY,JSON.stringify(S))}catch(e){}}
function reprendre(o){const d=defaults();S=Object.assign(d,o,{cab:Object.assign(d.cab,o.cab||{}),n:Object.assign(d.n,o.n||{}),ans:Object.assign(d.ans,o.ans||{})})}
function refresh(){
  const byS={},l=buildOffer();l.forEach(x=>{byS[x.sec]=(byS[x.sec]||0)+1});
  $('#nbRefs').innerHTML=`${l.length}<small>références</small>`;
  $('#catList').innerHTML=SECTIONS.filter(s=>byS[s.id]).map(s=>`<li><span>${esc(s.t)}</span><b>${byS[s.id]}</b></li>`).join('');save();
}
S=defaults();reprendre({cab:DOS.cab||{}});if(DOS.etat)reprendre(DOS.etat);
try{const r=JSON.parse(localStorage.getItem(STORE_KEY)||'null');if(r)reprendre(r)}catch(e){}
page('Votre consommable de première installation',`<p style="color:var(--muted);max-width:62ch">Cochez vos habitudes et vos marques préférées. Nous préparons à partir de vos réponses la liste complète pour équiper votre cabinet, prête à l'ouverture. Comptez 10 minutes.</p>
${DOS.recu?`<section class="sec"><p style="margin:0"><b>✓ Questionnaire déjà reçu le ${esc(DOS.recu)}.</b> Vous pouvez le modifier et le renvoyer.</p></section>`:''}
<div class="layout"><form id="form" autocomplete="on" novalidate onsubmit="return false"><div id="sections"></div></form>
<aside class="recap" aria-live="polite"><h3>Votre sélection</h3><div class="big" id="nbRefs"></div><ul class="catlist" id="catList"></ul>
<div class="actions"><a class="btn primary" href="#envoi" style="text-align:center;text-decoration:none">Terminer et envoyer</a></div><p class="note">Vos réponses restent sur cet appareil tant que vous n'avez pas envoyé.</p></aside></div>
<section class="sec" id="envoi"><h2>Envoyer à Alternative Dentaire</h2><div class="send"><p class="intro" style="color:var(--ink)">Votre questionnaire part directement à Jessika. Elle vous recontacte avec votre offre première installation chiffrée.</p>
<p class="err" id="err" role="alert"></p><div><button class="btn primary" type="button" id="btnEnvoi">Envoyer mon questionnaire</button></div><p class="note">Une question : Jessika Nolka, ${TEL}, du lundi au vendredi, 9h–17h.</p></div></section>`);
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.name==='profil'){S.profil=t.value;S.act=[...PROFILS[t.value].act];const y=scrollY;renderForm();scrollTo(0,y);}
  else if(t.name==='act'){S.act=[...document.querySelectorAll('input[name=act]:checked')].map(x=>x.value);const y=scrollY;renderForm();scrollTo(0,y);}
  else if(t.name&&t.name.startsWith('q_')){
    const id=t.name.slice(2),q=Q.find(x=>x.id===id);
    S.ans[id]=q.type==='radio'?t.value:[...document.querySelectorAll(`input[name="q_${id}"]:checked`)].map(x=>x.value);
    if(['gants','composite','flow','ultrason','orthoTech'].includes(id)){const y=scrollY;renderForm();scrollTo(0,y);}
  }
  if($('#nbRefs'))refresh();
});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset.cab){S.cab[t.dataset.cab]=t.value;save();}if(t.id==='note'){S.note=t.value;save();}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-step]');if(b){const k=b.dataset.step;S.n[k]=Math.max(k==='A'?0:1,Math.min(20,S.n[k]+ +b.dataset.d));$('#out_'+k).textContent=S.n[k];refresh();}});
$('#btnEnvoi').addEventListener('click',async()=>{
  const b=$('#btnEnvoi'),e=$('#err');e.textContent='';b.disabled=true;b.textContent='Envoi…';
  try{await api({op:'envoyer',etat:S});try{localStorage.removeItem(STORE_KEY)}catch(x){}
    simple(`<p class="fin">✓ Merci, votre questionnaire est envoyé.</p><p>Jessika prépare votre offre première installation et vous recontacte.</p><p>Un oubli ? Rouvrez le lien de l'e-mail pour modifier vos réponses, ou appelez Jessika au ${TEL}.</p>`);scrollTo(0,0);
  }catch(x){e.textContent=x.message;b.disabled=false;b.textContent='Envoyer mon questionnaire';}
});
renderForm();refresh();
})();
